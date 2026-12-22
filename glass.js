'use strict';
function applyTheme(){
 document.documentElement.classList.toggle('dark',darkMode);
 document.querySelector('[name="theme-color"]').content=darkMode?'#191a1c':'#e5e6e8';
 pressed($('theme'),darkMode);
 const themeKey=darkMode?'Modo claro':'Modo oscuro';
 $('theme').dataset.aria=$('theme').dataset.tip=themeKey;
 $('theme').title=tr(themeKey);$('theme').setAttribute('aria-label',tr(themeKey));
 clock();draw();meters();if(!$('pair').hidden)drawPair()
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
// Cross-fade the two fully rendered themes. This includes every canvas,
// slider, glass edge, glyph and backdrop rather than just the body paint.
let appearance=null,switchId=0;
const rootUI=document.documentElement;
function switchAppearance(){
 const id=++switchId;
 darkMode=!darkMode;
 try{localStorage.spatialTheme=darkMode?'dark':'light'}catch{}
 const motion=!reduceMotion.matches&&!document.hidden;
 const apply=()=>{
  if(switchId!==id)return;
  applyTheme();
  if(motion&&!$('room').hidden){renderRoom();renderPad();Optics.flush()}
 };
 appearance?.skipTransition();appearance=null;
 rootUI.removeAttribute('data-blending');
 for(const c of document.querySelectorAll('.oldCanvas'))c.remove();
 if(!motion){apply();themeGlyph(false);return}
 themeGlyph(true);
 const easing=darkMode?'cubic-bezier(.29,.56,.65,.95)':'cubic-bezier(.34,.12,.7,.39)';
 rootUI.style.setProperty('--theme-curve',easing);
 if(typeof document.startViewTransition==='function'){
  rootUI.dataset.blending='scene';
  try{
   const vt=appearance=document.startViewTransition(apply);
   vt.ready.catch(()=>{});
   vt.finished.catch(()=>{}).then(()=>{
    if(appearance===vt){appearance=null;rootUI.removeAttribute('data-blending')}
   });
   return
  }catch{}
 }
 // Older browsers: dissolve old canvas pixels in place over live ones.
 rootUI.dataset.blending='colors';
 for(const c of document.querySelectorAll('canvas:not(.oldCanvas)')){
  if(!c.width||!c.height||!c.clientWidth||c.getBoundingClientRect().top>innerHeight)continue;
  const copy=document.createElement('canvas');copy.className='oldCanvas';
  copy.setAttribute('aria-hidden','true');
  copy.width=c.width;copy.height=c.height;
  copy.getContext('2d').drawImage(c,0,0);
  const p=getComputedStyle(c);
  Object.assign(copy.style,{position:'absolute',pointerEvents:'none',left:c.offsetLeft+'px',top:c.offsetTop+'px',
   width:c.clientWidth+'px',height:c.clientHeight+'px',borderRadius:p.borderRadius,zIndex:p.zIndex});
  c.after(copy);copy.animate([{opacity:1},{opacity:0}],{duration:Motion.timings.theme,easing}).finished.catch(()=>{}).then(()=>copy.remove())
 }
 apply();
 setTimeout(()=>{if(switchId===id)rootUI.removeAttribute('data-blending')},Motion.timings.theme+25)
}
$('theme').onclick=switchAppearance;

applyTheme();
for(const id of ['plusZoom','minusZoom'])$(id).onclick=()=>{stopFlight();zoom=clamp(zoom*(id==='plusZoom'?1.12:1/1.12),.52,3.8);draw()};
const glassPanel=$('glassPanel'),glassButton=$('glassButton');
const reduceMotion=Motion.reduced;
function glassPopover(open){
 if(glassButton.getAttribute('aria-expanded')===String(open))return;
 glassButton.setAttribute('aria-expanded',String(open));
 if(!open){finishAdjustment();Windows.hide(glassPanel,()=>glassPanel.hidden=true);return}
 Windows.interrupt(glassPanel);glassPanel.hidden=false;
 Windows.positionPopover();Windows.reveal(glassPanel)
}
glassButton.onclick=()=>glassPopover(glassButton.getAttribute('aria-expanded')!=='true');
// Some engines send change events before the pointer has lifted. Keep
// the same set of film samples even if the finger pauses and resumes.
const tintInput=$('glassAmount');
let tintPointer=null,tintDirty=false;
function finishAdjustment(e){
 if(e?.pointerId!=null&&e.pointerId!==tintPointer)return;
 tintPointer=null;
 if(tintDirty){Optics.save();tintDirty=false}
}
tintInput.addEventListener('pointerdown',e=>{if(!e.button&&tintPointer===null)tintPointer=e.pointerId});
for(const k of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,finishAdjustment,true);
window.addEventListener('blur',finishAdjustment);
tintInput.oninput=()=>{tintDirty=true;Optics.preview(tintInput.value,tintPointer!==null)};
tintInput.onchange=()=>{if(tintPointer===null)finishAdjustment()};
$('glassReset').onclick=()=>{
 tintInput.value=24;tintInput.dispatchEvent(new Event('input'));finishAdjustment()
};
document.addEventListener('pointerdown',e=>{
 if(!glassPanel.hidden&&!glassPanel.contains(e.target)&&!glassButton.contains(e.target))glassPopover(false)
},true);
document.addEventListener('focusin',e=>{
 if(!glassPanel.hidden&&!glassPanel.contains(e.target)&&!glassButton.contains(e.target))glassPopover(false)
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!glassPanel.hidden){glassPopover(false);glassButton.focus()}
});
addEventListener('resize',()=>{if(!glassPanel.hidden)Windows.positionPopover()});
Optics.init();Windows.init();
document.addEventListener('pointermove',e=>{
 const el=e.target.closest?.('.glass,nav,.actions,#menu,#hud,dialog');
 if(!el||e.pointerType==='touch'||e.target.closest('.rangeUI'))return;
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
for(const el of document.querySelectorAll('#panel,#inspector')){
 el.addEventListener('pointerdown',()=>{
  for(const item of document.querySelectorAll('#panel,#inspector'))item.style.zIndex=item===el?7:3
 })
}

// Centre the track name by its visible ink and baseline.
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
