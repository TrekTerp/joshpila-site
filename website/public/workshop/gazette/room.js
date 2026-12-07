'use strict';
const body=document.body;
const exterior=document.querySelector('#exterior');
const wall=document.querySelector('#gazette');
const action=document.querySelector('#action');
const hatch=document.querySelector('.hatch-hit');
const register=document.querySelector('#register');
const topLink=document.querySelector('#top-index');
const motion=document.querySelector('#motion');
const media=matchMedia('(prefers-reduced-motion: reduce)');
let motionPreference=null;
try{motionPreference=localStorage.getItem('orrery-workshop-motion')}catch{}
const door = document.querySelector('.door');
const well = document.querySelector('.well');
const schematic = document.querySelector('.schematic');
let opening = null;
function quiet(){return motionPreference===null?media.matches:motionPreference==='paused'}
function applyMotion(){
  const paused=quiet();
  body.classList.toggle('motion-off',paused);
  document.documentElement.classList.toggle('motion-running', !paused);
  motion.setAttribute('aria-pressed',String(paused));
  motion.querySelector('span').textContent=paused?'Resume motion':'Pause motion';
  motion.setAttribute('aria-label',paused?'Resume motion':'Pause motion');
  motion.querySelector('b').textContent=paused?'▷':'Ⅱ';
  window.dispatchEvent(new Event('workshop-motion'));
  if(paused&&body.hasAttribute('data-flight'))window.workshopFinishFlight();
  if(paused&&body.dataset.view==='opening')finishOpening();
}
window.workshopQuiet=quiet;
window.setWorkshopQuiet=paused=>{
  motionPreference=paused?'paused':'running';
  try{localStorage.setItem('orrery-workshop-motion',motionPreference)}catch{}
  applyMotion();
};
motion.addEventListener('click',()=>window.setWorkshopQuiet(!quiet()));
media.addEventListener('change',applyMotion);
function readRoute(){
  const id=location.hash.slice(1);
  if(id==='gazette')return {view:'wall'};
  const plate=id.startsWith('plate-')&&document.getElementById(id);
  return plate?{view:'wall',plate}:{view:'hatch'};
}
function show(focus=false){
  const throughHatch = body.hasAttribute('data-entering');
  if (opening) {
    for (const animation of opening) animation.cancel();
    opening = null;
  }
  delete body.dataset.entering;
  body.style.removeProperty('--outgoing-y');
  wall.inert = false;
  register.inert = false;
  const {view,plate}=readRoute();
  const inside=view==='wall';
  if(inside)body.removeAttribute('data-arrival');
  body.dataset.view=view;
  exterior.hidden=inside;wall.hidden=!inside;register.hidden=inside;
  hatch.disabled=inside;action.disabled=inside;
  topLink.href=inside?'#hatch':'#gazette';topLink.textContent=inside?'Close hatch':'Patent wall';
  wall.classList.toggle('arrive',inside && !throughHatch);
  if(inside){
    register.open=false;
    document.title='The Patent Gazette · The Workshop';
    if(plate){plate.scrollIntoView({block:'center',behavior:'instant'});if(focus)plate.focus({preventScroll:true})}
    else{window.scrollTo({top:0,behavior:'instant'});if(focus)document.querySelector('#gazette-title').focus({preventScroll:true})}
  }else{
    document.title='The Workshop · The Orrery';
    window.scrollTo({top:0,behavior:'instant'});
    if(focus)action.focus({preventScroll:true});
  }
}
function finishOpening() {
  if (window.workshopNavigate) { window.workshopNavigate('#gazette'); return; }
  // Commit the route and layout together, with the Gazette still in the same place.
  if (location.hash !== '#gazette') history.pushState(null, '', '#gazette');
  show(true);
}

async function enter() {
  if (body.dataset.view !== 'hatch') return;
  // Request the first row at the click, while the swinging door still covers it.
  for (const plate of wall.querySelectorAll('.plate:nth-child(-n+3) .engraving')) plate.loading = 'eager';
  body.dataset.view = 'opening';
  action.disabled = true;
  hatch.disabled = true;
  register.inert = true;
  if (quiet()) { finishOpening(); return; }

  const bounds = well.getBoundingClientRect();
  if (bounds.bottom < bounds.height / 2 || bounds.top > innerHeight - bounds.height / 2) {
    well.scrollIntoView({block: 'center', behavior: 'smooth'});
  }
  const sequence = [];
  opening = sequence;
  const swing = door.getAnimations().find(animation => animation.transitionProperty === 'transform');
  if (swing) await swing.finished.catch(() => {});
  if (opening !== sequence || quiet()) return;

  // Use the center of the open well at this viewport size as the camera pivot.
  const hole = well.getBoundingClientRect();
  const stage = schematic.getBoundingClientRect();
  const scene = exterior.getBoundingClientRect();
  const x = hole.left + hole.width / 2;
  const y = hole.top + hole.height / 2;
  const centerY = (Math.max(0, scene.top) + Math.min(innerHeight, scene.bottom)) / 2;
  const dx = (document.documentElement.clientWidth / 2 - x) * 0.48;
  const dy = (centerY - y) * 0.48;
  const pivot = (x - stage.left) + 'px ' + (y - stage.top) + 'px';

  // Place the incoming wall at its final viewport position. Keep the outgoing
  // view visually stationary even if the hatch was activated after scrolling.
  const outgoingY = -window.scrollY;
  body.style.setProperty('--outgoing-y', outgoingY + 'px');
  body.dataset.entering = '';
  window.scrollTo({top: 0, behavior: 'instant'});
  wall.inert = true;
  wall.hidden = false;
  const duration = 1050;
  const push = schematic.animate([
    { transform: 'none', transformOrigin: pivot, offset: 0.08, easing: 'cubic-bezier(.42,0,.24,1)' },
    { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(1.75)', transformOrigin: pivot }
  ], { duration, fill: 'both' });
  const wallBox = wall.getBoundingClientRect();
  const startX = x + dx * 0.45 - wallBox.left;
  const startY = y + dy * 0.45 - wallBox.top;
  const endX = x + dx - wallBox.left;
  const endY = y + dy - wallBox.top;
  const cover = Math.hypot(Math.max(endX, wallBox.width - endX), Math.max(endY, wallBox.height - endY)) + 2;
  const aperture = (radius, cx, cy) => 'circle(' + radius + 'px at ' + cx + 'px ' + cy + 'px)';
  const insideRim = aperture(hole.width * 0.53, startX, startY);
  const reveal = wall.animate([
    { opacity: 0, clipPath: insideRim, offset: 0 },
    { opacity: 0, clipPath: insideRim, offset: 0.43, easing: 'ease-in' },
    { opacity: 1, clipPath: aperture(hole.width * 0.75, endX, endY), offset: 0.66, easing: 'cubic-bezier(.38,0,.32,1)' },
    { opacity: 1, clipPath: aperture(cover, endX, endY) }
  ], { duration, fill: 'both' });
  sequence.push(push, reveal);
  if (outgoingY) {
    const mast = document.querySelector('.mast');
    sequence.push(mast.animate([
      { transform: 'translateY(' + outgoingY + 'px)', offset: 0 },
      { transform: 'translateY(' + outgoingY + 'px)', offset: 0.55, easing: 'ease-out' },
      { transform: 'none' }
    ], { duration, fill: 'both' }));
  }
  await reveal.finished.catch(() => {});
  if (opening === sequence) finishOpening();
}
action.addEventListener('click',enter);hatch.addEventListener('click',enter);
window.addEventListener('hashchange',()=>show(true));
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  // Settled pages already have the scroll position and focus restored by the browser.
  if (opening || body.hasAttribute('data-flight') || body.dataset.view !== readRoute().view) show(false);
});
// An embedded room shares the outer page's history. A direct visit uses native anchors.
window.workshopSetRoute = (hash, focus) => {
  if (hash !== location.hash) history.replaceState(null, '', location.pathname + hash);
  show(focus);
};
document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href^="#"]');
  if (!link || !window.workshopNavigate || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  window.workshopNavigate(link.hash);
});
window.workshopShow=show;
applyMotion();show(false);
