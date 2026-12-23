'use strict';
// Óptica de borde bends a narrow strip of the original scene. The optical
// surface sits BELOW the full-area Efecto frosted, never on top of its tint.
const Optics=(()=>{
 const reduced=matchMedia('(prefers-reduced-transparency: reduce)');
 const root=document.documentElement;
 // Surface controls are in CSS pixels. Small and large windows share
 // the same edge but not the residual film at the clear end of the dial.
 const profile=Object.freeze({width:10.9,ratio:.55,reach:2.68,outer:.53});
 const band=(r,k=1)=>Math.min(profile.ratio*r,profile.width*k);
 const frosted=(f,t=f*f)=>({
  '--clear-blur':(8*f+10*t)+'px','--regular-blur':(1.15+12*f+11*t)+'px',
  '--glass-alpha':.021+.652*f+.17*t,'--regular-alpha':.125+.56*f+.16*t,
  '--tint-boost':Motion.smooth(f/.28),'--saturation':(100+34*Motion.smooth(f/.38))+'%',
 });
 let amount=24;
 try{const v=localStorage.getItem('spatialTint');if(v!==null&&Number.isFinite(+v))amount=clamp(+v,0,100)}catch{}
 const layers=[],surfaces=new Map();
 let power=1,scheduleId=0,sceneVersion=0;
 function ray(s){
  const a=clamp(s,0,.9999),angle=Math.asin(a);
  return Math.tan(angle-Math.asin(a/1.5))*(.65+.48*Math.sqrt(1-a*a))
 }
 const fade=q=>q*q*q*(q*(6*q-15)+10);
 // Puente de coalescencia. A ray at inward distance d reaches
 // d + power * rim * bridge(1-d/rim). The derivative changes sign:
 // one surface point has two images, first a compressed reflection,
 // then a single connected image as the subject reaches the fold.
 // This is a continuous mapping of the scene, independent of the shape
 // or colour of the subject. Value, slope and curvature vanish at q=0.
 function bridge(q){return .96*q**4*(.5+.5*q)+.04*fade(q)}
 const stride=8;
 function map(w,h,r,k=1){
  const rim=band(r,k),key=[w,h,r,k].join();
  if(surfaces.has(key))return surfaces.get(key);
  const halfW=w/2,halfH=h/2,side=Math.ceil(r+1);
  // Store just the perimeter. Direct writes avoid a large growable
  // array when a resize changes every corner on consecutive frames.
  const buf=new Float32Array(Math.min(w*h,2*(w+h)*Math.ceil(rim+2)+4*side*side)*stride);
  let i=0;
  for(let y=0;y<h;y++){
   const dy=y+.5-halfH,v=Math.max(0,Math.abs(dy)-halfH+r);
   for(let x=0;x<w;x++){
    if(Math.abs(dy)<halfH-rim&&x===side&&w>2*side)x=w-side;
    const dx=x+.5-halfW,u=Math.max(0,Math.abs(dx)-halfW+r),len=Math.sqrt(u*u+v*v);
    if(!len||len<r-rim||len>r+.5)continue;
    const q=clamp(1-(r-len)/rim,0,1),t=bridge(q)*rim;
    const nx=-Math.sign(dx)*u/len,ny=-Math.sign(dy)*v/len;
    // Project a subpixel footprint along the normal to suppress aliasing
    // of narrow rails, hairlines and distant highlights in the reflection.
    const slope=.96*q**3*(2+2.5*q)+1.2*q*q*(1-q)**2;
    const step=Math.max(0,slope-1/profile.reach)*.32;
    buf[i++]=x;buf[i++]=y;buf[i++]=nx*t;buf[i++]=ny*t;
    buf[i++]=fade(Math.min(1,q*1.92));buf[i++]=.34*q**4;
    buf[i++]=nx*step;buf[i++]=ny*step
   }
  }
  const a=buf.subarray(0,i);
  if(surfaces.size>=10)surfaces.delete(surfaces.keys().next().value);
  surfaces.set(key,a);return a
 }
 // Blink supports SVG displacement of the live HTML backdrop. This map
 // contains ray vectors only. Neutral pixels leave the entire interior
 // undistorted, even when a window is resized or animated.
 const nativeRays=!!window.chrome&&CSS.supports('backdrop-filter','url(#lens)');
 // Safari applies the system blur to the refracted scene and the live
 // controls in one pass. WebKitGTK can advertise the property without
 // compositing it, so retain the integrated shader film on that port.
 const softwareFilm=!nativeRays&&(
  !(CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)'))||
  (CSS.supports('-webkit-backdrop-filter','blur(1px)')&&/Linux|BSD/.test(navigator.platform)));
 root.toggleAttribute('data-software-film',softwareFilm);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 const masks=new Map();
 svg.setAttribute('aria-hidden','true');svg.style='position:fixed;width:0;height:0;pointer-events:none';
 if(nativeRays)document.body.append(svg);
 function geometry(L){
  const {el}=L,w=el.offsetWidth,h=el.offsetHeight;
  if(!w||!h)return false;
  const half=Math.min(w,h)/2;
  const r=el.classList.contains('circleKey')?half:Math.min(half,parseFloat(getComputedStyle(el).borderRadius)||0);
  L.w=w;L.h=h;L.r=r;
  return r>0
 }
 function nativeLens(L){
  if(!geometry(L)||reduced.matches||L.w*L.h>1400000){
   L.el.style.removeProperty('--lens');L.key='';return
  }
  const {w,h,r}=L,key=[w,h,r,+L.header].join('/');
  if(key===L.key)return;
  L.key=key;
  let def=masks.get(key);
  if(!def){
   const mapping=map(w,h,r);
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),a=im.data;
   for(let j=0;j<a.length;j+=4){a[j]=a[j+1]=128;a[j+3]=255}
   for(let i=0;i<mapping.length;i+=stride){
    const j=(mapping[i]+mapping[i+1]*w)*4;
    a[j]+=mapping[i+2]*10;a[j+1]+=mapping[i+3]*10
   }
   ctx.putImageData(im,0,0);
   const filter=document.createElementNS(ns,'filter');
   const reach=L.header?profile.reach:power;
   const id='rays-'+w+'-'+h+'-'+String(r).replace('.','-')+(L.header?'-header':'');
   for(const [k,val] of Object.entries({id,'color-interpolation-filters':'sRGB',x:'0%',y:'0%',width:'100%',height:'100%'}))filter.setAttribute(k,val);
   filter.innerHTML='<feImage width="'+w+'" height="'+h+'" x="0" y="0" preserveAspectRatio="none" href="'+c.toDataURL()+'" result="rays"/><feDisplacementMap in="SourceGraphic" in2="rays" xChannelSelector="R" yChannelSelector="G" scale="'+reach*25.5+'"/>';
   svg.append(filter);
   def={id,filter,fixed:L.header};masks.set(key,def)
  }
  L.el.style.setProperty('--lens','url(#'+def.id+')');
  for(const [k,d] of masks)if(!layers.some(l=>l.key===k)){d.filter.remove();masks.delete(k)}
 }
 let renderer=null,tintPending=false;
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const lightBase=rgb('#e5e6e8'),darkBase=rgb('#191a1c');
 const lightHeader=rgb('#ecedf1'),darkHeader=rgb('#242426');
 function enableShader(){
  if(nativeRays||renderer||reduced.matches)return;
  try{
   renderer=roomGlass(()=>{root.removeAttribute('data-rendered-glass')},()=>{
    renderer=null;enableShader();schedule(true)
   });
   root.toggleAttribute('data-rendered-glass',!!renderer)
  }catch{
   // CSS backdrop filters and the specular layer remain operational.
   renderer=null;root.removeAttribute('data-rendered-glass')
  }
 }
 function visiblePanes(){
  if(!cv.width||!cv.height||$('room').hidden||reduced.matches)return [];
  const rect=cv.getBoundingClientRect(),bounds=window.roomBounds;
  if(!rect.width||!rect.height)return [];
  const sx=cv.width/rect.width,sy=cv.height/rect.height;
  const panes=[],f=amount/100,boost=Motion.smooth(f/.28);
  for(const L of layers){
   const {el,kind}=L;
   if(L.action&&!el.matches('.held,.returning'))continue;
   if(!el.offsetWidth||!el.offsetHeight)continue;
   const b=el.getBoundingClientRect();
   if(!b.width||!b.height||b.bottom<=rect.top||b.top>=rect.bottom)continue;
   const x=b.left-rect.left,y=b.top-rect.top;
   // Plain parts of the room have a constant analytic colour. Treat the
   // boundary of the solid header separately, even outside scene bounds.
   const blur=!softwareFilm?0:kind===0?8*f+10*f*f:1.15+12*f+11*f*f+(kind===3?3+6*boost:kind===2?1.8+4.2*boost:0);
   const margin=profile.width*power+2*blur;
   if(bounds&&y>0&&(x+b.width+margin<bounds[0]||y+b.height+margin<bounds[1]||
      x-margin>bounds[2]||y-margin>bounds[3]))continue;
   if(!L.r&&!geometry(L))continue;
   const parent=el===$('trackBody')?$('panel'):el;
   const alpha=Number(getComputedStyle(parent).opacity);
   if(alpha<.003)continue;
   const width=L.w,height=L.h;
   panes.push({x:x*sx,y:y*sy,sw:b.width*sx,sh:b.height*sy,width,height,
    r:L.r,rim:band(L.r),sigma:blur*sx,alpha})
  }
  return panes
 }
 // On systems without a compositor blur, soften the real controls that
 // a floating window covers. This never copies controls into the room.
 let softened=new Set(),lastCover='';
 function softenControls(){
  const overlays=[$('meterDesk'),$('glassPanel'),$('modal')].map(el=>el.offsetWidth?el.getBoundingClientRect():null);
  const key=overlays.map(r=>r?[r.x,r.y,r.width,r.height].map(Math.round).join(','):'').join('/');
  if(key===lastCover)return;
  lastCover=key;
  const next=new Set();
  if(overlays.some(Boolean)){
   const nodes=document.querySelectorAll('#tools,#hud,#layout,#showInspect,#dragbar,.scope,#meta,#controls .ctrl,#metadata,#editbar,#trackBody .panelTitle,#tracks .track,#meterDesk .panelTitle,#meterDesk .meterNav,#meterDesk .meterBody,#meterDesk .readFoot,.bar nav');
   for(const el of nodes){
    const b=el.getBoundingClientRect();if(!b.width)continue;
    const x=b.left+b.width/2,y=b.top+b.height/2;
    const first=el.closest('#meterDesk')?1:0;
    if(overlays.some((m,i)=>i>=first&&m&&x>m.left&&x<m.right&&y>m.top&&y<m.bottom&&
       (!el.matches('.scope')||b.bottom<=m.bottom&&b.top>=m.top)))next.add(el)
   }
  }
  for(const el of softened)if(!next.has(el))el.removeAttribute('data-covered');
  for(const el of next)if(!softened.has(el))el.setAttribute('data-covered','');
  softened=next
 }
 function render(){
  scheduleId=0;
  if(tintPending)tintStyles();
  for(const a of moving)if(a.playState!=='running'&&!a.pending)moving.delete(a);
  if(moving.size)schedule();
  if(softwareFilm)softenControls();
  if(nativeRays||!renderer)return;
  renderer.paint(sceneVersion,visiblePanes(),darkMode?darkBase:lightBase,darkMode?darkHeader:lightHeader,power,softwareFilm?1+.34*Motion.smooth(amount/38):1)
 }
 function pose(el){
  if(!renderer)return;
  if(el.closest('.bar')&&!el.matches('.keyContact,.held'))return;
  if(scheduleId)cancelAnimationFrame(scheduleId);
  render()
 }
 function schedule(changed=false){
  if(changed===true)sceneVersion++;
  if(!scheduleId&&(!nativeRays||tintPending))scheduleId=requestAnimationFrame(render)
 }
 // Window pose and scene draws share the same time line. Native backdrops
 // follow their elements directly, while the room shader uses actual bounds.
 const moving=new Set();
 function follow(animation){
  if(nativeRays||!renderer||!animation)return;
  moving.add(animation);schedule()
 }
 function tintStyles(){
  tintPending=false;
  const f=amount/100,prev=power;
  power=reduced.matches?0:profile.reach-.64*f;
  root.toggleAttribute('data-solid',reduced.matches);
  const styles=frosted(f),boost=styles['--tint-boost'],regular=styles['--regular-alpha'],small=styles['--glass-alpha'];
  const overlay=regular+(1-regular)*boost;
  for(const L of layers){
   const {el,coat,kind,header}=L;
   if(!coat)continue;
   // The rail sits on a solid reference colour, which should not drift
   // to white as the frost is increased elsewhere in the room.
   if(header){coat.style.opacity=darkMode?.038:.075;continue}
   let alpha=kind===0?small:regular;
   if(kind===1&&(darkMode||el.id==='inspector'&&innerWidth<960))alpha=Motion.lerp(regular,overlay,.20);
   if(kind===2)alpha=Motion.lerp(regular,overlay,darkMode?.65:.49);
   if(kind===3)alpha=Motion.lerp(regular,overlay,darkMode?.78:.63);
   if(softwareFilm&&kind>=2)alpha=Math.max(alpha,kind===3?.54:el.id==='glassPanel'?.41:.26);
   coat.style.opacity=alpha;
   if(renderer&&softwareFilm)continue;
   const blur=kind===0?parseFloat(styles['--clear-blur']):parseFloat(styles['--regular-blur'])+(kind===3?3+6*boost:kind===2?1.8+4.2*boost:0);
   el.style.setProperty('--blur',blur+'px');
   el.style.setProperty('--saturation',styles['--saturation'])
  }
  if(footerCoat)footerCoat.style.opacity=small;
  if(nativeRays&&prev!==power)for(const d of masks.values())if(!d.fixed)d.filter.lastElementChild.setAttribute('scale',power*25.5);
  $('glassAmount').setAttribute('aria-valuetext',amount+' %')
 }
 // A drag and a settled value have exactly the same render path. At most
 // one update is committed per display frame. Saving only writes storage.
 function preview(value){
  amount=clamp(+value,0,100);tintPending=true;schedule()
 }
 function apply(value){
  amount=clamp(+value,0,100);$('glassAmount').value=amount;
  tintStyles();schedule()
 }
 let footerCoat;
 function makeCoat(el){
  const coat=document.createElement('span');coat.setAttribute('aria-hidden','true');coat.className='glassCoat';
  el.append(coat);
  return coat
 }
 function init(){
  footerCoat=makeCoat(document.querySelector('footer'));
  const observe=new ResizeObserver(entries=>{
   for(const {target} of entries){
    const L=layers.find(l=>l.el===target);
    if(!L)continue;
    if(nativeRays){
     clearTimeout(L.timer);
     if(L.key&&target.closest('.moving')){
      target.style.removeProperty('--lens');L.key='';
      L.timer=setTimeout(()=>nativeLens(L),80)
     }else nativeLens(L)
    }else geometry(L)
   }
   schedule()
  });
  const watch=new MutationObserver(()=>{lastCover='';schedule()});
  if(softwareFilm){
   for(const id of ['inside','tracks','content','controls']){
    $(id).addEventListener('scroll',()=>{lastCover='';schedule()},{passive:true})
   }
   watch.observe($('tracks'),{childList:true});watch.observe($('controls'),{childList:true})
  }
  const nodes=document.querySelectorAll('#hud,#tools,#trackBody,#inspector,#showInspect,#meterDesk,#modal,#glassPanel,.bar .circleKey,.bar .actions,.bar .actions > button,.bar nav');
  for(const el of nodes){
   const kind=el.id==='meterDesk'?3:el.matches('#modal,#glassPanel')?2:el.matches('#trackBody,#inspector')?1:0;
   const header=!!el.closest('.bar')&&!kind;
   const action=el.matches('.actions > button');
   const coat=action||el.matches('.circleKey')?null:makeCoat(el);
   el.classList.add('opticalSurface');layers.push({el,kind,header,coat,action});observe.observe(el);
   watch.observe(el,{attributes:true,attributeFilter:['hidden','open','data-leaving']})
  }
  watch.observe($('room'),{attributes:true,attributeFilter:['hidden']});
  watch.observe($('panel'),{attributes:true,attributeFilter:['hidden','data-leaving']});
  reduced.addEventListener('change',()=>{
   enableShader();apply(amount);
   if(nativeRays)for(const L of layers)nativeLens(L)
  });
  enableShader();apply(amount)
 }
 function save(){try{localStorage.setItem('spatialTint',amount)}catch{}}
 function flush(){
  if(scheduleId)cancelAnimationFrame(scheduleId);
  sceneVersion++;render()
 }
 return {ray,map,edge:map,band,bridge,profile,frosted,init,schedule,follow,pose,flush,preview,apply,save,refresh:tintStyles,
   get power(){return power},get tint(){return amount}}
})();
