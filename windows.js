'use strict';
// Geometry is in room coordinates. A window's saved rectangle is its
// preferred placement, not a size temporarily imposed by a small viewport.
const Windows=(()=>{
 const room=$('room'),panel=$('panel'),inspector=$('inspector'),desk=$('meterDesk'),modal=$('modal');
 const railKeys=[$('add2'),$('languageKey')],panes=[panel,...railKeys,inspector,desk];
 const header=$('menu').closest('header');
 const player=document.querySelector('footer'),monitor=player.querySelector('.monitor');
 const fixed=[$('tools'),$('layout'),$('hud'),$('showInspect')];
 const saved=new Map(),entrances=new Map(),visible=new Set(),scrollbars=[];
 const gap=12;
 let enabled=false,dragging=null,dirty=false,frame=0;
 function rect(x,y,w,h){return {x,y,w,h,r:x+w,b:y+h}}
 const box=p=>rect(p.offsetLeft,p.offsetTop,p.offsetWidth,p.offsetHeight);
 const overlap=(a,b)=>a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y;
 function inRoom(p){
  const a=room.getBoundingClientRect(),b=p.getBoundingClientRect();
  const x=Math.floor(b.x-a.x),y=Math.floor(b.y-a.y);
  return rect(x,y,Math.ceil(b.right-a.x)-x,Math.ceil(b.bottom-a.y)-y)
 }
 function pad(b,d=gap){return rect(b.x-d,b.y-d,b.w+2*d,b.h+2*d)}
 function locks(except){
  const blocks=fixed.filter(p=>p.offsetWidth&&!p.hasAttribute('data-park')).map(p=>pad(inRoom(p)));
  for(const p of [panel,...railKeys,inspector]){
   if(p!==except&&!p.hidden&&p.offsetWidth&&!exits.has(p))blocks.push(pad(box(p)))
  }
  return blocks
 }
 // Anchor to the unscaled left tangent of the sidebar toggle, even as it
 // springs. Independent controls reserve only their own circular footprints.
 function pinRail(W,H){
  if(panel.hidden||exits.has(panel))return;
  const x=parseFloat(getComputedStyle(header).paddingLeft);
  room.style.setProperty('--rail-x',x+'px');
  const d=$('menu').offsetWidth,margin=parseFloat(getComputedStyle(room).getPropertyValue('--margen-inferior-flotante'));
  const left=Math.floor(x),maxWidth=Math.max(0,W-2*x),old=saved.get(panel);
  panel.style.width='';panel.style.maxWidth=maxWidth+'px';
  const w=Math.min(maxWidth,old?.w||panel.offsetWidth);
  let top=3,limit=H-margin;
  for(const c of fixed){
   if(!c.offsetWidth||c.hasAttribute('data-park'))continue;
   const b=pad(inRoom(c));
   if(b.x>=x+w||b.r<=left)continue;
   if(b.y<H*.48)top=Math.max(top,b.b);
   else if(b.x<x+d)limit=Math.min(limit,b.y)
  }
  // In very short landscape windows, retain at least the title and a
  // scrollable row. Let the camera controls use the other side if needed.
  if(limit-2*(d+gap)-top<104){
   for(const c of fixed){
    if(!c.offsetWidth)continue;
    const r=pad(inRoom(c));
    if(r.x<x+w&&r.r>left&&(r.y<H*.48||r.x<x+d))park(c)
   }
   top=3;limit=H-margin
  }
  const keyGap=limit-top<2*d+3*gap+106?Math.max(5,Math.min(gap,(limit-top-2*d-98)/2)):gap;
  const y2=limit-d,y1=y2-keyGap-d;
  railKeys[1].style.top=y2+'px';railKeys[0].style.top=y1+'px';
  const maxH=Math.max(1,y1-keyGap-top);
  Object.assign(panel.style,{top:top+'px',height:Math.min(maxH,old?.h||maxH)+'px',width:w+'px'});
 }
 function linkRail(){
  for(const el of railKeys){
   if(panel.hidden===el.hidden)continue;
   el.hidden=panel.hidden;
   if(el.hidden&&visible.has(el))hide(el);
   else if(!el.hidden)interrupt(el)
  }
 }
 function minimum(p,w,h){
  const mw=p===panel?211:p===modal?252:218;
  const mh=p===panel?126:p===modal?165:p.classList.contains('mini')?48:148;
  return [Math.min(w,mw),Math.min(h,mh)]
 }
 function write(p,B){
  if(p===modal){p.style.margin='0';p.style.bottom='auto'}
  Object.assign(p.style,{left:B.x+'px',top:B.y+'px',right:'auto',width:B.w+'px',height:B.h+'px'})
 }
 function clear(p){
  for(const key of ['left','top','right','bottom','width','height','margin'])p.style[key]=''
 }
 function reset(p){saved.delete(p);clear(p);request()}
 // Sweep the free horizontal intervals. For each span, subtract the y
 // intervals of obstacles it crosses. This also handles restored sessions
 // and portrait/landscape changes without placing a panel over a control.
 function fit(want,blocks,W,H,min,anchor='left'){
  if(!W||!H)return null;
  const [mw,mh]=min,xs=[0,W];
  for(const b of blocks){
   if(b.x>0&&b.x<W)xs.push(b.x);
   if(b.r>0&&b.r<W)xs.push(b.r)
  }
  let result=null,best=Infinity;
  function consider(l,t,r,b){
   if(r-l<mw||b-t<mh)return;
   const w=Math.min(want.w,r-l),h=Math.min(want.h,b-t);
   const x=clamp(want.x+Math.round((want.w-w)*(anchor==='right'?1:anchor==='center'?.5:0)),l,r-w);
   const y=clamp(want.y,t,b-h);
   const cost=9*(1-w*h/(want.w*want.h))+Math.abs(x-want.x)/W+Math.abs(y-want.y)/H;
   if(cost<best){best=cost;result=rect(x,y,w,h)}
  }
  blocks=[...blocks].sort((a,b)=>a.y-b.y);
  for(const l of xs)for(const r of xs){
   if(r-l<mw)continue;
   let top=0;
   for(const b of blocks){
    if(b.x>=r||b.r<=l||b.b<=top)continue;
    consider(l,top,r,Math.min(H,b.y));top=Math.max(top,b.b)
   }
   consider(l,top,r,H)
  }
  return result
 }
 function place(p,blocks,W,H){
  const natural=box(p),old=saved.get(p);
  const want=old?rect(old.x,old.y,old.w,p.classList.contains('mini')?natural.h:old.h):natural;
  if(!want.w||!want.h)return false;
  const [w,h]=minimum(p,want.w,want.h);
  const B=fit(want,blocks,W,H,[Math.min(W,w),Math.min(H,h)],p===inspector?'right':'left');
  if(!B)return false;
  write(p,B);
  const occupied=box(p);
  if(occupied.r>W+.5||occupied.b>H+.5||blocks.some(q=>overlap(occupied,q)))return false;
  blocks.push(pad(occupied));return true
 }
 function park(p){p.setAttribute('data-park','')}
 function unpark(p){p.removeAttribute('data-park')}
 function arrange(){
  frame=0;
  if(!enabled||dragging){dirty=true;return}
  dirty=false;
  $('menu').setAttribute('aria-expanded',String(!panel.hidden&&!room.hidden));
  const W=room.clientWidth,H=room.clientHeight;
  if(W&&H){
   for(const p of fixed)unpark(p);
   linkRail();pinRail(W,H);
   if(!exits.has(inspector)){
    unpark(inspector);clear(inspector);
    if(!inspector.hidden){
     let ok=place(inspector,locks(inspector),W,H);
     if(!ok){
      for(const f of [$('layout'),$('showInspect'),$('tools'),$('hud')]){
       if(!f.offsetWidth)continue;
       park(f);clear(inspector);
       if(place(inspector,locks(inspector),W,H)){ok=true;break}
      }
     }
     if(!ok)park(inspector)
    }
   }
   $('menu').setAttribute('aria-expanded',String(!panel.hidden&&!!panel.offsetWidth));
   if(!glassPanel.hidden)positionPopover();
   drawWaves();draw();Optics.schedule()
  }
  positionMeter();
  if(modal.open)placeDialog();
  for(const el of [...panes,modal,$('showInspect'),$('results'),$('pair')]){
   const now=!el.hidden&&!!el.offsetWidth&&!exits.has(el);
   if(now&&!visible.has(el))reveal(el);
   if(now)visible.add(el);
   else{visible.delete(el);entrances.get(el)?.cancel()}
  }
  for(const roll of scrollbars)roll.update()
 }
 function request(){
  if(!enabled||dragging){dirty=true;return}
  if(!frame)frame=requestAnimationFrame(arrange)
 }
 // Overlays own the top layer. Their only boundary is the viewport.
 // The meter spans the monitor strip, including the player's outer
 // padding. A change in the selected output or safe area can move either
 // boundary. Read the layout box, never a pressed key's scaled bounds.
 function positionMeter(){
  if(desk.hidden)return;
  const bar=player.getBoundingClientRect(),group=monitor.getBoundingClientRect();
  const stacked=getComputedStyle(player).display==='grid';
  const start=stacked?bar.left:group.width?group.left:bar.right-320;
  const w=Math.min(bar.width,Math.max(244,bar.right-start));
  const gap=13,available=Math.max(0,bar.top-gap-8);
  Object.assign(desk.style,{
   right:(innerWidth-bar.right)+'px',bottom:(innerHeight-bar.top+gap)+'px',
   width:w+'px',height:Math.min(413,available)+'px'
  })
 }
 function positionPopover(){
  const btn=glassButton.getBoundingClientRect(),bar=glassButton.closest('header').getBoundingClientRect();
  const w=glassPanel.offsetWidth,h=glassPanel.offsetHeight;
  const x=clamp(Math.round(btn.x-bar.x+(btn.width-w)/2),10,bar.width-w-10);
  const y=clamp(Math.round(btn.bottom-bar.top+12),4,innerHeight-bar.top-h-10);
  glassPanel.style.left=x+'px';glassPanel.style.top=y+'px'
 }
 function placeDialog(){
  if(!modal.open||exits.has(modal)||dragging===modal)return;
  clear(modal);
  const manual=!modal.hasAttribute('data-info')&&saved.get(modal);
  if(!manual)return; // auto margins centre the native dialog
  const w=Math.min(innerWidth-16,manual.w),h=Math.min(innerHeight-16,manual.h);
  write(modal,rect(clamp(manual.x,8,innerWidth-w-8),clamp(manual.y,8,innerHeight-h-8),w,h))
 }
 const exits=new WeakMap(),origins=new WeakMap();
 let trigger=null,objectPoint=null;
 function center(el){
  if(!el?.isConnected||!el.offsetWidth)return;
  const r=el.getBoundingClientRect();
  return {x:r.x+r.width/2,y:r.y+r.height/2}
 }
 document.addEventListener('click',e=>{
  const key=e.target.closest?.('button,select');
  if(key&&!modal.contains(key)&&key.offsetWidth)trigger=key
 },true);
 document.addEventListener('pointerdown',e=>{
  if(e.target===cv||e.target.closest?.('.pick,.sub canvas,#showInspect'))objectPoint={x:e.clientX,y:e.clientY}
 },true);
 function origin(el){
  if(el===panel||railKeys.includes(el))return center($('menu'));
  if(el===desk)return center($('levels'));
  if(el===glassPanel)return center(glassButton);
  if(el===inspector)return center($('showInspect'))||objectPoint;
  if(el===modal)return center(trigger)||origins.get(modal);
  if(el===$('pair'))return center($('pairTab'));
  if(el===$('inside'))return center($('collapse'));
  if(el===$('masterOptions'))return center($('format'));
  if(el.classList.contains('extra'))return center(el.closest('.track')?.querySelector('.fold'));
 }
 function interrupt(el){
  const a=exits.get(el);
  if(!a)return;
  exits.delete(el);a.cancel();el.removeAttribute('data-leaving')
 }
 function hide(el,finish){
  if(exits.has(el))return;
  entrances.get(el)?.cancel();entrances.delete(el);
  el.setAttribute('data-leaving','');
  // Logical visibility can change immediately for layout. The old panel
  // is kept inert for a few frames to play its return transition.
  if(reduceMotion.matches||!el.offsetWidth){
   el.removeAttribute('data-leaving');finish?.();return
  }
  const target=el===modal?origins.get(el)||origin(el):origin(el)||origins.get(el);
  const a=Motion.conceal(el,target);
  exits.set(el,a);
  a.onfinish=()=>{
   if(exits.get(el)!==a)return;
   interrupt(el);finish?.()
  }
 }
 function openDialog(info){
  interrupt(modal);saved.delete(modal);clear(modal);
  modal.toggleAttribute('data-info',!!info);
  if(!modal.open)modal.showModal();
  else reveal(modal)
 }
 function dismiss(){
  if(modal.open)hide(modal,()=>{modal.close();visible.delete(modal)})
 }
 modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 function reveal(el){
  interrupt(el);entrances.get(el)?.cancel();
  const point=origin(el);
  if(point)origins.set(el,point);
  flash(el,true);
  if(reduceMotion.matches)return;
  const b=el.getBoundingClientRect();
  el.style.transformOrigin=point?clamp(point.x-b.left,0,b.width)+'px '+clamp(point.y-b.top,0,b.height)+'px':'50% 0';
  // The tray grows downwards from its top edge. Most of the travel
  // finishes by 200 ms, followed by a small damped correction.
  const a=el.animate([
   {offset:0,scale:'.38 .18',opacity:0},
   {offset:.11,scale:'.56 .46',opacity:.32},
   {offset:.235,scale:'.81 .786',opacity:.76},
   {offset:.36,scale:'.963 .958',opacity:.96},
   {offset:.49,scale:'1.008 1.012',opacity:1},
   {offset:.63,scale:'1.006 1.007',opacity:1},
   {offset:.84,scale:'.999 .999',opacity:1},
   {offset:1,scale:'1',opacity:1}
  ],{duration:Motion.timings.open,easing:'linear'});
  entrances.set(el,a);
  a.finished.catch(()=>{}).then(()=>{if(entrances.get(el)===a)entrances.delete(el);Optics.schedule()})
 }
 // Constrain the swept edges, not just the final rectangle. A single
 // large pointermove cannot tunnel to the other side of another window.
 function sweep(prev,want,blocks,W,H,edge){
  const move=edge==='move',west=edge.includes('w'),north=edge.includes('n');
  let {x,y,r,b}=want;
  for(const q of blocks)if(prev.y<q.b&&prev.b>q.y){
   if(prev.r<=q.x&&r>q.x){r=q.x;if(move)x=r-prev.w}
   if(prev.x>=q.r&&x<q.r){x=q.r;if(move)r=x+prev.w}
  }
  x=Math.max(0,x);r=Math.min(W,r);
  if(move){x=clamp(x,0,W-prev.w);r=x+prev.w}
  if(!move&&west)r=prev.r;
  for(const q of blocks)if(x<q.r&&r>q.x){
   if(prev.b<=q.y&&b>q.y){b=q.y;if(move)y=b-prev.h}
   if(prev.y>=q.b&&y<q.b){y=q.b;if(move)b=y+prev.h}
  }
  y=Math.max(0,y);b=Math.min(H,b);
  if(move){y=clamp(y,0,H-prev.h);b=y+prev.h}
  if(!move&&north)b=prev.b;
  const final=rect(x,y,r-x,b-y);
  return blocks.some(q=>overlap(final,q))?prev:final
 }
 function start(e,p,grip,edge){
  if(p.hasAttribute('data-info')||exits.has(p)||dragging||e.button!==0||e.target.closest('button,select,input'))return;
  entrances.get(p)?.finish();
  const id=e.pointerId,ox=e.clientX,oy=e.clientY,base=box(p),dialog=p===modal;
  const {x,y,w,h,r,b}=base;
  const W=dialog?innerWidth:room.clientWidth,H=dialog?innerHeight:room.clientHeight;
  const [minW,minH]=minimum(p,w,h);
  const blocks=dialog?[]:locks(p);
  if(p!==panel&&e.shiftKey)edge='move';
  let started=false,prev=base;
  const pressedAt=e.timeStamp;
  grip.setPointerCapture(id);dragging=p;
  function move(ev){
   if(ev.pointerId!==id)return;
   const dx=Math.round(ev.clientX-ox),dy=Math.round(ev.clientY-oy);
   if(!started&&Math.hypot(dx,dy)<2)return;
   if(!started){
    if(p!==panel&&ev.timeStamp-pressedAt>=380)edge='move';
    started=true;p.classList.add('moving');p.dataset.dragging=edge;
    if(p!==panel)write(p,base)
   }
   let want;
   if(edge==='move')want=rect(clamp(x+dx,0,W-w),clamp(y+dy,0,H-h),w,h);
   else{
    const west=edge[1]==='w',north=edge[0]==='n';
    const nw=clamp(w+(west?-dx:dx),minW,west?r:W-x);
    const nh=clamp(h+(north?-dy:dy),minH,north?b:H-y);
    want=rect(west?r-nw:x,north?b-nh:y,nw,nh)
   }
   const next=sweep(prev,want,blocks,W,H,edge);
   if(next.x===prev.x&&next.y===prev.y&&next.w===prev.w&&next.h===prev.h)return;
   if(p===panel){p.style.width=next.w+'px';p.style.height=next.h+'px'}
   else write(p,next);
   prev=next;Optics.schedule();
   if(edge!=='move'){if(p===inspector)renderPad();if(p===panel)drawWaves()}
  }
  function end(ev){
   if(ev.pointerId!=null&&ev.pointerId!==id)return;
   dragging=null;
   grip.removeEventListener('pointermove',move);
   for(const type of ['lostpointercapture','pointerup','pointercancel'])grip.removeEventListener(type,end);
   window.removeEventListener('blur',end);
   p.classList.remove('moving');delete p.dataset.dragging;
   if(started){
    const B=box(p);
    if(p===inspector&&p.classList.contains('mini'))B.h=saved.get(p)?.h|| Math.max(148,room.clientHeight-13);
    saved.set(p,B);if(p===panel)request();draw();Optics.schedule()
   }
   if(dirty)request()
  }
  grip.addEventListener('pointermove',move);
  for(const type of ['lostpointercapture','pointerup','pointercancel'])grip.addEventListener(type,end);
  window.addEventListener('blur',end)
 }
 function install(p){
  p.querySelector('.grip')?.remove();
  const title=p.querySelector('.panelTitle,#dragbar');
  if(p===panel)title.ondblclick=e=>{if(!e.target.closest('button'))reset(panel)};
  for(const edge of p===panel?['se']:['move','nw','ne','sw','se']){
   const el=edge==='move'?title:document.createElement('div');
   if(el!==title){el.className='grip '+edge;el.dataset.edge=edge;el.setAttribute('aria-hidden','true');p.append(el)}
   el.onpointerdown=e=>start(e,p,el,edge);
   el.ondblclick=e=>{if(!p.hasAttribute('data-info')&&!e.target.closest('button'))reset(p)}
  }
  if(p===modal)p.addEventListener('close',()=>{if(!modal.open){saved.delete(modal);clear(modal);origins.delete(modal);visible.delete(modal)}});
  const ro=new ResizeObserver(()=>{
   if(!p.offsetWidth||p===dragging)return;
   if(p===panel)drawWaves();if(p===inspector)renderPad();
   if(p===panel||p===inspector)draw();
   Optics.schedule()
  });ro.observe(p)
 }
 // A slim, draggable scroll indicator floats above the scroll content,
 // with no reserved gutter. Native wheel, touch and keyboard still work.
 function attachScroll(scroll,host,owner){
  const rail=document.createElement('div'),thumb=document.createElement('i');
  rail.className='indicator';rail.setAttribute('aria-hidden','true');rail.append(thumb);host.append(rail);
  scroll.classList.add('autoScroll');
  if(scroll===$('pair'))rail.style.position='fixed';
  let timer,waiting,held=null,touch=null,ratio=0,size=0,travel=0,limit=0;
  let frame=0,previous=0,last=0,drive=0,pull=0,release=null,restTimer=0;
  function paint(){
   if(rail.hidden)return;
   const pos=clamp(scroll.scrollTop,0,limit)*ratio;
   const shape=reduceMotion.matches?{top:pos,size}:Motion.indicator(size,travel,pos,drive,pull);
   thumb.style.height=shape.size+'px';thumb.style.transform='translate3d(0,'+shape.top+'px,0)'
  }
  function animate(t){
   frame=0;
   drive*=Math.exp(-Math.max(0,t-last)/83);last=t;
   if(Math.abs(drive)<.08)drive=0;
   if(release){
    const u=clamp((t-release.at)/Motion.timings.scrollReturn,0,1);
    // The end stop stays fixed, including through the slight rebound.
    pull=release.from*(1+9*u)*Math.exp(-9*u)*(1-u*u);
    if(u===1){release=null;pull=0}
   }
   paint();
   if(!rail.hidden&&(drive||release))frame=requestAnimationFrame(animate)
  }
  function startFrame(){
   if(!frame){last=performance.now();frame=requestAnimationFrame(animate)}
  }
  function settle(){
   clearTimeout(restTimer);
   if(!pull||release)return;
   release={at:performance.now(),from:pull};startFrame()
  }
  function tension(distance){
   if(reduceMotion.matches||rail.hidden)return;
   release=null;pull=distance;paint();
   clearTimeout(restTimer);
   if(!held&&!touch&&pull)restTimer=setTimeout(settle,76)
  }
  function update(){
   const h=scroll.clientHeight,n=scroll.scrollHeight,hidden=h<10||n<=h+1;
   rail.hidden=hidden;
   limit=Math.max(0,n-h);
   const value=clamp(scroll.scrollTop,0,limit);
   scroll.classList.toggle('scrollable',!hidden);
   scroll.classList.toggle('underTop',!hidden&&value>4);
   scroll.classList.toggle('underBottom',!hidden&&limit-value>5);
   if(hidden){previous=drive=pull=ratio=0;release=null;return}
   const top=scroll===host?0:scroll.offsetTop;
   const inset=Math.min(h*.18,clamp(h*.052,10,21)),extent=h-2*inset;
   size=Math.min(extent-1,Math.max(Math.min(22,extent*.55),extent*h/n));
   travel=extent-size;ratio=travel/limit;
   rail.style.top=(top+inset)+'px';rail.style.height=extent+'px';
   if(value!==previous&&!reduceMotion.matches){
    drive+=(value-previous)*ratio;startFrame()
   }
   previous=value;
   if(pull<0&&value>1||pull>0&&value<limit-1){pull=0;release=null}
   paint()
  }
  function show(opening=false,user=false){
   update();clearTimeout(timer);
   if(opening||user){clearTimeout(waiting);waiting=null;rail.classList.remove('pending')}
   if(opening&&!reduceMotion.matches){
    rail.classList.add('pending');rail.classList.remove('lit','hint');
    // In barra.mov the first glint follows the opening by ~410 ms.
    waiting=setTimeout(()=>{
     waiting=null;rail.classList.remove('pending');update();
     if(rail.hidden||owner.hidden||!owner.offsetWidth)return;
     rail.classList.add('hint','lit');
     timer=setTimeout(()=>rail.classList.remove('lit','hint'),Motion.timings.scrollFade+Motion.timings.scrollStay)
    },Motion.timings.scrollDelay);
    return
   }
   if(waiting||rail.hidden)return;
   if(user)rail.classList.remove('hint');
   rail.classList.add('lit');
   if(!held)timer=setTimeout(()=>rail.classList.remove('lit','hint'),Motion.timings.scrollStay)
  }
  scroll.addEventListener('scroll',()=>show(false,true),{passive:true});
  // Keep native momentum and keyboard scrolling. Track the extra gesture
  // distance separately because scrollTop stops changing at a boundary.
  function wheel(e){
   if(e.ctrlKey||e.shiftKey||!e.deltaY||held||rail.hidden)return;
   const step=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?scroll.clientHeight:1);
   const pos=clamp(scroll.scrollTop,0,limit),raw=pos+step;
   const extra=raw-clamp(raw,0,limit);
   if(e.currentTarget===rail){e.preventDefault();scroll.scrollTop=raw}
   if(extra||pull){
    show(false,true);tension(extra+(extra*pull>0?pull:0))
   }
  }
  scroll.addEventListener('wheel',wheel,{passive:true});
  rail.addEventListener('wheel',wheel,{passive:false});
  scroll.addEventListener('touchstart',e=>{
   if(held||rail.hidden||e.touches.length!==1||e.target.closest('.rangeUI,#pad,input[type=range]'))return;
   touch={y:e.touches[0].clientY,at:clamp(scroll.scrollTop,0,limit)}
  },{passive:true});
  scroll.addEventListener('touchmove',e=>{
   if(!touch||e.touches.length!==1)return;
   const raw=touch.at+touch.y-e.touches[0].clientY;
   const extra=raw-clamp(raw,0,limit);
   if(extra||pull){show(false,true);tension(extra)}
  },{passive:true});
  function touchEnd(){if(touch){touch=null;settle();show()}}
  for(const key of ['touchend','touchcancel'])scroll.addEventListener(key,touchEnd,{passive:true});
  rail.addEventListener('pointerdown',e=>{
   if(e.button||!ratio||held)return;
   e.preventDefault();show(false,true);rail.setPointerCapture(e.pointerId);
   held={id:e.pointerId,y:e.clientY,at:clamp(scroll.scrollTop,0,limit)};
   clearTimeout(timer);tension(0)
  });
  rail.addEventListener('pointermove',e=>{
   if(!held||e.pointerId!==held.id||!ratio)return;
   const raw=held.at*ratio+e.clientY-held.y;
   scroll.scrollTop=clamp(raw/ratio,0,limit);
   tension(raw-clamp(raw,0,travel));update()
  });
  function endPull(e){
   if(!held||e.pointerId!==held.id)return;
   held=null;settle();show()
  }
  for(const key of ['lostpointercapture','pointerup','pointercancel'])rail.addEventListener(key,endPull);
  rail.addEventListener('pointerenter',()=>show(false,true));
  new ResizeObserver(update).observe(scroll);
  new MutationObserver(update).observe(scroll,{childList:true});
  scrollbars.push({owner,update,show});update()
 }
 function flash(p,opening=false){for(const bar of scrollbars)if(bar.owner===p)bar.show(opening)}
 function init(){
  linkRail();
  for(const p of [panel,inspector,modal])install(p);
  const pin=new ResizeObserver(positionMeter);
  for(const el of [player,monitor,$('levels')])pin.observe(el);
  attachScroll($('inside'),inspector,inspector);
  attachScroll($('tracks'),$('trackBody'),panel);
  attachScroll($('content'),modal,modal);
  attachScroll($('pair'),document.body,$('pair'));
  attachScroll(desk.querySelector('.meterBody'),desk,desk);
  const watch=new MutationObserver(records=>{
   let changed=false;
   for(const m of records){
    if(m.attributeName==='class'){
     if((m.oldValue||'').split(' ').includes('mini')!==inspector.classList.contains('mini'))changed=true
    }else if((m.oldValue!==null)!==m.target.hasAttribute(m.attributeName)){
     if(m.target===modal){
      if(modal.open&&!visible.has(modal)){placeDialog();visible.add(modal);reveal(modal)}
      else if(!modal.open)visible.delete(modal);
      continue
     }
     if(m.target===desk){
      $('levels').setAttribute('aria-expanded',String(!desk.hidden));
      if(desk.hidden){visible.delete(desk);hide(desk)}
      else{interrupt(desk);positionMeter();visible.add(desk);reveal(desk)}
      Optics.schedule();
      continue
     }
     changed=true;
     if(panes.includes(m.target)){
      if(m.target.hidden&&visible.has(m.target))hide(m.target);
      else if(!m.target.hidden)interrupt(m.target)
     }

    }
   }
   if(changed)arrange()
  });
  for(const el of [room,panel,inspector,desk,$('showInspect'),$('results'),modal]){
   watch.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:el===inspector?['hidden','class']:['hidden','open']})
  }
  // The frame metadata and the list of formats can change dialog height.
  new MutationObserver(()=>{
   if(modal.open&&!exits.has(modal)){placeDialog();if(visible.has(modal))flash(modal)}
  }).observe($('content'),{childList:true});
  modal.addEventListener('change',()=>{if(modal.open&&!dragging){placeDialog();flash(modal)}});
  window.addEventListener('resize',request);
  const resizer=new ResizeObserver(request);
  for(const el of [room,header,$('menu')])resizer.observe(el);
  document.fonts.ready.then(request);
  enabled=true;
  for(const p of [room,...panes,$('showInspect')])if(p.offsetWidth)visible.add(p);
  arrange();for(const p of panes)flash(p,true)
 }
 return {init,reveal,hide,interrupt,openDialog,dismiss,positionPopover,reset,request,arrange,flash,fit,sweep,attachScroll}
})();
function resetWindow(p){Windows.reset(p)}
