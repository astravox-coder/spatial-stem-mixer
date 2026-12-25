'use strict';
// Shared timing, in milliseconds. Canvas and HTML use the same pulse.
const Motion=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const timings=Object.freeze({
  camera:330,speakerIn:135,speakerOut:170,follow:21,pulse:280,contact:415,returnKey:695,returnHold:392,swap:530,finish:33,
  tint:245,theme:485,open:410,close:168,badgeIn:125,badgeOut:120,shift:224,occlude:95,emerge:130,
  scrollReturn:410,scrollDelay:410,scrollFade:440,scrollStay:960,scrollOut:290
 });
 // Resistencia a la tracción. A common continuous spring law with
 // a linear onset and logarithmic travel, without a stretch ceiling.
 const resistance=Object.freeze({round:4,large:6,scroll:18});
 const traction=(distance,unit,resist)=>Math.asinh(distance/(unit*resist));
 const anchor=.5; // hold the opposite tangent at the pressed position
 function indicator(size,travel,position,drive,over){
  // The leading end pulls ahead on the free part of the rail. When
  // packed against a stop, the opposite end compresses toward that stop.
  const stretch=traction(drive,7,resistance.scroll);
  const extra=Math.abs(stretch)*Math.min(17,size*.24);
  let top=position-Math.min(position,extra*(stretch<0?.82:.18));
  let bottom=position+size+Math.min(travel-position,extra*(stretch<0?.18:.82));
  if(over){
   const strain=traction(over,Math.max(8,size*.11),resistance.scroll);
   const length=(bottom-top)*Math.exp(-Math.abs(strain));
   if(over>0)top=bottom-length;else bottom=top+length
  }
  return {top,size:bottom-top}
 }
 const dip=.989,peak=1.07;
 const clamp01=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>(t=clamp01(t),t*t*(3-2*t));
 const lerp=(x,y,z)=>x+(y-x)*z;
 const tone=(ms,duration=timings.tint)=>reduced.matches?1:smooth(ms/duration);
 function sample(curve,t){
  if(t<=curve[0][0])return curve[0][1];
  for(let i=1;i<curve.length;i++){
   const [a,u]=curve[i-1],[b,v]=curve[i];
   if(t<=b)return lerp(u,v,(t-a)/(b-a))
  }
  return curve.at(-1)[1]
 }
 const downCurve=[[0,0],[16,.06],[33,.39],[50,.65],[68,.82],[84,.967],[112,1.072],[146,1.058],[202,1.01],[255,1]];
 const upCurve=[[0,1],[32,.94],[64,.73],[98,.52],[142,.31],[187,.146],[242,.04],[305,0],[400,0]];
 const slider=Object.freeze({downCurve,upCurve});
 // BCC / BCO. The contact flash and the envelope have different clocks.
 // These are diameters in the 88-pixel reference, normalised at playback.
 const diameterDown=[[0,88],[16,89],[33,94],[50,100],[67,106],[83,110],[100,115],[117,119],[150,122],[185,122],[245,120],[288,120]];
 const diameterUp=[[0,120],[17,119.5],[34,117],[53,113],[67,109],[98,100],[132,90],[165,83],[200,78],[220,78],[253,81],[300,85],[350,88],[398,90],[459,89.8],[535,88],[600,87.6],[692,88]];
 const flashDown=[[0,0],[16,.145],[33,.48],[50,.76],[67,.93],[83,1]];
 const flashUp=[[0,1],[17,.97],[34,.889],[67,.71],[99,.525],[133,.38],[166,.26],[200,.17],[255,.087],[325,.041],[409,.01],[525,0]];
 // rebotes.mov, t=0 at 1.822 s. The three components are the signed
 // excursion, the longitudinal deformation and the transverse deformation.
 const pullBack=[
  [0,1,1,1],[16,.954,.99,.96],[33,.79,.899,.90],[50,.62,.77,.82],
  [66,.452,.62,.73],[83,.307,.461,.62],[100,.195,.282,.49],
  [116,.096,.128,.33],[133,.011,0,.18],[150,-.05,-.126,.08],
  [183,-.117,-.257,0],[216,-.127,-.305,-.029],[250,-.108,-.255,-.043],
  [283,-.080,-.197,-.031],[316,-.046,-.10,-.014],[350,0,-.009,0],
  [384,.028,.035,.009],[425,.049,.075,.01],[472,.031,.052,.006],
  [528,.008,.009,0],[565,-.006,-.014,-.002],[640,-.017,-.034,-.003],
  [701,-.009,-.019,-.001],[786,0,0,0]
 ];
 const circular=Object.freeze({diameterDown,diameterUp,flashDown,flashUp,pullBack});
 const recoil=[
   [0,1,1,1],[18,.95,.96,.956],[52,.70,.8,.71],[85,.39,.51,.38],
   [120,.105,.2,.06],[151,-.05,.036,-.16],[181,-.117,-.018,-.36],
   [215,-.135,-.02,-.435],[247,-.119,-.014,-.38],[293,-.079,0,-.245],
   [349,-.013,.008,-.028],[405,.042,0,.106],[444,.035,0,.084],
   [505,.007,0,.01],[563,-.006,0,-.014],[640,0,0,0]
  ];
 function shift(dx,dy,ms){
  const u=reduced.matches?1:clamp01(ms/timings.shift);
  if(u>=1)return {x:0,y:0,sx:1,sy:1,moving:false};
  // Underdamped position and a delayed strain with opposite sign on
  // recoil. Both settle to zero even if a second collision interrupts.
  const decay=Math.exp(-5.25*u),a=7.7*u;
  const f=decay*(Math.cos(a)+.682*Math.sin(a))*(1-u**4);
  const strain=decay*Math.sin(a)*.235;
  const x=Math.tanh(Math.abs(dx)/35),y=Math.tanh(Math.abs(dy)/26);
  return {x:dx*f,y:dy*f,sx:1+strain*(x-y*.45),sy:1+strain*(y-x*.45),moving:true}
 }
 // A short, damped camera response. The last two corrections settle at
 // exactly the preset, independent of screen refresh rate.
 function viewpoint(t){
  const u=clamp01(t/timings.camera);
  if(u===1||reduced.matches)return 1;
  const a=u*7.7;
  return 1-Math.exp(-5.88*u)*(Math.cos(a)+5.88/7.7*Math.sin(a))*(1-u**4)
 }
 const pulseFrames=[[0,1],[90,peak],[180,dip],[timings.pulse,1]];
 function pulseScale(ms,start=1){
  if(reduced.matches||ms>=timings.pulse)return 1;
  if(ms<90)return lerp(start,peak,1-(1-clamp01(ms/90))**2);
  return ms<180?lerp(peak,dip,smooth((ms-90)/90)):lerp(dip,1,smooth((ms-180)/100))
 }
 const pulseKeys=pulseFrames.map(([ms,scale])=>({
  offset:ms/timings.pulse,scale:String(scale),easing:ms?'cubic-bezier(.3333,0,.6667,1)':'cubic-bezier(.3333,.6667,.6667,1)'
 }));
 const pulses=new WeakMap();
 function pulse(el){
  if(reduced.matches)return;
  pulses.get(el)?.cancel();
  pulses.set(el,el.animate(pulseKeys,{duration:timings.pulse}))
 }
 // A contact is independent of a glyph/state transition (e.g. natural end).
 function contact(el){
  if(reduced.matches)return;
  el.classList.remove('tapped');void el.offsetWidth;el.classList.add('tapped')
 }
 // Use a point in viewport coordinates. Uniform scale around that point
 // preserves the rectangle and carries it back into the original trigger.
 const exitKeys=[[0,1,1],[.15,.866,.85],[.30,.707,.61],[.46,.55,.38],
  [.61,.40,.20],[.76,.26,.086],[.91,.13,.016],[1,.025,0]]
  .map(([offset,k,opacity])=>({offset,scale:String(k),opacity}));
 function conceal(el,point){
  const r=el.getBoundingClientRect();
  if(point&&r.width)el.style.transformOrigin=(point.x-r.left)+'px '+(point.y-r.top)+'px';
  return el.animate(exitKeys,
   {duration:timings.close,easing:'linear',fill:'both'})
 }
 const root=document.documentElement.style;
 root.setProperty('--pulse-peak',peak);
 for(const key of ['pulse','contact','theme','tint','scrollFade','scrollOut','close'])root.setProperty('--time-'+key,timings[key]+'ms');
 return Object.freeze({timings,resistance,traction,anchor,indicator,slider,circular,recoil,shift,viewpoint,pulse,pulseScale,contact,conceal,tone,lerp,smooth,sample,reduced})
})();
