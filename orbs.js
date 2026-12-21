'use strict';
// Soft white diffuse material. The opaque core and the low-energy exterior
// glow are drawn separately so background details cannot show through a ball.
const whiteObjects=[false,true].map(dark=>{
 const sprite=document.createElement('canvas'),n=160,R=54;
 sprite.width=sprite.height=n;
 const ctx=sprite.getContext('2d'),im=ctx.createImageData(n,n),rgb=im.data;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x-n/2+.5)/R,v=(y-n/2+.5)/R,r=Math.hypot(u,v);
  const z=Math.sqrt(Math.max(0,1-r*r)),i=(y*n+x)*4;
  const lit=clamp(.5+(-.31*u-.67*v+.675*z)*.5,0,1);
  const shade=r<=1?26*(1-lit)**1.36:0;
  rgb[i]=255-shade;rgb[i+1]=255-shade*.95;rgb[i+2]=255-shade*.83;
  if(r>1){
   const glow=(dark?82:57)*Math.exp(-((r-1)**2)/.063);
   const shadow=dark?0:(23+54*Math.max(0,v))*Math.exp(-((r-1)**2)/.048);
   rgb[i]=(glow*255+shadow*26)/(glow+shadow);
   rgb[i+1]=(glow*255+shadow*42)/(glow+shadow);
   rgb[i+2]=(glow*255+shadow*69)/(glow+shadow);
   rgb[i+3]=glow+shadow
  }else rgb[i+3]=255
 }
 ctx.putImageData(im,0,0);return sprite
});
function paintOrb(q,r){
 const w=r*160/54;
 g.drawImage(whiteObjects[+darkMode],q.x-w/2,q.y-w/2,w,w)
}

// Badges and selection rings use a single clock on the transparent overlay.
// A change of collision slot animates only the offset from the pivot, so a
// normal orbit or zoom tracks the source without adding camera lag.
const selectionRings=(()=>{
 const canvas=document.getElementById('rings'),c=canvas.getContext('2d');
 const starts=new Map(),states=new Map(),{timings:T,reduced}=Motion;
 let frame=0,rings=[],tags=[],w=0,h=0,pulsing=false;
 function elapsed(s,now){
  const state=starts.get(s);
  if(reduced.matches||!state)return T.pulse;
  if(!state.peaked&&now-state.start>=90){state.start=now-90;state.peaked=true}
  return Math.max(0,now-state.start)
 }
 function tone(b,t){return Motion.lerp(b.from,b.to,Motion.tone(t-b.tintAt))}
 const displacement=(b,t)=>Motion.shift(b.dx,b.dy,t-b.moveAt);
 function bind(target,t){
  const {s,active,slot,side,q,x,y}=target;
  let b=states.get(s);
  if(!b){
   b={from:0,to:+active,tintAt:t,moveAt:-Infinity,dx:0,dy:0};
   states.set(s,b)
  }else{
   if(b.to!==+active){b.from=tone(b,t);b.to=+active;b.tintAt=t}
   if(b.slot!==slot||b.side!==side){
    const old=displacement(b,t);
    b.dx=b.x-x+old.x;b.dy=b.y-y+old.y;
    if(b.side===side){b.dx+=q.x-b.q.x;b.dy+=q.y-b.q.y}
    b.moveAt=t
   }
  }
  return Object.assign(b,target)
 }
 function tick(now){
  frame=0;let moving=false;
  c.clearRect(0,0,w,h);
  for(const {q,clip} of rings){
   const ms=elapsed(q.s,now);
   if(ms<T.pulse)moving=true;
   c.save();Depth.apply(c,clip);
   c.globalAlpha=Math.min(.4+ms/100,1)*(audible(q.s)?1:.57);
   c.beginPath();c.arc(q.x,q.y,(q.radius+4.3)*Motion.pulseScale(ms,.9),0,Math.PI*2);
   c.strokeStyle='#0086ff';c.lineWidth=1.55;c.stroke();c.restore()
  }
  for(const b of tags){
   const u=displacement(b,now),x=b.x+u.x,y=b.y+u.y;
   const ms=elapsed(b.s,now),scale=Motion.pulseScale(ms),color=tone(b,now);
   if(u.moving||ms<T.pulse||color!==b.to&&!reduced.matches)moving=true;
   c.save();
   const clip=Depth.mask(Depth.rect({x,y},30,24),b.q.depth);
   Depth.apply(c,clip);
   c.translate(x,y);c.scale(scale*u.sx,scale*u.sy);c.translate(-x,-y);
   badge(c,x,y,b.label,color,b.compact);
   c.restore()
  }
  if(moving)frame=requestAnimationFrame(tick);
  else if(pulsing&&typeof Optics!=='undefined')Optics.schedule(true);
  pulsing=moving
 }
 function update(objects,targets){
  if(frame)cancelAnimationFrame(frame);
  const now=performance.now();
  for(const s of starts.keys())if(!selected.has(s))starts.delete(s);
  for(const s of selected)if(!starts.has(s))starts.set(s,{start:now,peaked:false});
  const visible=new Set(targets.map(b=>b.s));
  for(const s of states.keys())if(!visible.has(s))states.delete(s);
  [,w,h]=sizeCanvas(canvas);rings=[];
  for(const q of objects){
   if(!selected.has(q.s))continue;
   const clip=Depth.mask(Depth.rect(q,q.radius+9),q.depth);
   rings.push({q,clip})
  }
  tags=targets.map(target=>bind(target,now));
  tick(now)
 }
 return {update,repeat:s=>starts.set(s,{start:performance.now(),peaked:false})}
})();
function drawDrop(q,base,tint){
 g.save();Depth.segment(g,q,base,2);g.setLineDash([2.4,3.7]);
 path([q,base],null,tint+'98',.87,false);g.restore();
 billboard(base,base.x,base.y,6,6,()=>{
  g.strokeStyle=tint;g.lineWidth=.87;g.beginPath();
  g.ellipse(base.x,base.y,3.7,1.1+Math.abs(Math.sin(pitch))*2.4,0,0,pi*2);g.stroke()
 })
}
