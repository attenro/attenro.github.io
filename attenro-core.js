/* ATTENRO core: Light/Dark/System, settings, boot loader, network status, retry helper, admin directory */
(function(){'use strict';
var H=document.documentElement,LS={get:function(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var mq=window.matchMedia?matchMedia('(prefers-color-scheme: light)'):null;
function ensureSvg(){if(document.getElementById('attLightSvg')||!document.body)return;var d=document.createElement('div');d.id='attLightSvg';d.setAttribute('aria-hidden','true');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';d.innerHTML='<svg width="0" height="0" focusable="false"><filter id="attLight" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="180"/><feComponentTransfer><feFuncR type="linear" slope="-0.8706" intercept="0.9843"/><feFuncG type="linear" slope="-0.8902" intercept="0.9804"/><feFuncB type="linear" slope="-0.749" intercept="1"/></feComponentTransfer><feColorMatrix type="saturate" values="1.45"/></filter></svg>';document.body.appendChild(d)}
function applyTheme(){ensureSvg();var c=LS.get('attenro_theme','dark'),eff=c==='system'?(mq&&mq.matches?'light':'dark'):c;H.setAttribute('data-att-theme',c);H.setAttribute('data-att-applied',eff);var m=document.querySelector('meta[name=theme-color]');if(m)m.content=eff==='light'?'#ece8f8':'#0b0716';var h=document.getElementById('attThemeHint');if(h)h.textContent=c==='system'?'Following your device: '+(eff==='light'?'Light':'Dark')+' right now':eff==='light'?'Bright and clean for daytime':'Deep aurora, easy on the eyes'}
function setTheme(v,ev){var go=function(){LS.set('attenro_theme',v);applyTheme()};
 var reduce=LS.get('attenro_motion','standard')==='reduced'||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
 if(!reduce&&document.startViewTransition){var x=ev&&ev.clientX!=null?ev.clientX:innerWidth/2,y=ev&&ev.clientY!=null?ev.clientY:innerHeight,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  try{var t=document.startViewTransition(go);t.ready.then(function(){H.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},{duration:700,easing:'cubic-bezier(.2,.75,.25,1)',pseudoElement:'::view-transition-new(root)'})}).catch(function(){});return}catch(e){}}
 H.classList.add('att-theming');go();setTimeout(function(){H.classList.remove('att-theming')},550)}
function applyPrefs(){H.setAttribute('data-att-motion',LS.get('attenro_motion','standard'));H.setAttribute('data-att-lowdata',LS.get('attenro_lowdata','0'))}
if(mq){(mq.addEventListener?mq.addEventListener.bind(mq,'change'):mq.addListener.bind(mq))(function(){if(LS.get('attenro_theme','dark')==='system')applyTheme()})}
H.classList.add('att-js');applyTheme();applyPrefs();
/* retry helper: only for idempotent calls (reads). Writes must be idempotent server-side before using. */
window.attenroRetry=function(fn,o){o=o||{};var tries=o.tries||3,base=o.base||600,tmo=o.timeout||12000,n=0;
 function once(){return Promise.race([Promise.resolve().then(fn),new Promise(function(_,r){setTimeout(function(){r(Object.assign(new Error('timeout'),{transient:true}))},tmo)})])}
 function go(){return once().then(function(res){if(res&&res.error&&(res.error.status>=500||/fetch|network|timeout/i.test(res.error.message||''))){throw Object.assign(new Error(res.error.message),{transient:true,res:res})}return res}).catch(function(e){if(!(e&&e.transient)&&!/fetch|network/i.test(e&&e.message||''))throw e;if(++n>=tries){if(e.res)return e.res;throw e}
  var d=Math.min(8000,base*Math.pow(2,n-1))*(0.6+Math.random()*0.8);return new Promise(function(r){setTimeout(r,d)}).then(go)})}
 return go()};
function ready(f){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',f):f()}
ready(function(){
 /* network banner */
 var net=document.createElement('div');net.id='attNet';net.setAttribute('role','status');net.setAttribute('aria-live','polite');document.body.appendChild(net);var hide;
 function say(t,c,keep){net.textContent=t;net.className='show '+(c||'');clearTimeout(hide);if(!keep)hide=setTimeout(function(){net.className=''},2800)}
 window.addEventListener('offline',function(){say('You are offline. Your progress on this device is kept; changes sync only after reconnecting.','',true)});
 window.addEventListener('online',function(){say('Reconnecting…','wait');setTimeout(function(){say('Back online','ok')},900)});
 if(navigator.onLine===false)say('You are offline.','',true);
 /* settings panel */
 var b=document.createElement('button');b.id='attSetBtn';b.type='button';b.setAttribute('aria-label','Display settings');b.setAttribute('aria-expanded','false');
 b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
 var p=document.createElement('div');p.id='attSetPanel';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-label','Display settings');
 var IC={light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',system:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'};
 function seg(label,key,opts,def){var cur=LS.get(key,def),idx=Math.max(0,opts.map(function(o){return o[0]}).indexOf(cur));return '<h4>'+label+'</h4><div class="att-seg" role="radiogroup" aria-label="'+label+'" data-k="'+key+'" style="--n:'+opts.length+';--i:'+idx+'">'+opts.map(function(o){return '<button type="button" role="radio" data-v="'+o[0]+'" aria-checked="'+(cur===o[0])+'">'+(IC[o[0]]||'')+o[1]+'</button>'}).join('')+'</div>'}
 p.innerHTML=seg('APPEARANCE','attenro_theme',[['light','Light'],['dark','Dark'],['system','System']],'dark')+'<small id="attThemeHint"></small>'+seg('MOTION','attenro_motion',[['standard','Standard'],['reduced','Reduced']],'standard')+'<h4>DATA</h4><button type="button" class="att-tog" id="attLow" aria-pressed="'+(LS.get('attenro_lowdata','0')==='1')+'">Low-data mode</button>';
 document.body.appendChild(b);document.body.appendChild(p);
 b.onclick=function(){p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden)p.querySelector('button').focus()};
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden){p.hidden=true;b.setAttribute('aria-expanded','false');b.focus()}});
 p.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;if(t.id==='attLow'){var on=t.getAttribute('aria-pressed')!=='true';t.setAttribute('aria-pressed',String(on));LS.set('attenro_lowdata',on?'1':'0');applyPrefs();return}
  var g=t.parentNode,k=g.getAttribute('data-k'),v=t.getAttribute('data-v');[].forEach.call(g.children,function(x,j){var on=x===t;x.setAttribute('aria-checked',String(on));if(on)g.style.setProperty('--i',j)});
  if(k==='attenro_theme')setTheme(v,e);else{LS.set(k,v);applyPrefs()}});
 applyTheme();
 /* scroll progress + inner-card reveal */
 var pr=document.createElement('div');pr.id='attProg';document.body.appendChild(pr);var pt=0;
 function prog(){pt=0;var h=document.documentElement.scrollHeight-innerHeight;pr.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')'}
 addEventListener('scroll',function(){if(!pt)pt=requestAnimationFrame(prog)},{passive:true});prog();
 if('IntersectionObserver' in window&&!document.getElementById('vHome')){
  var sel='.att-problem-card,.att-class-card,.att-flow-step,.att-diff-row,.att-price-card,.academic-choice,.admin-stat,.mode-card,.reminder,.support,.faq-item,.att-promise-grid>*,.att-scope-grid>*,.att-story-grid>*';
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(!en.isIntersecting)return;var el=en.target;io.unobserve(el);el.classList.add('att-in');setTimeout(function(){el.removeAttribute('data-att-r');el.classList.remove('att-in');el.style.removeProperty('--d')},1400)})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  var seen=new WeakSet(),scan=function(){[].forEach.call(document.querySelectorAll(sel),function(el){if(seen.has(el))return;seen.add(el);var sib=el.parentNode?[].indexOf.call(el.parentNode.children,el):0;el.setAttribute('data-att-r','');el.style.setProperty('--d',Math.min(sib,6)*70+'ms');io.observe(el)})};
  scan();var mo=new MutationObserver(function(){clearTimeout(scan.t);scan.t=setTimeout(scan,200)});mo.observe(document.body,{childList:true,subtree:true})}
 /* boot loader */
 var boot=document.getElementById('attBoot');
 if(boot){var st=boot.querySelector('p'),msgs=['Connecting securely','Loading workspace'],i=0,iv=setInterval(function(){st.textContent=msgs[Math.min(++i,msgs.length-1)]},1400);
  var fin=function(){clearInterval(iv);boot.classList.add('done');setTimeout(function(){boot.remove()},500);if(!window.supabase)say('Secure services could not load. Check your connection and reload.','',true)};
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
    var q=A.q.replace(/[,()%*\\]/g,' ').trim();
    var build=function(ordered){var r=supabaseClient.from('user_directory').select('*',{count:'exact'});if(q)r=r.or('full_name.ilike.%'+q+'%,email.ilike.%'+q+'%');if(ordered)r=r.order('created_at',{ascending:false});return r.range(A.n,A.n+A.size-1)};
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
  window.addEventListener('online',function(){var adminPage=$('section-admin');if(adminPage&&!adminPage.classList.contains('hidden')&&!adminUsersCache.length)load(true)})}
});
})();
