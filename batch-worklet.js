import { SpatialCore } from './spatial-core.js';
'use strict';
// One discrete input per stem, two outputs for the folded binaural bus.
// Never allocate a PCM buffer in process(). Gain changes are upstream.
class SpatialBatch extends AudioWorkletProcessor{
 constructor(options){
  super();
  const {module,filters,channels}=options.processorOptions;
  this.channels=channels;
  this.startFrame=options.processorOptions.realtime?Infinity:0;
  this.dsp=new SpatialCore(module,filters);
  this.port.onmessage=({data})=>{
   if(!data){this.stopped=true;return}
   if(data.start!=null){this.startFrame=data.start;return}
   this.dsp.change(data.index,data.response)
  };
  this.port.postMessage('ready')
 }
 process(inputs,outputs){
  if(this.stopped)return false;
  if(currentFrame+128<=this.startFrame)return true;
  const dst=outputs[0];
  if(dst[0].length!==128){
   this.port.postMessage('unsupported');return false
  }
  let pos=0;
  const data=this.dsp.samples;
  for(let i=0;i<this.channels.length;i++){
   const channels=inputs[i];
   for(let j=0;j<this.channels[i];j++){
    if(channels[j])data.set(channels[j],pos);
    else data.fill(0,pos,pos+128);
    pos+=128
   }
  }
  this.dsp.render();
  dst[0].set(this.dsp.left);dst[1].set(this.dsp.right);
  return true
 }
}
registerProcessor('spatial-batch',SpatialBatch);
