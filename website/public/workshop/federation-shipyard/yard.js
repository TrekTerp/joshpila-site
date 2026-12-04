import * as T from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {SoftwareView} from './software.js';
import {fitRegistry} from './registry.js';
import {donors} from './design.js?v=physical-size-1';
import {bodyOf,frameOf,natural,slotFactor,metersPerYardUnit} from './scales.js?v=physical-size-1';
import {buildPropulsion,positionStations} from './propulsion.js?v=physical-size-1';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const orbit=V(-8.7,5.35,-5.8).normalize();
const explodedOffsets={saucer:V(0,.55,-1.05),hull:V(0,-.26,0),drive:V(0,.37,1.18),pod:V(0,1.35,-1.05)};
const unpack=p=>new T.Vector3().fromArray(p);
const loader=new GLTFLoader(), cache=new Map();
function loadModel(file){
 if(!cache.has(file))cache.set(file,loader.loadAsync('./donors/'+file).then(g=>g.scene).catch(e=>{cache.delete(file);throw e}));
 return cache.get(file);
}
function anchor(id,slot){return unpack(donors[id].anchors[slot]||[0,0,0])}
function sourceCredits(ship,parts,rig){
 const ids=new Set(Object.entries(parts).filter(([slot,id])=>id!=='none'&&!(rig&&slot==='drive')).map(([,id])=>id));
 for(const node of rig?.nodes||[]){ids.add(node.engine);if(node.pylon!=='none')ids.add(node.pylon)}
 const credits=[...ids].map(id=>{const d=donors[id];return {donor:d.name,author:d.author,url:d.source,license:d.license,licenseUrl:d.licenseUrl}});
 ship.userData={donors:credits,assembly:{...parts},modifications:'Adapted from the credited models. Components have been simplified, fitted with mounting points, and given surface finishes.',licenses:[...new Set(credits.map(c=>c.license+' '+c.licenseUrl))]};
 if(rig)ship.userData.propulsion=structuredClone(rig);
}
export function positionParts(ship,d){
 const {parts,rig}=d,body=bodyOf(parts),bodySlot=parts.hull==='none'?'saucer':'hull';
 const size=slotFactor(d,bodySlot),join=anchor(body,'saucer');
 const joint=join.clone().multiplyScalar(natural(body));
 const origin=joint.clone().addScaledVector(join,-size);
 const driveJoint=anchor(body,'drive').multiplyScalar(size).add(origin);
 let podJoint=anchor(body,'pod').multiplyScalar(size).add(origin);
 if(parts.saucer!=='none'){
  const saucerSize=slotFactor(d,'saucer');
  podJoint=anchor(parts.saucer,'pod').sub(anchor(parts.saucer,'saucer')).multiplyScalar(saucerSize).add(joint);
 }
 for(const g of ship.children){
  const slot=g.userData.slot,f=slotFactor(d,slot);
  g.scale.setScalar(f);
  if(slot==='hull')g.position.copy(origin);
  if(slot==='saucer')g.position.copy(joint).addScaledVector(anchor(parts.saucer,'saucer'),-f);
  if(slot==='drive'){
   g.position.copy(driveJoint);
   if(rig)positionStations(g,rig,frameOf(d));
   else g.position.addScaledVector(anchor(parts.drive,'drive'),-f);
  }
  if(slot==='pod')g.position.copy(podJoint).addScaledVector(anchor(parts.pod,'pod'),-f);
  g.userData.mount=g.position.toArray();
 }
 ship.userData.scales={...d.scales};ship.userData.metersPerYardUnit=metersPerYardUnit;
 if(rig)ship.userData.propulsion=structuredClone(rig);
 ship.updateMatrixWorld(true);
}
export async function assemble(parts,identity){
 const design=identity||{parts},rig=design.rig,ship=new T.Group();
 const active=Object.entries(parts).filter(([slot,id])=>id!=='none'&&!(rig&&slot==='drive'));
 const wrappers=await Promise.all(active.map(async([slot,id])=>{
  const model=await loadModel(donors[id].file);
  const node=model.getObjectByName(slot);
  if(!node)throw Error('Missing '+slot+' in '+id);
  const wrapper=new T.Group(),piece=node.clone(true);
  model.updateMatrixWorld(true);piece.matrix.copy(node.matrixWorld);piece.matrix.decompose(piece.position,piece.quaternion,piece.scale);
  wrapper.add(piece);wrapper.name=slot+'__'+id;wrapper.userData.slot=slot;
  if(identity&&(slot==='saucer'||(slot==='hull'&&parts.saucer==='none')))fitRegistry(wrapper,identity.name,identity.registry);
  return wrapper;
 }));
 ship.add(...wrappers);
 if(rig)ship.add(await buildPropulsion(rig,frameOf(design),loadModel));
 sourceCredits(ship,parts,rig);positionParts(ship,design);return ship;
}
export async function exportGLB(design){
 const [{GLTFExporter},ship]=await Promise.all([import('./vendor/GLTFExporter.js'),assemble(design.parts,design)]);
 ship.name=design.name;ship.userData.registry=design.registry;ship.scale.setScalar(metersPerYardUnit);ship.userData.lengthUnit='meter';
 const file=await new GLTFExporter().parseAsync(ship,{binary:true,onlyVisible:true});
 const url=URL.createObjectURL(new Blob([file],{type:'model/gltf-binary'}));
 const a=document.createElement('a');a.href=url;a.download=(design.registry+'-'+design.name).replace(/[^a-z0-9_-]+/gi,'-').replace(/-+$/,'')+'.glb';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function guides(scene) {
 const group=new T.Group(); group.position.y=-1.41;
 function line(pts,color,opacity){const geo=new T.BufferGeometry().setFromPoints(pts);const mat=new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false});group.add(new T.Line(geo,mat))}
 for(let i=-16;i<=16;i++){
  const pos=i*.65, opacity=i===0?.37:i%4===0?.18:.075;
  line([V(pos,0,-10.4),V(pos,0,10.4)],0x81b5c3,opacity);line([V(-10.4,0,pos),V(10.4,0,pos)],0x81b5c3,opacity);
 }
 for(const r of [2.17,3.16])line(Array.from({length:145},(_,i)=>V(Math.sin(i*Math.PI/72)*r,.004,Math.cos(i*Math.PI/72)*r)),0x84aebb,.23);
 for(let i=0;i<72;i++){const a=i*Math.PI/36,r=3.16,len=i%6===0?.11:.045;line([V(r*Math.cos(a),.008,r*Math.sin(a)),V((r+len)*Math.cos(a),.008,(r+len)*Math.sin(a))],0x9bc0ca,.36)}
 scene.add(group);
}
function starField(canvas,w,h){
 const d=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);let s=5523;
 function rnd(){s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
 const count=Math.floor(w*h/1450);
 for(let i=0;i<count;i++){const x=rnd()*w,y=rnd()*h,r=.3+rnd()*.65;ctx.fillStyle='rgba(190,218,230,'+(.13+rnd()*.48)+')';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
}
export class Yard{
 constructor(selectPart,scaleActions){
  this.selectPart=selectPart;this.scaleActions=scaleActions;this.host=document.querySelector('#space');this.status=document.querySelector('#load-status');
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-4,4,3,-3,.01,150);this.camera.position.copy(orbit).multiplyScalar(13);
  try{this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));this.renderer.setClearColor(0,0);this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.14;this.canvas=this.renderer.domElement;document.querySelector('#webgl').append(this.canvas)}
  catch{this.canvas=document.querySelector('#software');this.canvas.hidden=false;this.cpu=new SoftwareView(this.canvas)}
  this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','Starship model. Drag or use arrow keys to orbit. Right-drag horizontally to resize a part. Use plus and minus to zoom.');this.canvas.setAttribute('role','img');
  this.controls=new OrbitControls(this.camera,this.canvas);this.controls.enableDamping=false;this.controls.enablePan=false;this.controls.rotateSpeed=.72;this.controls.zoomSpeed=.82;this.controls.minZoom=.38;this.controls.maxZoom=4;
  this.controls.addEventListener('change',()=>this.requestRender());
  this.controls.addEventListener('start',()=>{this.startQuaternion=this.camera.quaternion.clone()});
  this.controls.addEventListener('end',()=>{if(this.startQuaternion&&this.startQuaternion.angleTo(this.camera.quaternion)>.001)document.querySelector('#camera-view').value='orbit'});
  this.scene.add(new T.HemisphereLight(0xe5f3ff,0x7394ad,1.72));
  [[[-5,8,-4],0xfff1d7,2.9],[[4,3,6],0xb1dcff,2.1],[[4,1,-6],0xc6dcef,.74]].forEach(([p,c,i])=>{const light=new T.DirectionalLight(c,i);light.position.fromArray(p);this.scene.add(light)});
  guides(this.scene);this.ray=new T.Raycaster();this.token=0;this.exploded=false;
  this.attachPicking();
  this.canvas.addEventListener('keydown',e=>{
   if(['+','=','-'].includes(e.key)){e.preventDefault();this.zoom(e.key==='-'?1/1.18:1.18);return}
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();
   const sp=new T.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
   sp.theta+=e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0;sp.phi+=e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0;sp.makeSafe();
   this.camera.position.copy(this.controls.target).add(V().setFromSpherical(sp));this.controls.update();document.querySelector('#camera-view').value='orbit';
  });
  new ResizeObserver(()=>this.resize()).observe(this.host);this.resize();
 }
 pick(e){
  if(!this.ship)return null;
  const r=this.canvas.getBoundingClientRect();
  this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera);
  let node=this.ray.intersectObject(this.ship,true)[0]?.object,station,kind;
  while(node&&!node.userData.slot){
   if(node.userData.stationIndex!==undefined)station=node.userData.stationIndex;
   if(node.userData.scaleKind)kind=node.userData.scaleKind;
   node=node.parent;
  }
  return node?{slot:node.userData.slot,station,kind}:null;
 }
 attachPicking(){
  const canvas=this.canvas;
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
   if(this.scaleDrag&&e.pointerId!==this.scaleDrag.id){e.stopImmediatePropagation();return}
   if(e.button===0){this.down=[e.clientX,e.clientY];return}
   if(e.button!==2||this.scaleDrag)return;
   e.preventDefault();e.stopImmediatePropagation();
   const hit=this.pick(e);
   if(hit)this.selectPart(hit);
   const start=this.scaleActions.begin();
   if(!start)return;
   this.scaleDrag={...start,id:e.pointerId,x:e.clientX};
   canvas.setPointerCapture(e.pointerId);canvas.classList.add('resizing-part');
  },true);
  canvas.addEventListener('pointermove',e=>{
   const drag=this.scaleDrag;
   if(!drag||drag.id!==e.pointerId)return;
   e.stopImmediatePropagation();e.preventDefault();
   this.scaleActions.move(drag.target,drag.value*2**((e.clientX-drag.x)/150));
  },true);
  const finish=e=>{
   if(this.scaleDrag?.id!==e.pointerId)return;
   e.stopImmediatePropagation();this.scaleDrag=null;this.down=null;canvas.classList.remove('resizing-part');
   if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
   this.scaleActions.end();
  };
  canvas.addEventListener('pointercancel',finish,true);canvas.addEventListener('lostpointercapture',finish,true);
  canvas.addEventListener('pointerup',e=>{
   if(this.scaleDrag){finish(e);return}
   if(e.button!==0||!this.down)return;
   const [x,y]=this.down;this.down=null;
   if(Math.hypot(e.clientX-x,e.clientY-y)>4)return;
   const hit=this.pick(e);if(hit)this.selectPart(hit);
  },true);
 }
 targetObject(t){
  if(!t||!this.ship)return null;
  const g=this.ship.children.find(n=>n.userData.slot===t.slot);
  if(!g||!t.kind)return g;
  return g.children[t.station]?.children.find(n=>n.userData.scaleKind===t.kind);
 }
 updateScale(design){
  if(!this.ship)return;
  positionParts(this.ship,design);
  // Preserve the apparent zoom during a drag while keeping a large hull in front
  // of the orthographic camera's near plane.
  const bounds=new T.Box3().setFromObject(this.ship),extent=bounds.getSize(V()).length();
  const safeDistance=extent+this.controls.target.distanceTo(bounds.getCenter(V()))+2;
  const offset=this.camera.position.clone().sub(this.controls.target);
  if(offset.length()<safeDistance){
   this.camera.position.copy(this.controls.target).addScaledVector(offset.normalize(),safeDistance);
   this.camera.far=Math.max(this.camera.far,safeDistance*4);this.camera.updateProjectionMatrix();this.controls.update();
  }
  this.setExplode(this.exploded,false,false);
 }
 resize(){
  const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
  this.w=w;this.h=h;this.aspect=w/h;this.renderer?.setSize(w,h,false);if(this.cpu){this.canvas.width=Math.round(Math.min(1250,w*1.25));this.canvas.height=Math.round(this.canvas.width/this.aspect)}
  starField(document.querySelector('#stars'),w,h);this.frame(false);this.requestRender();
 }
 async updateRig(design){
  if(!this.ship||!design.rig||this.loadedBody!==JSON.stringify([design.parts,design.name,design.registry]))return this.load(design);
  const token=++this.token;
  const next=await buildPropulsion(design.rig,frameOf(design),loadModel);
  if(token!==this.token)return false;
  const old=this.ship.children.find(n=>n.userData.slot==='drive');if(old)this.ship.remove(old);
  this.ship.add(next);sourceCredits(this.ship,design.parts,design.rig);positionParts(this.ship,design);this.status.hidden=true;
  this.setExplode(this.exploded,false);return true;
 }
 async load(design){
  const id=++this.token;this.status.hidden=false;this.status.textContent='Loading ship geometry…';
  try{const ship=await assemble(design.parts,design);if(id!==this.token){this.releaseLabel(ship);return false}
   if(this.ship){this.releaseLabel(this.ship);this.scene.remove(this.ship)}this.ship=ship;this.loadedBody=JSON.stringify([design.parts,design.name,design.registry]);this.scene.add(ship);this.setExplode(this.exploded,false);this.status.hidden=true;this.frame(true);return true;
  }catch(e){if(id===this.token){this.status.hidden=false;this.status.textContent='Ship geometry could not load. Select a donor to retry.'}throw e}
 }
 releaseLabel(ship){ship.traverse(m=>{if(m.userData.marking){m.geometry.dispose();m.material.map.dispose();m.material.dispose()}})}
 setExplode(on,fit=true,sample=true){
  this.exploded=on;if(!this.ship)return;this.ship.children.forEach(g=>{g.position.fromArray(g.userData.mount);if(on)g.position.add(explodedOffsets[g.userData.slot])});this.ship.updateMatrixWorld(true);
  if(!sample){this.requestRender();return}
  this.samples=[];
  this.ship.traverse(m=>{if(!m.isMesh)return;const attr=m.geometry.attributes.position;for(let i=0;i<attr.count;i+=Math.max(1,Math.floor(attr.count/240)))this.samples.push(V().fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld))});
  if(fit)this.frame(true);this.requestRender();
 }
 frame(recenter){
  if(!this.w)return;
  if(this.samples?.length){
   const box=new T.Box3().setFromPoints(this.samples);const center=box.getCenter(V());const dir=this.camera.position.clone().sub(this.controls.target).normalize();
   if(recenter){const distance=Math.max(13,box.getSize(V()).length()*1.5);this.camera.far=Math.max(150,distance*4);this.controls.target.copy(center);this.camera.position.copy(center).addScaledVector(dir,distance);this.camera.zoom=1;this.controls.update()}
   this.camera.updateMatrixWorld();const ix=V(1,0,0).applyQuaternion(this.camera.quaternion),iy=V(0,1,0).applyQuaternion(this.camera.quaternion);let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
   for(const p of this.samples){const q=p.clone().sub(this.controls.target),x=q.dot(ix),y=q.dot(iy);xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)}
   if(recenter){const shift=ix.clone().multiplyScalar((xmin+xmax)/2).addScaledVector(iy,(ymin+ymax)/2);this.controls.target.add(shift);this.camera.position.add(shift);this.controls.update()}
   this.extent=Math.max(.015,(xmax-xmin)/2/(this.aspect*.84),(ymax-ymin)/2/.70);
  }
  const r=this.extent||3;this.camera.left=-r*this.aspect;this.camera.right=r*this.aspect;this.camera.top=r;this.camera.bottom=-r;this.camera.updateProjectionMatrix();this.requestRender();
 }
 view(mode){
  const dirs={orbit,top:V(0,1,.00001),bottom:V(0,-1,-.00001),side:V(-1,.00001,0),front:V(0,.00001,-1)};
  this.camera.position.copy(this.controls.target).addScaledVector(dirs[mode]||orbit,13);this.controls.update();this.frame(true);
 }
 zoom(k){this.camera.zoom=T.MathUtils.clamp(this.camera.zoom*k,.38,4);this.camera.updateProjectionMatrix();this.requestRender()}
 requestRender(){if(this.pending)return;this.pending=requestAnimationFrame(()=>{this.pending=0;this.render()})}
 render(){if(!this.w)return;if(this.renderer){this.renderer.render(this.scene,this.camera);return}if(this.ship)this.renderCPU()}
 renderCPU(){this.cpu.render(this.ship,this.scene,this.camera)}
 thumbnail(){
  if(!this.ship)return '';this.render();
  const c=document.createElement('canvas');c.width=320;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#203743';ctx.fillRect(0,0,320,160);
  const scale=Math.min(320/this.canvas.width,160/this.canvas.height);const w=this.canvas.width*scale,h=this.canvas.height*scale;
  ctx.drawImage(this.canvas,(320-w)/2,(160-h)/2,w,h);return c.toDataURL('image/webp',.67);
 }
}
