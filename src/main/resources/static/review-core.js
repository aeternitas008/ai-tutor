(function(root){
function schedule(entry,rating,now=Date.now()){
 const previous=Number.isInteger(entry.stage)?entry.stage:0;
 const stage=rating==='again'?0:Math.min(previous+1,4);
 const days=[1,3,7,14,30][stage];
 return {...entry,stage,dueAt:new Date(now+(rating==='again'?10*60000:days*86400000)).toISOString(),lastReviewedAt:new Date(now).toISOString(),reviews:(entry.reviews||0)+1};
}
function due(entry,now=Date.now()){return !entry.dismissed&&(!entry.dueAt||Date.parse(entry.dueAt)<=now)}
function summary(chat){
 const replies=chat.messages.filter(m=>m.role==='assistant');
 return {date:new Date().toISOString(),exchanges:replies.length,topic:chat.topic||'Conversation',corrections:replies.filter(m=>m.correction).map(m=>m.correction).slice(-3),nextStep:replies.length?replies.at(-1).followUpQuestion:'Start a conversation to get feedback.'};
}
const api={schedule,due,summary};if(typeof module!=='undefined')module.exports=api;else root.MiraReview=api;
})(typeof window!=='undefined'?window:globalThis);
