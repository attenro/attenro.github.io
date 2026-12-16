/* ATTENRO core: Light/Dark/System, settings, boot loader, network status, retry helper, admin directory */
(function(){'use strict';
var H=document.documentElement,LS={get:function(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var mq=window.matchMedia?matchMedia('(prefers-color-scheme: light)'):null;
function applyTheme(){var c=LS.get('attenro_theme','dark'),eff=c==='system'?(mq&&mq.matches?'light':'dark'):c;H.setAttribute('data-att-theme',c);H.setAttribute('data-att-applied',eff);var m=document.querySelector('meta[name=theme-color]');if(m)m.content=eff==='light'?'#f6f8ec':'#10091f'}
function applyPrefs(){H.setAttribute('data-att-motion',LS.get('attenro_motion','standard'));H.setAttribute('data-att-lowdata',LS.get('attenro_lowdata','0'))}
if(mq){(mq.addEventListener?mq.addEventListener.bind(mq,'change'):mq.addListener.bind(mq))(function(){if(LS.get('attenro_theme','dark')==='system')applyTheme()})}
applyTheme();applyPrefs();
/* retry helper: only for idempotent calls (reads). Writes must be idempotent server-side before using. */
window.attenroRetry=function(fn,o){
 o=o||{};
 var tries=Math.max(1,Math.min(5,Number(o.tries)||3)),base=Math.max(100,Number(o.base)||600),tmo=Math.max(1000,Number(o.timeout)||12000),n=0;
 // Use only for idempotent reads. A timeout cannot cancel a Supabase thenable;
 // it only stops waiting, so writes must never be retried through this helper.
 function once(){
  var timer;
  var task=Promise.resolve().then(fn);
  var timeout=new Promise(function(_,reject){timer=setTimeout(function(){reject(Object.assign(new Error('Request timed out'),{transient:true}))},tmo)});
  return Promise.race([task,timeout]).finally(function(){clearTimeout(timer)});
 }
 function go(){
  return once().then(function(res){
   if(res&&res.error){var status=Number(res.error.status||res.error.code);if(status>=500||/fetch|network|timeout|temporar/i.test(res.error.message||''))throw Object.assign(new Error(res.error.message||'Temporary network error'),{transient:true,res:res})}
   return res;
  }).catch(function(e){
   if(!(e&&e.transient)&&!/fetch|network|timeout|temporar/i.test(e&&e.message||''))throw e;
   if(++n>=tries){if(e.res)return e.res;throw e}
   var delay=Math.min(8000,base*Math.pow(2,n-1))*(0.75+Math.random()*0.5);
   return new Promise(function(resolve){setTimeout(resolve,delay)}).then(go);
  });
 }
 return go();
};
function ready(f){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',f):f()}
ready(function(){
 /* network banner */
 var net=document.createElement('div');net.id='attNet';net.setAttribute('role','status');net.setAttribute('aria-live','polite');document.body.appendChild(net);var hide;
 function say(t,c,keep){net.textContent=t;net.className='show '+(c||'');clearTimeout(hide);if(!keep)hide=setTimeout(function(){net.className=''},2800)}
 window.addEventListener('offline',function(){say('You are offline. Some features may be unavailable until you reconnect.','',true)});
 window.addEventListener('online',function(){say('Connection restored.','ok')});
 if(navigator.onLine===false)say('You are offline.','',true);
 /* settings panel */
 var b=document.createElement('button');b.id='attSetBtn';b.type='button';b.setAttribute('aria-label','Display settings');b.setAttribute('aria-expanded','false');
 b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
 var p=document.createElement('div');p.id='attSetPanel';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-label','Display settings');
 function seg(label,key,opts,def){return '<h4>'+label+'</h4><div class="att-seg" role="radiogroup" aria-label="'+label+'" data-k="'+key+'">'+opts.map(function(o){return '<button type="button" role="radio" data-v="'+o[0]+'" aria-checked="'+(LS.get(key,def)===o[0])+'">'+o[1]+'</button>'}).join('')+'</div>'}
 p.innerHTML=seg('APPEARANCE','attenro_theme',[['light','Light'],['dark','Dark'],['system','System']],'dark')+seg('MOTION','attenro_motion',[['standard','Standard'],['reduced','Reduced']],'standard')+'<h4>DATA</h4><button type="button" class="att-tog" id="attLow" aria-pressed="'+(LS.get('attenro_lowdata','0')==='1')+'">Low-data mode</button>';
 document.body.appendChild(b);document.body.appendChild(p);
 b.onclick=function(){p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden)p.querySelector('button').focus()};
 document.addEventListener('pointerdown',function(e){if(!p.hidden&&!p.contains(e.target)&&!b.contains(e.target)){p.hidden=true;b.setAttribute('aria-expanded','false')}});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden){p.hidden=true;b.setAttribute('aria-expanded','false');b.focus()}});
 p.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;if(t.id==='attLow'){var on=t.getAttribute('aria-pressed')!=='true';t.setAttribute('aria-pressed',String(on));LS.set('attenro_lowdata',on?'1':'0')}else{var g=t.parentNode,k=g.getAttribute('data-k');LS.set(k,t.getAttribute('data-v'));[].forEach.call(g.children,function(x){x.setAttribute('aria-checked',String(x===t))})}applyTheme();applyPrefs()});
 /* boot loader */
 var boot=document.getElementById('attBoot');
 if(boot){var st=boot.querySelector('p'),msgs=['Preparing your experience','Loading workspace'],i=0,iv=setInterval(function(){st.textContent=msgs[Math.min(++i,msgs.length-1)]},1400);
  var fin=function(){clearInterval(iv);boot.classList.add('done');setTimeout(function(){boot.remove()},500);if(!window.supabase)say('The Supabase library did not load. Check your connection and reload.','',true)};
  var t0=Date.now();function go(){setTimeout(fin,Math.max(0,500-(Date.now()-t0)))}
  document.readyState==='complete'?go():window.addEventListener('load',go);
  setTimeout(function(){if(document.getElementById('attBoot')){st.textContent='Slow connection detected — still trying…';boot.classList.add('slow')}},8000);
  setTimeout(function(){if(document.getElementById('attBoot'))fin()},15000);
  boot.querySelector('button').onclick=function(){location.reload()}}
 /* DUEL stepper */
 var views=['vGate','vHome','vSetup','vLobby','vGame','vResult'],host=document.getElementById('vHome');
 if(host&&document.getElementById('vLobby')){var s=document.createElement('div');s.id='attSteps';s.setAttribute('aria-label','Duel progress');s.innerHTML='<span>1 Choose setup</span><span>2 Invite opponent</span><span>3 Both ready</span><span>4 Match begins</span>';host.parentNode.insertBefore(s,host);
  var upd=function(){var vis=function(id){var e=document.getElementById(id);return e&&getComputedStyle(e).display!=='none'&&!e.hidden};var n=vis('vGame')||vis('vResult')?4:vis('vLobby')?(document.getElementById('readyBtn')&&/unready|ready!/i.test(document.getElementById('readyBtn').textContent)?3:2):1;[].forEach.call(s.children,function(c,j){var v=j+1===n?'on':j+1<n?'past':'';if(c.className!==v)c.className=v})};var raf=0,sched=function(m){if(m&&m.every(function(r){return s.contains(r.target)}))return;if(raf)return;raf=requestAnimationFrame(function(){raf=0;upd()})};
  new MutationObserver(sched).observe(document.getElementById('vHome').parentNode,{attributes:true,subtree:true,attributeFilter:['class','hidden']});upd()}
 /* ADMIN directory (index only): newest first, paging, server search, real totals */
 if(typeof window.loadAdminUsers==='function'&&document.getElementById('adminUserRows')){
  var A={n:0,size:25,total:null,students:null,done:false,busy:false,q:''},orig=window.renderAdminUsers,tbody=document.getElementById('adminUserRows');
  var more=document.createElement('button');more.className='att-admin-more';more.type='button';more.textContent='Load more';more.hidden=true;tbody.closest('.admin-table-wrap').after(more);
  var $=function(i){return document.getElementById(i)},dt=function(r){return Date.parse(r.created_at||r.joined_at||'')||0};
  window.renderAdminUsers=function(rows){orig(rows);if(A.total!=null)$('adminTotalUsers').textContent=A.total;if(A.students!=null)$('adminStudentCount').textContent=A.students};
  async function load(reset){
   if(!isAttenroAdmin()){updateAdminNavigation();return}if(A.busy)return;
   if(reset){A.n=0;A.done=false;adminUsersCache=[]}A.busy=true;more.disabled=true;
   $('adminDirectoryStatus').textContent='Loading';
   if(reset)tbody.innerHTML='<tr><td colspan="4"><div class="admin-state"><i class="fa-solid fa-spinner fa-spin"></i>Loading learner directory…</div></td></tr>';
   if(!supabaseClient){$('adminDirectoryStatus').textContent='Offline';tbody.innerHTML='<tr><td colspan="4"><div class="admin-state">Supabase connection is unavailable. <button class="att-admin-more" onclick="loadAdminUsers()">Retry</button></div></td></tr>';A.busy=false;return}
   try{
    var q=A.q.replace(/[,()%*\\"']/g,' ').replace(/\s+/g,' ').trim();
    var build=function(ordered){var r=supabaseClient.from('user_directory').select('*',{count:'exact'});if(q)r=r.or('full_name.ilike.%'+q+'%,email.ilike.%'+q+'%,profession.ilike.%'+q+'%,city.ilike.%'+q+'%');if(ordered)r=r.order('created_at',{ascending:false});return r.range(A.n,A.n+A.size-1)};
    var res=await attenroRetry(function(){return build(true)});
    if(res.error&&/created_at|column/i.test(res.error.message||''))res=await attenroRetry(function(){return build(false)});
    if(res.error)throw res.error;
    var rows=res.data||[];adminUsersCache=adminUsersCache.concat(rows);adminUsersCache.sort(function(a,b){return dt(b)-dt(a)});
    A.n+=rows.length;A.total=res.count!=null?res.count:adminUsersCache.length;A.done=rows.length<A.size||A.n>=A.total;
    if(reset&&!q){try{var s=await supabaseClient.from('user_directory').select('*',{count:'exact',head:true}).ilike('profession','%student%');A.students=s.error?null:s.count}catch(e){}}
    $('adminDirectoryStatus').textContent='Connected';$('adminLastUpdated').textContent='Updated '+new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})+' · showing '+adminUsersCache.length+' of '+A.total+' (newest first)';
    window.renderAdminUsers(adminUsersCache);
   }catch(e){console.error('ATTENRO admin directory:',e);$('adminDirectoryStatus').textContent='Error';$('adminLastUpdated').textContent=navigator.onLine?'Could not load. Check Supabase RLS and the user_directory table.':'You are offline.';
    if(reset)tbody.innerHTML='<tr><td colspan="4"><div class="admin-state">Could not load the directory. <button class="att-admin-more" onclick="loadAdminUsers()">Retry</button></div></td></tr>'}
   A.busy=false;more.disabled=false;more.hidden=A.done}
  window.loadAdminUsers=function(){return load(true)};more.onclick=function(){load(false)};
  var inp=$('adminUserSearch'),tm;if(inp){inp.removeAttribute('oninput');inp.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){A.q=inp.value;load(true)},350)})}
  window.addEventListener('online',function(){if(!$('adminPage')||getComputedStyle($('adminPage')).display!=='none')if(!adminUsersCache.length)load(true)})}
});
})();
