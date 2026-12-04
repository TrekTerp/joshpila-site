const response=await fetch(new URL('./donors/catalog.json?v=physical-size-1',import.meta.url));
if(!response.ok)throw Error('Parts catalog unavailable');
export const donors=await response.json();
export const slots={
 saucer:{label:'Saucer',title:'Primary hull',icon:'saucer'},
 hull:{label:'Hull',title:'Engineering hull',icon:'hull'},
 drive:{label:'Drive',title:'Warp assembly',icon:'drive'},
 pod:{label:'Pod',title:'Mission equipment',icon:'pod'}
};
const original={
 tos:['Constitution','Original series','Constitution class'],
 refit:['Constitution refit','Motion pictures','Constitution refit'],
 galaxy:['Galaxy','Next Generation','Galaxy class'],
 'atlas-a':['Atlas-A','Fan design · light cruiser','Atlas-A light cruiser'],
 'atlas-b':['Atlas-B','Fan design · explorer','Atlas-B heavy explorer'],
 miranda:['Miranda rollbar','Motion pictures','Miranda rollbar']
};
for(const [id,[name,era,type]] of Object.entries(original)){
 Object.assign(donors[id],{name,era,type,slots:id==='miranda'?['pod']:['saucer','hull','drive']});
}
export const classes=Object.keys(donors).filter(id=>donors[id].slots.some(s=>s==='saucer'||s==='hull'));
export const optionsFor=slot=>[...Object.keys(donors).filter(id=>donors[id].slots.includes(slot)),'none'];
export const standard=id=>Object.fromEntries(Object.keys(slots).map(s=>[s,donors[id].slots.includes(s)?id:'none']));
export const initial={sizeVersion:1,name:'U.S.S. Meridian',registry:'NCC-1807',parts:standard('tos')};
export const baseClass=(parts,rig)=>rig?null:classes.find(id=>Object.keys(slots).every(s=>standard(id)[s]===parts[s]));
export const mountStyles=Object.keys(donors).filter(id=>donors[id].mountSpec);
export const pylonStyles=mountStyles.filter(id=>donors[id].mountSpec.file||donors[id].mountSpec.pylonNames?.length);
export const layouts={
 twin:{label:'Twin nacelles',members:['Starboard','Port'],pairs:[[0,1]]},
 single:{label:'Single centerline',members:['Center'],pairs:[]},
 stack:{label:'Vertical pair',members:['Upper','Lower'],pairs:[]},
 triple:{label:'Twin plus centerline',members:['Starboard','Port','Center'],pairs:[[0,1]]},
 quad:{label:'Four nacelles',members:['Upper starboard','Upper port','Lower starboard','Lower port'],pairs:[[0,1],[2,3]]}
};
const mirrorVector=p=>[-p[0],p[1],p[2]];
export function reflectMount(n){
 return {...n,root:mirrorVector(n.root),tip:mirrorVector(n.tip),hand:-n.hand};
}
export function makeRig(layout,drive,template){
 const style=donors[drive]?.mountSpec?drive:(donors[drive]?.mountStyle|| (mountStyles.includes('galaxy')?'galaxy':mountStyles[0]));
 const spec=donors[style].mountSpec, anchor=donors[style].anchors.drive;
 const relative=p=>p.map((n,i)=>+(n-anchor[i]).toFixed(3));
 const donor=donors[drive];
 if(!template&&layout===donor?.nativeLayout&&donor.nativeStations?.length===layouts[layout].members.length){
  const nativeAnchor=donor.anchors.drive;
  const fitted=p=>p.map((n,i)=>n-nativeAnchor[i]);
  return {layout,mirror:true,nodes:donor.nativeStations.map(n=>({engine:n.engine||style,pylon:n.pylon||(pylonStyles.includes(style)?style:'none'),root:fitted(n.root),tip:fitted(n.tip),hand:n.hand??1,roll:n.roll||0,pitch:n.pitch||0,yaw:n.yaw||0,twist:n.twist||0}))};
 }
 const seed=template?structuredClone(template):{engine:style,pylon:pylonStyles.includes(style)?style:'none',root:relative(spec.root),tip:relative(spec.tip),roll:0,pitch:0,yaw:0,twist:0,hand:1};
 if(seed.root[0]<0||seed.tip[0]<0){seed.root=mirrorVector(seed.root);seed.tip=mirrorVector(seed.tip)}
 seed.hand=1;
 // A centerline station can seed a new twin layout after a topology change.
 if(Math.abs(seed.tip[0])<.05&&['twin','triple','quad'].includes(layout)){
  seed.root[0]=Math.abs(relative(spec.root)[0]);seed.tip[0]=Math.max(.65,Math.abs(relative(spec.tip)[0]));
 }
 const opposite=reflectMount(seed);
 const center=(sign)=>({...structuredClone(seed),root:[0,sign*.06,seed.root[2]],tip:[0,sign*Math.max(.68,Math.abs(seed.tip[1]-seed.root[1])),seed.tip[2]]});
 const upper=structuredClone(seed);upper.tip[1]=Math.max(.48,Math.abs(upper.tip[1]));upper.root[1]=Math.max(.06,upper.root[1]);
 const lower=structuredClone(upper);lower.root[1]*=-1;lower.tip[1]*=-1;
 const nodes={twin:[seed,opposite],single:[center(1)],stack:[center(1),center(-1)],triple:[seed,opposite,center(1)],quad:[upper,reflectMount(upper),lower,reflectMount(lower)]};
 return {layout,mirror:true,nodes:nodes[layout]};
}
export function mirrorStation(rig,index){
 if(!rig.mirror)return;
 const pair=layouts[rig.layout].pairs.find(p=>p.includes(index));
 if(pair)rig.nodes[pair.find(i=>i!==index)]=reflectMount(rig.nodes[index]);
}
export function syncPairs(rig,index){
 for(const [a,b] of layouts[rig.layout].pairs)mirrorStation(rig,index===b?b:a);
}
const scaleOk=n=>n===undefined||(Number.isFinite(n)&&n>=.01&&n<=100);
export function validRig(r){
 if(r==null)return true;
 const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=1000000);
 return Object.hasOwn(layouts,r.layout)&&typeof r.mirror==='boolean'&&Array.isArray(r.nodes)&&r.nodes.length===layouts[r.layout].members.length&&r.nodes.every(n=>n&&scaleOk(n.engineScale)&&scaleOk(n.pylonScale)&&mountStyles.includes(n.engine)&&(pylonStyles.includes(n.pylon)||n.pylon==='none')&&xyz(n.root)&&xyz(n.tip)&&[1,-1].includes(n.hand)&&[n.pitch,n.roll,n.yaw??0,n.twist??0].every(a=>Number.isFinite(a)&&Math.abs(a)<=180));
}
export function validDesign(x){
 return x&&(x.sizeVersion===undefined||x.sizeVersion===1)&&(!x.scales||(typeof x.scales==='object'&&!Array.isArray(x.scales)&&Object.entries(x.scales).every(([k,v])=>Object.hasOwn(slots,k)&&scaleOk(v))))&&typeof x.name==='string'&&x.name.trim().length>0&&x.name.length<=54&&typeof x.registry==='string'&&x.registry.length<=26&&x.parts&&Object.keys(slots).every(slot=>optionsFor(slot).includes(x.parts[slot]))&&(x.parts.hull!=='none'||x.parts.saucer!=='none')&&validRig(x.rig);
}
