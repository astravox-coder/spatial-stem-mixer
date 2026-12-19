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
  const d=darkMode?[53,53,57]:[181,186,197];
  const index=2.47-.51*Optics.tint/100;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i+.5-w/2,y=j+.5-h/2,u=Math.max(0,Math.abs(x)-(w-h)/2);
   const r=Math.hypot(u,y),b=r-h/2;
   if(b>.45)continue;
   const f=Optics.ray(clamp((r-h*.311)/(h*.19),0,1))*index*14/Math.max(.01,r);
   const X=x*.919-f*u*Math.sign(x),Y=y*(.922-f-.096*Math.exp(-(((r-h*.39)/5)**2)));
   const rail=clamp((8.5-Math.abs(Y))*.8,0,1),fill=clamp((8.5-Math.hypot(Math.max(0,X),Y))*.65,0,1);
   const sun=clamp((-.71*x-.7*y)/72,0,1);
   const glint=Math.pow(sun,4)*.17+Math.pow(Math.max(0,1+b/9),2)*.058;
   const alpha=(darkMode?.107:.145)+Optics.tint*.00115+glint;
   const rgb=darkMode?[143,144,152]:[255,255,255],idx=4*(j*w+i);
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
 const registry=new WeakMap();
 function attach(input){
  if(input.id==='seek'||registry.has(input)||!input.isConnected)return;
  const wrap=document.createElement('span'),canvas=document.createElement('canvas'),p=canvas.getContext('2d');
  wrap.className='rangeUI';canvas.className='railCanvas';canvas.setAttribute('aria-hidden','true');
  input.before(wrap);wrap.append(input,canvas);
  let value=0,velocity=0,target=0,stretch=0,stretchV=0,stretchTarget=0,time=0,frame=0,held=null;
  function render(){
   if(!wrap.isConnected)return;
   const w=wrap.getBoundingClientRect().width;
   if(!w)return;
   const d=Math.min(3,devicePixelRatio||1);
   const W=Math.round((w+36)*d),H=Math.round(50*d);
   if(canvas.width!==W)canvas.width=W;
   if(canvas.height!==H)canvas.height=H;
   p.setTransform(W/(w+36),0,0,H/50,0,0);p.clearRect(0,0,w+36,50);
   const frac=clamp((+input.value-Number(input.min||0))/(Number(input.max||100)-Number(input.min||0)),0,1);
   const x=18+14+frac*(w-28)+stretch,y=25;
   const scale=1+.535*value,kw=28*scale+Math.abs(stretch)*.26,kh=17.8*scale-Math.abs(stretch)*.135;
   const glass=reduceGlass.matches?0:clamp(value*1.24-.09,0,1);
   const rail=4.75;
   p.save();p.beginPath();p.rect(0,0,w+36,50);p.roundRect(x-kw/2+.2,y-kh/2+.2,kw-.4,kh-.4,kh/2);p.clip('evenodd');
   pill(p,18,y-rail/2,w,rail);p.fillStyle=darkMode?'#ffffff21':'#141a2f28';p.fill();
   pill(p,18,y-rail/2,Math.max(rail,x-18),rail);p.fillStyle=accent;p.fill();p.restore();
   p.save();pill(p,x-kw/2,y-kh/2,kw,kh);
   p.shadowColor=darkMode?'#0007':'#131d3042';p.shadowOffsetY=1.3*d;p.shadowBlur=(3.8+value*2)*d;
   p.fillStyle='rgba(255,255,255,'+(1-glass)+')';p.fill();
   if(glass>.002){
    p.shadowOffsetY=0;p.shadowBlur=0;
    p.globalAlpha=.95*glass;
    p.strokeStyle=darkMode?'#0009':'#26334b29';p.lineWidth=1.15;p.stroke();
    p.drawImage(puck(),x-kw/2,y-kh/2,kw,kh)
   }
   p.restore()
  }
  function tick(t){
   frame=0;if(!wrap.isConnected)return;
   const dt=Math.min(.04,Math.max(.005,(t-time)*.001));time=t;
   const count=Math.ceil(dt/.006),h=dt/count;
   for(let i=0;i<count;i++){
    velocity+=(900*(target-value)-42*velocity)*h;
    value+=velocity*h;
    stretchV+=((stretchTarget-stretch)*870-35*stretchV)*h;
    stretch+=stretchV*h
   }
   const more=Math.abs(velocity)+Math.abs(target-value)+Math.abs(stretchV)+Math.abs(stretchTarget-stretch)>.014;
   if(!more||reduceMotion.matches){value=target;stretch=stretchTarget;velocity=stretchV=0}
   render();
   if(more&&!reduceMotion.matches)frame=requestAnimationFrame(tick)
  }
  function queue(){if(!frame){time=performance.now()-12;frame=requestAnimationFrame(tick)}}
  function move(e){
   if(held!==e.pointerId)return;
   const b=input.getBoundingClientRect(),delta=e.clientX-clamp(e.clientX,b.left+14,b.right-14);
   stretchTarget=reduceMotion.matches?0:Math.tanh(delta/54)*6.1;queue()
  }
  input.addEventListener('pointerdown',e=>{
   if(input.disabled||e.button!==0)return;
   held=e.pointerId;target=1;wrap.classList.add('pressing');move(e)
  });
  input.addEventListener('pointermove',move);
  function release(e){
   if(held===null||e.pointerId!=null&&e.pointerId!==held)return;
   held=null;target=stretchTarget=0;wrap.classList.remove('pressing');queue()
  }
  for(const key of ['pointerup','pointercancel','lostpointercapture','blur'])input.addEventListener(key,release);
  input.addEventListener('input',render);
  new ResizeObserver(render).observe(wrap);
  new MutationObserver(render).observe(input,{attributes:true,attributeFilter:['style','disabled','max','min','value']});
  registry.set(input,{render,release});
  render()
 }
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
 const heldButtons=new Map(),motions=new WeakMap(),returns=new WeakMap();
 function press(el){
  if(el.disabled||reduceMotion.matches)return;
  returns.get(el)?.cancel();
  motions.get(el)?.cancel();
  el.classList.add('pressing');
  // Release may arrive in a single frame. The scale pulse must finish
  // independently of the drag spring and of any inner glyph animation.
  motions.set(el,el.animate([
   {scale:'1',easing:'ease-out'},
   {scale:'1.07',offset:90/280,easing:'ease-in-out'},
   {scale:'.989',offset:180/280,easing:'ease-in-out'},
   {scale:'1'}
  ],{duration:280}));
  if(el===playButton){
   el.classList.remove('tapped');void el.offsetWidth;el.classList.add('tapped')
  }
 }
 function endButton({el,x,y}){
  el.classList.remove('pressing');el.style.removeProperty('translate');
  if(!el.isConnected||reduceMotion.matches||(!x&&!y))return;
  returns.set(el,el.animate([
   {translate:x+'px '+y+'px'},
   {translate:(-x*.15)+'px '+(-y*.15)+'px',offset:.35},
   {translate:x*.027+'px '+y*.027+'px',offset:.65},
   {translate:'0px 0px'}
  ],{duration:300,easing:'cubic-bezier(.24,.6,.36,1)'}))
 }
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(e.target.id==='seek'&&!e.target.disabled)$('timeline').classList.add('dragSeek');
  const el=e.target.closest('button,input[type=file]');
  if(!el||el.disabled||reduceMotion.matches)return;
  heldButtons.set(e.pointerId,{el,x:0,y:0,X:e.clientX,Y:e.clientY});press(el)
 },true);
 document.addEventListener('pointermove',e=>{
  const a=heldButtons.get(e.pointerId);if(!a||!a.el.isConnected||a.el===playButton)return;
  const amount=a.el.matches('.pick,.fold,.trackTools button')?2.3:5.8;
  const dx=e.clientX-a.X,dy=e.clientY-a.Y,dist=Math.hypot(dx,dy)||1,k=amount*Math.tanh(dist/42)/dist;
  a.x=dx*k;a.y=dy*k;a.el.style.translate=a.x+'px '+a.y+'px'
 },{capture:true,passive:true});
 function releaseAll(e){
  $('timeline').classList.remove('dragSeek');
  if(e.type==='blur'){for(const k of heldButtons.values())endButton(k);heldButtons.clear()}
  else if(heldButtons.has(e.pointerId)){endButton(heldButtons.get(e.pointerId));heldButtons.delete(e.pointerId)}
  for(const control of document.querySelectorAll('.rangeUI.pressing input'))registry.get(control)?.release(e)
 }
 for(const key of ['pointerup','pointercancel'])window.addEventListener(key,releaseAll,true);
 window.addEventListener('blur',releaseAll);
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
 document.addEventListener('click',e=>{
  const el=e.target.closest('button,input[type=file]');
  if(el&&e.detail===0&&!el.disabled&&!reduceMotion.matches){press(el);setTimeout(()=>endButton({el,x:0,y:0}),80)}
 },true)
})();
useDeviceHeadphones().catch(()=>{});
