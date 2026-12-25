'use strict';
// The three rails share one clock and one set of pointer semantics.
// Scrubbing previews a choice. Only release invokes its real action.
(()=>{
 const reduce=Motion.reduced,solid=matchMedia('(prefers-reduced-transparency: reduce)');
 const {sample,lerp,smooth}=Motion;
 // A short press and a hold start on the same trajectory. Releasing early
 // never rewinds the lens to its original position or opacity.
 const start=[[0,0],[16,.048],[33,.154],[50,.29],[67,.421],[84,.501],[100,.548]];
 const hold=[...start,[133,.76],[167,.967],[201,1.017],[250,1]];
 const tap=[...start,[133,.57],[181,.563],[214,.501],[248,.294],[282,.082],[319,-.014],[385,0]];
 const jump=[[0,0],[17,.096],[33,.295],[50,.47],[67,.615],[83,.719],[100,.794],[134,.865],[167,.911],
  [200,.947],[235,.975],[268,.998],[304,1.012],[363,1.023],[420,1.017],[506,1.006],[620,1]];
 const stretch=[[0,0],[18,.068],[34,.29],[66,.564],[91,.623],[115,.532],[164,.446],[210,.35],
  [250,.217],[288,.108],[329,-.014],[376,-.09],[441,-.102],[520,-.055],[610,-.008],[680,0]];
 const release=[[0,1],[16,.957],[33,.793],[51,.511],[72,.264],[98,.065],[128,-.04],[166,-.016],[210,0]];
 // The base crosses the neutral point once. The lens has its own momentum.
 const recoil=[[0,1],[17,.904],[35,.674],[55,.43],[78,.218],[104,.069],[131,-.025],[163,-.069],[196,-.045],[256,0]];
 const snap=[[0,0],[28,.178],[51,.506],[77,.814],[104,.998],[136,1.072],[168,1.061],[221,1.013],[258,.994],[316,1]];
 const accent=[0,134,255],day=[22,23,26],night=[249,249,251];
 function icon(p,b,rail,kx,ky){
  const svg=b.querySelector('svg');if(!svg)return;
  const r=svg.getBoundingClientRect();
  if(!r.width)return;
  p.save();p.translate((r.left-rail.left)*kx,(r.top-rail.top)*ky);
  p.scale(r.width*kx/24,r.height*ky/24);
  p.lineWidth=+svg.getAttribute('stroke-width')||2;p.lineJoin=p.lineCap='round';
  for(const shape of svg.children){
   let path;
   if(shape.localName==='path')path=new Path2D(shape.getAttribute('d'));
   else if(shape.localName==='rect'){
    path=new Path2D();
    const v=n=>+shape.getAttribute(n);
    path.roundRect(v('x'),v('y'),v('width'),v('height'),v('rx'))
   }else continue;
   if(svg.getAttribute('fill')!=='none')p.fill(path,'evenodd');
   if(svg.getAttribute('stroke')!=='none')p.stroke(path)
  }
  p.restore()
 }
 function lettering(p,b,rail,kx,ky){
  const s=getComputedStyle(b),fs=parseFloat(s.fontSize);if(!fs)return;
  const node=[...b.childNodes].find(n=>n.nodeType===3&&n.data.trim());
  if(!node)return;
  const range=document.createRange();range.selectNodeContents(node);
  const r=range.getBoundingClientRect(),label=node.data.trim();
  p.font=s.fontWeight+' '+fs+'px '+s.fontFamily;
  if('letterSpacing' in p)p.letterSpacing=s.letterSpacing;
  p.textAlign='center';p.textBaseline='alphabetic';
  const m=p.measureText(label);
  const offset=(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2;
  p.fillText(label,(r.left-rail.left+r.width/2)*kx,(r.top-rail.top+r.height/2)*ky+(Number.isFinite(offset)?offset:fs*.36))
 }
 // Only the glyph masks are cached. They come from the current labels,
 // translated text, font metrics and vector icons at the display scale.
 function texture(canvas,buttons,rect,items,width,height){
  const d=clamp(devicePixelRatio||1,2,3);
  const W=canvas.width=Math.round(width*d),H=canvas.height=Math.round(height*d);
  const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;
  const p=tmp.getContext('2d',{willReadFrequently:true});
  p.scale(d,d);
  for(const b of buttons){
   icon(p,b,rect,width/rect.width,height/rect.height);
   lettering(p,b,rect,width/rect.width,height/rect.height)
  }
  const raw=p.getImageData(0,0,W,H).data,alpha=new Uint8Array(W*H);
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(W,H);
  const ranges=items.map(b=>Math.round(b.end*d));
  const runs=buttons.map(()=>[]);
  let top=H,bottom=0;
  for(let j=0;j<H;j++){
   let n=0;
   for(let i=0;i<W;i++){
    const k=j*W+i,a=raw[4*k+3];if(!a)continue;
    while(n<items.length-1&&i>=ranges[n])n++;
    alpha[k]=a;runs[n].push(k);
    if(j<top)top=j;if(j>bottom)bottom=j
   }
  }
  return {ctx,image,alpha,W,H,d,ranges,runs:runs.map(r=>Uint32Array.from(r)),top,bottom}
 }
 function ink(a,w,h,x,y){
  if(x<0||x>=w-1||y<0||y>=h-1)return 0;
  const l=x|0,t=y|0,i=t*w+l,j=i+w,dx=x-l,dy=y-t;
  return (a[i]*(1-dx)+a[i+1]*dx)*(1-dy)+(a[j]*(1-dx)+a[j+1]*dx)*dy
 }
 // Draw the unmodified ink first, then bend only two narrow strips inside
 // the curved ends. Flat top/bottom edges never reflect a second copy of
 // a letter. Dispersion vanishes on a plain surface and at the outer rim.
 function paintLetters(cache,pose,weights,items){
  const {ctx,image,alpha,W,H,d,ranges,runs,top,bottom}=cache;
  const {x,y,w,h,open}=pose,dest=image.data;
  const neutral=darkMode?night:day,back=darkMode?36:250;
  const colors=weights.map(t=>accent.map((v,k)=>lerp(neutral[k],v,t)));
  dest.fill(0);
  for(let n=0;n<runs.length;n++){
   const list=runs[n],[r,g,b]=colors[n];
   for(let j=0;j<list.length;j++){
    const i=list[j],u=i*4;
    dest[u]=r;dest[u+1]=g;dest[u+2]=b;dest[u+3]=alpha[i]
   }
  }
  const cx=x*d,cy=y*d,radius=h*d/2;
  const half=Math.max(0,w*d/2-radius),depth=radius*.57;
  // A lens parked on its own icon should never reflect its corners.
  // Refraction increases continuously when crossing a label boundary.
  let distance=1;
  for(const b of items)distance=Math.min(distance,Math.abs(x-b.x)/b.w);
  const force=smooth((open-.105)/.42)*smooth((distance-.036)/.245);
  if(force>0)for(let j=Math.max(0,top-3);j<=Math.min(bottom+3,H-1);j++){
   const dy=j+.5-cy,vertical=dy/radius;
   if(Math.abs(vertical)>.79)continue;
   const cap=Math.sqrt(radius*radius-dy*dy),strength=force*(1-smooth((Math.abs(vertical)-.53)/.26));
   for(let s=-1;s<=1;s+=2){
    const edge=cx+s*(half+cap),span=Math.min(depth,cap);
    const l=Math.max(0,Math.ceil(edge-(s>0?span:0)-.5));
    const end=Math.min(W,Math.floor(edge+(s<0?span:0)-.5)+1);
    for(let i=l;i<end;i++){
     const gap=(edge-i-.5)*s,u=1-gap/span;
     if(u<=0||gap<0)continue;
     const bend=strength*span*u*u*(.42+.47*u);
     const dx=bend*s,ay=bend*vertical*.47;
     // Sample three closely spaced rays. Fade the dispersion inwards
     // before the edge, with no coloured outline outside the capsule.
     const dispersion=.072*smooth(gap/(1.7*d));
     const r=ink(alpha,W,H,i-dx*(1-dispersion),j-ay*(1-dispersion));
     const g=ink(alpha,W,H,i-dx,j-ay);
     const b=ink(alpha,W,H,i-dx*(1+dispersion),j-ay*(1+dispersion));
     const a=Math.max(r,g,b),k=4*(j*W+i);
     dest[k+3]=a;if(!a)continue;
     let n=0;while(n<colors.length-1&&i-dx>=ranges[n])n++;
     const rgb=colors[n];
     dest[k]=back+(rgb[0]-back)*r/a;
     dest[k+1]=back+(rgb[1]-back)*g/a;
     dest[k+2]=back+(rgb[2]-back)*b/a
    }
   }
  }
  ctx.putImageData(image,0,0)
 }
 function trajectory(from,b,lifted,type,t){
  const p=sample(jump,t),force=sample(type==='hold'?hold:tap,t);
  const open=force+from.open*(1-smooth(t/168))*(1-force);
  const speed=sample(stretch,t)*Math.min(1,Math.abs(b.x-from.x)/Math.max(1,b.w));
  const travel=clamp(p,0,1);
  return {x:lerp(from.x,b.x,p),y:lerp(from.y,b.y,p),
   w:lerp(from.w,b.w,travel)+(lifted-b.h)*force+b.h*speed,
   h:lerp(from.h,b.h,travel)+(lifted-b.h)*force-b.h*speed*.044,open}
 }
 const transform=({x,y,w,h},W,H)=>
  'translate3d('+(x-W/2)+'px,'+(y-H/2)+'px,0) scale('+(w/W)+','+(h/H)+')';
 function mount(el){
  const buttons=Array.from(el.querySelectorAll(':scope > button'));
  const nav=el.localName==='nav',meter=el.classList.contains('meterNav');
  el.classList.add('segmented');
  const pill=document.createElement('span'),lens=document.createElement('span'),canvas=document.createElement('canvas');
  const seat=document.createElement('span');
  pill.className='segmentPill';lens.className='segmentLens';seat.className='segmentSeat';pill.append(seat,lens);
  canvas.className='segmentInk';canvas.hidden=true;
  for(const node of [pill,canvas]){node.setAttribute('aria-hidden','true');el.append(node)}
  let cache=null,items=[],width=0,height=0,centered=false;
  let plateW=0,plateH=0;
  let pose={x:0,y:0,h:0,w:0,open:0},weights=[],base={x:0,y:0,px:0,py:0};
  let track=null,motion=null,frame=0,chosen=-1,suppressUntil=0,commit=false;
  const selection=()=>buttons.findIndex(b=>b.classList.contains(nav?'active':'on'));
  const updateAria=()=>{if(nav)buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))))};
  function measure(){
   const rect=el.getBoundingClientRect();
   if(!(rect.width&&rect.height)){items=[];cache=null;return false}
   const style=getComputedStyle(el);
   width=parseFloat(style.width)||el.offsetWidth;height=parseFloat(style.height)||el.offsetHeight;
   centered=nav&&style.position==='absolute';
   const kx=width/rect.width,ky=height/rect.height;
   items=buttons.map((b,i)=>{
    const r=b.getBoundingClientRect(),left=(r.left-rect.left)*kx,right=(r.right-rect.left)*kx;
    let x=(left+right)/2,w=right-left,h=r.height*ky,first=left,last=right;
    if(meter){
     // The buttons abut. The visual pill excludes the 3 px outer inset
     // and half of each 3 px label gutter, all of which remain tappable.
     const range=document.createRange();range.selectNodeContents(b);
     const text=range.getBoundingClientRect();
     if(text.width){
      first=(text.left-rect.left)*kx;last=(text.right-rect.left)*kx;
      x=(first+last)/2
     }
     w-=i>0&&i<buttons.length-1?3:4.5;h-=6
    }
    return {x,y:(r.top-rect.top+r.height/2)*ky,w,h,first,last}
   });
   items.forEach((b,i)=>{b.end=i===items.length-1?width:(b.last+items[i+1].first)/2});
   // Build once on layout/font changes, never on individual pointer moves.
   cache=reduce.matches||solid.matches?null:texture(canvas,buttons,rect,items,width,height);
   return true
  }
  function point(i){
   const {x,y,w,h}=items[i<0?0:i];return {x,y,w,h,open:0}
  }
  function nearest(x){
   let n=0;
   while(n<items.length-1&&x>=items[n].end)n++;
   return n
  }
  const glideAnimations=[];
  function stopGlide(){
   if(!glideAnimations.length)return;
   // Anchor an interrupted tap at its presented position. This also
   // works when the compositor ran ahead of the last pointer frame.
   const b=items[motion?.goal];
   if(b&&motion.type==='tap'){
    const ms=glideAnimations[0].currentTime??Math.max(0,performance.now()-motion.start);
    pose=trajectory(motion.from,b,plateH,'tap',ms);
    const boost=solid.matches?0:smooth(pose.open*2.07);
    pill.style.transform=transform(pose,plateW,plateH);
    seat.style.opacity=1-boost;lens.style.opacity=boost
   }
   for(const a of glideAnimations)a.cancel();
   glideAnimations.length=0
  }
  // Keep the short tap travelling on the compositor when a change of
  // page takes a long frame. The letter renderer samples the same path
  // and document time. Free drags always follow live pointer samples.
  function glide(b,W,H){
   if(motion.type!=='tap'||!pill.animate||document.timeline?.currentTime==null)return;
   const duration=680,records=[],up=[],down=[];
   for(let i=0;i<=40;i++){
    const offset=i/40;
    const q=trajectory(motion.from,b,H,'tap',offset*duration);
    const opacity=solid.matches?0:smooth(q.open*2.07);
    records.push({offset,transform:transform(q,W,H)});
    up.push({offset,opacity});down.push({offset,opacity:1-opacity})
   }
   const timing={duration,fill:'both',easing:'linear'};
   for(const [element,frames] of [[pill,records],[lens,up],[seat,down]]){
    const animation=element.animate(frames,timing);
    animation.startTime=motion.start;
    glideAnimations.push(animation)
   }
  }
  function showPose(active){
   const {x,y,w,h,open}=pose;
   pill.hidden=chosen<0&&!active;if(pill.hidden)return;
   // Size the surface once. The compositor can translate and stretch
   // the lens without requesting layout or re-rasterising its shadow.
   const b=items[motion?.goal??chosen]||items[0];
   const H=active?height*116/98:h,W=active?b.w+H-b.h:w;
   if(W!==plateW){plateW=W;pill.style.width=W+'px'}
   if(H!==plateH){plateH=H;pill.style.height=H+'px'}
   const boost=solid.matches?0:smooth(open*2.07);
   if(!glideAnimations.length){
    pill.style.transform=transform(pose,W,H);
    seat.style.opacity=1-boost;lens.style.opacity=boost;
    if(active)glide(b,W,H)
   }
   if(!active)return;
   // Glass stays attached to the plate. Only actual traction moves
   // the entire surface and its backdrop. The inward bend during a tap
   // is rendered inside the travelling lens.
   const pull=base.px||base.py||base.x||base.y;
   if(pull||motion?.type!=='tap'&&open>.55){
    const pressure=smooth((open-.55)/.45);
    const sx=1-.011*pressure+.065*Math.abs(base.px)-.054*Math.abs(base.py);
    const sy=1-.021*pressure-.065*Math.abs(base.px)+.046*Math.abs(base.py);
    el.style.transform=(centered?'translateX(-50%) ':'')+'translate3d('+base.x+'px,'+base.y+'px,0) scale('+sx+','+sy+')'
   }else if(el.style.transform)el.style.removeProperty('transform');
   const crossing=motion?.type!=='tap'||items.every(b=>Math.abs(b.x-x)>b.w*.036);
   if(cache&&crossing&&(boost>.002||motion?.type==='hold')){
    const redraw=canvas.hidden||!cache.lastColors||Math.abs(cache.lastX-x)>.009||Math.abs(cache.lastY-y)>.009||
     Math.abs(cache.lastW-w)>.009||Math.abs(cache.lastH-h)>.009||cache.dark!==darkMode||
     weights.some((v,i)=>Math.abs(cache.lastColors[i]-v)>.001);
    if(redraw){
     paintLetters(cache,pose,weights,items);
     Object.assign(cache,{lastX:x,lastY:y,lastW:w,lastH:h,lastColors:weights,dark:darkMode})
    }
    if(canvas.hidden){el.classList.add('bending');canvas.hidden=false}
   }else if(!canvas.hidden){el.classList.remove('bending');canvas.hidden=true}
  }
  function idle(){
   stopGlide();cancelAnimationFrame(frame);frame=0;motion=null;
   el.classList.remove('bending','tracking');el.style.removeProperty('transform');
   canvas.hidden=true;chosen=selection();weights=buttons.map((_,i)=>+(i===chosen));
   base={x:0,y:0,px:0,py:0};
   updateAria();
   if(items.length){pose=point(chosen);showPose(false)}
  }
  function refresh(){
   stopGlide();
   if(!measure()){
    if(track)end(null,true);
    idle();return
   }
   if(!track&&!motion)idle()
  }
  function queue(){if(!frame&&!reduce.matches)frame=requestAnimationFrame(tick)}
  function animate(type,goal,now,from=pose){
   stopGlide();
   const visit=motion?.type==='hold'&&motion.goal===goal;
   const done=visit?Math.max(0,motion.prev-motion.start):0;
   if(type==='tap'){
    // A first visit to the analyser can cost a paint. Start on the
    // document timeline now, retaining progress already seen on press.
    now=Math.max(now,performance.now()-done-24)
   }
   motion={type,goal,from:{...from},base:{...base},start:now,prev:now};
   if(type==='tap'&&items[goal]){
    // Queue the compositor immediately, even before the next rAF.
    const t=Math.max(0,performance.now()-now);
    pose=trajectory(from,items[goal],height*116/98,type,t);
    weights=buttons.map((_,i)=>+(i===goal));
    showPose(true)
   }
   queue()
  }
  function tick(now){
   frame=0;
   if(!motion||reduce.matches||!items.length){idle();return}
   const {type,goal,start,from}=motion;
   const t=Math.max(0,now-start),dt=clamp(now-motion.prev,1,50);
   motion.prev=now;
   const b=items[goal];if(!b){idle();return}
   let target=goal,open=0,p=0,finish=false;
   // 116 px lens / 98 px rail. Below the lens the two curved returns
   // leave an 82 px inner face.
   const lifted=height*116/98;
   if(type==='drag'&&track){
    const a=track;target=a.target;
    const decay=.030,omega=.036,c0=Math.cos(omega*dt),s0=Math.sin(omega*dt),d0=Math.exp(-dt*decay);
    const error=pose.x-a.finger,phase=(a.v+decay*error)/omega;
    const offset=d0*(error*c0+phase*s0);
    a.v=clamp(d0*omega*(phase*c0-error*s0)-decay*offset,-3,3);
    const goalX=clamp(a.finger+offset,items[0].x-b.h*.35,items.at(-1).x+b.h*.35);
    const follow=1-Math.exp(-dt/32);
    let settled=true;
    for(const key of ['x','y','px','py']){
     base[key]=lerp(base[key],a.pull[key],follow);
     if(Math.abs(base[key]-a.pull[key])>.003)settled=false
    }
    a.speed+= (clamp(a.v/1.65,-1,1)-a.speed)*follow;
    const drive=Math.abs(a.speed);
    open=lerp(from.open,1,sample(hold,t));
    const c=items[target];
    const width=c.w+open*(lifted-c.h)+drive*c.h*.34;
    const h=c.h+(lifted-c.h)*open-.054*c.h*drive;
    pose={x:goalX,y:c.y,w:lerp(pose.w,width,1-Math.exp(-dt/38)),
     h:lerp(pose.h,h,1-Math.exp(-dt/20)),open};
    finish=t>=292&&settled&&Math.abs(error)<.017&&Math.abs(a.v)<.002&&Math.abs(pose.w-width)<.02&&drive<.002
   }else if(type==='up'){
    p=sample(snap,t);
    const residual=sample(release,t),returning=sample(recoil,t);
    for(const key of ['x','y','px','py'])base[key]=motion.base[key]*returning;
    pose={x:lerp(from.x,b.x,p),y:lerp(from.y,b.y,p),
     w:lerp(b.w,from.w,residual),h:lerp(b.h,from.h,residual),open:from.open*residual};
    finish=t>=316
   }else{
    const prior=1-smooth(t/168);
    for(const key of ['x','y','px','py'])base[key]=motion.base[key]*prior;
    pose=trajectory(from,b,lifted,type,t);
    finish=t>=680||Math.abs(b.x-from.x)<.01&&t>=391
   }
   const colorTime=type==='drag'?26:13;
   weights=weights.map((v,i)=>lerp(v,+(target===i),1-Math.exp(-dt/colorTime)));
   showPose(true);
   if(!finish)queue();else if(!track)idle()
  }
  function stopExit(){
   stopGlide();
   for(const a of pill.getAnimations())a.cancel()
  }
  function sync(){
   const next=selection();updateAria();
   if(commit||track||chosen===next)return;
   if(next<0||reduce.matches||!items.length){
    if(next<0&&chosen>=0&&!reduce.matches&&items.length){
     const previous=transform(pose,plateW,plateH),W=plateW,H=plateH;
     idle();pill.hidden=false;pill.style.transform=previous;
     plateW=W;plateH=H;pill.style.width=W+'px';pill.style.height=H+'px';
     const exit=pill.animate([{opacity:1,transform:previous},{opacity:.65,transform:previous+' scale(1.045)',offset:.27},
       {opacity:0,transform:previous+' scale(.83)'}],
       {duration:195,easing:'cubic-bezier(.22,.67,.28,1)'});
     exit.onfinish=()=>{if(chosen<0&&!track)pill.hidden=true}
    }else idle();
    return
   }
   stopExit();
   const from=chosen<0?point(next):pose;
   chosen=next;animate('tap',next,performance.now(),from)
  }
  function down(e){
   if(track||e.button!==0||!e.isPrimary)return;
   if(!items.length&&!measure())return;
   const rect=el.getBoundingClientRect(),start=performance.now();
   if(!rect.width)return;
   const ratio=width/rect.width,local=(e.clientX-rect.left)*ratio,k=nearest(local);
   const b=buttons[k];if(!b||b.disabled)return;
   stopExit();
   track={id:e.pointerId,start,x:e.clientX,y:e.clientY,local,swipe:false,
    finger:items[k].x,v:0,speed:0,target:k,origin:k,ratio,from:chosen<0?point(k):{...pose},
    pull:{x:0,y:0,px:0,py:0}};
   el.classList.add('tracking');
   // Capture on the rail, even if the initial press was in a gutter.
   try{el.setPointerCapture(e.pointerId)}catch{}
   if(!reduce.matches)animate('hold',k,start,track.from)
  }
  function move(e){
   const a=track;if(!a||a.id!==e.pointerId||!items.length)return;
   const delta=(e.clientX-a.x)*a.ratio,dy=e.clientY-a.y;
   if(!a.swipe&&Math.hypot(delta,dy)<3)return;
   const local=a.local+delta;
   const origin=items[a.origin].x;
   const x=local+(origin-a.local)*Math.exp(-Math.abs(delta)/height);
   const left=items[0].x,right=items.at(-1).x,stop=clamp(x,left,right);
   // The lens stops at the end choice. Further displacement pulls against
   // the plate, at much higher resistance than the round controls.
   const over=x-stop,px=Math.tanh(over/(height*9.6)),py=Math.tanh(dy/(height*5));
   const travel=Math.tanh(delta/(height*2.7));
   const factor=el.id==='viewChoices'?.54:1;
   a.pull={x:factor*height*(.6*px+.034*travel),y:height*.068*py,px:factor*px,py};
   a.finger=stop+height*.043*Math.tanh(over/(height*1.7));
   a.target=nearest(local);
   if(!a.swipe){
    a.swipe=true;animate('drag',a.origin,a.start,a.from)
   }
   if(reduce.matches){pose=point(a.target);showPose(false)}else queue()
  }
  function end(e,cancel=false){
   const a=track;if(!a||e?.pointerId!=null&&e.pointerId!==a.id)return;
   if(!cancel&&e)move(e);
   track=null;const now=performance.now();suppressUntil=now+520;
   if(el.hasPointerCapture(a.id))el.releasePointerCapture(a.id);
   const k=a.target;
   if(!cancel&&!buttons[k].disabled){
    commit=true;
    try{buttons[k].click()}finally{commit=false}
   }
   chosen=selection();updateAria();
   if(reduce.matches||chosen<0||!items.length){idle();return}
   if(!a.swipe&&!cancel&&now-a.start<=100)animate('tap',chosen,a.start,a.from);
   else animate('up',chosen,now)
  }
  el.addEventListener('pointerdown',down);
  el.addEventListener('pointermove',move,{passive:true});
  el.addEventListener('pointerup',e=>end(e));
  for(const ev of ['pointercancel','lostpointercapture'])el.addEventListener(ev,e=>end(e,true));
  el.addEventListener('click',e=>{
   if(!commit&&e.detail>0&&performance.now()<suppressUntil){
    e.preventDefault();e.stopImmediatePropagation()
   }
  },true);
  el.addEventListener('keydown',e=>{
   const k=buttons.indexOf(e.target);if(k<0||track)return;
   const next=({ArrowRight:k+1,ArrowLeft:k-1,Home:0,End:buttons.length-1})[e.key];
   if(next===undefined)return;
   e.preventDefault();
   const b=buttons[clamp(next,0,buttons.length-1)];b.focus({preventScroll:true});b.click()
  });
  window.addEventListener('blur',()=>end(null,true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)end(null,true)});
  const observer=new MutationObserver(sync);
  const labels=new MutationObserver(refresh);
  const sizes=new ResizeObserver(refresh);
  for(const b of buttons){
   observer.observe(b,{attributes:true,attributeFilter:['class']});
   labels.observe(b,{subtree:true,childList:true,characterData:true});sizes.observe(b)
  }
  sizes.observe(el);
  reduce.addEventListener('change',()=>{end(null,true);idle();refresh()});
  solid.addEventListener('change',()=>{end(null,true);idle();refresh()});
  window.addEventListener('resize',refresh);
  document.fonts.ready.then(refresh);
  refresh();idle()
 }
 for(const item of document.querySelectorAll('nav,.meterNav,#viewChoices'))mount(item)
})();
