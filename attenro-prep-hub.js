/* ATTENRO PREP HUB — student practice, mistakes, insights and exam planning */
(function(){
"use strict";
const $=id=>document.getElementById(id);
let mistakeFilter="active";
let prepInitialised=false;
const todayKey=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const userKey=()=>{try{return (currentUser&&currentUser.id)||"guest"}catch(e){return "guest"}};
const storageKey=name=>"attenro_prep_"+userKey()+"_"+name;
function readStore(name,fallback){try{const raw=localStorage.getItem(storageKey(name));return raw?JSON.parse(raw):fallback}catch(e){return fallback}}
function writeStore(name,value){try{localStorage.setItem(storageKey(name),JSON.stringify(value));return true}catch(e){return false}}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function subjectsFor(cls,stream){const entry=academicSubjects[String(cls)];if(!entry)return [];return String(cls)==="10"?entry:(entry[stream]||[])}
function currentStudentName(){let n="Learner";try{n=(currentUser&&currentUser.user_metadata&&(currentUser.user_metadata.full_name||currentUser.user_metadata.name))||(currentUser&&currentUser.name)||$("profileName")?.textContent||"Learner"}catch(e){}return String(n).trim()||"Learner"}
function historyKey(){return "attenro_academic_results_"+userKey()}
function getHistory(){try{return JSON.parse(localStorage.getItem(historyKey())||"[]")}catch(e){return []}}
function getMistakes(){return readStore("mistakes",[])}
function setStatus(id,msg,kind){const e=$(id);if(!e)return;e.textContent=msg;e.className="prep-status"+(kind?" "+kind:"")}
function fillSubjectSelect(classId,streamId,subjectId){
 const cls=$(classId).value;
 const stream=$(streamId).value||"Commerce";
 const streamWrap=$(streamId).closest(".prep-field");
 if(streamWrap)streamWrap.classList.toggle("hidden",cls==="10");
 const list=subjectsFor(cls,stream);
 const sel=$(subjectId),old=sel.value;
 sel.innerHTML='<option value="">Choose a subject</option>'+list.map(s=>'<option value="'+esc(s[0])+'">'+esc(s[0])+'</option>').join("");
 if(list.some(s=>s[0]===old))sel.value=old;
}
function fillPracticeChapters(){
 const cls=$("prepClassSelect").value,stream=$("prepStreamSelect").value||"Commerce",subject=$("prepSubjectSelect").value;
 const sel=$("prepChapterSelect");
 const available=(ATTENRO_QUESTION_BANK||[]).filter(q=>q.className===String(cls)&&q.subject===subject);
 const chapters=[...new Set(available.map(q=>q.chapter))];
 sel.innerHTML='<option value="">Choose a chapter</option>'+chapters.map(ch=>'<option value="'+esc(ch)+'">'+esc(ch)+' · '+available.filter(q=>q.chapter===ch).length+' Q</option>').join("");
 $("prepDifficultySelect").value="Mixed";
 setStatus("prepPracticeStatus",chapters.length?"Published practice sets found in "+chapters.length+" chapters.":"No published questions for this selection yet.",chapters.length?"good":"warn");
}
function setupPracticeSelectors(){
 fillSubjectSelect("prepClassSelect","prepStreamSelect","prepSubjectSelect");
 fillPracticeChapters();
}
function updateSyllabusSubjects(){
 fillSubjectSelect("prepSyllabusClass","prepSyllabusStream","prepSyllabusSubject");
 renderSyllabus();
}
function renderSyllabus(){
 const cls=$("prepSyllabusClass").value,stream=$("prepSyllabusStream").value||"Commerce",subject=$("prepSyllabusSubject").value;
 const tuple=subjectsFor(cls,stream).find(s=>s[0]===subject);
 const list=$("prepSyllabusList");
 if(!tuple){list.innerHTML='<div class="prep-empty"><i class="fa-solid fa-book-open"></i>Choose a class, stream and subject to track your syllabus.</div>';$("prepSyllabusProgress").style.width="0%";$("prepSyllabusPercent").textContent="0% tracked";return}
 const statuses=readStore("syllabus",{});
 const rows=tuple[2].map(ch=>{
  const key=[cls,cls==="10"?"":stream,subject,ch].join("|");
  const status=statuses[key]||"not-started";
  const questions=(ATTENRO_QUESTION_BANK||[]).filter(q=>q.className===String(cls)&&q.subject===subject&&q.chapter===ch).length;
  return '<div class="prep-syllabus-row"><div><strong>'+esc(ch)+'</strong><small>'+questions+' practice questions available</small></div><select data-syllabus-key="'+esc(key)+'" aria-label="Progress for '+esc(ch)+'"><option value="not-started" '+(status==="not-started"?"selected":"")+'>Not started</option><option value="learning" '+(status==="learning"?"selected":"")+'>Learning</option><option value="practised" '+(status==="practised"?"selected":"")+'>Practised</option><option value="revised" '+(status==="revised"?"selected":"")+'>Revised</option></select></div>';
 }).join("");
 list.innerHTML=rows||'<div class="prep-empty">No chapters are listed for this subject.</div>';
 const complete=tuple[2].filter(ch=>["practised","revised"].includes(statuses[[cls,cls==="10"?"":stream,subject,ch].join("|")])).length;
 const pct=tuple[2].length?Math.round(complete/tuple[2].length*100):0;
 $("prepSyllabusProgress").style.width=pct+"%";
 $("prepSyllabusPercent").textContent=pct+"% tracked · "+complete+"/"+tuple[2].length+" practised or revised";
}
function syllabusChange(select){const statuses=readStore("syllabus",{});statuses[select.dataset.syllabusKey]=select.value;writeStore("syllabus",statuses);renderSyllabus()}
function practiceDetails(cls,stream,subject,chapter){
 $("prepClassSelect").value=String(cls);
 $("prepStreamSelect").value=stream||"Commerce";
 fillSubjectSelect("prepClassSelect","prepStreamSelect","prepSubjectSelect");
 $("prepSubjectSelect").value=subject;
 fillPracticeChapters();
 $("prepChapterSelect").value=chapter;
 $("prepPracticePanel").scrollIntoView({behavior:"smooth",block:"center"});
}
function startPractice(){
 const cls=$("prepClassSelect").value,stream=$("prepStreamSelect").value||"Commerce",subject=$("prepSubjectSelect").value,chapter=$("prepChapterSelect").value;
 if(!subject||!chapter){setStatus("prepPracticeStatus","Choose a class, subject and chapter first.","warn");return}
 const tuple=subjectsFor(cls,stream).find(s=>s[0]===subject);
 if(!tuple){setStatus("prepPracticeStatus","That subject selection is unavailable.","warn");return}
 const difficulty=$("prepDifficultySelect").value;
 const pool=(ATTENRO_QUESTION_BANK||[]).filter(q=>q.className===String(cls)&&q.subject===subject&&q.chapter===chapter&&(difficulty==="Mixed"||q.difficulty===difficulty));
 if(!pool.length){setStatus("prepPracticeStatus","No questions match this level yet. Try All available levels or another chapter.","warn");return}
 academicState.class=String(cls);academicState.stream=cls==="10"?null:stream;academicState.subject=tuple;academicState.book=null;academicState.chapters=[chapter];
 $("academicStudentName").value=currentStudentName();
 $("academicTestTitle").value=chapter+" · "+( $("prepSessionMode").value==="quick"?"Quick Practice":"Prep Hub Practice");
 $("academicSessionMode").value=$("prepSessionMode").value;
 $("academicDifficulty").value=difficulty;
 $("academicQuestionCount").value=String(Math.min(Number($("prepQuestionCount").value)||10,pool.length));
 $("academicTimeLimit").value=$("prepSessionMode").value==="quick"?"10":String($("prepTimeLimit").value||"15");
 academicStartAssessment();
}
function questionIdentity(q){return String(q.id||[q.className,q.subject,q.chapter,q.text].join("|"))}
function cloneQuestion(q){return {id:q.id||null,className:q.className||"",subject:q.subject||"",chapter:q.chapter||"",text:q.text||"",options:Array.isArray(q.options)?q.options.slice():[],answer:Number(q.answer),explanation:q.explanation||"",difficulty:q.difficulty||"Mixed",marks:Number(q.marks)||1}}
function storeMistakes(review,setup){
 const list=getMistakes(),byId=new Map(list.map((m,i)=>[m.questionId,i]));
 review.forEach(item=>{
  const q=item.q||{},id=questionIdentity(q),index=byId.get(id),old=index==null?null:list[index],now=new Date().toISOString();
  if(!item.correct){
   const record={questionId:id,question:cloneQuestion(q),wrongAnswer:Number.isInteger(item.chosen)?item.chosen:null,wrongCount:(old?.wrongCount||0)+1,correctStreak:0,active:true,mastered:false,firstWrongAt:old?.firstWrongAt||now,lastWrongAt:now,lastSeenAt:now,source:setup?.source||"practice"};
   if(index==null){byId.set(id,list.length);list.unshift(record)}else list[index]=record;
  }else if(old){
   old.question=cloneQuestion(q);old.correctStreak=(old.correctStreak||0)+1;old.lastSeenAt=now;
   if(old.correctStreak>=2){old.mastered=true;old.active=false;old.masteredAt=now}
   list[index]=old;
  }
 });
 writeStore("mistakes",list.slice(0,500));
}
window.prepStoreMistakes=storeMistakes;
function startMistakePractice(id){
 const all=getMistakes().filter(m=>!m.mastered&&m.question&&Array.isArray(m.question.options)&&m.question.options.length);
 const chosen=id?all.filter(m=>m.questionId===id):all.slice(0,20);
 if(!chosen.length){setStatus("prepMistakeStatus","Your active Mistake Book is empty. Questions you get wrong in practice will appear here.","good");return}
 const items=chosen.map(m=>m.question);
 const minutes=Math.max(10,Math.ceil(items.length*1.2));
 const chapters=[...new Set(items.map(q=>q.chapter))];
 const subjects=[...new Set(items.map(q=>q.subject))];
 const classes=[...new Set(items.map(q=>q.className))];
 const setup={board:"CBSE",studentName:currentStudentName(),class:classes.length===1?classes[0]:"Mixed",stream:null,subject:subjects.length===1?subjects[0]:"Mixed subjects",chapters,title:"Mistake Book Reattempt",difficulty:"Mixed",mode:"learn",requestedQuestions:items.length,questions:items.length,minutes,createdAt:new Date().toISOString(),source:"mistake-book"};
 attenroQuiz={items,index:0,answers:{},startedAt:Date.now(),seconds:minutes*60,setup};
 $("quizTitle").textContent=setup.title;
 $("quizMeta").textContent="PREP HUB · MISTAKE BOOK · LEARNING MODE";
 $("quizIdentity").textContent="Reviewing "+items.length+" saved questions · "+setup.subject+" · "+chapters.join(" · ");
 $("quizTimer").textContent=String(minutes).padStart(2,"0")+":00";
 const quizOverlay=$("academicQuizOverlay");clearTimeout(window.attQuizCloseTimer);quizOverlay.classList.remove("prep-closing");quizOverlay.classList.add("show");
 academicQuizRender();
 clearInterval(attenroQuiz.timer);
 attenroQuiz.timer=setInterval(()=>{if(!attenroQuiz.items.length)return;attenroQuiz.seconds=Math.max(0,attenroQuiz.seconds-1);const el=$("quizTimer");el.textContent=String(Math.floor(attenroQuiz.seconds/60)).padStart(2,"0")+":"+String(attenroQuiz.seconds%60).padStart(2,"0");if(attenroQuiz.seconds===0)academicQuizFinish()},1000);
}
function removeMistake(id){writeStore("mistakes",getMistakes().filter(m=>m.questionId!==id));render()}
function setMistakeFilter(filter){mistakeFilter=filter;renderMistakes()}
function renderMistakes(){
 const all=getMistakes(),active=all.filter(m=>!m.mastered),mastered=all.filter(m=>m.mastered);
 $("prepMistakeActiveCount").textContent=active.length;
 $("prepMistakeMasteredCount").textContent=mastered.length;
 document.querySelectorAll("[data-prep-mistake-filter]").forEach(b=>b.classList.toggle("active",b.dataset.prepMistakeFilter===mistakeFilter));
 const items=(mistakeFilter==="mastered"?mastered:active).slice(0,30),list=$("prepMistakeList");
 if(!items.length){list.innerHTML='<div class="prep-empty"><i class="fa-solid fa-book-open"></i>'+(mistakeFilter==="mastered"?"No questions mastered yet. Reattempt saved mistakes to build your mastery record.":"No saved mistakes yet. Incorrect answers from your practice sessions will be collected here automatically.")+'</div>';$("prepMistakeStatus").textContent=active.length+" active · "+mastered.length+" mastered";return}
 list.innerHTML=items.map(m=>{
  const q=m.question||{};
  const attempted=Number.isInteger(m.wrongAnswer)?(q.options||[])[m.wrongAnswer]:"Not answered";
  const correct=(q.options||[])[q.answer]||"—";
  return '<div class="prep-list-row"><div><div class="prep-row-title">'+esc(q.text)+'</div><div class="prep-row-meta">'+esc(q.subject)+' · '+esc(q.chapter)+' · '+(m.wrongCount||1)+' incorrect attempt(s)'+(m.mastered?" · Mastered":"")+'</div><div class="prep-row-explain">Your answer: <b>'+esc(attempted)+'</b> · Correct: <b>'+esc(correct)+'</b><br>'+esc(q.explanation||"Review this concept and try again.")+'</div></div><div class="prep-row-actions">'+(!m.mastered?'<button type="button" data-mistake-retry="'+esc(m.questionId)+'">Retry</button>':'')+'<button type="button" data-mistake-remove="'+esc(m.questionId)+'">Remove</button></div></div>';
 }).join("");
 $("prepMistakeStatus").textContent=active.length+" active · "+mastered.length+" mastered";
}
function weaknessData(){
 const groups=new Map();
 getHistory().forEach(attempt=>(attempt.questionResults||[]).forEach(r=>{
  const key=[r.className,r.subject,r.chapter].join("|");
  if(!groups.has(key))groups.set(key,{className:r.className,subject:r.subject,chapter:r.chapter,total:0,correct:0});
  const g=groups.get(key);g.total++;if(r.correct)g.correct++;
 }));
 return [...groups.values()].map(g=>({...g,accuracy:Math.round(g.correct/g.total*100),incorrect:g.total-g.correct})).sort((a,b)=>a.accuracy-b.accuracy||b.total-a.total);
}
function renderWeakness(){
 const all=weaknessData(),reliable=all.filter(x=>x.total>=3),weak=reliable.filter(x=>x.accuracy<75).slice(0,6);
 const list=$("prepWeakList");
 if(weak.length){
  list.innerHTML=weak.map(w=>'<div class="prep-weak-row"><div><div class="prep-weak-name">'+esc(w.subject)+' · '+esc(w.chapter)+'</div><div class="prep-weak-meta">Class '+esc(w.className)+' · '+w.correct+'/'+w.total+' correct</div><div class="prep-meter"><span style="width:'+w.accuracy+'%"></span></div></div><div class="prep-accuracy '+(w.accuracy<50?"low":"mid")+'">'+w.accuracy+'%</div></div>').join("");
 }else{
  const msg=all.length?"Your recent accuracy is looking steady. Keep practising to maintain it.":"Insights will appear after you complete practice sessions. We need at least 3 recorded answers in a chapter before flagging it as a possible focus area.";
  list.innerHTML='<div class="prep-empty"><i class="fa-solid fa-chart-line"></i>'+esc(msg)+'</div>';
 }
 $("prepWeakCount").textContent=weak.length+" focus areas";
 return {all,reliable,weak};
}
function nextMove(){
 const weak=weaknessData().filter(x=>x.total>=3&&x.accuracy<75).sort((a,b)=>a.accuracy-b.accuracy)[0];
 const pending=getMistakes().filter(m=>!m.mastered);
 if(weak)return {title:"Give "+weak.chapter+" another focused round.",desc:weak.subject+" · Class "+weak.className+" · "+weak.accuracy+"% recent accuracy across "+weak.total+" answers.",label:"Practise this chapter",type:"weak",item:weak};
 if(pending.length)return {title:"Clear a few saved mistakes.",desc:pending.length+" question(s) are waiting in your Mistake Book. Revisit them while the concepts are fresh.",label:"Retry my mistakes",type:"mistakes"};
 return {title:"Build your first practice signal.",desc:"Choose a chapter and complete a short practice. PREP HUB will use your answers to build personal insights.",label:"Start a quick practice",type:"practice"};
}
function doRecommended(){
 const move=nextMove();
 if(move.type==="weak"){practiceDetails(move.item.className,guessStream(move.item.className,move.item.subject),move.item.subject,move.item.chapter);startPractice();return}
 if(move.type==="mistakes"){startMistakePractice();return}
 $("prepPracticePanel").scrollIntoView({behavior:"smooth",block:"center"});
 $("prepSessionMode").value="quick";
}
function guessStream(cls,subject){if(String(cls)==="10")return "";const groups=academicSubjects[String(cls)]||{};for(const stream of Object.keys(groups))if(groups[stream].some(s=>s[0]===subject))return stream;return "Commerce"}
function renderExams(){
 const exams=readStore("exams",[]).sort((a,b)=>a.date.localeCompare(b.date));
 const upcoming=exams.filter(e=>e.date>=todayKey());
 const next=upcoming[0];
 if(next){
  const diff=Math.round((new Date(next.date+"T00:00:00")-new Date(todayKey()+"T00:00:00"))/86400000);
  $("prepExamCountdown").textContent=diff===0?"TODAY":diff+" DAYS";
  $("prepExamCountdownName").textContent=next.name+" · "+(next.subject||"Exam");
 }else{$("prepExamCountdown").textContent="—";$("prepExamCountdownName").textContent="Add an exam date to start your countdown."}
 const list=$("prepExamList");
 if(!exams.length){list.innerHTML='<div class="prep-empty"><i class="fa-solid fa-calendar-days"></i>No exams added yet. Add your next exam date to see a countdown here.</div>';return}
 list.innerHTML=exams.map(e=>{
  const diff=Math.round((new Date(e.date+"T00:00:00")-new Date(todayKey()+"T00:00:00"))/86400000);
  const stamp=diff<0?Math.abs(diff)+" days ago":diff===0?"Today":diff+" days left";
  return '<div class="prep-exam-item"><div><div class="prep-row-title">'+esc(e.name)+'</div><div class="prep-row-meta">'+esc(e.subject||"Exam")+' · '+new Date(e.date+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})+'</div></div><div class="prep-exam-date">'+stamp+'<small><button type="button" data-exam-delete="'+esc(e.id)+'">Remove</button></small></div></div>';
 }).join("");
}
function addExam(event){
 event.preventDefault();
 const name=$("prepExamName").value.trim(),subject=$("prepExamSubject").value.trim(),date=$("prepExamDate").value;
 if(!name||!date)return;
 const list=readStore("exams",[]);list.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,subject,date});
 writeStore("exams",list);$("prepExamForm").reset();renderExams();
}
function deleteExam(id){writeStore("exams",readStore("exams",[]).filter(e=>e.id!==id));renderExams()}
function renderTasks(){
 let tasks=[];try{tasks=getPlannerTasks()}catch(e){}
 const today=tasks.filter(t=>t.date===todayKey());
 const list=$("prepTaskList");
 if(!today.length){list.innerHTML='<div class="prep-empty"><i class="fa-solid fa-list-check"></i>No study goals for today. Add one small, achievable task to begin.</div>';return}
 list.innerHTML=today.map(t=>'<div class="prep-task-row '+(t.done?"done":"")+'"><input type="checkbox" data-task-toggle="'+esc(t.id)+'" '+(t.done?"checked":"")+' aria-label="Complete '+esc(t.title)+'"><div><div class="task-name">'+esc(t.title)+'</div><small>'+(t.done?"Completed":"Today · Study goal")+'</small></div><button type="button" data-task-delete="'+esc(t.id)+'" aria-label="Delete task"><i class="fa-solid fa-xmark"></i></button></div>').join("");
}
function addTask(event){
 event.preventDefault();const title=$("prepTaskName").value.trim();if(!title)return;
 const tasks=getPlannerTasks();tasks.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),title,date:todayKey(),done:false,createdAt:new Date().toISOString()});
 savePlannerTasks(tasks);$("prepTaskName").value="";renderTasks();try{renderCalendar()}catch(e){}
}
function toggleTask(id){const tasks=getPlannerTasks().map(t=>t.id===id?{...t,done:!t.done}:t);savePlannerTasks(tasks);renderTasks();try{renderCalendar()}catch(e){}}
function deleteTask(id){savePlannerTasks(getPlannerTasks().filter(t=>t.id!==id));renderTasks();try{renderCalendar()}catch(e){}}
function buildSectionNavigation(){
 const hub=$("section-prep-hub"),hero=hub&&hub.querySelector(".prep-hero");
 if(!hub||!hero||hub.querySelector(".prep-section-nav"))return;
 const groups=[...hub.querySelectorAll(".prep-category-title")];
 const ids=["prep-group-practice","prep-group-review","prep-group-plan"];
 const labels=[["01","Practice & analyse","fa-crosshairs"],["02","Review & prepare","fa-book-open"],["03","Plan & track","fa-calendar-check"]];
 groups.forEach((group,i)=>{if(ids[i]){group.id=ids[i];group.setAttribute("tabindex","-1")}});
 const nav=document.createElement("nav");
 nav.className="prep-section-nav";
 nav.setAttribute("aria-label","PREP HUB sections");
 nav.innerHTML='<div class="prep-section-nav-label"><span>YOUR WORKSPACE</span><small>Jump to a section</small></div><div class="prep-section-nav-links">'+labels.map((item,i)=>'<a href="#'+ids[i]+'" data-prep-section-link="'+ids[i]+'"><span>'+item[0]+'</span><i class="fa-solid '+item[2]+'" aria-hidden="true"></i><b>'+item[1]+'</b><i class="fa-solid fa-arrow-down-right" aria-hidden="true"></i></a>').join("")+'</div>';
 hero.insertAdjacentElement("afterend",nav);
 nav.addEventListener("click",event=>{
  const link=event.target.closest("[data-prep-section-link]");
  if(!link)return;
  event.preventDefault();
  const target=$(link.dataset.prepSectionLink);
  if(target)target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  nav.querySelectorAll("a").forEach(a=>a.classList.toggle("active",a===link));
 });
 if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{
   const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
   if(!visible)return;
   nav.querySelectorAll("a").forEach(a=>a.classList.toggle("active",a.dataset.prepSectionLink===visible.target.id));
  },{rootMargin:"-18% 0px -65% 0px",threshold:[0,.15,.4]});
  groups.forEach(group=>observer.observe(group));
 }
}
function render(){
 if(!$("section-prep-hub"))return;
 const history=getHistory(),mistakes=getMistakes(),active=mistakes.filter(m=>!m.mastered);
 const average=history.length?Math.round(history.reduce((n,x)=>n+(Number(x.score)||0),0)/history.length):0;
 $("prepMetricTests").textContent=history.length;
 $("prepMetricAverage").textContent=history.length?average+"%":"—";
 $("prepMetricMistakes").textContent=active.length;
 const mastered=mistakes.filter(m=>m.mastered).length;
 $("prepMetricMastered").textContent=mastered;
 const move=nextMove();
 $("prepNextTitle").textContent=move.title;
 $("prepNextDescription").textContent=move.desc;
 $("prepNextButton").textContent=move.label;
 renderWeakness();renderMistakes();renderExams();renderTasks();renderSyllabus();
}
function init(){
 if(prepInitialised)return;prepInitialised=true;
 setupPracticeSelectors();
 buildSectionNavigation();
 updateSyllabusSubjects();
 $("prepClassSelect").addEventListener("change",setupPracticeSelectors);
 $("prepStreamSelect").addEventListener("change",()=>{fillSubjectSelect("prepClassSelect","prepStreamSelect","prepSubjectSelect");fillPracticeChapters()});
 $("prepSubjectSelect").addEventListener("change",fillPracticeChapters);
 $("prepSyllabusClass").addEventListener("change",updateSyllabusSubjects);
 $("prepSyllabusStream").addEventListener("change",()=>{fillSubjectSelect("prepSyllabusClass","prepSyllabusStream","prepSyllabusSubject");renderSyllabus()});
 $("prepSyllabusSubject").addEventListener("change",renderSyllabus);
 $("prepSyllabusList").addEventListener("change",e=>{if(e.target.matches("[data-syllabus-key]"))syllabusChange(e.target)});
 $("prepMistakeList").addEventListener("click",e=>{const retry=e.target.closest("[data-mistake-retry]"),remove=e.target.closest("[data-mistake-remove]");if(retry)startMistakePractice(retry.dataset.mistakeRetry);if(remove)removeMistake(remove.dataset.mistakeRemove)});
 $("prepMistakeTabs").addEventListener("click",e=>{const b=e.target.closest("[data-prep-mistake-filter]");if(b)setMistakeFilter(b.dataset.prepMistakeFilter)});
 $("prepExamForm").addEventListener("submit",addExam);
 $("prepExamList").addEventListener("click",e=>{const b=e.target.closest("[data-exam-delete]");if(b)deleteExam(b.dataset.examDelete)});
 $("prepTaskForm").addEventListener("submit",addTask);
 $("prepTaskList").addEventListener("change",e=>{const b=e.target.closest("[data-task-toggle]");if(b)toggleTask(b.dataset.taskToggle)});
 $("prepTaskList").addEventListener("click",e=>{const b=e.target.closest("[data-task-delete]");if(b)deleteTask(b.dataset.taskDelete)});
 $("prepStartPractice").addEventListener("click",startPractice);
 $("prepRetryAllMistakes").addEventListener("click",()=>startMistakePractice());
 $("prepNextButton").addEventListener("click",doRecommended);
 $("prepQuickFive").addEventListener("click",()=>{$("prepQuestionCount").value="5";$("prepSessionMode").value="quick";startPractice()});
 $("prepQuickTen").addEventListener("click",()=>{$("prepQuestionCount").value="10";$("prepSessionMode").value="learn";startPractice()});
  $("prepOpenSubjects").addEventListener("click",()=>{const b=document.querySelectorAll(".sidebar .menu")[0]||null;showSection("dashboard",b)});
 render();
}
window.prepRender=render;
window.prepStartMistakePractice=startMistakePractice;
window.prepRunRecommended=doRecommended;
window.prepSyllabusChange=syllabusChange;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();