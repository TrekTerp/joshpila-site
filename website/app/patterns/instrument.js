import { TAU, SHOULDER, PITCH, SAMPLES, cam, solve } from "./engine";
import { seedStream, circle, shades, starCut, labProofs, marbling, burnishPlate, tooling } from "./engraving";
import { markup, roomStyle, fontFaces, orreryStyle, flightStyle } from "./face";

const { sin, cos, hypot } = Math;

// Mount the same machine on either page. The Orrery owns the camera only
// during the flight. Clean up on Next navigation, including browser Back.
export function mountInstrument(host, standalone) {
  const scope = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const pageStyle = document.createElement('style');
  pageStyle.textContent = fontFaces + (standalone ? '' : orreryStyle);
  document.head.append(pageStyle);
  const globeMarkup = standalone ? '' :
    '<div class="field"></div><canvas class="world" width="1080" height="1080"></canvas>';
  scope.innerHTML = '<style>' + roomStyle + (standalone ? '' : flightStyle) +
    '</style>' + globeMarkup + '<div class="room">' + markup + '</div>';
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const observers = [];
  const listen = (node, name, handler, options) =>
    node.addEventListener(name, handler, { ...options, signal });
  function watch(observer, node, options) {
    observers.push(observer);
    observer.observe(node, options);
  }
  let onDispose;

  const $=id=>scope.getElementById(id);
  let orbitMotion=null, followTip=null;
  let previewEnabled=true, hoverReady=true;
  const oldThread=$('old-thread'), stageBoard=scope.querySelector('.board');
  const coarse=matchMedia('(hover: none) and (pointer: coarse)');
  const labs=[...scope.querySelectorAll('nav a')];
  labProofs(labs);
  const paper=$('paper');
  watch(new ResizeObserver(()=>marbling(paper)),paper);
  function touchMode(touch){
    stageBoard.classList.toggle('touch',touch);
    for(const a of labs){
      if(touch){a.setAttribute('role','button');a.setAttribute('aria-pressed',String(a.classList.contains('active')));a.removeAttribute('aria-current')}
      else {a.removeAttribute('role');a.removeAttribute('aria-pressed');if(a.classList.contains('active'))a.setAttribute('aria-current','true')}
    }
  }
  touchMode(coarse.matches);
  listen(coarse,'change',e=>touchMode(e.matches));
  const prompts=['What does a secret look like?','Can randomness draw a triangle?','Can every line add up to fifteen?','When does a handful of cells come alive?','How does a current find its path?','Why do four digits keep finding 6174?','When does a curl become a leaf?'];
  const plate=$('plate').getContext('2d'), gold=$('thread').getContext('2d'), arm=$('arm').getContext('2d');
  const extent=118, pitch=PITCH*SAMPLES;
  const trail=16*SAMPLES, feather=3*SAMPLES, refresh=SAMPLES/12;
  // Turns per second. The 13- and 7-fold cams swing more often per turn.
  function windingRate(i){return i===0 ? .08 : i===5 ? .11 : .14}
  let chosen=4, step=SAMPLES, last=0, pending=0;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  function savedQuiet(){
    try{return localStorage.getItem('orrery-workshop-motion')==='paused'}catch{return false}
  }
  let quietChoice=savedQuiet();
  let reduced=media.matches||quietChoice, playing=!reduced, transition=null;
  if(reduced)step=trail;
  // A circular history contains just the visible thread and one endpoint.
  // Always append from the last sample so spool rotation uses real arc length.
  const capacity=trail+1, xy=new Float64Array(2*capacity);
  let sampled=-1, inked=-1, lastFade=0, feed=0;
  function resetTrace(to){
    sampled=Math.max(0,to-trail)-1;
    inked=-1;feed=0;lastFade=0;
  }
  function sampleTo(to){
    const first=sampled+1;
    for(let i=first;i<=to;i++){
      const {px,py}=solve(cam(chosen,i/pitch));
      const k=2*(i%capacity);
      if(i>first || (i>0 && inked>=0)){
        const prev=2*((i-1)%capacity);
        feed+=hypot(px-xy[prev],py-xy[prev+1]);
      }
      xy[k]=px;xy[k+1]=py;
    }
    sampled=to;
  }
  function clear(c){c.clearRect(-extent,-extent,2*extent,2*extent)}
  let threadFinish, gauge, lastGauge;
  function foundation(){
    clear(plate);
    burnishPlate(plate);
    hardware=tooling(Math.max(4,arm.canvas.width/(2*extent)));
    gauge=Math.max(.345,192/Math.max(200,gold.canvas.clientWidth));
    threadFinish=shades(gold.createLinearGradient(-68,-72,63,80),
      ['#e79232','#ffdf82','#fff4bc','#ffbd4e','#ffe291','#ec9935','#fff1a4']);
  }
  // Extend the tip every frame. Periodically recompose the visible line so
  // removing an old strand never rubs out a younger strand at a crossing.
  function wind(to, width=gauge){
    // The short first stroke can be redrawn during approach. Once at
    // rest, append new wire and only rebuild for fading or a resize.
    sampleTo(to);
    if(width!==lastGauge){inked=-1;lastGauge=width}
    if(to===inked)return;
    if(inked<0 || (to>trail-feather && to-lastFade>=refresh)){
      clear(gold);lastFade=to;inked=Math.max(0,to-trail);
    }
    gold.lineCap='round';gold.lineJoin='round';
    gold.strokeStyle=threadFinish;gold.lineWidth=width;
    gold.globalCompositeOperation='source-over';
    while(inked<to){
      const age=to-inked;
      const stride=age>trail-feather?refresh:SAMPLES;
      const stop=Math.min(to,inked+stride);
      const a=Math.min(1,(trail-age+(stop-inked)/2)/feather);
      gold.globalAlpha=.93*a*a*(3-2*a);
      gold.beginPath();
      const k=2*(inked%capacity);
      gold.moveTo(xy[k],xy[k+1]);
      while(inked<stop){
        const j=2*(++inked%capacity);
        gold.lineTo(xy[j],xy[j+1]);
      }
      gold.stroke();
    }
    gold.globalAlpha=1;
  }
  let hardware;
  function mechanism(target,length,lift){
    const {turn,x,y,ex,ey}=solve(target),c=arm;
    const {cap,carriage,reel,upper,lower}=hardware;
    clear(c);c.save();c.rotate(turn);
    const px=c.canvas.width/(2*extent);
    c.shadowColor='#000b';c.shadowBlur=px*.87;c.shadowOffsetX=px*.5;c.shadowOffsetY=px*1.22;
    function fit(part,a,b,rotation,scale=1){
      c.save();c.translate(a,b);c.rotate(rotation);c.scale(scale,scale);
      part(c);c.restore();
    }
    fit(carriage,0,-SHOULDER,0);
    fit(upper,0,-SHOULDER,Math.atan2(ey+SHOULDER,ex));
    fit(lower,ex,ey,Math.atan2(y-ey,x-ex));
    fit(cap,ex,ey,-turn);
    fit(reel,0,-SHOULDER,length/5.5);
    c.shadowColor='transparent';
    fit(cap,0,-SHOULDER,-turn,.68);
    if(!lift){
      c.translate(x,y);c.rotate(-turn);
      const flare=c.createRadialGradient(0,0,0,0,0,8.5);
      flare.addColorStop(0,'#fffeda');flare.addColorStop(.125,'#ffcf61de');
      flare.addColorStop(.38,'#ff972e65');flare.addColorStop(1,'#ff850000');
      c.globalCompositeOperation='lighter';
      circle(c,0,0,8.5,flare);
      starCut(c,0,0,3.6,'#fff1a4cc');
      circle(c,0,0,.86,'#ffffe7');
    }
    c.restore();
  }
  function render(width){
    // Keep the arm smooth at low speed, even between thread samples.
    const s=Math.round(step),target=cam(chosen,step/pitch);
    wind(s,width);
    mechanism(target,feed,false);
    followTip?.(target);
  }
  function releaseOldThread(){
    oldThread.style.opacity=0;
    if(oldThread.width>1)oldThread.width=oldThread.height=1;
  }
  function resize(){
    if(transition){
      transition=null;
      $('thread').style.opacity=1;
      releaseOldThread();
    }
    const n=Math.min(1920,Math.max(720,Math.round($('plate').clientWidth*Math.max(1.75,window.devicePixelRatio))));
    for(const c of [plate,arm,gold]){
      const size=c===arm?Math.min(n,Math.round($('plate').clientWidth*Math.max(1.25,devicePixelRatio))):n;
      c.canvas.width=c.canvas.height=size;
      c.setTransform(size/(2*extent),0,0,size/(2*extent),size/2,size/2);
    }
    inked=-1;foundation();render();
  }
  function wake(){if(!pending)pending=requestAnimationFrame(frame)}
  function frame(now){
    pending=0;
    if(playing && orbitMotion?.(now)){wake();return}
    const dt=last?Math.min(.12,(now-last)/1000):0;last=now;
    if(transition){
      const p=Math.max(0,Math.min(1,(now-transition.start)/360));
      const u=p*p*(3-2*p);
      const {from,to}=transition;
      const pose={x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u,turn:to.turn};
      transition.pose=pose;
      oldThread.style.opacity=1-u;
      $('thread').style.opacity=u;
      const targetFeed=feed;
      const circumference=TAU*5.5;
      const delta=targetFeed-transition.feed;
      transition.currentFeed=transition.feed+u*(delta-Math.round(delta/circumference)*circumference);
      mechanism(pose,transition.currentFeed,true);
      if(p>=1){transition=null;releaseOldThread();render()}
    }else if(playing){
      step+=dt*SAMPLES*windingRate(chosen);
      render();
    }
    if(playing||transition)wake();
    else last=0;
  }
  function play(on){
    playing=on;last=0;
    if(on)wake()
  }
  function restartAt(n){
    transition=null;releaseOldThread();gold.canvas.style.opacity=1;
    step=n;resetTrace(Math.round(n));render();
  }
  function choose(i){
    if(!previewEnabled||i===chosen)return;
    const s=Math.round(step);
    const from=transition?.pose||cam(chosen,step/pitch);
    const oldFeed=transition?.currentFeed??feed;
    // Preserve the angular position when changing cams. Only past thread
    // that is still visible needs to be sampled for the next destination.
    chosen=i;
    labs.forEach((a,k)=>{
      a.classList.toggle('active',k===i);
      if(a.hasAttribute('aria-pressed'))a.setAttribute('aria-pressed',String(k===i));
      else if(k===i)a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
    $('question').textContent=prompts[i];
    $('enter').textContent='Open '+labs[i].textContent;
    $('enter').href=labs[i].href;
    if(reduced){resetTrace(s);render();return}
    // Keep the visible lines in a short-lived scratch layer, even if the
    // user changes direction mid-preview. No blank frame between patterns.
    const c=oldThread.getContext('2d');
    if(!transition){
      oldThread.width=gold.canvas.width;oldThread.height=gold.canvas.height;
    }else{
      c.globalCompositeOperation='destination-in';
      c.fillStyle='rgba(0,0,0,'+Number(oldThread.style.opacity)+')';
      c.fillRect(0,0,oldThread.width,oldThread.height);
      c.globalCompositeOperation='source-over';
    }
    c.globalAlpha=transition?Number(gold.canvas.style.opacity):1;
    c.drawImage(gold.canvas,0,0);c.globalAlpha=1;
    oldThread.style.opacity=1;gold.canvas.style.opacity=0;
    resetTrace(s);wind(s);
    transition={from,pose:from,to:cam(chosen,step/pitch),start:performance.now(),feed:oldFeed};
    wake();
  }
  let delay;
  function holdPreviews(){
    clearTimeout(delay);previewEnabled=false;hoverReady=false;
    if(transition){
      transition=null;releaseOldThread();gold.canvas.style.opacity=1;render();
    }
  }
  function enablePreviews(){
    previewEnabled=true;hoverReady=false;
  }
  function schedulePreview(i){
    clearTimeout(delay);
    if(previewEnabled&&hoverReady&&i!==chosen)delay=setTimeout(()=>choose(i),90)
  }
  labs.forEach((a,i)=>{
    a.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse'&&hoverReady)schedulePreview(i);
    });
    a.addEventListener('pointermove',e=>{
      if(!previewEnabled||e.pointerType!=='mouse')return;
      if(stageBoard.classList.contains('touch'))touchMode(false);
      if(!hoverReady&&(e.movementX||e.movementY)){hoverReady=true;schedulePreview(i)}
    });
    a.addEventListener('pointerleave',()=>clearTimeout(delay));
    a.addEventListener('pointerdown',e=>{
      clearTimeout(delay);
      if(e.pointerType)touchMode(e.pointerType!=='mouse');
    });
    a.addEventListener('focus',()=>{
      if(!stageBoard.classList.contains('touch')&&a.matches(':focus-visible')){clearTimeout(delay);choose(i)}
    });
    a.addEventListener('keydown',e=>{
      if(e.key===' '&&stageBoard.classList.contains('touch')){e.preventDefault();choose(i)}
    });
    a.addEventListener('click',e=>{
      if(stageBoard.classList.contains('touch')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
        e.preventDefault();choose(i)
      }
    });
  });
  function setReduced(v){
    $('motion').setAttribute('aria-checked',String(v));
    if(reduced===v)return;
    reduced=v;
    if(v){
      play(false);
      if(transition){transition=null;releaseOldThread();gold.canvas.style.opacity=1;render()}
    }else play(true);
  }
  function updatePreference(){
    $('motion').disabled=media.matches;
    $('motion').title=media.matches?'Reduced motion is enabled in your device settings':'';
    setReduced(quietChoice||media.matches);
  }
  $('motion').onclick=()=>{
    quietChoice=!quietChoice;
    try{localStorage.setItem('orrery-workshop-motion',quietChoice?'paused':'running')}catch{}
    updatePreference()
  };
  listen(media,'change',updatePreference);
  updatePreference();
  listen(document,'visibilitychange',()=>last=0);
  watch(new ResizeObserver(resize),$('plate'));
  $('motion').setAttribute('aria-checked',reduced);
  resize();play(playing);

  if (!standalone) {
    // There is only one plotter. The planet is its mount seen at orbital scale.
    // Move the existing assembly to the projected coordinate of the Three mesh.
    const find=s=>scope.querySelector(s), machine=find('.machine'), world=find('.world'),
      field=find('.field'), shell=document.querySelector('.concept-orrery'),
      html=document.documentElement, mast=find('header'), nameplate=find('h1'),
      caption=find('.caption');
    const clamp=x=>Math.max(0,Math.min(x,1)), mix=(a,b,t)=>a+(b-a)*t;
    function smooth(lo,hi,v){const u=clamp((v-lo)/(hi-lo)); return u*u*(3-2*u)}
    let progress=0, aim=0, activeFlight=0, then=0, projection, origin, dimensions, priorFocus;
    let onOrbit=true, orbitPhase=0, orbitStamp=0, siteMotion=false;
    const room=find('.room'), skip=document.createElement('button');
    skip.type='button';skip.className='skip';skip.textContent='Skip flight';skip.hidden=true;
    skip.onclick=()=>settle(aim);scope.appendChild(skip);
    holdPreviews();
    const beacon=document.createElement('span');
    beacon.className='beacon';scope.appendChild(beacon);
    let projectedWidth=1,view,tip=solve(cam(chosen,step/pitch));
    function lightTip(){
      if(!view)return;
      const {dx,dy,size,tilt,angle}=view;
      const px=tip.px*size/(2*extent),py=tip.py*cos(tilt)*size/(2*extent);
      beacon.style.transform='translate3d('+(dx+cos(angle)*px-sin(angle)*py-1.8)+'px,'+(dy+sin(angle)*px+cos(angle)*py-1.8)+'px,0)';
    }
    followTip=target=>{
      tip=solve(target);
      if(view)lightTip();
    };
    const arrivalSeconds=2.65;
    const slow=Math.min(3,Math.max(1,+new URL(location.href).searchParams.get('slow')||1));

    // Project the meridians and parallels of a tilted engraved globe, clipping
    // the hidden hemisphere. The instrument seats on a tangent plane above it.
    function shellArt(){
      const c=baseWorld.getContext('2d');
      c.setTransform(1,0,0,1,540,540);
      const glow=c.createRadialGradient(0,0,449,0,0,540);
      glow.addColorStop(0,'#ffc56b9c');glow.addColorStop(.32,'#e69d442e');glow.addColorStop(1,'#e69d4400');
      circle(c,0,0,540,glow);
      const base=c.createRadialGradient(-216,-258,10,-130,-167,652);
      ['#90c6ae','#247b70','#0b514d','#032c2c','#02191e','#01080d'].forEach((x,i)=>base.addColorStop(i/5,x));
      circle(c,0,0,460,base);
      const rnd=seedStream(1729);
      for(let i=0;i<9000;i++){
        const a=rnd()*TAU,r=456*Math.sqrt(rnd()),size=.4+1.4*rnd();
        c.fillStyle=i%2?'#99ffe51c':'#010e133a';
        c.fillRect(r*cos(a),r*sin(a),size,size);
      }
      const reflection=c.createRadialGradient(-260,-312,0,-260,-312,238);
      reflection.addColorStop(0,'#d5ffdf8f');reflection.addColorStop(.32,'#b0f6eca3');
      reflection.addColorStop(1,'#8bffdb00');
      c.save();c.beginPath();c.arc(0,0,460,0,TAU);c.clip();
      circle(c,-260,-312,238,reflection);c.restore();
      const shade=c.createRadialGradient(-180,-210,122,-55,-54,527);
      shade.addColorStop(0,'#eeffd709');shade.addColorStop(.52,'#06121211');shade.addColorStop(.9,'#000d15a3');shade.addColorStop(1,'#00111bcb');
      circle(c,0,0,460,shade);
      const rim=c.createRadialGradient(0,0,424,0,0,461);
      rim.addColorStop(0,'#d1ffe800');rim.addColorStop(1,'#bae2cb66');
      circle(c,0,0,460,rim,'#ecd98fa6',2.3);
      circle(c,0,0,454,null,'#ffedc570',1.2);
    }
    const baseWorld=document.createElement('canvas');
    baseWorld.width=baseWorld.height=world.width;
    shellArt();
    // Rotate a single engraved shell and its tangent plate about the same
    // two axes. Light remains anchored in screen space. Precompute longitude
    // and latitude samples once and only repaint when orientation changes.
    const engraving=[];
    function engrave(count,point,width,opacity){
      const path=new Float32Array((count+1)*3);
      for(let i=0;i<=count;i++){
        const [u,v]=point(i/count);
        path.set([cos(v)*sin(u)*460,sin(v)*460,cos(v)*cos(u)*460],3*i);
      }
      engraving.push({path,width,opacity});
    }
    for(let i=0;i<48;i++)engrave(84,t=>[TAU*i/48,(t-.5)*Math.PI],i%6?1.1:2.1,i%6?.18:.52);
    for(let i=-11;i<=11;i++)engrave(168,t=>[TAU*t,i*TAU/48],i%3?1.05:2.2,i%3?.16:.49);
    // Two braided equatorial fillets on the same sphere as the grid.
    for(const equator of [-.8,0,.8]){
      for(const offset of [-.148,-.125,.125,.148]){
        engrave(240,t=>[TAU*t,equator+offset],Math.abs(offset)>.13?2:3.7,.9);
      }
      for(const side of [-1,1]){
        for(const amplitude of [.069,.102]){
          engrave(480,t=>[TAU*t,equator+side*amplitude*sin(12*TAU*t)],2.1,.87);
        }
      }
      for(let i=0;i<24;i++){
        const center=(i+.5)*TAU/24;
        engrave(12,t=>[center+.028*cos(t*TAU),equator+.039*sin(t*TAU)],2.9,.96);
      }
    }
    for(const pole of [-1,1]){
      for(const a of [.054,.101]){
        engrave(400,t=>[TAU*t,pole*(1.15+a*cos(12*TAU*t))],2,.7);
      }
    }
    const globe=world.getContext('2d');
    globe.setTransform(1,0,0,1,540,540);
    const metal=globe.createLinearGradient(-320,-330,320,330);
    metal.addColorStop(0,'#fff5bf');metal.addColorStop(.25,'#ffd981');
    metal.addColorStop(.58,'#c6833d');metal.addColorStop(.7,'#fde6a0');
    metal.addColorStop(1,'#cb8a43a6');
    const terminator=globe.createLinearGradient(-277,-270,330,320);
    terminator.addColorStop(0,'#ccfceb14');terminator.addColorStop(.36,'#0e3e3e00');
    terminator.addColorStop(1,'#00050bac');
    let lastPitch;
    function turnGlobe(tilt,roll){
      if(tilt===lastPitch)return;
      lastPitch=tilt;
      globe.clearRect(-540,-540,1080,1080);globe.drawImage(baseWorld,-540,-540);
      const c=cos(1.16-tilt),s=sin(1.16-tilt),cr=cos(roll),sr=sin(roll);
      globe.strokeStyle=metal;
      for(const {path,width,opacity} of engraving){
        globe.beginPath();
        let down=false;
        for(let j=0;j<path.length;j+=3){
          const x=path[j],y=path[j+1],z=path[j+2];
          if(z*c-y*s<0){down=false;continue}
          const h=y*c+z*s,a=x*cr-h*sr,b=x*sr+h*cr;
          if(down)globe.lineTo(a,b);else globe.moveTo(a,b);
          down=true;
        }
        globe.lineWidth=width;globe.globalAlpha=opacity;globe.stroke();
      }
      globe.globalAlpha=1;
      // Soften the engraving at the unlit limb.
      globe.fillStyle=terminator;
      globe.beginPath();globe.arc(0,0,459,0,TAU);globe.fill();
    }
    function measure(){
      // offset dimensions exclude the orbit scale; subpixel precision is
      // important on the final frame so measure the untransformed dial.
      const saved=machine.style.transform;
      // A resize can arrive in the middle of a zoom. Sample the original
      // camera bounds without our own transform, all before the next paint.
      const oldCamera=shell.style.transform;
      shell.style.transform='';
      machine.style.transform='none';
      const r=machine.getBoundingClientRect();
      machine.style.transform=saved;
      const b=shell.getBoundingClientRect();
      dimensions={x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,left:b.left,top:b.top};
      origin=locate()||origin;
      shell.style.transform=oldCamera;
    }
    function locate(){
      if(projection?.mount.isConnected){
        const box=projection.mount.getBoundingClientRect();
        return {x:box.x+projection.x,y:box.y+projection.y,r:Math.max(5,projection.radius*1.065)};
      }
      const rect=document.querySelector('.chart-instrument')?.getBoundingClientRect();
      if(rect?.width)return {x:rect.x+.5663*rect.width,y:rect.y+.3336*rect.height,r:Math.max(5,rect.width*.01075)};
    }
    function orbit(){
      if(signal.aborted||!onOrbit)return;
      const pos=locate();
      if(pos?.r>0){
        origin=pos;
        place(0);
      }
    }
    function place(t){
      const d=dimensions;
      const fly=smooth(0,.78,t),turn=smooth(.17,.69,t),approach=smooth(0,.79,t);
      const x=mix(origin.x,d.x,fly),y=mix(origin.y,d.y,fly);
      const tilt=(1-turn)*.56, roll=-.40*(1-turn);
      turnGlobe(tilt,roll);
      // A rigid 69% radius socket turns into view before the globe fills
      // the periphery. Its projected axis and foreshortening share one tilt.
      const size=mix(origin.r*1.40,d.w,approach*(.34+.66*approach));
      projectedWidth=size;
      const mountRadius=size/1.40;
      const offset=-mountRadius*.69*sin(tilt);
      const dx=x-offset*sin(roll),dy=y+offset*cos(roll);
      const scale=size/d.w;
      view=size<125?{dx,dy,size,tilt,angle:roll}:null;
      beacon.style.opacity=1-smooth(22,125,size);
      lightTip();
      machine.style.transform='translate3d('+(dx-d.x)+'px,'+(dy-d.y)+'px,0) rotate('+roll+'rad) scale('+scale+','+scale*cos(tilt)+')';
      machine.style.visibility='visible';
      const edge=Math.hypot(innerWidth,innerHeight)*.63;
      const spread=smooth(.53,.85,t);
      const radius=mix(mountRadius,Math.max(mountRadius,edge),spread*spread);
      const factor=radius/460*1080/960;
      world.style.transform='translate3d('+(x-480*factor)+'px,'+(y-480*factor)+'px,0) scale('+factor+')';
      world.style.visibility=t>=.87?'hidden':'visible';
      if(!t&&onOrbit)return;
      const flatten=smooth(.57,.851,t);
      world.style.opacity=1-flatten;
      machine.style.setProperty('--glass',1-smooth(.18,.73,t));
      field.style.opacity=smooth(.16,.64,t);
      paper.style.opacity=smooth(.51,.86,t);
      shell.style.opacity=1-.87*smooth(.125,.55,t);
      const zoom=1+Math.min(3.8*fly,Math.max(0,radius/origin.r-1)*.64);
      const tx=x-d.left-(origin.x-d.left)*zoom,ty=y-d.top-(origin.y-d.top)*zoom;
      shell.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+zoom+')';
      html.style.setProperty('--chrome',1-smooth(0,.155,t));
      const lettering=smooth(.68,.90,t);
      nameplate.style.opacity=lettering;
      nameplate.style.transform='translateY('+((1-lettering)*10)+'px)';
      mast.style.opacity=smooth(.65,.88,t);

      caption.style.opacity=smooth(.81,.99,t);
      labs.forEach((a,i)=>{
        const start=.735+(i<3?i:i-3)*.026;
        const line=smooth(start,start+.116,t);
        a.style.opacity=smooth(0,.19,line);
        a.style.setProperty('--leader',line);
        a.style.setProperty('--label',smooth(start+.067,start+.173,t));
      });
    }
    function syncMotion(){
      siteMotion=shell.classList.contains('quiet-motion');
      if(onOrbit)quietChoice=siteMotion;
      updatePreference();
      if(activeFlight&&reduced)settle(aim);
    }
    function settle(target){
      cancelAnimationFrame(activeFlight);activeFlight=0;then=0;
      progress=target;
      if(target && !reduced && step<=SAMPLES){step=SAMPLES;render()}
      skip.hidden=true;
      place(target);
      shell.style.opacity='';
      if(target){
        world.style.display='none';
        html.dataset.patternFlight='landed';
        shell.style.transform='';
        host.inert=false;host.removeAttribute('aria-hidden');room.inert=false;
        enablePreviews();
        document.title='Patterns · Josh Pila';
        machine.style.transform='none';
        nameplate.tabIndex=-1;
        if(!scope.activeElement||scope.activeElement===skip)nameplate.focus({preventScroll:true});
      }else{
        delete html.dataset.patternFlight;
        html.style.removeProperty('--chrome');
        shell.style.transform='';
        shell.inert=false;
        onOrbit=true;
        orbitPhase=(step/SAMPLES)%1;
        host.inert=true;host.setAttribute('aria-hidden','true');
        document.title='Josh Pila · Orrery';
        if(priorFocus?.isConnected)requestAnimationFrame(()=>{
          if(signal.aborted||!onOrbit)return;
          const focus=priorFocus.closest('details:not([open])')?.querySelector('summary') || priorFocus;
          focus.focus({preventScroll:true});
        });
        orbit();syncMotion();
      }
    }
    function tick(time){
      // Advance by visible elapsed time. Capping each frame at 90 ms
      // stretched a 2.65 s flight into half a minute on software renderers.
      const dt=then?Math.max(0,time-then):0;then=time;
      const length=(aim?arrivalSeconds*1000:1890)*slow;
      progress=clamp(progress+(aim?1:-1)*dt/length);
      if(progress===aim){settle(aim);return}
      place(progress);
      if(aim&&progress>.842&&room.inert){
        room.inert=false;enablePreviews();
        if(scope.activeElement===skip){
          nameplate.tabIndex=-1;nameplate.focus({preventScroll:true})
        }
        skip.hidden=true;
      }
      activeFlight=requestAnimationFrame(tick);
    }
    function travel(target){
      if(target===aim&&(activeFlight||progress===target))return;
      if(!origin){origin=locate()||{x:innerWidth*.55,y:innerHeight*.41,r:12}}
      if(onOrbit){
        const focused=document.activeElement;
        priorFocus=focused===document.body||focused===host ?
          document.querySelector('[data-pattern-trigger], .orrery-world-labels button:nth-child(3),.chart-label:nth-of-type(6)'):focused;
        measure();origin=locate()||origin;
        onOrbit=false;
        // An idle planet has no drawing clock. Begin a fresh inscription
        // only on a new visit, never on a mid-flight reversal.
        if(playing)restartAt(0);
        else if(step<SAMPLES)restartAt(trail);
      }
      aim=target;then=performance.now();
      if(!target && lastGauge!==gauge)render();
      holdPreviews();
      host.scrollTop=0;
      if(progress===1 && !target){
        measure();
        origin=locate()||origin;
      }
      world.style.display='block';
      html.dataset.patternFlight='moving';
      shell.inert=true;
      if(reduced||siteMotion||media.matches){settle(target);return}
      host.inert=false;host.removeAttribute('aria-hidden');room.inert=true;
      skip.hidden=false;
      skip.focus({preventScroll:true});
      if(!activeFlight){place(progress);activeFlight=requestAnimationFrame(tick)}
    }
    function open(){
      if(location.hash!=='#patterns')history.pushState({fromOrrery:true},'','#patterns');
      travel(1);
    }
    function leave(){
      if(!aim)return;
      if(history.state?.fromOrrery)history.back();
      else {history.replaceState(null,'',location.pathname+location.search);travel(0)}
    }
    function followHistory(){travel(location.hash==='#patterns'?1:0)}
    listen(host,'projection',e=>{
      projection=e.detail;
      // A held camera emits another projection only when it has been refit.
      if(activeFlight&&!onOrbit)resituate();
      else orbit();
    });
    listen(host,'approach',e=>{e.preventDefault();open()});
    listen(document,'visibilitychange',()=>{then=0;orbitStamp=0});
    listen(window,'popstate',followHistory);
    listen(window,'hashchange',followHistory);
    listen(window,'keydown',e=>{
      if(e.key==='Escape'&&aim){e.preventDefault();e.stopImmediatePropagation();leave()}
    },true);
    for(const a of [find('.home'),find('.brand')]){
      a.addEventListener('click',e=>{
        if(e.button||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
        e.preventDefault();leave()
      });
    }
    const switchMotion=$('motion').onclick;
    $('motion').onclick=()=>{
      switchMotion();
      const control=shell.querySelector('.motion-switch input');
      if(control && control.checked!==reduced)control.click();
    };
    watch(new MutationObserver(syncMotion),shell,{attributes:true,attributeFilter:['class']});
    listen(media,'change',syncMotion);
    function resituate(){
      if(!onOrbit&&progress===1&&!activeFlight)return;
      measure();
      if(onOrbit)orbit();else place(progress);
    }
    listen(window,'resize',resituate);
    listen(window,'scroll',orbit,{passive:true});
    watch(new ResizeObserver(resituate),find('.board'));
    measure();
    // Hydration may restore a persisted motion setting after this script runs.
    siteMotion=shell.classList.contains('quiet-motion')||quietChoice;
    orbit();
    const chartWatcher=new MutationObserver(()=>{
      if(document.querySelector('.chart-instrument')){orbit();chartWatcher.disconnect()}
    });
    if(!document.querySelector('.chart-instrument'))watch(chartWatcher,shell,{childList:true,subtree:true});
    onDispose = () => {
      cancelAnimationFrame(activeFlight);
      chartWatcher.disconnect();
      if (html.hasAttribute('data-pattern-flight')) {
        delete html.dataset.patternFlight;
        html.style.removeProperty('--chrome');
        shell.style.transform = shell.style.opacity = '';
        shell.inert = false;
      }
    };
    if(location.hash==='#patterns'){aim=1;onOrbit=false;origin={x:dimensions.x,y:dimensions.y,r:15};shell.inert=true;settle(1)}
    // The small orbital highlight moves independently of the thread.
    // During arrival, tie the first turn to the camera so waiting on
    // the Orrery, a slow frame or a background tab cannot use them up.
    orbitMotion=now=>{
      if(transition)return false;
      if(onOrbit){
        if(now-orbitStamp<44)return true;
        const dt=last?Math.min(.18,(now-last)/1000):0;
        orbitStamp=last=now;
        orbitPhase=(orbitPhase+dt*.087)%1;
        followTip(cam(chosen,orbitPhase/PITCH));
        return true;
      }
      if(activeFlight && aim && step<SAMPLES){
        const t=progress;
        // Ease out while the dial is still small. At landing the derivative
        // matches the ongoing drawing speed, so the arm never kicks forward.
        const coast=arrivalSeconds*windingRate(chosen);
        step=Math.max(step,SAMPLES*(coast*t+(1-coast)*(1-(1-t)**4)));
        const approachGauge=Math.min(1.55,235/Math.max(1,projectedWidth));
        last=now;
        render(mix(Math.max(gauge,approachGauge),gauge,smooth(.55,.79,t)));
        return true;
      }
      return false;
    };
  }

  return () => {
    lifetime.abort();
    clearTimeout(delay);
    cancelAnimationFrame(pending);
    observers.forEach(observer => observer.disconnect());
    onDispose?.();
    pageStyle.remove();
    scope.replaceChildren();
  };
}
