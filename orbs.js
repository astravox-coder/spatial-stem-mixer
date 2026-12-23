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
 const states=new Map(),{timings:T,reduced}=Motion;
 let frame=0,w=0,h=0;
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
 // Move from the sphere toward the chosen slot. When a selection changes
 // in single mode, finish the outgoing badge before revealing the next.
 function appearance(b,t){
  const age=t-b.born;
  if(reduced.matches)return {alpha:b.exit?0:1,scale:1,moving:false};
  if(b.exit){
   const u=Motion.tone(t-b.exit.at,T.badgeOut);
   return {alpha:b.exit.alpha*(1-u),scale:Motion.lerp(b.exit.scale,.58,u),moving:u<1}
  }
  return {alpha:Motion.tone(age,T.badgeIn),scale:Motion.pulseScale(age,b.start),moving:age<T.pulse}
 }
 function bind(target,t,delay){
  const {s,slot,side,q,x,y}=target;
  let b=states.get(s);
  if(!b){
   b={born:t+delay,start:.66,moveAt:-Infinity,dx:0,dy:0};
   states.set(s,b)
  }else{
   if(b.exit){
    const a=appearance(b,t);
    b.start=a.scale;b.born=t-Math.min(1,a.alpha)*T.badgeIn;b.exit=null
   }
   if(b.slot!==slot||b.side!==side){
    const old=displacement(b,t);
    b.dx=b.x-x+old.x;b.dy=b.y-y+old.y;
    if(b.side===side){b.dx+=q.x-b.q.x;b.dy+=q.y-b.q.y}
    b.moveAt=t
   }
  }
  b.lost=false;
  Object.assign(b,target)
 }
 function tick(now){
  const isolated=!!frame;frame=0;
  let moving=false;
  c.clearRect(0,0,w,h);
  for(const [s,b] of states){
   const a=appearance(b,now);
   if(b.exit&&!a.moving){states.delete(s);continue}
   const u=displacement(b,now);
   const travel=.29*(1-a.alpha);
   const x=b.x+u.x+(b.q.x-b.x)*travel,y=b.y+u.y+(b.q.y-b.y)*travel;
   const goal=b.lost?0:visibility(b.q,x,y);
   const alpha=fade(b,goal,now);
   if(u.moving||a.moving||alpha!==goal)moving=true;
   if(!a.alpha||!alpha)continue;
   c.save();
   Depth.apply(c,Depth.mask(Depth.rect({x,y},28,22),b.q.depth));
   c.globalAlpha=a.alpha*alpha;
   c.translate(x,y);c.scale(a.scale*u.sx,a.scale*u.sy);
   badge(c,0,0,b.label);c.restore()
  }
  if(moving)frame=requestAnimationFrame(tick);
  if(isolated&&!queued)Optics.flush()
 }
 function update(targets,now){
  if(frame){cancelAnimationFrame(frame);frame=0}
  const present=new Set(targets.map(b=>b.s));
  let delay=0,keep=null;
  // Leaving multi-selection can retire several labels at once. Allow
  // at most one outgoing label, and prefer a visible current selection.
  if(!multi)for(const [s,b] of states){
   if(!stems.includes(s)||!b.alpha||!appearance(b,now).alpha)continue;
   if(selected.has(s)){keep=s;break}
   if(!keep)keep=s
  }
  for(const [s,b] of states){
   if(!stems.includes(s)){states.delete(s);continue}
   if(selected.has(s)){b.lost=!present.has(s);continue}
   if(!multi&&s!==keep){states.delete(s);continue}
   if(!b.exit){
    const a=appearance(b,now);
    if(!a.alpha||!b.alpha||reduced.matches){states.delete(s);continue}
    b.exit={at:now,alpha:a.alpha,scale:a.scale}
   }
   if(!multi)delay=Math.max(delay,b.exit.at+T.badgeOut-now)
  }
  [,w,h]=sizeCanvas(canvas,false);
  for(const target of targets)bind(target,now,delay);
  tick(now)
 }
 return {update}
})();
function drawFootprint(base,tint){
 billboard(base,base.x,base.y,6,6,()=>{
  g.strokeStyle=tint;g.lineWidth=.87;g.beginPath();
  g.ellipse(base.x,base.y,3.7,1.1+Math.abs(Math.sin(pitch))*2.4,0,0,pi*2);g.stroke()
 })
}

// A transverse intensity profile gives the connector its own soft glow.
// Colour and opacity track the same continuous selection as both spheres.
function drawStereoLink(link,mix,audible){
 const [a,b]=link,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 if(!length)return;
 const width=4.4,px=-dy*width/length,py=dx*width/length;
 const glow=g.createLinearGradient(a.x-px,a.y-py,a.x+px,a.y+py);
 const rgb=[Math.round(255*(1-mix)),Math.round(255-121*mix),255].join(',');
 const profile=[[0,0],[.15,.055],[.30,.21],[.394,.46],[.423,.98],[.5,1]];
 for(const [u,k] of profile){
  const color='rgba('+rgb+','+k+')';
  glow.addColorStop(u,color);if(u<.5)glow.addColorStop(1-u,color)
 }
 g.save();g.globalAlpha=audible?1:.54;
 Depth.segment(g,a,b,width+1);path(link,null,glow,width*2,false);g.restore()
}
