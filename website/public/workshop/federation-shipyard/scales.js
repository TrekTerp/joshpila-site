import {donors,mirrorStation} from './design.js?v=physical-size-1';

// A compact working coordinate system keeps the viewport and its guides usable.
// GLB export converts the whole scene to meters.
export const metersPerYardUnit=50;
export const natural=id=>donors[id].sizeReference.metersPerUnit/metersPerYardUnit;
export const bodyOf=parts=>parts.hull==='none'?parts.saucer:parts.hull;
export const frameOf=design=>design.parts.drive==='none'?(design.rig?.frameDonor||'galaxy'):design.parts.drive;
export const clampScale=value=>Math.max(.01,Math.min(100,value));
export const slotFactor=(d,slot)=>(d.scales?.[slot]??1)*natural(slot==='drive'?frameOf(d):d.parts[slot]);
export const hasCustomScale=d=>Object.values(d.scales||{}).some(n=>Math.abs(n-1)>1e-6);

export function physicalDesign(d){
 if(d.sizeVersion===1)return d;
 // Keep the silhouette of a saved mixed build. A newly installed part always
 // starts at its own physical size. Complete presets open at their reference size.
 const next={...d,sizeVersion:1,scales:{}},base=natural(bodyOf(d.parts));
 for(const [slot,id] of Object.entries(d.parts)){
  if(id==='none'&&!(slot==='drive'&&d.rig))continue;
  const factor=base/natural(slot==='drive'?frameOf(d):id);
  if(Math.abs(factor-1)>1e-6)next.scales[slot]=factor;
 }
 if(d.rig){
  next.rig=structuredClone(d.rig);
  const frame=natural(frameOf(d));
  for(const n of next.rig.nodes){
   n.engineScale=frame/natural(n.engine);
   if(n.pylon!=='none')n.pylonScale=frame/natural(n.pylon);
  }
 }
 return next;
}
export function targetDonor(d,t){
 if(!t)return null;
 if(t.kind)return d.rig?.nodes[t.station]?.[t.kind];
 if(t.slot==='drive'&&d.rig)return frameOf(d);
 return d.parts[t.slot];
}
export function multiplier(d,t){
 if(t.kind)return d.rig.nodes[t.station][t.kind+'Scale']??1;
 return d.scales?.[t.slot]??1;
}
export function withMultiplier(d,t,wanted){
 const value=clampScale(wanted);
 if(!t.kind)return {...d,scales:{...d.scales,[t.slot]:value}};
 const rig=structuredClone(d.rig),n=rig.nodes[t.station];
 if(t.kind==='pylon'){
  const ratio=value/(n.pylonScale??1);
  n.tip=n.tip.map((x,i)=>n.root[i]+ratio*(x-n.root[i]));
 }
 n[t.kind+'Scale']=value;mirrorStation(rig,t.station);
 return {...d,rig};
}
