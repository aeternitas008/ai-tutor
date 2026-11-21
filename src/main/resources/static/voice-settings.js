(() => {
const select=$('voice-select'),preview=$('voice-preview'),status=$('voice-choice-status');
const speed=$('voice-speed');
let rate=1;
try{rate=Number(localStorage.getItem('mira.speechRate'))||1}catch{}
speed.value=String(rate);
if(!speed.value){rate=1;speed.value='1'}
window.miraSpeechRate=()=>rate;
speed.onchange=()=>{
 rate=Number(speed.value);
 if(player)player.playbackRate=rate;
 try{localStorage.setItem('mira.speechRate',String(rate));status.textContent='Speaking speed saved.'}
 catch{status.textContent='Speed selected for this visit.'}
};
let selected='en_US-lessac-medium';try{selected=localStorage.getItem('mira.voice')||selected}catch{}
window.miraSelectedVoice=()=>selected;
fetch('/voices.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(voices=>{select.replaceChildren();for(const gender of ['Female','Male']){const group=document.createElement('optgroup');group.label=gender+' voices';for(const voice of voices.filter(v=>v.gender===gender)){const option=document.createElement('option');option.value=voice.id;option.textContent=voice.name+' · '+voice.accent;group.append(option)}select.append(group)}if(!voices.some(v=>v.id===selected))selected=voices[0].id;select.value=selected;select.disabled=false;preview.disabled=false}).catch(()=>{status.textContent='Voice list unavailable. Refresh to retry.'});
select.onchange=()=>{selected=select.value;try{localStorage.setItem('mira.voice',selected);status.textContent='Voice saved.'}catch{status.textContent='Voice selected for this visit.'}};
preview.onclick=async()=>{if(busy||window.voiceDialogueActive?.()||recorder?.state==='recording'){status.textContent='Finish the current turn before previewing.';return}preview.disabled=true;status.textContent='Preparing voice…';const ok=await speak('Hello! I am Mira, your English practice partner. What would you like to talk about today?');status.textContent=ok?'Preview finished.':'Check the audio player or voice service.';preview.disabled=false};
})();
