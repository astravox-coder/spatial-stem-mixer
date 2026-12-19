class SpatialTap extends AudioWorkletProcessor{
 constructor({processorOptions:{n}}){
  super();this.n=n;this.size=Math.round(sampleRate/10);this.reset();
  this.port.onmessage=e=>{this.start=e.data.start;this.link=e.data.link}
 }
 reset(){this.page=Array.from({length:this.n},()=>new Float32Array(this.size));this.pos=0}
 process([input]){
  if(!this.link||!input.length)return true;
  const n=input[0].length;
  for(let i=Math.max(0,this.start-currentFrame);i<n;){
   const take=Math.min(n-i,this.size-this.pos);
   for(let c=0;c<this.n;c++){
    const src=input[c],dst=this.page[c];
    if(src)for(let j=0;j<take;j++)dst[this.pos+j]=src[i+j]
   }
   this.pos+=take;i+=take;
   if(this.pos===this.size){
    this.link.postMessage(this.page,this.page.map(a=>a.buffer));this.reset()
   }
  }
  return true
 }
}
registerProcessor('spatial-tap',SpatialTap)
