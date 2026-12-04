import inventory from './inventory-data.js';

import {donors} from './design.js?v=physical-size-1';
const {ships,kits,recommended}=inventory;
const presetFor=new Map(Object.entries(donors).flatMap(([id,d])=>(d.inventoryIds||[]).map(name=>[name,id])));
const installedShip=ship=>presetFor.has(ship.name);
const availableKits=new Set(Object.keys(kits).filter(key=>{
 const exact=ships.filter(r=>r.packs.length===1&&r.packs[0]===key&&r.scope!=='Reference');
 return exact.length&&exact.every(installedShip);
}));
for(const key of Object.keys(kits)){
 const any=ships.find(r=>installedShip(r)&&r.packs.includes(key));
 if(!any)continue;
 const donor=donors[presetFor.get(any.name)];
 if(availableKits.has(key)){kits[key].state='Installed kit';kits[key].source=donor.source;kits[key].license=donor.author+' · '+donor.license}
 if(['danube','sovereign'].includes(key)){kits[key].source=donor.source;kits[key].state='Installed donor';kits[key].license=donor.author+' · '+donor.license;kits[key].notes=key==='danube'?'The runabout hull and drive are installed. The dorsal pod is a separate modeling project.':'The Sovereign is installed as a film reference.'}
}
const core=ships.filter(ship=>ship.scope==='Fleet');
const installed=core.filter(installedShip).length;
const byId=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(label)+'</a>':'';
const featured={
 miranda:{title:'Miranda / Soyuz',text:'Brattain, bare-backed Lantree, side-pod Saratoga, triangular-pod Antares and the extended-stern Bozeman.'},
 galaxy:{title:'Galaxy refit parts',text:'Use the nacelle blisters for Venture, then the centerline nacelle, stern extension and lance for Riker’s future Enterprise-D.'},
 excelsior:{title:'Excelsior family',text:'Standard Excelsior, the wider Lakota refit, Centaur, Curry and Raging Queen. The kit includes their custom fittings.'},
 nebula:{title:'Nebula family',text:'Phoenix, Sutherland, the Farragut/Leeds and Honshu/Bonchune fits, and the four-engine Melbourne wreck miniature.'}
};
const storageKey='federation-shipyard.inventory.plan.v1';
let selection=new Set();
try{const saved=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(saved))selection=new Set(saved.filter(key=>Object.hasOwn(kits,key)&&!availableKits.has(key)))}catch{}
const setChoice=(key,on)=>{if(on)selection.add(key);else selection.delete(key);update()};
const complete=ship=>installedShip(ship)||ship.packs.every(key=>selection.has(key)||availableKits.has(key));
function status(ship){
 if(installedShip(ship))return 'Installed';
 if(ship.scope==='Reference')return 'Reference only';
 return complete(ship)?'In plan':'Missing parts';
}
const chip=ship=>{const s=status(ship);return '<span class="tag '+({'Installed':'now','In plan':'plan','Reference only':'ref'}[s]||'')+'">'+s+'</span>'};
function firstFour(){
 byId('first-four').innerHTML=recommended.map(key=>{
  const fitted=core.filter(ship=>installedShip(ship)&&ship.packs.includes(key));
  return '<div><h3>'+featured[key].title+'</h3><div class="kit-sub"><span class="kit-tag">Installed</span><strong>'+fitted.length+' fits</strong></div><p>'+featured[key].text+'</p>'+link(kits[key].source,'Model files')+'</div>'
 }).join('');
}
function kitChooser(){
 const state=byId('kit-filter').value;
 const groups=['Installed kit','Installed donor','Archive on hand','Modular kit','Candidate model','Noncommercial source','Source needed'];
 byId('kit-list').innerHTML=groups.filter(group=>state==='All sources'||state===group).map(group=>{
  const items=Object.entries(kits).filter(([,kit])=>kit.state===group).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  return '<h3 class="kit-list-head">'+group+'</h3><div class="kit-items">'+items.map(([key,kit])=>{
   const targets=ships.filter(r=>r.packs.includes(key)).map(r=>r.name);
   const built=targets.filter(name=>presetFor.has(name));
   return '<div class="kit-item"><label><input type="checkbox" data-choice="'+key+'" '+(availableKits.has(key)?'disabled':'')+'>'+esc(kit.name)+'</label><p>'+esc(kit.notes)+'</p>'+(built.length?'<small>Installed · '+esc(built.join(', '))+'</small>':'')+'<small>Targets · '+esc(targets.join(', '))+'</small>'+(kit.license?'<small>'+esc(kit.license)+'</small>':'')+'<div class="links">'+link(kit.source,'Model source')+link(kit.evidence,'File or release details')+'</div>'+(kit.alternatives||[]).map(a=>'<small>Alternative · '+link(a.source,a.name)+' · '+esc(a.notes)+'</small>').join('')+'</div>'
  }).join('')+'</div>';
 }).join('');
 syncChecks();
}
function syncChecks(){document.querySelectorAll('input[data-choice]').forEach(el=>el.checked=availableKits.has(el.dataset.choice)||selection.has(el.dataset.choice))}
function showShips(){
 const query=byId('search').value.trim().toLowerCase(),scope=byId('scope').value,series=byId('series').value,fit=byId('fit-filter').value;
 const oldOpen=new Set([...byId('ship-table').querySelectorAll('details[open]')].map(x=>x.dataset.ship));
 const rows=ships.filter(r=>(!scope||r.scope===scope)&&(!series||r.show.includes(series))&&(!fit||status(r)===fit)&&(!query||[r.name,r.show,r.example,r.group,r.missing,r.reuse,r.evidence,...r.packs.map(k=>kits[k].name)].join(' ').toLowerCase().includes(query)));
 byId('match-count').textContent=rows.length+' '+(rows.length===1?'entry':'entries');
 function detail(label,text){return '<div><h4>'+label+'</h4><p>'+esc(text)+'</p></div>'}
 const head='<div class="tbl-head" aria-hidden="true"><span>Ship or fit</span><span>Family</span><span>Required model work</span><span>Fit status</span></div>';
 byId('ship-table').innerHTML=head+(rows.length?rows.map(r=>{
  const models=r.packs.map(key=>kits[key]),names=models.map(m=>m.name).join(' + ')||(r.scope==='Reference'?'Outside the build plan':'Installed donor');
  return '<details class="srow" data-ship="'+esc(r.name)+'"'+(oldOpen.has(r.name)?' open':'')+'><summary><span class="ship-name">'+esc(r.name)+'</span><span class="family">'+esc(r.group)+'</span><span class="kit-names">'+esc(names)+'</span>'+chip(r)+'</summary><div class="ship-body">'+detail('Screen or production reference',r.show+' · '+r.example)+detail('Evidence',r.evidence)+(installedShip(r)?'<div><h4>Design bench</h4><a href="./?preset='+presetFor.get(r.name)+'">Open '+esc(donors[presetFor.get(r.name)].name)+' preset</a></div>':detail('Reusable geometry',r.reuse))+detail(installedShip(r)?'Geometry in this fit':'Required parts and mounting',installedShip(r)?donors[presetFor.get(r.name)].slots.map(k=>({saucer:'Primary hull',hull:'Engineering hull',drive:'Warp assembly',pod:'Mission equipment'}[k])).join(' · ')+(donors[presetFor.get(r.name)].notes?' / '+donors[presetFor.get(r.name)].notes:''):r.missing)+'<div><h4>Visual source</h4>'+link(r.reference,'Appearance and design evidence')+'</div><div><h4>Model sources and availability</h4>'+(installedShip(r)?link(donors[presetFor.get(r.name)].source,donors[presetFor.get(r.name)].author+' · '+donors[presetFor.get(r.name)].license):models.length?models.map(m=>'<p>'+esc(m.name)+' · '+esc(m.state)+(m.source?' · '+link(m.source,'Model listing'):'')+'</p>').join(''):'<p>'+esc(names)+'</p>')+'</div></div></details>'
 }).join(''):'<p class="empty">No entries match these filters.</p>');
}
function update(){
 try{localStorage.setItem(storageKey,JSON.stringify([...selection]))}catch{}
 const after=core.filter(complete).length;
 byId('coverage').textContent=after+' / '+core.length;byId('gain').textContent=installed+' installed  +  '+(after-installed)+' proposed';
 const support=ships.filter(r=>r.scope==='Supporting'&&complete(r)).length;
 byId('selection-summary').textContent=selection.size+' selected · '+support+' supporting fits also covered';
 syncChecks();showShips();
}
for(const id of ['first-four','kit-list'])byId(id).addEventListener('change',e=>{const key=e.target.dataset.choice;if(key)setChoice(key,e.target.checked)});
byId('pick-first').onclick=()=>{selection=new Set(core.filter(r=>!installedShip(r)&&r.packs.every(k=>kits[k].source&&!['Noncommercial source','Source needed'].includes(kits[k].state))).flatMap(r=>r.packs).filter(k=>!availableKits.has(k)));update()};
byId('clear-kits').onclick=()=>{selection.clear();update()};

byId('kit-filter').onchange=kitChooser;
byId('search').oninput=showShips;for(const id of ['scope','series','fit-filter'])byId(id).onchange=showShips;
document.querySelectorAll('[data-jump]').forEach(btn=>btn.onclick=()=>byId(btn.dataset.jump).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
byId('scope-text').textContent='The index contains '+ships.length+' entries: '+core.length+' fleet configurations, '+ships.filter(r=>r.scope==='Supporting').length+' supporting craft or studies, and '+ships.filter(r=>r.scope==='Reference').length+' reference cases. The headline forecast uses the fleet configurations only. The target is an intact, recognizable exterior based on the aired shows, 1987–2001.';
firstFour();kitChooser();update();
