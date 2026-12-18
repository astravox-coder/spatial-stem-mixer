'use strict';
const $=id=>document.getElementById(id),clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),rad=Math.PI/180,wrap=a=>((a+180)%360+360)%360-180,db=g=>20*Math.log10(Math.max(1e-10,g)),amp=d=>10**(d/20);
const speakers={L:[-30,0],R:[30,0],C:[0,0],LFE:[0,-25],Lrs:[-145,0],Rrs:[145,0],Ls:[-105,0],Rs:[105,0],Ltf:[-45,45],Rtf:[45,45],Ltr:[-135,45],Rtr:[135,45]};
const layouts={'5.1':['L','R','C','LFE','Ls','Rs'],'7.1':Object.keys(speakers).slice(0,8),'5.1.4':['L','R','C','LFE','Ls','Rs','Ltf','Rtf','Ltr','Rtr'],'7.1.4':Object.keys(speakers)};
let stems=[],ctx,bank,masterDb=-3,mode='bin',playing=false,offset=0,epoch=0,loop=false,currentMix=null,refA=null,refD=null,loading=false;
const loadBank=fetch('./kemar.bin').then(r=>r.arrayBuffer()).then(b=>{if(b.byteLength!==19*37*384*4)throw Error();bank=new Float32Array(b);return true}).catch(()=>false);
function context(){
 if(!ctx){const C=window.AudioContext||window.webkitAudioContext;
 try{ctx=new C({sampleRate:48000,latencyHint:'playback'})}catch{ctx=new C({latencyHint:'playback'})}
 try{navigator.audioSession.type='playback'}catch{}
 }
 return ctx
}
async function readFile(file,stereoOnly=false){
 let ac=context(),b=await file.arrayBuffer(),v=new DataView(b),bits,rate;
 if(b.byteLength<44||v.getUint32(8)!==0x57415645)throw Error('Elige un archivo WAV válido.');
 for(let i=12;i+24<=b.byteLength;i+=8+v.getUint32(i+4,true)+(v.getUint32(i+4,true)%2)){
 if(v.getUint32(i)===0x666d7420){bits=v.getUint16(i+22,true);rate=v.getUint32(i+12,true);break}}
 let audio=await ac.decodeAudioData(b);
 if(audio.numberOfChannels>2||stereoOnly&&audio.numberOfChannels!==2)throw Error(stereoOnly?'Se necesita un WAV estéreo.':'Se admiten stems mono y estéreo.');
 return {name:file.name.replace(/\.wave?$/i,''),audio,bits,rate};
}
const defaults={az:0,el:0,d:3,width:45,level:0,mute:false,solo:false,lfe:false};
function track(file,opts={}){return {...defaults,...file,...opts,id:Math.random().toString(36).slice(2),n:file.audio.numberOfChannels}}
function sides(s){return s.n===1?[0]:[-1,1]}
function direction(s,side){return [s.d===0&&s.el===0?0:wrap(s.az+side*s.width/2),s.el]}
function lateral(az,el){return Math.abs(el)>=90?0:Math.sin(az*rad)*Math.cos(el*rad)}
function stereo(az,el){const p=(1+lateral(az,el))*Math.PI/4;return [Math.cos(p),Math.sin(p)]}
function trim(s){return amp(s.level)/Math.max(1,s.d)*(s.n===2?Math.SQRT1_2:1)}
function audible(s,list=stems){return !s.mute&&(!list.some(t=>t.solo)||s.solo)}
// Equal-power crossfades between neighbouring loudspeakers on each ring.
function matrix(az,el,layout){
 let out=layout.map(()=>0),height=layout.includes('Ltf')?clamp(el/45,0,1)*Math.PI/2:0;
 for(let upper of [false,true]){
 const ring=layout.map((n,i)=>[speakers[n][0],i]).filter(([a,i])=>layout[i]!=='LFE'&&(speakers[layout[i]][1]>0)===upper).sort((a,b)=>a[0]-b[0]);
 if(!ring.length)continue;
 const vertical=upper?Math.sin(height):Math.cos(height);
 const a=az<ring[0][0]?az+360:az;ring.push([ring[0][0]+360,ring[0][1]]);
 for(let j=1;j<ring.length;j++)if(a<=ring[j][0]){
 let [l,i]=ring[j-1],[r,k]=ring[j],f=(a-l)/(r-l)*Math.PI/2;out[i]=Math.cos(f);out[k]=Math.sin(f);break}
 const diffuse=clamp((Math.abs(el)-(upper?45:0))/(upper?45:90),0,1);
 ring.pop();let power=0;
 for(let [,i] of ring){out[i]=out[i]*(1-diffuse)+diffuse/Math.sqrt(ring.length);power+=out[i]**2}
 for(let [,i] of ring)out[i]*=vertical/Math.sqrt(power);
 }
 return out
}
// KEMAR minimum-phase spectra interpolated separately from a spherical head delay.
function impulse(az,el,rate){
 if(!bank)throw Error('No se pudo abrir el banco KEMAR. Recarga con conexión.');
 if(Math.abs(el)===90)az=0;
 const x=Math.abs(az)/5,y=(el+90)/10,i=Math.min(35,Math.floor(x)),j=Math.min(17,Math.floor(y)),fx=x-i,fy=y-j;
 const f0=(j*37+i)*384,step=37*384;
 const k=rate/48000,out=[new Float32Array(Math.ceil(244*k)+24),new Float32Array(Math.ceil(244*k)+24)];
 const t=Math.asin(lateral(az,el)),itd=.0875/343*(t+Math.sin(t))*48000;
 for(let ear=0;ear<2;ear++){
 let a=f0+(az<0?1-ear:ear)*192,arr=out[ear],delay=18+(ear?-.5:.5)*itd;
 let tmp=new Float64Array(192);
 for(let n=0;n<192;n++,a++)tmp[n]=(1-fy)*((1-fx)*bank[a]+fx*bank[a+384])+fy*((1-fx)*bank[a+step]+fx*bank[a+step+384]);
 // Windowed sinc for fractional ITD and devices where 48 kHz is unavailable.
 const c=Math.min(1,k);
 if(k===1&&Number.isInteger(delay)){arr.set(tmp,delay);continue}
 const weights=k===1?new Float64Array(24):null;
 for(let m=0;m<arr.length;m++){
 let u=m/k-delay,b=Math.floor(u),sum=0;
 for(let q=-11;q<=12;q++){let z=b+q,w;
 if(weights&&m)w=weights[q+11];else{let h=(u-z)*Math.PI;w=(Math.abs(h)<1e-8?c:Math.sin(c*h)/h)*(.5+.5*Math.cos(h/12));if(weights)weights[q+11]=w}
 if(z>=0&&z<192)sum+=tmp[z]*w}
 arr[m]=sum/k
 }
 }
 return out
}
function bFilter(ac,az,el){
 const ir=impulse(az,el,ac.sampleRate),buf=ac.createBuffer(2,ir[0].length,ac.sampleRate);
 ir.forEach((a,i)=>buf.copyToChannel(a,i));const c=ac.createConvolver();c.normalize=false;c.buffer=buf;return c
}
function ramp(g,x,ac){const t=ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(x,t,.009)}
function mixGraph(ac,list,profile,output,meters=false,master=masterDb){
 const virtual=profile.startsWith('v'),discrete=profile.startsWith('d')&&profile!=='dolby',layout=layouts[profile.slice(1)],count=discrete?layout.length:2;
 const sum=ac.createGain(),merger=ac.createChannelMerger(layout?.length||2),meter=[],voices=[],sources=[];
 sum.channelCount=count;sum.channelCountMode='explicit';sum.channelInterpretation='discrete';sum.gain.value=amp(master);sum.connect(output);
 if(meters){const split=ac.createChannelSplitter(count);sum.connect(split);
 for(let i=0;i<count;i++){const a=ac.createAnalyser();a.fftSize=2048;a.data=new Float32Array(a.fftSize);split.connect(a,i);meter.push(a)}}
 if(virtual){let splitter=ac.createChannelSplitter(layout.length);merger.connect(splitter);
 layout.forEach((name,i)=>{if(name!=='LFE'){let c=bFilter(ac,...speakers[name]);splitter.connect(c,i);c.connect(sum)}else{let g=ac.createGain();g.gain.value=Math.SQRT1_2;splitter.connect(g,i);g.connect(sum)}})}
 else if(discrete||profile==='st')merger.connect(sum);
 function source(audio){let node=ac.createBufferSource();node.buffer=audio;sources.push(node);return node}
 if(profile==='apple'||profile==='dolby'){const ref=profile==='apple'?refA:refD;if(!ref)throw Error('Carga primero la referencia.');source(ref.audio).connect(sum)}
 else for(let s of list){
 const src=source(s.audio),split=ac.createChannelSplitter(s.n);src.connect(split);
 sides(s).forEach((side,ch)=>{
 const input=ac.createGain();input.gain.value=audible(s,list)?trim(s):0;split.connect(input,ch);
 let branch,coords,timer,gains,last=-1,sub;
 if(layout){
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=120;lp.Q.value=-3.0103;
 sub=ac.createGain();sub.gain.value=s.lfe?amp(-10):0;input.connect(lp);lp.connect(sub);sub.connect(merger,0,layout.indexOf('LFE'));
 }
 function change(first=false){
 const [az0,el]=direction(s,side),az=s.d===0&&s.el===0?0:az0;
 if(!first)ramp(input.gain,audible(s,list)?trim(s):0,ac);
 if(!first&&sub)ramp(sub.gain,s.lfe?amp(-10):0,ac);
 if(coords===az+','+el)return;
 if(profile==='bin'){
 const t=ac.currentTime;
 if(!first&&ac.state==='running'&&t-last<.032){clearTimeout(timer);timer=setTimeout(()=>change(),35);return}
 last=t;
 const c=bFilter(ac,az,el),g=ac.createGain();input.connect(c);c.connect(g);g.connect(sum);
 if(branch){
 let prev=branch;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.024);prev.g.gain.setValueAtTime(1,t);prev.g.gain.linearRampToValueAtTime(0,t+.024);
 setTimeout(()=>{try{input.disconnect(prev.c);prev.c.disconnect();prev.g.disconnect()}catch{}},100)
 }
 branch={c,g}
 }else{
 const vals=profile==='st'?stereo(az,el):matrix(az,el,layout);
 if(first)gains=vals.map((v,i)=>{let g=ac.createGain();g.gain.value=v;input.connect(g);g.connect(merger,0,i);return g});
 else vals.forEach((v,i)=>ramp(gains[i].gain,v,ac))
 }
 coords=az+','+el
 }
 change(true);voices.push({s,change,clear:()=>clearTimeout(timer)})
 })
 }
 return {sum,meter,sources,voices,start(when,at){for(let n of sources)if(n.buffer.duration>at)n.start(when,at)},end(){voices.forEach(v=>v.clear());for(let n of sources){try{n.stop();n.disconnect()}catch{}}sum.disconnect()}}
}
function updateMix(items){if(currentMix)for(let v of currentMix.voices)if(!items||items.includes(v.s))v.change()}
function lengthSec(){return mode==='dolby'?refD?.audio.duration||0:mode==='apple'?refA?.audio.duration||0:Math.max(0,...stems.map(s=>s.audio.duration))}
function now(){return playing?clamp(offset+Math.max(0,ctx.currentTime-epoch),0,lengthSec()):offset}
function halt(reset=true){
 offset=reset?0:now();playing=false;currentMix?.end();currentMix=null;transport()
}
function route(){
 const dst=context().destination,n=mode.startsWith('d')&&mode!=='dolby'?layouts[mode.slice(1)].length:2;
 if(n>2&&dst.maxChannelCount<n)throw Error('El dispositivo no ofrece '+n+' salidas. Usa la sala virtual.');
 if(dst.channelCount!==n)dst.channelCount=n;
 if(n>2&&dst.channelCount!==n)throw Error('El navegador no habilitó las salidas discretas.');
 dst.channelInterpretation=n>2?'discrete':'speakers';
}
async function start(at=offset){
 if(loading||!lengthSec())return;loading=true;
 try{
 halt(false);const ac=context();await ac.resume();if(ac.state!=='running')throw Error('Vuelve a pulsar reproducir para activar el audio.');
 if(mode==='bin'||mode.startsWith('v'))await loadBank;
 route();currentMix=mixGraph(ac,stems,mode,ac.destination,true);
 offset=at>=lengthSec()?0:Math.max(0,at);epoch=ac.currentTime+.06;currentMix.start(epoch,offset);playing=true;
 }catch(e){halt(false);toast(e.message)}finally{loading=false;transport()}
}
function setMode(v){
 const old=mode,go=playing,t=now();halt(false);mode=v;
 try{route()}catch(e){mode=old;route();toast(e.message)}
 $('mode').value=mode;offset=clamp(t,0,lengthSec());transport();draw();if(go)start(offset)
}
function meterValues(){
 return currentMix?.meter.map(m=>{m.getFloatTimeDomainData(m.data);let peak=0;for(let x of m.data)peak=Math.max(peak,Math.abs(x));return db(peak)})||[]
}
