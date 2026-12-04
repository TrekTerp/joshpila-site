import {donors,layouts,slots} from './design.js?v=physical-size-1';
import {metersPerYardUnit,targetDonor,multiplier} from './scales.js?v=physical-size-1';
import * as T from './vendor/three.module.js';
const $=id=>document.getElementById(id);
const percent=n=>Number((n*100).toFixed(1));
const meters=n=>n>=100?Math.round(n):Number(n.toFixed(1));
export function createScaleEditor({design,target,object,apply,finish}){
 const box=$('scale-editor'),slider=$('part-scale-slider'),number=$('part-scale-number'),reset=$('reset-scale');
 function show(){
  const d=design(),t=target(),id=targetDonor(d,t),available=id&&id!=='none';
  box.hidden=!available;
  $('viewport-selection').textContent=available?'':'Assembly view';
  if(!available)return;
  const value=multiplier(d,t),donor=donors[id],basis=donor.sizeReference;
  const name=t.kind?layouts[d.rig.layout].members[t.station]+' '+(t.kind==='engine'?'nacelle':'pylon'):t.slot==='saucer'?'Saucer':slots[t.slot].title;
  $('scale-name').textContent=name+' scale';
  $('viewport-selection').textContent=name+' · '+percent(value)+'%';
  slider.value=Math.log2(value);slider.setAttribute('aria-valuetext',percent(value)+' percent of donor size');
  if(document.activeElement!==number)number.value=percent(value);
  reset.disabled=Math.abs(value-1)<1e-9;
  const o=object(t);
  let dim='';
  if(o){
   const bounds=new T.Box3().setFromObject(o),size=bounds.getSize(new T.Vector3()).multiplyScalar(metersPerYardUnit);
   if(!bounds.isEmpty())dim=' · '+meters(size.x)+' m wide × '+meters(size.z)+' m long';
  }
  $('part-dimensions').textContent=donor.name+dim;
  const reference=$('scale-reference');
  reference.textContent=(basis.parent?donors[basis.parent].name:donor.name)+' donor length '+basis.meters+' m'+({estimated:' (estimate)',workshop:' (workshop estimate)'}[basis.basis]||'');
  reference.title=basis.note||'Reference length for the complete ship';
  if(basis.source){reference.href=basis.source;reference.target='_blank';reference.rel='noopener'}else reference.removeAttribute('href');
 }
 slider.oninput=()=>apply(target(),2**Number(slider.value));slider.onchange=finish;
 number.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();number.blur()}};
 number.oninput=()=>{const n=number.valueAsNumber;if(Number.isFinite(n)&&n>=1&&n<=10000)apply(target(),n/100)};
 number.onblur=()=>{const n=number.valueAsNumber;if(number.value&&Number.isFinite(n))apply(target(),n/100);finish();const t=target();if(t&&targetDonor(design(),t)!=='none')number.value=percent(multiplier(design(),t))};
 reset.onclick=()=>{apply(target(),1);finish()};
 return {show};
}
