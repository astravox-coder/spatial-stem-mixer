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
  '--film-cover':Motion.smooth(f/.42),'--lip-width':profile.width+'px',
  '--tint-boost':Motion.smooth(f/.28),'--saturation':(100+34*Motion.smooth(f/.38))+'%',
 });
 let amount=24;
 try{const v=localStorage.getItem('spatialTint');if(v!==null&&Number.isFinite(+v))amount=clamp(+v,0,100)}catch{}
 const layers=[],native=[],surfaces=new Map();
 let power=1,scheduleId=0,sceneVersion=0,tintFrame=0,commitTimer=0;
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
 // Popovers can refract HTML with a displacement map where supported.
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('aria-hidden','true');svg.style='position:fixed;width:0;height:0;pointer-events:none';
 document.body.append(svg);
 function lensTexture(el,w,h){
  const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)),mapping=map(w,h,r);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),a=im.data;
  // Zero displacement throughout the interior.
  for(let j=0;j<a.length;j+=4){a[j]=a[j+1]=128;a[j+3]=255}
  for(let i=0;i<mapping.length;i+=stride){
   const k=(mapping[i]+mapping[i+1]*w)*4;
   a[k]+=mapping[i+2]*10;a[k+1]+=mapping[i+3]*10
  }
  ctx.putImageData(im,0,0);return c.toDataURL()
 }
 function svgLens(L){
  const {el,id}=L,w=el.clientWidth,h=el.clientHeight;
  if(!w||!h||w*h>950000||reduced.matches){el.style.removeProperty('--lens');return}
  let filter=$(id);
  if(!filter){
   filter=document.createElementNS(ns,'filter');filter.id=id;
   for(const [k,val] of Object.entries({'color-interpolation-filters':'sRGB',x:'0%',y:'0%',width:'100%',height:'100%'}))filter.setAttribute(k,val);
   svg.append(filter)
  }
  filter.innerHTML='<feImage width="'+w+'" height="'+h+'" x="0" y="0" preserveAspectRatio="none" href="'+lensTexture(el,w,h)+'" result="rays"/><feDisplacementMap in="SourceGraphic" in2="rays" xChannelSelector="R" yChannelSelector="G" scale="'+power*25.5+'"/>';
  el.style.setProperty('--lens','url(#'+id+')')
 }
 // Keep a full backing sheet only for browsers that composite the frost
 // here. Other browsers sample small crops under the refractive edges.
 const sheet=document.createElement('canvas'),read=sheet.getContext('2d',{willReadFrequently:true,alpha:false});
 const needsComposite=!('filter' in read)||CSS.supports('-webkit-touch-callout','none');
 // All effects belong to the window they decorate. The WebKit edge
 // sampler uses the difference of two client rects, so header height,
 // safe-area insets and zoom never enter as an extra offset.
 let sceneKey='';
 function background(ox,oy,w,h,dx,dy,bounds,pad){
  const W=cv.width,H=cv.height,base=darkMode?'#191a1c':'#e5e6e8';
  const l=Math.max(0,Math.floor(Math.max(bounds[0],ox-pad*dx))),
        t=Math.max(0,Math.floor(Math.max(bounds[1],oy-pad*dy))),
        r=Math.min(W,Math.ceil(Math.min(bounds[2],ox+(w+pad)*dx))),
        b=Math.min(H,Math.ceil(Math.min(bounds[3],oy+(h+pad)*dy)));
  const sw=Math.max(2,r-l),sh=Math.max(2,b-t);
  const key=[sceneVersion,W,H,darkMode].join();
  const x=needsComposite?0:l,y=needsComposite?0:t;
  const width=needsComposite?W:sw,height=needsComposite?H:sh;
  if(!needsComposite||key!==sceneKey){
   // Grow in blocks so orbiting never reallocates the sheet each frame.
   if(needsComposite?sheet.width!==W:sheet.width<width)sheet.width=needsComposite?W:Math.ceil(width/128)*128;
   if(needsComposite?sheet.height!==H:sheet.height<height)sheet.height=needsComposite?H:Math.ceil(height/128)*128;
   read.fillStyle=base;read.fillRect(0,0,width,height);
   for(const layer of [cv,$('badges')])read.drawImage(layer,x,y,width,height,0,0,width,height);
   sceneKey=key
  }
  return {src:read.getImageData(l-x,t-y,sw,sh).data,sw,sh,l,t}
 }
 // On WebKit, a backdrop on a negative-z pseudo-element can miss the
 // compositor's scene. Feed the same two images to a normal CSS filter
 // on one native-resolution canvas. The overscan prevents dark seams.
 function addComposite(L){
  const clip=document.createElement('div'),image=document.createElement('canvas');
  clip.className='sceneFrost';clip.setAttribute('aria-hidden','true');clip.hidden=true;
  clip.append(image);L.el.append(clip);L.el.classList.add('sceneComposite');
  L.clip=clip;L.image=image;L.paint=image.getContext('2d')
 }
 function composite(L,w,h,k,ox,oy,dx,dy){
  const {image,paint:p,clip,c}=L;
  // A fixed overscan keeps the image buffer stable as the tint changes.
  const inset=Math.ceil((L.large?68:48)*k),pad=inset/k+'px';
  const W=w+2*inset,H=h+2*inset;
  if(image.width!==W||image.height!==H){
   image.width=W;image.height=H;image.style.setProperty('--bleed',pad)
  }
  p.fillStyle=darkMode?'#191a1c':'#e5e6e8';p.fillRect(0,0,W,H);
  p.drawImage(sheet,ox-inset*dx,oy-inset*dy,W*dx,H*dy,0,0,W,H);
  p.drawImage(c,inset,inset);
  clip.hidden=false;
  if(L.live)endPreview(L)
 }
 // During a tint gesture, blend the two closest samples of the current
 // surface. Each level reuses the previous one at half size. We never
 // read pixels back or run a variable full-resolution blur per input.
 function previewFrost(L,styles){
  if(!L.clip||L.clip.hidden)return;
  if(!L.live){
   const c=document.createElement('canvas');
   c.className='filmSample';L.clip.append(c);
   const d=Math.min(2,devicePixelRatio||1);
   c.width=Math.ceil(L.c.width/d);c.height=Math.ceil(L.c.height/d);
   L.live={c,ctx:c.getContext('2d',{alpha:false}),levels:[L.image],d}
  }
  const {c,ctx,levels,d}=L.live;
  let r=parseFloat(styles[L.large?'--regular-blur':'--clear-blur']);
  if(L.overlay)r+=L.el===$('meterDesk')?3+6*styles['--tint-boost']:1.8+4.2*styles['--tint-boost'];
  const level=clamp(Math.log2(Math.max(1,2*d*r)),0,7),low=Math.floor(level),high=Math.ceil(level);
  while(levels.length<=high){
   const a=levels.at(-1),b=document.createElement('canvas');
   b.width=Math.max(1,Math.ceil(a.width/2));b.height=Math.max(1,Math.ceil(a.height/2));
   b.getContext('2d',{alpha:false}).drawImage(a,0,0,b.width,b.height);levels.push(b)
  }
  const w=L.c.width/L.image.width,h=L.c.height/L.image.height;
  function pass(a,opacity){
   ctx.globalAlpha=opacity;
   ctx.drawImage(a,(1-w)*a.width/2,(1-h)*a.height/2,w*a.width,h*a.height,0,0,c.width,c.height)
  }
  pass(levels[low],1);
  if(high!==low)pass(levels[high],level-low)
 }
 function endPreview(L){
  if(!L.live)return;
  // Release the temporary backing stores promptly on memory-limited iPads.
  L.live.c.remove();
  L.live.c.width=0;
  for(const level of L.live.levels)if(level!==L.image)level.width=0;
  L.live=null
 }
 function clearLayer(L){endPreview(L);L.c.hidden=true;if(L.clip)L.clip.hidden=true;L.key=null}
 // Bilinear samples from the composited room. No DOM snapshots, solid
 // highlights or object-specific sprites are added to the glass.
 function tap(rgb,src,w,h,x,y,weight){
  const X=clamp(x,0,w-1.001),Y=clamp(y,0,h-1.001),x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0;
  const a=4*(y0*w+x0),b=a+4*w;
  const l=(1-fx)*weight,r=fx*weight,tl=(1-fy)*l,tr=(1-fy)*r,bl=fy*l,br=fy*r;
  for(let j=0;j<3;j++)rgb[j]+=tl*src[a+j]+tr*src[a+4+j]+bl*src[b+j]+br*src[b+4+j]
 }
 function renderSurface(L,room){
  const {el,c,ctx}=L;
  if(reduced.matches||!el.offsetWidth||!el.offsetHeight||!room.width||!room.height){clearLayer(L);return}
  // An exiting pane carries its last local sample as it shrinks.
  if(el.closest('[data-leaving]'))return;
  const b=Windows.surfaceRect(el),x=b.left-room.left,y=b.top-room.top;
  const bounds=window.roomBounds;
  const reach=profile.width*profile.reach*profile.outer+1;
  const plain=bounds&&(x+b.width+reach<bounds[0]||y+b.height+reach<bounds[1]||x-reach>bounds[2]||y-reach>bounds[3]);
  el.classList.toggle('plainBelow',!!plain);
  if(!b.width||!b.height||plain||!L.clip&&bounds&&
    x+40<bounds[0]&&y+40<bounds[1]&&x+b.width-40>bounds[2]&&y+b.height-40>bounds[3]){
   clearLayer(L);return
  }
  const k=Math.min(2,devicePixelRatio||1),w=Math.round(el.offsetWidth*k),h=Math.round(el.offsetHeight*k);
  if(w<2||h<2)return;
  const key=[sceneVersion,x,y,b.width,b.height,w,h,power,darkMode].join();
  c.hidden=false;if(L.key===key)return;L.key=key;
  if(!L.map||c.width!==w||c.height!==h){
   c.width=w;c.height=h;
   const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)*k);
   L.map=map(w,h,r,k);L.im=ctx.createImageData(w,h);L.strip=Math.ceil(r+1)
  }
  const mapData=L.map,target=L.im.data;
  const sx=cv.width/room.width,sy=cv.height/room.height;
  const ox=x*sx,oy=y*sy,dx=b.width*sx/w,dy=b.height*sy/h;
  const area=bounds?[bounds[0]*sx,bounds[1]*sy,bounds[2]*sx,bounds[3]*sy]:[0,0,cv.width,cv.height];
  const margin=power*(profile.width*k+1.5)+2;
  const {src,sw,sh,l,t}=background(ox,oy,w,h,dx,dy,area,margin);
  const base=darkMode?[25,26,28]:[229,230,232];
  const left=(l-ox)/dx-margin,right=(l+sw-ox)/dx+margin;
  const top=(t-oy)/dy-margin,bottom=(t+sh-oy)/dy+margin;
  const rgb=new Float32Array(3),outside=new Float32Array(3);
  for(let i=0;i<mapData.length;i+=stride){
   const u=mapData[i],v=mapData[i+1],p=4*(v*w+u);
   if(u<left||u>right||v<top||v>bottom){
    target[p]=base[0];target[p+1]=base[1];target[p+2]=base[2];target[p+3]=255*mapData[i+4];continue
   }
   const ix=ox-l+(u+.5)*dx-.5,iy=oy-t+(v+.5)*dy-.5;
   const du=power*mapData[i+2]*dx,dv=power*mapData[i+3]*dy;
   const X=ix+du,Y=iy+dv;
   const ax=power*mapData[i+6]*dx,ay=power*mapData[i+7]*dy;
   const wide=ax*ax+ay*ay>.38;
   rgb[0]=rgb[1]=rgb[2]=0;
   tap(rgb,src,sw,sh,X,Y,wide?.4:1);
   if(wide){
    tap(rgb,src,sw,sh,X-ax,Y-ay,.3);
    tap(rgb,src,sw,sh,X+ax,Y+ay,.3)
   }
   // A weaker exterior ray catches a subject before physical contact
   // from the opposite side, without dimming a bright primary image.
   let reflection=mapData[i+5];
   if(reflection>.012){
    outside[0]=outside[1]=outside[2]=0;
    tap(outside,src,sw,sh,ix-profile.outer*du,iy-profile.outer*dv,1);
    reflection*=clamp(1+((outside[0]+2*outside[1]+outside[2])-(rgb[0]+2*rgb[1]+rgb[2]))/640,0,1);
    for(let j=0;j<3;j++)rgb[j]+=(outside[j]-rgb[j])*reflection
   }
   target[p]=rgb[0];target[p+1]=rgb[1];target[p+2]=rgb[2];target[p+3]=255*mapData[i+4]
  }
  const s=L.strip;
  if(Math.min(w,h)<=2*s)ctx.putImageData(L.im,0,0);
  else{
   ctx.putImageData(L.im,0,0,0,0,w,s);
   ctx.putImageData(L.im,0,0,0,h-s,w,s);
   ctx.putImageData(L.im,0,0,0,s,s,h-2*s);
   ctx.putImageData(L.im,0,0,w-s,s,s,h-2*s)
  }
  if(L.clip)composite(L,w,h,k,ox,oy,dx,dy)
 }
 function render(){
  scheduleId=0;
  if(!cv.width||$('room').hidden){
   for(const item of layers)if(item.overlay){clearLayer(item);item.el.classList.add('plainBelow')}
   return
  }
  const room=cv.getBoundingClientRect();
  for(const item of layers)renderSurface(item,room)
 }
 function schedule(changed=false){
  if(changed===true)sceneVersion++;
  if(!scheduleId)scheduleId=requestAnimationFrame(render)
 }
 // CSS handles the live tint and frost. Read and resample the source
 // only when the gesture settles, or if the underlying scene changes.
 // The 3D canvas and the glyphs do not depend on the glass level.
 function tintStyles(live=false){
  tintFrame=0;
  const f=amount/100;
  root.toggleAttribute('data-solid',reduced.matches);
  root.toggleAttribute('data-clear-edge',!reduced.matches&&f<.42);
  const styles=frosted(f);
  if(live&&needsComposite&&!reduced.matches){
   root.toggleAttribute('data-tuning',true);
   for(const L of layers)previewFrost(L,styles)
  }
  for(const [name,v] of Object.entries(styles))root.style.setProperty(name,v);
  $('glassAmount').setAttribute('aria-valuetext',amount+' %')
 }
 function settleTint(){
  clearTimeout(commitTimer);commitTimer=0;
  if(tintFrame){cancelAnimationFrame(tintFrame);tintStyles()}
  if(needsComposite){
   root.removeAttribute('data-tuning');
   for(const L of layers)endPreview(L)
  }
  const next=reduced.matches?0:profile.reach-.64*amount/100;
  if(next===power)return;
  power=next;
  for(const L of native)$(L.id)?.lastElementChild?.setAttribute('scale',power*25.5);
  schedule()
 }
 function preview(value,held=false){
  amount=clamp(+value,0,100);
  if(!tintFrame)tintFrame=requestAnimationFrame(()=>tintStyles(true));
  clearTimeout(commitTimer);commitTimer=held?0:setTimeout(settleTint,450)
 }
 function apply(value){
  amount=clamp(+value,0,100);
  $('glassAmount').value=amount;
  if(tintFrame)cancelAnimationFrame(tintFrame);
  tintStyles();settleTint();schedule()
 }
 function init(){
  const observe=new ResizeObserver(()=>schedule()),watch=new MutationObserver(()=>schedule());
  function attach(el,overlay){
   const c=document.createElement('canvas');
   el.classList.add('opticalSurface');c.className='optical';c.setAttribute('aria-hidden','true');c.hidden=true;el.append(c);
   const ctx=c.getContext('2d');
   const L={el,c,ctx,overlay,large:overlay||el.matches('#trackBody,#inspector')};layers.push(L);
   if(needsComposite)addComposite(L);
   observe.observe(el)
  }
  for(const el of document.querySelectorAll('#hud,#tools,#trackBody,#inspector,#showInspect'))attach(el,false);
  for(const el of document.querySelectorAll('#glassPanel,#meterDesk,dialog')){
   if(needsComposite||!window.chrome){
    attach(el,true);
    watch.observe(el,{attributes:true,attributeFilter:['hidden','open','data-leaving']});
    continue
   }
   // Chromium can also refract HTML content behind the popover.
   const underlay=document.createElement('div');
   underlay.className='htmlLens';underlay.setAttribute('aria-hidden','true');el.append(underlay);
   const L={el,id:'optic'+native.length};
   native.push(L);
   let timer;
   new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>svgLens(L),75)}).observe(el)
  }
  reduced.addEventListener('change',()=>{apply(amount);for(const L of native)svgLens(L)});
  apply(amount)
 }
 function save(){
  settleTint();
  try{localStorage.setItem('spatialTint',amount)}catch{}
 }
 function flush(){if(scheduleId)cancelAnimationFrame(scheduleId);sceneVersion++;render()}
 return {ray,map,edge:map,band,bridge,profile,frosted,init,schedule,flush,preview,apply,save,get power(){return power},get tint(){return amount}}
})();
