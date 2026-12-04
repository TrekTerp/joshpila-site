import * as T from './vendor/three.module.js';

// Project the lettering onto the donor's curved upper deck.
export function fitRegistry(saucer,name,registry){
 if(!registry&&!name)return;
 const source=saucer.children[0];source.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(source);
 const width=(bounds.max.x-bounds.min.x)*.45,length=bounds.max.z-bounds.min.z,centerX=(bounds.max.x+bounds.min.x)/2,centerZ=bounds.min.z+length*.225;
 const height=Math.min(width*.28,length*.13),cols=16,rows=5,vertices=[],uv=[],indices=[],valid=[];
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),origin=new T.Vector3();let hitCount=0;
 const inverse=new T.Matrix4().copy(saucer.matrixWorld).invert();
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows,x=centerX+(u-.5)*width,z=centerZ+(v-.5)*height;
  ray.set(origin.set(x,bounds.max.y+.25,z),down);const hit=ray.intersectObject(source,true)[0];valid.push(!!hit);
  if(hit){const point=hit.point.clone();point.y+=.0018;point.applyMatrix4(inverse);vertices.push(point.x,point.y,point.z);hitCount++}else vertices.push(0,0,0);
  uv.push(1-u,v);
 }
 if(!hitCount)return;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
  if(valid[a]&&valid[b]&&valid[c])indices.push(a,c,b);
  if(valid[b]&&valid[c]&&valid[d])indices.push(b,c,d);
 }
 if(!indices.length)return;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#20303a';ctx.textAlign='center';ctx.font='bold 113px Arial';ctx.fillText(registry.toUpperCase(),512,162,864);
 ctx.font='bold 43px Arial';ctx.fillText(name.toUpperCase(),512,223,825);
 ctx.strokeStyle='#873d37';ctx.lineWidth=4;
 for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(512+side*430,172);ctx.lineTo(512+side*290,184);ctx.stroke()}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const decal=new T.Mesh(g,m);decal.name='Vessel_markings';decal.userData.marking=true;decal.renderOrder=3;saucer.add(decal);
}
