const $=id=>document.getElementById(id);let chats=[],active,busy=false;
try{chats=JSON.parse(localStorage.getItem('mira.chats')||'[]');if(!Array.isArray(chats))chats=[]}catch{}
const save=()=>{try{localStorage.setItem('mira.chats',JSON.stringify(chats))}catch{$('notice').textContent='Storage is full or unavailable. Export this conversation to keep it.'}};
function current(){return chats.find(c=>c.id===active)}
function create(){if(busy)return;const c={id:crypto.randomUUID(),title:'New conversation',level:$('level').value,topic:'Everyday life',messages:[]};chats.unshift(c);active=c.id;save();render();$('input').focus()}
function node(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function syncControls(){
 const dialogue=Boolean(window.voiceDialogueActive?.());
 const recording=recorder?.state==='recording';
 $('input').disabled=dialogue;
 $('send').disabled=busy||recording||dialogue;
 for(const id of ['new','delete','level'])$(id).disabled=busy||recording||dialogue;
 $('mic').disabled=dialogue||busy||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder;
}
function render(){const c=current();$('sessions').replaceChildren();chats.forEach(chat=>{const row=node('div','','session-row');const b=node('button',chat.title,chat.id===active?'active':'');b.onclick=()=>{if(busy||window.voiceDialogueActive?.()||recorder?.state==='recording')return;active=chat.id;render()};const remove=node('button','×','session-delete');remove.title='Delete conversation';remove.setAttribute('aria-label','Delete conversation: '+chat.title);remove.disabled=busy||Boolean(window.voiceDialogueActive?.())||recorder?.state==='recording';remove.onclick=()=>deleteConversation(chat.id);row.append(b,remove);$('sessions').append(row)});$('level').value=c.level;$('welcome').hidden=c.messages.length>0;$('messages').replaceChildren();c.messages.forEach(m=>{const card=node('div','',`message ${m.role}`);card.append(node('div',m.role==='user'?'YOU':'✳ MIRA','who'));if(m.role==='user')card.append(node('div',m.content));else{if(m.correction)card.append(node('div','Try: '+m.correction,'correction'));card.append(node('div',m.feedback));card.append(node('div',m.followUpQuestion,'question'))}$('messages').append(card)});syncControls()}
$('new').onclick=create;$('level').onchange=()=>{current().level=$('level').value;save()};
document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{if(busy)return;current().topic=b.dataset.topic;$('input').value=b.dataset.prompt;$('input').focus()});
$('composer').onsubmit=async e=>{e.preventDefault();if(busy)return;const text=$('input').value.trim();if(!text)return;const c=current();const history=c.messages.slice(-20).map(m=>({role:m.role,content:m.content||`${m.feedback}\n${m.followUpQuestion}`}));c.messages.push({role:'user',content:text});if(c.messages.length===1)c.title=text.slice(0,42);$('input').value='';busy=true;document.body.classList.add('busy');$('notice').textContent='Mira is thinking… The first reply may take a little longer.';save();render();window.scrollTo(0,document.body.scrollHeight);try{const res=await fetch('/api/chat/message',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userMessage:text,conversationId:c.id,history,...(window.miraLearnerContext?.()||{}),level:c.level,topic:c.topic}),signal:AbortSignal.timeout(190000)});const data=await res.json();if(!res.ok)throw Error(data.feedback||data.error||'Unable to get a reply.');c.messages.push({role:'assistant',...data});$('notice').textContent='';save();window.dispatchEvent(new CustomEvent('mira-practice',{detail:{chatId:c.id}}));if($('read').checked||window.voiceDialogueActive?.()){const played=await speak(data.feedback+' '+data.followUpQuestion);if(!played)window.dispatchEvent(new Event('mira-audio-error'))}}catch(err){window.dispatchEvent(new Event('mira-chat-error'));c.messages.pop();$('input').value=text;save();$('notice').textContent=(err.name==='TimeoutError'?'The reply took too long.':err.message)+' Your message is ready to retry.'}finally{busy=false;document.body.classList.remove('busy');render();window.scrollTo(0,document.body.scrollHeight);window.dispatchEvent(new Event('mira-turn-ended'))}};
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
let cancelPlayback, replyAudioUrl;
async function speak(text){
 const voiceGeneration=window.voicePlaybackGeneration?.();
 try{
 const r=await fetch('/api/voice/synthesize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(120000)});
 if(!r.ok)throw Error('Speech service unavailable');
 if(voiceGeneration!==window.voicePlaybackGeneration?.())return false;
 const blob=await r.blob();
 if(!blob.type.includes('audio')||!blob.size)throw Error('Invalid audio response');
 if(player)player.pause();if(replyAudioUrl)URL.revokeObjectURL(replyAudioUrl);
 replyAudioUrl=URL.createObjectURL(blob);player=$('reply-player');player.src=replyAudioUrl;$('reply-audio').hidden=false;
 await new Promise((resolve,reject)=>{cancelPlayback=()=>{player.pause();resolve()};player.onended=resolve;player.onerror=()=>reject(Error('Your browser could not decode the audio. Try another browser.'));player.play().catch(reject)});
 return true;
 }catch(error){
 $('notice').textContent=error.name==='NotAllowedError'
 ? 'Your browser blocked automatic playback. Press Play in the audio player below to hear Mira.'
 : error.message==='Speech service unavailable'
 ? 'Reply saved. The local speech service is unavailable. Check the voice server and try again.'
 : 'Reply saved. '+(error.message||'Audio playback failed.')+' Use the audio player below to retry if available.';
 return false;
 }finally{cancelPlayback=null}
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
if(chats.length){active=chats[0].id;render()}else create();health();setInterval(health,60000);
