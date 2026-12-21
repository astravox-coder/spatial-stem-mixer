'use strict';
// Original 24-unit optical masters. Solid playback marks use closed paths,
// not a stroke around a polygon, so rounded corners survive at small sizes.
const solidIcons={
 play:'M4.15 3.23C4.15 1.37 5.39.75 6.96 1.68L21.5 10.18C23.04 11.08 23.04 12.92 21.5 13.82L6.96 22.32C5.39 23.25 4.15 22.63 4.15 20.77Z',
 pause:'M4.02 3.06Q4.02 1.4 5.68 1.4H8.72Q10.38 1.4 10.38 3.06V20.94Q10.38 22.6 8.72 22.6H5.68Q4.02 22.6 4.02 20.94ZM13.62 3.06Q13.62 1.4 15.28 1.4H18.32Q19.98 1.4 19.98 3.06V20.94Q19.98 22.6 18.32 22.6H15.28Q13.62 22.6 13.62 20.94Z',
 stop:'M5 2.25h14q2.75 0 2.75 2.75v14q0 2.75-2.75 2.75H5q-2.75 0-2.75-2.75V5Q2.25 2.25 5 2.25Z',
 phones:'M1.42 12.2C1.42 5.14 5.53 1.04 12 1.04S22.58 5.14 22.58 12.2C22.58 15.88 21.37 19.57 19.79 21.6Q18.83 22.8 17.61 22.18L16.42 22.83C14.79 23.26 13.82 22.66 13.98 21.04L15.47 14.82C15.91 13.13 17.38 12.69 19.94 13.69C20.38 7.15 17.53 3.58 12 3.58S3.62 7.15 4.06 13.69C6.62 12.69 8.09 13.13 8.53 14.82L10.02 21.04C10.18 22.66 9.21 23.26 7.58 22.83L6.39 22.18Q5.17 22.8 4.21 21.6C2.63 19.57 1.42 15.88 1.42 12.2Z',
 theme:'M23 12A11 11 0 1 1 1 12 11 11 0 1 1 23 12ZM12 2.84A9.16 9.16 0 0 1 12 21.16ZM16.27 12A4.27 4.27 0 1 1 7.73 12 4.27 4.27 0 0 1 16.27 12Z',
 dots:'M5.86 12a1.91 1.91 0 1 1-3.82 0 1.91 1.91 0 1 1 3.82 0m8.05 0a1.91 1.91 0 1 1-3.82 0 1.91 1.91 0 1 1 3.82 0m8.05 0a1.91 1.91 0 1 1-3.82 0 1.91 1.91 0 1 1 3.82 0',
 speaker:'M7.4 1.2H16.6Q20 1.2 20 4.6V19.4Q20 22.8 16.6 22.8H7.4Q4 22.8 4 19.4V4.6Q4 1.2 7.4 1.2ZM13.85 6.1a1.85 1.85 0 1 0-3.7 0 1.85 1.85 0 1 0 3.7 0M17 15a5 5 0 1 0-10 0 5 5 0 1 0 10 0M15.4 15a3.4 3.4 0 1 0-6.8 0 3.4 3.4 0 1 0 6.8 0'
};
const lineIcons={
 loop:'M2.42 12.75V10.9C2.42 7.79 4.26 5.95 7.48 5.95H17.58M14.32 2.64L17.98 5.95 14.32 9.25M21.58 11.25V13.1C21.58 16.21 19.74 18.05 16.52 18.05H6.42M9.68 21.36L6.02 18.05 9.68 14.75',
 menu:'M5.11 3.88H18.89C21.51 3.88 22.58 4.95 22.58 7.57V16.43C22.58 19.05 21.51 20.12 18.89 20.12H5.11C2.49 20.12 1.42 19.05 1.42 16.43V7.57C1.42 4.95 2.49 3.88 5.11 3.88ZM8.85 4.36V19.64',
 out:'M7.04 8.17H6.52C4.57 8.17 3.74 9.1 3.74 11.02V19.05C3.74 20.92 4.65 21.93 6.56 21.93H17.44C19.35 21.93 20.26 20.92 20.26 19.05V11.02C20.26 9.1 19.43 8.17 17.48 8.17H16.96M12 14.17V1.67M8.47 5.1L12 1.57 15.53 5.1',
 importFile:'M7.12 7.25H6.66C4.74 7.25 3.58 8.24 3.58 10.32V18.74C3.58 20.79 4.77 21.79 6.7 21.79H17.3C19.23 21.79 20.42 20.79 20.42 18.74V10.32C20.42 8.24 19.26 7.25 17.34 7.25H16.88M12 2.12V15M8.49 11.74L12 15.25 15.51 11.74',
 addTrack:'M4.23 12H19.77M12 4.23V19.77',
 globe:'M12 2.34A9.66 9.66 0 1 0 12 21.66A9.66 9.66 0 1 0 12 2.34ZM12 2.34V21.66M2.34 12H21.66M12 2.34C5.5 6.14 5.5 17.86 12 21.66C18.5 17.86 18.5 6.14 12 2.34ZM4.61 5.85C8.34 8.64 15.66 8.64 19.39 5.85M4.61 18.15C8.34 15.36 15.66 15.36 19.39 18.15',
 plus:'M3.69 12H20.31M12 3.69V20.31',minus:'M3.7 12H20.3',x:'M5.07 5.07L18.93 18.93M18.93 5.07L5.07 18.93',
 down:'M4.9 8.85L12 15.98 19.1 8.85',up:'M4.9 15.15L12 8.02 19.1 15.15',
 box:'M8.96 3.88 11.14 2.62Q12 2.12 12.86 2.62L15.04 3.88M12 2.54V5.98M8.96 19.98 11.14 21.24Q12 21.74 12.86 21.24L15.04 19.98M12 21.4V18.1M9.03 10.8 12 12.5 14.97 10.8M12 12.5V15.57M3.16 10.36V7.61Q3.16 6.64 4.01 6.15L6.18 4.9M3.53 6.65 6.26 8.22M20.84 10.36V7.61Q20.84 6.64 19.99 6.15L17.82 4.9M20.47 6.65 17.74 8.22M3.16 13.9V16.35Q3.16 17.34 4.01 17.83L6.18 19.08M3.53 17.39 6.26 15.82M20.84 13.9V16.35Q20.84 17.34 19.99 17.83L17.82 19.08M20.47 17.39 17.74 15.82',
 compare:'M1.85 10.23V13.77M5.91 6.52V17.48M9.97 2.39V21.61M14.03 7.18V16.82M18.09 4.46V19.54M22.15 9.19V14.81',
 sliders:'M1.8 5.35H10M18.7 5.35H22.2M1.8 12H4.97M13.67 12H22.2M1.8 18.65H11.7M20.4 18.65H22.2',

 reset:'M4.25 3.39V9.4H10.24M4.48 9.11A8.52 8.52 0 1 1 4.18 15.03',
 focus:'M2.4 8V6Q2.4 2.4 6 2.4H8M16 2.4H18Q21.6 2.4 21.6 6V8M21.6 16V18Q21.6 21.6 18 21.6H16M8 21.6H6Q2.4 21.6 2.4 18V16M15.6 12A3.6 3.6 0 1 1 8.4 12 3.6 3.6 0 1 1 15.6 12',
 trash:'M3.33 5.38H20.67M8.62 5.26V3.84Q8.62 1.96 10.52 1.96H13.48Q15.38 1.96 15.38 3.84V5.26M5.07 5.76 5.94 19.74Q6.03 21.93 8.13 21.93H15.87Q17.97 21.93 18.06 19.74L18.93 5.76',

 front:'M5.8 5.3H18.2Q22 5.3 22 9.1V14.9Q22 18.7 18.2 18.7H5.8Q2 18.7 2 14.9V9.1Q2 5.3 5.8 5.3ZM2.3 14.8H21.7',
 multi:'M6.9 2.55H5.25Q2.55 2.55 2.55 5.25V6.9M9.6 2.55H14.4M17.1 2.55H18.75Q21.45 2.55 21.45 5.25V6.9M21.45 9.6V14.4M21.45 17.1V18.75Q21.45 21.45 18.75 21.45H17.1M14.4 21.45H9.6M6.9 21.45H5.25Q2.55 21.45 2.55 18.75V17.1M2.55 14.4V9.6',
 help:'M22.1 12A10.1 10.1 0 1 1 1.9 12 10.1 10.1 0 1 1 22.1 12M8.95 9.04C9.06 7.4 10.32 6.46 12.14 6.46 14 6.46 15.18 7.53 15.18 9.04 15.18 11.65 11.82 11.47 11.82 13.96M11.83 17.5V17.63',
 meta:'M22.1 12A10.1 10.1 0 1 1 1.9 12 10.1 10.1 0 1 1 22.1 12M10.43 10.48H12.35V17.26M10.42 17.26H14.1M12.06 6.81V6.96',
 mono:'M19.2 12A7.2 7.2 0 1 1 4.8 12 7.2 7.2 0 1 1 19.2 12',
 stereo:'M14.24 12a6.53 6.53 0 1 1-13.06 0 6.53 6.53 0 1 1 13.06 0M22.82 12a6.53 6.53 0 1 1-13.06 0 6.53 6.53 0 1 1 13.06 0'
};
// Shared geometry keeps the reflected pair and the optical margins identical.
solidIcons.spatial='M11.26 2.54Q12 1.49 12.74 2.54L15.31 6.01Q16.07 7.11 14.72 7.11H12.89V13.87L18.37 16.6L19.25 14.96Q19.94 13.84 20.55 15.02L22.68 19.5Q23.19 20.62 21.92 20.75L17.13 21.24Q15.76 21.38 16.4 20.17L17.52 18.19L12 15.42L6.48 18.19L7.6 20.17Q8.24 21.38 6.87 21.24L2.08 20.75Q.81 20.62 1.32 19.5L3.45 15.02Q4.06 13.84 4.75 14.96L5.63 16.6L11.11 13.87V7.11H9.28Q7.93 7.11 8.69 6.01Z';
solidIcons.undo='M23 12A11 11 0 1 1 1 12 11 11 0 1 1 23 12ZM9.55 6.52Q10.12 5.94 10.71 6.52T10.71 7.68L9.01 9.31H13.42C18.96 9.31 18.96 17.62 13.42 17.62H11.72A.81.81 0 1 1 11.72 16H13.41C16.82 16 16.82 10.93 13.41 10.93H9.01L10.71 12.56Q11.29 13.14 10.71 13.72T9.55 13.72L6.57 10.76Q5.95 10.12 6.57 9.48Z';
solidIcons.redo=solidIcons.undo;
lineIcons.glass='M14.42 17.06V18.08Q14.42 21.64 10.86 21.64H5.92Q2.36 21.64 2.36 18.08V13.14Q2.36 9.58 5.92 9.58H6.94M13.14 2.36H18.08Q21.64 2.36 21.64 5.92V10.86Q21.64 14.42 18.08 14.42H13.14Q9.58 14.42 9.58 10.86V5.92Q9.58 2.36 13.14 2.36Z';
solidIcons.glassFill='M6.97 8V6.16Q6.97 2.34 10.8 2.34H17.91Q21.66 2.34 21.66 6.16V13.25Q21.66 17 17.91 17H16.43V12.6Q16.43 7.95 11.73 7.95ZM2.34 13.28Q2.34 9.52 6.11 9.52H11.05Q14.86 9.52 14.86 13.28V17.89Q14.86 21.66 11.05 21.66H6.11Q2.34 21.66 2.34 17.89Z';
const detailIcons={
 trash:'<path stroke-width="1.21" d="M8.88 8.43 9.21 18.68M12 8.43V18.68M15.12 8.43 14.79 18.68"/>',
 menu:'<path stroke-width="1.21" d="M4.21 8.02H6.19M4.21 10.5H6.19M4.21 12.98H6.19"/>',
 top:[2.06,13.64].flatMap(y=>[2.06,13.64].map(x=>`<rect x="${x}" y="${y}" width="8.3" height="8.3" rx="1.86"/>`)).join(''),
 sliders:[[14.35,5.35],[9.32,12],[16.05,18.65]].map(([x,y])=>`<rect x="${x-2.4}" y="${y-1.81}" width="4.8" height="3.62" rx="1.68"/>`).join(''),
 multi:'<path d="M8.1 12H15.9M12 8.1V15.9" stroke-linecap="round" stroke-width="2.28"/>'
};
const weights={menu:1.98,box:1.77,top:2.32,sliders:1.7,loop:2.43,compare:2.25,down:2.4,up:2.4,plus:2.18,minus:2.18,x:2.25,multi:2.42,importFile:2.55,out:2.55,addTrack:3.12,globe:1.82,trash:1.78};
function icon(name,size=19){
 const solid=solidIcons[name],d=solid||lineIcons[name];
 if(name==='loop'){
  const half=d.slice(0,d.indexOf('M21.58')),other=d.slice(half.length);
  return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="2.43" stroke-linejoin="round" stroke-linecap="round"><path d="'+half+'"/><path d="'+other+'"/></svg>'
 }
 const path=d?`<path d="${d}" ${name==='redo'?'transform="translate(24 0) scale(-1 1)"':''}/>`:'';
 return `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${solid?'currentColor':'none'}" fill-rule="evenodd" stroke="${solid?'none':'currentColor'}" stroke-width="${weights[name]||2}" stroke-linecap="${name==='multi'?'butt':'round'}" stroke-linejoin="round">${path}${detailIcons[name]||''}</svg>`
}

// Ask the locally installed system font for "headphones" at Bold weight.
// No SF font or exported Apple artwork is bundled. Check the glyph before
// replacing the portable drawing since the private-use range varies by OS.
async function deviceMark(selector,symbol,code,ratio,testInk){
 const host=document.querySelector(selector);
 if(!host)return;
 await document.fonts.ready;
 const glyph=String.fromCodePoint(code);
 const test=document.createElement('canvas');test.width=test.height=160;
 const c=test.getContext('2d',{willReadFrequently:true});
 for(const family of ['-apple-system','BlinkMacSystemFont','"SF Pro Text"','"SF Pro"','system-ui']){
  c.clearRect(0,0,160,160);c.font='700 86px '+family;
  const m=c.measureText(glyph),left=m.actualBoundingBoxLeft,top=m.actualBoundingBoxAscent;
  const w=left+m.actualBoundingBoxRight,h=top+m.actualBoundingBoxDescent;
  if(!(w>55&&h>58&&w/h>.88&&w/h<1.14))continue;
  c.fillText(glyph,8+left,8+top);
  const alpha=c.getImageData(8,8,Math.round(w),Math.round(h)).data;
  function covered(x,y){return alpha[4*(Math.round(y*h)*Math.round(w)+Math.round(x*w))+3]>105}
  if(!testInk(covered,w,h,alpha))continue;
  const edge=Math.max(w,h)*ratio;
  const text=document.createElementNS(host.namespaceURI,'text');
  text.setAttribute('x',left+(edge-w)/2);text.setAttribute('y',top+(edge-h)/2);
  text.style.font='700 86px '+family;text.textContent=glyph;
  host.setAttribute('viewBox','0 0 '+edge+' '+edge);host.replaceChildren(text);
  host.dataset.source=symbol;return
 }
 host.dataset.source='portable'
}

function useDeviceHeadphones(){
 return deviceMark('#refs svg','headphones.bold',0x100448,1.085,c=>
  c(.5,.06)&&c(.06,.53)&&c(.94,.53)&&c(.22,.81)&&c(.78,.81)&&!c(.5,.48)&&!c(.5,.88)&&!c(.08,.08))
}
function useDeviceStop(selector){
 // SF Pro's filled transport square. Verify both the interior and the
 // corner radius, including on systems that remap private-use glyphs.
 return deviceMark(selector,'stop.fill',0x1006f7,1.218,(c,w,h)=>{
  if(Math.abs(w-h)>1.2||!c(.5,.5))return false;
  for(const i of [.03,.25,.5,.75,.96])for(const j of [.25,.5,.75])if(!c(i,j)||!c(j,i))return false;
  return !c(.008,.008)&&!c(.98,.008)&&!c(.008,.98)&&c(.07,.07)&&c(.92,.92)
 })
}
