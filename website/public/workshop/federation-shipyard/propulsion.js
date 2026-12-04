import * as T from './vendor/three.module.js';
import {donors} from './design.js?v=physical-size-1';
import {natural} from './scales.js?v=physical-size-1';
const vec=a=>new T.Vector3().fromArray(a);
const yUp=new T.Vector3(0,1,0),sampleCache=new Map();
function group(name){const g=new T.Group();g.name=name;return g}
async function sample(id,kind,load){
 const key=id+'__'+kind;
 if(!sampleCache.has(key))sampleCache.set(key,(async()=>{
  const spec=donors[id].mountSpec;
  const original=await load(spec.file||donors[id].file);
  original.updateMatrixWorld(true);
  const names=spec.file?[kind]:spec[kind==='engine'?'engineNames':'pylonNames'];
  const result=group(kind+'_'+id);
  for(const name of names){
   const object=original.getObjectByName(name)||original.getObjectByName(T.PropertyBinding.sanitizeNodeName(name));
   if(!object)throw Error('Missing '+kind+' geometry '+name+' in '+id);
   const copy=object.clone(true);
   copy.matrix.copy(object.matrixWorld);copy.matrix.decompose(copy.position,copy.quaternion,copy.scale);result.add(copy);
  }
  return result;
 })().catch(error=>{sampleCache.delete(key);throw error}));
 return (await sampleCache.get(key)).clone(true);
}
export async function buildPropulsion(rig,frameDonor,load){
 const drive=group('Custom_propulsion');
 const stations=await Promise.all(rig.nodes.map(async(n,i)=>{
  const [engine,pylon]=await Promise.all([sample(n.engine,'engine',load),n.pylon==='none'?null:sample(n.pylon,'pylon',load)]);
  const station=group('Station_'+(i+1));
  station.scale.x=n.hand;station.userData.stationIndex=i;
  if(pylon){
   const spec=donors[n.pylon].mountSpec,oldRoot=vec(spec.root),axis=vec(spec.tip).sub(oldRoot).normalize();
   const frame=group('Pylon_base'),unrotate=group('Pylon_axis');
   frame.userData.scaleKind='pylon';
   unrotate.quaternion.setFromUnitVectors(yUp,axis).invert();
   pylon.position.copy(oldRoot).negate();unrotate.add(pylon);frame.add(unrotate);station.add(frame);
  }
  const socket=group('Nacelle_socket');socket.userData.scaleKind='engine';
  engine.position.copy(vec(donors[n.engine].mountSpec.tip)).negate();socket.add(engine);station.add(socket);
  return station;
 }));
 drive.add(...stations);drive.userData.slot='drive';positionStations(drive,rig,frameDonor);return drive;
}
export function positionStations(drive,rig,frameDonor){
 const unit=natural(frameDonor);
 drive.children.forEach((station,i)=>{
  const n=rig.nodes[i],root=vec(n.root),tip=vec(n.tip);root.x*=n.hand;tip.x*=n.hand;
  const frame=station.getObjectByName('Pylon_base');
  if(frame){
   const spec=donors[n.pylon].mountSpec,oldSpan=vec(spec.tip).sub(vec(spec.root)),span=tip.clone().sub(root);
   const axis=oldSpan.clone().normalize(),basis=new T.Quaternion().setFromUnitVectors(yUp,axis);
   frame.position.copy(root);
   frame.quaternion.setFromUnitVectors(axis,span.lengthSq()>0?span.clone().normalize():axis).multiply(basis);
   frame.quaternion.multiply(new T.Quaternion().setFromAxisAngle(yUp,T.MathUtils.degToRad(n.twist||0)));
   const width=natural(n.pylon)/unit*(n.pylonScale??1);
   frame.scale.set(width,span.length()/oldSpan.length(),width);
  }
  const socket=station.getObjectByName('Nacelle_socket');
  socket.position.copy(tip);
  socket.rotation.set(T.MathUtils.degToRad(n.pitch),T.MathUtils.degToRad(n.yaw||0),T.MathUtils.degToRad(n.roll),'ZXY');
  socket.scale.setScalar(natural(n.engine)/unit*(n.engineScale??1));
 });
}
