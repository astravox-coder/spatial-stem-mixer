'use strict';
// Soft white diffuse material. The opaque core and the low-energy exterior
// glow are drawn separately so background details cannot show through a ball.
const whiteObjects=[false,true].map(dark=>{
 const sprite=document.createElement('canvas'),n=160,R=54;
 sprite.width=sprite.height=n;
 const ctx=sprite.getContext('2d'),im=ctx.createImageData(n,n),rgb=im.data;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x-n/2+.5)/R,v=(y-n/2+.5)/R,r=Math.hypot(u,v);
  const z=Math.sqrt(Math.max(0,1-r*r)),i=(y*n+x)*4;
  const lit=clamp(.5+(-.31*u-.67*v+.675*z)*.5,0,1);
  const shade=r<=1?26*(1-lit)**1.36:0;
  rgb[i]=255-shade;rgb[i+1]=255-shade*.95;rgb[i+2]=255-shade*.83;
  if(r>1){
   const glow=(dark?82:57)*Math.exp(-((r-1)**2)/.063);
   const shadow=dark?0:(23+54*Math.max(0,v))*Math.exp(-((r-1)**2)/.048);
   rgb[i]=(glow*255+shadow*26)/(glow+shadow);
   rgb[i+1]=(glow*255+shadow*42)/(glow+shadow);
   rgb[i+2]=(glow*255+shadow*69)/(glow+shadow);
   rgb[i+3]=glow+shadow
  }else rgb[i+3]=255
 }
 ctx.putImageData(im,0,0);return sprite
});
function inFront(q,r,x,y){
 return q.depth+Math.sqrt(Math.max(0,r*r-(x-q.x)**2-(y-q.y)**2))/q.k>=listenerDepth(x,y)
}
function maskObject(q,r){
 const radius=r+8;
 if(q.depth>=1.4||q.x+radius<bust.left||q.y+radius<bust.top||q.x-radius>bust.left+bust.extent||q.y-radius>bust.top+bust.extent)return true;
 const k=g.getTransform().a,left=Math.floor((q.x-radius)*k),right=Math.ceil((q.x+radius)*k);
 const top=Math.floor((q.y-radius)*k),bottom=Math.ceil((q.y+radius)*k);
 let seen=false,covered=false;
 const mask=new Path2D();
 for(let j=top;j<bottom;j++){
  const y=(j+.5)/k;let start=-1;
  for(let i=left;i<=right;i++){
   const x=(i+.5)/k,front=i<right&&inFront(q,r,x,y);
   if(front){
    if(start<0)start=i;
    if(!seen&&(x-q.x)**2+(y-q.y)**2<r*r)seen=true
   }else{
    if(start>=0){mask.rect(start/k,j/k,(i-start)/k,1/k);start=-1}
    if(i<right)covered=true
   }
  }
 }
 if(covered&&seen)g.clip(mask);
 return seen
}
function paintOrb(q,r,active){
 const w=r*160/54;
 g.drawImage(whiteObjects[+darkMode],q.x-w/2,q.y-w/2,w,w);
 if(!active)return;
 const L=r+4.3;
 g.save();g.translate(q.x,q.y);g.strokeStyle='#0086ff';g.lineWidth=1.45;g.lineCap='round';
 for(let i=0;i<4;i++){
  g.beginPath();g.moveTo(-L,-L+4.1);g.arcTo(-L,-L,-L+4.1,-L,4.1);g.stroke();g.rotate(pi/2)
 }
 g.restore()
}
// Perspective-correct depth for a point on a projected vertical line.
function drawDrop(q,base,tint){
 const dx=base.x-q.x,dy=base.y-q.y,length=Math.hypot(dx,dy),steps=Math.ceil(length*1.55);
 g.save();g.setLineDash([2.4,3.7]);g.lineWidth=.87;g.strokeStyle=tint+'98';
 const apart=Math.max(q.x,base.x)<bust.left+bust.extent*.18||Math.min(q.x,base.x)>bust.left+bust.extent*.82||
   Math.max(q.y,base.y)<bust.top||Math.min(q.y,base.y)>bust.top+bust.extent;
 let start=null;
 if(apart){g.beginPath();g.moveTo(q.x,q.y);g.lineTo(base.x,base.y);g.stroke()}
 else for(let i=0;i<=steps&&steps;i++){
  const a=i/steps,x=q.x+a*dx,y=q.y+a*dy;
  const d=(q.depth*q.k*(1-a)+base.depth*base.k*a)/(q.k*(1-a)+base.k*a);
  const visible=d>=listenerDepth(x,y);
  if(visible&&start===null)start=a;
  if((!visible||i===steps)&&start!==null){
   g.lineDashOffset=start*length;
   g.beginPath();g.moveTo(q.x+dx*start,q.y+dy*start);g.lineTo(x,y);g.stroke();start=null
  }
 }
 g.setLineDash([]);
 if(base.depth>=listenerDepth(base.x,base.y)){
  g.strokeStyle=tint;g.beginPath();g.ellipse(base.x,base.y,3.7,1.1+Math.abs(Math.sin(pitch))*2.4,0,0,pi*2);g.stroke()
 }
 g.restore()
}
