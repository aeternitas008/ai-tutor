/* Versioned, allowlisted backup format. No arbitrary localStorage keys are imported. */
(function(root){
const keys=['mira.chats','mira.learning','mira.profile','mira.metrics','mira.voice','mira.speechRate','mira.mistakes'];
function validate(backup){
 if(!backup||backup.format!=='mira-backup'||backup.version!==1||!backup.data||typeof backup.data!=='object')throw Error('Unsupported backup format');
 for(const key of Object.keys(backup.data))if(!keys.includes(key))throw Error('Unexpected backup key');
 const d=backup.data,c=d['mira.chats'];
 if(!Array.isArray(c)||!c.every(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&Array.isArray(x.messages)&&x.messages.every(m=>m&&['user','assistant'].includes(m.role)&&(m.role==='user'?typeof m.content==='string':typeof m.feedback==='string'&&typeof m.followUpQuestion==='string'))))throw Error('Invalid conversations');
 for(const chat of c)if(chat.summary&&(!Array.isArray(chat.summary.corrections)||!chat.summary.corrections.every(x=>typeof x==='string')||typeof chat.summary.nextStep!=='string'||typeof chat.summary.date!=='string'||!Number.isFinite(chat.summary.exchanges)))throw Error('Invalid session summary');
 const l=d['mira.learning'];if(l&&(!Array.isArray(l.days)||!Array.isArray(l.completed)||!Array.isArray(l.attempts)||typeof l.turns!=='object'||!l.draft||typeof l.draft.goal!=='string'||!Array.isArray(l.draft.answers)))throw Error('Invalid learning progress');
 if(l?.assessment&&(!['A1','A2','B1','B2','C1','C2'].includes(l.assessment.level)||typeof l.assessment.summary!=='string'||!Array.isArray(l.assessment.strengths)||!Array.isArray(l.assessment.focusAreas)||!Array.isArray(l.assessment.roadmap)||!l.assessment.roadmap.every(s=>s&&['title','objective','task'].every(k=>typeof s[k]==='string'))))throw Error('Invalid assessment');
 const mistakes=d['mira.mistakes'];if(mistakes&&(!Array.isArray(mistakes)||!mistakes.every(m=>m&&['original','correction','feedback'].every(k=>typeof m[k]==='string'))))throw Error('Invalid mistakes journal');
 if(d['mira.speechRate']!==undefined&&!['0.75','0.9','1','1.1','1.25','1.5'].includes(d['mira.speechRate']))throw Error('Invalid voice speed');
 const p=d['mira.profile'];if(p&&(!['name','language','goal','target'].every(k=>typeof p[k]==='string')||!Number.isFinite(p.dailyGoal)))throw Error('Invalid profile');
 if(d['mira.metrics']&&(typeof d['mira.metrics']!=='object'||Array.isArray(d['mira.metrics'])))throw Error('Invalid metrics');
 if(d['mira.voice']&&typeof d['mira.voice']!=='string')throw Error('Invalid voice selection');
 return backup;
}
function capture(storage){const data={};for(const key of keys){const raw=storage.getItem(key);if(raw!==null)data[key]=['mira.voice','mira.speechRate'].includes(key)?raw:JSON.parse(raw)}data['mira.chats']??=[];return {format:'mira-backup',version:1,createdAt:new Date().toISOString(),data}}
function restore(storage,backup){validate(backup);const previous=Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]));try{for(const key of keys){const value=backup.data[key];if(value===undefined)storage.removeItem(key);else storage.setItem(key,['mira.voice','mira.speechRate'].includes(key)?value:JSON.stringify(value))}}catch(error){for(const key of keys){try{if(previous[key]===null)storage.removeItem(key);else storage.setItem(key,previous[key])}catch{}}throw error}}
const api={validate,capture,restore};if(typeof module!=='undefined')module.exports=api;else root.MiraBackup=api;
})(typeof window!=='undefined'?window:globalThis);
