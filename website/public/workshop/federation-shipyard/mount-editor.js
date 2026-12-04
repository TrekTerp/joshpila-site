import {donors,layouts,mountStyles,pylonStyles,makeRig,mirrorStation,syncPairs} from './design.js?v=physical-size-1';
const $=id=>document.getElementById(id);
const dimension=[['Across','Port (−) / starboard (+)'],['Height','Ventral (−) / dorsal (+)'],['Fore / aft','Forward (−) / aft (+)']];
function control(field,axis,name,title,min,max,step){
 const key=field+axis,label=field==='tip'?'Nacelle':field==='root'?'Pylon foot':field==='twist'?'Pylon':'Nacelle';
 const aria=label+' '+name.toLowerCase();
 return '<div class="axis"><label for="slider-'+key+'" title="'+title+'">'+name+'</label><input aria-label="'+aria+' slider" type="range" id="slider-'+key+'" data-field="'+field+'" data-axis="'+axis+'" min="'+min+'" max="'+max+'" step="'+step+'"><input aria-label="'+aria+' value" type="number" id="number-'+key+'" data-field="'+field+'" data-axis="'+axis+'" min="'+min+'" max="'+max+'" step="'+step+'"></div>';
}
function coordinateSet(field){
 return dimension.map(([name,title],i)=>control(field,i,name,title,-4,4,.01)).join('');
}
export function createMountEditor(getDesign,update,selectScale){
 let station=0,editing=null;
 const opts=Object.entries(layouts).map(([id,v])=>'<option value="'+id+'">'+v.label+'</option>').join('');
 $('rig-layout').innerHTML='<option value="native">As fitted on donor</option>'+opts;
 const styles=mountStyles.map(id=>'<option value="'+id+'">'+donors[id].name+'</option>').join('');
 $('engine-style').innerHTML=styles;$('pylon-style').innerHTML='<option value="none">No pylon · flush mount</option>'+pylonStyles.map(id=>'<option value="'+id+'">'+donors[id].name+'</option>').join('');
 $('tip-controls').innerHTML=coordinateSet('tip');$('root-controls').innerHTML=coordinateSet('root');
 $('angle-controls').innerHTML=control('pitch','','Pitch','Tilt the nose up or down',-90,90,1)+control('yaw','','Yaw','Swing the nose inboard or outboard',-90,90,1)+control('roll','','Roll','Rotate around the nacelle’s long axis',-180,180,1)+control('twist','','Twist','Rotate the pylon around the line between its mounts',-180,180,1);
 function chooseLayout(){
  const d=getDesign(),topology=$('rig-layout').value;
  station=0;
  if(topology==='native'){update(null);return}
  update(makeRig(topology,d.parts.drive,d.rig?.nodes[0])); 
 }
 $('rig-layout').onchange=chooseLayout;
 $('edit-fitted').onclick=()=>{const d=getDesign();$('rig-layout').value=donors[d.parts.drive]?.nativeLayout||'twin';chooseLayout()};
 
 $('rig-reset').onclick=()=>{station=0;update(null)};
 $('rig-station').onchange=e=>{station=+e.target.value;show();selectScale()};
 $('rig-mirror').onchange=e=>{const r=structuredClone(getDesign().rig);r.mirror=e.target.checked;syncPairs(r,station);update(r)};
 for(const [id,field] of [['engine-style','engine'],['pylon-style','pylon']])$(id).onchange=e=>{
  const r=structuredClone(getDesign().rig);r.nodes[station][field]=e.target.value;delete r.nodes[station][field+'Scale'];mirrorStation(r,station);update(r);
 };
 const area=$('mount-editor');
 const handle=e=>{
  const el=e.target;if(!el.dataset.field)return;
  if(el.type==='number'&&e.type==='input'&&(!el.value||!Number.isFinite(el.valueAsNumber)||el.valueAsNumber<+el.min||el.valueAsNumber>+el.max))return;
  if(el.type==='range'&&e.type==='change')return;
  if(!el.value||!Number.isFinite(el.valueAsNumber)){show();return}
  const value=Math.min(+el.max,Math.max(+el.min,el.valueAsNumber));
  const r=structuredClone(getDesign().rig);if(!r)return;
  const n=r.nodes[station],field=el.dataset.field,i=el.dataset.axis;
  if(i==='')n[field]=value;else n[field][i]=value;
  mirrorStation(r,station);editing=e.type==='input'&&el.type==='number'?el:null;update(r,true);editing=null;
 };
 area.addEventListener('input',handle);area.addEventListener('change',handle);
 function show(){
  const d=getDesign(),r=d.rig;
  $('rig-layout').value=r?.layout||'native';$('adjust-mounts').hidden=!r;$('native-message').hidden=!!r;
  $('edit-fitted').hidden=!!r;$('edit-fitted').textContent=donors[d.parts.drive]?.mountSpec?'Edit fitted layout':'Fit adjustable nacelles';
  $('native-message').textContent=d.parts.drive==='none'?'Choose a layout to fit independent nacelles to this hull.':'The donor’s original nacelles and pylons are fitted. Choose a layout to position them individually.';
  $('mount-summary').textContent=r?layouts[r.layout].label+' · '+r.nodes.length+' '+(r.nodes.length===1?'station':'stations'):'Donor fit';
  if(!r)return;
  station=Math.min(station,r.nodes.length-1);const config=layouts[r.layout],n=r.nodes[station];
  const stationSelect=$('rig-station');
  if(stationSelect.dataset.layout!==r.layout){stationSelect.innerHTML=config.members.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('');stationSelect.dataset.layout=r.layout}
  stationSelect.value=station;
  $('mirror-control').hidden=!config.pairs.length;$('rig-mirror').checked=r.mirror;
  $('engine-style').value=n.engine;$('pylon-style').value=n.pylon;$('root-controls').closest('fieldset').disabled=n.pylon==='none';
  for(const el of area.querySelectorAll('[data-field]')){
   if(el.dataset.field==='twist')el.disabled=n.pylon==='none';
   if(el===editing)continue;
   const v=el.dataset.axis===''?(n[el.dataset.field]??0):n[el.dataset.field][el.dataset.axis];
   if(el.dataset.axis!==''){const span=Math.max(4,Math.ceil(Math.abs(v)));el.min=-span;el.max=span}
   el.value=el.type==='number'&&el.dataset.axis!==''?v.toFixed(2):v;
  }
 }
 return {show,get station(){return station},selectStation(i){if(Number.isInteger(i)){station=i;show()}},resetSelection(){station=0}};
}
