/* Half-duplex voice conversation: capture -> local STT -> chat -> local TTS -> capture. */
(() => {
const toggle=$('voice-mode'),status=$('voice-state');
let enabled=false,generation=0,stream,context,frame,timer,capture,controller;
window.voiceDialogueActive=()=>enabled;
window.miraSelectMode=selectMode;
function selectMode(voice){
 document.body.classList.remove('home-view');
 $('start-page').hidden=true;
 $('home-view').setAttribute('aria-pressed','false');
 document.body.classList.remove('profile-view');
 $('profile-room').hidden=true;
 $('profile-view').setAttribute('aria-pressed','false');
 if(!voice){if(enabled)stop();syncControls();}
 document.body.classList.toggle('voice-view',voice);
 $('voice-room').hidden=!voice;
 $('chat-view').setAttribute('aria-pressed',String(!voice));
 $('voice-view').setAttribute('aria-pressed',String(voice));
}
$('chat-view').onclick=()=>selectMode(false);
$('voice-view').onclick=()=>selectMode(true);
window.voicePlaybackGeneration=()=>generation;
function state(text){status.textContent=text}
function cleanup(){cancelAnimationFrame(frame);clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());stream=null;if(context){context.close().catch(()=>{});context=null}}
function stop(message='Voice dialogue stopped.'){
 enabled=false;generation++;controller?.abort();if(capture?.state==='recording')capture.stop();cleanup();stopAudio();toggle.textContent='◉ Start voice dialogue';state(message);unlock();window.dispatchEvent(new Event('mira-voice-stopped'));
}
function unlock(){syncControls()}
async function listen(){
 if(!enabled)return;const token=++generation;state('Listening… Pause for 1.8 seconds to send.');unlock();
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 if(!enabled||token!==generation){cleanup();return}
 context=new AudioContext();await context.resume();const source=context.createMediaStreamSource(stream),analyser=context.createAnalyser();analyser.fftSize=2048;source.connect(analyser);const samples=new Float32Array(analyser.fftSize);
 const chunks=[];const recording=new MediaRecorder(stream);capture=recording;let heard=false,lastSound=performance.now(),started=lastSound,speechFrames=0;
 recording.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 recording.onstop=async()=>{
 cleanup();if(!enabled||token!==generation)return;
 if(!heard){stop('No speech detected. Start voice dialogue to try again.');return}
 state('Transcribing locally…');busy=true;render();unlock();controller=new AbortController();const deadline=setTimeout(()=>controller.abort(),120000);
 try{const r=await fetch('/api/voice/transcribe',{method:'POST',body:new Blob(chunks,{type:recording.mimeType}),signal:controller.signal});const result=await r.json();if(!r.ok)throw Error(result.error||'Transcription failed');if(!enabled||token!==generation)return;if(!result.text?.trim())throw Error('No speech recognized. Try speaking closer to the microphone.');$('input').value=result.text;busy=false;state('Mira is thinking, then will answer aloud…');$('composer').requestSubmit();}
 catch(e){if(enabled)stop(e.message||'Transcription failed. Please retry.');}
 finally{clearTimeout(deadline);if(busy&&!enabled){busy=false;render();unlock()}}
 };
 recording.start();
 function monitor(){if(!enabled||token!==generation||recording.state!=='recording')return;analyser.getFloatTimeDomainData(samples);let power=0;for(const v of samples)power+=v*v;const rms=Math.sqrt(power/samples.length),now=performance.now();if(rms>0.018){speechFrames++;lastSound=now;if(speechFrames>=8)heard=true}else speechFrames=Math.max(0,speechFrames-1);
 if(heard&&now-lastSound>1800){recording.stop();return}if(!heard&&now-started>15000){recording.stop();return}frame=requestAnimationFrame(monitor)}monitor();timer=setTimeout(()=>{if(recording.state==='recording')recording.stop()},60000);
 }catch(e){if(enabled)stop('Microphone unavailable. Allow access and try again.');else cleanup()}
}
toggle.onclick=async()=>{if(enabled){stop();return}if(busy||recorder?.state==='recording'){state('Finish the current recording or reply first.');return}enabled=true;toggle.textContent='■ End voice dialogue';if(player)player.pause();await listen()};
window.addEventListener('mira-turn-ended',()=>{if(enabled)listen();else unlock()});
window.addEventListener('mira-chat-error',()=>{if(enabled)stop('Reply failed. Your message is available to retry.')});
window.addEventListener('mira-audio-error',()=>{if(enabled)stop('Playback paused. Check the message and audio player, then restart dialogue.')});
window.addEventListener('pagehide',()=>stop());
// Keep session and topic changes from moving an active voice turn into another chat.
document.querySelector('aside nav').addEventListener('click',e=>{if(enabled){e.preventDefault();e.stopImmediatePropagation()}},true);
document.querySelectorAll('[data-topic]').forEach(b=>b.addEventListener('click',e=>{if(enabled){e.preventDefault();e.stopImmediatePropagation()}},true));
if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.AudioContext){toggle.disabled=true;state('Voice dialogue requires microphone recording support on localhost or HTTPS.')}
})();
