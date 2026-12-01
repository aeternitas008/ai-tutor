const $=id=>document.getElementById(id);let chats=[],active,busy=false;
try{chats=JSON.parse(localStorage.getItem('mira.chats')||'[]');if(!Array.isArray(chats))chats=[]}catch{}
const save=()=>{try{localStorage.setItem('mira.chats',JSON.stringify(chats))}catch{$('notice').textContent='Storage is full or unavailable. Export this conversation to keep it.'}};
$('input').addEventListener('input',()=>{if(current()){current().draft=$('input').value;save()}});
function current(){return chats.find(c=>c.id===active)}
function create(){if(busy)return;const c={id:crypto.randomUUID(),title:'New conversation',level:window.miraLearning?.().assessment?.level||$('level').value,topic:'Everyday life',messages:[]};chats.unshift(c);active=c.id;$('input').value='';save();render();$('input').focus()}
function node(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function syncControls(){
 const dialogue=Boolean(window.voiceDialogueActive?.());
 const recording=recorder?.state==='recording';
 $('input').disabled=dialogue;
 $('practice-topic').disabled=busy||recording||dialogue;
 $('send').disabled=busy||recording||dialogue;
 for(const id of ['new','delete','level'])$(id).disabled=busy||recording||dialogue;
 $('mic').disabled=dialogue||busy||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder;
}
function render(){const c=current();window.dispatchEvent(new Event('mira-chat-render'));$('sessions').replaceChildren();chats.forEach(chat=>{const row=node('div','','session-row');const b=node('button',chat.title,chat.id===active?'active':'');b.onclick=()=>{if(busy||window.voiceDialogueActive?.()||recorder?.state==='recording')return;active=chat.id;$('input').value=chat.draft||'';render()};const remove=node('button','×','session-delete');remove.title='Delete conversation';remove.setAttribute('aria-label','Delete conversation: '+chat.title);remove.disabled=busy||Boolean(window.voiceDialogueActive?.())||recorder?.state==='recording';remove.onclick=()=>deleteConversation(chat.id);row.append(b,remove);$('sessions').append(row)});$('level').value=c.level;syncTopic(c);$('welcome').hidden=c.messages.length>0;$('messages').replaceChildren();c.messages.forEach((m,index)=>{const card=node('div','',`message ${m.role}`);card.append(node('div',m.role==='user'?'YOU':'✳ MIRA','who'));if(m.role==='user')card.append(node('div',m.content));else{
 if(m.correction)card.append(renderCorrection(c.messages[index-1]?.content||'',m));
 card.append(node('div',m.feedback),node('div',m.followUpQuestion,'question'));
}$('messages').append(card)});syncControls()}
$('new').onclick=create;$('level').onchange=()=>{current().level=$('level').value;save()};
function renderCorrection(original,message){
 const box=node('div','','correction');
 let start=0,end=0;
 const suggested=message.correction;
 while(start<original.length&&start<suggested.length&&original[start]===suggested[start])start++;
 while(end<original.length-start&&end<suggested.length-start&&original.at(-1-end)===suggested.at(-1-end))end++;
 function line(label,text,highlightClass){
  const row=node('div',label+text.slice(0,start));
  const changed=text.slice(start,text.length-end);
  if(changed)row.append(node('mark',changed,highlightClass));
  if(end)row.append(document.createTextNode(text.slice(-end)));
  return row;
 }
 box.append(line('You said: ',original,'original-phrase'));
 if(message.coaching)box.append(node('div',message.coaching,'coaching-note'));
 box.append(line('Try: ',suggested,''));
 return box;
}
function syncTopic(chat){
 const picker=$('practice-topic');
 const topic=chat.topic||'Everyday life';
 const previous=picker.querySelector('[data-custom-topic]');
 if(previous)previous.remove();
 if(!Array.from(picker.options).some(option=>option.value===topic)){
  const option=new Option(topic,topic);
  option.dataset.customTopic='';
  picker.add(option);
 }
 picker.value=topic;
 $('topic-picker').hidden=chat.messages.length>0;
}
$('practice-topic').onchange=()=>{
 const chat=current();
 if(busy||chat.messages.length||window.voiceDialogueActive?.()||recorder?.state==='recording')return;
 chat.topic=$('practice-topic').value;
 save();
};
document.querySelectorAll('[data-topic]').forEach(button=>button.onclick=()=>{
 const chat=current();
 if(busy||chat.messages.length||recorder?.state==='recording')return;
 chat.topic=button.dataset.topic;
 chat.draft=button.dataset.prompt;
 $('input').value=chat.draft;
 syncTopic(chat);
 save();
 $('input').focus();
});
function spokenReply(message){
 const conversation=message.feedback+' '+message.followUpQuestion;
 if(!message.correction)return conversation;
 const coaching=message.coaching ? message.coaching+' ' : '';
 const fullReply=coaching+'You could say: '+message.correction+' '+conversation;
 return fullReply.length<=4000 ? fullReply : conversation;
}
$('composer').onsubmit=async e=>{e.preventDefault();if(busy)return;const text=$('input').value.trim();if(!text)return;const c=current();const history=c.messages.slice(-20).map(m=>({role:m.role,content:m.content||`${m.feedback}\n${m.followUpQuestion}`}));c.messages.push({role:'user',content:text});c.draft='';if(c.messages.length===1)c.title=text.slice(0,42);$('input').value='';busy=true;document.body.classList.add('busy');$('notice').textContent='Mira is thinking… The first reply may take a little longer.';save();render();window.scrollTo(0,document.body.scrollHeight);try{const res=await fetch('/api/chat/message',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userMessage:text,conversationId:c.id,history,...(window.miraLearnerContext?.()||{}),level:c.level,topic:c.topic}),signal:AbortSignal.timeout(190000)});const data=await res.json();if(!res.ok)throw Error(data.feedback||data.error||'Unable to get a reply.');delete c.failedMessage;c.messages.push({role:'assistant',...data});$('notice').textContent=window.voiceDialogueActive?.()||$('read').checked?'Reply ready. Preparing voice…':'';save();render();window.scrollTo(0,document.body.scrollHeight);window.dispatchEvent(new CustomEvent('mira-practice',{detail:{chatId:c.id,original:text,correction:data.correction,feedback:data.coaching||''}}));if(window.voiceDialogueActive?.()){const played=await speak(spokenReply(data));if(!played)window.dispatchEvent(new Event('mira-audio-error'))}else if($('read').checked){void speak(spokenReply(data))}}catch(err){window.dispatchEvent(new Event('mira-chat-error'));c.messages.pop();if(!$('input').value.trim()){$('input').value=text;c.draft=text}c.failedMessage=text;save();$('notice').textContent=(err.name==='TimeoutError'?'The reply took too long.':err.message)+' Your draft is preserved. Use Retry last message when ready.'}finally{busy=false;document.body.classList.remove('busy');render();window.scrollTo(0,document.body.scrollHeight);window.dispatchEvent(new Event('mira-turn-ended'))}};
$('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('composer').requestSubmit()}};
function deleteConversation(id){
 if(busy||window.voiceDialogueActive?.()||recorder?.state==='recording')return;
 const chat=chats.find(c=>c.id===id);if(!chat)return;
 if(!confirm('Delete “'+chat.title+'” from this browser? This cannot be undone.'))return;
 chats=chats.filter(c=>c.id!==id);
 if(id===active){
  if(chats.length)active=chats[0].id;
  else{create();return}
  if(player)player.pause();
  $('reply-audio').hidden=true;
  $('input').value='';
 }
 save();render();$('notice').textContent='Conversation deleted.';
}
$('delete').onclick=()=>deleteConversation(active);
$('export').onclick=()=>{const c=current();const text=c.title+'\n\n'+c.messages.map(m=>m.role==='user'?'You: '+m.content:'Mira: '+(m.correction?'Correction: '+m.correction+'\n':'')+m.feedback+'\n'+m.followUpQuestion).join('\n\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='mira-conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
let recorder, recordingStream, recordingTimer, player;
let cancelPlayback, replyAudioUrl, audioVersion=0, audioRequest;
function stopAudio(){audioVersion++;audioRequest?.abort();cancelPlayback?.();player?.pause();$('stop-audio').hidden=true}
$('stop-audio').onclick=stopAudio;
$('retry-message').onclick=()=>{const c=current();if(busy||!c.failedMessage)return;if($('input').value.trim()&&$('input').value!==c.failedMessage){$('notice').textContent='Save or send your current draft before retrying.';return}$('input').value=c.failedMessage;$('composer').requestSubmit()};
async function speak(text){
 stopAudio();$('stop-audio').hidden=false;const version=audioVersion;audioRequest=new AbortController();
 const request=audioRequest;const timeout=setTimeout(()=>request.abort(),120000);
 const voiceGeneration=window.voicePlaybackGeneration?.();
 try{
 const r=await fetch('/api/voice/synthesize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voice:window.miraSelectedVoice?.()||'en_US-lessac-medium'}),signal:audioRequest.signal});
 if(!r.ok){const error=await r.json().catch(()=>({}));throw Error(error.error||'Speech service unavailable')}
 if(voiceGeneration!==window.voicePlaybackGeneration?.())return false;
 const blob=await r.blob();
 if(version!==audioVersion||voiceGeneration!==window.voicePlaybackGeneration?.())return false;
 if(!blob.type.includes('audio')||!blob.size)throw Error('Invalid audio response');
 if(player)player.pause();if(replyAudioUrl)URL.revokeObjectURL(replyAudioUrl);
 replyAudioUrl=URL.createObjectURL(blob);player=$('reply-player');player.src=replyAudioUrl;player.playbackRate=window.miraSpeechRate?.()||1;player.onplay=()=>{$('stop-audio').hidden=false};player.onpause=()=>{$('stop-audio').hidden=true};$('notice').textContent='';$('reply-audio').hidden=false;
 await new Promise((resolve,reject)=>{cancelPlayback=()=>{player.pause();resolve()};player.onended=resolve;player.onerror=()=>reject(Error('Your browser could not decode the audio. Try another browser.'));player.play().catch(reject)});
 return true;
 }catch(error){
 if(error.name==='AbortError')return false;
 $('notice').textContent=error.name==='NotAllowedError'
 ? 'Your browser blocked automatic playback. Press Play in the audio player below to hear Mira.'
 : error.message==='Speech service unavailable'
 ? 'Reply saved. The local speech service is unavailable. Check the voice server and try again.'
 : 'Reply saved. '+(error.message||'Audio playback failed.')+' Use the audio player below to retry if available.';
 return false;
 }finally{clearTimeout(timeout);if(version===audioVersion){cancelPlayback=null;audioRequest=null;$('stop-audio').hidden=true}}
}
window.addEventListener('pagehide',()=>{if(replyAudioUrl)URL.revokeObjectURL(replyAudioUrl)});
$('mic').onclick=async()=>{
 if(recorder?.state==='recording'){recorder.stop();return}
 if(busy)return;
 try{
 recordingStream=await navigator.mediaDevices.getUserMedia({audio:true});
 recorder=new MediaRecorder(recordingStream);const chunks=[];
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 recorder.onstop=async()=>{clearTimeout(recordingTimer);recordingStream.getTracks().forEach(t=>t.stop());$('mic').textContent='♩ Speak';busy=true;render();$('notice').textContent='Transcribing locally…';try{const r=await fetch('/api/voice/transcribe',{method:'POST',body:new Blob(chunks,{type:recorder.mimeType}),signal:AbortSignal.timeout(120000)});const data=await r.json();if(!r.ok)throw Error(data.error||'Transcription failed');$('input').value=data.text;$('notice').textContent=data.text?'Review your message, then send.':'No speech detected. Please try again.'}catch(e){$('notice').textContent=e.message}finally{busy=false;render()}};
 recorder.start();render();$('mic').textContent='■ Stop recording';$('notice').textContent='Listening on your device… Click Stop when finished (maximum 60 seconds).';recordingTimer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},60000);
 }catch{recordingStream?.getTracks().forEach(t=>t.stop());$('notice').textContent='Microphone unavailable. Allow microphone access in your browser or type your message.'}
};
if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('mic').disabled=true;$('mic').title='Recording requires a supported browser on localhost or HTTPS'}
async function health(){try{const r=await fetch('/api/chat/health');$('status').textContent=r.ok?'● Local model connected':'○ Model unavailable — check Ollama'}catch{$('status').textContent='○ Backend offline'}}
if(chats.length){active=chats[0].id;$('input').value=chats[0].draft||'';render()}else create();health();setInterval(health,60000);
