(() => {
let profile={name:'',language:'',goal:'Everyday conversation',target:'B2',dailyGoal:5},metrics={};
try{profile={...profile,...JSON.parse(localStorage.getItem('mira.profile')||'{}')};metrics=JSON.parse(localStorage.getItem('mira.metrics')||'{}')}catch{}
if(window.miraLearning?.().draft?.goal)profile.goal=window.miraLearning().draft.goal;
const root=$('profile-room');let message='',lastActivity=Date.now(),lastTick=Date.now();
function key(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
function persist(){try{localStorage.setItem('mira.profile',JSON.stringify(profile));localStorage.setItem('mira.metrics',JSON.stringify(metrics))}catch{message='Could not save. Browser storage may be full.'}}
function learning(){return window.miraLearning?.()||{turns:{},days:[],xp:0,completed:[],attempts:[]}}
function element(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function metric(label,value){const c=element('div','','metric-card');c.append(element('strong',String(value)),element('span',label));return c}
function renderProfile(){
 const l=learning(),today=key(),m=metrics[today]||{},turns=l.turns[today]||0;
 root.replaceChildren();const header=element('div','','profile-heading');header.append(element('div',(profile.name.trim()[0]||'M').toUpperCase(),'profile-avatar'),element('h2',profile.name.trim()?profile.name+'’s learning space':'Your learning space'));root.append(header);
 root.append(element('p','Your profile and progress are saved in this browser. No account or cloud sync.','muted'));
 const cards=element('div','','metric-grid');cards.append(metric('Estimated writing level',l.assessment?.level||'Not assessed'),metric('Target level',profile.target),metric('Total XP',l.xp),metric('Practice days',l.days.length));root.append(cards);
 root.append(element('h3','TODAY’S ACTIVITY'));const daily=element('div','','metric-grid');daily.append(metric('Coaching exchanges',turns),metric('Active minutes',Math.floor((m.seconds||0)/60)),metric('Voice exchanges',m.voice||0),metric('XP earned',turns*10+(turns>=5?25:0)));root.append(daily);
 const progress=element('progress');progress.max=profile.dailyGoal;progress.value=Math.min(turns,profile.dailyGoal);progress.setAttribute('aria-label','Personal daily exchange goal');root.append(element('p',`${turns} / ${profile.dailyGoal} exchanges toward your personal daily goal`),progress);
 root.append(element('small','Active minutes count visible-page time shortly after interaction or while voice dialogue is active. Timing starts with this update. Voice counts include successful hands-free exchanges only. XP’s bonus quest remains five exchanges.'));
 const form=element('form','','profile-form');form.append(element('h3','ABOUT YOU'));
 function field(title,name,type='text',options){const label=element('label',title);const input=element(options?'select':'input');if(options)options.forEach(value=>{const opt=element('option',value);opt.value=value;input.append(opt)});else{input.type=type;input.maxLength=name==='goal'?200:80}input.name=name;input.value=profile[name];if(name==='dailyGoal'){input.min=1;input.max=30;input.required=true}label.append(input);form.append(label)}
 field('Your name','name');field('Native language (optional)','language');field('What is your English goal?','goal');field('Target CEFR level','target','text',['A1','A2','B1','B2','C1','C2']);field('Daily goal: coaching exchanges','dailyGoal','number');
 const submit=element('button','Save profile','primary');submit.type='submit';form.append(submit);const notice=element('p',message);notice.setAttribute('role','status');form.append(notice);form.onsubmit=e=>{e.preventDefault();const data=new FormData(form);for(const name of ['name','language','goal','target'])profile[name]=String(data.get(name)).trim();profile.dailyGoal=Math.max(1,Math.min(30,Number(data.get('dailyGoal'))||5));message='Profile saved.';persist();window.dispatchEvent(new CustomEvent('mira-profile-goal',{detail:profile.goal||'Everyday conversation'}));renderProfile()};root.append(form);
 root.append(element('h3','LAST SEVEN DAYS'));const table=element('table','','activity-table');const head=element('tr');['Date','Exchanges','Active minutes','Voice turns'].forEach(x=>head.append(element('th',x)));const thead=element('thead');thead.append(head);table.append(thead);const body=element('tbody');for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);const day=key(d),stats=metrics[day]||{},row=element('tr');[day,l.turns[day]||0,Math.floor((stats.seconds||0)/60),stats.voice||0].forEach(x=>row.append(element('td',String(x))));body.append(row)}table.append(body);root.append(table);
 root.append(element('h3','LEVEL & ROADMAP'));
 if(l.assessment){
 if(l.reportGoal&&l.reportGoal!==profile.goal)root.append(element('p','Your goal has changed since this report. The next review will use your new goal.'));
 root.append(element('p','Report goal: '+(l.reportGoal||l.draft.goal)),element('p','Last updated: '+(l.reportDate?new Date(l.reportDate).toLocaleString():'Initial assessment')));
 for(const [title,items] of [['Strengths',l.assessment.strengths],['Focus areas',l.assessment.focusAreas]]){root.append(element('b',title));const list=element('ul');items.forEach(x=>list.append(element('li',x)));root.append(list)}
 l.assessment.roadmap.forEach((step,i)=>root.append(element('p',`${i+1}. ${step.title}: ${step.objective}`)));
 const refresh=element('button','Refresh learning report','primary');refresh.onclick=()=>window.miraRefreshReport?.();root.append(refresh,element('p',l.reviewStatus||'Updates automatically after 3 conversations with 3 new exchanges each, when text practice is idle.'));
 }
 root.append(element('p',l.assessment?.summary||'Take the writing assessment in Text practice to estimate your starting level and build a roadmap.'));root.append(element('p',`${l.completed.length} / 4 roadmap milestones marked practiced. Target level is your goal, not a measured result.`));
}
$('profile-view').onclick=()=>{window.miraSelectMode(false);document.body.classList.add('profile-view');$('profile-room').hidden=false;$('profile-view').setAttribute('aria-pressed','true');$('chat-view').setAttribute('aria-pressed','false');renderProfile()};
for(const event of ['pointerdown','keydown'])window.addEventListener(event,()=>lastActivity=Date.now(),{passive:true});
setInterval(()=>{const now=Date.now(),delta=Math.min(15,(now-lastTick)/1000);lastTick=now;if(document.visibilityState==='visible'&&(now-lastActivity<60000||window.voiceDialogueActive?.())){const day=key();metrics[day]??={seconds:0,voice:0};metrics[day].seconds+=delta;persist()}},15000);
window.addEventListener('mira-practice',()=>{if(window.voiceDialogueActive?.()){const day=key();metrics[day]??={seconds:0,voice:0};metrics[day].voice++;persist()}});
window.addEventListener('mira-assessment-goal',e=>{profile.goal=e.detail;persist();if(!root.hidden)renderProfile()});
window.addEventListener('mira-learning-updated',()=>{if(!root.hidden&&!root.querySelector('form:focus-within'))renderProfile()});
window.addEventListener('pagehide',persist);
})();
