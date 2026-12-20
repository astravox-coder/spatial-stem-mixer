'use strict';
importScripts('envelope.js');
// PCM pages are decoded from local files; no copies of complete long stems.
const reader=new FileReaderSync(),tables=new Map();
function table(rate,target){
 const key=rate+'/'+target;
 if(tables.has(key))return tables.get(key);
 const cutoff=.965*Math.min(1,target/rate),half=Math.ceil(36/cutoff),taps=2*half;
 const bank=new Float32Array(taps*1025);
 for(let j=0;j<=1024;j++){
  let total=0;
  for(let i=0;i<taps;i++){
   const x=i-half+1-j/1024,phi=Math.PI*x/half;
   const value=(x===0?cutoff:Math.sin(Math.PI*x*cutoff)/(Math.PI*x))*(.42+.5*Math.cos(phi)+.08*Math.cos(phi*2));
   total+=value;bank[j*taps+i]=value
  }
  for(let i=0;i<taps;i++)bank[j*taps+i]/=total
 }
 const result={half,taps,bank};tables.set(key,result);return result
}
function page(a,from,count){
 const {file,offset,align,rate,sampleRate,bits,fmt,numberOfChannels:n,frames}=a;
 const ratio=rate/sampleRate,resample=rate!==sampleRate,filter=resample?table(rate,sampleRate):null;
 const margin=filter?.half||0,start=Math.floor(from*ratio)-margin,end=Math.ceil((from+count)*ratio)+margin;
 const lo=Math.max(0,start),hi=Math.min(end,frames);
 const v=new DataView(reader.readAsArrayBuffer(file.slice(offset+lo*align,offset+hi*align)));
 if(v.byteLength!==(hi-lo)*align)throw Error('WAV incompleto');
 const channels=[];
 for(let ch=0;ch<n;ch++){
  const data=new Float32Array(end-start);
  // Select the decoder once for the whole page.
  let i=lo-start,b=ch*bits/8;
  const last=hi-start;
  if(fmt===3){
   for(;i<last;i++,b+=align){const val=v.getFloat32(b,true);data[i]=Number.isFinite(val)?val:0}
  }else if(bits===24){
   for(;i<last;i++,b+=align)data[i]=(v.getUint16(b,true)|(v.getInt8(b+2)<<16))/8388608
  }else if(bits===16){
   for(;i<last;i++,b+=align)data[i]=v.getInt16(b,true)/32768
  }else{
   for(;i<last;i++,b+=align)data[i]=v.getInt32(b,true)/2147483648
  }
  if(!filter){channels.push(data);continue}
  const {bank,taps,half}=filter,dst=new Float32Array(count);
  for(let i=0;i<count;i++){
   const t=(from+i)*ratio,base=Math.floor(t),p=base-start-half+1,b=Math.round((t-base)*1024)*taps;
   let total=0;for(let j=0;j<taps;j++)total+=bank[b+j]*data[p+j];dst[i]=total
  }
  channels.push(dst)
 }
 return channels
}
onmessage=({data:{id,a,from,count,preview}})=>{
 try{
  if(preview){
   const env=createEnvelope(a.frames,a.numberOfChannels),raw={...a,sampleRate:a.rate};
   for(let pos=0;pos<a.frames;pos+=262144){
    for(const arr of page(raw,pos,Math.min(262144,a.frames-pos)))env.append(arr,pos)
   }
   const peaks=env.values;
   postMessage({id,peaks},[peaks.buffer])
  }else{
   const arrays=page(a,from,count);postMessage({id,arrays},arrays.map(v=>v.buffer))
  }
 }catch(e){postMessage({id,error:e.message})}
};
