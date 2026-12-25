'use strict';
// The range remains a native, focusable form element. Its visible rail
// and thumb share the same geometry on WebKit, Chromium and Firefox.
(()=>{
 const accent='#0086ff',knobs=new Map(),reduceGlass=matchMedia('(prefers-reduced-transparency: reduce)');
 function pill(p,x,y,w,h){
  p.beginPath();p.roundRect(x,y,w,h,h/2)
 }
 // Cache lens geometry, never a painted rail. Sample the bounded, rounded
 // track in its own coordinates after translating and stretching the lens.
 function lens(){
  const key=darkMode;
  if(knobs.has(key))return knobs.get(key);
  const c=document.createElement('canvas'),w=c.width=144,h=c.height=90;
  const p=c.getContext('2d'),pixels=p.createImageData(w,h),samples=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i+.5-w/2,y=j+.5-h/2,u=Math.max(0,Math.abs(x)-(w-h)/2);
   const r=Math.hypot(u,y),b=r-h/2;
   if(b>.45)continue;
   const f=Optics.ray(clamp((r-h*.39)/(h*.11),0,1))*11/Math.max(.01,r);
   const X=x*.96,Y=y*(.922-.096*Math.exp(-(((r-h*.39)/5)**2)));
   const sun=clamp((-.71*x-.7*y)/72,0,1);
   const glint=sun**4*.13+Math.max(0,1+b/10)**2*.09+Math.abs(y/(h*.5))**4*.091;
   const shade=Math.exp(-(((y+19)/12)**2)),side=Math.max(0,Math.abs(x)/72-.66)*2.7;
   const alpha=darkMode?.083+glint+Math.max(0,y)*.0021:.08+.086*shade+.49*clamp((y+6)/22,0,1)+glint;
   const light=darkMode?143-68*shade+25*side:255-157*shade-19*side;
   samples.push(4*(j*w+i),X/w,Y/h,clamp(.52-b,0,1),alpha,light,f*u*Math.sign(x)/w,y*f/h)
  }
  const edge=p.createLinearGradient(0,0,w,h);
  for(const [pos,v] of [[0,.76],[.26,.12],[.53,.19],[.79,.17],[1,.86]])edge.addColorStop(pos,'rgba(255,255,255,'+v+')');
  const data={c,p,pixels,samples:new Float32Array(samples),edge};
  if(knobs.size>=3)knobs.delete(knobs.keys().next().value);
  knobs.set(key,data);return data
 }
 function puck(x,kw,kh,left,right,end,rail){
  const {c,p,pixels,samples:S,edge}=lens(),a=pixels.data;
  const radius=rail/2,l=left+radius,r=right-radius,cut=end-radius;
  const d=darkMode?[57,57,61]:[211,211,214],blue=[0,134,255],cool=darkMode?7:0;
  const index=2.47-.51*Optics.tint/100;
  for(let j=0;j<S.length;j+=8){
   const i=S[j],u=x+(S[j+1]-index*S[j+6])*kw,v=Math.abs((S[j+2]-index*S[j+7])*kh);
   let bar=0,fill=0;
   if(v<radius+.5){
    const dx=Math.max(0,l-u,u-r);
    bar=clamp(.5+(radius-Math.sqrt(dx*dx+v*v))*2.4,0,1);
    const fx=Math.max(0,l-u,u-cut);
    fill=clamp(.5+(radius-Math.sqrt(fx*fx+v*v))*2.4,0,1)*clamp((end-left)/rail,0,1)
   }
   const alpha=S[j+4],light=S[j+5],back=bar*(1-alpha),opacity=alpha+back;
   for(let z=0;z<3;z++){
    const behind=d[z]+(blue[z]-d[z])*fill;
    a[i+z]=((light+(z===2?cool:0))*alpha+behind*back)/opacity
   }
   a[i+3]=255*S[j+3]*opacity
  }
  p.putImageData(pixels,0,0);
  pill(p,1,1,c.width-2,c.height-2);p.lineWidth=1.7;p.strokeStyle=edge;p.stroke();
  return c
 }
 const registry=new WeakMap(),active=new Set();
 // Size and transmission follow the measured touch and release separately.
 // A quick up finishes the short growth phase before starting to close.
 const {sample,slider:{downCurve,upCurve}}=Motion;
 function attach(input){
  if(input.id==='seek'||registry.has(input)||!input.isConnected)return;
  const wrap=document.createElement('span'),canvas=document.createElement('canvas'),p=canvas.getContext('2d');
  wrap.className='rangeUI';canvas.className='railCanvas';canvas.setAttribute('aria-hidden','true');
  input.before(wrap);wrap.append(input,canvas);
  let openedAt=-Infinity,closeAt=-Infinity,from=0,full=1,held=null,frame=0,prev=0;
  let lag=0,velocity=0,edge=0,pull=0,pullSpeed=0,lastX=null,lastTime=0;
  const liveTint=input.id==='glassAmount';
  let width=wrap.clientWidth,box;
  function size(t){
   if(reduceMotion.matches)return 0;
   if(t>=closeAt)return full*sample(upCurve,t-closeAt);
   return from+(1-from)*sample(downCurve,t-openedAt)
  }
  function position(){
   return clamp((+input.value-Number(input.min||0))/(Number(input.max||100)-Number(input.min||0)),0,1)
  }
  // Float-valued display position, independent of the step of a form field.
  // Never feed interpolated samples back into the mix.
  let shown=position(),finger=null,anchor=0;
  const readout=wrap.closest('.ctrl')?.querySelector('input[type=number]');
  const precision=readout?Math.max(0,-Math.round(Math.log10(+readout.step))):0;
  function aim(){return finger??position()}
  function render(t){
   if(!wrap.isConnected)return;
   const w=width;
   if(!w)return;
   if(typeof t!=='number')t=performance.now();
   const d=Math.min(3,devicePixelRatio||1);
   const W=Math.round((w+36)*d),H=Math.round(50*d);
   if(canvas.width!==W)canvas.width=W;
   if(canvas.height!==H)canvas.height=H;
   p.setTransform(W/(w+36),0,0,H/50,0,0);p.clearRect(0,0,w+36,50);
   if(!frame&&held===null&&t>=closeAt+310||reduceMotion.matches)shown=position();
   // Keep displayed units in step with sub-pixel movement. The form's
   // authoritative range and the stored value are never changed here.
   if(readout&&readout!==document.activeElement&&!readout.placeholder&&!input.disabled){
    const number=(+input.min+shown*(+input.max-+input.min)).toFixed(precision);
    if(readout.value!==number)readout.value=number
   }
   const frac=shown,value=size(t),center=32+frac*(w-28),y=25;
   // The tail can follow through and bounce past the leading edge. It
   // only changes the glass geometry, never the numeric control value.
   const carry=Math.tanh(lag/6.8)*6.8*value;
   const stretch=Math.min(8,Math.abs(carry)+Math.abs(pull)*.36);
   const x=center+pull+carry*.48,kw=28*(1+.571*value)+stretch*.93,kh=18*(1+.576*value)-stretch*.43;
   const glass=reduceGlass.matches?0:clamp(value*1.22-.085,0,1);
   const rail=4.75,lo=18,hi=w+lo;
   const begin=Motion.smooth(frac*(w-28)/13),finish=Motion.smooth((1-frac)*(w-28)/13);
   const end=Motion.lerp(hi,Motion.lerp(lo,center+rail/2,begin),finish);
   p.save();p.beginPath();p.rect(0,0,w+36,50);
   p.roundRect(x-kw/2+.1,y-kh/2+.1,kw-.2,kh-.2,kh/2);p.clip('evenodd');
   pill(p,18,y-rail/2,w,rail);p.fillStyle=darkMode?'#ffffff17':'#13172026';p.fill();
   if(end>lo){pill(p,lo,y-rail/2,end-lo,rail);p.fillStyle=accent;p.fill()}
   p.restore();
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
    p.drawImage(puck(x,kw,kh,lo,hi,end,rail),x-kw/2,y-kh/2,kw,kh)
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
   const goal=aim(),gap=goal-shown;
   // Exponential response measured in seconds, not frames. A one-pixel
   // pointer jump traverses subpixels at both 60 and 120 Hz.
   const tau=liveTint?.005:held===null?.014:.023;
   shown+=gap*(1-Math.exp(-dt/tau));
   if(reduceMotion.matches||Math.abs(shown-goal)*width<.016)shown=goal;
   const moving=Math.abs(velocity)+Math.abs(lag)+Math.abs(pullSpeed)+Math.abs(edge-pull)>.025;
   if(!moving){lag=velocity=pullSpeed=0;pull=edge}
   const more=held!==null?t<openedAt+260:t<closeAt+310;
   render(t);
   if((more||moving||shown!==goal)&&!reduceMotion.matches)frame=requestAnimationFrame(tick);
   else if(held===null)wrap.classList.remove('pressing')
  }
  function queue(){if(!frame){prev=performance.now();frame=requestAnimationFrame(tick)}}
  function follow(){
   if(held===null||reduceMotion.matches)return;
   const t=performance.now(),x=aim()*Math.max(0,width-28);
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
   if(input.disabled||held!==null||!wrap.isConnected||!(width=wrap.clientWidth))return;
   box=liveTint?input.getBoundingClientRect():null;
   held=id;active.add(api);
   const t=performance.now();
   from=clamp(size(t),0,1);openedAt=t;closeAt=Infinity;
   wrap.classList.add('pressing');lastX=null;follow();queue()
  }
  function move(e){
   if(held!==e.pointerId||reduceMotion.matches)return;
   const b=box||input.getBoundingClientRect(),span=Math.max(1,b.width-28);
   const px=e.clientX-b.left-14;
   if(e.type==='pointerdown'){
    const grab=px-position()*span;
    anchor=Math.abs(grab)<=14?grab:0
   }
   const delta=px-anchor;
   finger=clamp(delta/span,0,1);
   edge=Math.tanh((delta-clamp(delta,0,span))/58)*5.9;follow()
  }
  function release(e){
   if(held===null||e?.pointerId!=null&&e.pointerId!==held)return;
   const t=performance.now();
   closeAt=Math.max(t,openedAt+122);
   full=from+(1-from)*sample(downCurve,closeAt-openedAt);
   window.removeEventListener('pointermove',move,true);
   held=null;finger=null;edge=0;active.delete(api);queue()
  }
  const api={render,press,release,follow};
  registry.set(input,api);
  input.addEventListener('pointerdown',e=>{
   if(e.button||input.disabled)return;
   press(e.pointerId);
   if(held===e.pointerId){move(e);window.addEventListener('pointermove',move,{capture:true,passive:true})}
  });
  for(const key of ['pointerup','pointercancel','lostpointercapture','blur'])input.addEventListener(key,release);
  input.addEventListener('input',()=>{follow();if(!frame){if(liveTint)queue();else render()}});
  input.addEventListener('keydown',e=>{if(/^(Arrow|Home|End|Page)/.test(e.key))press('key')});
  input.addEventListener('keyup',()=>{if(held==='key')release()});
  new ResizeObserver(()=>{width=wrap.clientWidth;box=null;render()}).observe(wrap);
  new MutationObserver(()=>{follow();if(!frame)render()}).observe(input,{attributes:true,attributeFilter:['style','disabled','max','min','value']});
  render()
 }
 // The two positioning canvases use the very same thumb controller. Only
 // controls whose value actually changes participate in the gesture.
 window.followObjectRanges=id=>{
  for(const c of document.querySelectorAll('.ctrl')){
   const key=c.dataset.key,s=current();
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
 // Only the pressed lens uses the optical index. Its own frame is enough.
 reduceGlass.addEventListener('change',repaint);
 const heldButtons=new Map(),returns=new WeakMap();
 const buttonSelector='button,input[type=file],select,input[type=checkbox],.language';
 function buttonFrom(e){
  const el=e.target.closest?.(buttonSelector);
  if(!el||el.disabled||el.closest('.segmented'))return null;
  return el.closest('.language')||el
 }
 function pulse(el){
  Motion.pulse(el);
  if(el===playButton||el===$('stop'))Motion.contact(el)
 }
 // Only scale on the screen axes. Off-diagonal terms would tilt a long
 // control when pulled diagonally, including during the elastic return.
 function pose(a,travel=1,lift=1,shape=1){
  const k=1+a.grow*lift,x=Math.abs(a.ux),y=Math.abs(a.uy);
  // A very long pull must never invert a key on its return.
  const length=shape<0?Math.expm1(shape*a.stretch):shape*a.stretch;
  const sx=k+length*x-shape*a.pinch*Math.max(0,y-x)**2;
  const sy=k+length*y-shape*a.pinch*Math.max(0,x-y)**2;
  return 'matrix('+[sx,0,0,sy,a.x*travel,a.y*travel].join(',')+')'
 }
 function tickButton(a,t){
  a.frame=0;
  if(!a.el.isConnected||reduceMotion.matches)return;
  const dx=a.dx,dy=a.dy,dist=Math.hypot(dx,dy);
  const u=clamp((t-a.start-68)/103,0,1);
  const k=1-(1-u)**3;
  const pressure=Math.max(k,Math.min(1,dist/(18*a.resistance)));
  // A circular key can take a bigger squeeze than a wide text row.
  const amount=Motion.traction(dist,a.h*1.94,a.resistance);
  a.ux=dist?dx/dist:1;a.uy=dist?dy/dist:0;
  a.stretch=.46*amount*a.factor;
  const squeeze=(.24+.18*a.factor)*amount;
  a.pinch=squeeze/Math.hypot(1,squeeze);
  a.x=Motion.anchor*a.w*a.stretch*a.ux;
  a.y=Motion.anchor*a.height*a.stretch*a.uy;
  a.grow=pressure*(.055+.18*a.factor);
  if(pressure>0){
   a.el.classList.add('held');
   a.el.style.transform=pose(a);if(a.el.classList.contains('opticalSurface'))Optics.pose(a.el)
  }
  if(u<1)a.frame=requestAnimationFrame(now=>tickButton(a,now))
 }
 // Circular controls remain independent of the rectangular controls and the
 // three segmented selectors. The bright state is translucent across the
 // header boundary, even while a finger holds the elongated key there.
 const circles=new WeakMap();
 function circleFrame(a,t){
  const {el}=a;
  if(circles.get(el)!==a)return;
  const curve=Motion.circular,age=Math.max(0,t-a.start),after=t-a.up;
  const d=Math.hypot(a.dx,a.dy),x=d?a.dx/d:0,y=d?a.dy/d:0;
  const progress=Motion.sample(curve.diameterDown,Math.min(age,a.up-a.start))/88;
  let sx=progress,sy=progress,dx=0,dy=0,flash=Motion.sample(curve.flashDown,age);
  const pulled=d>3;
  if(after>=0)flash*=Motion.sample(curve.flashUp,after);
  if(pulled){
   // Calibrate displacement independently of stretch. In the long
   // horizontal pull the 88 px key spans 167 × 76 px and its centre
   // moves 92 px. Increasing resistance keeps tracking a longer drag.
   const pull=Math.asinh(Motion.traction(d,1.94*a.w,Motion.resistance.round))/1.38;
   // Translation is independent of extension: both edges travel. The
   // measured intensity is mostly longitudinal on all four returns.
   const distance=a.w*1.045*pull;
   const stretch=.534*pull,squeeze=.578*pull/Math.hypot(1,.578*pull);
   const parallel=progress+stretch-1,across=progress-squeeze-1;
   let travel=1,length=1,width=1;
   if(after>=0){
    const frames=curve.pullBack;
    let k=1;while(k<frames.length-1&&frames[k][0]<after)k++;
    const p=frames[k-1],q=frames[k],u=clamp((after-p[0])/(q[0]-p[0]),0,1);
    travel=Motion.lerp(p[1],q[1],u);length=Motion.lerp(p[2],q[2],u);width=Motion.lerp(p[3],q[3],u)
   }
   const along=parallel*length,normal=across*width;
   // Axis-aligned envelopes avoid rotating the glyph during diagonal pulls.
   sx=Math.max(.55,1+along*Math.abs(x)+normal*(1-Math.abs(x)));
   sy=Math.max(.55,1+along*Math.abs(y)+normal*(1-Math.abs(y)));
   dx=distance*x*travel;dy=distance*y*travel
  }else if(after>=0){
   const gain=(Motion.sample(curve.diameterUp,after)-88)/32;
   sx=sy=1+(progress-1)*gain
  }
  if(!el.isConnected||reduceMotion.matches||after>=(pulled?786:692)){
   el.style.removeProperty('transform');el.style.removeProperty('--contact');
   el.classList.remove('keyContact');circles.delete(el);Optics.schedule();return
  }
  el.style.transform='matrix('+[sx,0,0,sy,dx,dy].join(',')+')';
  // Leave the rays visible when the key extends below the solid bar.
  const past=clamp((dy+(sy-1)*a.w/2-a.gap)/Math.max(1,a.w*.48),0,1);
  el.style.setProperty('--contact',String(flash*(1-.78*past)));
  if(past||a.crossing)Optics.pose(el);
  a.crossing=past>0;
  a.frame=0;
  if(age<290||Number.isFinite(after))a.frame=requestAnimationFrame(now=>circleFrame(a,now))
 }
 function circleDown(el,id,X,Y,flashOnly=false){
  const old=circles.get(el);
  if(old){cancelAnimationFrame(old.frame);heldButtons.delete(old.id)}
  const bar=el.closest('.bar'),start=performance.now(),w=el.offsetWidth;
  const contact=darkMode?84:64;
  const a={el,id,X,Y,w,dx:0,dy:0,start,contact,up:flashOnly?start+contact:Infinity,circle:true,
    gap:old?.gap??(bar.getBoundingClientRect().bottom-el.getBoundingClientRect().bottom),crossing:old?.crossing};
  circles.set(el,a);
  if(!flashOnly)heldButtons.set(id,a);
  el.classList.add('keyContact');
  a.frame=requestAnimationFrame(t=>circleFrame(a,t))
 }
 function circleUp(a){
  heldButtons.delete(a.id);
  const now=performance.now();
  a.up=Math.max(now,a.start+(Math.hypot(a.dx,a.dy)>3?0:a.contact));
  if(!a.frame)a.frame=requestAnimationFrame(t=>circleFrame(a,t))
 }
 function press(el,id,X,Y){
  if(!el||reduceMotion.matches)return;
  if(el.matches('.circleKey')){circleDown(el,id,X,Y);return}
  // Transport commands keep their tap flash and symbol animations only.
  if(el.closest('.transport')){pulse(el);return}
  const a=heldButtons.get(id);
  if(a)endButton(a);
  returns.get(el)?.cancel();el.classList.remove('returning');
  const w=el.offsetWidth||36,h=clamp(el.offsetHeight||36,18,48);
  const large=(w>h*1.18||Math.max(w,el.offsetHeight)>52);
  const resistance=large?Motion.resistance.large:Motion.resistance.round;
  const state={el,id,X,Y,w,h,height:el.offsetHeight||h,resistance,factor:clamp((h/w)**.87,0,1),start:performance.now(),
   x:0,y:0,dx:0,dy:0,ux:1,uy:0,grow:0,stretch:0,pinch:0};
  heldButtons.set(id,state);el.classList.add('pressing');pulse(el);
  state.frame=requestAnimationFrame(t=>tickButton(state,t))
 }
 function endButton(a){
  if(a.circle){circleUp(a);return}
  const {el,id}=a;
  heldButtons.delete(id);cancelAnimationFrame(a.frame);
  el.classList.remove('pressing','held');el.style.removeProperty('transform');
  if(!el.isConnected||reduceMotion.matches||(!a.x&&!a.y&&!a.grow))return;
  // Keep the recoil path and run it slightly slower. The glass
  // settles after a smaller second excursion. Deformation leads travel.
  const animation=el.animate(Motion.recoil.map(([ms,t,k,s])=>({offset:ms/640,transform:pose(a,t,k,s)})),
   {duration:a.x||a.y?Motion.timings.returnKey:Motion.timings.returnHold});
  returns.set(el,animation);
  if(el.matches('.actions>button')){
   el.classList.add('returning');
   const done=()=>{if(returns.get(el)===animation){el.classList.remove('returning');Optics.schedule()}};
   animation.finished.then(done,done)
  }
  if(el.classList.contains('opticalSurface'))Optics.follow(animation)
 }
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const el=buttonFrom(e);if(!el)return;
  // Native pickers may consume pointerup while they own focus.
  if(e.target.closest('select')&&e.pointerType==='mouse'){
   if(el.matches('.circleKey')&&!reduceMotion.matches)circleDown(el,e.pointerId,e.clientX,e.clientY,true);
   else Motion.pulse(el);
   return
  }
  press(el,e.pointerId,e.clientX,e.clientY)
 },true);
 document.addEventListener('pointermove',e=>{
  const a=heldButtons.get(e.pointerId);if(!a)return;
  a.dx=e.clientX-a.X;a.dy=e.clientY-a.Y;
  if(!a.frame)a.frame=requestAnimationFrame(t=>a.circle?circleFrame(a,t):tickButton(a,t))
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
  if(el&&e.detail===0&&!reduceMotion.matches&&e.target.tagName!=='SELECT'){
   if(el.matches('.circleKey'))circleDown(el,'key',0,0,true);else pulse(el)
  }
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
  const keyframes=steps=>steps.map(([t,k,opacity])=>({offset:t/Motion.timings.swap,transform:'scale('+k+')',opacity}));
  a.animate(keyframes([[0,1,1],[17,.82,1],[34,.635,.81],[50,.48,.65],[68,.34,.49],[101,.265,.2],[152,.22,0],[530,.22,0]]),{duration:Motion.timings.swap});
  b.animate(keyframes([[0,.28,0],[34,.29,.05],[67,.324,.38],[83,.374,.52],[135,.659,.68],[183,.886,.82],[232,1.018,.94],[300,1.07,1],[350,1.052,1],[435,1.013,1],[530,1,1]]),{duration:Motion.timings.swap})
 };
})();
useDeviceHeadphones().catch(()=>{});
useDeviceStop('#stop svg').catch(()=>{});
useDeviceStop('#silence svg').catch(()=>{});
