import {Yard,exportGLB} from './yard.js?v=physical-size-1';
import {slots,classes,donors,optionsFor,standard,initial,validDesign,baseClass} from './design.js?v=physical-size-1';
import {createMountEditor} from './mount-editor.js?v=physical-size-1';
import {physicalDesign,clampScale,targetDonor,multiplier,withMultiplier,hasCustomScale} from './scales.js?v=physical-size-1';
import {createScaleEditor} from './scale-editor.js?v=physical-size-1';
import {icon,paintIcons} from './icons.js';
const $=id=>document.getElementById(id);
const escape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const DRAFT='federation-shipyard.draft.v1',FLEET='federation-shipyard.archive.v1';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const archive=()=>{const value=read(FLEET,[]);return Array.isArray(value)?value.filter(x=>validDesign(x)&&typeof x.id==='string'):[]};
const cached=read(DRAFT,null);let design=validDesign(cached)?physicalDesign(cached):structuredClone(initial),activeSlot='saucer',loaded=false,loadingSequence=0,toastTimer;
paintIcons();
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
let mountPanel=false,selectedPreset=null,rigComponent='engine',scaleUI;
function scaleTarget(){
 if(mountPanel&&design.rig&&rigComponent!=='drive'){
  const station=editor.station,n=design.rig.nodes[station];
  if(n)return {slot:'drive',station,kind:rigComponent==='pylon'&&n.pylon==='none'?'engine':rigComponent};
 }
 return {slot:mountPanel?'drive':activeSlot};
}
function selectPart(t){
 if(t.slot==='drive'&&design.rig){showMountPanel(true);editor.selectStation(t.station);rigComponent=t.kind||'drive'}
 else {showMountPanel(false);chooseSlot(t.slot)}
 syncScale();
}
const yard=new Yard(selectPart,{
 begin(){const target=scaleTarget(),id=targetDonor(design,target);return loaded&&id&&id!=='none'?{target,value:multiplier(design,target)}:null},
 move:applyScale,end:finishScale
});
const editor=createMountEditor(()=>design,(rig,dragging)=>{
 if(rig)design={...design,rig};else {design={...design};delete design.rig}
 refresh(true,dragging);
},syncScale);
function syncScale(){
 const t=scaleTarget(),place=mountPanel?(design.rig?'station-scale-place':'native-scale-place'):'catalog-scale-place';
 if($('scale-editor').parentNode!==$(place))$(place).append($('scale-editor'));
 $('native-drive-scale-hint').hidden=mountPanel||t.slot!=='drive'||!!design.rig;
 if(mountPanel&&design.rig){$('scale-component').value=t.kind||'drive';$('scale-component').options[1].disabled=design.rig.nodes[editor.station].pylon==='none'}
 scaleUI?.show();
}
function applyScale(target,wanted){
 const id=targetDonor(design,target);if(!loaded||!id||id==='none'||!Number.isFinite(wanted))return;
 const value=clampScale(wanted);if(Math.abs(multiplier(design,target)-value)<1e-8)return;
 design=withMultiplier(design,target,value);
 yard.updateScale(design);editor.show();syncScale();title();write(DRAFT,design);
}
function finishScale(){if(!loaded)return;yard.setExplode(yard.exploded,false);syncScale();markPreset()}
scaleUI=createScaleEditor({design:()=>design,target:scaleTarget,object:t=>loaded?yard.targetObject(t):null,apply:applyScale,finish:finishScale});
$('scale-component').onchange=e=>{rigComponent=e.target.value;syncScale()};
const emptyLabel=slot=>({saucer:'No primary hull',hull:'No engineering hull',drive:'No drive assembly',pod:'No equipment'}[slot]);
const partLabel=(id,slot)=>id==='none'?emptyLabel(slot):donors[id].name;
const plate=(id,slot)=>'plates/'+id+(slot?'-'+slot:'')+'.webp';
function title(){selectedPreset=hasCustomScale(design)?null:baseClass(design.parts,design.rig);$('ship-name').textContent=design.name;$('registry').textContent=design.registry;$('designation').textContent=selectedPreset?donors[selectedPreset].type:'Custom kitbash';const note=selectedPreset&&donors[selectedPreset].notes;$('fit-note').textContent=note||'';$('fit-note').hidden=!note;document.title=design.name+' · Federation Shipyard'}
function showMountPanel(open){
 mountPanel=open;
 $('mount-editor').hidden=!open;$('catalog-pane').hidden=open;$('open-mounts').hidden=open;
 $('slots').hidden=open;$('parts-title').textContent=open?'Propulsion':'Parts catalog';
 $('parts-title').closest('.panel').classList.toggle('editing-mounts',open);editor.show();syncScale();
}
$('open-mounts').onclick=()=>{showMountPanel(true);$('rig-layout').focus({preventScroll:true})};
$('close-mounts').onclick=()=>{showMountPanel(false);$('open-mounts').focus({preventScroll:true})};
function chooseSlot(slot,focus=false){
 if(activeSlot!==slot)$('part-filter').value='';activeSlot=slot;
 document.querySelectorAll('.slot').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slot===slot)));
 $('slot-title').textContent=slots[slot].title;
 const ids=optionsFor(slot).filter(id=>id!=='none'|| (slot!=='saucer'&&slot!=='hull')||design.parts[slot==='saucer'?'hull':'saucer']!=='none');
 const q=$('part-filter').value.trim().toLowerCase();const matches=q?ids.filter(id=>partLabel(id,slot).toLowerCase().includes(q)):ids;
 $('choices-count').textContent=matches.length+' options';
 $('choices').innerHTML=matches.map(id=>'<button type="button" class="choice" data-donor="'+id+'" aria-pressed="'+(design.parts[slot]===id)+'">'+(id==='none'?'<span class="empty-part">'+icon('none')+'</span>':'<img loading="lazy" src="'+plate(id,slot)+'" alt="">')+'<span class="choice-name">'+escape(partLabel(id,slot))+'</span><span class="tick">'+icon('check')+'</span></button>').join('')||'<p class="subcopy">No matching parts.</p>';
 $('installed').textContent=slot==='drive'&&design.rig?'Custom propulsion fitted':design.parts[slot]==='none'?emptyLabel(slot):'Installed · '+partLabel(design.parts[slot],slot);
 syncScale();if(focus)document.querySelector('.choice[aria-pressed="true"]')?.focus({preventScroll:true});
}
$('part-filter').oninput=()=>chooseSlot(activeSlot);
$('slots').innerHTML=Object.entries(slots).map(([key,s])=>'<button class="slot" data-slot="'+key+'" aria-pressed="false">'+icon(s.icon)+'<span>'+s.label+'</span></button>').join('');
$('slots').addEventListener('click',e=>{const b=e.target.closest('[data-slot]');if(b)chooseSlot(b.dataset.slot)});
$('choices').addEventListener('click',e=>{const b=e.target.closest('[data-donor]');if(!b)return;design={...design,parts:{...design.parts,[activeSlot]:b.dataset.donor}};if(activeSlot==='drive')delete design.rig;design.scales={...design.scales};delete design.scales[activeSlot];refresh();document.querySelector('.choice[aria-pressed="true"]')?.focus({preventScroll:true})});
function showPresets(){
 const text=$('find-donor').value.trim().toLowerCase();
 const ids=classes.filter(id=>[id,donors[id].name,donors[id].era,donors[id].type,...(donors[id].inventoryIds||[])].join(' ').toLowerCase().includes(text));
 $('donor-count').textContent=ids.length+' of '+classes.length;
 $('presets').innerHTML=ids.map(id=>'<button class="preset" data-class="'+id+'" aria-pressed="'+(selectedPreset===id)+'" aria-label="Use '+escape(donors[id].name)+' donor ship"><span class="preset-photo"><img loading="lazy" src="'+plate(id)+'" alt=""></span><span class="preset-copy"><span class="preset-text"><strong>'+escape(donors[id].name)+'</strong><small>'+escape(donors[id].era)+'</small></span><span class="preset-check" '+(selectedPreset===id?'':'hidden')+'>'+icon('check')+'</span></span></button>').join('')||'<p class="subcopy">No matching donor ships.</p>';
}
function loadPreset(id){
 design={...design,parts:standard(id),scales:{},sizeVersion:1};delete design.rig;editor.resetSelection();refresh();notify(donors[id].name+' assemblies fitted');
}
$('find-donor').oninput=showPresets;
$('presets').addEventListener('click',e=>{const b=e.target.closest('[data-class]');if(b)loadPreset(b.dataset.class)});
$('shuffle').onclick=()=>{const p={...design.parts};for(const slot of Object.keys(slots)){const ids=optionsFor(slot).filter(id=>id!=='none'||slot==='pod');p[slot]=ids[Math.floor(Math.random()*ids.length)]}
 design={...design,parts:p,scales:{},sizeVersion:1};delete design.rig;refresh();notify('Mixed donor assemblies fitted')};
function markPreset(){document.querySelectorAll('.preset').forEach(b=>{const current=selectedPreset===b.dataset.class;b.setAttribute('aria-pressed',current);b.querySelector('.preset-check').hidden=!current})}
let renderFrame;
function refresh(rigOnly=false,dragging=false){
 title();if(!dragging){chooseSlot(activeSlot);markPreset()}
 editor.show();write(DRAFT,design);
 const seq=++loadingSequence;loaded=false;$('export').disabled=true;$('save').disabled=true;
 const draw=async()=>{
  try{if(await (rigOnly&&design.rig?yard.updateRig(design):yard.load(design))&&seq===loadingSequence){loaded=true;$('export').disabled=false;$('save').disabled=false;syncScale()}}
  catch(e){if(seq===loadingSequence){console.error('Unable to load the ship model',e);notify('Geometry could not load. Choose a different donor or restore the donor fit.');}}
 };
 cancelAnimationFrame(renderFrame);
 if(dragging){renderFrame=requestAnimationFrame(draw);return}
 return draw();
}
const dialog=$('dialog');
function openDialog(name,html){$('dialog-title').textContent=name;$('dialog-content').innerHTML=html;if(!dialog.open)dialog.showModal()}
$('dialog-close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
function identityForm(action){
 const previouslySaved=design.id&&archive().some(x=>x.id===design.id);
 const edit=action==='edit';
 openDialog(edit?'Vessel identity':'Save design','<form id="identity-form"><label class="field">Vessel name<input id="name-input" name="name" required maxlength="54" autocomplete="off" value="'+escape(design.name)+'"></label><label class="field">Registry<input id="registry-input" name="registry" required maxlength="26" autocomplete="off" value="'+escape(design.registry)+'"></label><div class="dialog-buttons">'+(!edit&&previouslySaved?'<button type="submit" name="copy" value="yes" class="action">Save as copy</button>':'')+'<button type="submit" class="action primary">'+(edit?'Apply':previouslySaved?'Update design':'Save to archive')+'</button></div></form>');
 $('identity-form').onsubmit=async e=>{
  e.preventDefault();const name=$('name-input').value.trim(),registry=$('registry-input').value.trim();if(!name||!registry){notify('Enter a name and registry.');return}
  const next={...design,name,registry};
  if(edit){design=next;dialog.close();await refresh();return}
  const fleet=archive(),copy=e.submitter?.name==='copy';const id=!copy&&previouslySaved?design.id:(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  const item={...next,id,updated:Date.now()};
  if(name!==design.name||registry!==design.registry){design=next;await refresh()}
  try{if(loaded)item.thumbnail=yard.thumbnail()}catch{}
  const revised=[item,...fleet.filter(x=>x.id!==id)];
  if(!write(FLEET,revised)){delete item.thumbnail;if(!write(FLEET,revised)){notify('Browser storage is full or unavailable.');return}}
  design={...next,id};write(DRAFT,design);title();updateFleetCount();dialog.close();notify('Saved '+name+' to the fleet archive');
 };
 $('name-input').focus();$('name-input').select();
}
$('edit-identity').onclick=()=>identityForm('edit');$('save').onclick=()=>identityForm('save');
$('export').onclick=async()=>{if(!loaded)return;$('export').disabled=true;try{await exportGLB(structuredClone(design));notify('3D model exported as GLB')}catch(e){console.error(e);notify('Export failed. Please try again.')}finally{if(loaded)$('export').disabled=false}};
$('explode').onclick=()=>{yard.setExplode(!yard.exploded);$('explode').setAttribute('aria-pressed',yard.exploded)};
$('camera-view').onchange=()=>yard.view($('camera-view').value);$('fit').onclick=()=>yard.frame(true);$('zoom-in').onclick=()=>yard.zoom(1.2);$('zoom-out').onclick=()=>yard.zoom(1/1.2);
$('credits').onclick=()=>{
 const bySource=new Map();for(const d of Object.values(donors)){const entry=bySource.get(d.source)||{...d,names:[]};entry.names.push(d.name);bySource.set(d.source,entry)}
 const list=[...bySource.values()].map(d=>'<li><strong>'+escape(d.author)+'</strong> · '+d.names.map(escape).join(', ')+'<br><a target="_blank" rel="noopener" href="'+escape(d.source)+'">Original model</a> · <a target="_blank" rel="noopener" href="'+escape(d.licenseUrl)+'">'+escape(d.license)+'</a></li>').join('');
 openDialog('Model credits','<div class="credits-body"><p>The shipyard adapts these artists’ models to their donor ships’ reference lengths, separates assemblies and adds materials and mounting points. Model exports include their individual credits and license links.</p><ul>'+list+'</ul><p>Unofficial Star Trek fan project. Star Trek and its associated designs belong to their respective rights holders.</p></div>');
};
function updateFleetCount(){$('fleet-count').textContent=archive().length}
function drawArchive(){
 const fleet=archive();updateFleetCount();
 if(!fleet.length){$('saved-list').innerHTML='<div class="empty-fleet"><h3>Your fleet is empty.</h3><p>Use Save design on the bench to archive a ship.</p></div>';return}
 $('saved-list').innerHTML=fleet.map(item=>{
  const preview=typeof item.thumbnail==='string'&&/^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(item.thumbnail)?item.thumbnail:plate(item.parts.hull==='none'?item.parts.saucer:item.parts.hull);
  return '<article class="saved-card"><div class="preset-photo"><img alt="" src="'+preview+'"></div><div class="archive-body"><h3>'+escape(item.name)+'</h3><p>'+escape(item.registry)+' · '+new Date(item.updated||0).toLocaleDateString()+'</p><div class="saved-actions"><button class="action small" data-open="'+escape(item.id)+'">Open design</button><button class="bare" data-remove="'+escape(item.id)+'" aria-label="Delete '+escape(item.name)+'">'+icon('trash')+'</button></div></div></article>'
 }).join('');
}
function navigate(fleet){$('bench').hidden=fleet;$('fleet').hidden=!fleet;$('nav-fleet').classList.toggle('active',fleet);$('nav-bench').classList.toggle('active',!fleet);if(fleet)drawArchive();else requestAnimationFrame(()=>yard.resize());if((fleet||location.hash)&&location.hash!==(fleet?'#fleet':'#bench'))history.replaceState(null,'',fleet?'#fleet':'#bench')}
$('nav-fleet').onclick=()=>navigate(true);$('nav-bench').onclick=$('return-bench').onclick=()=>navigate(false);document.querySelector('.brand').onclick=e=>{e.preventDefault();navigate(false)};
$('saved-list').onclick=e=>{const open=e.target.closest('[data-open]'),remove=e.target.closest('[data-remove]');if(!open&&!remove)return;const id=open?open.dataset.open:remove.dataset.remove;const item=archive().find(x=>x.id===id);if(!item){drawArchive();return}
 if(open){const {thumbnail,updated,...saved}=item;design=physicalDesign(structuredClone(saved));editor.resetSelection();navigate(false);refresh();return}
 openDialog('Delete design?','<p>Remove '+escape(item.name)+' from the fleet archive?</p><div class="dialog-buttons"><button id="cancel-delete" class="action">Keep design</button><button id="confirm-delete" class="action primary">Delete</button></div>');
 $('cancel-delete').onclick=()=>dialog.close();$('confirm-delete').onclick=()=>{if(!write(FLEET,archive().filter(x=>x.id!==id))){notify('Could not update the archive.');return}if(design.id===id){delete design.id;write(DRAFT,design)}dialog.close();drawArchive();notify('Design deleted')};
};
window.addEventListener('storage',e=>{if(e.key===FLEET){updateFleetCount();if(!$('fleet').hidden)drawArchive()}});
window.addEventListener('hashchange',()=>navigate(location.hash==='#fleet'));const url=new URL(location.href), requested=url.searchParams.get('preset');
if(requested&&classes.includes(requested)){design={name:design.name,registry:design.registry,parts:standard(requested),sizeVersion:1};url.searchParams.delete('preset');history.replaceState(null,'',url)}
updateFleetCount();navigate(location.hash==='#fleet');title();showPresets();refresh();
