'use strict';
// Sparse depth buffer in backing-store pixels. Positive z points to the
// camera. The listener, speakers, balls and overlays share this coordinate
// system. Empty tiles need neither a depth allocation nor a clipping path.
const Depth=(()=>{
 const B=32,SHIFT=5,MASK=B-1,empty=-Infinity;
 let stride=0,width=0,height=0,k=1,tiles=[],used=[],pool=[];
 function tile(tx,ty){
  const i=ty*stride+tx;
  let block=tiles[i];
  if(!block){
   block=pool.pop()||{z:new Float32Array(B*B)};
   block.z.fill(empty);block.max=empty;
   tiles[i]=block;used.push(i)
  }
  return block
 }
 function bounds(l,t,r,b){
  return [Math.max(0,Math.floor(l*k)),Math.max(0,Math.floor(t*k)),
   Math.min(width,Math.ceil(r*k)),Math.min(height,Math.ceil(b*k))]
 }
 const wires=[];
 function begin(ctx){
  wires.length=0;
  for(const i of used){pool.push(tiles[i]);tiles[i]=null}
  used.length=0;
  if(pool.length>512)pool.length=512;
  k=ctx.getTransform().a;width=ctx.canvas.width;height=ctx.canvas.height;
  stride=Math.ceil(width/B);
  const {left,top,extent,factor,n,depths}=headLayer;
  const [x0,y0,x1,y1]=bounds(left,top,left+extent,top+extent);
  const step=factor/k;
  for(let y=y0;y<y1;y++){
   const v=Math.floor((y+.5)*step-top*factor);if(v<0||v>=n)continue;
   let block=null,tx=-1;
   for(let x=x0;x<x1;x++){
    const u=Math.floor((x+.5)*step-left*factor);if(u<0||u>=n)continue;
    const z=depths[v*n+u];if(z===empty)continue;
    if((x>>SHIFT)!==tx){tx=x>>SHIFT;block=tile(tx,y>>SHIFT)}
    block.z[(y&MASK)*B+(x&MASK)]=z;
    if(z>block.max)block.max=z
   }
  }
 }
 function at(x,y){
  const i=Math.floor(x*k),j=Math.floor(y*k);
  if(i<0||j<0||i>=width||j>=height)return empty;
  return tiles[(j>>SHIFT)*stride+(i>>SHIFT)]?.z[(j&MASK)*B+(i&MASK)]??empty
 }
 function visible(q,r,x,y){
  const dx=(Math.floor(x*k)+.5)/k-q.x,dy=(Math.floor(y*k)+.5)/k-q.y;
  return q.depth+Math.sqrt(Math.max(0,r*r-dx*dx-dy*dy))/q.k+.00001>=at(x,y)
 }
 function rect(q,rx,ry=rx){return bounds(q.x-rx,q.y-ry,q.x+rx,q.y+ry)}
 function extent(pts,r=1){
  let x=Infinity,y=Infinity,l=-Infinity,b=-Infinity;
  for(const p of pts){x=Math.min(x,p.x);l=Math.max(l,p.x);y=Math.min(y,p.y);b=Math.max(b,p.y)}
  return bounds(x-r,y-r,l+r,b+r)
 }
 // The reciprocal distance (q.k) varies linearly across a projected line
 // or plane. Interpolate with that weight, never with screen distance alone.
 function line(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,n=1/(dx*dx+dy*dy||1);
  return (x,y)=>{
   const u=clamp(((x-a.x)*dx+(y-a.y)*dy)*n,0,1),v=b.k*u,w=a.k*(1-u);
   return (a.depth*w+b.depth*v)/(w+v)
  }
 }
 function plane(a,b,c){
  const x1=b.x-a.x,y1=b.y-a.y,x2=c.x-a.x,y2=c.y-a.y;
  const det=x1*y2-x2*y1;
  if(Math.abs(det)<1e-6)return line(a,b);
  const s=(b.k-a.k)/det,t=(c.k-a.k)/det,u=y2*s-y1*t,v=x1*t-x2*s;
  const d=(40-a.depth)*a.k;
  return (x,y)=>40-d/Math.max(.001,a.k+(x-a.x)*u+(y-a.y)*v)
 }
 // Convert only occluded scanline runs to holes. This retains vector
 // antialiasing, line dash phase and text shaping on the visible fragments.
 function mask(area,z,write=false){
  const [l,t,r,b]=area;
  if(r<=l||b<=t)return null;
  const fixed=typeof z==='number';
  let holes=null;
  for(let ty=t>>SHIFT;ty<=((b-1)>>SHIFT);ty++)for(let tx=l>>SHIFT;tx<=((r-1)>>SHIFT);tx++){
   let block=tiles[ty*stride+tx];
   if(!write&&(!block||fixed&&block.max<=z))continue;
   const x0=Math.max(l,tx*B),x1=Math.min(r,(tx+1)*B),y0=Math.max(t,ty*B),y1=Math.min(b,(ty+1)*B);
   for(let y=y0;y<y1;y++){
    const py=(y+.5)/k,off=(y&MASK)*B;
    let start=-1;
    for(let x=x0;x<x1;x++){
     const d=fixed?z:z((x+.5)/k,py),i=off+(x&MASK);
     const hidden=block&&block.z[i]>d+.00001;
     if(hidden){if(start<0)start=x}
     else{
      if(start>=0){holes.rect(start/k,y/k,(x-start)/k,1/k);start=-1}
      if(write&&Number.isFinite(d)){
       if(!block)block=tile(tx,ty);
       block.z[i]=d;if(d>block.max)block.max=d
      }
     }
     if(start>=0&&!holes){holes=new Path2D();holes.rect(0,0,width/k,height/k)}
    }
    if(start>=0)holes.rect(start/k,y/k,(x1-start)/k,1/k)
   }
  }
  return holes
 }
 function apply(ctx,holes){if(holes)ctx.clip(holes,'evenodd')}
 function segment(ctx,a,b,r){
  apply(ctx,mask(extent([a,b],r),line(a,b)))
 }
 function surface(ctx,pts,solid=false){
  const z=plane(pts[0],pts[1],pts[2]);
  if(!solid){apply(ctx,mask(extent(pts),z));return}
  const edges=pts.map((a,i)=>{
   const b=pts[(i+1)%pts.length];
   return [a.x,a.y,b.x-a.x,b.y-a.y]
  });
  apply(ctx,mask(extent(pts),(x,y)=>{
   let pos=false,neg=false;
   for(const [x0,y0,u,v] of edges){
    const cross=u*(y-y0)-v*(x-x0);
    if(cross>0)pos=true;if(cross<0)neg=true;
    if(pos&&neg)return NaN
   }
   return z(x,y)
  },true))
 }
 function orb(ctx,q,r){
  let seen=false;
  const holes=mask(rect(q,r*1.5),(x,y)=>{
   const v=r*r-(x-q.x)**2-(y-q.y)**2;
   if(v<0)return NaN;
   const d=q.depth+Math.sqrt(v)/q.k;
   if(!seen&&d>=at(x,y))seen=true;
   return d
  },true);
  if(!seen)return false;
  apply(ctx,holes);
  // The halo is translucent. It can be clipped but must not write depth.
  const halo=mask(rect(q,r*1.5),(x,y)=>(x-q.x)**2+(y-q.y)**2>r*r?q.depth:Infinity);
  apply(ctx,halo);return true
 }
 // Clip to the projected endpoint silhouettes before doing the depth
 // test. Reconstruct homogeneous coordinates at both new endpoints.
 function trim(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  const start=a.radius||0,end=b.radius||0;
  if(length<=start+end)return null;
  function point(t){
   const u=a.k*(1-t),v=b.k*t;
   return {x:a.x+t*dx,y:a.y+t*dy,k:u+v,depth:(a.depth*u+b.depth*v)/(u+v)}
  }
  return [start?point(start/length):a,end?point(1-end/length):b]
 }
 // Guide fragments have their own depth. They must occlude the selection
 // shell without making a wire an opaque picking surface.
 function wire(a,b,width){
  const dx=b.x-a.x,dy=b.y-a.y;
  wires.push({a,b,dx,dy,inv:1/(dx*dx+dy*dy||1),r:width*.5})
 }
 const patch=document.createElement('canvas'),ink=patch.getContext('2d');
 const stroke=1.55;
 function shell(q,objects){
  const radius=q.radius+4.3,span=radius*1.07+stroke+1;
  const [l,t,r,b]=rect(q,span),w=r-l,h=b-t;
  if(w<1||h<1)return null;
  const image=ink.createImageData(w,h),data=image.data;
  const nearby=objects.filter(o=>o!==q&&(o.x-q.x)**2+(o.y-q.y)**2<(span+o.radius)**2);
  const guides=wires.filter(({a,dx,dy,inv,r})=>{
   const u=clamp(((q.x-a.x)*dx+(q.y-a.y)*dy)*inv,0,1);
   return (q.x-a.x-dx*u)**2+(q.y-a.y-dy*u)**2<(span+r)**2
  });
  // Cache only rays inside the largest swept band. The actual radius,
  // surface depth and antialias coverage change during the selection pulse.
  const samples=[],lo=radius*.9-stroke*.5-1/k,hi=radius*1.07+stroke*.5+1/k;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(l+i+.5)/k,y=(t+j+.5)/k,rr=(x-q.x)**2+(y-q.y)**2;
   if(rr<lo*lo||rr>hi*hi)continue;
   const solid=at(x,y);
   if(solid>q.depth)continue;
   // Preserve adjacent white silhouettes as well as the z test. A
   // decorative mark must never be mistaken for part of another source.
   if(solid!==empty&&nearby.some(o=>(o.x-x)**2+(o.y-y)**2<=o.radius**2))continue;
   const index=4*(j*w+i);
   data[index+1]=134;data[index+2]=255;
   let z=empty,cover=0;
   for(const {a,b,dx,dy,inv,r} of guides){
    const u=clamp(((x-a.x)*dx+(y-a.y)*dy)*inv,0,1);
    const d=Math.hypot(x-a.x-u*dx,y-a.y-u*dy);
    if(d>r+1/k)continue;
    const s=a.k*(1-u),v=b.k*u,depth=(a.depth*s+b.depth*v)/(s+v);
    if(depth>z){z=depth;cover=clamp(.5+(r-d)*k,0,1)}
   }
   samples.push(index,Math.sqrt(rr),z,cover,solid)
  }
  return {q,l,t,w,h,radius,image,samples:new Float32Array(samples)}
 }
 function drawShell(ctx,mesh,scale){
  const {q,l,t,w,h,radius,image,samples}=mesh;
  const mid=radius*scale,outer=mid+stroke*.5;
  // The selection is a thin band of the back hemisphere of a concentric
  // sphere. Evaluate each ray's z separately, including during the pulse.
  for(let i=0;i<samples.length;i+=5){
   const d=samples[i+1],z=q.depth-Math.sqrt(Math.max(0,outer*outer-d*d))/q.k;
   const coverage=clamp(.5+(stroke*.5-Math.abs(d-mid))*k,0,1);
   image.data[samples[i]+3]=samples[i+4]>z?0:255*coverage*(samples[i+2]>z?1-samples[i+3]:1)
  }
  if(patch.width<w)patch.width=w;
  if(patch.height<h)patch.height=h;
  ink.putImageData(image,0,0);
  ctx.save();ctx.resetTransform();ctx.drawImage(patch,0,0,w,h,l,t,w,h);ctx.restore()
 }
 return Object.freeze({begin,at,visible,rect,extent,line,plane,mask,apply,segment,surface,orb,trim,wire,shell,drawShell})
})();
