(() => {
const root=document.getElementById('learning');
let state={xp:0,days:[],turns:{},assessment:null,completed:[],draft:{goal:'Everyday conversation',answers:['','','','','']},attempts:[]};
try{const stored=JSON.parse(localStorage.getItem('mira.learning')||'null');if(stored)state={...state,...stored}}catch{}
let assessing=false,open=false,error='';
const prompts=['In 2–4 sentences, describe your usual day and something you did yesterday.','In 2–4 sentences, explain a future plan or share your opinion on studying online. Say why.'];
const choices=[
 {question:'Choose the correct sentence.',options:['She goes to work every day.','She go to work every day.','She going to work every day.']},
 {question:'Complete: Yesterday, I ___ a friend.',options:['meet','met','have meet']},
 {question:'Complete: If I had more time, I ___ another language.',options:['will learn','would learn','learned']}
];
const goals=['Everyday conversation','Travel confidently','Work & job interviews','Study & exams','Meet new people'];
if(state.draft.version!==2){state.draft={version:2,goal:state.draft.goal||goals[0],answers:['',''],choices:['','','']}}
window.miraLearning=()=>JSON.parse(JSON.stringify(state));
window.miraLearnerContext=()=>({learningGoal:state.draft.goal,learningFocus:state.assessment?('Estimated writing level: '+state.assessment.level+'. Focus: '+state.assessment.focusAreas.join('; ')).slice(0,1500):''});
function persist(){window.dispatchEvent(new Event('mira-learning-updated'));try{localStorage.setItem('mira.learning',JSON.stringify(state))}catch{error='Progress could not be saved. Browser storage may be full.'}}
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function button(text,action){const b=el('button',text);b.type='button';b.onclick=action;b.disabled=assessing;return b}
function day(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function streak(){const d=new Date();if(!state.days.includes(day(d)))d.setDate(d.getDate()-1);let n=0;while(state.days.includes(day(d))){n++;d.setDate(d.getDate()-1)}return n}
function practice(task){if(busy||window.voiceDialogueActive?.()||recorder?.state==='recording')return;create();current().topic='Personal roadmap';current().level=state.assessment.level;save();render();$('input').value=task;$('input').focus()}
window.addEventListener('mira-profile-goal',e=>{state.draft.goal=e.detail;persist();renderLearning()});
window.miraOpenAssessment=()=>{open=true;renderLearning();root.scrollIntoView({behavior:'smooth'})};
window.miraRefreshReport=refreshReport;
let reviewing=false;
async function refreshReport(){
 if(reviewing||assessing||busy||window.voiceDialogueActive?.()||!state.assessment)return;
 const baseline=state.reviewedConversations||{};
 const eligible=chats.filter(c=>c.messages.filter(m=>m.role==='user').length-(baseline[c.id]||0)>=3);
 if(eligible.length<3){state.reviewStatus='A review unlocks after 3 conversations with at least 3 new exchanges each.';persist();return}
 reviewing=true;state.reviewStatus='Updating your report from recent conversations…';persist();
 const revision=JSON.stringify(state.assessment);const goal=state.draft.goal;
 const selected=eligible.slice(0,3);
 const counts={...baseline,...Object.fromEntries(selected.map(c=>[c.id,c.messages.filter(m=>m.role==='user').length]))};
 const samples=selected.map(c=>c.messages.filter(m=>m.role==='user').slice(-5).map(m=>m.content).join('\n').slice(0,2000));
 try{const response=await fetch('/api/learning/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:state.draft.goal,answers:[...samples,'Previous report: '+JSON.stringify({level:state.assessment.level,summary:state.assessment.summary.slice(0,700),focusAreas:state.assessment.focusAreas.map(x=>x.slice(0,200))}),'Update the learning report using the three learner-only samples above.']}),signal:AbortSignal.timeout(190000)});const result=await response.json();if(!response.ok)throw Error(result.error||'Review failed');if(goal!==state.draft.goal||revision!==JSON.stringify(state.assessment))throw Error('Report changed during review');state.reports??=[];state.reports.push({date:state.reportDate,goal:state.reportGoal,report:state.assessment,completed:state.completed});state.attempts.push({date:day(),level:state.assessment.level});state.assessment=result;state.reportDate=new Date().toISOString();state.reportGoal=state.draft.goal;state.reviewedConversations=counts;state.completed=[];state.reviewStatus='Report updated from your recent practice.'}catch(e){state.reviewStatus='Report update failed. Your previous report is kept. Use Refresh report to retry.'}finally{reviewing=false;persist();renderLearning()}
}
window.addEventListener('mira-session-finished',()=>{if(!busy)refreshReport()});
window.addEventListener('mira-voice-stopped',()=>setTimeout(()=>{if(!busy)refreshReport()},0));
window.addEventListener('mira-turn-ended',()=>{if(!busy&&!window.voiceDialogueActive?.())refreshReport()});
function renderLearning(){
root.replaceChildren();const panel=el('div','','learning-panel');
const top=el('div','','learning-top');top.append(el('div','YOUR LEARNING JOURNEY','eyebrow'),el('span',`${state.xp} XP · ${streak()} day streak`));panel.append(top);
const today=state.turns[day()]||0;panel.append(el('p',`Daily quest: ${Math.min(today,5)}/5 replies practiced · ${state.assessment?'Estimated writing level: '+state.assessment.level:'Discover your starting level'}`));
const progress=el('progress');progress.max=5;progress.value=Math.min(today,5);progress.setAttribute('aria-label','Daily practice quest');panel.append(progress);
const badges=[];if(state.xp>=10)badges.push('First conversation');if(state.assessment)badges.push('Pathfinder');if(streak()>=3)badges.push('3-day explorer');if(state.completed.length===4)badges.push('Roadmap finisher');if(badges.length)panel.append(el('p',badges.map(b=>'✧ '+b).join(' · '),'badges'));
panel.append(button(state.assessment?'Retake level check':'Find my level & build a roadmap',()=>{open=!open;renderLearning()}));
if(open){
 const form=el('form','','assessment');form.append(el('h2','Your starting point'),el('p','Answer in your own English, without a translator. This estimates writing only; it is not a certified CEFR test. Your answers stay on this device and go to your local model.'));
 const goal=el('select');goal.setAttribute('aria-label','Your learning goal');goal.disabled=assessing;
 [...goals,...(goals.includes(state.draft.goal)?[]:[state.draft.goal])].forEach(text=>{const option=el('option',text);option.value=text;goal.append(option)});goal.value=state.draft.goal;
 goal.onchange=()=>{state.draft.goal=goal.value;persist();window.dispatchEvent(new CustomEvent('mira-assessment-goal',{detail:goal.value}))};const label=el('label','What would you like English to help you do?');label.append(goal);form.append(label);
 form.append(el('p','First, pick three answers. Then write two short responses. Please do not use a translator.'));
 choices.forEach((item,i)=>{const group=el('fieldset');group.append(el('legend',`${i+1}. ${item.question}`));item.options.forEach((text,j)=>{const label=el('label',text,'quiz-option');const input=el('input');input.type='radio';input.name='quiz-'+i;input.value=String(j);input.required=true;input.disabled=assessing;input.checked=state.draft.choices[i]===String(j);input.onchange=()=>{state.draft.choices[i]=String(j);persist()};label.prepend(input);group.append(label)});form.append(group)});
 form.append(el('h3','TWO SHORT WRITING SAMPLES'));
 prompts.forEach((prompt,i)=>{const label=el('label',`${i+4}. ${prompt}`);const input=el('textarea');input.rows=3;input.maxLength=2000;input.required=true;input.minLength=20;input.value=state.draft.answers[i];input.disabled=assessing;input.oninput=()=>{state.draft.answers[i]=input.value;persist()};label.append(input);form.append(label)});
 const submit=el('button',assessing?'Mira is reviewing your answers…':'Get my level & roadmap','primary');submit.type='submit';submit.disabled=assessing;form.append(submit);form.onsubmit=async e=>{e.preventDefault();if(assessing||reviewing)return;assessing=true;error='';renderLearning();try{const r=await fetch('/api/learning/assess',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:state.draft.goal,answers:[...choices.map((item,i)=>item.question+' Selected answer: '+item.options[Number(state.draft.choices[i])]),...state.draft.answers]}),signal:AbortSignal.timeout(190000)});const result=await r.json();if(!r.ok)throw Error(result.error||'Assessment failed. Please retry.');if(state.assessment)state.attempts.push({date:day(),level:state.assessment.level});state.assessment=result;state.reportDate=new Date().toISOString();state.reportGoal=state.draft.goal;state.reviewedConversations=Object.fromEntries(chats.map(c=>[c.id,c.messages.filter(m=>m.role==='user').length]));state.completed=[];persist();window.dispatchEvent(new CustomEvent('mira-assessment-goal',{detail:state.draft.goal}));open=false}catch(e){error=e.message}finally{assessing=false;renderLearning()}};panel.append(form)
}
if(error)panel.append(el('p',error,'learning-error'));
if(state.assessment){const a=state.assessment;panel.append(el('h3','YOUR PERSONAL ROADMAP'),el('p',a.summary));const lists=el('div','','learning-columns');for(const [title,items]of [['Strengths',a.strengths],['Next focus',a.focusAreas]]){const box=el('div');box.append(el('b',title));const list=el('ul');items.forEach(x=>list.append(el('li',x)));box.append(list);lists.append(box)}panel.append(lists);
a.roadmap.forEach((step,i)=>{const card=el('div','','roadmap-step');card.append(el('b',`${i+1}. ${step.title}`),el('p',step.objective));card.append(button('Practice this skill',()=>practice(step.task)));const label=el('label',' Practiced this milestone');const check=el('input');check.type='checkbox';check.checked=state.completed.includes(i);check.onchange=()=>{state.completed=state.completed.filter(x=>x!==i);if(check.checked)state.completed.push(i);persist();renderLearning()};label.prepend(check);card.append(label);panel.append(card)});
panel.append(el('small','Milestone completion is self-reported. XP measures practice activity, not English proficiency. Retake the assessment to compare writing estimates.'));
if(state.attempts.length)panel.append(el('p','Previous estimates: '+state.attempts.map(x=>`${x.date}: ${x.level}`).join(' · ')))
}root.append(panel)
}
window.addEventListener('mira-practice',()=>{const key=day();const previous=state.turns[key]||0;state.turns[key]=previous+1;if(!state.days.includes(key))state.days.push(key);state.xp+=10;if(previous===4)state.xp+=25;persist();renderLearning()});renderLearning();
})();
