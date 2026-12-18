'use strict';
let yaw=2.57,pitch=.385,zoom=1,view='iso',showBoxes=false,hitList=[],viewMap,queued=false;
const cv=$('space'),pad=$('pad'),g=cv.getContext('2d'),pi=Math.PI;
function sizeCanvas(c){
 let w=c.clientWidth,h=c.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 let k=c.getContext('2d');k.setTransform(dpr,0,0,dpr,0,0);k.clearRect(0,0,w,h);return [k,w,h]
}
function draw(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;renderRoom();renderPad()})}}
function scenePos(s,side=0){
 const a=(s.az+side*s.width/2)*rad,r=radius(s.d);
 return [Math.sin(a)*r,3.42*s.el/90,-Math.cos(a)*r]
}
const radius=d=>5.7*Math.log(1+d*.55)/Math.log(12),metres=r=>clamp((Math.exp(r/5.7*Math.log(12))-1)/.55,0,20);
function camera(w,h){
 const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch),D=40;
 const corners=[];for(let y of [-3.6,3.6])for(let z of [-6,6])for(let x of [-6,6])corners.push([x,y,z]);
 function rot([x,y,z]){let Z=s*x+c*z;return [c*x-s*z,a*y-b*Z,b*y+a*Z]}
 const pts=corners.map(rot),hw=Math.max(...pts.map(([x,y,d])=>Math.abs(x)/(1-d/D))),hh=Math.max(...pts.map(([x,y,d])=>Math.abs(y)/(1-d/D)));
 let aw=innerWidth>720?Math.max(w*.54,w-Number.parseFloat(getComputedStyle($('panel')).width)-Number.parseFloat(getComputedStyle($('inspector')).width)-42):w-24;
 const H=Math.max(h*.63,h-155),scale=Math.min((aw-10)/(2*hw),H/(2*hh))*zoom,cx=w/2-(innerWidth>950?9:0),cy=h/2+14;
 function project(p){const [x,y,depth]=rot(p),k=scale/(1-depth/D);return {x:cx+x*k,y:cy-y*k,k,depth}}
 function plane(x,y,up){
 const u=(x-cx)/scale,v=(cy-y)/scale,den=b-v*a/D;
 if(Math.abs(den)<.003)return null;
 const Z=(a*up-v*(1-up*b/D))/den,X=u*(1-(b*up+a*Z)/D);
 return [c*X+s*Z,-s*X+c*Z]
 }
 return {project,plane,corners,scale}
}
function path(pts,fill,stroke,width=1,close=true){
 g.beginPath();pts.forEach(({x,y},i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();
 if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function segment(a,b,color,width=1){path([a,b],null,color,width,false)}
function textAt(label,x,y,color='#d8e0ea',size=12){g.textAlign='center';g.textBaseline='middle';g.font='600 '+size+'px -apple-system,Arial,sans-serif';g.fillStyle=color;g.fillText(label,x,y)}
function wall(side,project){
 // Project the outlines as world geometry, including the negative space in R.
 let polys=side<0?[[[-.63,-1],[-.28,-1],[-.28,.67],[.64,.67],[.64,1],[-.63,1]]]:
 [[[-.68,-1],[.12,-1],[.47,-.94],[.68,-.7],[.71,-.43],[.64,-.14],[.41,.07],[.25,.12],[.77,1],[.34,1],[-.14,.2],[-.31,.2],[-.31,1],[-.68,1]],[[-.31,-.68],[.09,-.68],[.26,-.64],[.35,-.5],[.34,-.31],[.21,-.17],[.08,-.13],[-.31,-.13]]];
 const dx=project([side*6,0,1]).x-project([side*6,0,0]).x;
 g.beginPath();for(let poly of polys){poly.forEach(([u,v],i)=>{let q=project([side*6,-v*1.12,u*1.12*Math.sign(dx)]);if(i)g.lineTo(q.x,q.y);else g.moveTo(q.x,q.y)});g.closePath()}
 g.fillStyle='#dae6f13d';g.fill('evenodd')
}
// Anatomical contours from crown to chin. Front is -Z.
const skull=[
 [1.49,.001,-.10,.101],[1.47,.16,.16,.36],[1.40,.43,.4,.63],[1.28,.65,.63,.81],[1.1,.80,.79,.97],[.89,.88,.90,1.08],[.64,.92,.96,1.15],[.43,.92,1,1.17],[.31,.91,1.02,1.17],[.21,.905,.99,1.16],[.1,.91,.955,1.14],[0,.91,.95,1.11],[-.14,.9,.98,1.06],[-.27,.87,.96,.97],[-.38,.84,.93,.87],[-.48,.81,.95,.73],[-.59,.79,.97,.62],[-.67,.77,.96,.53],[-.76,.75,.96,.44],[-.86,.71,.91,.34],[-.99,.60,.94,.17],[-1.09,.45,.92,-.04],[-1.16,.29,.84,-.31],[-1.19,.15,.74,-.49]];
const mesh=[];
function buildHead(){
 const rings=skull.map(([y,w,f,b],i)=>Array.from({length:36},(_,j)=>{
 const t=j*pi/18,q=Math.cos(t),p=Math.sin(t);let x=w*p,z=(b-f)/2-q*(b+f)/2,h=y;
 if(q>0){
 const u=Math.abs(p),gauss=(a,m,r)=>Math.exp(-(((a-m)/r)**2));
 z-=.13*gauss(u,.6,.28)*gauss(y,-.19,.29);
 z+=.125*gauss(u,.4,.22)*gauss(y,.095,.14);
 z-=.085*gauss(u,.38,.27)*gauss(y,.3,.095);
 z-=[0,0,0,0,0,0,0,.015,.06,.11,.18,.23,.36,.41,.2,0,0,0,0,0,0,0,0,0][i]*gauss(u,0,i===13||i===14?.21:.14);
 z-=.115*gauss(u,.13,.27)*gauss(y,-.66,.15);
 if(i>15)h+=(1-q)*.24*(i-16)/7
 }
 return [x,h,z]
 }));
 const connect=rs=>{for(let j=1;j<rs.length;j++)rs[j].forEach((p,i)=>{let k=(i+1)%rs[j].length;mesh.push([rs[j-1][i],rs[j-1][k],rs[j][k],p])})};
 connect(rings);connect([[-.45,.625,.09],[-.78,.585,.14],[-1.1,.55,.17],[-1.39,.53,.19],[-1.62,.6,.2],[-1.81,.77,.22]].map(([y,r,z])=>Array.from({length:20},(_,j)=>[r*Math.sin(j*pi/10),y,z-r*1.04*Math.cos(j*pi/10)])));
 for(let side of [-1,1]){
 connect([.72,.93,1.03,1.06].map((x,j)=>Array.from({length:14},(_,i)=>{let t=i*pi/7,r=[.59,1,.83,.33][j];return [side*(x+.06*Math.cos(t)),-.11+r*.423*Math.cos(t),-.01+r*.217*Math.sin(t)+.10*Math.cos(t)]})))
 }
}
buildHead();
function head(P){
 const faces=mesh.map(face=>{const p=face.map(P);return {p,d:p.reduce((s,q)=>s+q.depth,0)/4}}).sort((a,b)=>a.d-b.d);
 const o=P([0,0,0]),line=clamp(o.k*.018,.45,1.05);
 for(let {p,d} of faces){
 let v=clamp((o.y-p[0].y)/o.k*.19+d*.32+.38,0,1);
 path(p,'rgb('+(12+v*10)+','+(34+v*43)+','+(49+v*50)+')','rgba(108,218,255,'+(.29+v*.58)+')',line)
 }
 if(Math.cos(yaw)<-.14&&Math.cos(pitch)>.3){
 for(let s of [-1,1])if(P([s*.4,.12,-.88]).depth>0){
 const eye=[[.18,.085,-.91],[.31,.15,-.87],[.48,.14,-.78],[.61,.08,-.70],[.47,.025,-.79],[.31,.02,-.87]];
 path(eye.map(([x,y,z])=>P([s*x,y,z])),'#092638','#98e3ff',line+.35);
 path([[.18,.26,-1.07],[.35,.33,-1.03],[.56,.3,-.94],[.7,.21,-.78]].map(([x,y,z])=>P([s*x,y,z])),null,'#9ae7ff',line+.5,false);
 }
 path([[-.34,-.68,-.92],[-.14,-.64,-1.06],[0,-.665,-1.08],[.14,-.64,-1.06],[.34,-.68,-.92],[0,-.73,-1.067]].map(P),'#10324a','#98e4ff',line);
 }
}
function boxes(P,layout){
 layout.map(name=>{
 let [az,el]=speakers[name],r=5.34/Math.max(Math.abs(Math.cos(az*rad)),Math.abs(Math.sin(az*rad)));
 let p=name==='LFE'?[1.8,-2.91,-5.2]:[Math.sin(az*rad)*r,el?2.86:-1.67,-Math.cos(az*rad)*r];
 return {name,p,q:P(p)}
 }).sort((a,b)=>a.q.depth-b.q.depth).forEach(({name,p,q})=>{
 const pts=[];for(let y of [-.38,.38])for(let z of [-.26,.26])for(let x of [-.26,.26])pts.push(P([p[0]+x,p[1]+y,p[2]+z]));
 [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]].map((ids,i)=>({p:ids.map(k=>pts[k]),c:['#52606e','#e1e7eb','#808b98','#808b98','#a7b2be','#a7b2be'][i]})).sort((a,b)=>a.p.reduce((s,v,i)=>s+v.depth-b.p[i].depth,0)).forEach(t=>path(t.p,t.c,'#e5f2ff66',.65));
 textAt(name,q.x,q.y-q.k*.53-7,'#c4d0dc',11)
 })
}
function sphere(q,active,center){
 const r=clamp(q.k*.34,8,19),x=q.x,y=q.y,angle=Math.atan2(center.y-y,center.x-x),lx=Math.cos(angle)*.42,ly=Math.sin(angle)*.40-.16;
 const grad=g.createRadialGradient(x+r*lx,y+r*ly,r*.04,x,y,r*1.02);
 grad.addColorStop(0,'#fff');grad.addColorStop(.34,'#f8f8f8');grad.addColorStop(.68,'#d9d9d9');grad.addColorStop(.94,'#969696');grad.addColorStop(1,'#bdbdbd');
 g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=grad;g.fill();
 if(active){g.lineWidth=1.65;g.strokeStyle='#ff884c';for(let i=0;i<4;i++){g.beginPath();g.arc(x,y,r+4,i*pi/2+.22,(i+1)*pi/2-.22);g.stroke()}}
 return Math.max(r+5,16)
}
function renderRoom(){
 if($('room').hidden)return;
 const [,w,h]=sizeCanvas(cv);if(!w||!h)return;
 viewMap=camera(w,h);
 const {project:P,corners,scale}=viewMap,pts=corners.map(P),zero=P([0,0,0]);
 const layout=layouts[mode.slice(1)]||layouts['7.1.4'];
 $('layout').textContent=showBoxes?'Altavoces '+(layouts[mode.slice(1)]?mode.slice(1):'7.1.4'):'Objetos · '+stems.length;
 $('cam').textContent=({iso:'Perspectiva',top:'Superior',front:'Frontal',orbit:'Órbita'})[view]+'  '+Math.round(zoom*100)+' %';
 if(view!=='top')path([pts[0],pts[1],pts[3],pts[2]],'#27374a61');
 for(let i=-6;i<=6;i++){
 let col=i===0?'#8297b47a':'#90a6c435',y=-3.6;
 segment(P([i,y,-6]),P([i,y,6]),col,.8);segment(P([-6,y,i]),P([6,y,i]),col,.8)
 }
 for(let i=0;i<8;i++)for(let j of [1,2,4])if(!(i&j)){
 let a=pts[i],b=pts[i+j];let near=a.depth+b.depth>0;segment(a,b,near?'#b4c4d1a6':'#94a9bf80',near?1.15:1)
 }
 wall(-1,P);wall(1,P);
 for(let z of [-6,6]){let q=P([0,-3.6,z]);textAt(z<0?'F R O N T':'B A C K',q.x,q.y+(q.y>zero.y?17:-16),'#bbcad8',11)}
 if(showBoxes)boxes(P,layout);
 let items=[];hitList=[];
 stems.forEach((s,index)=>{
 let arr=s.n===2&&s.width>0&&s.d>0?[-1,1]:[0],ps=arr.map(v=>scenePos(s,v)),qs=ps.map(P),active=selected.has(s);
 if(qs.length===2)segment(...qs,active?'#ff854b':'#ced8e3a1',1.4);
 qs.forEach((q,i)=>{
 const [x,,z]=ps[i],base=P([x,-3.6,z]);
 g.setLineDash([3,4]);segment(q,base,active?'#ff915ea8':'#b2bfd452',.9);g.setLineDash([]);
 g.strokeStyle=active?'#ff905b':'#92a5bd';g.beginPath();g.ellipse(base.x,base.y,4,1.2+Math.abs(Math.sin(pitch))*2.5,0,0,pi*2);g.stroke();
 items.push({q,side:arr[i],s,active,index,main:i===0})
 })
 });
 head(P);
 items.sort((a,b)=>Number(a.active)-Number(b.active)||a.q.depth-b.q.depth);
 for(let {q,side,s,active,index,main} of items){
 g.globalAlpha=audible(s)?1:.45;
 let r=sphere(q,active,zero);hitList.push({...q,s,side,r});
 if(main){let label=String(index+1).padStart(2,'0'),lx=q.x,ly=q.y-r-12;
 g.fillStyle=active?'#ff854b':'#25313f';g.beginPath();g.roundRect(lx-13,ly-9,26,18,5);g.fill();textAt(label,lx,ly+.5,active?'#21150f':'#f1f5fc',11)}
 g.globalAlpha=1
 }
}
function renderPad(){
 if(!current()||!pad.clientWidth||!pad.clientHeight)return;
 let [p,w,h]=sizeCanvas(pad),r=h/2-19;p.translate(w/2,h/2);p.strokeStyle='#8797ad55';
 for(let u of [.5,1]){p.setLineDash(u===1?[]:[3,3]);p.beginPath();p.arc(0,0,r*u,0,pi*2);p.stroke()}
 p.setLineDash([3,4]);for(let j=0;j<6;j++){let x=r*Math.sin(j*pi/6),y=r*Math.cos(j*pi/6);p.beginPath();p.moveTo(x,y);p.lineTo(-x,-y);p.stroke()}
 p.setLineDash([]);p.font='10px Arial';p.textAlign='center';p.fillStyle='#a9b6c6';p.fillText('FRONT',0,-r-6);p.fillText('BACK',0,r+13);
 p.beginPath();p.arc(0,0,3,0,pi*2);p.strokeStyle='#bfcede';p.stroke();
 for(let s of selected){let ps=sides(s).map(side=>{let [x,,z]=scenePos(s,side);return [x*r/5.7,z*r/5.7]});
 p.fillStyle=p.strokeStyle=s===current()?'#ff834b':'#c4cfdb';p.beginPath();p.moveTo(...ps[0]);p.lineTo(...ps.at(-1));p.stroke();
 for(let q of ps){p.beginPath();p.arc(...q,5,0,pi*2);p.fill()}
 }
}
function xy(e,c=cv){let b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
let drag,pinch,points=new Map();
function spread(){let [[x,y],[a,b]]=[...points.values()];return Math.hypot(x-a,y-b)}
cv.onpointerdown=e=>{
 let [x,y]=xy(e);points.set(e.pointerId,[x,y]);cv.setPointerCapture(e.pointerId);
 if(points.size>1){pinch=spread();drag=null;return}
 const hit=hitList.slice().reverse().find(q=>Math.hypot(q.x-x,q.y-y)<=q.r);
 drag={x,y,hit,yaw,pitch,old:hit&&selected.has(hit.s),moved:false};
 if(hit){
 const s=hit.s;
 if(!multi||!selected.has(s))choose(s);else{selected.delete(s);selected.add(s);refresh()}
 drag.start=[...selected].map(t=>({t,x:scenePos(t)[0],z:scenePos(t)[2],el:t.el}));
 drag.point=viewMap.plane(x,y,scenePos(s)[1]);drag.twist=-hit.side*s.width*rad/2
 }
};
cv.onpointermove=e=>{
 if(!points.has(e.pointerId))return;let [x,y]=xy(e);points.set(e.pointerId,[x,y]);
 if(points.size>1){let n=spread();if(pinch>2)zoom=clamp(zoom*n/pinch,.52,3.8);pinch=n;draw();return}
 if(!drag)return;
 const dx=x-drag.x,dy=y-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<4)return;
 if(!drag.moved&&drag.hit)remember();drag.moved=true;
 if(!drag.hit){yaw=drag.yaw-dx*.008;pitch=clamp(drag.pitch+dy*.007,-1.54,1.54);view='orbit';viewButtons()}
 else{
 let s=drag.hit.s,v=viewMap.plane(x,y,scenePos(s)[1]),p=drag.point;
 const vertical=Math.abs(pitch)<.17||e.shiftKey;
 for(let o of drag.start){
 if(vertical){o.t.el=Math.round(clamp(o.el-dy/viewMap.scale/3.42*90,-90,90));if(e.shiftKey)continue}
 let xx=o.x,zz=o.z;
 if(vertical){xx+=Math.cos(yaw)*dx/viewMap.scale;zz-=Math.sin(yaw)*dx/viewMap.scale}
 else if(v&&p){let dx=v[0]-p[0],dz=v[1]-p[1],co=Math.cos(drag.twist),si=Math.sin(drag.twist);xx+=dx*co-dz*si;zz+=dx*si+dz*co}
 o.t.az=Math.round(Math.atan2(xx,-zz)/rad);o.t.d=+metres(Math.hypot(xx,zz)).toFixed(2)
 }
 changed()
 }
 draw()
};
cv.onpointerup=e=>{points.delete(e.pointerId);if(drag&&!drag.moved){if(!drag.hit)choose(null);else if(multi&&drag.old)choose(drag.hit.s)}drag=null};
cv.onpointercancel=e=>{points.delete(e.pointerId);drag=null};
cv.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.52,3.8);draw()};
function viewButtons(){document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view))}
function changeView(v){view=v;[yaw,pitch]=v==='top'?[0,pi/2]:v==='front'?[0,0]:[2.57,.385];zoom=1;viewButtons();draw()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
$('home').onclick=()=>changeView('iso');
$('speakers').onclick=()=>{showBoxes=!showBoxes;pressed($('speakers'),showBoxes);draw()};
function placePad(e){let [x,y]=xy(e,pad);x-=pad.clientWidth/2;y-=pad.clientHeight/2;let d=+metres(5.7*Math.hypot(x,y)/(pad.clientHeight/2-19)).toFixed(2);
 for(let s of selected){s.az=Math.round(Math.atan2(x,-y)/rad);s.d=d}changed()}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);remember();placePad(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))placePad(e)};
