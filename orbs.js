'use strict';
// Keep screen interpolation separate from mix parameters. Positions stay
// continuous in room space, even across the -180/180 azimuth boundary.
const sourceMotion=(()=>{
 const live=new WeakMap(),blue=[0,134,255];
 function follow(s,t,k){
  const active=+selected.has(s);
  const points=sides(s).map(side=>scenePos(s,side));
  let state=live.get(s);
  if(!state){
   state={points,t,from:active,to:active,at:t-Motion.timings.tint};
   live.set(s,state)
  }
  if(state.to!==active){
   state.from=Motion.lerp(state.from,state.to,Motion.tone(t-state.at));
   state.to=active;state.at=t
  }
  const mix=Motion.lerp(state.from,state.to,Motion.tone(t-state.at));
  const dt=clamp(t-state.t,1,34);
  // A short, frame-rate independent response follows the same motion as
  // the sliders. Finish within a fraction of one physical display pixel.
  const a=Motion.reduced.matches?1:-Math.expm1(-dt/Motion.timings.follow);
  let moving=false;
  for(let i=0;i<points.length;i++){
   const b=state.points[i],target=points[i];
   for(let j=0;j<3;j++){
    const gap=target[j]-b[j];
    if(Math.abs(gap)*k<.028||a===1)b[j]=target[j];
    else{b[j]+=a*gap;moving=true}
   }
  }
  state.t=t;state.mix=mix;state.moving=moving||mix!==active;
  return state
 }
 function color(mix){
  const base=darkMode?[227,229,235]:[60,68,79];
  return '#'+base.map((v,i)=>Math.round(Motion.lerp(v,blue[i],mix)).toString(16).padStart(2,'0')).join('')
 }
 return {follow,color,point(s,i,side){return live.get(s)?.points[i]||scenePos(s,side)}}
})();
 
// The two diffuse materials use identical geometry and halo falloff. Cache
// the texture at rest, and blend only its small footprint during selection.
const orbMaterials=[false,true].map(dark=>[false,true].map(selected=>{
 const sprite=document.createElement('canvas'),n=128,R=44;
 sprite.width=sprite.height=n;
 const ctx=sprite.getContext('2d'),im=ctx.createImageData(n,n),rgb=im.data;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x-n/2+.5)/R,v=(y-n/2+.5)/R,r=Math.sqrt(u*u+v*v);
  const z=Math.sqrt(Math.max(0,1-r*r)),i=(y*n+x)*4;
  const lit=clamp(.5+(-.31*u-.67*v+.675*z)*.5,0,1);
  const shade=26*(1-lit)**1.36;
  if(r<=1){
   if(selected){
    rgb[i]=39*lit**10;rgb[i+1]=134-shade*1.1+15*lit**7;rgb[i+2]=255-shade;
   }else{
    rgb[i]=255-shade;rgb[i+1]=255-shade*.95;rgb[i+2]=255-shade*.83
   }
   rgb[i+3]=255
  }else{
   const glow=(dark?82:57)*Math.exp(-((r-1)**2)/.063);
   const shadow=dark?0:(23+54*Math.max(0,v))*Math.exp(-((r-1)**2)/.048);
   const sum=glow+shadow;
   rgb[i]=(glow*(selected?0:255)+shadow*26)/sum;
   rgb[i+1]=(glow*(selected?134:255)+shadow*42)/sum;
   rgb[i+2]=(glow*255+shadow*69)/sum;rgb[i+3]=sum
  }
 }
 ctx.putImageData(im,0,0);return sprite
}));
const blendOrb=document.createElement('canvas');
blendOrb.width=blendOrb.height=128;
const orbCtx=blendOrb.getContext('2d');
function paintOrb(q,r,mix){
 const w=r*128/44,colors=orbMaterials[+darkMode];
 let img=colors[mix===1?1:0];
 if(mix>0&&mix<1){
  orbCtx.globalCompositeOperation='copy';orbCtx.globalAlpha=1-mix;orbCtx.drawImage(colors[0],0,0);
  orbCtx.globalCompositeOperation='lighter';orbCtx.globalAlpha=mix;orbCtx.drawImage(colors[1],0,0);
  img=blendOrb
 }
 g.drawImage(img,q.x-w/2,q.y-w/2,w,w)
}
 
// Keep both glyphs at narrow widths. Move the ink toward the free half
// of each sphere as their projected silhouettes merge. At coincident
// positions the two channels share a compact LR mark.
function channelLetters(qs,mix,s){
 const [l,r]=qs;
 if(!l.seen&&!r.seen)return;
 const dx=r.x-l.x,dy=r.y-l.y,d=Math.hypot(dx,dy);
 const radius=Math.min(l.radius,r.radius);
 const size=clamp(radius*.91,8,12),tight=1-Motion.smooth((d-.3*size)/(size*1.22));
 const fontSize=Motion.lerp(size,Math.min(size,Math.max(6,radius*.91)),tight);
 const offset=Math.max(0,(fontSize*.88-d)*.5);
 let ux=d>.01?dx/d:1,uy=d>.01?dy/d:0;
 if(d<.6){ux=1;uy=0}
 const v=Math.round(255*mix);
 const color='rgb('+v+','+v+','+v+')';
 const alpha=audible(s)?1:.54;
 g.save();g.textAlign='center';g.textBaseline='alphabetic';
 g.fillStyle=color;g.font='700 '+fontSize+'px '+roomFont;
 const half=fontSize*.363;
 for(let j=0;j<2;j++){
  const q=qs[j],other=qs[1-j],dir=j?1:-1;
  if(!q.seen&&d>other.radius)continue;
  const x=q.x+dir*ux*offset,y=q.y+dir*uy*offset;
  // A partner may cover the original centre. The label then belongs
  // on the nearer surface of this pair, still behind unrelated solids.
  function front(px,py){
   let depth=-Infinity;
   for(const p of qs){
    const z=p.radius*p.radius-(px-p.x)**2-(py-p.y)**2;
    if(z>=0)depth=Math.max(depth,p.depth+Math.sqrt(z)/p.k)
   }
   return depth
  }
  g.save();g.globalAlpha=alpha;
  Depth.apply(g,Depth.mask(Depth.rect({x,y},fontSize*.52,fontSize*.53),front));
  g.fillText(j?'R':'L',x,y+half);g.restore()
 }
 g.restore()
}
 
// Number badges keep their own pulse and position animation.
// A change of collision slot animates only the offset from the pivot, so a
// normal orbit or zoom tracks the source without adding camera lag.
const objectBadges=(()=>{
 const canvas=document.getElementById('badges'),c=canvas.getContext('2d',{willReadFrequently:true});
 const starts=new Map(),states=new Map(),{timings:T,reduced}=Motion;
 let frame=0,tags=[],w=0,h=0,pulsing=false;
 function elapsed(s,now){
  const state=starts.get(s);
  if(reduced.matches||!state)return T.pulse;
  if(!state.peaked&&now-state.start>=90){state.start=now-90;state.peaked=true}
  return Math.max(0,now-state.start)
 }
 function tone(b,t){return Motion.lerp(b.from,b.to,Motion.tone(t-b.tintAt))}
 const displacement=(b,t)=>Motion.shift(b.dx,b.dy,t-b.moveAt);
 // Use the projected listener alone here. The shared Z field already
 // contains the object itself. A 3D clearance check also works in plan view
 // where a source can cross the head without moving on the screen at all.
 function visibility(q,x,y){
  const z=q.depth,k=q.k,band=clamp(k*.19,7,15),r=q.radius;
  let gap=band;
  function probe(X,Y,A,B,circle){
   const dx=X-headLayer.left,dy=Y-headLayer.top;
   if(dx<-A-gap||dy<-B-gap||dx>headLayer.extent+A+gap||dy>headLayer.extent+B+gap)return;
   const u=A+gap,v=B+gap;
   for(let i=-v;i<=v&&gap>0;i+=2)for(let j=-u;j<=u;j+=2){
    const h=listenerDepth(X+j,Y+i);if(h===-Infinity)continue;
    const dz=Math.max(0,z-h)*k;
    const d=circle?Math.sqrt(i*i+j*j+dz*dz)-r:
     Math.hypot(Math.max(0,Math.abs(j)-A),Math.max(0,Math.abs(i)-B),dz);
    if(d<gap)gap=d;
    if(gap<=0)break
   }
  }
  if(!headLayer.n)return 1;
  probe(q.x,q.y,r,r,true);
  if(gap>0)probe(x,y,15,10,false);
  return Motion.smooth(gap/band)
 }
 // Draw the glass and number together before fading them. Otherwise the
 // refractive passes would each accumulate a separate partial opacity.
 const fadeTile=document.createElement('canvas'),layer=fadeTile.getContext('2d');
 fadeTile.width=112;fadeTile.height=92;
 function paint(b,x,y,color,alpha){
  if(alpha>=1){badge(c,x,y,b.label,color,b.compact);return}
  layer.setTransform(2,0,0,2,56-x*2,46-y*2);
  layer.clearRect(x-28,y-23,56,46);badge(layer,x,y,b.label,color,b.compact);
  c.globalAlpha=alpha;c.drawImage(fadeTile,x-28,y-23,56,46)
 }
 function fade(b,to,now){
  if(reduced.matches||b.alpha===undefined){b.alpha=b.goal=to;b.fadeAt=-Infinity}
  if(b.alpha!==b.goal){
   const progress=(now-b.fadeAt)/b.duration;
   b.alpha=progress>=1?b.goal:Motion.lerp(b.startAlpha,b.goal,Motion.smooth(progress))
  }
  if(b.goal!==to){
   // Successive pointer moves may change the target on every frame.
   // Keep the same clock while an approach is in progress.
   if(b.alpha===b.goal||(b.goal-b.alpha)*(to-b.alpha)<=0){
    b.startAlpha=b.alpha;b.fadeAt=now;
    b.duration=to<b.alpha?T.occlude:T.emerge
   }
   b.goal=to
  }
  return b.alpha
 }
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
  b.lost=false;
  return Object.assign(b,target)
 }
 function tick(now){
  frame=0;let moving=false;
  c.clearRect(0,0,w,h);
  for(const b of tags){
   const u=displacement(b,now),x=b.x+u.x,y=b.y+u.y;
   const ms=elapsed(b.s,now),scale=Motion.pulseScale(ms),color=tone(b,now);
   const goal=b.lost?0:visibility(b.q,x,y);
   const alpha=fade(b,goal,now);
   if(u.moving||ms<T.pulse||color!==b.to&&!reduced.matches||alpha!==goal)moving=true;
   if(!alpha)continue;
   c.save();
   const clip=Depth.mask(Depth.rect({x,y},30,24),b.q.depth);
   Depth.apply(c,clip);
   c.translate(x,y);c.scale(scale*u.sx,scale*u.sy);c.translate(-x,-y);
   paint(b,x,y,color,alpha);
   c.restore()
  }
  if(moving)frame=requestAnimationFrame(tick);
  else if(pulsing&&typeof Optics!=='undefined')Optics.schedule(true);
  pulsing=moving
 }
 function update(targets,now){
  if(frame)cancelAnimationFrame(frame);
  for(const s of starts.keys())if(!selected.has(s))starts.delete(s);
  for(const s of selected)if(!starts.has(s))starts.set(s,{start:now,peaked:false});
  const visible=new Set(targets.map(b=>b.s));
  const tails=[];
  for(const [s,b] of states)if(!visible.has(s)){
   if(!stems.includes(s)){states.delete(s);continue}
   // A very fast drag can cross the entire silhouette between two frames.
   // Finish fading the last visible badge instead of dropping its state.
   b.lost=true;
   if(b.alpha>0)tails.push(b)
  }
  [,w,h]=sizeCanvas(canvas,false);
  tags=targets.map(target=>bind(target,now)).concat(tails);
  tick(now)
 }
 return {update,repeat:s=>starts.set(s,{start:performance.now(),peaked:false})}
})();
function drawDrop(q,base,tint){
 const drop=Depth.trim(q,base);
 if(drop){
  g.save();Depth.segment(g,drop[0],base,2);g.setLineDash([2.4,3.7]);
  path(drop,null,tint+'98',.87,false);g.restore()
 }
 billboard(base,base.x,base.y,6,6,()=>{
  g.strokeStyle=tint;g.lineWidth=.87;g.beginPath();
  g.ellipse(base.x,base.y,3.7,1.1+Math.abs(Math.sin(pitch))*2.4,0,0,pi*2);g.stroke()
 })
}
