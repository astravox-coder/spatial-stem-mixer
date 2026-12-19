import init from './fvad.js';
let vad=null,ptr,handle;
const ready=init().then(v=>{vad=v;handle=vad._fvad_new();ptr=vad._malloc(960)}).catch(()=>{});
const toLU=x=>-.691+10*Math.log10(x),toDB=x=>20*Math.log10(x);
function weights(rate){
 const k=Math.tan(Math.PI*1681.974450955533/rate),v=10**(3.999843853973347/20),m=v**.4996667741545416,q=.7071752369554196,d=1+k/q+k*k;
 const l=Math.tan(Math.PI*38.13547087602444/rate),u=.5003270373238773,e=1+l/u+l*l;
 return [(v+m*k/q+k*k)/d,2*(k*k-v)/d,(v-m*k/q+k*k)/d,2*(k*k-1)/d,(1-k/q+k*k)/d,2*(l*l-1)/e,(1-l/u+l*l)/e]
}
// Three interpolated phases plus the original samples give 4x true peak.
const kernel=[.25,.5,.75].map(phase=>{
 let taps=Array.from({length:24},(_,j)=>{
  const x=Math.PI*(j-11-phase);
  return Math.sin(x)/x*(.42+.5*Math.cos(x/12)+.08*Math.cos(x/6))
 });
 const norm=taps.reduce((a,b)=>a+b);return Float64Array.from(taps,v=>v/norm)
});
function average(a){return a.reduce((s,x)=>s+x,0)/a.length}
function integrated(a,gate=10){
 const threshold=average(a)*10**(-gate/10);
 return toLU(average(a.filter(x=>x>=threshold)))
}
function range(a){
 if(a.length<2)return NaN;
 const t=average(a)*.01,b=a.filter(x=>x>=t).sort((x,y)=>x-y);
 return toLU(b[Math.round(.95*(b.length-1))])-toLU(b[Math.round(.1*(b.length-1))])
}
let names,rate,filter,states,history,blocks,shorts,speech,peak,percent,ticks,paused,port,voiced;
function reset(){
 states=names.map(()=>({z:new Float64Array(4),tail:new Float32Array(23)}));
 history=[];blocks=[];shorts=[];speech=[];peak=percent=ticks=0;voiced=[];
 if(vad){vad._fvad_reset(handle);vad._fvad_set_sample_rate(handle,rate);vad._fvad_set_mode(handle,3)}
}
function inspect(arrays){
 if(paused)return;
 const [b0,b1,b2,a1,a2,h1,h2]=filter,levels=[],len=arrays[0].length;
 let energy=0,voice=0;
 for(let c=0;c<arrays.length;c++){
  const {z,tail}=states[c],name=names[c],x=arrays[c];
  let [s1,s2,s3,s4]=z,square=0,high=0;
  const extended=new Float32Array(len+23);extended.set(tail);extended.set(x,23);tail.set(extended.subarray(len));
  for(let i=0;i<len;i++){
   const input=x[i],y=input*b0+s1;s1=input*b1-y*a1+s2;s2=input*b2-y*a2;
   const out=y+s3;s3=-2*y-out*h1+s4;s4=y-out*h2;
   square+=out*out;high=Math.max(high,Math.abs(input));
   for(let phase=0;phase<3;phase++){
    const taps=kernel[phase];let v=0;
    for(let j=0;j<24;j++)v+=extended[i+j]*taps[j];
    peak=Math.max(peak,Math.abs(v))
   }
  }
  z.set([s1,s2,s3,s4]);peak=Math.max(high,peak);levels.push(toDB(high));
  energy+=square/len*(name==='LFE'?0:['Ls','Rs','Lrs','Rrs'].includes(name)?1.41:1)
 }
 if(vad&&rate===48000){
  const pcm=vad.HEAP16.subarray(ptr>>1,(ptr>>1)+480),center=names.indexOf('C');
  for(let t=0;t+480<=len;t+=480){
   for(let j=0;j<480;j++){
    const i=t+j,v=center<0?(arrays[0][i]+arrays[1][i])/2:(arrays[center][i]+.5*(arrays[0][i]+arrays[1][i]));
    pcm[j]=Math.min(32767,Math.max(-32768,Math.round(32768*v)))
   }
   if(vad._fvad_process(handle,ptr,480)===1)voice+=.1
  }
 }
 ticks++;percent+=voice;voiced.push(voice);if(voiced.length>4)voiced.shift();
 history.push(energy);if(history.length>30)history.shift();
 const m=history.length>=4?average(history.slice(-4)):NaN,s=history.length>=30?average(history):NaN;
 if(toLU(m)>-70){blocks.push(m);if(average(voiced)>=.5)speech.push(m)}
 if(ticks%10===0&&toLU(s)>-70)shorts.push(s);
 postMessage({levels,m:toLU(m),s:toLU(s),i:integrated(blocks),lra:range(shorts),tp:toDB(peak),dialogue:toLU(average(speech)),percent:vad&&rate===48000?100*percent/ticks:NaN,ticks})
}
self.onmessage=async({data:d})=>{await ready;
 if(d.reset)reset();
 if(d.paused!==undefined)paused=d.paused;
 if(d.link){
  port?.close();port=d.link;
  if(names?.join()!==d.names.join()||rate!==d.rate||d.clear){
   names=d.names;rate=d.rate;filter=weights(rate);reset()
  }
  port.onmessage=e=>inspect(e.data)
 }
}
