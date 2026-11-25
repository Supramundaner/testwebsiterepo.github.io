const heroVideo=document.getElementById('hero-video');
heroVideo.muted=true;heroVideo.defaultMuted=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let heroUserPaused=false;
if(!reduced.matches)heroVideo.preload='auto';
function toggleHero(){heroUserPaused=!heroVideo.paused;if(heroVideo.paused)heroVideo.play().catch(()=>{});else heroVideo.pause()}
heroVideo.addEventListener('click',toggleHero);
heroVideo.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggleHero()}});
heroVideo.addEventListener('canplay',()=>{if(!reduced.matches&&!heroUserPaused&&heroVideo.getBoundingClientRect().bottom>0)heroVideo.play().catch(()=>{})});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)heroVideo.pause();else if(!reduced.matches&&!heroUserPaused)heroVideo.play().catch(()=>{})},{threshold:.15}).observe(heroVideo);
