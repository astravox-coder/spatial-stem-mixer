'use strict';
// HEAD.glb is the only source of geometry. While it loads, the room has
// an empty depth layer. There is no substitute mesh or baked head sprite.
const headLayer={canvas:document.createElement('canvas'),n:0,extent:0,left:0,top:0,
 factor:0,depths:new Float32Array(),mesh:null};

function decodeHead(buffer){
 const dv=new DataView(buffer),word=p=>dv.getUint32(p,true);
 if(word(0)!==0x46546c67||word(4)!==2||word(16)!==0x4e4f534a)throw Error('HEAD.glb · glTF 2');
 const end=20+word(12);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,end-20)));
 if(word(end+4)!==0x004e4942)throw Error('HEAD.glb · BIN');
 // Only one node in this file instantiates a mesh. Reading every entry in
 // meshes[] would draw four unreferenced objects on top of the listener.
 const nodes=[];
 function visit(id){
  const node=doc.nodes[id];
  if(node.mesh!==undefined)nodes.push(node);
  node.children?.forEach(visit)
 }
 doc.scenes[doc.scene??0].nodes.forEach(visit);
 const prim=doc.meshes[nodes[0].mesh].primitives[0],attr=prim.attributes;
 function read(id){
  const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
  const type=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
  const size=a.type==='VEC3'?3:1;
  if(v.byteStride&&v.byteStride!==type.BYTES_PER_ELEMENT*size)throw Error('HEAD.glb · stride');
  return new type(buffer,end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*size)
 }
 const position=read(attr.POSITION),normal=read(attr.NORMAL),indices=read(prim.indices).slice();
 const vertices=new Float32Array(position.length),normals=new Float32Array(position.length);
 const range=doc.accessors[attr.POSITION],scale=2.25/(range.max[1]-range.min[1]);
 // The exported origin is at the bottom of the neck. Put the midpoint
 // between the ears at the listening origin and point the face toward -Z.
 for(let i=0;i<position.length;i+=3){
  vertices[i]=position[i]*scale;
  vertices[i+1]=(position[i+1]-.19)*scale;
  vertices[i+2]=-(position[i+2]+.047)*scale;
  normals[i]=normal[i];normals[i+1]=normal[i+1];normals[i+2]=-normal[i+2]
 }
 const material=doc.materials[prim.material].pbrMetallicRoughness;
 return {vertices,normals,indices,coords:new Float32Array(position.length),
  intensity:new Float32Array(position.length/3),albedo:Math.sqrt(material.baseColorFactor[0]),
  gloss:Math.max(4,3/(material.roughnessFactor**4))}
}

async function loadHead(){
 try{
  const file=await fetch(new URL('HEAD.glb',document.baseURI));
  if(!file.ok)throw Error('HEAD.glb · '+file.status);
  headLayer.mesh=decodeHead(await file.arrayBuffer());
  draw()
 }catch(error){
  console.error(error);
  if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',headError,{once:true});
  else headError()
 }
 function headError(){if(typeof toast==='function')toast('No se pudo cargar HEAD.glb. Abre la página desde un servidor web.')}
}

// A soft contact shadow from opposing depth samples darkens recesses at
// the brows, ears and chin. Opposite offsets cancel slopes on flat facets.
function contactShadows(data,z,n,scale){
 const radii=[.034,.09,.18].map(r=>Math.max(1,Math.round(r*scale)));
 const offsets=[];
 for(const r of radii){
  const d=Math.max(1,Math.round(.7071*r));
  for(const step of [r,r*n,d*(n+1),d*(n-1)])offsets.push(step,scale/r)
 }
 for(let i=0;i<z.length;i++){
  const mid=z[i];if(mid===-Infinity)continue;
  let occlusion=0;
  for(let j=0;j<offsets.length;j+=2){
   const a=z[i-offsets[j]],b=z[i+offsets[j]];
   if(a===undefined||b===undefined||a===-Infinity||b===-Infinity)continue;
   const p=(a-mid)*offsets[j+1],q=(b-mid)*offsets[j+1];
   occlusion+=Math.max(0,p/Math.sqrt(1+p*p)+q/Math.sqrt(1+q*q)-.035)
  }
  const k=4*i;
  data[k]=data[k+1]=data[k+2]=data[k]*(1-Math.min(.45,occlusion*.048))
 }
}

function renderHead(n,span){
 const {canvas,mesh}=headLayer;
 const {vertices,normals,indices,coords,intensity,albedo,gloss}=mesh;
 const ctx=canvas.getContext('2d'),scale=n/span;
 if(!headLayer.image||canvas.width!==n){
  canvas.width=canvas.height=n;
  headLayer.image=ctx.createImageData(n,n);
  headLayer.depths=new Float32Array(n*n)
 }
 const pixels=headLayer.image.data,zbuf=headLayer.depths;
 pixels.fill(0);zbuf.fill(-Infinity);
 const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),mirror=view==='top'?1:-1;
 // A broad light just above the lens moves with the camera on every orbit,
 // including the pole views. Use a diffuse lobe and broad neutral highlight.
 const lampPitch=pitch+.17,forward=40*Math.cos(lampPitch);
 const X=forward*si,Y=40*Math.sin(lampPitch),Z=forward*co;
 for(let i=0;i<vertices.length;i+=3){
  const x=vertices[i],y=vertices[i+1],z=vertices[i+2],d=si*x+co*z;
  const depth=sp*y+cp*d,inv=1/(1-depth/40),k=scale*inv;
  coords[i]=(n-1)/2+mirror*(co*x-si*z)*k;
  coords[i+1]=(n-1)/2-(cp*y-sp*d)*k;
  coords[i+2]=depth*inv;
  const lx=X-x,ly=Y-y,lz=Z-z;
  const cosine=Math.max(0,(lx*normals[i]+ly*normals[i+1]+lz*normals[i+2])/Math.sqrt(lx*lx+ly*ly+lz*lz));
  intensity[i/3]=(42+albedo*263*Math.pow(cosine,.74)+15*Math.pow(cosine,gloss))*inv
 }
 // Perspective-correct interpolation into the very same Z buffer sampled
 // by object markers, stereo links, the grid and the room's perimeter.
 for(let t=0;t<indices.length;t+=3){
  const A=indices[t],B=indices[t+1],C=indices[t+2],a=3*A,b=3*B,c=3*C;
  const ax=coords[a],ay=coords[a+1],bx=coords[b],by=coords[b+1],cx=coords[c],cy=coords[c+1];
  const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(det*mirror<=1e-8)continue;
  const left=Math.ceil(Math.min(ax,bx,cx)),right=Math.floor(Math.max(ax,bx,cx));
  const top=Math.ceil(Math.min(ay,by,cy)),bottom=Math.floor(Math.max(ay,by,cy));
  if(left>right||top>bottom)continue;
  const ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det;
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const u=ux*(i-cx)+uy*(j-cy),v=vx*(i-cx)+vy*(j-cy),w=1-u-v;
   if(u<-.000001||v<-.000001||w<-.000001)continue;
   const p=u*coords[a+2]+v*coords[b+2]+w*coords[c+2],s=1/(1+p/40);
   const z=p*s,index=j*n+i;
   if(z<=zbuf[index])continue;
   zbuf[index]=z;
   const value=(intensity[A]*u+intensity[B]*v+intensity[C]*w)*s,offset=index*4;
   pixels[offset]=pixels[offset+1]=pixels[offset+2]=value;
   pixels[offset+3]=255
  }
 }
 contactShadows(pixels,zbuf,n,scale);
 ctx.putImageData(headLayer.image,0,0)
}
function head(P){
 if(!headLayer.mesh)return;
 const interactive=!!(drag?.moved&&!drag.hit||points.size>1);
 const o=P([0,0,0]),span=3.16,extent=o.k*span;
 const n=clamp(Math.ceil(extent*(interactive?1.45:2.35)),96,interactive?480:896);
 const key=[view,yaw,pitch,n].join();
 if(key!==headLayer.key){renderHead(n,span);headLayer.key=key}
 Object.assign(headLayer,{left:o.x-extent/2,top:o.y-extent/2,extent,n,factor:n/extent});
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(headLayer.canvas,headLayer.left,headLayer.top,extent,extent);g.restore()
}
function listenerDepth(x,y){
 const u=Math.floor((x-headLayer.left)*headLayer.factor),v=Math.floor((y-headLayer.top)*headLayer.factor);
 return u>=0&&v>=0&&u<headLayer.n&&v<headLayer.n?headLayer.depths[v*headLayer.n+u]:-Infinity
}
loadHead();
