'use strict';
// One lens per rail. Only a completed selection invokes the button's
// existing action, so scrubbing between monitor options is silent.
(()=>{
 const reduce=Motion.reduced,solid=matchMedia('(prefers-reduced-transparency: reduce)');
 const {sample,lerp,smooth}=Motion;
 // Normalised from selector claro / oscuro. A tap peaks at about 98 px
 // vs. 76 at rest. A sustained press opens to roughly 116 px.
 const hold=[[0,0],[18,.035],[34,.13],[50,.31],[67,.51],[83,.72],[100,.83],[134,.95],[171,1.018],[217,1.008],[266,1]];
 const tap=[[0,0],[29,.038],[52,.12],[75,.21],[101,.44],[127,.52],[182,.54],[218,.55],[251,.41],[288,.115],[321,0],[350,-.018],[387,0]];
 const jump=[[0,0],[17,.047],[34,.21],[51,.4],[68,.564],[85,.68],[102,.763],[119,.828],[152,.898],[185,.947],[220,.983],[255,1.008],[304,1.002],[357,1]];
 const settle=[[0,1],[33,.969],[65,.76],[99,.36],[134,.068],[169,-.018],[215,.006],[265,0]];
 const spring=[[0,0],[35,.26],[68,.69],[100,.98],[135,1.075],[176,1.046],[218,1],[256,.99],[295,1.001],[338,1]];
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
 // Only cache the glyph coverage, in local coordinates. The transparent
 // pixels around the ink continue to reveal the live DOM.
 function coverage(buttons,rail,d,W,H){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const p=c.getContext('2d',{willReadFrequently:true}),kx=W/d/rail.width,ky=H/d/rail.height;
  p.scale(d,d);
  for(const b of buttons){icon(p,b,rail,kx,ky);lettering(p,b,rail,kx,ky)}
  return p.getImageData(0,0,W,H).data
 }
 function ink(a,w,h,x,y){
  if(x<0||x>=w-1||y<0||y>=h-1)return 0;
  const l=x|0,t=y|0,i=4*(t*w+l)+3,j=i+4*w,dx=x-l,dy=y-t;
  return (a[i]*(1-dx)+a[i+4]*dx)*(1-dy)+(a[j]*(1-dx)+a[j+4]*dx)*dy
 }
 // Spectral dispersion appears only in the curved rim. Each colour has
 // its own optical path. The centre uses the original vector coverage.
 function paintLetters(texture,items,pose,weights){
  const {ctx,image,alpha,W,H,d}=texture,{x,y,w,h,open}=pose;
  const radius=h*d/2,straight=Math.max(0,(w-h)*d/2);
  const band=Math.min(.48*radius,11.8*d),lift=clamp(open*1.95,0,1);
  const dest=image.data,back=darkMode?34:247;
  const colors=weights.map(weight=>accent.map((c,j)=>lerp((darkMode?night:day)[j],c,weight)));
  const borders=items.map(({x,w})=>(x+w/2)*d);
  const cx=x*d,cy=y*d;
  let item=0;
  for(let i=0;i<W;i++){
   while(item<items.length-1&&i>borders[item])item++;
   const dx=i+.5-cx,side=Math.sign(dx)*Math.max(0,Math.abs(dx)-straight);
   const rgb=colors[item];
   for(let j=0;j<H;j++){
    const k=(j*W+i)*4,dy=j+.5-cy,len=Math.sqrt(side*side+dy*dy);
    const t=1-(radius-len)/band;
    if(t<=0||t>1||!lift){
     dest[k]=rgb[0];dest[k+1]=rgb[1];dest[k+2]=rgb[2];dest[k+3]=alpha[k+3];continue
    }
    const bend=t*t*(.20+.80*t)*band*lift/Math.max(1,len);
    const u=side*bend,v=dy*bend;
    const r=ink(alpha,W,H,i-1.62*u,j-1.62*v),g=ink(alpha,W,H,i-1.95*u,j-1.95*v),b=ink(alpha,W,H,i-2.32*u,j-2.32*v);
    const a=Math.max(r,g,b);
    dest[k+3]=a;
    if(a>0){
     dest[k]=back+(rgb[0]-back)*r/a;
     dest[k+1]=back+(rgb[1]-back)*g/a;
     dest[k+2]=back+(rgb[2]-back)*b/a
    }
   }
  }
  ctx.putImageData(image,0,0)
 }
 function mount(el){
  const buttons=Array.from(el.querySelectorAll(':scope > button'));
  const nav=el.localName==='nav';
  el.classList.add('segmented');
  const pill=document.createElement('span'),lens=document.createElement('span'),canvas=document.createElement('canvas');
  pill.className='segmentPill';lens.className='segmentLens';pill.append(lens);
  canvas.className='segmentInk';canvas.hidden=true;
  for(const node of [pill,canvas]){node.setAttribute('aria-hidden','true');el.append(node)}
  const ctx=canvas.getContext('2d');
  let texture=null,items=[],pose={x:0,y:0,h:0,w:0,open:0},weights=[];
  let track=null,motion=null,frame=0,chosen=-1,suppressUntil=0,commit=false;
  const selection=()=>buttons.findIndex(b=>b.classList.contains(nav?'active':'on'));
  const updateAria=()=>{if(nav)buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))))};
  function measure(){
   const rect=el.getBoundingClientRect();if(!(rect.width&&rect.height))return false;
   const kx=el.offsetWidth/rect.width,ky=el.offsetHeight/rect.height;
   items=buttons.map(b=>{
    const r=b.getBoundingClientRect();
    return {x:(r.left-rect.left+r.width/2)*kx,y:(r.top-rect.top+r.height/2)*ky,w:r.width*kx,h:r.height*ky}
   });
   texture=null;return true
  }
  function point(i){return {...items[i<0?0:i],open:0}}
  function nearest(x){
   let k=0;
   for(let j=1;j<items.length;j++)if(x>=(items[j-1].x+items[j].x)*.5)k=j;
   return k
  }
  function showPose(active){
   const {x,y,w,h,open}=pose;
   const boost=clamp(open*1.95,0,1),wide=el.id==='viewChoices'?.018:.039;
   pill.hidden=chosen<0&&!active;
   if(pill.hidden)return;
   pill.style.width=w+'px';pill.style.height=h+'px';
   pill.style.transform='translate3d('+(x-w/2)+'px,'+(y-h/2)+'px,0)';
   pill.style.setProperty('--contact',solid.matches?0:boost);
   if(!active)return;
   el.style.scale=String(1+wide*open);
   if(!solid.matches&&boost>.003){
    if(!texture){
     const d=Math.min(3,Math.max(2,devicePixelRatio||1));
     const W=canvas.width=Math.round(el.offsetWidth*d),H=canvas.height=Math.round(el.offsetHeight*d);
     const a=coverage(buttons,el.getBoundingClientRect(),d,W,H);
     texture={alpha:a,W,H,d,ctx,image:ctx.createImageData(W,H)}
    }
    paintLetters(texture,items,pose,weights);
    el.classList.add('bending');canvas.hidden=false
   }else{el.classList.remove('bending');canvas.hidden=true}
  }
  function idle(){
   cancelAnimationFrame(frame);frame=0;motion=null;texture=null;
   el.classList.remove('bending','tracking');el.style.removeProperty('scale');
   canvas.hidden=true;chosen=selection();weights=buttons.map((_,i)=>+(i===chosen));
   updateAria();
   if(measure()){pose=point(chosen);showPose(false)}
  }
  function queue(){if(!frame&&!reduce.matches)frame=requestAnimationFrame(tick)}
  function animate(type,goal,now,from=pose){
   motion={type,goal,from:{...from},start:now,prev:now};queue()
  }
  function tick(now){
   frame=0;
   if(!motion||reduce.matches||!el.offsetWidth){idle();return}
   const {type,goal,start,from}=motion;
   const t=Math.max(0,now-start),dt=clamp(now-motion.prev,1,50);
   motion.prev=now;
   const b=items[goal];if(!b){idle();return}
   let target=goal,open=0,p=0,drive=0,finish=false;
   if(type==='drag'&&track){
    const a=track;target=a.target;
    // Exact damped spring step for a moving destination. The same elapsed
    // time on 60/120 Hz screens gives the same sideways overshoot.
    const decay=.031,omega=.037,c0=Math.cos(omega*dt),s0=Math.sin(omega*dt),d0=Math.exp(-dt*decay);
    const error=pose.x-a.finger,phase=(a.v+decay*error)/omega;
    const offset=d0*(error*c0+phase*s0);
    a.v=clamp(d0*omega*(phase*c0-error*s0)-decay*offset,-3,3);
    const goalX=clamp(a.finger+offset,items[0].x-b.h*.38,items.at(-1).x+b.h*.38);
    a.speed+=(clamp(a.v/1.45,-1,1)-a.speed)*(1-Math.exp(-dt/34));
    drive=Math.abs(a.speed);
    open=from.open+(1-from.open)*sample(hold,t);
    const c=items[target];
    const width=c.w+open*c.h*.575+drive*c.h*.37;
    const height=c.h*(1+.471*open-.056*drive);
    pose={x:goalX,y:c.y+Math.tanh(a.dy/65)*c.h*.024,
     w:lerp(pose.w,width,1-Math.exp(-dt/42)),h:lerp(pose.h,height,1-Math.exp(-dt/22)),open};
    finish=t>=285&&Math.abs(error)<.02&&Math.abs(a.v)<.002&&Math.abs(pose.w-width)<.025&&drive<.002
   }else if(type==='up'){
    p=sample(spring,t);open=from.open*sample(settle,t);
    const residual=Math.max(0,sample(settle,t));
    pose={x:lerp(from.x,b.x,p),y:lerp(from.y,b.y,p),
     w:lerp(b.w,from.w,residual)+(p-1)*b.h*.084*(t>100?1:0),h:b.h+(from.h-b.h)*sample(settle,t),open};
    finish=t>=338
   }else{
    p=sample(jump,t);
    const force=sample(type==='hold'?hold:tap,t);
    open=force+from.open*(1-smooth(t/155));
    const speed=Math.sin(Math.PI*clamp(p,0,1));
    drive=speed*Math.min(1,Math.abs(b.x-from.x)/Math.max(1,b.w));
    pose={x:lerp(from.x,b.x,p),y:lerp(from.y,b.y,p),
     w:lerp(from.w,b.w,p)+b.h*(.574*force+.314*drive),
     h:lerp(from.h,b.h,clamp(p,0,1))+b.h*(.468*force-.031*drive),open};
    finish=t>=390
   }
   weights=weights.map((v,i)=>lerp(v,+(target===i),1-Math.exp(-dt/(target===i?24:43))));
   showPose(true);
   if(!finish)queue();else if(!track)idle()
  }
  function sync(){
   const next=selection();updateAria();
   if(commit||track||chosen===next)return;
   if(next<0||reduce.matches||!el.offsetWidth){
    if(next<0&&chosen>=0&&!reduce.matches&&el.offsetWidth){
     const previous=pill.style.transform;
     idle();pill.hidden=false;pill.style.transform=previous;
     const exit=pill.animate([{opacity:1,transform:previous},{opacity:.65,transform:previous+' scale(1.045)',offset:.27},
       {opacity:0,transform:previous+' scale(.83)'}],
       {duration:195,easing:'cubic-bezier(.22,.67,.28,1)'});
     exit.onfinish=()=>{if(chosen<0&&!track)pill.hidden=true}
    }else idle();
    return
   }
   if(!measure())return;
   for(const a of pill.getAnimations())a.cancel();
   const from=chosen<0?point(next):pose;
   chosen=next;animate('tap',next,performance.now(),from)
  }
  function down(e){
   const b=e.target.closest('button');
   if(track||!b||b.disabled||e.button!==0||!e.isPrimary||!measure())return;
   const k=buttons.indexOf(b);if(k<0)return;
   const rect=el.getBoundingClientRect(),start=performance.now();
   track={id:e.pointerId,button:b,start,x:e.clientX,y:e.clientY,dy:0,swipe:false,
    finger:items[k].x,v:0,speed:0,target:k,origin:k,ratio:el.offsetWidth/rect.width,from:chosen<0?point(k):{...pose}};
   for(const a of pill.getAnimations())a.cancel();
   el.classList.add('tracking');
   try{b.setPointerCapture(e.pointerId)}catch{}
   if(!reduce.matches)animate('hold',k,start,track.from)
  }
  function move(e){
   const a=track;if(!a||a.id!==e.pointerId)return;
   const delta=(e.clientX-a.x)*a.ratio;
   a.dy=e.clientY-a.y;
   if(!a.swipe&&Math.abs(delta)<4)return;
   const x=items[a.origin].x+delta,left=items[0].x,right=items.at(-1).x;
   const stop=clamp(x,left,right);
   a.finger=stop+Math.tanh((x-stop)/47)*items[0].h*.26;
   a.target=nearest(a.finger);
   if(!a.swipe){
    a.swipe=true;animate('drag',a.origin,a.start,track.from)
   }
   if(reduce.matches){pose=point(a.target);showPose(true)}else queue()
  }
  function end(e,cancel=false){
   const a=track;if(!a||e?.pointerId!=null&&e.pointerId!==a.id)return;
   if(!cancel&&e)move(e);
   track=null;const now=performance.now();suppressUntil=now+500;
   if(a.button.hasPointerCapture(a.id))a.button.releasePointerCapture(a.id);
   const k=a.target;
   if(!cancel&&!buttons[k].disabled){
    commit=true;
    try{buttons[k].click()}finally{commit=false}
   }
   chosen=selection();updateAria();
   if(reduce.matches||chosen<0||!el.offsetWidth){idle();return}
   if(!a.swipe&&!cancel&&now-a.start<136)animate('tap',chosen,a.start,a.from);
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
  const observer=new MutationObserver(sync);
  const sizes=new ResizeObserver(()=>{if(!track&&!motion)idle();else measure()});
  for(const b of buttons){
   observer.observe(b,{attributes:true,attributeFilter:['class']});sizes.observe(b)
  }
  sizes.observe(el);
  reduce.addEventListener('change',()=>{end(null,true);idle()});
  solid.addEventListener('change',()=>{end(null,true);idle()});
  document.fonts.ready.then(()=>{if(!track)idle()});idle()
 }
 for(const item of document.querySelectorAll('nav,.meterNav,#viewChoices'))mount(item)
})();
