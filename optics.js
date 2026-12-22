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
  '--fog':f,'--frost':t,'--unlit':.11+.52*f
 });
 let amount=24;
 try{const v=localStorage.getItem('spatialTint');if(v!==null&&Number.isFinite(+v))amount=clamp(+v,0,100)}catch{}
 const layers=[],native=[],surfaces=new Map();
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
 // Popovers can refract HTML with a displacement map where supported.
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('aria-hidden','true');svg.style='position:fixed;width:0;height:0;pointer-events:none';
 document.body.append(svg);
 function lensTexture(el,w,h,film=false){
  const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)),mapping=map(w,h,r);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),a=im.data;
  // RG encode refraction. In the compositor fallback, B is the frost mask
  // and A is the silhouette. Resizing alone invalidates the texture.
  for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=4){
   a[j]=a[j+1]=128;a[j+3]=255;
   if(film){
    const u=Math.max(0,Math.abs(x+.5-w/2)-w/2+r),v=Math.max(0,Math.abs(y+.5-h/2)-h/2+r);
    const d=r-Math.sqrt(u*u+v*v);
    a[j+2]=255*Motion.smooth((d-profile.width)/10);a[j+3]=255*clamp(d+.5,0,1)
   }
  }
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
 const needsComposite=!('filter' in read);
 // Some WebKit compositors report backdrop support but skip content in
 // other stacking contexts. Apply the glass locally to the underlying
 // image while an overlay is open. The playback bar stays independent.
 let pane,under,underKey='',texKey='';
 function projectPanel(){
  const el=$('modal').open?$('modal'):!$('glassPanel').hidden?$('glassPanel'):$('meterDesk');
  const floor=$('room').hidden?$('pair'):$('room');
  if(reduced.matches||el.hidden||!el.offsetWidth||floor!==under||el.hasAttribute('data-leaving')){
   under?.removeAttribute('data-under-glass');under=null;underKey='';
   if(reduced.matches||el.hidden||!el.offsetWidth||el.hasAttribute('data-leaving'))return
  }
  if(!pane){
   pane=document.createElementNS(ns,'filter');pane.id='underGlass';
   pane.setAttribute('color-interpolation-filters','sRGB');
   pane.innerHTML='<feImage preserveAspectRatio="none" result="rays"/>'+
    '<feDisplacementMap in="SourceGraphic" in2="rays" xChannelSelector="R" yChannelSelector="G" result="bend"/>'+
    '<feComposite in="bend" in2="rays" operator="in" result="lip"/>'+
    '<feMerge result="clear"><feMergeNode in="SourceGraphic"/><feMergeNode in="lip"/></feMerge>'+
    '<feGaussianBlur in="clear" result="fog"/><feColorMatrix in="rays" type="matrix" result="coat"/>'+
    '<feComposite in="fog" in2="coat" operator="in" result="film"/>'+
    '<feMerge><feMergeNode in="clear"/><feMergeNode in="film"/></feMerge>';
   svg.append(pane)
  }
  const b=el.getBoundingClientRect(),w=el.clientWidth,h=el.clientHeight;
  const key=[el.id,w,h].join(),pos=[key,b.x,b.y,b.width,b.height,amount].join();
  if(el.getAnimations().some(anim=>anim.playState==='running'))schedule();
  if(pos===underKey)return;
  underKey=pos;
  const [image,bend,,,blur,mask]=pane.children;
  if(key!==texKey){
   image.setAttribute('href',lensTexture(el,w,h,true));texKey=key
  }
  // WebKit locates primitives in viewport space, including the app bar.
  const a=Motion.smooth(amount/42),f=amount/100,sd=2.95+12*f+11*f*f+4.2*Motion.smooth(f/.28);
  const inset=Math.ceil(sd*3+2);
  for(const [attr,n] of Object.entries({x:b.x,y:b.y,width:b.width,height:b.height})){
   image.setAttribute(attr,n);bend.setAttribute(attr,n);
   blur.setAttribute(attr,n+(attr==='x'||attr==='y'?-inset:2*inset))
  }
  bend.setAttribute('scale',power*25.5);
  blur.setAttribute('stdDeviation',sd);
  mask.setAttribute('values','0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 '+(1-a)+' '+a+' 0');
  under=floor;under.setAttribute('data-under-glass','')
 }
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
  const inset=Math.ceil((4+amount*.29)*2.7*k),pad=inset/k+'px';
  const W=w+2*inset,H=h+2*inset;
  if(image.width!==W||image.height!==H){
   image.width=W;image.height=H;image.style.setProperty('--bleed',pad)
  }
  p.fillStyle=darkMode?'#191a1c':'#e5e6e8';p.fillRect(0,0,W,H);
  p.drawImage(sheet,ox-inset*dx,oy-inset*dy,W*dx,H*dy,0,0,W,H);
  p.drawImage(c,inset,inset);
  clip.hidden=false
 }
 function clearLayer(L){L.c.hidden=true;if(L.clip)L.clip.hidden=true;L.key=null}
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
  const b=el.getBoundingClientRect(),x=b.left-room.left,y=b.top-room.top;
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
  const key=[sceneVersion,x,y,b.width,b.height,w,h,amount,darkMode].join();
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
  if(L.clip){
   if(amount||L.large)composite(L,w,h,k,ox,oy,dx,dy);
   else L.clip.hidden=true
  }
 }
 function render(){
  scheduleId=0;
  if(needsComposite)projectPanel();
  if(!cv.width||$('room').hidden)return;
  const room=cv.getBoundingClientRect();
  for(const item of layers)renderSurface(item,room)
 }
 function schedule(changed=false){
  if(changed===true)sceneVersion++;
  if(!scheduleId)scheduleId=requestAnimationFrame(render)
 }
 function apply(value){
  root.toggleAttribute('data-solid',reduced.matches);
  amount=clamp(+value,0,100);
  const f=amount/100,t=f*f;
  root.toggleAttribute('data-clear-edge',!reduced.matches&&f<.42);
  power=reduced.matches?0:profile.reach-.64*f;
  const vars=frosted(f,t);
  for(const [name,v] of Object.entries(vars))root.style.setProperty(name,v);
  for(const L of native)$(L.id)?.lastElementChild?.setAttribute('scale',power*25.5);
  $('glassAmount').value=amount;$('glassAmount').style.setProperty('--v',amount+'%');
  $('glassAmount').setAttribute('aria-valuetext',amount+' %');
  schedule();draw()
 }
 function init(){
  for(const el of document.querySelectorAll('#hud,#tools,#trackBody,#add2,.language,#inspector,#showInspect')){
   const c=document.createElement('canvas');
   el.classList.add('opticalSurface');c.className='optical';c.setAttribute('aria-hidden','true');c.hidden=true;el.append(c);
   const ctx=c.getContext('2d');
   const L={el,c,ctx,large:el.matches('#trackBody,#inspector')};layers.push(L);
   if(needsComposite)addComposite(L);
   new ResizeObserver(()=>schedule()).observe(el)
  }
  if(needsComposite){
   const observe=new ResizeObserver(()=>schedule()),watch=new MutationObserver(()=>schedule());
   for(const el of [$('glassPanel'),$('meterDesk'),$('modal')]){
    observe.observe(el);
    watch.observe(el,{attributes:true,attributeFilter:['hidden','open','data-leaving']})
   }
  }else if(window.chrome)for(const el of document.querySelectorAll('#glassPanel,#meterDesk,dialog')){
   // A backdrop filter on the parent would isolate its own frost layer.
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
  try{localStorage.setItem('spatialTint',amount)}catch{}
 }
 function flush(){if(scheduleId)cancelAnimationFrame(scheduleId);sceneVersion++;render()}
 return {ray,map,edge:map,band,bridge,profile,frosted,init,schedule,flush,apply,save,get power(){return power},get tint(){return amount}}
})();
