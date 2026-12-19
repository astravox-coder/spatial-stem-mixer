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
// Two asymmetrical animations measured from the 60 fps reference. The
// centre disk expands until it meets the rim, then retracts as the glyph
// completes the half turn. Times in ms, angle, core, solid rim, ring in/out.
const themeGlyph=(()=>{
 const mark=$('theme').querySelector('path');
 const light=[0,13,33,27.5,33],dark=[-180,13,33,27.5,33];
 const toDark=[
  [0,...light],[50,-45,18,32,29,32],[83,-71,21,29,27,31],
  [133,-101,24,26,25,31],[183,-121,24,28,27,32],
  [233,-136,23,31,30,33],[283,-148,22,33,32.8,34.5],
  [350,-159,21,35,34,35],[417,-167,19,35,33,35],
  [517,-173.5,17,34.5,31,34.5],[633,-177.5,14.5,33.6,28,33.6],
  [750,-179,13.3,33,27.5,33],[883,...dark]
 ];
 const toLight=[
  [0,...dark],[67,-138,17,33,30,33],[133,-102,20,33,31,33],
  [200,-70,22,32,32,33],[267,-52,25,31,30,35],
  [333,-34,28,29,28.5,35],[400,-22,25,30,29.5,34],
  [500,-11,20,31,30,32],[600,-5,16,32,28.5,32],
  [700,-2,14,33,27.5,33],[800,-.7,13.3,33,27.5,33],[900,...light]
 ];
 let frame=0,pose;
 function paint(next){
  pose=next;
  const [angle,r,L,I,R]=next;
  const half=(radius,right)=>'M0 '+(-radius)+'A'+radius+' '+radius+' 0 0 '+(+right)+' 0 '+radius+'Z';
  mark.setAttribute('transform','translate(12 12) rotate('+angle+') scale(.33333333)');
  mark.setAttribute('d',half(L,false)+half(r,false)+half(r,true)+half(R,true)+half(I,true))
 }
 function change(animate){
  const target=darkMode?dark:light;
  if(frame)cancelAnimationFrame(frame);
  if(!animate){paint(target);frame=0;return}
  const path=darkMode?toDark:toLight,start=performance.now(),initial=pose;
  function step(now){
   const t=Math.max(0,now-start);
   if(t>=path.at(-1)[0]||reduceMotion.matches){paint(target);frame=0;return}
   let i=1;while(path[i][0]<t)i++;
   const a=path[i-1],b=path[i],k=(t-a[0])/(b[0]-a[0]);
   // A rapid reversal starts on the last visible shape.
   const carry=Math.max(0,1-t/310)**2;
   paint(initial.map((value,j)=>a[j+1]+(b[j+1]-a[j+1])*k+(value-path[0][j+1])*carry));
   frame=requestAnimationFrame(step)
  }
  frame=requestAnimationFrame(step)
 }
 change(false);
 return change
})();
$('theme').onclick=()=>{
 darkMode=!darkMode;
 try{localStorage.spatialTheme=darkMode?'dark':'light'}catch{}
 applyTheme();
 themeGlyph(!reduceMotion.matches)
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
