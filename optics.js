'use strict';
// Refract the actual room pixels. A rounded rim is a quarter ellipse and
// the interior is optically flat. Snell's law maps each viewing ray back
// to its source in the scene. Cache geometry, never the moving image.
const Optics=(()=>{
 const reduced=matchMedia('(prefers-reduced-transparency: reduce)');
 const root=document.documentElement;
 let amount=24;
 try{const v=localStorage.getItem('spatialTint');if(v!==null&&Number.isFinite(+v))amount=clamp(+v,0,100)}catch{}
 const layers=[],native=[],surfaces=new Map();
 let power=1,softness=1,scheduleId=0,sceneVersion=0;
 function ray(s){
  const a=clamp(s,0,.9999),angle=Math.asin(a);
  return Math.tan(angle-Math.asin(a/1.5))*(.65+.48*Math.sqrt(1-a*a))
 }
 function map(w,h,r){
  const rim=Math.min(r*.865,22),key=[w,h,r].join();
  if(surfaces.has(key))return surfaces.get(key);
  const edge=[];
  for(let y=0;y<h;y++){
   const dy=y+.5-h/2,v=Math.max(0,Math.abs(dy)-h/2+r);
   for(let x=0;x<w;x++){
    if(Math.abs(dy)<h/2-rim&&x>rim+.5&&x<w-1-rim){x=Math.floor(w-rim)-1;continue}
    const dx=x+.5-w/2,u=Math.max(0,Math.abs(dx)-w/2+r),length=Math.hypot(u,v);
    if(length<r-rim||length>r+.5||!length)continue;
    const k=ray((length-r+rim)/rim)*rim/length;
    edge.push(x,y,-k*Math.sign(dx)*u,-k*Math.sign(dy)*v)
   }
  }
  const a=new Float32Array(edge);
  if(surfaces.size>=20)surfaces.delete(surfaces.keys().next().value);
  surfaces.set(key,a);return a
 }
 function bend(ctx,mapping,w,h,power,crisp){
  if(w<2||h<2||!power)return;
  const im=ctx.getImageData(0,0,w,h),target=im.data,source=new Uint8ClampedArray(target);
  for(let i=0;i<mapping.length;i+=4){
   const x=mapping[i],y=mapping[i+1],p=(y*w+x)*4;
   const tx=clamp(x+power*mapping[i+2],0,w-1.001),ty=clamp(y+power*mapping[i+3],0,h-1.001);
   const x0=tx|0,y0=ty|0,fx=tx-x0,fy=ty-y0;
   const rim=clamp((Math.abs(mapping[i+2])+Math.abs(mapping[i+3]))*.16,0,1);
   const mix=rim*rim*(3-2*rim)*.91;
   for(let j=0;j<3;j++){
    const a=4*(y0*w+x0)+j,b=a+w*4;
    const frost=(1-fy)*((1-fx)*source[a]+fx*source[a+4])+fy*((1-fx)*source[b]+fx*source[b+4]);
    const clear=(1-fy)*((1-fx)*crisp[a]+fx*crisp[a+4])+fy*((1-fx)*crisp[b]+fx*crisp[b+4]);
    target[p+j]=frost+(clear-frost)*mix
   }
   target[p+3]=255
  }
  ctx.putImageData(im,0,0)
 }
 // HTML nested behind a popover can also be sampled by Chromium through
 // an SVG backdrop displacement map. Other engines keep the room lens.
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('aria-hidden','true');svg.style='position:fixed;width:0;height:0;pointer-events:none';
 document.body.append(svg);
 function svgLens(L){
  const {el,id}=L,w=el.clientWidth,h=el.clientHeight;
  if(!w||!h||w*h>950000||reduced.matches)return;
  const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)),mapping=map(w,h,r);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),a=im.data;
  for(let j=0;j<a.length;j+=4){a[j]=a[j+1]=128;a[j+3]=255}
  for(let i=0;i<mapping.length;i+=4){
   const k=(mapping[i]+mapping[i+1]*w)*4;
   a[k]+=mapping[i+2]*5.3;a[k+1]+=mapping[i+3]*5.3
  }
  ctx.putImageData(im,0,0);
  let filter=$(id);
  if(!filter){
   filter=document.createElementNS(ns,'filter');filter.id=id;
   for(const [k,val] of Object.entries({'color-interpolation-filters':'sRGB',x:'0%',y:'0%',width:'100%',height:'100%'}))filter.setAttribute(k,val);
   svg.append(filter)
  }
  filter.innerHTML='<feImage width="'+w+'" height="'+h+'" x="0" y="0" preserveAspectRatio="none" href="'+c.toDataURL()+'" result="rays"/><feDisplacementMap in="SourceGraphic" in2="rays" xChannelSelector="R" yChannelSelector="G" scale="'+power*48+'"/>';
  el.style.setProperty('--lens','url(#'+id+')')
 }
 const scratch=document.createElement('canvas'),read=scratch.getContext('2d',{willReadFrequently:true});
 function renderSurface(L,room){
  const {el,c,ctx}=L;
  if(reduced.matches||!el.offsetWidth||!el.offsetHeight||!room.width){c.hidden=true;return}
  const b=el.getBoundingClientRect(),x=b.left-room.left,y=b.top-room.top;
  const bounds=window.roomBounds;
  if(bounds&&(x+b.width<bounds[0]||y+b.height<bounds[1]||x>bounds[2]||y>bounds[3])){
   c.hidden=true;return
  }
  const quick=el.classList.contains('moving'),fine=el.id==='hud'||el.id==='tools'||el.id==='showInspect';
  const k=fine?Math.min(1.5,devicePixelRatio):Math.min(1,Math.sqrt(340000/(b.width*b.height)));
  const w=Math.round(b.width*k),h=Math.round(b.height*k);
  if(!w||!h)return;
  c.hidden=false;
  const key=[sceneVersion,x,y,w,h,amount,darkMode].join();
  if(L.key===key)return;L.key=key;
  if(!L.map||c.width!==w||c.height!==h){
   c.width=w;c.height=h;
   L.r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderRadius)*k);
   L.map=map(w,h,L.r)
  }
  const down=Math.max(1,k*(fine?.79:1.2)*softness);
  const sw=Math.max(2,Math.ceil(w/down)),sh=Math.max(2,Math.ceil(h/down));
  if(scratch.width!==sw)scratch.width=sw;
  if(scratch.height!==sh)scratch.height=sh;
  read.fillStyle=darkMode?'#191a1c':'#e5e6e8';read.fillRect(0,0,sw,sh);
  const resX=cv.width/room.width,resY=cv.height/room.height;
  ctx.fillStyle=read.fillStyle;ctx.fillRect(0,0,w,h);
  for(const layer of [cv,$('rings')])ctx.drawImage(layer,x*resX,y*resY,b.width*resX,b.height*resY,0,0,w,h);
  const crisp=ctx.getImageData(0,0,w,h).data;
  read.imageSmoothingQuality=quick?'low':'medium';
  read.drawImage(c,0,0,sw,sh);
  // Locally compress bright areas behind light text (and deep shadows
  // behind dark text). The clear rim retains a wider luminance range.
  if(!fine){
   const img=read.getImageData(0,0,sw,sh),data=img.data;
   const limit=darkMode?46:202,slope=.32-.16*amount/100;
   const lookup=new Uint8ClampedArray(256);
   for(let i=0;i<256;i++)lookup[i]=(darkMode?i>limit:i<limit)?limit+(i-limit)*slope:i;
   for(let i=0;i<data.length;i+=4){
    data[i]=lookup[data[i]];data[i+1]=lookup[data[i+1]];data[i+2]=lookup[data[i+2]]
   }
   read.putImageData(img,0,0)
  }
  // Only the body is frosted. Even at full tint a clear curved band
  // refracts a higher resolution sample along the outside of the lens.
  const tint=amount/100;
  read.fillStyle=darkMode?'#44464d':'#eef0f4';
  read.globalAlpha=tint*tint*.37;read.fillRect(0,0,sw,sh);read.globalAlpha=1;
  ctx.drawImage(scratch,0,0,w,h);
  bend(ctx,L.map,w,h,power,crisp)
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
  amount=clamp(+value,0,100);
  const f=amount/100,t=f*f;
  power=reduced.matches?0:2.87-.92*f;
  softness=.62+3.3*f+9*t;
  const vars={
   '--edge-coat':.82-.43*f,
   '--clear-blur':(.4+softness*.67)+'px','--regular-blur':(.75+softness*1.28)+'px',
   '--glass-alpha':.072+.46*f+.37*t,'--regular-alpha':.165+.47*f+.298*t,
   '--fog':f,'--frost':t,'--veil':.015+t*.241,
   '--unlit':.079+t*.7
  };
  for(const [name,v] of Object.entries(vars))root.style.setProperty(name,v);
  for(const L of native)$(L.id)?.lastElementChild?.setAttribute('scale',power*48);
  $('glassAmount').value=amount;$('glassAmount').style.setProperty('--v',amount+'%');
  $('glassAmount').setAttribute('aria-valuetext',amount+' %');
  schedule(true);draw()
 }
 function init(){
  for(const el of document.querySelectorAll('#hud,#tools,#panel,#inspector,#meterDesk,#showInspect')){
   const c=document.createElement('canvas');
   c.className='optical';c.setAttribute('aria-hidden','true');c.hidden=true;el.append(c);
   const ctx=c.getContext('2d',{willReadFrequently:true});
   layers.push({el,c,ctx});
   new ResizeObserver(()=>schedule()).observe(el)
  }
  if(window.chrome)for(const el of document.querySelectorAll('#glassPanel,dialog,.actions,nav,#menu,footer')){
   const L={el,id:'optic'+native.length};
   native.push(L);
   let timer;
   new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>svgLens(L),85)}).observe(el)
  }
  reduced.addEventListener('change',()=>{apply(amount);for(const L of native)svgLens(L)});
  apply(amount)
 }
 function save(){
  try{localStorage.setItem('spatialTint',amount)}catch{}
 }
 return {ray,map,bend,init,schedule,apply,save,get power(){return power},get tint(){return amount}}
})();
