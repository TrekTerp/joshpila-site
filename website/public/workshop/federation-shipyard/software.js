import * as T from './vendor/three.module.js';

const textures=new WeakMap(),attributes=new WeakMap();
function sampleSource(map){
 if(!map?.image)return null;
 if(textures.has(map))return textures.get(map);
 const src=map.image,c=document.createElement('canvas');
 const factor=Math.min(1,1024/Math.max(src.width,src.height));
 c.width=Math.max(1,Math.round(src.width*factor));c.height=Math.max(1,Math.round(src.height*factor));
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0,c.width,c.height);
 const result={pixels:ctx.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height,flip:map.flipY,repeatU:map.wrapS===T.RepeatWrapping,repeatV:map.wrapT===T.RepeatWrapping};
 textures.set(map,result);return result;
}
function surface(mesh){
 const g=mesh.geometry,m=mesh.material;let cached=attributes.get(g);
 if(!cached){const pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,col=g.attributes.color,base=m.color,em=m.emissive;const vertices=new Float32Array(pos.count*8);
  for(let i=0;i<pos.count;i++){
   const a=i*8;vertices[a]=pos.getX(i);vertices[a+1]=pos.getY(i);vertices[a+2]=pos.getZ(i);
   const x=n?n.getX(i):0,y=n?n.getY(i):1,z=n?n.getZ(i):0;
   const key=Math.max(0,-.48*x+.77*y-.43*z),rim=Math.max(0,.54*x+.35*y+.74*z);
   const light=m.isMeshBasicMaterial?1:Math.min(1.2,.56+.39*key+.13*rim+.075*y);
   for(let k=0;k<3;k++){
    const b=k===0?base.r:k===1?base.g:base.b,color=col?(k===0?col.getX(i):k===1?col.getY(i):col.getZ(i)):1;
    const emissive=em?(k===0?em.r:k===1?em.g:em.b)*(m.emissiveIntensity||1):0;
    vertices[a+3+k]=Math.min(1.23,Math.pow(b*color,1/2.2)*light+.16*Math.sqrt(emissive));
   }
   vertices[a+6]=uv?uv.getX(i):0;vertices[a+7]=uv?uv.getY(i):0;
  }
  cached={vertices,count:pos.count,idx:g.index?.array||null};attributes.set(g,cached);
 }
 return cached;
}
function uvIndex(a,repeat,size){if(repeat)a-=Math.floor(a);return Math.max(0,Math.min(size-1,Math.floor(a*size)))}

export class SoftwareView{
 constructor(canvas){this.canvas=canvas;this.context=canvas.getContext('2d');this.film=document.createElement('canvas');this.filmContext=this.film.getContext('2d');}
 resize(w,h){if(this.film.width===w&&this.film.height===h&&this.image)return;this.film.width=w;this.film.height=h;this.image=this.filmContext.createImageData(w,h);this.depth=new Float32Array(w*h)}
 render(ship,scene,camera){
  const w=this.canvas.width,h=this.canvas.height;this.resize(w,h);
  const ctx=this.context,depth=this.depth,rgba=this.image.data;depth.fill(Infinity);rgba.fill(0);ctx.clearRect(0,0,w,h);
  camera.updateMatrixWorld();scene.updateMatrixWorld();const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const temp=new T.Vector3(),mx=new T.Matrix4();
  scene.traverse(line=>{
   if(!line.isLine)return;mx.multiplyMatrices(vp,line.matrixWorld);const pts=line.geometry.attributes.position;ctx.beginPath();
   for(let i=0;i<pts.count;i++){temp.fromBufferAttribute(pts,i).applyMatrix4(mx);const x=(temp.x*.5+.5)*w,y=(.5-temp.y*.5)*h;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
   ctx.lineWidth=Math.max(.7,w/1150);ctx.strokeStyle='rgba(136,184,202,'+line.material.opacity*.67+')';ctx.stroke();
  });
  const meshes=[];ship.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh)});meshes.sort((a,b)=>a.renderOrder-b.renderOrder);
  for(const mesh of meshes){
   const {vertices:v,count,idx}=surface(mesh),texture=sampleSource(mesh.material.map);
   const coords=new Float32Array(count*3);mx.multiplyMatrices(vp,mesh.matrixWorld);const m=mx.elements;
   for(let i=0;i<count;i++){
    const a=i*8,j=i*3,x=v[a],y=v[a+1],z=v[a+2];
    coords[j]=((m[0]*x+m[4]*y+m[8]*z+m[12])*.5+.5)*w;
    coords[j+1]=(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])*.5)*h;
    coords[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
   }
   const tri=idx?idx.length:count,hand=mesh.matrixWorld.determinant()<0?-1:1;
   for(let i=0;i<tri;i+=3){
    const ia=idx?idx[i]:i,ib=idx?idx[i+1]:i+1,ic=idx?idx[i+2]:i+2;
    const a=ia*3,b=ib*3,c=ic*3,ax=coords[a],ay=coords[a+1],bx=coords[b],by=coords[b+1],cx=coords[c],cy=coords[c+1];
    const determinant=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(determinant)<.001||(determinant*hand>0&&mesh.material.side!==T.DoubleSide))continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(x1<x0||y1<y0)continue;
    const inv=1/determinant,dxA=(by-cy)*inv,dyA=(cx-bx)*inv,dxB=(cy-ay)*inv,dyB=(ax-cx)*inv;
    const A=ia*8,B=ib*8,C=ic*8,z0=coords[c+2],dzA=coords[a+2]-z0,dzB=coords[b+2]-z0;
    const zBias=mesh.userData.marking?-.000035:0;
    for(let y=y0;y<=y1;y++){
     let wa=(x0+.5-cx)*dxA+(y+.5-cy)*dyA,wb=(x0+.5-cx)*dxB+(y+.5-cy)*dyB,p=y*w+x0;
     for(let x=x0;x<=x1;x++,p++,wa+=dxA,wb+=dxB){
      const wc=1-wa-wb;if(wa<-.00001||wb<-.00001||wc<-.00001)continue;
      const z=z0+dzA*wa+dzB*wb+zBias;if(z>=depth[p])continue;
      let r=255,g=255,bl=255,alpha=255;
      if(texture){const u=wa*v[A+6]+wb*v[B+6]+wc*v[C+6],sv=wa*v[A+7]+wb*v[B+7]+wc*v[C+7];
       const tx=uvIndex(u,texture.repeatU,texture.w),ty=uvIndex(texture.flip?1-sv:sv,texture.repeatV,texture.h),off=(ty*texture.w+tx)*4;
       r=texture.pixels[off];g=texture.pixels[off+1];bl=texture.pixels[off+2];alpha=texture.pixels[off+3];if(alpha<24)continue;
      }
      r*=wa*v[A+3]+wb*v[B+3]+wc*v[C+3];g*=wa*v[A+4]+wb*v[B+4]+wc*v[C+4];bl*=wa*v[A+5]+wb*v[B+5]+wc*v[C+5];
      const o=p*4;depth[p]=z;
      if(alpha<255&&rgba[o+3]){const t=alpha/255;r=r*t+rgba[o]*(1-t);g=g*t+rgba[o+1]*(1-t);bl=bl*t+rgba[o+2]*(1-t)}
      rgba[o]=r;rgba[o+1]=g;rgba[o+2]=bl;rgba[o+3]=255;
     }
    }
   }
  }
  this.filmContext.putImageData(this.image,0,0);ctx.drawImage(this.film,0,0);
 }
}
