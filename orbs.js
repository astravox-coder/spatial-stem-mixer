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
 
// The two diffuse materials use identical geometry. Cache
// the texture at rest, and blend only its small footprint during selection.
const orbMaterials=[false,true].map(selected=>{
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
  }
 }
 ctx.putImageData(im,0,0);return sprite
});
const blendOrb=document.createElement('canvas');
blendOrb.width=blendOrb.height=128;
const orbCtx=blendOrb.getContext('2d');
function paintOrb(q,r,mix){
 const w=r*128/44,colors=orbMaterials;
 let img=colors[mix===1?1:0];
 if(mix>0&&mix<1){
  orbCtx.globalCompositeOperation='copy';orbCtx.globalAlpha=1-mix;orbCtx.drawImage(colors[0],0,0);
  orbCtx.globalCompositeOperation='lighter';orbCtx.globalAlpha=mix;orbCtx.drawImage(colors[1],0,0);
  img=blendOrb
 }
 g.drawImage(img,q.x-w/2,q.y-w/2,w,w)
}
 
function objectOpacity(s){return audible(s)?1:.54}

// A selected source owns an exactly shared surface. Otherwise prefer the
// audible source. Keep picking and selection independent from this choice.
function preferSource(next,prev){
 return next.active!==prev.active?next.active:next.strength>=prev.strength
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
 const alpha=objectOpacity(s);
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
   c.globalAlpha=a.alpha*alpha*(objectOpacity(s));
   c.translate(x,y);c.scale(a.scale*u.sx,a.scale*u.sy);
   badge(c,0,0,b.label);c.restore()
  }
  if(moving)frame=requestAnimationFrame(tick);
  // A first badge can animate while the browser is still fetching optics.js.
  if(isolated&&!queued&&typeof Optics!=='undefined')Optics.flush()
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

// The glow is a coverage field, not a sequence of translucent paint
// operations. A pixel shared by any number of sources has the opacity of
// the strongest one. Blue light can fade smoothly into a stronger white
// field. The same rule covers the centre line of every stereo pair.
const sourceLight=(()=>{
 const shift=6,N=1<<shift,mask=N-1;
 const surface=document.createElement('canvas');
 surface.width=surface.height=N;
 const ctx=surface.getContext('2d',{alpha:true,willReadFrequently:true});
 const image=ctx.createImageData(N,N),rgba=image.data;
 const tiles=[],pool=[],used=[];
 let stride=0,k=1;
 const profile=new Float32Array(1024),shade=new Float32Array(1024);
 for(let i=0;i<1024;i++){
  const gap=(i/1024*.62)**2;
  profile[i]=Math.exp(-gap/.063);
  shade[i]=Math.exp(-gap/.048)
 }
 function stamp(x,y,alpha,blue,shadow){
  if(alpha<.5)return;
  const index=(y>>shift)*stride+(x>>shift);
  let data=tiles[index];
  if(!data){
   data=tiles[index]=pool.pop()||new Uint8ClampedArray(N*N*3);
   used.push(index)
  }
  const i=((y&mask)*N+(x&mask))*3;
  if(alpha>data[i]){
   data[i]=alpha;
   data[i+2]=shadow
  }
  if(alpha*blue>data[i+1])data[i+1]=alpha*blue
 }
 function sphere(q,mix,strength){
  const r=q.radius*k,cx=q.x*k,cy=q.y*k;
  const [l,t,right,bottom]=Depth.rect(q,q.radius*1.62);
  const power=(darkMode?82:57)*strength,ratio=1024/(.62*r);
  for(let y=t;y<bottom;y++){
   const dy=y+.5-cy,py=(y+.5)/k;
   const shadow=darkMode?0:strength*(23+54*Math.max(0,dy/r));
   for(let x=l;x<right;x++){
    const dx=x+.5-cx;
    const gap=Math.sqrt(dx*dx+dy*dy)-r;
    if(gap<0||gap>=r*.62||Depth.at((x+.5)/k,py)>q.depth+.00001)continue;
    const j=gap*ratio|0,dim=shadow*shade[j];
    stamp(x,y,power*profile[j]+dim,mix,dim)
   }
  }
 }
 // Traverse a narrow strip along the dominant axis. Interpolate depth
 // projectively so the line still passes behind the listener and speakers.
 function bridge(a,b,mix,strength){
  const trimmed=Depth.trim(a,b);if(!trimmed)return;
  const [u,v]=trimmed,z=Depth.line(u,v);
  const swap=Math.abs(v.x-u.x)<Math.abs(v.y-u.y);
  const x0=k*(swap?u.y:u.x),y0=k*(swap?u.x:u.y);
  const dx=k*(swap?v.y-u.y:v.x-u.x),dy=k*(swap?v.x-u.x:v.y-u.y);
  const length=Math.hypot(dx,dy),sx=dx/length,sy=dy/length;
  const r=4.4*k,width=r/Math.abs(sx);
  const W=swap?cv.height:cv.width,H=swap?cv.width:cv.height;
  const l=Math.max(0,Math.floor(x0+Math.min(0,dx)-r)),right=Math.min(W,Math.ceil(x0+Math.max(0,dx)+r));
  for(let i=l;i<right;i++){
   const x=i+.5-x0,mid=y0+x*dy/dx;
   const bottom=Math.min(H,Math.ceil(mid+width));
   for(let j=Math.max(0,Math.floor(mid-width));j<bottom;j++){
    const y=j+.5-y0,d=x*sx+y*sy;
    if(d<0||d>=length)continue;
    const dist=Math.abs(x*sy-y*sx)/k;
    if(dist>=4.4)continue;
    const X=swap?j:i,Y=swap?i:j,px=(X+.5)/k,py=(Y+.5)/k;
    if(Depth.at(px,py)>z(px,py)+.00001)continue;
    const core=clamp(.5+(.77-dist)*k,0,1);
    const halo=.59*Math.exp(-dist*dist/3.1);
    stamp(X,Y,255*strength*(core+(1-core)*halo),mix,0)
   }
  }
 }
 function flush(){
  g.save();g.resetTransform();
  for(const id of used){
   const data=tiles[id];
   for(let i=0,j=0;i<data.length;i+=3,j+=4){
    const a=data[i];rgba[j+3]=a;if(!a)continue;
    const blue=data[i+1]/a,dim=data[i+2]/a;
    rgba[j]=255*(1-blue)*(1-dim)+26*dim;
    rgba[j+1]=(255-121*blue)*(1-dim)+42*dim;
    rgba[j+2]=255-186*dim
   }
   ctx.putImageData(image,0,0);g.drawImage(surface,(id%stride)*N,Math.floor(id/stride)*N);
   tiles[id]=null;
   if(pool.length<256){data.fill(0);pool.push(data)}
  }
  used.length=0;g.restore()
 }
 function paint(objects,pairs){
  k=g.getTransform().a;stride=Math.ceil(cv.width/N);
  for(const {q,mix,strength} of objects)if(q.seen)sphere(q,mix,strength);
  const links=new Map();
  for(const pair of pairs){
   const [a,b]=pair.qs,key=a.slot+','+b.slot;
   const prev=links.get(key);
   if(!prev||preferSource(pair,prev))links.set(key,pair)
  }
  for(const {qs,mix,strength} of links.values())bridge(qs[0],qs[1],mix,strength);
  flush()
 }
 return {paint}
})();
