(() => {
function go(mode){if(mode==='profile')$('profile-view').click();else window.miraSelectMode(mode==='voice');window.scrollTo({top:0,behavior:'smooth'})}
function home(){window.miraSelectMode(false);document.body.classList.add('home-view');$('start-page').hidden=false;$('home-view').setAttribute('aria-pressed','true');$('chat-view').setAttribute('aria-pressed','false');renderProgress();window.scrollTo({top:0,behavior:'smooth'})}
function renderProgress(){const root=$('start-progress');root.replaceChildren();const learning=window.miraLearning?.();if(!learning)return;const line=document.createElement('p');line.className='start-progress-line';const d=new Date(),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;line.textContent=`Your journey so far: ${learning.xp} XP · ${learning.days.length} practice days · ${learning.turns[day]||0}/5 exchanges today${learning.assessment?' · Estimated writing level '+learning.assessment.level:''}`;root.append(line);const resume=document.createElement('button');resume.className='primary';resume.textContent='Continue last conversation ↗';resume.onclick=()=>{go('text');$('input').focus()};if(chats.some(c=>c.messages.length||c.draft))root.append(resume)}
$('home-view').onclick=home;$('start-practice').onclick=()=>go('text');$('start-text').onclick=()=>go('text');$('start-voice').onclick=()=>go('voice');$('start-profile').onclick=()=>go('profile');$('start-level').onclick=()=>{go('text');window.miraOpenAssessment?.()};
document.querySelector('.brand').onclick=e=>{e.preventDefault();home()};
$('new').addEventListener('click',()=>{if(!busy&&!window.voiceDialogueActive?.())go('text')});
$('sessions').addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.session-delete')&&!busy&&!window.voiceDialogueActive?.())go('text')});
home();
})();
