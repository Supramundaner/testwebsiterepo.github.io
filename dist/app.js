const $=id=>document.getElementById(id);
const examples=await fetch('assets/examples.json').then(r=>r.json());
let selected=examples[0],viewer,controller,loadId=0,loaded=false,atlas,frame=0,playing=false,origin=0;
const video=$('source-video'),context=video.getContext('2d');let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2600)}
document.querySelectorAll('[data-placeholder]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();toast(`${a.dataset.placeholder} link coming soon.`)}));
for(const e of examples){const button=document.createElement('button');button.className='sample-tab';button.dataset.example=e.id;button.setAttribute('aria-label',`Select ${e.title} example`);button.innerHTML=`<img src="${e.poster}" alt="" loading="lazy"><span>${e.title}</span>`;button.addEventListener('click',()=>select(e));$('sample-tabs').appendChild(button)}
const carousel=$('sample-tabs');
let carouselTimer,carouselMoving=false;
function centerExample(){
 const index=examples.indexOf(selected);
 for(const button of carousel.children){const i=examples.findIndex(e=>e.id===button.dataset.example);button.style.order=(i-index+examples.length+2)%examples.length}
 const card=carousel.querySelector(`[data-example="${selected.id}"]`);
 carouselMoving=true;clearTimeout(carouselTimer);
 carousel.scrollTo({left:card.offsetLeft-carousel.offsetLeft-(carousel.clientWidth-card.offsetWidth)/2,behavior:'instant'});
 carouselTimer=setTimeout(()=>{carouselMoving=false},700);
}
function stepExample(delta){select(examples[(examples.indexOf(selected)+delta+examples.length)%examples.length])}
$('example-prev').addEventListener('click',()=>stepExample(-1));
$('example-next').addEventListener('click',()=>stepExample(1));
carousel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepExample(e.key==='ArrowLeft'?-1:1);carousel.querySelector(`[data-example="${selected.id}"]`).focus({preventScroll:true})}});
carousel.addEventListener('pointerdown',()=>{carouselMoving=false;clearTimeout(carouselTimer)});
carousel.addEventListener('wheel',()=>{carouselMoving=false;clearTimeout(carouselTimer)},{passive:true});
carousel.addEventListener('scroll',()=>{
 if(carouselMoving)return;clearTimeout(carouselTimer);
 carouselTimer=setTimeout(()=>{
  const mid=carousel.getBoundingClientRect().x+carousel.clientWidth/2;
  const cards=[...carousel.children];const nearest=cards.reduce((a,b)=>Math.abs(a.getBoundingClientRect().x+a.offsetWidth/2-mid)<Math.abs(b.getBoundingClientRect().x+b.offsetWidth/2-mid)?a:b);
  const e=examples.find(e=>e.id===nearest.dataset.example);if(e!==selected)select(e);
 },160);
},{passive:true});
new ResizeObserver(()=>centerExample()).observe(carousel);
const controlIds=['play','prev-frame','next-frame','timeline','reset','wireframe'];
function setPlaying(value){playing=loaded&&value;origin=performance.now()-frame/selected.playbackFps*1000;$('play').textContent=playing?'Ⅱ':'▶';$('play').setAttribute('aria-label',playing?'Pause animation':'Play animation')}
function showFrame(value){if(!loaded)return;frame=Math.max(0,Math.min(selected.frames-1,Math.round(value)));const size=selected.frameSize;context.drawImage(atlas,(frame%selected.frameColumns)*size,Math.floor(frame/selected.frameColumns)*size,size,size,0,0,video.width,video.height);viewer.seekFrame(frame);$('timeline').value=frame;$('time').textContent=`Frame ${frame+1} / ${selected.frames}`;video.dataset.frame=frame;$('viewport').dataset.frame=frame}
function tick(now){requestAnimationFrame(tick);if(!loaded||!playing||document.hidden)return;const next=Math.floor((now-origin)*selected.playbackFps/1000)%selected.frames;if(next!==frame)showFrame(next)}requestAnimationFrame(tick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)origin=performance.now()-frame/selected.playbackFps*1000});
function select(e,center=true){selected=e;loadId++;controller?.abort();loaded=false;setPlaying(false);viewer?.clear();atlas?.close();atlas=null;frame=0;context.clearRect(0,0,video.width,video.height);$('video-poster').src=e.videoPoster;$('video-poster').classList.remove('hidden');$('model-poster').src=e.poster;$('model-poster').alt=`Preview of the animated ${e.title.toLowerCase()} reconstruction`;$('viewer-cover').classList.remove('hidden');$('loading').classList.add('hidden');$('load-model').disabled=false;$('load-model').textContent='Load example';$('load-caption').textContent='';$('video-label').textContent=e.title.toUpperCase();$('model-state').textContent='READY';$('example-detail').textContent=`${e.frames} frames · ${e.playbackFps} fps`;$('time').textContent=`Frame 1 / ${e.frames}`;$('timeline').max=e.frames-1;$('timeline').value=0;controlIds.forEach(id=>$(id).disabled=true);document.querySelectorAll('[data-example]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.example===e.id));$('viewport').dataset.loaded='false';if(center)centerExample()}
select(selected);
$('load-model').addEventListener('click',async()=>{const id=++loadId;controller?.abort();controller=new AbortController();const current=selected,signal=controller.signal;$('load-model').disabled=true;$('loading').classList.remove('hidden');$('loading-text').textContent='Preparing viewer…';$('model-state').textContent='LOADING';let bitmap;
try{if(!viewer){const {MotionViewer}=await import('./viewer.js?v=framing-2');if(id!==loadId)return;viewer=new MotionViewer($('canvas-host'),()=>{})}viewer.playing=false;
const response=await fetch(current.frameAtlas,{signal});if(!response.ok)throw new Error('Video frames could not be loaded. Please retry.');bitmap=await createImageBitmap(await response.blob());if(id!==loadId){bitmap.close();return}
await viewer.load(current.model,{signal,fps:current.fps,onProgress:p=>{if(id===loadId)$('loading-text').textContent=p<.9?`Loading motion · ${Math.round(p*100)}%`:'Preparing geometry…'}});viewer.playing=false;if(id!==loadId){bitmap.close();return}
atlas=bitmap;bitmap=null;loaded=true;video.width=current.frameSize;video.height=current.frameSize;$('viewer-cover').classList.add('hidden');$('loading').classList.add('hidden');$('video-poster').classList.add('hidden');$('model-state').textContent='SYNCHRONIZED';$('viewport').dataset.loaded='true';$('viewport').dataset.example=current.id;controlIds.forEach(id=>$(id).disabled=false);showFrame(0);setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}catch(error){bitmap?.close();if(id!==loadId||error.name==='AbortError')return;console.error(error);$('loading').classList.add('hidden');$('load-model').disabled=false;$('load-model').textContent='Retry loading';$('load-caption').textContent=error.message||'Could not load this example.';$('model-state').textContent='LOAD FAILED'}});
$('play').addEventListener('click',()=>setPlaying(!playing));
$('timeline').addEventListener('input',()=>{setPlaying(false);showFrame(Number($('timeline').value))});
for(const [id,delta] of [['prev-frame',-1],['next-frame',1]])$(id).addEventListener('click',()=>{setPlaying(false);showFrame(frame+delta)});
$('reset').addEventListener('click',()=>viewer?.reset());$('wireframe').addEventListener('click',()=>{if(!viewer)return;const on=$('wireframe').getAttribute('aria-pressed')!=='true';$('wireframe').setAttribute('aria-pressed',on);viewer.setWireframe(on)});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.comparison').requestFullscreen()}catch{toast('Fullscreen is unavailable in this browser.')}});
$('viewport').addEventListener('keydown',e=>{if(!loaded||e.target!==$('viewport'))return;const actions={ArrowLeft:()=>viewer.orbit(-.12,0),ArrowRight:()=>viewer.orbit(.12,0),ArrowUp:()=>viewer.orbit(0,-.12),ArrowDown:()=>viewer.orbit(0,.12),'+':()=>viewer.zoom(.9),'=':()=>viewer.zoom(.9),'-':()=>viewer.zoom(1.1)};if(actions[e.key]){e.preventDefault();actions[e.key]()}});
window.fomoInspect=()=>({selected:selected.id,loaded,duration:(selected.frames-1)/selected.playbackFps,time:frame/selected.playbackFps,playbackFps:selected.playbackFps,frame,videoFrame:Number(video.dataset.frame),modelFrame:viewer?.frame,modelTime:viewer?.mixer?.time,playing,camera:viewer?.camera.position.toArray(),wireframe:viewer?.wireframe});
const heroVideo=$('hero-video');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let heroUserPaused=false;
function toggleHero(){heroUserPaused=!heroVideo.paused;if(heroVideo.paused)heroVideo.play().catch(()=>{});else heroVideo.pause()}
heroVideo.addEventListener('click',toggleHero);
heroVideo.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggleHero()}});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)heroVideo.pause();else if(!reduced.matches&&!heroUserPaused)heroVideo.play().catch(()=>{})},{threshold:.15}).observe(heroVideo);
