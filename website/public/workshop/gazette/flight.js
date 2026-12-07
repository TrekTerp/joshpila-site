// The visible globe travels as a single DOM node. Its destination slot supplies the
// final coordinates on every frame, including after a viewport or font-size change.
(() => {
  const room = document.querySelector('#workshop-room');
  let onFinish = null;
  const globe = document.querySelector('.globe');
  let active = null;
  let releaseSource = null;

  function smooth(t) { return t*t*t*(t*(t*6-15)+10); }
  function between(t,a,b) { return Math.min(1,Math.max(0,(t-a)/(b-a))); }
  function restoreSource() {
    if(releaseSource)releaseSource();
    releaseSource=null;
    globe.querySelectorAll('.live-surface').forEach(node=>node.remove());
    globe.classList.remove('live-globe');
  }
  function settle(complete) {
    if(!active)return;
    const {raf,slot,plane}=active;
    active=null;
    cancelAnimationFrame(raf);
    slot.remove();
    globe.style.removeProperty('transform');
    globe.style.removeProperty('--hardware');
    globe.style.removeProperty('--rim');
    globe.style.removeProperty('--daylight');
    plane.remove();
    room.style.opacity='';
    delete document.body.dataset.flight;
    room.inert=false;
    if (releaseSource) releaseSource();
    releaseSource=null;
    const finished=onFinish;
    onFinish=null;
    finished?.(complete);
  }
  window.workshopCancelFlight=()=>settle(false);
  window.workshopFinishFlight=()=>settle(true);
  window.workshopArrival=(frame, finished)=>{
    if(active){frame?.release();return;}
    restoreSource();
    if (!frame || window.workshopQuiet()) {
      frame?.release();
      finished(true);
      return;
    }
    onFinish=finished;
    releaseSource=frame.release;
    if(frame?.surface){
      frame.surface.className='live-surface';
      frame.surface.setAttribute('aria-hidden','true');
      globe.insertBefore(frame.surface,globe.querySelector('.hatch'));
      if(frame.litSurface){
        frame.litSurface.hidden=false;
        frame.litSurface.className='live-surface lit-surface';
        frame.litSurface.setAttribute('aria-hidden','true');
        globe.insertBefore(frame.litSurface,globe.querySelector('.hatch'));
      }
      globe.classList.add('live-globe');
    }
    const body=document.body;
    body.removeAttribute('data-arrival');
    body.dataset.flight='';
    body.dataset.view='hatch';
    room.inert=true;
    room.hidden=false;
    room.style.opacity='0';
    document.querySelector('#exterior').hidden=false;
    document.querySelector('#gazette').hidden=true;
    document.querySelector('#register').hidden=false;
    window.scrollTo({top:0,behavior:'instant'});
    const slot=globe.cloneNode(false);
    slot.setAttribute('aria-hidden','true');
    globe.before(slot);
    const plane=document.createElement('div');
    plane.className='flight-plane';
    plane.setAttribute('aria-hidden','true');
    // The moving surface also exists under the landing page's natural clipping
    // and text layers. Crossfade the two registered copies before the zoom ends.
    const foreground=globe.cloneNode(true);
    const originals=globe.querySelectorAll('canvas');
    foreground.querySelectorAll('canvas').forEach((copy,i)=>{
      copy.getContext('2d')?.drawImage(originals[i],0,0);
    });
    foreground.inert=true;
    plane.append(foreground);
    body.append(plane);
    active={plane,slot,raf:0};
    const box=slot.getBoundingClientRect();

    if(!box.width){settle(true);return;}
    const start=performance.now();
    function paint(now){
      if(!active)return;
      const t=Math.min(1,(now-start)/1650);
      const u=smooth(t);
      const end=slot.getBoundingClientRect();
      const naturalWidth=slot.offsetWidth;
      if(!naturalWidth||window.workshopQuiet()){settle(true);return;}
      const radius=frame.radius+(end.width/2-frame.radius)*u;
      const x=frame.centerX+(end.left+end.width/2-frame.centerX)*u;
      const y=frame.centerY+(end.top+end.height/2-frame.centerY)*u;
      plane.style.width=naturalWidth+'px';
      plane.style.transform='translate3d('+(x-radius)+'px,'+(y-radius)+'px,0) scale('+(2*radius/naturalWidth)+')';
      const scale=end.width/naturalWidth;
      const localX=(x-end.left-end.width/2)/scale;
      const localY=(y-end.top-end.height/2)/scale;
      globe.style.transform='translate(-50%,-50%) translate('+localX+'px,'+localY+'px) scale('+2*radius/end.width+')';
      for(const style of [plane.style,globe.style]){
        style.setProperty('--hardware',smooth(between(t,.24,.81)));
        style.setProperty('--daylight',smooth(between(t,.1,.89)));
        style.setProperty('--rim',smooth(between(t,.15,.68)));
      }
      plane.style.opacity=String(1-smooth(between(t,.60,.92)));
      // The Observatory stays opaque underneath the incoming room, so there is no black interstitial.
      room.style.opacity=String(smooth(between(t,.05,.90)));
      if(t===1){settle(true);return;}
      active.raf=requestAnimationFrame(paint);
    }
    paint(start);
  };
  window.addEventListener('keydown',e=>{
    if(active&&e.key==='Escape'){
      settle(false);
    }
  });
})();
