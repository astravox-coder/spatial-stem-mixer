'use strict';
// Solve a constant stereo gain matrix by minimizing total squared residual.
// All inner products come from the same sample-aligned excerpt.
function estimate(A,B){
 const x=A.getChannelData(0),y=A.numberOfChannels===2?A.getChannelData(1):null,l=B.getChannelData(0),r=B.getChannelData(1),n=Math.min(x.length,l.length);
 let xx=0,yy=0,xy=0,xl=0,xr=0,yl=0,yr=0,bb=0;
 for(let i=0;i<n;i++){
 const a=x[i],b=y?y[i]:0;xx+=a*a;yy+=b*b;xy+=a*b;xl+=a*l[i];xr+=a*r[i];yl+=b*l[i];yr+=b*r[i];bb+=l[i]**2+r[i]**2
 }
 if(xx+yy<1e-10||bb<1e-10)throw Error('Se detectó silencio en uno de los archivos.');
 let best={err:Infinity};
 const table=Array.from({length:721},(_,i)=>stereo(i/2-180,0));
 for(let w=0;w<=(y?180:0);w++)for(let az=-90;az<=90;az++){
 const [a,b]=table[360+2*az-w],[c,d]=table[360+2*az+w];
 const power=xx+yy+2*xy*(a*c+b*d),dot=a*xl+b*xr+c*yl+d*yr;
 if(power<1e-12)continue;
 const level=clamp(Math.round(db(dot/power*(y?Math.SQRT2:1))*10)/10,-60,18),gain=amp(level)*(y?Math.SQRT1_2:1);
 const err=Math.max(0,(bb+gain*gain*power-2*gain*dot)/bb);
 if(err<best.err-1e-10)best={err,az,width:w,level}
 }
 if(!isFinite(best.err))throw Error('No se pudo calcular el ajuste.');
 return {...best,fit:clamp(100*(1-best.err),0,100),diff:Math.abs(A.duration-B.duration)}
}
let pairA,pairB,fitTrack,preview=null;
function stopPreview(){if(preview){preview.end();preview=null}for(let name of ['listenA','listenB','listenFit'])pressed($(name),false)}
// Only the two A/B references in Analysis need waveforms.
function peaks(audio){
 const envelope=createEnvelope(audio.length,audio.numberOfChannels);
 for(let c=0;c<audio.numberOfChannels;c++)envelope.append(audio.getChannelData(c));
 return envelope.values
}
function wave(c,a,color){
 const [p,w,h]=sizeCanvas(c);if(!w||!h)return;
 const bins=Math.floor(a.length/3),N=c.width,H=c.height,mid=H*.5;
 if(!bins)return;
 let peak=.00001;
 for(let i=0;i<bins;i++)peak=Math.max(peak,-a[i],a[i+bins]);
 const scale=H*.465/peak;
 p.save();p.resetTransform();p.fillStyle=color;
 p.globalAlpha=.32;p.fillRect(0,Math.floor(mid),N,1);
 for(let x=0;x<N;x++){
  const first=Math.floor(x*bins/N),last=Math.max(first+1,Math.floor((x+1)*bins/N));
  let lo=0,hi=0,power=0;
  for(let i=first;i<last;i++){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i+bins]);power+=a[i+2*bins]}
  const rms=Math.sqrt(power/(last-first));
  p.globalAlpha=.65;
  p.fillRect(x,mid-hi*scale,1,(hi-lo)*scale);
  p.globalAlpha=1;
  p.fillRect(x,mid-Math.min(rms,hi)*scale,1,(Math.min(rms,hi)-Math.max(-rms,lo))*scale)
 }
 p.restore()
}
function drawPair(){
 for(let [i,f] of [['A',pairA],['B',pairB]]){
 $(i==='A'?'openDry':'openWet').textContent=f?.name||'Elegir WAV';
 wave($('wave'+i),f?(f.peaks??=peaks(f.audio)):new Float32Array(10),i==='A'?ink('#515765','#cbcdd4'):'#0086ff')
 }
 $('solve').disabled=!(pairA&&pairB)
}
for(let [id,button] of [['dry','openDry'],['wet','openWet']]){
 $(button).onclick=()=>$(id).click();$(id).onchange=async e=>{
 try{let f=await readFile(e.target.files[0],id==='wet');if(id==='dry')pairA=f;else pairB=f;stopPreview();$('results').hidden=true;drawPair()}catch(e){toast(e.message)}finally{$(id).value=''}
 }
}
$('solve').onclick=()=>{
 try{
 let {az,width,level,fit,err,diff}=estimate(pairA.audio,pairB.audio);
 fitTrack=track(pairA,{az,width,level,d:1,el:0});
 $('results').hidden=false;$('stats').innerHTML=[['Azimut',az+'°'],['Anchura',width+'°'],['Ganancia',level.toFixed(1)+' dB'],['Ajuste',fit.toFixed(1)+' %'],['Error relativo',err<1e-12?'≤ −120 dB':(10*Math.log10(err)).toFixed(1)+' dB']].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('');
 $('note').textContent=(diff>.001?tr('Duraciones distintas. Solo se analizó la parte común.')+' ':'')+(fit<80?tr('Coincidencia baja. Comprueba alineación, efectos y automatización.')+' ':'')+tr('El porcentaje indica energía explicada por el modelo. La comparación usa el mismo nivel de escucha en las tres versiones.');
 $('results').scrollIntoView({block:'nearest'})
 }catch(e){toast(e.message)}
};
$('pairDemo').onclick=()=>{
 stopPreview();const a=new AudioBuffer({length:192000,numberOfChannels:1,sampleRate:48000}),b=new AudioBuffer({length:a.length,numberOfChannels:2,sampleRate:48000});
 const mono=a.getChannelData(0),l=b.getChannelData(0),r=b.getChannelData(1),[gl,gr]=stereo(-42,0);
 for(let i=0;i<a.length;i++){let t=(i%24000)/48000;mono[i]=.35*Math.sin(2*pi*t*[330,440,554,659][Math.floor(i/24000)%4])*Math.exp(-9*t)*Math.min(1,t*80);l[i]=mono[i]*gl;r[i]=mono[i]*gr}
 pairA={name:'Pulso · mono',audio:a,rate:48000,bits:32};pairB={name:'Pulso · paneado',audio:b,rate:48000,bits:32};drawPair();$('solve').click()
};
for(let id of ['listenA','listenB','listenFit'])$(id).onclick=async()=>{
 try{
 const t=preview?ctx.currentTime-preview.when:0;stopPreview();halt(false);let ac=context();await ac.resume();
 if(ac.destination.channelCount!==2)ac.destination.channelCount=2;
 let graph=id==='listenFit'?mixGraph(ac,[fitTrack],'st',ac.destination,false,masterDb):mixGraph(ac,[],'st',ac.destination,false,masterDb);
 if(id!=='listenFit'){
 const src=ac.createBufferSource();src.buffer=(id==='listenA'?pairA:pairB).audio;src.connect(graph.sum);graph.sources.push(src)
 }
 const startAt=Math.max(0,t)%graph.sources[0].buffer.duration;
 preview=graph;graph.when=ac.currentTime-startAt;graph.sources[0].onended=()=>{if(preview===graph)stopPreview()};graph.start(ac.currentTime,startAt);pressed($(id),true)
 }catch(e){toast(e.message)}
};
$('silence').onclick=stopPreview;
$('apply').onclick=()=>{insertTracks([track(pairA,{az:fitTrack.az,d:1,width:fitTrack.width,level:fitTrack.level})]);setMode('st');toast('Ajuste añadido · escucha estéreo')};
buildControls($('controls'));demo();meters();
addEventListener('resize',()=>{fitInspector();draw();clock();if(!$('pair').hidden)drawPair()});
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{});
