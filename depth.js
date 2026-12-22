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
 function begin(ctx){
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
 function mask(area,z,write=false,strip=null){
  const [l,t,r,b]=area;
  if(r<=l||b<=t)return null;
  const fixed=typeof z==='number';
  let holes=null;
  for(let ty=t>>SHIFT;ty<=((b-1)>>SHIFT);ty++)for(let tx=l>>SHIFT;tx<=((r-1)>>SHIFT);tx++){
   let block=tiles[ty*stride+tx];
   if(!write&&(!block||fixed&&block.max<=z))continue;
   if(strip){
    const cx=tx*B+B/2,cy=ty*B+B/2;
    if(Math.abs(strip.u*cx+strip.v*cy+strip.c)>strip.half)continue
   }
   const left=Math.max(l,tx*B),right=Math.min(r,(tx+1)*B),y0=Math.max(t,ty*B),y1=Math.min(b,(ty+1)*B);
   for(let y=y0;y<y1;y++){
    const py=(y+.5)/k,off=(y&MASK)*B;
    let start=-1,x0=left,x1=right;
    if(strip&&strip.u){
     const center=-(strip.v*(y+.5)+strip.c)/strip.u;
     x0=Math.max(left,Math.floor(center-strip.q));x1=Math.min(right,Math.ceil(center+strip.q))
    }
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
     if(start>=0&&!holes){holes=new Path2D();holes.rect((l-2)/k,(t-2)/k,(r-l+4)/k,(b-t+4)/k)}
    }
    if(start>=0)holes.rect(start/k,y/k,(x1-start)/k,1/k)
   }
  }
  return holes
 }
 function apply(ctx,holes){if(holes)ctx.clip(holes,'evenodd')}
 function segment(ctx,a,b,r){
  const u=a.y-b.y,v=b.x-a.x,c=-k*(u*a.x+v*a.y);
  const norm=Math.hypot(u,v)*(r*k+1);
  apply(ctx,mask(extent([a,b],r),line(a,b),false,{
   u,v,c,half:norm+(Math.abs(u)+Math.abs(v))*B/2,q:norm/Math.abs(u)
  }))
 }
 function surface(ctx,pts,solid=false){
  const z=plane(pts[0],pts[1],pts[2]);
  if(!solid){apply(ctx,mask(extent(pts),z));return}
  // A speaker face is convex. Intersect the scanline with its edges
  // once, then only touch the interior pixels in each depth tile.
  const [l,t,r,b]=extent(pts);
  if(l>=r||t>=b)return;
  let holes=null;
  for(let y=t;y<b;y++){
   const py=(y+.5)/k,off=(y&MASK)*B;
   let lo=Infinity,hi=-Infinity;
   for(let i=0;i<pts.length;i++){
    const a=pts[i],d=pts[(i+1)%pts.length];
    if((a.y>py)===(d.y>py))continue;
    const x=(a.x+(d.x-a.x)*(py-a.y)/(d.y-a.y))*k;
    lo=Math.min(lo,x);hi=Math.max(hi,x)
   }
   const end=Math.min(r,Math.ceil(hi-.5));
   let x=Math.max(l,Math.ceil(lo-.5)),start=-1;
   while(x<end){
    const block=tile(x>>SHIFT,y>>SHIFT),stop=Math.min(end,((x>>SHIFT)+1)*B);
    for(;x<stop;x++){
     const depth=z((x+.5)/k,py),index=off+(x&MASK);
     if(block.z[index]>depth+.00001){
      if(!holes){
       holes=new Path2D();holes.rect((l-2)/k,(t-2)/k,(r-l+4)/k,(b-t+4)/k)
      }
      if(start<0)start=x
     }else{
      if(start>=0){holes.rect(start/k,y/k,(x-start)/k,1/k);start=-1}
      block.z[index]=depth;if(depth>block.max)block.max=depth
     }
    }
   }
   if(start>=0)holes.rect(start/k,y/k,(end-start)/k,1/k)
  }
  apply(ctx,holes)
 }
 // Cut vector strokes into visible runs. Visit only tiles touched by
 // the centreline, then sample the depth of a run at physical pixel pitch.
 // Dashed or wide joins still use segment() for exact stroke contours.
 function trace(ctx,a,b){
  const ax=a.x*k,ay=a.y*k,dx=(b.x-a.x)*k,dy=(b.y-a.y)*k;
  const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));
  if(!n)return;
  const sx=dx/n,sy=dy/n,d0=a.k*a.depth,dd=(b.k*b.depth-d0)/n,dk=(b.k-a.k)/n;
  let i=0,visible=true;
  ctx.moveTo(a.x,a.y);
  while(i<=n){
   const x=Math.floor(ax+i*sx),y=Math.floor(ay+i*sy);
   const tx=x>>SHIFT,ty=y>>SHIFT;
   const block=x<0||y<0||x>=width||y>=height?null:tiles[ty*stride+tx];
   const skip=!block||block.max<=Math.min(a.depth,b.depth);
   const show=skip||block.z[(y&MASK)*B+(x&MASK)]*(a.k+i*dk)<=d0+i*dd+.0001;
   if(show!==visible){
    const t=Math.max(i-.5,0);
    if(show)ctx.moveTo((ax+t*sx)/k,(ay+t*sy)/k);
    else ctx.lineTo((ax+t*sx)/k,(ay+t*sy)/k);
    visible=show
   }
   if(skip){
    const endX=sx?((tx+Number(sx>0))*B-ax)/sx:Infinity;
    const endY=sy?((ty+Number(sy>0))*B-ay)/sy:Infinity;
    i=Math.max(i+1,Math.ceil(Math.min(endX,endY)))
   }else i++
  }
  if(visible)ctx.lineTo(b.x,b.y)
 }
 function orb(ctx,q,r){
  // One pass covers the opaque sphere and its translucent glow. Only
  // the solid region writes depth. Later letters test the finished field.
  const [l,t,right,bottom]=rect(q,r*1.5),r2=r*r;
  let seen=false,holes=null;
  for(let ty=t>>SHIFT;ty<=((bottom-1)>>SHIFT);ty++)for(let tx=l>>SHIFT;tx<=((right-1)>>SHIFT);tx++){
   let block=tiles[ty*stride+tx];
   const x0=Math.max(l,tx*B),x1=Math.min(right,(tx+1)*B);
   const y0=Math.max(t,ty*B),y1=Math.min(bottom,(ty+1)*B);
   for(let y=y0;y<y1;y++){
    const row=r2-((y+.5)/k-q.y)**2,off=(y&MASK)*B;
    if(row<0&&!block)continue;
    let start=-1;
    for(let x=x0;x<x1;x++){
     const v=row-((x+.5)/k-q.x)**2,id=off+(x&MASK);
     const d=v>=0?q.depth+Math.sqrt(v)/q.k:q.depth;
     if(block&&block.z[id]>d+.00001){
      if(!holes){
       holes=new Path2D();
       holes.rect((l-2)/k,(t-2)/k,(right-l+4)/k,(bottom-t+4)/k)
      }
      if(start<0)start=x;
      continue
     }
     if(start>=0){holes.rect(start/k,y/k,(x-start)/k,1/k);start=-1}
     if(v<0)continue;
     seen=true;if(!block)block=tile(tx,ty);
     block.z[id]=d;if(d>block.max)block.max=d
    }
    if(start>=0)holes.rect(start/k,y/k,(x1-start)/k,1/k)
   }
  }
  if(seen)apply(ctx,holes);
  return seen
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
 return Object.freeze({begin,at,visible,rect,extent,line,plane,mask,apply,segment,trace,surface,orb,trim})
})();
