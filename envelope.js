'use strict';
// Store minimum, maximum and mean square for every time slice. A short
// impulse always contributes to a pixel, at any zoom or device scale.
function createEnvelope(frames,channels){
 const bins=Math.min(4096,frames),values=new Float32Array(3*bins);
 function append(data,start=0){
  if(!bins)return;
  const end=Math.min(frames,start+data.length),ratio=bins/frames;
  for(let b=Math.floor(start*ratio);b<bins;b++){
   const first=Math.max(0,Math.ceil(b*frames/bins)-start);
   const last=Math.min(end,Math.ceil((b+1)*frames/bins))-start;
   if(first>=last)break;
   let low=values[b],high=values[b+bins],squares=0;
   for(let i=first;i<last;i++){
    const v=data[i];
    if(v<low)low=v;if(v>high)high=v;
    squares+=v*v
   }
   values[b]=low;values[b+bins]=high;
   const size=Math.ceil((b+1)*frames/bins)-Math.ceil(b*frames/bins);
   values[b+2*bins]+=squares/(channels*size)
  }
 }
 return {append,values}
}
