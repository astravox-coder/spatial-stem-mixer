'use strict';
// The range remains a native, focusable form element. Its visible rail
// and thumb share the same geometry on WebKit, Chromium and Firefox.
(()=>{
 const accent='#0086ff',knobs=new Map(),reduceGlass=matchMedia('(prefers-reduced-transparency: reduce)');
 function pill(p,x,y,w,h){
  p.beginPath();p.roundRect(x,y,w,h,h/2)
 }
 function puck(){
  const key=[darkMode,Math.round(Optics.tint/5)].join();
  if(knobs.has(key))return knobs.get(key);
  const c=document.createElement('canvas'),w=c.width=144,h=c.height=90;
  const p=c.getContext('2d'),pixels=p.createImageData(w,h),a=pixels.data;
  // Reconstruct the two half rails through the thumb. The cap is a
  // round end; the lens widens it where it crosses the outer meniscus.
  const d=darkMode?[57,57,61]:[211,211,214];
  const index=2.47-.51*Optics.tint/100;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i+.5-w/2,y=j+.5-h/2,u=Math.max(0,Math.abs(x)-(w-h)/2);
   const r=Math.hypot(u,y),b=r-h/2;
   if(b>.45)continue;
   const f=Optics.ray(clamp((r-h*.39)/(h*.11),0,1))*index*11/Math.max(.01,r);
   const X=x*.919-f*u*Math.sign(x),Y=y*(.922-f-.096*Math.exp(-(((r-h*.39)/5)**2)));
   const rail=clamp((8.5-Math.abs(Y))*.8,0,1),fill=clamp((8.5-Math.hypot(Math.max(0,X),Y))*.65,0,1);
   const sun=clamp((-.71*x-.7*y)/72,0,1);
   const glint=Math.pow(sun,4)*.13+Math.pow(Math.max(0,1+b/10),2)*.09+Math.pow(Math.abs(y)/(h*.5),4)*.091;
   // A small top shadow and bright lower half of the lens remain
   // visible over an otherwise uniform light or dark surface.
   const shade=Math.exp(-(((y+19)/12)**2)),side=Math.max(0,Math.abs(x)/72-.66)*2.7;
   const alpha=darkMode?.083+glint+Math.max(0,y)*.0021:
    .08+.086*shade+.49*clamp((y+6)/22,0,1)+glint;
   const highlight=darkMode?143-68*shade+25*side:255-157*shade-19*side;
   const rgb=[highlight,highlight,highlight+(darkMode?7:0)],idx=4*(j*w+i);
   const coverage=clamp(.52-b,0,1);
   for(let z=0;z<3;z++){
    const behind=d[z]+([0,134,255][z]-d[z])*fill;
    a[idx+z]=(rgb[z]*alpha+behind*rail*(1-alpha))/(alpha+rail*(1-alpha))
   }
   a[idx+3]=255*coverage*(alpha+rail*(1-alpha))
  }
  p.putImageData(pixels,0,0);
  const edge=p.createLinearGradient(0,0,w,h);
  for(const [pos,v] of [[0,.76],[.26,.12],[.53,.19],[.79,.17],[1,.86]])edge.addColorStop(pos,'rgba(255,255,255,'+v+')');
  pill(p,1,1,w-2,h-2);p.lineWidth=1.7;p.strokeStyle=edge;p.stroke();
  knobs.set(key,c);return c
 }
 const registry=new WeakMap(),active=new Set();
 // Size and transmission follow the measured touch and release separately.
 // A quick up finishes the short growth phase before starting to close.
 const downCurve=[[0,0],[16,.06],[33,.39],[50,.65],[68,.82],[84,.967],[112,1.072],[146,1.058],[202,1.01],[255,1]];
 const upCurve=[[0,1],[32,.94],[64,.73],[98,.52],[142,.31],[187,.146],[242,.04],[305,0],[400,0]];
 function sample(path,t){
  if(t<=0)return path[0][1];
  for(let n=1;n<path.length;n++){
   const [a,u]=path[n-1],[b,v]=path[n];
   if(t<=b)return u+(v-u)*(t-a)/(b-a)
  }
  return path.at(-1)[1]
 }
 function attach(input){
  if(input.id==='seek'||registry.has(input)||!input.isConnected)return;
  const wrap=document.createElement('span'),canvas=document.createElement('canvas'),p=canvas.getContext('2d');
  wrap.className='rangeUI';canvas.className='railCanvas';canvas.setAttribute('aria-hidden','true');
  input.before(wrap);wrap.append(input,canvas);
  let openedAt=-Infinity,closeAt=-Infinity,from=0,full=1,held=null,frame=0,prev=0;
  let lag=0,velocity=0,edge=0,pull=0,pullSpeed=0,lastX=null,lastTime=0;
  function size(t){
   if(reduceMotion.matches)return 0;
   if(t>=closeAt)return full*sample(upCurve,t-closeAt);
   return from+(1-from)*sample(downCurve,t-openedAt)
  }
  function position(){
   return clamp((+input.value-Number(input.min||0))/(Number(input.max||100)-Number(input.min||0)),0,1)
  }
  function render(t){
   if(!wrap.isConnected)return;
   const w=wrap.clientWidth;
   if(!w)return;
   if(typeof t!=='number')t=performance.now();
   const d=Math.min(3,devicePixelRatio||1);
   const W=Math.round((w+36)*d),H=Math.round(50*d);
   if(canvas.width!==W)canvas.width=W;
   if(canvas.height!==H)canvas.height=H;
   p.setTransform(W/(w+36),0,0,H/50,0,0);p.clearRect(0,0,w+36,50);
   const frac=position(),value=size(t),center=32+frac*(w-28),y=25;
   // The tail can follow through and bounce past the leading edge. It
   // only changes the glass geometry, never the numeric control value.
   const carry=Math.tanh(lag/6.8)*6.8*value;
   const stretch=Math.min(8,Math.abs(carry)+Math.abs(pull)*.36);
   const x=center+pull+carry*.48,kw=28*(1+.571*value)+stretch*.93,kh=18*(1+.576*value)-stretch*.43;
   const glass=reduceGlass.matches?0:clamp(value*1.22-.085,0,1);
   const rail=4.75;
   p.save();p.beginPath();p.rect(0,0,w+36,50);
   p.roundRect(x-kw/2+.1,y-kh/2+.1,kw-.2,kh-.2,kh/2);p.clip('evenodd');
   pill(p,18,y-rail/2,w,rail);p.fillStyle=darkMode?'#ffffff17':'#13172026';p.fill();
   pill(p,18,y-rail/2,Math.max(rail,center-18),rail);p.fillStyle=accent;p.fill();p.restore();
   p.save();pill(p,x-kw/2,y-kh/2,kw,kh);
   p.shadowColor=darkMode?'#0008':'#0000003e';p.shadowOffsetY=1.1*d;p.shadowBlur=(4.1+value*2.6)*d;
   p.fillStyle='rgba(255,255,255,'+(1-glass)+')';p.fill();
   if(glass>.001){
    p.save();
    p.beginPath();p.rect(0,0,w+36,50);p.roundRect(x-kw/2,y-kh/2,kw,kh,kh/2);p.clip('evenodd');
    pill(p,x-kw/2,y-kh/2,kw,kh);
    p.shadowColor=darkMode?'#0008':'#17203237';p.shadowOffsetY=2.3*d;p.shadowBlur=4.6*d;
    p.fillStyle='black';p.globalAlpha=glass;p.fill();p.restore();
    pill(p,x-kw/2,y-kh/2,kw,kh);
    p.shadowOffsetY=0;p.shadowBlur=0;p.globalAlpha=glass;
    p.strokeStyle=darkMode?'#000d':'#14141957';p.lineWidth=1.25;p.stroke();
    const blur=Math.sin(Math.PI*glass)*1.8;
    // Soft intermediate frames as the blue rail comes into focus.
    if(blur>.15&&'filter'in p)p.filter='blur('+blur*d+'px)';
    p.drawImage(puck(),x-kw/2,y-kh/2,kw,kh)
   }
   p.restore()
  }
  function tick(t){
   frame=0;
   if(!wrap.isConnected){active.delete(api);return}
   t=Math.max(prev,t);
   const dt=Math.min(.048,(t-prev)*.001);prev=t;
   const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;
   for(let i=0;i<n;i++){
    velocity+=(-468*lag-15.5*velocity)*h;
    lag+=velocity*h;
    pullSpeed+=((edge-pull)*845-32*pullSpeed)*h;
    pull+=pullSpeed*h
   }
   if(reduceMotion.matches||held===null&&t>=closeAt+305){lag=velocity=edge=pull=pullSpeed=0}
   const moving=Math.abs(velocity)+Math.abs(lag)+Math.abs(pullSpeed)+Math.abs(edge-pull)>.025;
   if(!moving){lag=velocity=pullSpeed=0;pull=edge}
   const more=held!==null?t<openedAt+260:t<closeAt+310;
   render(t);
   if((more||moving)&&!reduceMotion.matches)frame=requestAnimationFrame(tick);
   else if(held===null)wrap.classList.remove('pressing')
  }
  function queue(){if(!frame){prev=performance.now();frame=requestAnimationFrame(tick)}}
  function follow(){
   if(held===null||reduceMotion.matches)return;
   const t=performance.now(),x=position()*Math.max(0,wrap.clientWidth-28);
   if(lastX!=null&&x!==lastX){
    const dx=x-lastX,dt=clamp((t-lastTime)/1000,.006,.055);
    // Integrate a bounded impulse from actual travel and finger speed.
    // A fast flick leaves much more stored energy than fine adjustment.
    const speed=Math.abs(dx)/dt;
    const effort=clamp(speed/570,.07,1);
    lag=clamp(lag-dx*.17*effort,-11,11);
    velocity=clamp(velocity-dx*2.1*effort,-190,190)
   }
   if(lastX!==x)lastTime=t;
   lastX=x;queue()
  }
  function press(id){
   if(input.disabled||held!==null||!wrap.isConnected||!wrap.clientWidth)return;
   held=id;active.add(api);
   const t=performance.now();
   from=clamp(size(t),0,1);openedAt=t;closeAt=Infinity;
   wrap.classList.add('pressing');lastX=null;follow();queue()
  }
  function move(e){
   if(held!==e.pointerId||reduceMotion.matches)return;
   const b=input.getBoundingClientRect(),delta=e.clientX-clamp(e.clientX,b.left+14,b.right-14);
   edge=Math.tanh(delta/58)*5.9;queue()
  }
  function release(e){
   if(held===null||e?.pointerId!=null&&e.pointerId!==held)return;
   const t=performance.now();
   closeAt=Math.max(t,openedAt+122);
   full=from+(1-from)*sample(downCurve,closeAt-openedAt);
   held=null;edge=0;active.delete(api);queue()
  }
  const api={render,press,release,follow};
  registry.set(input,api);
  input.addEventListener('pointerdown',e=>{if(!e.button){press(e.pointerId);move(e)}});
  input.addEventListener('pointermove',move);
  for(const key of ['pointerup','pointercancel','lostpointercapture','blur'])input.addEventListener(key,release);
  input.addEventListener('input',()=>{follow();if(!frame)render()});
  input.addEventListener('keydown',e=>{if(/^(Arrow|Home|End|Page)/.test(e.key))press('key')});
  input.addEventListener('keyup',()=>{if(held==='key')release()});
  new ResizeObserver(()=>render()).observe(wrap);
  new MutationObserver(()=>{follow();if(!frame)render()}).observe(input,{attributes:true,attributeFilter:['style','disabled','max','min','value']});
  render()
 }
 // The two positioning canvases use the very same thumb controller. Only
 // controls whose value actually changes participate in the gesture.
 window.followObjectRanges=id=>{
  for(const c of document.querySelectorAll('.ctrl')){
   const key=c.dataset.key,s=c.item||current();
   if(!s||!selected.has(s)||!['az','el','d'].includes(key))continue;
   const input=c.querySelector('input[type=range]');
   if(+input.value!==+s[key])registry.get(input)?.press(id)
  }
 };
 function releaseRanges(e){for(const api of active)api.release(e)}
 window.addEventListener('pointerup',releaseRanges,true);
 window.addEventListener('pointercancel',releaseRanges,true);
 window.addEventListener('lostpointercapture',releaseRanges,true);
 window.addEventListener('blur',()=>releaseRanges());
 const selector='input[type=range]:not(#seek)';
 function scan(el){
  if(el.matches?.(selector))attach(el);
  el.querySelectorAll?.(selector).forEach(attach)
 }
 scan(document.body);
 new MutationObserver(changes=>{
  for(const change of changes)for(const node of change.addedNodes)if(node.nodeType===1)scan(node)
 }).observe(document.body,{childList:true,subtree:true});
 function repaint(){for(const el of document.querySelectorAll(selector))registry.get(el)?.render()}
 new MutationObserver(repaint).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 $('glassAmount').addEventListener('input',repaint);
 reduceGlass.addEventListener('change',repaint);
 const heldButtons=new Map(),pulses=new WeakMap(),returns=new WeakMap();
 const buttonSelector='button,input[type=file],select,input[type=checkbox],.language';
 function buttonFrom(e){
  const el=e.target.closest?.(buttonSelector);
  if(!el||el.disabled)return null;
  return el.closest('.language')||el
 }
 function pulse(el){
  pulses.get(el)?.cancel();
  pulses.set(el,el.animate([
   {scale:'1',easing:'ease-out'},
   {scale:'1.07',offset:90/280,easing:'ease-in-out'},
   {scale:'.989',offset:180/280,easing:'ease-in-out'},
   {scale:'1'}
  ],{duration:280}));
  if(el===playButton||el===$('stop')){
   el.classList.remove('tapped');void el.offsetWidth;el.classList.add('tapped')
  }
 }
 // Stretch along the finger vector. R * diag(longitudinal,transverse) *
 // R^-1 keeps lettering upright even when the owner draws a full circle.
 function pose(a,travel=1,lift=1,shape=1){
  const {ux:x,uy:y}=a;
  const p=1+a.grow*lift+a.stretch*shape,q=1+a.grow*lift-a.pinch*shape;
  const cross=(p-q)*x*y;
  const sx=q+(p-q)*x*x,sy=q+(p-q)*y*y;
  return 'matrix('+[sx,cross,cross,sy,a.x*travel,a.y*travel].join(',')+')'
 }
 function tickButton(a,t){
  a.frame=0;
  if(!a.el.isConnected||reduceMotion.matches)return;
  const dx=a.dx,dy=a.dy,dist=Math.hypot(dx,dy);
  const u=clamp((t-a.start-68)/103,0,1);
  const k=1-(1-u)**3;
  const pressure=Math.max(k,Math.min(1,dist/18));
  // A circular key can take a bigger squeeze than a wide text row.
  const amount=Math.tanh(dist/(a.h*1.94)),reach=a.h*.715*amount;
  a.ux=dist?dx/dist:1;a.uy=dist?dy/dist:0;
  a.x=reach*a.ux;a.y=reach*a.uy;
  a.stretch=.42*amount*a.factor;
  a.pinch=(.24+.18*a.factor)*amount;
  a.grow=pressure*(.055+.18*a.factor);
  if(pressure>0){
   a.el.classList.add('held');
   a.el.style.transform=pose(a);if(a.el.querySelector('.optical'))Optics.schedule()
  }
  if(u<1)a.frame=requestAnimationFrame(now=>tickButton(a,now))
 }
 function press(el,id,X,Y){
  if(!el||reduceMotion.matches)return;
  const a=heldButtons.get(id);
  if(a)endButton(a);
  returns.get(el)?.cancel();
  const w=el.offsetWidth||36,h=clamp(el.offsetHeight||36,18,48);
  const state={el,id,X,Y,h,factor:clamp((h/w)**.87,0,1),start:performance.now(),
   x:0,y:0,dx:0,dy:0,ux:1,uy:0,grow:0,stretch:0,pinch:0};
  heldButtons.set(id,state);el.classList.add('pressing');pulse(el);
  state.frame=requestAnimationFrame(t=>tickButton(state,t))
 }
 function endButton(a){
  const {el,id}=a;
  heldButtons.delete(id);cancelAnimationFrame(a.frame);
  el.classList.remove('pressing','held');el.style.removeProperty('transform');
  if(!el.isConnected||reduceMotion.matches||(!a.x&&!a.y&&!a.grow))return;
  // The reference reaches centre at 130 ms, recoils near 215 ms and
  // settles after a smaller second excursion. Deformation leads travel.
  const phases=[
   [0,1,1,1],[18,.95,.96,.956],[52,.70,.8,.71],[85,.39,.51,.38],
   [120,.105,.2,.06],[151,-.05,.036,-.16],[181,-.117,-.018,-.36],
   [215,-.135,-.02,-.435],[247,-.119,-.014,-.38],[293,-.079,0,-.245],
   [349,-.013,.008,-.028],[405,.042,0,.106],[444,.035,0,.084],
   [505,.007,0,.01],[563,-.006,0,-.014],[640,0,0,0]
  ];
  const animation=el.animate(phases.map(([ms,t,k,s])=>({offset:ms/640,transform:pose(a,t,k,s)})),
   {duration:a.x||a.y?640:365});
  returns.set(el,animation)
 }
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const el=buttonFrom(e);if(!el)return;
  press(el,e.pointerId,e.clientX,e.clientY)
 },true);
 document.addEventListener('pointermove',e=>{
  const a=heldButtons.get(e.pointerId);if(!a)return;
  a.dx=e.clientX-a.X;a.dy=e.clientY-a.Y;
  if(!a.frame)a.frame=requestAnimationFrame(t=>tickButton(a,t))
 },{capture:true,passive:true});
 function releaseButtons(e){
  if(e.type==='blur'||e.type==='visibilitychange'){for(const a of heldButtons.values())endButton(a);return}
  const a=heldButtons.get(e.pointerId);
  if(a)endButton(a)
 }
 for(const key of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(key,releaseButtons,true);
 window.addEventListener('blur',releaseButtons);
 document.addEventListener('visibilitychange',releaseButtons);
 document.addEventListener('click',e=>{
  const el=buttonFrom(e);
  if(el&&e.detail===0&&!reduceMotion.matches&&e.target.tagName!=='SELECT')pulse(el)
 },true);
 // The two arrows are separate strokes. Engage with a short, synchronous
 // roll and pop. Disengage with the long spin from the rotation-lock clip.
 const repeat=$('loop'),arrows=Array.from(repeat.querySelectorAll('path'));
 repeat.addEventListener('click',()=>{
  const on=repeat.getAttribute('aria-pressed')==='true';
  for(const [i,arrow] of arrows.entries()){
   arrow.getAnimations().forEach(a=>a.cancel());
   if(reduceMotion.matches)continue;
   const phase=on?
    [[0,0,1,1],[.14,7,.81,.8],[.26,24,.56,0],[.29,-46,.62,0],[.54,4,1.07,1],[.69,-2,.98,1],[1,0,1,1]]:
    [[0,0,1,1],[.09,-12,.7,.4],[.17,-190,.69,.52],[.24,-171,.94,.97],
     [.41,-112,1.05,1],[.57,-55,1,1],[.79,6,1.015,1],[.9,-2,1,1],[1,0,1,1]];
   arrow.animate(phase.map(([offset,r,s,opacity])=>({offset,transform:'rotate('+r+'deg) scale('+s+')',opacity})),
    {duration:on?455:605,delay:on?i*14:0})
  }
 });
 // Crossfade at the minimum rather than exchanging full-sized elements.
 // Timings follow the supplied 60 Hz clip. The overshoot peaks at 1.07.
 const play=playButton.querySelector('.playGlyph'),pause=playButton.querySelector('.pauseGlyph');
 window.animateTransport=rolling=>{
  if(reduceMotion.matches)return;
  const a=rolling?play:pause,b=rolling?pause:play;
  for(const el of [a,b])el.getAnimations().forEach(x=>x.cancel());
  const keyframes=steps=>steps.map(([t,k,opacity])=>({offset:t/530,transform:'scale('+k+')',opacity}));
  a.animate(keyframes([[0,1,1],[17,.82,1],[34,.635,.81],[50,.48,.65],[68,.34,.49],[101,.265,.2],[152,.22,0],[530,.22,0]]),{duration:530});
  b.animate(keyframes([[0,.28,0],[34,.29,.05],[67,.324,.38],[83,.374,.52],[135,.659,.68],[183,.886,.82],[232,1.018,.94],[300,1.07,1],[350,1.052,1],[435,1.013,1],[530,1,1]]),{duration:530})
 };
})();
useDeviceHeadphones().catch(()=>{});
useDeviceStop('#stop svg').catch(()=>{});
useDeviceStop('#silence svg').catch(()=>{});
