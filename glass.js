'use strict';
function applyTheme(){
 document.documentElement.classList.toggle('dark',darkMode);
 document.querySelector('[name="theme-color"]').content=darkMode?'#191a1c':'#e5e6e8';
 pressed($('theme'),darkMode);
 const themeKey=darkMode?'Modo claro':'Modo oscuro';
 $('theme').dataset.aria=$('theme').dataset.tip=themeKey;
 $('theme').title=tr(themeKey);$('theme').setAttribute('aria-label',tr(themeKey));
 drawWaves();draw();meters();if(!$('pair').hidden)drawPair()
}
$('theme').onclick=()=>{
 darkMode=!darkMode;
 try{localStorage.spatialTheme=darkMode?'dark':'light'}catch{}
 applyTheme();
 if(!reduceMotion.matches){
  const el=$('theme').querySelector('svg'),dir=darkMode?1:-1;
  el.getAnimations().forEach(anim=>anim.cancel());
  el.animate([[-78,.95,0],[-43,1.08,.14],[-16,1.045,.31],[2,1,.65],[0,1,1]].map(([a,k,offset])=>({
   transform:'rotate('+dir*a+'deg) scale('+k+')',offset
  })),{duration:510,easing:'linear'})
 }
};
applyTheme();
for(const id of ['plusZoom','minusZoom'])$(id).onclick=()=>{zoom=clamp(zoom*(id==='plusZoom'?1.12:1/1.12),.52,3.8);draw()};
function limits(p){
 return p.tagName==='DIALOG'?[innerWidth,innerHeight]:[$('room').clientWidth,$('room').clientHeight]
}
function fitPanel(p,x=p.offsetLeft,y=p.offsetTop){
 const [W,H]=limits(p);
 p.style.left=clamp(x,0,W-p.offsetWidth)+'px';p.style.top=clamp(y,0,H-p.offsetHeight)+'px';p.style.right='auto';
 if(p.tagName==='DIALOG'){p.style.margin='0';p.style.bottom='auto'}
}
const floating=[$('panel'),$('inspector'),$('meterDesk'),$('modal')];
for(const p of floating){
 p.querySelector('.grip')?.remove();
 const title=p.firstElementChild;
 for(const edge of ['nw','ne','sw','se','move']){
  const el=edge==='move'?title:document.createElement('div');
  if(el!==title){el.className='grip '+edge;el.dataset.edge=edge;el.setAttribute('aria-hidden','true');p.append(el)}
  el.onpointerdown=e=>{
   if(e.button!==0||e.target.closest('button'))return;
   const x=e.clientX,y=e.clientY,left=p.offsetLeft,top=p.offsetTop,w=p.offsetWidth,h=p.offsetHeight;
   const [W,H]=limits(p),right=left+w,bottom=top+h;
   const minW=Math.min(w,p.id==='panel'?226:246),minH=Math.min(h,p.id==='meterDesk'?300:p.tagName==='DIALOG'?190:155);
   let moving=el===title||e.shiftKey,started=false;
   el.setPointerCapture(e.pointerId);
   const hold=setTimeout(()=>{if(!started)moving=true},380);
   el.onpointermove=ev=>{
    if(!el.hasPointerCapture(ev.pointerId))return;
    const dx=ev.clientX-x,dy=ev.clientY-y;
    if(!started&&Math.hypot(dx,dy)<2)return;
    if(!started){
     fitPanel(p,left,top);started=true;
     p.classList.add('moving');p.dataset.dragging=moving?'move':edge;
     if(!moving){p.style.width=w+'px';p.style.height=h+'px'}
    }
    if(moving){fitPanel(p,left+dx,top+dy);Optics.schedule();return}
    const west=edge[1]==='w',north=edge[0]==='n';
    const nw=clamp(w+(west?-dx:dx),minW,west?right:W-left);
    const nh=clamp(h+(north?-dy:dy),minH,north?bottom:H-top);
    p.style.width=nw+'px';p.style.height=nh+'px';
    p.style.left=(west?right-nw:left)+'px';p.style.top=(north?bottom-nh:top)+'px';Optics.schedule();if(p.id==='inspector')renderPad()
   };
   el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{
    clearTimeout(hold);p.classList.remove('moving');delete p.dataset.dragging;el.onpointermove=null;
    if(started){fitPanel(p);if(p.id==='panel')drawWaves();draw();Optics.schedule()}
   }
  };
  el.ondblclick=e=>{if(!e.target.closest('button')){resetWindow(p);draw()}}
 }
 if(p.tagName==='DIALOG'){
  p.addEventListener('close',()=>resetWindow(p));continue
 }
 new ResizeObserver(()=>{
  if(p.hidden||p.classList.contains('moving'))return;
  if(p.style.left)fitPanel(p);if(p.id==='panel')drawWaves();draw();Optics.schedule()
 }).observe(p)
}
function resetWindow(p){for(const key of ['left','top','right','bottom','width','height','margin'])p.style[key]=''}
addEventListener('resize',()=>{for(const p of floating)if(p.style.left&&p.offsetWidth)fitPanel(p)});
const glassPanel=$('glassPanel'),glassButton=$('glassButton');
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function glassPopover(open){
 glassPanel.hidden=!open;
 glassButton.setAttribute('aria-expanded',String(open));
 if(!open)return;
 const btn=glassButton.getBoundingClientRect(),bar=glassButton.closest('header').getBoundingClientRect();
 const left=clamp(btn.left-bar.left+(btn.width-glassPanel.offsetWidth)/2,10,bar.width-glassPanel.offsetWidth-10);
 glassPanel.style.left=left+'px';glassPanel.style.transformOrigin=btn.left-bar.left-left+btn.width/2+'px top';
 if(!reduceMotion.matches)glassPanel.animate([
  {transform:'scale(.8,.65)',opacity:0},{transform:'scale(1.026,1.045)',opacity:1,offset:.6},{transform:'scale(1)',opacity:1}
 ],{duration:310,easing:'cubic-bezier(.19,.74,.3,1)'})
}
glassButton.onclick=()=>glassPopover(glassPanel.hidden);
$('glassAmount').oninput=e=>Optics.apply(e.target.value);
$('glassAmount').onchange=()=>Optics.save();
$('glassReset').onclick=()=>{Optics.apply(24);Optics.save()};
document.addEventListener('pointerdown',e=>{
 if(!glassPanel.hidden&&!glassPanel.contains(e.target)&&!glassButton.contains(e.target))glassPopover(false)
},true);
document.addEventListener('focusin',e=>{
 if(!glassPanel.hidden&&!glassPanel.contains(e.target)&&!glassButton.contains(e.target))glassPopover(false)
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!glassPanel.hidden){glassPopover(false);glassButton.focus()}
});
addEventListener('resize',()=>{if(!glassPanel.hidden)glassPopover(true)});
Optics.init();
document.addEventListener('pointermove',e=>{
 const el=e.target.closest?.('.glass,nav,.actions,#menu,#hud,dialog');
 if(!el||e.pointerType==='touch')return;
 const r=el.getBoundingClientRect();el.style.setProperty('--shine',(e.clientX-r.left)+'px');
 el.style.setProperty('--gleam',(Math.atan2(e.clientY-r.y-r.height/2,e.clientX-r.x-r.width/2)*180/Math.PI+90)+'deg')
},{passive:true});
matchMedia('(max-width: 959px)').addEventListener('change',e=>{
 $('panel').hidden=e.matches;$('showInspect').hidden=!e.matches||!current();
 for(const id of ['panel','inspector'])resetWindow($(id));
 highlightSelection()
});

// Track the selected segment as a single lens instead of flashing two fills.
const segmentBar=document.querySelector('nav');
function alignTab(){
 const active=segmentBar.querySelector('.active');
 segmentBar.style.setProperty('--tab-x',active.offsetLeft+'px');
 segmentBar.style.setProperty('--tab-w',active.offsetWidth+'px')
}
new ResizeObserver(alignTab).observe(segmentBar);
new MutationObserver(alignTab).observe(segmentBar,{attributes:true,attributeFilter:['class'],subtree:true});
alignTab();
for(const el of document.querySelectorAll('#panel,#inspector,#meterDesk')){
 el.addEventListener('pointerdown',()=>{
  for(const item of document.querySelectorAll('aside'))item.style.zIndex=item===el?7:3
 })
}

// Measure the real baseline and visible ink. A geometrically centred
// line box can leave the track name a pixel above the slider symbol.
(()=>{
 const name=$('obj'),metrics=document.createElement('canvas').getContext('2d');
 const probe=document.createElement('span'),base=document.createElement('i');
 probe.style.cssText='position:fixed;left:-9999px;top:0;width:max-content;visibility:hidden;white-space:nowrap;pointer-events:none';
 probe.setAttribute('aria-hidden','true');
 base.style.cssText='display:inline-block;vertical-align:baseline;height:0;width:0';
 probe.append('Ágj',base);document.body.append(probe);
 let key='';
 function alignName(){
  if(!name.clientWidth)return;
  const css=getComputedStyle(name);
  const font=[css.fontStyle,css.fontWeight,css.fontSize,css.fontFamily].join(' ');
  const currentKey=[font,name.textContent,css.lineHeight].join('/');
  if(currentKey===key)return;
  key=currentKey;
  probe.style.font=font;probe.style.lineHeight=css.lineHeight;metrics.font=font;
  const m=metrics.measureText(name.textContent);
  const b=probe.getBoundingClientRect(),offset=base.getBoundingClientRect().top-b.top;
  const centre=offset+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2;
  const shift=clamp(b.height/2-centre,-2.5,2.5);
  name.style.setProperty('--optical-y',Math.round(shift*devicePixelRatio)/devicePixelRatio+'px');
  name.title=name.textContent
 }
 new ResizeObserver(alignName).observe(name);
 new MutationObserver(alignName).observe(name,{childList:true,characterData:true,subtree:true});
 document.fonts.ready.then(()=>{key='';alignName()})
})();

for(const type of ['pointerdown','focusin'])document.addEventListener(type,e=>{
 $('inspector').classList.toggle('keyWindow',$('inspector').contains(e.target))
},true);
