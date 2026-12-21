'use strict';
let yaw=2.78,pitch=.31,zoom=1,view='iso',showBoxes=false,hitList=[],viewMap,queued=false;
const cv=$('space'),pad=$('pad'),g=cv.getContext('2d'),pi=Math.PI;
function sizeCanvas(c){
 let w=c.clientWidth,h=c.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 let k=c.getContext('2d');k.setTransform(dpr,0,0,dpr,0,0);k.shadowBlur=0;k.shadowColor='transparent';k.clearRect(0,0,w,h);return [k,w,h]
}
function draw(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;renderRoom();renderPad();if(typeof Optics!=='undefined')Optics.schedule(true)})}}
function scenePos(s,side=0){
 const a=(s.az+side*s.width/2)*rad,r=radius(s.d);
 return [Math.sin(a)*r,3.42*s.el/90,-Math.cos(a)*r]
}
const radius=d=>5.7*Math.log(1+d*.55)/Math.log(12),metres=r=>clamp((Math.exp(r/5.7*Math.log(12))-1)/.55,0,20);
function camera(w,h){
 const mirror=view==='top'?1:-1,c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch),D=40;
 const corners=[];for(let y of [-3.6,3.6])for(let z of [-6,6])for(let x of [-6,6])corners.push([x,y,z]);
 function rot([x,y,z]){let Z=s*x+c*z;return [mirror*(c*x-s*z),a*y-b*Z,b*y+a*Z]}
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
 function plane(x,y,up){
 const u=mirror*(x-cx)/scale,v=(cy-y)/scale,den=b-v*a/D;
 if(Math.abs(den)<.003)return null;
 const Z=(a*up-v*(1-up*b/D))/den,X=u*(1-(b*up+a*Z)/D);
 return [c*X+s*Z,-s*X+c*Z]
 }
 return {project,plane,corners,scale}
}
function path(pts,fill,stroke,width=1,close=true){
 g.beginPath();pts.forEach(({x,y},i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();
 if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function segment(a,b,color,width=1){
 Depth.wire(a,b,width);
 g.save();Depth.segment(g,a,b,width/2+1);path([a,b],null,color,width,false);g.restore()
}
function billboard(q,x,y,w,h,paint){
 g.save();Depth.apply(g,Depth.mask(Depth.rect({x,y},w,h),q.depth));paint();g.restore()
}
function textAt(label,x,y,color='#d8e0ea',size=12,ctx=g){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+size+'px -apple-system,BlinkMacSystemFont,Inter,Arial,sans-serif';ctx.fillStyle=color;ctx.fillText(label,x,y)}
function wall(side,project){
 // Project the outlines as world geometry, including the negative space in R.
 let polys=side<0?[[[-.63,-1],[-.28,-1],[-.28,.67],[.64,.67],[.64,1],[-.63,1]]]:
 [[[-.68,-1],[.12,-1],[.47,-.94],[.68,-.7],[.71,-.43],[.64,-.14],[.41,.07],[.25,.12],[.77,1],[.34,1],[-.14,.2],[-.31,.2],[-.31,1],[-.68,1]],[[-.31,-.68],[.09,-.68],[.26,-.64],[.35,-.5],[.34,-.31],[.21,-.17],[.08,-.13],[-.31,-.13]]];
 // The bounding box is centred in wall coordinates. Never offset it in
 // response to the projected listener position, even when viewing end-on.
 const X=side*6,center=project([X,0,0]),opposite=project([-X,0,0]);
 const depth=project([X,0,1]),down=project([X,-1,0]);
 const facing=(depth.x-center.x)*(down.y-center.y)-(depth.y-center.y)*(down.x-center.x);
 const orientation=facing<0?-1:1,mid=side<0?.005:.045;
 g.save();
 // When the two centres coincide, let the nearer wall remain readable.
 if(center.depth<opposite.depth){
  const gap=Math.hypot(center.x-opposite.x,center.y-opposite.y)/opposite.k;
  const u=clamp((gap-.55)/1.45,0,1);
  g.globalAlpha=u*u*(3-2*u)
 }
 const corners=polys[0].map(([u,v])=>project(view==='top'?[X,side*(u-mid)*1.65,v*.89]:[X,-v*.89,(u-mid)*.89*orientation]));
 Depth.apply(g,Depth.mask(Depth.extent(corners),Depth.plane(center,depth,down)));
 g.beginPath();
 for(const poly of polys){
  poly.forEach(([u,v],i)=>{
   // In plan view the wall height projects horizontally. Keep each
   // glyph upright there, still in its own plane at the identical centre.
   const q=project(view==='top'?[X,side*(u-mid)*1.65,v*.89]:[X,-v*.89,(u-mid)*.89*orientation]);
   if(i)g.lineTo(q.x,q.y);else g.moveTo(q.x,q.y)
  });
  g.closePath()
 }
 g.fillStyle=ink('#2c354e90','#e8edf58c');g.fill('evenodd');g.restore()
}
function boxes(P,layout){
 const captions=[];
 layout.map(name=>{
 let [az,el]=speakers[name],r=5.34/Math.max(Math.abs(Math.cos(az*rad)),Math.abs(Math.sin(az*rad)));
 let p=name==='LFE'?[1.8,-2.91,-5.2]:[Math.sin(az*rad)*r,el?2.86:-1.67,-Math.cos(az*rad)*r];
 return {name,p,q:P(p)}
 }).sort((a,b)=>a.q.depth-b.q.depth).forEach(({name,p,q})=>{
 const pts=[];for(let y of [-.38,.38])for(let z of [-.26,.26])for(let x of [-.26,.26])pts.push(P([p[0]+x,p[1]+y,p[2]+z]));
 [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]].map((ids,i)=>({p:ids.map(k=>pts[k]),c:['#52606e','#e1e7eb','#808b98','#808b98','#a7b2be','#a7b2be'][i]})).sort((a,b)=>a.p.reduce((s,v,i)=>s+v.depth-b.p[i].depth,0)).forEach(t=>{
  g.save();Depth.surface(g,t.p,true);path(t.p,t.c,'#e5f2ff66',.65);g.restore()
 });
 captions.push({name,q})
 });
 return captions
}
const behind=document.createElement('canvas');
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
document.fonts?.addEventListener('loadingdone',()=>{numberMetrics.clear();badgeCache.clear();if(document.readyState!=='loading')draw()});
function compactBadge(g,x,y,label,active){
 const key=[label,darkMode,active].join();
 if(!badgeCache.has(key)){
  const c=document.createElement('canvas');c.width=72;c.height=54;
  const ctx=c.getContext('2d');ctx.setTransform(2,0,0,2,36,26);
  ctx.beginPath();ctx.roundRect(-15,-10,30,20,7);ctx.shadowColor='#1725382b';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
  ctx.fillStyle=active?'#0086ff':ink('#f7f8fae6','#363b43e6');ctx.fill();
  ctx.shadowBlur=ctx.shadowOffsetY=0;ctx.strokeStyle='#ffffff75';ctx.lineWidth=.5;ctx.stroke();
  badgeNumber(ctx,label,active?'white':ink('#191b1f','#fff'));
  badgeCache.set(key,c)
 }
 g.drawImage(badgeCache.get(key),x-18,y-13,36,27)
}

function ink(light,dark){return darkMode?dark:light}
function badge(g,x,y,label,tone,compact){
 if(compact&&(tone===0||tone===1)){compactBadge(g,x,y,label,!!tone);return}
 g.save();g.translate(x,y);g.beginPath();g.roundRect(-15,-10,30,20,7);
 const power=typeof Optics==='undefined'?0:Optics.power;
 if(!compact&&tone<1&&power>0){
  // Miniature labels use the same folded profile at their corner radius.
  const scale=cv.width/cv.clientWidth,rim=Optics.band(7),steps=Math.ceil(rim*scale);
  for(let i=0;i<=steps;i++){
   const d=i*rim/steps,w=15-d,h=10-d;
   const bend=Math.min(h*.94,power*rim*Optics.bridge(1-i/steps));
   const bx=w-bend,by=h-bend;
   g.save();g.beginPath();g.roundRect(-w,-h,2*w,2*h,7-d);g.clip();
   g.drawImage(behind,(x-bx)*scale,(y-by)*scale,2*bx*scale,2*by*scale,-w,-h,2*w,2*h);
   g.restore()
  }
  g.beginPath();g.roundRect(-15,-10,30,20,7)
 }
 g.shadowColor='#191a242b';g.shadowOffsetY=3;g.shadowBlur=6;const tint=(typeof Optics==='undefined'?24:Optics.tint)/100;
 const milk=darkMode?[56,61,73,.055+.875*Math.sqrt(tint)]:[255,255,255,.055+.865*Math.sqrt(tint)];
 const mix=(a,b)=>Math.round(Motion.lerp(a,b,tone));
 g.fillStyle='rgba('+[mix(milk[0],0),mix(milk[1],134),mix(milk[2],255),Motion.lerp(milk[3],1,tone)].join()+')';
 g.fill();g.shadowBlur=g.shadowOffsetY=0;
 g.strokeStyle=ink('#ffffffdc','#ffffff62');g.lineWidth=.55;g.stroke();
 badgeNumber(g,label,darkMode?'white':'rgb('+[mix(25,255),mix(27,255),mix(31,255)].join()+')');g.restore()
}
function renderRoom(){
 if($('room').hidden)return;
 const [,w,h]=sizeCanvas(cv);if(!w||!h)return;
 viewMap=camera(w,h);
 const {project:P,corners,scale}=viewMap,pts=corners.map(P),zero=P([0,0,0]);
 const layout=layouts[mode.slice(1)]||layouts['7.1.4'];
 $('layout').hidden=!showBoxes;
 if(showBoxes)$('layout').textContent=tr('Altavoces')+' '+(layouts[mode.slice(1)]?mode.slice(1):'7.1.4');
 $('cam').textContent=tr('Zoom')+' '+Math.round(zoom*100)+' %';
 // Include the projected room plus any badges that extend past it.
 const bounds=window.roomBounds=[Math.min(...pts.map(q=>q.x))-24,Math.min(...pts.map(q=>q.y))-24,Math.max(...pts.map(q=>q.x))+24,Math.max(...pts.map(q=>q.y))+24];
 const floor=[pts[0],pts[1],pts[3],pts[2]];
 g.save();g.shadowColor='#38455e4a';g.shadowOffsetY=14;g.shadowBlur=22;path(floor,ink('#5e708629','#8694ae25'));g.restore();
 const shade=P([0,-3.56,0]);g.save();g.translate(shade.x,shade.y);g.scale(1,Math.max(.22,Math.abs(Math.sin(pitch))));
 const shadow=g.createRadialGradient(0,0,0,0,0,scale*2.2);shadow.addColorStop(0,'#36435963');shadow.addColorStop(1,'#36435900');g.fillStyle=shadow;g.fillRect(-scale*3,-scale*3,scale*6,scale*6);g.restore();
 if(view!=='top')for(const ids of [[0,2,6,4],[1,3,7,5],[2,3,7,6]])path(ids.map(i=>pts[i]),'#74879b0e');
 // Opaque pass. All following guide and billboard fragments see the same
 // depth field. Drawing order alone cannot resolve a crossing stereo pair.
 head(P);Depth.begin(g);
 const captions=showBoxes?boxes(P,layout):[];
 const items=[],pairs=[],labels=[],labelled=new Set();hitList=[];
 stems.forEach((s,index)=>{
  const arr=s.n===2&&s.width>0&&s.d>0?[-1,1]:[0],ps=arr.map(v=>scenePos(s,v)),qs=ps.map(P),active=selected.has(s);
  const tint=active?'#0086ff':ink('#3c444f','#e3e5eb');
  if(qs.length===2)pairs.push({qs,tint,active});
  qs.forEach((q,i)=>{
   const [x,,z]=ps[i];
   items.push({q,base:P([x,-3.6,z]),side:arr[i],s,active,index,tint})
  })
 });
 items.sort((a,b)=>a.q.depth-b.q.depth||Number(a.active)-Number(b.active));
 for(const {q,side,s,active,index} of items){
  const radius=q.radius=clamp(q.k*.265,6.7,20);
  g.save();
  if(!Depth.orb(g,q,radius)){g.restore();continue}
  g.globalAlpha=audible(s)?1:.54;
  paintOrb(q,radius);
  const r=radius+3;
  hitList.push({...q,s,side,r,radius});
  if(!labelled.has(s)){labels.push({q,index,r,active,s,side});labelled.add(s)}
  if(side&&s.width>22)textAt(side<0?'L':'R',q.x,q.y+.55,'#38424d',clamp(radius*.91,8,12));
  g.restore()
 }
 g.save();
 if(darkMode)g.globalCompositeOperation='difference';
 for(const r of [1.6,3.25,5]){
  const arc=Array.from({length:120},(_,i)=>P([r*Math.cos(i*pi/60),-3.59,r*Math.sin(i*pi/60)]));
  for(let i=0;i<arc.length;i++)Depth.wire(arc[i],arc[(i+1)%arc.length],.8);
  g.save();Depth.apply(g,Depth.mask(Depth.extent(arc),Depth.plane(arc[0],arc[30],arc[60])));
  path(arc,null,ink('#58677b68','#c3d9f768'),.8);g.restore()
 }
 for(let i=-6;i<=6;i++){
  const col=i===0?ink('#485a6a97','#d6e3f494'):ink('#54657744','#c2d6ec47'),y=-3.6;
  segment(P([i,y,-6]),P([i,y,6]),col,.8);segment(P([-6,y,i]),P([6,y,i]),col,.8)
 }
 for(let i=0;i<8;i++)for(const j of [1,2,4])if(!(i&j)){
  const a=pts[i],b=pts[i+j],near=a.depth+b.depth>0;
  segment(a,b,near?ink('#4e596ec2','#e0e8f1cf'):ink('#5360737d','#a8b8cdab'),near?1.15:1)
 }
 g.restore();
 for(const q of pts)billboard(q,q.x,q.y,4,4,()=>{
  Depth.wire(q,q,4.7);
  g.fillStyle=ink('#444956','#d1d9e4');g.beginPath();g.arc(q.x,q.y,2.35,0,2*pi);g.fill()
 });
 wall(-1,P);wall(1,P);
 for(const z of [-6,6]){
  const q=P([0,z===6?3.6:-3.6,z]),y=q.y+(q.y>zero.y?17:-16);
  billboard(q,q.x,y,49,10,()=>textAt(tr(z<0?'Frente':'Atrás').toUpperCase().split('').join(' '),q.x,y,ink('#454b55','#cbcfd5'),11))
 }
 for(const {name,q} of captions){
  const y=q.y-q.k*.53-7;
  billboard(q,q.x,y,20,10,()=>textAt(name,q.x,y,ink('#373b44','#d1d5de'),11))
 }
 for(const {q,base,tint} of items)drawDrop(q,base,tint);
 for(const {qs,tint,active} of pairs.sort((a,b)=>Number(a.active)-Number(b.active))){
  // The join starts on the surface, even if the pair points at the camera.
  const link=Depth.trim(qs[0],qs[1]);
  if(!link)continue;
  g.save();Depth.segment(g,link[0],link[1],3);
  path(link,null,ink('#ffffffe0','#11151aec'),3.6,false);
  path(link,null,tint,active?1.75:1.5,false);g.restore()
 }
 if(behind.width!==cv.width||behind.height!==cv.height){behind.width=cv.width;behind.height=cv.height}
 const compact=items.length>28&&(drag||points.size>1);
 if(!compact){
  const snap=behind.getContext('2d');
  snap.fillStyle=ink('#e5e6e8','#191a1c');snap.fillRect(0,0,cv.width,cv.height);snap.drawImage(cv,0,0)
 }
 const targets=[];
 for(const {q,index,r,active,s,side} of labels.reverse().sort((a,b)=>Number(b.active)-Number(a.active))){
  const dirs=[[0,-1],[0,1],[1,0],[-1,0],[-.85,-.85],[.85,-.85],[-.85,.85],[.85,.85]];
  let target=null;
  for(let pass=0;pass<2&&!target;pass++){
   for(let i=0;i<dirs.length;i++){
    const [u,v]=dirs[i],x=q.x+u*(r+23+pass*33),y=q.y+v*(r+15+pass*24);
    if(x<=16||x>=w-16||y<=12||y>=h-12)continue;
    if(targets.some(o=>Math.abs(o.x-x)<33&&Math.abs(o.y-y)<24))continue;
    if(hitList.some(o=>Math.hypot(Math.max(0,Math.abs(o.x-x)-15),Math.max(0,Math.abs(o.y-y)-10))<o.radius+(selected.has(o.s)?6:0)))continue;
    target={x,y,slot:i+8*pass};break
   }
  }
  if(!target&&!active)continue;
  const {x,y,slot}=target||{x:q.x,y:q.y-r-15,slot:0};
  bounds[0]=Math.min(bounds[0],x-18);bounds[1]=Math.min(bounds[1],y-14);
  bounds[2]=Math.max(bounds[2],x+18);bounds[3]=Math.max(bounds[3],y+14);
  targets.push({s,q,x,y,slot,side,active,compact,label:String(index+1).padStart(2,'0')})
 }
 selectionRings.update(hitList,targets)
}
function padRadius(w,h){return Math.max(1,Math.min(h/2-8,w/2-14))}
function renderPad(){
 if(!current()||!pad.clientWidth||!pad.clientHeight)return;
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
  const ps=sides(s).map(side=>{let [x,,z]=scenePos(s,side);return [x*r/5.7,z*r/5.7]});
  p.fillStyle=p.strokeStyle='#0086ff';p.beginPath();p.moveTo(...ps[0]);p.lineTo(...ps.at(-1));p.stroke();
  for(let q of ps){p.save();p.beginPath();p.arc(...q,5.95,0,pi*2);p.shadowColor='#00365b36';p.shadowBlur=3;p.shadowOffsetY=1;p.fill();p.shadowBlur=0;p.shadowOffsetY=0;p.strokeStyle='#fff';p.lineWidth=1.25;p.stroke();p.restore()}
 }
}
function xy(e,c=cv){let b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
let drag,pinch,points=new Map();
function spread(){let [[x,y],[a,b]]=[...points.values()];return Math.hypot(x-a,y-b)}
cv.onpointerdown=e=>{
 let [x,y]=xy(e);points.set(e.pointerId,[x,y]);cv.setPointerCapture(e.pointerId);
 if(points.size>1){pinch=spread();drag=null;return}
 const hit=hitList.slice().reverse().find(q=>Math.hypot(q.x-x,q.y-y)<=Math.max(q.r,e.pointerType==='touch'?20:13)&&Depth.visible(q,q.radius,x,y));
 drag={x,y,hit,yaw,pitch,old:hit&&selected.has(hit.s),moved:false};
 if(hit){
 const s=hit.s;
 if(!multi||!selected.has(s))choose(s);else{selected.delete(s);selected.add(s);refresh()}
 drag.start=[...selected].map(t=>({t,x:scenePos(t)[0],z:scenePos(t)[2],el:t.el}));
 drag.point=viewMap.plane(x,y,scenePos(s)[1]);drag.twist=-hit.side*s.width*rad/2
 }
};
cv.onpointermove=e=>{
 if(!points.has(e.pointerId))return;let [x,y]=xy(e);points.set(e.pointerId,[x,y]);
 if(points.size>1){let n=spread();if(pinch>2)zoom=clamp(zoom*n/pinch,.52,3.8);pinch=n;draw();return}
 if(!drag)return;
 const dx=x-drag.x,dy=y-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<4)return;
 if(!drag.moved&&drag.hit)remember();drag.moved=true;
 if(!drag.hit){if(view==='top'){drag.yaw=pi;drag.pitch=1.54}yaw=drag.yaw+dx*.008;pitch=clamp(drag.pitch+dy*.007,-1.54,1.54);view='orbit';viewButtons()}
 else{
 let s=drag.hit.s,v=viewMap.plane(x,y,scenePos(s)[1]),p=drag.point;
 const vertical=Math.abs(pitch)<.17||e.shiftKey;
 for(let o of drag.start){
 if(vertical){o.t.el=Math.round(clamp(o.el-dy/viewMap.scale/3.42*90,-90,90));if(e.shiftKey)continue}
 let xx=o.x,zz=o.z;
 if(vertical){xx-=Math.cos(yaw)*dx/viewMap.scale;zz+=Math.sin(yaw)*dx/viewMap.scale}
 else if(v&&p){let dx=v[0]-p[0],dz=v[1]-p[1],co=Math.cos(drag.twist),si=Math.sin(drag.twist);xx+=dx*co-dz*si;zz+=dx*si+dz*co}
 o.t.az=Math.round(Math.atan2(xx,-zz)/rad);o.t.d=+metres(Math.hypot(xx,zz)).toFixed(2)
 }
 window.followObjectRanges?.(e.pointerId);changed()
 }
 draw()
};
cv.onpointerup=e=>{points.delete(e.pointerId);if(drag&&!drag.moved){if(!drag.hit)choose(null);else if(multi&&drag.old)choose(drag.hit.s)}drag=null;draw()};
cv.onpointercancel=e=>{points.delete(e.pointerId);drag=null;draw()};
cv.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.52,3.8);draw()};
function viewButtons(){document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view))}
function changeView(v){view=v;[yaw,pitch]=v==='top'?[0,pi/2]:v==='front'?[pi,0]:[2.78,.31];zoom=1;viewButtons();draw()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
$('home').onclick=()=>changeView('iso');
$('speakers').onclick=()=>{showBoxes=!showBoxes;pressed($('speakers'),showBoxes);$('layout').hidden=!showBoxes;Windows.request();draw()};
function placePad(e){let [x,y]=xy(e,pad);x-=pad.clientWidth/2;y-=pad.clientHeight/2;let d=+metres(5.7*Math.hypot(x,y)/padRadius(pad.clientWidth,pad.clientHeight)).toFixed(2);
 for(let s of selected){s.az=Math.round(Math.atan2(x,-y)/rad);s.d=d}window.followObjectRanges?.(e.pointerId);changed()}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);remember();placePad(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))placePad(e)};
