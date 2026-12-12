import { cam, solve, TAU, PITCH, LINK } from "./engine";
const { sin, cos } = Math;

function circle(c,x,y,r,fill,stroke,width=.3){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function line(c,x1,y1,x2,y2,width,col){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=col;c.stroke()
}
// All distances on the plate, carriage and linkages use the engine's mm.
function shades(gradient, stops) {
  stops.forEach((color,i)=>gradient.addColorStop(i/(stops.length-1),color));
  return gradient;
}
function alloy(c,r,angle=0){
  const stops=['#905120','#f9df9b','#b47a33','#75431c','#e7a855','#ffedb1','#cc8b45','#6e391b','#c18342','#fff1c4','#dea561','#87481e','#905120'];
  return shades(c.createConicGradient?.(angle,0,0)||c.createLinearGradient(-r,-r,r,r),stops);
}
function polish(c,y,r){
  return shades(c.createLinearGradient(0,y-r,0,y+r),['#491f0e','#ffda86','#fff1be','#ce8f43','#a56a2a','#6c3514','#e8ad54','#4b2611']);
}
function pathFill(c,d,fill,stroke,w=.22){
  const shape=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(shape)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(shape)}
}
function seedStream(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function starCut(c,x,y,size,fill){
  c.save();c.translate(x,y);c.scale(size,size);
  pathFill(c,'M0 -1 Q.08 -.08 .84 0 Q.08 .08 0 1 Q-.08 .08 -.84 0 Q-.08 -.08 0 -1',fill);
  c.restore();
}
function jewel(c,x,y,r){
  const stone=shades(c.createRadialGradient(x-.34*r,y-.48*r,0,x,y,r),
    ['#dafff4','#44c5aa','#137564','#072c30','#04171b','#38a48c']);
  circle(c,x,y,r,stone,'#190f07',.24);
  circle(c,x-r*.34,y-r*.4,r*.155,'#fffce7');
}
function screw(c,x,y,r,theta){
  c.save();c.translate(x,y);
  circle(c,0,0,r,'#2a160d','#fff1b699',.16);
  circle(c,0,0,r*.82,alloy(c,r,.67),'#51240a',.14);
  c.rotate(theta);
  line(c,-.62*r,.06*r,.62*r,.06*r,.22*r,'#ffde92');
  line(c,-.64*r,-.03*r,.64*r,-.03*r,.18*r,'#341b10');
  c.restore();
}
// Static recess, main race, minute track and an engine-turned bezel.
function burnishPlate(c){
  c.save();
  const rng=seedStream(6174);
  const bright=alloy(c,116,.42), dark=alloy(c,116,2.35);
  circle(c,0,1,116,'#0b0b09','#030706',.65);
  circle(c,0,.65,115.65,'#5b3218','#9a652d',.4);
  circle(c,0,0,115.65,bright,'#fecc7d',.18);
  circle(c,0,0,114.96,'#482710','#381e0e',.2);
  circle(c,0,0,114.53,dark,'#f4d599',.21);
  circle(c,0,0,113.84,'#332113','#351b0b',.22);
  // The outer lip has a continuous fine rope knurl.
  for(let i=0;i<400;i++){
    c.save();c.rotate(TAU*i/400);
    line(c,-.36,-113.7,.36,-112.44,.52,bright);
    line(c,-.22,-113.65,.5,-112.45,.12,'#fff0bc9c');
    c.restore();
  }
  circle(c,0,0,112.35,bright,'#452414',.24);
  circle(c,0,0,111.06,dark,'#ffe5a9',.24);
  circle(c,0,0,110.39,'#201308','#42240c',.32);
  circle(c,0,0,109.69,'#080f10','#cf9650',.25);
  circle(c,0,0,107,null,'#010807',2.9);
  circle(c,0,0,107,null,'#895328',.42);
  circle(c,0,0,106.72,null,'#ffe0a578',.15);
  for(let i=0;i<180;i++){
    c.save();c.rotate(TAU*i/180);
    line(c,0,-109.66,0,-108.52,i%5?.19:.43,i%5?'#ad884d':'#ffc569');
    if(i%15===0)starCut(c,0,-107,1.12,'#ffe29c');
    c.restore();
  }
  circle(c,0,0,104.63,bright,'#683e18',.35);
  circle(c,0,0,103.86,'#482b17','#ffffcf',.17);
  circle(c,0,0,103.45,alloy(c,104,.02),'#dcb568',.3);
  // A few concentric hairlines keep the bright faces from looking flat.
  for(let i=0;i<49;i++){
    circle(c,0,0,98.5+i*.1,null,rng()>.5?'#35140734':'#fff1af35',.08);
  }
  for(let i=0;i<360;i++){
    c.save();c.rotate(i*TAU/360);
    line(c,0,-103.4,0,-(i%10===0?99.07:i%5===0?100.1:101.65),i%5===0?.42:.21,'#361e10');
    if(i%5===0)line(c,.21,-103.32,.21,i%10===0?-99.14:-100.19,.11,'#fff7ca');
    c.restore();
  }
  circle(c,0,0,98.7,'#0e100e','#512608',.35);
  circle(c,0,0,97.9,dark,'#ffeabd',.18);
  circle(c,0,0,97.35,'#090f0e','#603413',.23);
  const face=c.createRadialGradient(-18,-28,0,0,0,97.3);
  [[0,'#123c39'],[.54,'#092c2b'],[.9,'#051e20'],[.98,'#031416'],[1,'#01090a']].forEach(([a,v])=>face.addColorStop(a,v));
  circle(c,0,0,97.19,face);
  for(let i=0;i<4400;i++){
    const a=TAU*rng(), r=96*Math.sqrt(rng());
    c.fillStyle=i%2?'#7fffd70c':'#010d0c29';
    c.fillRect(cos(a)*r,sin(a)*r,.13+rng()*.55,.11+rng()*.31);
  }
  // Dividing lines and the compass are deliberately quieter than the wire.
  for(const r of [18,36,54,72,90,94.6,95.5])circle(c,0,0,r,null,r<94?'#8ed6bf29':'#dfb26375',r<94?.155:.19);
  for(let i=0;i<48;i++){
    c.save();c.rotate(TAU*i/48);
    line(c,0,-90,0,-5,.13,i%4?'#a5dcc612':'#dbcb8f39');
    if(i%4===0){
      c.translate(0,-93.15);
      c.fillStyle='#d6b579';c.font='3px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(String(i*7.5),0,0);
    }else if(i%2===0)starCut(c,0,-92.3,.92,'#c09c5e');
    else circle(c,0,-92.3,.31,'#ebb66094');
    c.restore();
  }
  for(let i=0;i<16;i++){
    c.save();c.rotate(TAU*i/16);
    const r=i%2?3.5:i%4?5.1:7.4;
    pathFill(c,'M0 0 L-.76 -1.3 L0 -'+r+' Z','#ebc47e66');
    pathFill(c,'M0 0 L.76 -1.3 L0 -'+r+' Z','#87734468');
    c.restore();
  }
  circle(c,0,0,4.6,null,'#c3a47155',.21);
  circle(c,0,0,1.04,'#0c2526','#fdda8db3',.23);
  for(let i=0;i<12;i++){
    const a=(i+.5)*TAU/12;
    screw(c,111.74*cos(a),111.74*sin(a),1.15,rng()*Math.PI);
  }
  c.restore();
}

// Pre-render the two rigid links and their bearings at display resolution.
// A single raster layer per part keeps the deep relief off the frame loop.
function tooling(scale){
  function part(x,y,w,h,draw){
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
    const c=canvas.getContext('2d');
    c.setTransform(scale,0,0,scale,-x*scale,-y*scale);
    draw(c);
    return ctx=>ctx.drawImage(canvas,x,y,canvas.width/scale,canvas.height/scale);
  }
  function shaft(c,pen){
    const z=pen?LINK-11:LINK;
    const half=pen?2.48:3.14;
    c.lineJoin='round';
    // Tapered, pierced bridge with raised shoulders and a gold wire channel.
    c.save();c.scale(z/66,half/3);
    const outline='M0 -3.7 Q7 -3.7 10 -2.6 L55 -2.6 Q58 -3.55 66 -3.55 L66 3.55 Q58 3.55 55 2.6 L10 2.6 Q7 3.7 0 3.7Z';
    pathFill(c,outline,polish(c,0,3.45),'#301509',.64);
    pathFill(c,outline,null,'#f7c679',.2);
    line(c,10,-2.4,55,-2.4,.4,'#fff5c2');
    pathFill(c,'M5 0L10 -1.55H55L60 0L55 1.55H10Z','#141413','#ffdc89',.32);
    line(c,8,0,58,0,.6,'#a26017');
    line(c,8,-.18,58,-.18,.35,'#fff2a1');
    for(const k of [6.6,58.5]){
      for(const x of [k-1,k+1])line(c,x,-2.9,x,2.9,.42,'#653114');
      pathFill(c,'M'+k+' -2.8l1.5 2.8 -1.5 2.8 -1.5 -2.8Z','#fbe3a0','#773a10',.3);
      circle(c,k,0,.56,'#4e2c0b');
    }
    c.restore();
    if(pen){
      // Split nib converges exactly on the end of the second link.
      pathFill(c,'M53 -2.35Q58 -1.2 60 -2L66 0 60 2 Q58 1.2 53 2.35Z',polish(c,0,2.3),'#39220e',.29);
      line(c,60,0,66,0,.32,'#39210d');
      circle(c,60,0,.58,'#20120a','#ffe599',.16);
      for(const x of [52,53,55])line(c,x,-2.77,x,2.77,1,polish(c,0,3));
    }
  }
  const carriage=part(-15,-7,30,14,c=>{
    pathFill(c,'M-13 -1Q-12 -4 -8 -4H8Q12 -4 13 -1L12 4Q0 2 -12 4Z',polish(c,0,4.2),'#271708',.56);
    for(const dx of [-9.45,9.45])screw(c,dx,.05,2,dx);
  });
  const reel=part(-9,-9,18,18,c=>{
    circle(c,0,0,7.74,alloy(c,8,1),'#30180b',.45);
    circle(c,0,0,7.07,'#462313','#ffe9b2',.27);
    const thread=shades(c.createLinearGradient(-5,-6,5,6),['#8d4c16','#ecaa3f','#fffaba','#efa53a','#a9590b','#f9c458']);
    for(let i=0;i<9;i++)circle(c,0,0,6.72-i*.38,null,thread,.285);
    for(let i=0;i<3;i++){
      c.rotate(TAU/3);
      pathFill(c,'M-1 -3L-.46 -7.2H.46L1 -3Z','#ffda83','#5b3011',.26);
    }
  });
  const cap=part(-7,-7,14,14,c=>{
    circle(c,0,0,5.47,alloy(c,6,.8),'#301608',.42);
    circle(c,0,0,4.72,'#4a280f','#ffdc8f',.26);
    circle(c,0,0,4.22,alloy(c,4,2),'#130f07',.19);
    for(let i=0;i<16;i++){
      c.rotate(TAU/16);circle(c,0,-3.71,.25,'#522c0d');
    }
    circle(c,0,0,3,'#ad641d','#fff3bf',.3);jewel(c,0,0,2.54);
  });
  return {carriage,reel,cap,upper:part(-1,-5,69,10,c=>shaft(c,false)),lower:part(-1,-5,69,10,c=>shaft(c,true))};
}

// Render a miniature of each cam on the same fixed plate as the real trace.
function labProofs(links){
  links.forEach((a,index)=>{
    const ns='http://www.w3.org/2000/svg';
    const proof=document.createElementNS(ns,'svg');
    proof.setAttribute('aria-hidden','true');proof.setAttribute('class','proof');
    proof.setAttribute('viewBox','-100 -100 200 200');
    proof.setAttribute('fill','none');proof.setAttribute('stroke','currentColor');
    for(const phase of [0,4,8]){
      const path=document.createElementNS(ns,'path');
      const curve=[];
      for(let i=0;i<=360;i++){
        const {px,py}=solve(cam(index,(phase+i/360)/PITCH));
        curve.push([px.toFixed(1),py.toFixed(1)]);
      }
      path.setAttribute('d','M'+curve.join(' ')+'Z');
      path.setAttribute('stroke-width',phase===4?'5':'3.3');
      path.setAttribute('opacity',phase===4?'1':'.72');
      proof.append(path);
    }
    a.prepend(proof);
  });
}

// Build the endpaper once per size. Its fine-line fans share the
// harmonic motion of the instrument, but never move beneath the labels.
function marbling(paper){
  const rng=seedStream(314159);
  const w=paper.clientWidth,h=paper.clientHeight;
  if(!w||!h)return;
  const d=Math.min(2,Math.max(1,devicePixelRatio),2100/Math.max(w,h));
  const W=Math.round(w*d),H=Math.round(h*d);
  if(paper.width===W&&paper.height===H)return;
  paper.width=W;paper.height=H;
  const c=paper.getContext('2d'),portrait=h>w,short=h<500;
  c.setTransform(d,0,0,d,0,0);
  // A single printed grain tile instead of a full-screen turbulence
  // filter, so scaling the globe never requires generating new noise.
  const grain=document.createElement('canvas');
  grain.width=grain.height=160;
  const g=grain.getContext('2d'),tile=g.createImageData(160,160);
  const noise=seedStream(10101);
  for(let k=0;k<tile.data.length;k+=4){
    const v=noise()*255;
    tile.data[k]=tile.data[k+1]=tile.data[k+2]=v;
    tile.data[k+3]=10;
  }
  g.putImageData(tile,0,0);
  c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w,h);
  function wash(x,y,r,rise,tint){
    c.save();c.translate(x,y);c.scale(1,rise);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,tint);g.addColorStop(1,'#09343200');circle(c,0,0,r,g);c.restore();
  }
  wash(w*.46,h*.44,w*.5,h/w,'#1e605657');
  wash(w*.92,h*.11,w*.46,.67,'#15777150');
  wash(w*.09,h*.93,w*.37,.66,'#1c858253');
  // Keep a large area of negative space at the height of the six legends.
  function fan(x,y,mirror){
    c.save();c.translate(x,y);
    c.scale(mirror*breadth/500,-mirror*depth/300);
    for(let i=0;i<51;i++){
      const t=i/50;
      c.beginPath();c.moveTo(-90,80+190*t);
      c.bezierCurveTo(78,224-168*t,150,82+128*t,238,108+16*t);
      c.bezierCurveTo(326+84*t,134-96*t,364+92*t,-48+94*t,526,-68);
      c.strokeStyle=i%10===0?'#f8ca7f86':'#71d8ba55';
      c.lineWidth=(i%10===0?1:.75)*500/breadth;
      c.stroke();
    }
    c.restore();
  }
  const breadth=Math.min(w*.415,h*.72);
  const depth=Math.min(breadth*.64,h*.37);
  const header=short?42:Math.min(76,Math.max(52,h*.065));
  c.globalAlpha=short?.58:portrait?.64:.93;
  fan(-breadth*.115,h,1);
  fan(w,header,-1);
  c.globalAlpha=1;
  // Fine construction circles echo the globe's passing meridians.
  for(const [x,y,r] of [[w*1.03,h*.03,breadth*.62],[-.04*w,h*1.03,breadth*.72]]){
    for(const f of [.71,.95,1,1.013,1.31]){
      c.setLineDash(f===.95?[1,5]:[]);
      circle(c,x,y,r*f,null,f===1?'#dca75b5e':'#95d7b926',.68);
      c.setLineDash([]);
    }
    for(let i=0;i<32;i++){
      const a=TAU*i/32;
      circle(c,x+cos(a)*r,y+sin(a)*r,1.7,'#bb9759');
    }
  }
  for(let i=0;i<w*h/1540;i++){
    const x=rng()*w,y=rng()*h;
    const strength=Math.pow(rng(),3);
    const edge=Math.abs(y/h-.5);
    const r=strength*(edge>.32?1.2:.8);
    circle(c,x,y,r,i%3?'#c0fff08c':'#ffca71bc');
    if(strength>.96&&edge>.32&&i%3===0){
      starCut(c,x,y,2.3+4*rng(),'#ffe3a9b5');wash(x,y,12,1,'#ffb66631');
    }
  }
  // Fade the patterned paper locally behind the lettering.
  c.globalCompositeOperation='destination-out';
  for(const x of [w*.12,w*.88])wash(x,h*.5,w*.27,h/w*1.6,'#000000f0');
  wash(w*.5,h*.917,w*.47,h/w*.52,'#000000fa');
  if(portrait||short)wash(w*.5,h*.94,w*.58,.33,'#000000f5');
  if(portrait)wash(w*.5,h*.772,w*.69,.6,'#000000cc');
  c.globalCompositeOperation='source-over';
  if(portrait||short)return;
  // Small engraved corners, kept within the trim of the page.
  const margin=Math.min(22,w*.014);
  const top=Math.min(76,Math.max(52,h*.065))+margin;
  for(const u of [0,1])for(const v of [0,1]){
    c.save();c.translate(u?w-margin:margin,v?h-margin:top);c.scale(u?-1:1,v?-1:1);
    const gold=shades(c.createLinearGradient(0,0,100,100),['#ffda8bae','#c4924e69','#ce8b3100']);
    pathFill(c,'M0 161V30A30 30 0 0 0 30 0H190M0 52V0H52M0 38Q5 5 38 0',null,gold,.82);
    starCut(c,10,10,6,'#dbb979');
    for(const a of [0,1]){c.save();c.rotate(a*Math.PI*.5);circle(c,52,0,1.55,'#dfb769');c.restore()}
    c.restore();
  }
}

export { seedStream, circle, shades, starCut, labProofs, marbling, burnishPlate, tooling };
