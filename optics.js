'use strict';
// Óptica de borde bends a narrow strip of the original scene. The optical
// surface sits BELOW the full-area Efecto frosted, never on top of its tint.
const Optics=(()=>{
 const reduced=matchMedia('(prefers-reduced-transparency: reduce)');
 const root=document.documentElement;
 const frosted=(f,t=f*f)=>({
  '--clear-blur':(.45+8*f+10*t)+'px','--regular-blur':(.75+12*f+12*t)+'px',
  '--glass-alpha':.1+.51*f+.23*t,'--regular-alpha':.18+.5*f+.16*t,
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
 // Signed distance from a rounded rectangle. The quintic profile makes the offset,
 // slope and curvature join the flat centre continuously.
 function map(w,h,r,k=1){
  const rim=Math.min(r*.29,5.8*k),key=[w,h,r,k].join();
  if(surfaces.has(key))return surfaces.get(key);
  const edge=[],halfW=w/2,halfH=h/2;
  for(let y=0;y<h;y++){
   const dy=y+.5-halfH,v=Math.max(0,Math.abs(dy)-halfH+r);
   if(Math.abs(dy)>halfH+.01)continue;
   // Near a corner the curved section extends beyond the straight lip.
   const side=Math.ceil(v>0?r+1:rim+1);
   for(let x=0;x<w;x++){
    if(Math.abs(dy)<halfH-rim&&x===side&&w>2*side)x=w-side;
    const dx=x+.5-halfW,u=Math.max(0,Math.abs(dx)-halfW+r),len=Math.sqrt(u*u+v*v);
    if(!len||len<r-rim||len>r+.5)continue;
    const q=clamp(1-(r-len)/rim,0,1),s=q*q*q*(q*(6*q-15)+10);
    const t=ray(s)*rim/len;
    edge.push(x,y,-t*Math.sign(dx)*u,-t*Math.sign(dy)*v,s)
   }
  }
  const a=new Float32Array(edge);
  if(surfaces.size>=16)surfaces.delete(surfaces.keys().next().value);
  surfaces.set(key,a);return a
 }
 // Popovers can refract HTML with a displacement map where supported.
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('aria-hidden','true');svg.style='position:fixed;width:0;height:0;pointer-events:none';
 document.body.append(svg);
 function svgLens(L){
  const {el,id}=L,w=el.clientWidth,h=el.clientHeight;
  if(!w||!h||w*h>950000||reduced.matches){el.style.removeProperty('--lens');return}
  const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)),mapping=map(w,h,r);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),a=im.data;
  for(let j=0;j<a.length;j+=4){a[j]=a[j+1]=128;a[j+3]=255}
  for(let i=0;i<mapping.length;i+=5){
   const k=(mapping[i]+mapping[i+1]*w)*4;
   a[k]+=mapping[i+2]*17;a[k+1]+=mapping[i+3]*17
  }
  ctx.putImageData(im,0,0);
  let filter=$(id);
  if(!filter){
   filter=document.createElementNS(ns,'filter');filter.id=id;
   for(const [k,val] of Object.entries({'color-interpolation-filters':'sRGB',x:'0%',y:'0%',width:'100%',height:'100%'}))filter.setAttribute(k,val);
   svg.append(filter)
  }
  filter.innerHTML='<feImage width="'+w+'" height="'+h+'" x="0" y="0" preserveAspectRatio="none" href="'+c.toDataURL()+'" result="rays"/><feDisplacementMap in="SourceGraphic" in2="rays" xChannelSelector="R" yChannelSelector="G" scale="'+power*15+'"/>';
  el.style.setProperty('--lens','url(#'+id+')')
 }
 // WebKit also gets the actual room rays. Read the scene once per changed
 // frame and only if a lip intersects it. Dragging uses the same samples.
 const sheet=document.createElement('canvas'),read=sheet.getContext('2d',{willReadFrequently:true,alpha:false});
 let sceneKey='',source;
 function background(){
  const w=cv.width,h=cv.height,key=[sceneVersion,w,h,darkMode].join();
  if(key!==sceneKey){
   if(sheet.width!==w)sheet.width=w;
   if(sheet.height!==h)sheet.height=h;
   read.fillStyle=darkMode?'#191a1c':'#e5e6e8';read.fillRect(0,0,w,h);
   read.drawImage(cv,0,0);read.drawImage($('rings'),0,0,w,h);
   source=read.getImageData(0,0,w,h).data;sceneKey=key
  }
  return source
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
 function renderSurface(L,room){
  const {el,c,ctx}=L;
  if(reduced.matches||!el.offsetWidth||!el.offsetHeight||!room.width||!room.height){clearLayer(L);return}
  const b=el.getBoundingClientRect(),x=b.left-room.left,y=b.top-room.top;
  const bounds=window.roomBounds;
  const plain=bounds&&(x+b.width<bounds[0]||y+b.height<bounds[1]||x>bounds[2]||y>bounds[3]);
  el.classList.toggle('plainBelow',!!plain);
  if(!b.width||!b.height||plain||!L.clip&&bounds&&
    x+30<bounds[0]&&y+30<bounds[1]&&x+b.width-30>bounds[2]&&y+b.height-30>bounds[3]){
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
  const mapData=L.map,target=L.im.data,src=background();
  const sw=cv.width,sh=cv.height,sx=sw/room.width,sy=sh/room.height;
  const ox=x*sx,oy=y*sy,dx=b.width*sx/w,dy=b.height*sy/h;
  const alpha=255*.965;
  for(let i=0;i<mapData.length;i+=5){
   const u=mapData[i],v=mapData[i+1],p=4*(v*w+u);
   const X=clamp(ox+(u+.5+power*mapData[i+2])*dx-.5,0,sw-1.001);
   const Y=clamp(oy+(v+.5+power*mapData[i+3])*dy-.5,0,sh-1.001);
   const x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0;
   const a=4*(y0*sw+x0),b=a+4*sw;
   for(let j=0;j<3;j++)target[p+j]=(1-fy)*((1-fx)*src[a+j]+fx*src[a+4+j])+fy*((1-fx)*src[b+j]+fx*src[b+4+j]);
   // Feather transmission as well as displacement. The common film above
   // applies the exact same blur and light/dark tint to every sample.
   const uEdge=mapData[i+4];
   target[p+3]=alpha*uEdge*(2-uEdge)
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
  power=reduced.matches?0:2.68-.64*f;
  const vars=frosted(f,t);
  for(const [name,v] of Object.entries(vars))root.style.setProperty(name,v);
  for(const L of native)$(L.id)?.lastElementChild?.setAttribute('scale',power*15);
  $('glassAmount').value=amount;$('glassAmount').style.setProperty('--v',amount+'%');
  $('glassAmount').setAttribute('aria-valuetext',amount+' %');
  schedule();draw()
 }
 function init(){
  for(const el of document.querySelectorAll('#hud,#tools,#trackBody,#add2,.language,#inspector,#meterDesk,#showInspect')){
   const c=document.createElement('canvas');
   el.classList.add('opticalSurface');c.className='optical';c.setAttribute('aria-hidden','true');c.hidden=true;el.append(c);
   const ctx=c.getContext('2d');
   const L={el,c,ctx};layers.push(L);
   if(!('filter' in read))addComposite(L);
   new ResizeObserver(()=>schedule()).observe(el)
  }
  if(window.chrome)for(const el of document.querySelectorAll('#glassPanel,dialog')){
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
 return {ray,map,edge:map,frosted,init,schedule,flush,apply,save,get power(){return power},get tint(){return amount}}
})();
