'use strict';
let pageIndex=0;
const decoders=[],pendingPCM=new Map();
function readPage(a,from,count,preview=false){
 const id=++pageIndex,slot=preview?0:1+(id%Math.min(4,Math.max(1,(navigator.hardwareConcurrency||4)-2)));
 if(!decoders[slot]){
  const worker=decoders[slot]=new Worker('pcm-worker.js');
  worker.onmessage=({data:d})=>{
   const task=pendingPCM.get(d.id);pendingPCM.delete(d.id);
   if(d.error)task.reject(Error(d.error));else task.resolve(d.peaks||d.arrays)
  };
  worker.onerror=()=>{
   worker.terminate();decoders[slot]=null;
   for(const [k,task] of pendingPCM)if(task.slot===slot){pendingPCM.delete(k);task.reject(Error('Error de lectura WAV'))}
  }
 }
 return new Promise((resolve,reject)=>{
  pendingPCM.set(id,{resolve,reject,slot});decoders[slot].postMessage({id,a,from,count,preview})
 })
}
async function openPCM(file){
 const sampleRate=context().sampleRate,v=new DataView(await file.slice(0,65536).arrayBuffer());
 if(v.byteLength<44||v.getUint32(8)!==0x57415645)throw Error('WAV inválido');
 let fmt,n,rate,align,bits,offset,bytes;
 for(let i=12;i+8<=v.byteLength;){
  const tag=v.getUint32(i),len=v.getUint32(i+4,true);
  if(tag===0x666d7420&&len>=16){
   fmt=v.getUint16(i+8,true);n=v.getUint16(i+10,true);rate=v.getUint32(i+12,true);
   align=v.getUint16(i+20,true);bits=v.getUint16(i+22,true);
   if(fmt===65534&&len>=40)fmt=v.getUint16(i+32,true)
  }
  if(tag===0x64617461){offset=i+8;bytes=len;break}
  i+=8+len+(len&1)
 }
 if(n>2)throw Error('Se admiten stems mono y estéreo.');
 if(!bytes||!(n===1||n===2)||!((fmt===1&&[16,24,32].includes(bits))||(fmt===3&&bits===32))||rate<8000||rate>192000||align!==n*bits/8||offset+bytes>file.size){
  if(file.size>16000000)throw Error('Usa WAV PCM de 16, 24 o 32 bits.');
  return readFile(file)
 }
 const frames=Math.floor(bytes/align),length=Math.round(frames*sampleRate/rate);
 if(!length)throw Error('WAV inválido');
 const audio={file,offset,fmt,bits,align,frames,rate,sampleRate,numberOfChannels:n,length,duration:length/sampleRate};
 const peaks=await readPage(audio,0,0,true);
 return {name:file.name.replace(/\.wave?$/i,''),bits,rate,audio,peaks}
}
async function audioPage(audio,from,count){
 const n=Math.min(count,audio.length-from);
 if(n<=0)return null;
 const buf=new AudioBuffer({numberOfChannels:audio.numberOfChannels,sampleRate:audio.sampleRate,length:n});
 if(audio.file){
  const arrays=await readPage(audio,from,n);
  arrays.forEach((v,i)=>buf.copyToChannel(v,i))
 }else for(let i=0;i<audio.numberOfChannels;i++)buf.copyToChannel(audio.getChannelData(i).subarray(from,from+n),i);
 return buf
}
// Schedule immutable source pages on a single sample clock. Page boundaries
// are upstream of the filters, so FIR and IIR state survives every handoff.
function pagedSources(ac){
 const routes=[],live=new Set(),frames=ac.sampleRate;
 let stopped=false,timer,next=0,origin=0,at=0,prepared;
 let block=frames,lookAhead=2.6;
 function input(audio){
  const bus=ac.createGain();bus.channelCount=audio.numberOfChannels;bus.channelCountMode='explicit';bus.channelInterpretation='discrete';
  routes.push({audio,bus});return bus
 }
 async function prepare(from){
  return Promise.all(routes.map(({audio})=>audioPage(audio,from,block)))
 }
 function queue(buffers,when){
  if(stopped)return;
  buffers.forEach((buffer,i)=>{
   if(!buffer)return;
   const src=ac.createBufferSource();src.buffer=buffer;src.connect(routes[i].bus);
   live.add(src);src.onended=()=>{src.disconnect();live.delete(src)};src.start(when)
  })
 }
 async function fill(){
  if(stopped||routes.every(v=>v.audio.length<=next))return;
  const when=origin+(next-at)/frames;
  if(when>ac.currentTime+lookAhead){timer=setTimeout(fill,160);return}
  try{
   const batch=await prepare(next);if(stopped)return;
   if(when<=ac.currentTime+.01)throw Error('Lectura demasiado lenta. Reanuda la reproducción.');
   queue(batch,when);next+=block;fill()
  }catch(e){if(!stopped){halt(false);toast(e.message)}}
 }
 return {input,async prime(offset){
   if(!routes.length)return;
   // Amortise 72 file reads and worker messages over two seconds.
   // With 144 channels, each such page occupies at most 53 MiB at 48 kHz.
   if(routes.length>=24&&frames<=48000){block=2*frames;lookAhead=4.35}
   at=Math.round(offset*frames);next=at;
   prepared=[];
   const depth=block>frames?2:1;
   for(let k=0;k<depth&&!stopped&&routes.some(v=>v.audio.length>next);k++){
    const page=await prepare(next);
    if(stopped)return;
    prepared.push(page);next+=block
   }
  },start(when){if(!routes.length)return;origin=when;prepared.forEach((page,i)=>queue(page,when+i*block/frames));prepared=null;fill()},
  stop(){stopped=true;clearTimeout(timer);for(const src of live){src.stop();src.disconnect()}live.clear();routes.forEach(({bus})=>bus.disconnect())}}
}
