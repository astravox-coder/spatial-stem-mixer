'use strict';
// Full KEMAR kernels, including the fractional interaural delay.
// Retain the native graph when worklets or SIMD aren't available.
const BatchFIR=(()=>{
 const readyContexts=new WeakMap();
 let modulePromise,disabled=false;
 function load(){
  return modulePromise??=fetch('./spatial-fir.wasm')
   .then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.compile(bytes)).catch(()=>null)
 }
 async function prepare(ac,profile,list){
  if(disabled||!(profile==='bin'||profile.startsWith('v'))||ac.sampleRate!==48000||
    !ac.audioWorklet||!window.AudioWorkletNode||!window.WebAssembly||!list.length||list.length>72)return null;
  if(!readyContexts.has(ac)){
   readyContexts.set(ac,Promise.all([load(),ac.audioWorklet.addModule('./batch-worklet.js')])
    .then(([module])=>module).catch(()=>null))
  }
  return readyContexts.get(ac)
 }
 function response(az,el){
  const h=impulse(az,el,48000),data=new Float32Array(512);
  for(let ear=0;ear<2;ear++){
   // Reject an incompatible future bank instead of truncating any energy.
   for(let j=256;j<h[ear].length;j++)if(h[ear][j]!==0)throw Error('FIR length');
   data.set(h[ear].subarray(0,256),ear*256)
  }
  return data
 }
 function pack(list){
  const keys=[],channels=list.map(s=>s.n);
  const filters=new Float32Array(channels.reduce((n,v)=>n+v,0)*512);
  for(const s of list)for(const side of sides(s)){
   const [az,el]=direction(s,side);
   filters.set(response(az,el),512*keys.length);keys.push(az+','+el)
  }
  return {channels,keys,filters}
 }
 // The caller aligns all but the last page to 128 samples. The tail of
 // each convolution is preserved even when a short stem has just ended.
 async function offline(list,rate,master){
  if(!window.WebAssembly||rate!==48000||!list.length||list.length>72)return null;
  try{
   const module=await load();if(!module)return null;
   const {SpatialCore}=await import('./spatial-core.js');
   const core=new SpatialCore(module,pack(list).filters);
   const gains=list.flatMap(s=>sides(s).map(()=>audible(s,list)?Math.fround(trim(s)):0));
   const overall=Math.fround(amp(master)),data=core.samples;
   return function render(arrays,count){
    const l=new Float32Array(count),r=new Float32Array(count);
    for(let pos=0;pos<count;pos+=128){
     for(let j=0;j<arrays.length;j++){
      const x=arrays[j],off=j*128,g=gains[j],n=Math.max(0,Math.min(128,x.length-pos));
      for(let k=0;k<n;k++)data[off+k]=x[pos+k]*g;
      if(n<128)data.fill(0,off+n,off+128)
     }
     core.render();
     const end=Math.min(128,count-pos);
     for(let k=0;k<end;k++){l[pos+k]=core.left[k]*overall;r[pos+k]=core.right[k]*overall}
    }
    return [l,r]
   }
  }catch{return null}
 }
 function create(module,ac,list,sum){
  if(!module||disabled)return null;
  try{
   const {keys,channels,filters}=pack(list);
   const node=new AudioWorkletNode(ac,'spatial-batch',{
    numberOfInputs:list.length,numberOfOutputs:1,outputChannelCount:[2],
    channelCountMode:'explicit',channelCount:2,channelInterpretation:'discrete',
    processorOptions:{module,filters,channels,realtime:typeof ac.startRendering!=="function"}
   });
   node.connect(sum);
   let started=false,closed=false,timer,resolve,reject;
   const ready=new Promise((ok,no)=>{resolve=ok;reject=no});
   function failed(){
    if(closed)return;
    disabled=true;clearTimeout(timer);
    if(!started)reject(Error('AudioWorklet'));
    else if(currentMix?.accelerator===api&&playing)start(now())
   }
   timer=setTimeout(failed,3500);
   node.onprocessorerror=failed;
   node.port.onmessage=e=>{
    if(e.data!=='ready'){failed();return}
    clearTimeout(timer);started=true;resolve()
   };
   let next=0;
   const api={ready,start(when){
    node.port.postMessage({start:Math.round(when*ac.sampleRate)})
   },speaker(splitter,index,slot){
    splitter.connect(node,index,slot)
   },attach(src,s,index){
    const bus=src.gain?src:ac.createGain();if(bus!==src)src.connect(bus);
    const pair=sides(s),offset=next;next+=s.n;
    const gain=()=>audible(s,list)?trim(s):0;
    bus.gain.value=gain();bus.connect(node,0,index);
    let task,last=-1,level=bus.gain.value;
    function update(){
     if(closed)return;
     last=ac.currentTime;
     for(let j=0;j<pair.length;j++){
      const [az,el]=direction(s,pair[j]),k=az+','+el,i=offset+j;
      if(keys[i]===k)continue;
      const data=response(az,el);
      node.port.postMessage({response:data,index:i},[data.buffer]);keys[i]=k
     }
    }
    function change(){
     const v=gain();
     if(v!==level){ramp(bus.gain,v,ac);level=v}
     clearTimeout(task);
     if(ac.currentTime-last<.028)task=setTimeout(update,30);
     else update()
    }
    return {s,change,clear(){clearTimeout(task);bus.disconnect()}}
   },close(){
    closed=true;clearTimeout(timer);resolve();
    node.onprocessorerror=null;node.port.onmessage=null;
    node.port.postMessage(null);node.port.close();node.disconnect()
   }};
   return api
  }catch{disabled=true;return null}
 }
 return {prepare,create,offline}
})();
