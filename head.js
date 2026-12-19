'use strict';
// An original, neutral mannequin in listener coordinates. Each section
// describes height, half width and face/occiput distances from the ears.
function listenerGeometry(detail=1){
 const vertices=[],normals=[],indices=[],occlusion=[];
 const headSections=[
  [-.974,.008,.577,.569],[-.948,.17,.679,.408],[-.878,.292,.725,.207],
  [-.755,.422,.701,.006],[-.572,.538,.728,-.217],[-.391,.625,.713,-.487],
  [-.239,.689,.697,-.717],[-.071,.712,.663,-.869],[.109,.707,.668,-.963],
  [.252,.711,.718,-1.002],[.484,.701,.729,-.998],[.687,.655,.684,-.935],
  [.854,.555,.592,-.812],[.989,.399,.441,-.659],[1.071,.207,.231,-.454],
  [1.1,.001,-.105,-.107]
 ];
 const neck=[
  [-1.414,.001,-.13,-.132],[-1.409,.379,.262,-.525],[-1.39,.421,.301,-.577],
  [-1.364,.43,.308,-.586],[-1.285,.417,.295,-.583],[-1.107,.382,.275,-.572],
  [-.91,.374,.294,-.586],[-.743,.404,.351,-.63],[-.598,.444,.42,-.649],
  [-.435,.464,.468,-.648],[-.219,.462,.49,-.612],[0,.431,.479,-.565]
 ];
 function blend(profile,t){
  const k=Math.floor(t),f=t-k,p=profile[k],q=profile[k+1];
  const l=profile[Math.max(k-1,0)],r=profile[Math.min(k+2,profile.length-1)];
  return p.map((x,i)=>x+f*.5*(q[i]-l[i]+f*(2*l[i]-5*x+4*q[i]-r[i]+f*(3*x-3*q[i]+r[i]-l[i]))))
 }
 function surface(cols,rows,point){
  cols=Math.round(cols*detail);rows=Math.round(rows*detail);
  const base=vertices.length/3;
  const idx=(i,j)=>base+clamp(j,0,rows)*cols+(i+cols)%cols;
  for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
   const u=2*pi*i/cols,[x,y,z,ao=1]=point(u,j/rows);
   vertices.push(x*.9,y*.9,z*.9);occlusion.push(ao)
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
   const a=idx(i-1,j)*3,b=idx(i+1,j)*3,c=idx(i,j-1)*3,d=idx(i,j+1)*3;
   const x=vertices[b]-vertices[a],y=vertices[b+1]-vertices[a+1],z=vertices[b+2]-vertices[a+2],
    X=vertices[d]-vertices[c],Y=vertices[d+1]-vertices[c+1],Z=vertices[d+2]-vertices[c+2];
   const nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x,L=Math.hypot(nx,ny,nz)||1;
   normals.push(nx/L,ny/L,nz/L);
   if(j<rows)indices.push(idx(i,j),idx(i+1,j),idx(i,j+1),idx(i+1,j),idx(i+1,j+1),idx(i,j+1))
  }
 }
 const gauss=(x,y)=>Math.exp(-x*x-y*y);
 surface(120,112,(u,v)=>{
  const [y,r,front,back]=blend(headSections,v*(headSections.length-1-.000001));
  const a=Math.cos(u),x=r*Math.sin(u),w=Math.abs(x);
  let f=(front+back)/2+(front-back)*a/2,ao=1;
  if(a>0){
   const m=gauss((y+.1)/.82,0);
   f+=.122*m*a*(1-a*a);
   // Continuous mannequin planes. Shallow orbital depressions and a
   // soft perioral volume, without eyelids, a cut mouth or nostril lines.
   const orbit=gauss((w-.294)/.226,(y+.006)/.149);
   f+=.032*gauss((w-.37)/.221,(y+.244)/.224);
   f+=.019*gauss((w-.236)/.26,(y-.174)/.153)-.046*orbit;
   // Straight dorsum. The ridge descends to a low, rounded nasal tip.
   const width=.099+.031*gauss((y+.299)/.143,0);
   const ridge=clamp((.248-y)/.59,0,1);
   const base=.5+.5*Math.tanh((y+.371)/.06);
   f+=.199*ridge*base*gauss(w/width,0)*(.5+.5*Math.tanh((.194-y)/.12));
   f+=.026*gauss((w-.104)/.081,(y+.313)/.077);
   f+=.019*gauss(w/.225,(y+.514)/.087)-.007*gauss(w/.202,(y+.636)/.056);
   ao-=.034*orbit;
  }
  return [x,y,-f,ao]
 });
 surface(64,33,(u,v)=>{
  const [y,r,front,back]=blend(neck,v*(neck.length-1-.000001));
  const c=Math.cos(u);return [r*Math.sin(u),y,-(front+back+(front-back)*c)/2,.95-.21*gauss((y+.81)/.32,(c-1)/1.1)]
 });
 for(const sign of [-1,1])surface(44,34,(u,v)=>{
  const lat=(v-.5)*pi*.999,sy=Math.sin(lat),r=Math.cos(lat);
  const h=Math.cos(u)*r,z=Math.sin(u)*r*sign,t=sy*.92+.05;
  const rim=Math.hypot(z,t);
  const hollow=h>0?.044*gauss(z/.55,t/.65)-.026*gauss((rim-.75)/.15,0):0;
  return [sign*(.70+.093*h+sy*.029-hollow),-.069+.256*sy,.063+.151*z+.039*sy,.95-.13*gauss(z/.59,t/.61)]
 });
 return {indices:new Uint16Array(indices),vertices:new Float32Array(vertices),normals:new Float32Array(normals),ao:new Float32Array(occlusion),canvas:document.createElement('canvas')}
}
const bust=listenerGeometry(),orbitMesh=listenerGeometry(.5);
function head(P){
 const interactive=!!(drag?.moved&&!drag.hit||points.size>1);
 const {indices,vertices,normals,ao}=interactive?orbitMesh:bust;
 const canvas=bust.canvas,o=P([0,0,0]),extent=o.k*3;
 const n=clamp(Math.ceil(extent*(interactive?1.31:2.18)),84,interactive?480:836),key=[view,yaw,pitch,n,darkMode,interactive].join();
 if(key!==bust.key){
  const ctx=canvas.getContext('2d');canvas.width=canvas.height=n;
  const image=ctx.createImageData(n,n),pixels=image.data,depths=new Float32Array(n*n).fill(-Infinity);
  const coords=new Float32Array(vertices.length),color=new Float32Array(vertices.length);
  const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),mirror=view==='top'?1:-1;
  for(let i=0;i<vertices.length;i+=3){
   const x=vertices[i],y=vertices[i+1],z=vertices[i+2],d=si*x+co*z,depth=sp*y+cp*d,k=n/3/(1-depth/40);
   coords[i]=n/2-.5+mirror*(co*x-si*z)*k;coords[i+1]=n/2-.5-(cp*y-sp*d)*k;coords[i+2]=depth;
   const X=normals[i],Y=normals[i+1],Z=normals[i+2],D=si*X+co*Z;
   const u=mirror*(co*X-si*Z),v=cp*Y-sp*D,w=cp*D+sp*Y;
   const soft=Math.min(1,Math.max(0,(-.46*u+.69*v+.54*w+.41)/1.41));
   const fill=Math.max(0,.82*u+.34*v-.45*w),rim=Math.pow(1-Math.min(1,Math.abs(w)),2.9);
   const spec=14*Math.pow(Math.max(0,-.29*u+.5*v+.815*w),24);
   const base=((darkMode?74:98)+(darkMode?141:134)*soft+fill*55+spec)*ao[i/3];
   color[i]=base-6+rim*14;
   color[i+1]=base+rim*21;
   color[i+2]=base+9+rim*35
  }
  for(let t=0;t<indices.length;t+=3){
   const a=indices[t]*3,b=indices[t+1]*3,c=indices[t+2]*3;
   const ax=coords[a],ay=coords[a+1],bx=coords[b],by=coords[b+1],cx=coords[c],cy=coords[c+1];
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
   if(Math.abs(det)<1e-6)continue;
   const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(n-1,Math.max(ax,bx,cx));
   const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(n-1,Math.max(ay,by,cy));
   for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const u=((by-cy)*(i-cx)+(cx-bx)*(j-cy))/det,v=((cy-ay)*(i-cx)+(ax-cx)*(j-cy))/det,w=1-u-v;
    if(u<-.000001||v<-.000001||w<-.000001)continue;
    const z=u*coords[a+2]+v*coords[b+2]+w*coords[c+2],index=j*n+i;
    if(z<=depths[index])continue;
    depths[index]=z;
    for(let l=0;l<3;l++)pixels[index*4+l]=color[a+l]*u+color[b+l]*v+color[c+l]*w;
    pixels[index*4+3]=255
   }
  }
  ctx.putImageData(image,0,0);bust.key=key;bust.depths=depths
 }
 Object.assign(bust,{left:o.x-extent/2,top:o.y-extent/2,extent,n,factor:n/extent});
 g.save();g.shadowColor='#18203227';g.shadowBlur=12;g.shadowOffsetY=6;g.drawImage(canvas,o.x-extent/2,o.y-extent/2,extent,extent);g.restore()
}
// Depth is in room units, independent of canvas resolution and zoom.
function listenerDepth(x,y){
 const u=Math.floor((x-bust.left)*bust.factor),v=Math.floor((y-bust.top)*bust.factor);
 return u>=0&&v>=0&&u<bust.n&&v<bust.n?bust.depths[v*bust.n+u]:-Infinity
}
