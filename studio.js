'use strict';
// Visual studio coordinates in metres. The listener's ears are the origin.
// +X right, +Y up, -Z front. One scale on all axes, including the cabinets.
// See SALA-7.1.4.md for the dimensional assumptions and source diagrams.
const Studio=(()=>{
 const unit=5/12,ear=1.25,half=6,floor=-ear/unit,ceiling=floor+7.2;
 const monitor=[.287,.454,.278],sub=[.462,.527,.363]; // W, H, D
 const ring=2.10,rise=2.60-ear;
 const azimuth={L:-30,C:0,R:30,Lw:-50,Rw:50,Ls:-100,Rs:100,Lrs:-135,Rrs:135};
 const top={Ltf:[-1,-1],Rtf:[1,-1],Ltm:[-1,0],Rtm:[1,0],Ltr:[-1,1],Rtr:[1,1]};
 const positions=new Map();
 const plus=(a,b,t=1)=>a.map((v,i)=>v+b[i]*t);
 function speaker(name,five=false){
  const key=name+(five?'5':'');
  if(positions.has(key))return positions.get(key);
  const subwoofer=name==='LFE',size=subwoofer?sub:monitor;
  let baffle;
  if(subwoofer){
   // A floor-standing sub, midway between centre and right, near the front wall.
   baffle=[ring*.25,sub[1]/2-ear,-2.10]
  }else if(top[name]){
   // The 45° angles are in two orthogonal *sections*, not polar elevation.
   const [x,z]=top[name];
   baffle=[rise*x,rise,rise*z]
  }else{
   const a=(five&&/^[LR]s$/.test(name)?(name==='Ls'?-110:110):azimuth[name])*Math.PI/180;
   baffle=[Math.sin(a)*ring,0,-Math.cos(a)*ring]
  }
  // Local +Z runs from baffle to back. Aim the front face at the mix
  // position, then extend the enclosure AWAY from its acoustic centre.
  const [x,y,z]=baffle,d=Math.hypot(x,z),r=Math.hypot(d,y);
  const back=subwoofer?[0,0,-1]:[x/r,y/r,z/r];
  const right=subwoofer?[-1,0,0]:[z/d,0,-x/d];
  const up=[back[1]*right[2],back[2]*right[0]-back[0]*right[2],-back[1]*right[0]];
  const center=plus(baffle,back,size[2]/2),p=center.map(v=>v/unit);
  const offsets=[];
  for(const v of [-1,1])for(const w of [-1,1])for(const u of [-1,1]){
   offsets.push(right.map((a,i)=>(a*u*size[0]+up[i]*v*size[1]+back[i]*w*size[2])/(2*unit)))
  }
  const model={name,size,baffle,center,back,right,up,p,offsets};
  positions.set(key,model);return model
 }
 const corners=[];
 for(const y of [floor,ceiling])for(const z of [-half,half])for(const x of [-half,half])corners.push([x,y,z]);
 // Keep the full vertical object range in the room, with an exact inverse
 // for dragging through ear height. Object distance retains the log scale.
 const height=el=>el*(el<0?-floor:ceiling)*.92/90;
 const elevation=y=>clamp(y*90/((y<0?-floor:ceiling)*.92),-90,90);
 return Object.freeze({unit,ear,half,floor,ceiling,corners,speaker,height,elevation})
})();
