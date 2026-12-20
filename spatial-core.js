// The real-time worklet and the offline renderer use identical taps,
// transforms, partition boundaries and overlap-add state.
export class SpatialCore {
 constructor(module,filters){
  const core=this.core=new WebAssembly.Instance(module).exports;
  const memory=core.memory.buffer;
  const n=filters.length/512;
  core.init(n);
  const tw=new Float32Array(memory,core.twiddle(),256);
  for(let i=0;i<128;i++){
   tw[2*i]=Math.cos(Math.PI*i/128);
   tw[2*i+1]=-Math.sin(Math.PI*i/128)
  }
  const taps=this.taps=new Float32Array(memory,core.taps(),512);
  for(let j=0;j<n;j++){
   taps.set(filters.subarray(512*j,512*j+512));
   core.set(j,0)
  }
  this.samples=new Float32Array(memory,core.input(),n*128);
  this.left=new Float32Array(memory,core.output(),128);
  this.right=new Float32Array(memory,core.output()+512,128);
 }
 change(index,response){
  this.taps.set(response);this.core.set(index,1)
 }
 render(){this.core.render()}
}
