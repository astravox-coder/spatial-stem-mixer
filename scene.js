'use strict';
let yaw=2.78,pitch=.31,zoom=1,view='iso',showBoxes=false,hitList=[],viewMap,queued=false;
let flight=null,plan=0,settle=null;
const speakerState={alpha:0,scale:1,animation:null};
const roomFont=getComputedStyle(document.body).fontFamily;
const cv=$('space'),pad=$('pad'),g=cv.getContext('2d',{willReadFrequently:true}),pi=Math.PI;
function sizeCanvas(c,clear=true){
 let w=c.clientWidth,h=c.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 let k=c.getContext('2d');k.setTransform(dpr,0,0,dpr,0,0);k.shadowBlur=0;k.shadowColor='transparent';if(clear)k.clearRect(0,0,w,h);return [k,w,h]
}
function draw(){
 if(queued)return;
 queued=true;requestAnimationFrame(()=>{
  queued=false;
  if($('room').hidden)return;
  if(document.readyState==='loading'&&typeof tr!=='function'){
   document.addEventListener('DOMContentLoaded',draw,{once:true});return
  }
  renderRoom();renderPad();
  if(typeof Optics!=='undefined')Optics.flush()
 })
}
function advanceView(now){
 // A drag or wheel gesture takes over the pose immediately. Finish only
 // the projection change so it cannot freeze between two coordinate systems.
 if(settle){
  const u=Motion.tone(now-settle.start,120);
  plan=Motion.lerp(settle.from,settle.to,u);
  if(u===1)settle=null;else draw()
 }
 if(!flight)return;
 const {start,from,to}=flight,t=now-start,u=Motion.viewpoint(t);
 yaw=Motion.lerp(from.yaw,to.yaw,u);pitch=Motion.lerp(from.pitch,to.pitch,u);
 zoom=Motion.lerp(from.zoom,1,u);plan=Motion.lerp(from.plan,to.plan,clamp(u,0,1));
 if(t>=Motion.timings.camera||Motion.reduced.matches){
  yaw=to.yaw;pitch=to.pitch;plan=to.plan;zoom=1;flight=null
 }else draw()
}
function stopFlight(){
 if(!flight)return;
 if(plan>0&&plan<1)settle={start:performance.now(),from:plan,to:Math.round(plan)};
 flight=null;view='orbit';viewButtons()
}
function advanceSpeakers(now){
 const item=speakerState,a=item.animation;
 if(!a)return;
 const elapsed=Math.max(0,now-a.start),T=Motion.timings;
 const alpha=Motion.tone(elapsed,a.open?T.speakerIn:T.speakerOut);
 item.alpha=Motion.lerp(a.opacity,+a.open,alpha);
 item.scale=a.open?Motion.pulseScale(elapsed,a.scale):Motion.lerp(a.scale,.78,alpha);
 if(Motion.reduced.matches||elapsed>=(a.open?T.pulse:T.speakerOut)){
  item.animation=null;item.alpha=+a.open;item.scale=a.open?1:.78;
  if(!a.open){$('layout').hidden=true;Windows.request()}
 }else draw()
 $('layout').style.opacity=item.alpha;
 $('layout').style.scale=item.scale
}
function scenePos(s,side=0){
 const a=(s.az+side*s.width/2)*rad,r=radius(s.d);
 return [Math.sin(a)*r,Studio.height(s.el),-Math.cos(a)*r]
}
const radius=d=>5.7*Math.log(1+d*.55)/Math.log(12),metres=r=>clamp((Math.exp(r/5.7*Math.log(12))-1)/.55,0,20);
function camera(w,h){
 // Front is a mirror view, while the plan has front at the top. Keep
 // screen-right fixed while tilting the vertical axis into the plan.
 const mirror=-1,c=Math.cos(yaw),s=Math.sin(yaw),D=40;
 // Match the orientation of the two presets, including a manual orbit
 // leaving the top. Positive world Y must still point up after that orbit.
 const a=Math.cos(pitch)*Math.cos(plan*pi),b=Math.sin(pitch);
 const up=Math.cos(pitch),away=Math.sin(pitch-plan*pi);
 const corners=Studio.corners;
 function rot([x,y,z]){let Z=s*x+c*z;return [mirror*(c*x-s*z),up*y-away*Z,b*y+a*Z]}
 const pts=corners.map(rot);
 // Bound the projected corners, leaving independent margins for the view
 // picker and zoom bar. Perspective makes the two halves unequal.
 const sx=pts.map(([x,y,d])=>x/(1-d/D)),sy=pts.map(([x,y,d])=>y/(1-d/D));
 const x0=Math.min(...sx),x1=Math.max(...sx),y0=Math.min(...sy),y1=Math.max(...sy);
 const desktop=innerWidth>=960;
 const aw=desktop?Math.max(w*.412,w-parseFloat(getComputedStyle($('panel')).width)-parseFloat(getComputedStyle($('inspector')).width)-94):w-48;
 const top=h<340?67:h<480?84:99,bottom=h<340?60:h<480?69:78;
 const base=Math.max(1,Math.min(aw/(x1-x0),Math.max(h*.43,h-top-bottom)/(y1-y0)));
 const scale=base*zoom,cx=w/2-(x0+x1)*base/2,cy=(h+top-bottom)/2+(y0+y1)*base/2;
 function project(p){const [x,y,depth]=rot(p),k=scale/(1-depth/D);return {x:cx+x*k,y:cy-y*k,k,depth}}
 // Invert the very same perspective used in project(). A horizontal
 // drag fixes world height, while front view fixes camera-space Z.
 function plane(x,y,height){
  const u=mirror*(x-cx)/scale,v=(cy-y)/scale,den=away-v*a/D;
  if(Math.abs(den)<.003)return null;
  const Z=(up*height-v*(1-height*b/D))/den,X=u*(1-(b*height+a*Z)/D);
  return [c*X+s*Z,-s*X+c*Z]
 }
 function front(x,y,anchor){
  const Z=s*anchor[0]+c*anchor[2],v=(cy-y)/scale,den=up+v*b/D;
  if(Math.abs(den)<.003)return null;
  const Y=(v*(1-a*Z/D)+away*Z)/den;
  const X=mirror*(x-cx)/scale*(1-(b*Y+a*Z)/D);
  return [c*X+s*Z,Y,-s*X+c*Z]
 }
 return {project,plane,front,corners,scale,winding:Math.sign(up*a+away*b)}
}
function path(pts,fill,stroke,width=1,close=true){
 g.beginPath();pts.forEach(({x,y},i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();
 if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function segment(a,b,color,width=1){
 g.beginPath();Depth.trace(g,a,b);g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function billboard(q,x,y,w,h,paint){
 g.save();Depth.apply(g,Depth.mask(Depth.rect({x,y},w,h),q.depth));paint();g.restore()
}
function textAt(label,x,y,color='#d8e0ea',size=12,ctx=g){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+size+'px -apple-system,BlinkMacSystemFont,Inter,Arial,sans-serif';ctx.fillStyle=color;ctx.fillText(label,x,y)}
// Use the browser's own bold glyphs from the same stack as the UI.
// The Jacobian at the centre of the wall gives the local pixel basis.
// Optical centring uses ink bounds rather than the font's advance box.
const wallMetrics=new Map();
function wall(side,project){
 const X=side*Studio.half,Y=(Studio.floor+Studio.ceiling)/2;
 const center=project([X,Y,0]),opposite=project([-X,Y,0]);
 let opacity=1;
 if(center.depth<opposite.depth){
  const gap=Math.hypot(center.x-opposite.x,center.y-opposite.y)/opposite.k;
  opacity=Motion.smooth((gap-.55)/1.45);
  if(opacity===0)return
 }
 const Z=project([X,Y,1]),D=project([X,Y-1,0]);
 const zx=(Z.x-center.x)*center.k/Z.k,zy=(Z.y-center.y)*center.k/Z.k;
 const dx=(D.x-center.x)*center.k/D.k,dy=(D.y-center.y)*center.k/D.k;
 const det=zx*dy-zy*dx;
 if(Math.abs(det)<center.k*.06)return;
 // Fixed wall coordinates. The two faces of the transparent wall carry
 // the same inscription. No camera-dependent roll, stretch or translation.
 const face=Math.sign(det);
 const ax=zx*face,ay=zy*face,bx=dx,by=dy;
 const letter=side<0?'L':'R';
 g.save();g.font='700 256px '+roomFont;g.textBaseline='alphabetic';g.textAlign='left';
 let m=wallMetrics.get(letter);
 if(!m){
  const b=g.measureText(letter);
  const h=b.actualBoundingBoxAscent+b.actualBoundingBoxDescent,w=b.actualBoundingBoxLeft+b.actualBoundingBoxRight;
  m={x:(b.actualBoundingBoxLeft-b.actualBoundingBoxRight)*.5,y:(b.actualBoundingBoxAscent-b.actualBoundingBoxDescent)*.5,
     scale:1.78/h,half:.89*w/h};
  wallMetrics.set(letter,m)
 }
 const rx=Math.abs(ax)*m.half+.89*Math.abs(bx)+1,ry=Math.abs(ay)*m.half+.89*Math.abs(by)+1;
 Depth.apply(g,Depth.mask(Depth.rect(center,rx,ry),Depth.plane(center,Z,D)));
 g.globalAlpha=opacity;
 g.transform(ax*m.scale,ay*m.scale,bx*m.scale,by*m.scale,center.x,center.y);
 g.fillStyle=ink('#2c354e90','#e8edf58c');g.fillText(letter,m.x,m.y);g.restore()
}
const speakerInk=new Map();
const faces3D=[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]];
function cabinetName(name,q,pts,scale){
 // Keep the typography camera-facing, centred on the projected enclosure.
 // Fit the ink rectangle to the convex silhouette, including diagonal edges.
 let m=speakerInk.get(name);
 if(!m){
  g.font='700 100px '+roomFont;g.textAlign='left';g.textBaseline='alphabetic';
  const b=g.measureText(name);
  m={x:(b.actualBoundingBoxLeft-b.actualBoundingBoxRight)/200,y:(b.actualBoundingBoxAscent-b.actualBoundingBoxDescent)/200,
     w:(b.actualBoundingBoxLeft+b.actualBoundingBoxRight)/200,h:(b.actualBoundingBoxAscent+b.actualBoundingBoxDescent)/200};
  speakerInk.set(name,m)
 }
 let size=Math.min(13,Math.max(10,q.k*.35))*scale;
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(let j=0;j<8;j++)for(const inc of [1,2,4])if(!(j&inc)){
  const a=pts[j],b=pts[j+inc],s=cross(a,b,q);
  if(pts.some(t=>s*cross(a,b,t)<-1e-5))continue;
  const span=Math.abs(b.x-a.x)*m.h+Math.abs(b.y-a.y)*m.w;
  if(span>.0001)size=Math.min(size,.90*Math.abs(s)/span)
 }
 if(size<1)return;
 g.save();g.textAlign='left';g.textBaseline='alphabetic';
 g.font='700 '+size+'px '+roomFont;g.fillStyle='#fff';
 g.lineJoin='round';g.strokeStyle='#22304485';g.lineWidth=Math.min(1.5,size*.14);
 const x=q.x+size*m.x,y=q.y+size*m.y;
 g.strokeText(name,x,y);g.fillText(name,x,y);g.restore()
}
function boxes(P,layout){
 const {alpha,scale}=speakerState,labels=[];
 if(!alpha)return labels;
 g.save();g.globalAlpha=alpha;
 const five=!layout.includes('Lrs');
 const cabinets=layout.map(name=>{
  const model=Studio.speaker(name,five);
  return {model,q:P(model.p)}
 });
 for(const {model:{name,p,offsets},q} of cabinets.sort((a,b)=>a.q.depth-b.q.depth)){
  const pts=offsets.map(v=>P(p.map((value,i)=>value+scale*v[i])));
  const faces=faces3D.map((ids,i)=>({p:ids.map(k=>pts[k]),i})).filter(({p:[a,b,c],i})=>{
   const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
   return area*[1,-1,1,-1,-1,1][i]*viewMap.winding>0
  });
  for(const f of faces){
   g.save();Depth.surface(g,f.p,true);
   path(f.p,['#4f5d6b','#91a0b0','#526171','#718091','#647487','#728192'][f.i],'#dbe7f6ad',.65);
   g.restore()
  }
  labels.push({name,q,pts,scale,depth:Math.max(...pts.map(t=>t.depth)),
   left:Math.min(...pts.map(t=>t.x)),right:Math.max(...pts.map(t=>t.x)),
   top:Math.min(...pts.map(t=>t.y)),bottom:Math.max(...pts.map(t=>t.y))})
 }
 g.restore();return labels
}
function nameSpeakers(labels){
 // Wire guides and walls are transparent, solid foreground objects are not.
 for(const {name,q,pts,scale,depth} of labels){
  g.save();g.globalAlpha=speakerState.alpha;
  Depth.apply(g,Depth.mask(Depth.rect(q,22,14),depth));
  cabinetName(name,q,pts,scale);g.restore()
 }
}

const badgeCache=new Map(),numberMetrics=new Map();
// A font's em box includes the leading and descenders. Align the visible
// ink of this digit pair instead, also on the cached interaction texture.
function badgeNumber(ctx,label,color){
 ctx.font='600 11px -apple-system,BlinkMacSystemFont,Inter,Arial,sans-serif';
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 let offset=numberMetrics.get(label);
 if(!offset){
  const m=ctx.measureText(label);
  const x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
  const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  offset=[Number.isFinite(x)?x:0,Number.isFinite(y)&&y>0?y:4];
  numberMetrics.set(label,offset)
 }
 ctx.fillStyle=color;ctx.fillText(label,...offset)
}
document.fonts?.addEventListener('loadingdone',()=>{numberMetrics.clear();wallMetrics.clear();badgeCache.clear();if(document.readyState!=='loading')draw()});
function badge(g,x,y,label){
 const key=label;
 if(!badgeCache.has(key)){
  const c=document.createElement('canvas');c.width=72;c.height=54;
  const ctx=c.getContext('2d');ctx.setTransform(2,0,0,2,36,26);
  ctx.beginPath();ctx.roundRect(-15,-10,30,20,7);ctx.shadowColor='#1725382b';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
  ctx.fillStyle='#0086ff';ctx.fill();
  ctx.shadowBlur=ctx.shadowOffsetY=0;ctx.strokeStyle='#ffffff75';ctx.lineWidth=.5;ctx.stroke();
  badgeNumber(ctx,label,'white');
  badgeCache.set(key,c)
 }
 g.drawImage(badgeCache.get(key),x-18,y-13,36,27)
}

function ink(light,dark){return darkMode?dark:light}
function renderRoom(now=performance.now()){
 if($('room').hidden)return;
 advanceView(now);advanceSpeakers(now);
 const [,w,h]=sizeCanvas(cv);if(!w||!h)return;
 viewMap=camera(w,h);
 const {project:P,corners,scale}=viewMap,pts=corners.map(P);
 const layout=layouts[mode.slice(1)]||layouts['7.1.4'];
 const layoutText=tr('Altavoces')+' '+(layouts[mode.slice(1)]?mode.slice(1):'7.1.4');
 if(showBoxes&&$('layout').textContent!==layoutText)$('layout').textContent=layoutText;
 const zoomText=tr('Zoom')+' '+Math.round(zoom*100)+' %';
 if($('cam').textContent!==zoomText)$('cam').textContent=zoomText;
 // Include the projected room plus any badges that extend past it.
 const bounds=window.roomBounds=[Math.min(...pts.map(q=>q.x))-24,Math.min(...pts.map(q=>q.y))-24,Math.max(...pts.map(q=>q.x))+24,Math.max(...pts.map(q=>q.y))+24];
 const floor=[pts[0],pts[1],pts[3],pts[2]];
 path(floor,ink('#5e708629','#8694ae25'));
 const walls=1-plan*Motion.smooth(Math.abs(pitch)/(pi/2));
 g.save();g.globalAlpha=walls;
 if(walls>0)for(const ids of [[0,2,6,4],[1,3,7,5],[2,3,7,6]])path(ids.map(i=>pts[i]),'#74879b0e');
 g.restore();
 // Opaque pass. All following guide and billboard fragments see the same
 // depth field. Drawing order alone cannot resolve a crossing stereo pair.
 head(P);Depth.begin(g);
 const captions=boxes(P,layout);
 const items=[],pairs=[],labels=[],labelled=new Set();hitList=[];
 stems.forEach((s,index)=>{
  const pose=sourceMotion.follow(s,now,scale),ps=pose.points;
  const arr=sides(s),qs=ps.map(P),active=selected.has(s),mix=pose.mix;
  if(pose.moving)draw();
  const tint=sourceMotion.color(mix),strength=objectOpacity(s);
  if(qs.length===2)pairs.push({qs,active,mix,s,strength});
  qs.forEach((q,i)=>{
   const [x,,z]=ps[i];
   items.push({q,base:P([x,Studio.floor,z]),side:arr[i],s,active,index,tint,mix,strength})
  })
 });
 items.sort((a,b)=>a.q.depth-b.q.depth||Number(a.active)-Number(b.active));
 // Reuse exactly coincident surfaces (common when adding stems). Each
 // channel keeps its own hit target, label and editable coordinates.
 const objects=new Map();
 for(const item of items){
  const {q}=item,key=[q.x,q.y,q.depth].join('/');
  q.radius=clamp(q.k*.265,6.7,20);
  const previous=objects.get(key);
  q.slot=previous?.q.slot??objects.size;
  if(!previous||preferSource(item,previous))objects.set(key,item)
 }
 const visible=[];
 for(const {q,mix,strength} of objects.values()){
  g.save();
  q.seen=visible[q.slot]=Depth.orb(g,q,q.radius);
  if(q.seen){g.globalAlpha=strength;paintOrb(q,q.radius,mix)}
  g.restore()
 }
 for(const {q,s,side,active,index} of items){
  q.seen=visible[q.slot];if(!q.seen)continue;
  const r=q.radius+3;
  hitList.push({...q,s,side,r});
  if(active&&!labelled.has(s)){labels.push({q,index,r,s,side});labelled.add(s)}
 }
 for(const pair of pairs)if(pair.active)channelLetters(pair.qs,pair.mix,pair.s);
 g.save();
 if(darkMode)g.globalCompositeOperation='difference';
 for(const r of [1.6,3.25,5]){
  const arc=Array.from({length:120},(_,i)=>P([r*Math.cos(i*pi/60),Studio.floor+.01,r*Math.sin(i*pi/60)]));
  g.beginPath();
  for(let i=0;i<arc.length;i++)Depth.trace(g,arc[i],arc[(i+1)%arc.length]);
  g.strokeStyle=ink('#58677b68','#c3d9f768');g.lineWidth=.8;g.lineCap='round';g.stroke();g.lineCap='butt' 
 }
 for(let i=-Studio.half;i<=Studio.half;i++){
  const col=i===0?ink('#485a6a97','#d6e3f494'):ink('#54657744','#c2d6ec47'),y=Studio.floor;
  segment(P([i,y,-Studio.half]),P([i,y,Studio.half]),col,.8);segment(P([-Studio.half,y,i]),P([Studio.half,y,i]),col,.8)
 }
 for(let i=0;i<8;i++)for(const j of [1,2,4])if(!(i&j)){
  const a=pts[i],b=pts[i+j],near=a.depth+b.depth>0;
  segment(a,b,near?ink('#4e596ec2','#e0e8f1cf'):ink('#5360737d','#a8b8cdab'),near?1.15:1)
 }
 g.restore();
 for(const q of pts)billboard(q,q.x,q.y,4,4,()=>{
  g.fillStyle=ink('#444956','#d1d9e4');g.beginPath();g.arc(q.x,q.y,2.35,0,2*pi);g.fill()
 });
 wall(-1,P);wall(1,P);
 for(const {base,tint} of objects.values())drawFootprint(base,tint);
 sourceLight.paint(objects.values(),pairs);
 nameSpeakers(captions);
 const targets=[];
 for(const {q,index,r,s,side} of labels.reverse()){
  const dirs=[[0,-1],[0,1],[1,0],[-1,0],[-.85,-.85],[.85,-.85],[-.85,.85],[.85,.85]];
  let target=null;
  for(let pass=0;pass<2&&!target;pass++){
   for(let i=0;i<dirs.length;i++){
    const [u,v]=dirs[i],x=q.x+u*(r+23+pass*33),y=q.y+v*(r+15+pass*24);
    if(x<=16||x>=w-16||y<=12||y>=h-12)continue;
    if(targets.some(o=>Math.abs(o.x-x)<33&&Math.abs(o.y-y)<24))continue;
    if(hitList.some(o=>Math.hypot(Math.max(0,Math.abs(o.x-x)-15),Math.max(0,Math.abs(o.y-y)-10))<o.radius+1))continue;
    if(captions.some(b=>x+17>b.left&&x-17<b.right&&y+12>b.top&&y-12<b.bottom))continue;
    target={x,y,slot:i+8*pass};break
   }
  }
  const {x,y,slot}=target||{x:q.x,y:q.y-r-15,slot:0};
  bounds[0]=Math.min(bounds[0],x-18);bounds[1]=Math.min(bounds[1],y-14);
  bounds[2]=Math.max(bounds[2],x+18);bounds[3]=Math.max(bounds[3],y+14);
  targets.push({s,q,x,y,slot,side,label:String(index+1).padStart(2,'0')})
 }
 objectBadges.update(targets,now)
}
function padRadius(w,h){return Math.max(1,Math.min(h/2-8,w/2-14))}
let lastPad='';
function renderPad(){
 if(!current()||!pad.clientWidth||!pad.clientHeight)return;
 const key=[pad.clientWidth,pad.clientHeight,devicePixelRatio,darkMode];
 for(const s of selected)for(const [i,side] of sides(s).entries())key.push(...sourceMotion.point(s,i,side));
 const state=key.join();if(lastPad===state)return;lastPad=state;
 const [p,w,h]=sizeCanvas(pad),r=padRadius(w,h);
 // Draw spokes in local coordinates, resetting their dash phase at the
 // origin. Every major tick lies on the same ray as the guide it extends.
 p.setTransform(pad.width/w,0,0,pad.height/h,pad.width/2,pad.height/2);
 p.strokeStyle=ink('#35425765','#e2e8f76e');p.lineWidth=.8;
 p.fillStyle=ink('#33455b08','#c5d6f609');
 p.beginPath();p.arc(0,0,r,0,2*pi);p.fill();
 for(let i=0;i<72;i++){
  const major=i%6===0;
  p.save();p.rotate(i*pi/36);
  if(major){
   p.setLineDash([3.2,3.8]);p.lineDashOffset=0;
   p.beginPath();p.moveTo(0,-7);p.lineTo(0,-r+4);p.stroke();p.setLineDash([])
  }
  p.fillStyle=major?ink('#323943','#f5f7fc'):ink('#32394373','#ffffff7a');
  const tw=major?1.45:.95;
  p.fillRect(-tw/2,-r-(major?3.3:1.65),tw,major?6.6:3.3);
  p.restore()
 }
 for(let u of [1/3,2/3,1]){p.beginPath();p.arc(0,0,r*u,0,2*pi);p.stroke()}
 p.beginPath();p.arc(0,0,3.2,0,pi*2);p.strokeStyle=ink('#212a33','#edeff5');p.lineWidth=1.2;p.stroke();
 for(let s of selected){
  const ps=sides(s).map((side,i)=>{let [x,,z]=sourceMotion.point(s,i,side);return [x*r/5.7,z*r/5.7]});
  p.fillStyle=p.strokeStyle='#0086ff';p.beginPath();p.moveTo(...ps[0]);p.lineTo(...ps.at(-1));p.stroke();
  for(let q of ps){p.save();p.beginPath();p.arc(...q,5.95,0,pi*2);p.shadowColor='#00365b36';p.shadowBlur=3;p.shadowOffsetY=1;p.fill();p.shadowBlur=0;p.shadowOffsetY=0;p.strokeStyle='#fff';p.lineWidth=1.25;p.stroke();p.restore()}
 }
}
function xy(e,c=cv){let b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
let drag,pinch,points=new Map();
function spread(){let [[x,y],[a,b]]=[...points.values()];return Math.hypot(x-a,y-b)}
// Prefer an actual visible surface to the extra finger target. When
// enlarged targets overlap, the nearest edge wins, frontmost on ties.
function pickSource(x,y,type){
 let best,score=Infinity;
 for(let i=hitList.length-1;i>=0;i--){
  const q=hitList[i],distance=Math.hypot(q.x-x,q.y-y);
  if(distance>Math.max(q.r,type==='touch'?22:type==='pen'?15:13))continue;
  if(!Depth.visible(q,q.radius,x,y))continue;
  const gap=Math.max(0,distance-q.radius);
  if(gap<score){best=q;score=gap;if(!score)break}
 }
 return best
}
cv.onpointerdown=e=>{
 if(e.button!==0)return;
 stopFlight();
 const [x,y]=xy(e);points.set(e.pointerId,[x,y]);cv.setPointerCapture(e.pointerId);
 if(points.size>1){pinch=spread();drag=null;return}
 const hit=pickSource(x,y,e.pointerType);
 drag={id:e.pointerId,x,y,hit,yaw,pitch,old:hit&&selected.has(hit.s),moved:false};
 if(!hit)return;
 const s=hit.s;
 if(!multi||!selected.has(s))choose(s,true);
 else{selected.delete(s);selected.add(s);refresh()}
 // Anchor on the channel picked, not the midpoint of a stereo pair.
 // Freezing the camera basis avoids any jump when the inspector opens.
 const anchor=scenePos(s,hit.side),q=viewMap.project(anchor);
 drag.start=[...selected].map(t=>({t,pos:scenePos(t),el:t.el}));
 Object.assign(drag,{anchor,q,map:viewMap,twist:-hit.side*s.width*rad/2})
};
function moveSources(dx,dy,shift){
 const {map,anchor,q,twist,start}=drag;
 let stepX=0,stepZ=0,stepY=0;
 if(shift)stepY=-dy/q.k;
 else if(Math.abs(drag.pitch)<.17){
  const v=map.front(q.x+dx,q.y+dy,anchor);if(!v)return;
  stepX=v[0]-anchor[0];stepY=v[1]-anchor[1];stepZ=v[2]-anchor[2]
 }else{
  const v=map.plane(q.x+dx,q.y+dy,anchor[1]);if(!v)return;
  stepX=v[0]-anchor[0];stepZ=v[1]-anchor[2]
 }
 const co=Math.cos(twist),si=Math.sin(twist);
 for(const {t,pos,el} of start){
  const x=pos[0]+stepX*co-stepZ*si,z=pos[2]+stepX*si+stepZ*co;
  t.el=stepY?Studio.elevation(pos[1]+stepY):el;
  if(Math.abs(x)+Math.abs(z)>1e-8)t.az=Math.atan2(x,-z)/rad;
  t.d=metres(Math.hypot(x,z))
 }
 window.followObjectRanges?.(drag.id);changed()
}
cv.onpointermove=e=>{
 if(!points.has(e.pointerId))return;
 const [x,y]=xy(e);points.set(e.pointerId,[x,y]);
 if(points.size>1){
  const n=spread();if(pinch>2)zoom=clamp(zoom*n/pinch,.52,3.8);
  pinch=n;draw();return
 }
 if(!drag||drag.id!==e.pointerId)return;
 const dx=x-drag.x,dy=y-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<(drag.hit&&e.pointerType!=='touch'?1:4))return;
 if(!drag.moved&&drag.hit)remember();
 drag.moved=true;
 if(drag.hit){moveSources(dx,dy,e.shiftKey);return}
 yaw=drag.yaw+dx*.008;pitch=clamp(drag.pitch+dy*.007,-pi/2,pi/2);
 if(view!=='orbit'){view='orbit';viewButtons()}
 draw()
};
function endSceneGesture(e){
 if(!points.delete(e.pointerId))return;
 if(drag&&drag.id===e.pointerId&&e.type==='pointerup'&&!drag.moved){
  if(!drag.hit)choose(null);
  else if(multi&&drag.old)choose(drag.hit.s,true)
 }
 drag=null;draw()
}
for(const kind of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(kind,endSceneGesture);
window.addEventListener('blur',()=>{points.clear();drag=null});
cv.onwheel=e=>{e.preventDefault();stopFlight();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.52,3.8);draw()};
function viewButtons(){
 for(const b of document.querySelectorAll('[data-view]')){const on=b.dataset.view===view;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
}
function changeView(v){
 const now=performance.now();advanceView(now);settle=null;
 const angle=v==='iso'?2.78:pi,dy=angle-yaw;
 const to={yaw:yaw+Math.atan2(Math.sin(dy),Math.cos(dy)),pitch:v==='top'?pi/2:v==='front'?0:.31,plan:+(v==='top')};
 flight={start:now,from:{yaw,pitch,zoom,plan},to};
 view=v;viewButtons();draw()
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
viewButtons();
$('home').onclick=()=>changeView('iso');
$('speakers').onclick=()=>{
 const now=performance.now();advanceSpeakers(now);
 showBoxes=!showBoxes;pressed($('speakers'),showBoxes);
 const b=speakerState;
 b.animation={start:now,open:showBoxes,opacity:b.alpha,scale:b.alpha?b.scale:.78};
 if(showBoxes){
  $('layout').hidden=false;$('layout').style.opacity=b.alpha;
  Windows.request()
 }
 draw()
};
function placePad(e){let [x,y]=xy(e,pad);x-=pad.clientWidth/2;y-=pad.clientHeight/2;let d=metres(5.7*Math.hypot(x,y)/padRadius(pad.clientWidth,pad.clientHeight));
 for(let s of selected){s.az=Math.atan2(x,-y)/rad;s.d=d}window.followObjectRanges?.(e.pointerId);changed()}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);remember();placePad(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))placePad(e)};
