'use strict';
// Geometry is in room coordinates. A window's saved rectangle is its
// preferred placement, not a size temporarily imposed by a small viewport.
const Windows=(()=>{
 const room=$('room'),panel=$('panel'),inspector=$('inspector'),desk=$('meterDesk'),modal=$('modal');
 const sidebar=[panel,inspector],panes=[...sidebar,desk];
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
 function locks(){return fixed.filter(p=>p.offsetWidth&&!p.hasAttribute('data-park')).map(p=>pad(inRoom(p)))}
 function minimum(p,w,h){
  const mw=p===panel?211:p===desk?271:p===modal?252:218;
  const mh=p===panel?(innerHeight>600?225:181):p===desk?256:p===modal?165:p.classList.contains('mini')?48:148;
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
  const B=fit(want,blocks,W,H,[Math.min(W,w),Math.min(H,h)],p===inspector?'right':p===desk?'center':'left');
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
  for(const el of [...panes,...fixed])el.removeAttribute('data-covered');
  const W=room.clientWidth,H=room.clientHeight;
  if(W&&H){
   for(const p of fixed)unpark(p);
   for(const p of panes){unpark(p);clear(p)}
   let blocks=locks();
   for(const p of sidebar)if(!p.hidden){
    let ok=place(p,blocks,W,H);
    if(!ok){
     // With a very short landscape viewport, retire the caption and
     // the camera row only while the editing surface needs their space.
     for(const f of [$('layout'),$('showInspect'),$('tools'),$('hud')]){
      if(!f.offsetWidth)continue;
      park(f);clear(p);blocks=locks();
      for(const q of sidebar)if(q!==p&&!q.hidden&&q.offsetWidth&&sidebar.indexOf(q)<sidebar.indexOf(p))blocks.push(pad(box(q)));
      if(place(p,blocks,W,H)){ok=true;break}
     }
    }
    if(!ok){park(p===panel?inspector:panel);clear(p);blocks=locks();place(p,blocks,W,H)}
   }
   if(!desk.hidden&&!place(desk,blocks,W,H)){
    // A compact screen has one foreground editing window. Parking only
    // affects visibility. Selection, scroll position and geometry survive.
    for(const p of sidebar)park(p);
    clear(desk);blocks=locks();
    if(!place(desk,blocks,W,H)){
     for(const f of fixed)park(f);
     clear(desk);blocks=[];place(desk,blocks,W,H)
    }
   }
   $('menu').setAttribute('aria-expanded',String(!!panel.offsetWidth));
   if(!glassPanel.hidden)positionPopover();
   drawWaves();draw();Optics.schedule()
  }
  if(modal.open)placeDialog();
  else for(const el of [...panes,...fixed])el.removeAttribute('data-covered');
  for(const el of [...panes,modal,$('showInspect'),$('results'),$('pair')]){
   const now=!!el.offsetWidth;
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
 function positionPopover(){
  const btn=glassButton.getBoundingClientRect(),bar=glassButton.closest('header').getBoundingClientRect();
  const w=glassPanel.offsetWidth,h=glassPanel.offsetHeight;
  let x=clamp(Math.round(btn.x-bar.x+(btn.width-w)/2),10,bar.width-w-10),y=Math.round(bar.height/2+32);
  if(!room.hidden){
   const off=room.getBoundingClientRect();
   const blocks=locks().concat(panes.filter(p=>p.offsetWidth).map(p=>pad(box(p))));
   const b=fit(rect(x,y+bar.y-off.y,w,h),blocks,room.clientWidth,room.clientHeight,[w,h]);
   if(b){x=b.x;y=b.y+off.y-bar.y}
  }
  glassPanel.style.left=x+'px';glassPanel.style.top=y+'px';
  glassPanel.style.transformOrigin=clamp(btn.left-bar.left-x+btn.width/2,16,w-16)+'px top'
 }
 // Dialogs live in the browser's top layer, so their rectangles are in
 // viewport coordinates. Keep the fixed transport and title bar clear.
 let dialogBlocks=[];
 function placeDialog(){
  if(!modal.open)return;
  clear(modal);
  const main=(room.hidden?$('pair'):room).getBoundingClientRect();
  const W=innerWidth,H=innerHeight,top=Math.ceil(main.y+4),bottom=Math.floor(main.bottom-9);
  const base=box(modal),manual=saved.get(modal);
  const w=Math.min(W-20,manual?.w||base.w),h=Math.min(bottom-top,manual?.h||base.h);
  const want=rect(manual?.x??Math.round((W-w)/2),manual?.y??Math.round((top+bottom-h)/2),w,h);
  const keep=[rect(0,0,W,top),rect(0,bottom,W,H-bottom),rect(0,0,9,H),rect(W-9,0,9,H)];
  const obstacles=[desk,...sidebar,...fixed].filter(p=>p.offsetWidth);
  const absolute=p=>{
   const b=p.getBoundingClientRect();
   return pad(rect(Math.floor(b.left),Math.floor(b.top),Math.ceil(b.width),Math.ceil(b.height)))
  };
  const parked=new Set();
  function find(){
   dialogBlocks=keep.concat(obstacles.filter(p=>!parked.has(p)).map(absolute));
   return fit(want,dialogBlocks,W,H,[Math.min(w,Math.max(260,w*.74)),Math.min(h,Math.max(175,h*.57))],'center')
  }
  let B=find();
  for(const p of [desk,inspector,panel,$('layout'),$('showInspect'),$('tools'),$('hud')]){
   if(B)break;
   if(!obstacles.includes(p))continue;
   parked.add(p);B=find()
  }
  for(const p of [desk,...sidebar,...fixed])p.toggleAttribute('data-covered',parked.has(p));
  if(B)write(modal,B)
 }
 function reveal(el){
  entrances.get(el)?.cancel();
  flash(el);
  if(reduceMotion.matches)return;
  if(el!==glassPanel)el.style.transformOrigin=el===panel?'32px 0':el===inspector?'calc(100% - 38px) top':'50% 0';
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
  ],{duration:410,easing:'linear'});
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
  if(dragging||e.button!==0||e.target.closest('button,select,input'))return;
  entrances.get(p)?.finish();
  const id=e.pointerId,ox=e.clientX,oy=e.clientY,base=box(p),dialog=p===modal;
  const {x,y,w,h,r,b}=base;
  const W=dialog?innerWidth:room.clientWidth,H=dialog?innerHeight:room.clientHeight;
  const [minW,minH]=minimum(p,w,h);
  const blocks=dialog?dialogBlocks:locks().concat(panes.filter(q=>q!==p&&q.offsetWidth).map(q=>pad(box(q))));
  if(e.shiftKey)edge='move';
  let started=false,prev=base;
  const pressedAt=e.timeStamp;
  grip.setPointerCapture(id);dragging=p;
  function move(ev){
   if(ev.pointerId!==id)return;
   const dx=Math.round(ev.clientX-ox),dy=Math.round(ev.clientY-oy);
   if(!started&&Math.hypot(dx,dy)<2)return;
   if(!started){
    if(ev.timeStamp-pressedAt>=380)edge='move';
    started=true;p.classList.add('moving');p.dataset.dragging=edge;
    write(p,base)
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
   write(p,next);prev=next;Optics.schedule();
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
    saved.set(p,B);draw();Optics.schedule()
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
  for(const edge of ['move','nw','ne','sw','se']){
   const el=edge==='move'?title:document.createElement('div');
   if(el!==title){el.className='grip '+edge;el.dataset.edge=edge;el.setAttribute('aria-hidden','true');p.append(el)}
   el.onpointerdown=e=>start(e,p,el,edge);
   el.ondblclick=e=>{if(!e.target.closest('button'))reset(p)}
  }
  if(p===modal)p.addEventListener('close',()=>{saved.delete(modal);clear(modal);request()});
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
  let timer,held=false,ratio=0;
  function update(){
   const h=scroll.clientHeight,n=scroll.scrollHeight,hidden=h<10||n<=h+1;
   rail.hidden=hidden;
   scroll.classList.toggle('scrollable',!hidden);
   scroll.classList.toggle('underTop',!hidden&&scroll.scrollTop>4);
   scroll.classList.toggle('underBottom',!hidden&&n-h-scroll.scrollTop>5);
   if(hidden)return;
   const top=scroll===host?0:scroll.offsetTop;
   const extent=h-16,size=Math.min(extent,Math.max(22,extent*h/n));
   ratio=(extent-size)/(n-h);
   rail.style.top=(top+5)+'px';rail.style.height=extent+'px';
   thumb.style.height=size+'px';thumb.style.transform='translateY('+scroll.scrollTop*ratio+'px)'
  }
  function show(){
   update();clearTimeout(timer);rail.classList.add('lit');
   if(!held)timer=setTimeout(()=>rail.classList.remove('lit'),1000)
  }
  scroll.addEventListener('scroll',show,{passive:true});
  rail.addEventListener('pointerdown',e=>{
   if(e.button||!ratio)return;
   held=true;show();rail.setPointerCapture(e.pointerId);
   const y=e.clientY,at=scroll.scrollTop;
   rail.onpointermove=ev=>{scroll.scrollTop=at+(ev.clientY-y)/ratio};
   rail.onlostpointercapture=()=>{held=false;rail.onpointermove=null;show()}
  });
  rail.addEventListener('pointerenter',show);
  new ResizeObserver(show).observe(scroll);
  new MutationObserver(update).observe(scroll,{childList:true});
  scrollbars.push({owner,update,show});update()
 }
 function flash(p){for(const bar of scrollbars)if(bar.owner===p)bar.show()}
 function init(){
  for(const p of [...panes,modal])install(p);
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
     changed=true;
     if(!m.target.hidden&&m.target!==desk&&sidebar.includes(m.target)&&m.target.hasAttribute('data-park'))desk.hidden=true
    }
   }
   if(changed)arrange()
  });
  for(const el of [room,...panes,$('showInspect'),$('results'),modal]){
   watch.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:el===inspector?['hidden','class']:['hidden','open']})
  }
  // The frame metadata and the list of formats can change dialog height.
  new MutationObserver(()=>{
   if(modal.open){placeDialog();flash(modal)}
  }).observe($('content'),{childList:true});
  modal.addEventListener('change',()=>{if(modal.open&&!dragging){placeDialog();flash(modal)}});
  window.addEventListener('resize',request);
  new ResizeObserver(request).observe(room);
  document.fonts.ready.then(request);
  enabled=true;
  for(const p of [room,...panes,$('showInspect')])if(p.offsetWidth)visible.add(p);
  arrange();for(const p of panes)flash(p)
 }
 return {init,reveal,positionPopover,reset,request,arrange,flash,fit,sweep,attachScroll}
})();
function resetWindow(p){Windows.reset(p)}

// Keep native selects as the single source of values, including assistive
// technology, type-ahead and form events. A pointer opens the same choices
// in a floating menu on browsers with the top-layer Popover API.
(()=>{
 if(!HTMLElement.prototype.showPopover)return;
 const menu=document.createElement('div'),list=document.createElement('div');
 menu.id='choices';menu.className='glass';menu.setAttribute('popover','manual');
 list.className='choiceList';list.setAttribute('role','listbox');menu.append(list);
 let source=null,press=null,rows=[],typed='',typeTime=0;
 const anchor=select=>select.closest('.language')||select;
 function close(focus=false){
  if(!source)return;
  const el=source;source=null;
  if(menu.matches(':popover-open'))menu.hidePopover();
  el.setAttribute('aria-expanded','false');el.removeAttribute('aria-controls');
  if(focus&&el.isConnected)el.focus({preventScroll:true})
 }
 function open(select){
  if(!select.isConnected||select.disabled)return;
  if(source===select){close(true);return}
  close();source=select;rows=[];typed='';
  (select.closest('dialog')||document.body).append(menu);
  list.replaceChildren();
  const label=select.getAttribute('aria-label')||select.labels?.[0]?.firstChild?.textContent.trim()||select.id;
  list.setAttribute('aria-label',label);
  select.setAttribute('aria-expanded','true');select.setAttribute('aria-controls',menu.id);
  let group;
  for(const opt of select.options){
   const g=opt.closest('optgroup');
   if(g&&g!==group){
    const title=document.createElement('small');title.textContent=g.label;list.append(title)
   }
   group=g;
   const row=document.createElement('button');
   row.type='button';row.setAttribute('role','option');row.setAttribute('aria-selected',String(opt.selected));row.tabIndex=-1;
   row.disabled=opt.disabled||!!g?.disabled;
   row.textContent=opt.label;
   row.onclick=()=>{
    const changed=select.selectedIndex!==opt.index;
    select.selectedIndex=opt.index;close(true);
    if(changed)for(const key of ['input','change'])select.dispatchEvent(new Event(key,{bubbles:true}))
   };
   list.append(row);rows.push(row)
  }
  menu.showPopover();
  const b=anchor(select).getBoundingClientRect(),space=innerHeight-b.bottom-20;
  const up=space<Math.min(300,list.scrollHeight)&&b.top>space;
  const w=clamp(Math.max(b.width,select.id==='mode'?232:194),130,innerWidth-24);
  menu.style.width=w+'px';
  list.style.maxHeight=Math.min(378,Math.max(93,up?b.top-22:space))+'px';
  const x=clamp(b.x,12,innerWidth-w-12),y=up?b.top-menu.offsetHeight-8:b.bottom+8;
  menu.style.left=x+'px';menu.style.top=clamp(y,8,innerHeight-menu.offsetHeight-8)+'px';
  const current=rows[select.selectedIndex]||rows[0];current?.focus({preventScroll:true});
  list.scrollTop=current?Math.max(0,current.offsetTop-list.clientHeight/2+current.offsetHeight/2):0;
  Windows.reveal(menu);
  menu.style.transformOrigin=clamp(b.x+b.width/2-x,16,w-16)+'px '+(up?'bottom':'top')
 }
 Windows.attachScroll(list,menu,menu);
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const el=e.target.closest?.('select,.language');
  const select=el?.matches('select')?el:el?.querySelector('select');
  if(source&&!menu.contains(e.target)&&source!==select)close();
  if(!select||select.disabled)return;
  e.preventDefault();
  press={select,id:e.pointerId,b:anchor(select).getBoundingClientRect()}
 },true);
 document.addEventListener('mousedown',e=>{if(e.target.closest?.('select,.language'))e.preventDefault()},true);
 document.addEventListener('touchstart',e=>{if(e.target.closest?.('select,.language'))e.preventDefault()},{capture:true,passive:false});
 document.addEventListener('click',e=>{
  if(e.target.closest?.('select,.language')&&e.detail>0)e.preventDefault()
 },true);
 window.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return;
  const {b,select}=press;press=null;
  if(e.clientX>=b.x-6&&e.clientX<=b.right+6&&e.clientY>=b.y-8&&e.clientY<=b.bottom+8)open(select)
 },true);
 window.addEventListener('pointercancel',()=>press=null);
 window.addEventListener('blur',()=>{press=null;close()});
 window.addEventListener('resize',()=>close());
 $('modal').addEventListener('close',()=>close());
 document.addEventListener('scroll',e=>{if(source&&e.target!==list&&e.target.contains?.(source))close()},true);
 document.addEventListener('keydown',e=>{
  if(!source){
   if(e.target.matches?.('select')&&['Enter',' '].includes(e.key)){e.preventDefault();open(e.target)}
   return
  }
  if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopPropagation();close(true);return}
  const items=rows.filter(r=>!r.disabled),i=items.indexOf(document.activeElement);
  let next;
  if(e.key==='ArrowDown')next=items[(i+1)%items.length];
  else if(e.key==='ArrowUp')next=items[(i-1+items.length)%items.length];
  else if(e.key==='Home')next=items[0];
  else if(e.key==='End')next=items.at(-1);
  else if(e.key.length===1&&e.key!==' '&&!e.ctrlKey&&!e.metaKey){
   const t=performance.now();
   typed=(t-typeTime<650?typed:'')+e.key.toLowerCase();typeTime=t;
   next=items.find(r=>r.textContent.toLowerCase().startsWith(typed))
  }else return;
  e.preventDefault();next?.focus()
 },true)
})();
