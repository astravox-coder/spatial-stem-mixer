'use strict';
document.querySelectorAll('[data-i]').forEach(b=>{if(b.textContent)b.classList.add('hasText');b.insertAdjacentHTML('afterbegin',icon(b.dataset.i));if(b.title)b.setAttribute('aria-label',b.title)});
let selected=new Set(),multi=false,historyStack=[],isDemo=true,toastTimeout,folded=false;
const current=()=>[...selected].at(-1);
function pressed(b,on){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
function toast(t){$('toast').textContent=tr(t);$('toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').hidden=true,4400)}
function modal(t,html,info=false){$('title').textContent=t;$('content').innerHTML=html;Windows.openDialog(info)}
$('dismiss').onclick=()=>Windows.dismiss();
function formatTime(t,ms=false){const i=Math.floor(t*100+.0001),n=x=>String(x).padStart(2,'0');return n(Math.floor(i/6000))+':'+n(Math.floor(i/100)%60)+(ms?'.'+n(i%100):'')}
function choose(s){
 if(s&&!multi&&selected.has(s))objectBadges.repeat(s);
 if(!s||!multi)selected.clear();
 if(s){if(selected.has(s))selected.delete(s);else selected.add(s)}
 if(s&&innerWidth<960&&!multi)$('panel').hidden=true;
 $('showInspect').hidden=!(innerWidth<960&&multi&&!$('panel').hidden);refresh()
}
// Session snapshots keep references to audio and copy the mix parameters only.
let redoStack=[];
const mixKeys=Object.keys(defaults);
function captureHistory(){
 return {adm:{...admOptions},tracks:stems.map(s=>[s,mixKeys.map(k=>s[k])]),masterDb,isDemo,selected:[...selected],multi}
}
function historyButtons(){
 $('undo').disabled=!historyStack.length;
 $('redo').disabled=!redoStack.length
}
function remember(){
 historyStack.push(captureHistory());
 if(historyStack.length>50)historyStack.shift();
 redoStack.length=0;historyButtons()
}
function stepHistory(stack,other){
 if(!stack.length)return;
 const state=stack.pop(),structural=state.tracks.length!==stems.length||state.tracks.some(([s],i)=>stems[i]!==s);
 other.push(captureHistory());
 const resume=structural&&(playing||loading);
 if(structural)halt(false);
 stems=state.tracks.map(([s,values])=>{mixKeys.forEach((k,i)=>s[k]=values[i]);return s});
 isDemo=state.isDemo;selected=new Set(state.selected);multi=state.multi;pressed($('multi'),multi);
 Object.assign(admOptions,state.adm);masterDb=state.masterDb;
 if(window.meterReady){$('gain').value=masterDb;$('gain').oninput()}
 if(structural){offset=clamp(offset,0,lengthSec());resetMeter()}
 if(innerWidth<960&&!$('panel').hidden)$('showInspect').hidden=!current();
 updateMix();refresh();
 if(resume&&lengthSec())start()
}
$('undo').onclick=()=>stepHistory(historyStack,redoStack);
$('redo').onclick=()=>stepHistory(redoStack,historyStack);
function groupInput(control){
 let active=false;
 control.addEventListener('input',()=>{if(!active){remember();active=true}});
 for(const type of ['blur','change','pointercancel','pointerup','keyup'])control.addEventListener(type,()=>active=false)
}
$('multi').onclick=()=>{multi=!multi;pressed($('multi'),multi);if(!multi&&current())selected=new Set([current()]);refresh();toast(multi?'Selección múltiple activa · toca para añadir o quitar':'Selección individual')};
$('menu').onclick=()=>{if($('room').hidden)page(false);
 $('panel').hidden=!$('panel').hidden;if(!$('panel').hidden&&innerWidth<960&&current())hideInspector();draw();drawWaves()};
$('close').onclick=hideInspector;
function hideInspector(){$('inspector').hidden=true;$('showInspect').hidden=!current()}
$('showInspect').onclick=()=>{$('showInspect').hidden=true;if(innerWidth<960)$('panel').hidden=true;refresh()};
$('collapse').onclick=()=>{
 const inside=$('inside');
 if(inside.hasAttribute('data-leaving')){Windows.interrupt(inside);Windows.reveal(inside);return}
 function setFold(next){
  folded=next;$('inspector').classList.toggle('mini',folded);
  const b=$('collapse'),key=folded?'Expandir inspector':'Plegar inspector';
  b.innerHTML=icon(folded?'plus':'minus');b.dataset.tip=b.dataset.aria=key;
  b.title=tr(key);b.setAttribute('aria-label',tr(key));b.setAttribute('aria-expanded',String(!folded));
  draw();fitInspector()
 }
 if(!folded)Windows.hide(inside,()=>setFold(true));
 else{setFold(false);Windows.reveal(inside);Windows.flash($('inspector'),true)}
};
function fitInspector(){if(typeof Windows!=='undefined')Windows.request()}
const controls=[['az','Azimut',-180,180,1,'°'],['el','Elevación',-90,90,1,'°'],['d','Distancia',0,20,.01,' m'],['width','Anchura estéreo',0,180,1,'°'],['level','Ganancia',-60,18,.1,' dB']];
function changeValue(key,val){for(let s of selected)s[key]=val;changed()}
function buildControls(root,s){
 root.replaceChildren();
 for(let [key,label,min,max,step,unit] of controls){
 const c=document.createElement('div');c.className='ctrl';c.dataset.key=key;c.item=s;
 c.innerHTML='<label>'+label+'<span class="value"><input aria-label="'+label+'" type="number" inputmode="decimal">'+unit+'</span></label><input type="range" aria-label="'+label+'">';
 let [num,r]=c.querySelectorAll('input');
 for(let a of [r,num])Object.assign(a,{min,max,step});
 const spatial=key!=='level';
 // Pointer edits retain full precision. Arrow keys and typed increments
 // keep their original units independently of the presentation precision.
 if(spatial){
  r.step='any';
  r.addEventListener('keydown',event=>{
   const sign=({ArrowLeft:-1,ArrowDown:-1,ArrowUp:1,ArrowRight:1})[event.key];
   if(!sign)return;
   event.preventDefault();
   r.value=clamp((Math.round(+r.value/step)+sign)*step,min,max);
   r.dispatchEvent(new Event('input',{bubbles:true}))
  })
 }
 const edit=(v,continuous=false)=>{if(!selected.has(s)&&s){if(multi)selected.add(s);else selected=new Set([s]);$('showInspect').hidden=true;highlightSelection()}changeValue(key,clamp(continuous?v:+(Math.round(v/step)*step).toFixed(2),min,max))};
 groupInput(r);r.oninput=()=>edit(+r.value,spatial);
 num.onfocus=()=>num.select();num.onchange=()=>{if(num.value!==''){remember();edit(+num.value)}syncControls()};num.onblur=()=>syncControls();num.onkeydown=e=>{if(e.key==='Enter')num.blur()};
 root.append(c)
 }
}
function syncControls(){for(let c of document.querySelectorAll('.ctrl')){
 const s=c.item||current(),key=c.dataset.key;if(!s)continue;
 const [num,r]=c.querySelectorAll('input'),set=selected.has(s)?[...selected]:[s];
 const mixed=set.some(t=>t[key]!==s[key]),disabled=key==='width'&&set.every(t=>t.n===1);
 num.disabled=r.disabled=disabled;
 r.value=s[key];r.style.setProperty('--v',100*(+r.value-r.min)/(r.max-r.min)+'%');
 if(num!==document.activeElement){num.value=mixed?'':s[key].toFixed(key==='d'?2:key==='level'?1:0);num.placeholder='—'}
 }}
function changed(){syncControls();updateMix([...selected]);draw()}
function toggleMute(key,s){remember();const value=!s[key];for(let o of selected.has(s)?selected:[s])o[key]=value;updateMix();refresh()}
$('lfe').onclick=()=>{toggleMute('lfe',current());toast(current().lfe?'Envío LFE activo · solo multicanal · −10 dB / 120 Hz':'Envío LFE desactivado')};
$('mute').onclick=()=>toggleMute('mute',current());$('solo').onclick=()=>toggleMute('solo',current());
$('reset').onclick=()=>{remember();for(let s of selected)Object.assign(s,defaults);updateMix();refresh()};
$('remove').onclick=()=>confirmClear([...selected]);
function confirmClear(items){
 modal('Eliminar pistas','<p>'+tr('Se quitarán')+' '+items.length+' '+tr('pistas de esta sesión. Los archivos originales se conservan.')+'</p><button id="yes" class="primary">Eliminar</button>');
 $('yes').onclick=()=>{remember();halt();stems=stems.filter(s=>!items.includes(s));selected.clear();resetMeter();Windows.dismiss();refresh()}
}
function listTracks(){
 const list=$('tracks'),top=list.scrollTop;
 $('count').textContent=stems.length+(isDemo&&stems.length?' · Demo':'');
 if(!stems.length){
  list.innerHTML='<p style="padding:16px">Importa stems WAV o abre la demo desde el menú de sesión.</p>';
  return
 }
 // Retain the actual buttons and waveform canvases across mix changes.
 // Replacing them interrupts pointer animations and keyboard focus.
 const rows=new Map(Array.from(list.children,row=>[row.item,row]));
 for(const [item,row] of rows)if(!stems.includes(item))row.remove();
 stems.forEach((s,i)=>{
 let row=rows.get(s);
 if(!row){
 row=document.createElement('div');row.className='track';row.item=s;
 row.innerHTML='<button class="pick"><span class="num">'+String(i+1).padStart(2,'0')+'</span><span></span>'+icon(s.n===2?'stereo':'mono',16)+'</button><div class="sub"><canvas></canvas><div class="trackTools"><button title="Silenciar">M</button><button title="Solo">S</button></div><button class="fold" title="Controles de pista">'+icon(s.open?'up':'down',15)+'</button></div>';
 const [p,m,b,f]=row.querySelectorAll('button');p.children[1].textContent=s.name;
 p.onclick=()=>choose(s);row.querySelector('canvas').onclick=()=>choose(s);
 m.onclick=()=>toggleMute('mute',s);b.onclick=()=>toggleMute('solo',s);
 f.onclick=()=>{
  const extra=row.querySelector('.extra');
  if(extra&&s.open){
   if(extra.hasAttribute('data-leaving')){Windows.interrupt(extra);Windows.reveal(extra);return}
   Windows.hide(extra,()=>{s.open=false;refresh()});return
  }
  s.open=!s.open;
  if(s.open&&!selected.has(s)){if(!multi)selected.clear();selected.add(s)}
  refresh();
  if(s.open){
   Windows.reveal(row.querySelector('.extra'));Windows.flash($('panel'),true)
  }
 };
 }
 if(list.children[i]!==row)list.insertBefore(row,list.children[i]||null);
 const [p,m,b,f]=row.querySelectorAll('button');
 const title=isDemo?tr(s.name):s.name;
 if(p.title!==title){p.title=title;p.children[1].textContent=title}
 const number=String(i+1).padStart(2,'0');
 if(p.firstElementChild.textContent!==number)p.firstElementChild.textContent=number;
 pressed(m,s.mute);pressed(b,s.solo);
 f.setAttribute('aria-expanded',String(!!s.open));
 const extra=row.querySelector('.extra');
 if(!!s.open!==!!extra){
  f.innerHTML=icon(s.open?'up':'down',15);
  if(extra)extra.remove();
  else{const box=document.createElement('div');box.className='extra';buildControls(box,s);row.append(box)}
 }
 });list.scrollTop=top;drawWaves()
}
function refresh(){listTracks();highlightSelection()}
function highlightSelection(){
 document.querySelectorAll('.track').forEach((row,i)=>row.classList.toggle('sel',selected.has(stems[i])));
 const s=current();$('inspector').hidden=!s||!$('showInspect').hidden;if(!s){$('showInspect').hidden=true;syncControls()}
 if(s){
 $('obj').textContent=selected.size>1?selected.size+' '+tr('pistas'):s.name;
 $('meta').textContent=selected.size>1?'Edición conjunta · valores absolutos':(s.n===1?'Mono':tr('Estéreo'))+'  ·  '+(s.rate/1000)+' kHz  ·  '+s.bits+' bit  ·  '+formatTime(s.audio.duration);
 pressed($('lfe'),s.lfe);pressed($('mute'),s.mute);pressed($('solo'),s.solo);syncControls();fitInspector()
 }
 historyButtons();$('export').disabled=!stems.length;transport();draw()
}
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
function drawWaves(){
 document.querySelectorAll('.track .sub>canvas:not(.oldCanvas)').forEach((c,i)=>{
  let s=stems[i];if(!s||!c.clientWidth)return;
  s.peaks??=peaks(s.audio);
  const color=selected.has(s)?'#0086ff':ink('#3e4550','#e1e4eb');
  const key=[color,c.clientWidth,c.clientHeight,devicePixelRatio].join('/');
  if(c.lastKey!==key){wave(c,s.peaks,color);c.lastKey=key}
 });
 clock()
}
let seeking=false,wasPlaying=false,seekDrag=null,progressFrame=0,lastProgress=-1;
const timeline=$('timeline'),seek=$('seek'),fill=timeline.querySelector('.progressLine i');
function paintProgress(f){
 if(lastProgress===f)return;
 lastProgress=f;
 fill.style.transform='scaleX('+f+')';
 if(!seeking)seek.value=f
}
function clock(){
 const n=lengthSec(),t=clamp(now(),0,n);
 if(!playing||seeking||!progressFrame)paintProgress(n?t/n:0);
 const elapsed=Math.round(t*100),remaining=Math.max(0,Math.round(n*100)-elapsed);
 const left=formatTime(elapsed/100,true).replace(/^0(?=\d:)/,''),right='−'+formatTime(remaining/100,true).replace(/^0(?=\d:)/,'');
 if($('clock').textContent!==left)$('clock').textContent=left;
 if($('duration').textContent!==right)$('duration').textContent=right;
 const label=left+', '+tr('Tiempo restante')+' '+right.slice(1);
 if(seek.getAttribute('aria-valuetext')!==label)seek.setAttribute('aria-valuetext',label)
}
// Paint at the display cadence using the audio clock. Text and metering can
// run at a lower cadence without quantising the white edge of the playhead.
let lastFrameTime=0,edgeTime=0,finishTimer=0;
// The supplied end clip holds its full rail for about two frames at 60 Hz.
// Keep the final sample position. Only a deliberate stop rewinds the rail.
function finishPlayback(){
 if(!playing||seeking)return;
 if(loop){start(0);return}
 halt(false,false,true)
}
function followAudio(t){
 progressFrame=0;
 if(!playing||seeking)return;
 const n=lengthSec(),sample=ctx.currentTime,position=Math.max(0,sample-epoch);
 if(offset+position>=n){finishPlayback();return}
 const dt=(t-lastFrameTime)*.001;
 // Some devices expose currentTime in 1024-frame steps. Interpolate
 // between callbacks, keeping the visual estimate within one such step.
 // Manual seeks, timestamps and export always use the actual sample clock.
 if(!lastFrameTime||dt<0||dt>.095||!position||ctx.state!=='running'||Math.abs(position-edgeTime)>.125)edgeTime=position;
 else{
  const predict=edgeTime+dt;
  const smooth=predict+(position-predict)*.14;
  const limit=Math.min(.024,1024/ctx.sampleRate);
  edgeTime=Math.max(edgeTime,clamp(smooth,position-limit,position+limit))
 }
 lastFrameTime=t;
 paintProgress(n?clamp((offset+edgeTime)/n,0,1):0);
 progressFrame=requestAnimationFrame(followAudio)
}
const playButton=$('play');
playButton.innerHTML='<span class="playGlyph">'+icon('play',24)+'</span><span class="pauseGlyph">'+icon('pause',24)+'</span>';
function transport(naturalEnd=false){
 if(finishTimer&&(playing||loading||seeking||offset!==lengthSec()||!offset)){
  clearTimeout(finishTimer);finishTimer=0
 }
 if(naturalEnd&&!Motion.reduced.matches){
  clearTimeout(finishTimer);
  finishTimer=setTimeout(()=>{finishTimer=0;transport()},Motion.timings.finish)
 }
 playButton.disabled=!lengthSec();
 const rolling=playing||loading||seeking&&wasPlaying||!!finishTimer;
 if(playing&&!progressFrame)progressFrame=requestAnimationFrame(followAudio);
 if(!playing&&progressFrame){cancelAnimationFrame(progressFrame);progressFrame=0;lastFrameTime=0}
 timeline.classList.toggle('following',playing);
 if(rolling!==playButton.classList.contains('rolling')){
  playButton.classList.toggle('rolling',rolling);
  if(window.animateTransport)window.animateTransport(rolling)
 }
 playButton.dataset.tip=playButton.dataset.aria=rolling?'Pausar':'Reproducir';
 playButton.title=tr(playButton.dataset.tip);playButton.setAttribute('aria-label',playButton.title);
 $('seek').disabled=!lengthSec();clock();
 if('mediaSession'in navigator)navigator.mediaSession.playbackState=playing?'playing':'paused'
}
// Relative scrubbing. Capture the finger even if it strays outside the rail.
// A tap gives feedback and never seeks, pauses, or rebuilds the graph.
function scrub(f){
 if(!seeking){wasPlaying=playing||loading;seeking=true;halt(false)}
 seek.value=clamp(f,0,1);offset=+seek.value*lengthSec();clock()
}
function commitSeek(){
 if(!seeking)return;
 seeking=false;
 if(wasPlaying)start();else transport()
}
function moveSeek(e){
 const a=seekDrag;
 if(!a||e.pointerId!==a.id)return;
 const delta=e.clientX-a.x;
 if(!a.active&&Math.abs(delta)<1.5)return;
 if(!a.active){a.active=true;a.base=now()/a.length}
 const raw=a.base+delta/a.width;
 scrub(raw);
 // Keep the handle responsive after reversing at either hard limit.
 if(raw>1||raw<0){a.x=e.clientX;a.base=clamp(raw,0,1)}
}
function endSeek(e){
 if(!seekDrag||e.pointerId!=null&&e.pointerId!==seekDrag.id)return;
 const a=seekDrag;seekDrag=null;
 timeline.classList.remove('dragSeek');
 if(seek.hasPointerCapture(a.id))seek.releasePointerCapture(a.id);
 if(e.type==='pointercancel'&&a.active)offset=a.initial;
 commitSeek()
}
seek.addEventListener('pointerdown',e=>{
 if(seek.disabled||e.button||seekDrag||!lengthSec())return;
 e.preventDefault();
 seek.focus({preventScroll:true});
 seekDrag={x:e.clientX,id:e.pointerId,width:Math.max(1,timeline.clientWidth),length:lengthSec(),initial:now(),active:false};
 seek.setPointerCapture(e.pointerId);timeline.classList.add('dragSeek')
});
seek.addEventListener('mousedown',e=>e.preventDefault());
seek.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
seek.addEventListener('pointermove',moveSeek);
for(const type of ['pointercancel','pointerup','lostpointercapture','blur'])seek.addEventListener(type,endSeek);
window.addEventListener('blur',endSeek);
seek.oninput=()=>{if(!seekDrag)scrub(+seek.value)};
seek.onchange=()=>{if(!seekDrag)commitSeek()};
seek.addEventListener('keydown',e=>{
 if(seekDrag||!lengthSec())return;
 const steps={ArrowRight:1,ArrowLeft:-1,ArrowUp:1,ArrowDown:-1,PageUp:10,PageDown:-10};
 if(!(e.key in steps)&&e.key!=='End'&&e.key!=='Home')return;
 e.preventDefault();
 const pos=e.key==='Home'?0:e.key==='End'?1:(now()+steps[e.key]*(e.shiftKey?.1:1))/lengthSec();
 timeline.classList.add('dragSeek');scrub(pos)
});
function endKeySeek(){if(!seekDrag&&seeking){timeline.classList.remove('dragSeek');commitSeek()}}
seek.addEventListener('keyup',endKeySeek);seek.addEventListener('blur',endKeySeek);
$('loop').onclick=()=>{loop=!loop;pressed($('loop'),loop)};
playButton.onclick=()=>{if(!$('pair').hidden)stopPreview();playing||loading?halt(false):start()};
$('stop').onclick=()=>{
 wasPlaying=seeking=false;endSeek({});timeline.classList.remove('dragSeek');
 halt();stopPreview()
};
document.onkeydown=e=>{
 const key=e.key.toLowerCase();
 if($('modal').open||e.target.isContentEditable||e.target.matches('textarea,input:not([type=range]),select'))return;
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&(key==='z'||key==='y')){
  e.preventDefault();$(key==='y'||e.shiftKey?'redo':'undo').click()
 }else if(e.code==='Space'&&!e.repeat&&!e.target.matches('button,input')){e.preventDefault();playButton.click()}
};
if('mediaSession'in navigator)try{for(let [a,b] of Object.entries({play:()=>start(),pause:()=>halt(false),stop:()=>halt()}))navigator.mediaSession.setActionHandler(a,b)}catch{}
// The two output strips coast to zero. Never change the samples or the
// integrated LUFS / peak measurements to simulate the visual release.
let displayedPeaks=[-60,-60],decayFrame=0;
function paintStrips(levels){
 const [p,w]=sizeCanvas($('vu'));
 for(let ch=0;ch<2;ch++)for(let x=0;x<w;x+=4){
  const t=x/w*60-60;
  p.fillStyle=t<levels[ch]?t>-3?'#ff7053':t>-12?'#f8cb69':'#21b871':ink('#17233726','#e2e8fc28');
  p.fillRect(x,1+10*ch,3,7)
 }
}
function drainStrips(){
 if(decayFrame||displayedPeaks.every(v=>v<=-60))return;
 const from=displayedPeaks.slice(),began=performance.now();
 function tick(t){
  decayFrame=0;
  if(playing)return;
  const q=clamp((t-began)/1000,0,1),k=(1-q)*(1-.25*q);
  displayedPeaks=from.map(x=>-60+(x+60)*k);
  paintStrips(displayedPeaks);
  if(q<1)decayFrame=requestAnimationFrame(tick)
 }
 decayFrame=requestAnimationFrame(tick)
}
function meters(){
 const m=playing?meterValues():[],peak=Math.max(-200,...m);
 if(playing){
  if(decayFrame){cancelAnimationFrame(decayFrame);decayFrame=0}
  displayedPeaks=[0,1].map(i=>clamp(m[i]??-60,-60,0))
 }
 paintStrips(displayedPeaks);
 $('peak').textContent=(peak<=-100?'−∞':peak.toFixed(1))+' dBFS';$('peak').style.color=peak>=0?'#ff7459':'';
 document.querySelectorAll('.meterRow').forEach((el,i)=>{const v=m[i]??-200;el.children[1].value=v;el.lastChild.textContent=v<-99?'−∞':v.toFixed(1)})
}
setInterval(()=>{if(playing){if(now()>=lengthSec())finishPlayback();else clock()}if(playing||$('modal').open||$('peak').textContent!=='−∞ dBFS')meters()},65);
function populateModes(){
 $('mode').innerHTML='<option value="bin">Binaural · KEMAR</option><option value="st">Estéreo</option><optgroup label="Audífonos">'+Object.keys(layouts).map(n=>'<option value="v'+n+'">'+n+' virtual</option>').join('')+'</optgroup><optgroup label="Salidas físicas">'+Object.keys(layouts).map(n=>'<option value="d'+n+'">'+n+' '+tr('discreto')+'</option>').join('')+'</optgroup><optgroup label="Referencias externas"><option value="dolby">Dolby · WAV</option><option value="apple">Apple · WAV</option></optgroup>';
 $('mode').value=mode
}
$('mode').onchange=e=>{let v=e.target.value;if(v==='apple'&&!refA||v==='dolby'&&!refD){e.target.value=mode;references(v)}else setMode(v)};
function references(target){
 modal('Referencias externas','<p>Importa renders estéreo del mismo proyecto, con el mismo inicio. Al cambiar de monitor se conserva el tiempo. Estos archivos se reproducen tal cual con el nivel máster, sin volver a espacializarlos.</p>'+['dolby','apple'].map(n=>'<label>'+(n==='dolby'?'Dolby Renderer':'Apple Renderer')+'<br><input type="file" accept=".wav,audio/wav" id="ref'+n+'"></label><span id="name'+n+'"></span>').join('')+'<p>Los motores de Dolby y Apple no están integrados. El botón de audífonos permite cambiar las referencias.</p>');
 for(let n of ['dolby','apple']){
 $('name'+n).textContent=(n==='apple'?refA:refD)?.name||'Sin archivo';
 $('ref'+n).onchange=async e=>{try{let f=await readFile(e.target.files[0],true);if(n==='apple')refA=f;else refD=f;$('name'+n).textContent=f.name;if(target===n||mode===n){setMode(n);Windows.dismiss()}}catch(e){$('name'+n).textContent=tr(e.message)}}
 }
}
$('refs').onclick=()=>references();
function page(pair){
 $('pair').hidden=!pair;$('room').hidden=pair;$('roomTab').classList.toggle('active',!pair);$('pairTab').classList.toggle('active',pair);
 if(pair){halt(false);drawPair()}else{stopPreview();drawWaves();draw()}
}
$('roomTab').onclick=()=>page(false);$('pairTab').onclick=()=>page(true);
function insertTracks(list){
 if(!list.length)return;if(!isDemo&&list.length+stems.length>72){toast('Máximo de 72 pistas por sesión.');return}halt();page(false);
 remember();if(isDemo){stems=[];isDemo=false}
 resetMeter();stems.push(...list);selected=new Set([list[0]]);$('showInspect').hidden=true;
 if(innerWidth<960)$('panel').hidden=true;
 if(['apple','dolby'].includes(mode))setMode('bin');
 refresh()
}
async function addFiles(files){
 if(!files.length||$('add').disabled)return;
 const available=72-(isDemo?0:stems.length);if(files.length>available){toast('Máximo de 72 pistas por sesión.');return}
 let done=[],errs=[];$('add2').disabled=$('add').disabled=true;
 for(let f of files){try{toast('WAV '+(done.length+errs.length+1)+' / '+files.length+' · '+f.name);done.push(track(await openPCM(f)))}catch(e){errs.push(f.name+' · '+tr(e.message))}}
 insertTracks(done);$('add2').disabled=$('add').disabled=false;toast(done.length+' '+tr('pistas importadas')+(errs.length?' · '+errs.join(' / '):''))
}
$('add').onclick=$('add2').onclick=()=>$('files').click();
$('files').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
document.ondragover=e=>e.preventDefault();document.ondrop=e=>{e.preventDefault();if(!$('modal').open)addFiles([...e.dataTransfer.files])};
$('session').onclick=()=>{
 modal(tr('Sesión')+(isDemo?' · Demo':''),'<p>'+(isDemo?'La primera importación sustituye las pistas de demostración.':'Las pistas se conservan mientras la página siga abierta.')+'</p><button id="all">Seleccionar todas</button><button id="restore">Restablecer ajustes</button><button id="empty">Vaciar sesión</button><button id="demo">Cargar demo</button><button id="elevationTest">Prueba de elevación</button><button id="levelMenu">Nivel máster y medidores</button><button id="guide">Guía del mezclador</button>');
 $('all').onclick=()=>{Windows.dismiss();multi=true;pressed($('multi'),true);selected=new Set(stems);$('showInspect').hidden=true;refresh()};
 $('restore').onclick=()=>{Windows.dismiss();remember();for(let s of stems)Object.assign(s,defaults);updateMix();refresh()};
 $('empty').onclick=()=>{confirmClear([...stems])};
 $('demo').onclick=()=>{if(!stems.length||isDemo||confirm(tr('¿Sustituir la sesión actual por la demo?'))){Windows.dismiss();demo()}};
 $('levelMenu').onclick=()=>{Windows.dismiss();$('levels').click()};
 $('elevationTest').onclick=()=>{testHeight()};
 $('guide').onclick=()=>{$('help').click()}
};
$('help').onclick=()=>modal('Dolby Renderer by astravox · 1.8','<b>Sesión local</b><p>La primera importación sustituye la demo. Guarda tus ajustes antes de recargar. El audio se procesa en este dispositivo.</p><b>Posición y selección</b><p>Arrastra una esfera sobre el plano horizontal. Usa la vista frontal para moverla verticalmente o pulsa Mayús al arrastrar. Pellizca para acercar. Toca el fondo para deseleccionar. El cuadrado punteado activa la selección múltiple. Puedes escribir valores exactos.</p><b>Audífonos</b><p>La elevación gráfica es lineal e independiente de la distancia horizontal. A ±90° la dirección sonora se centra. Por debajo de −40° las respuestas son estimadas. Usa Estéreo para comparar sin HRTF. El icono de audífonos abre los renders externos.</p><p>HRTF © 1994 MIT Media Laboratory, Bill Gardner y Keith Martin. Filtros derivados de KEMAR. La escucha en segundo plano depende de iPadOS.</p>',true);
function demo(){
 halt();if(typeof resetMeter==='function'&&window.meterReady){resetMeter();monitorNames=['L','R'];meterChannels()}mode='bin';populateModes();isDemo=true;masterDb=-3;historyStack=[];redoStack=[];
 const rate=48000,duration=16,len=rate*duration;
 const settings=[['Piano eléctrico',-19,30,11,40,2],['Bajo',-58,-34,7,0,1],['Batería',78,46,12,0,1],['Sintetizador',-126,47,12,36,2],['Percusión',63,-25,10,0,1]];
 stems=settings.map(([name,az,el,d,width,n])=>track({name,audio:new AudioBuffer({length:len,numberOfChannels:n,sampleRate:rate}),rate,bits:32},{az,el,d,width}));
 let a=stems.map(s=>sides(s).map((_,i)=>s.audio.getChannelData(i)));
 let seed=843;const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
 const chords=[[50,54,57,61,64],[47,50,54,57,61],[43,47,50,54,57],[45,49,52,54,59]];
 for(let bar=0;bar<8;bar++){
 let chord=chords[bar%4],freq=n=>2*pi*440*2**((n-69)/12);
 for(let [beat,n] of [[0,chord[0]-12],[.75,chord[0]],[1.25,chord[0]-12]]){
 const f=freq(n);for(let j=0;j<rate*.7;j++){let t=j/rate;a[1][0][bar*rate*2+beat*rate+j]=.27*(Math.sin(f*t)+.25*Math.sin(f*t*2))*Math.min(1,t*100)*Math.exp(-4*t)*Math.min(1,(.7-t)*25)}
 }
 for(let k=0;k<5;k++)for(let c=0;c<2;c++){
 let f=freq(chord[k]+12),v=f*(1+(c?1:-1)*.0016),off=bar*rate*2+Math.round((k*.016+.012*c)*rate);
 for(let j=0;j<rate*2.8&&off+j<len;j++){let t=j/rate;
 a[0][c][off+j]+=.118*Math.sin(v*t+.83*Math.sin(f*t*2)*Math.exp(-5*t))*Math.min(1,t*175)*Math.exp(-2.34*t);
 a[3][c][off+j]+=.086*(Math.sin(.5*v*t)+.32*Math.sin(v*t))*Math.sin(t*pi/2.8)**2}
 }
 for(let k=0;k<8;k++){let off=(2*bar+k*.25)*rate,prev=0;
 for(let j=0;j<rate*.38;j++){let t=j/rate,r=noise(),hp=r-prev;prev=r;
 if(k%4===0||k===3)a[2][0][off+j]+=.56*Math.sin(2*pi*(51*t+1.9*(1-Math.exp(-50*t))))*Math.exp(-13*t);
 if(k%4===2)a[2][0][off+j]+=(r*.21+Math.sin(1220*t)*.19)*Math.exp(-23*t);
 a[4][0][off+j]+=(k%2?.124:.06)*hp*Math.exp(-(k===7?21:60)*t)
 }}
 }
 for(let data of a.flat())for(let j=0;j<rate*.04;j++)data[len-j-1]*=j/(rate*.04);
 multi=false;pressed($('multi'),false);selected=new Set([stems[0]]);$('panel').hidden=innerWidth<960;$('showInspect').hidden=innerWidth>=960;refresh();
}
function testHeight(){
 halt(false);stopPreview();
 const angles=[-90,-60,-40,-31,-30,-29,0,29,30,31,40,60,90];
 modal('Prueba de elevación','<p>Usa audífonos y empieza a bajo volumen. Cada botón reproduce el mismo pulso de ruido filtrado con KEMAR. Compara −29°, −30° y −31° y luego los dos extremos.</p><label>Azimut de prueba <output id="testAzValue">0°</output><input type="range" min="-180" max="180" step="1" value="0" id="testAz"></label><div id="angles">'+angles.map(a=>'<button data-angle="'+a+'">'+(a>0?'+':'')+a+'°</button>').join('')+'</div><p id="testInfo">Los cambios de esta prueba no modifican la mezcla.</p>');
 let src,slider=$('testAz');slider.style.setProperty('--v','50%');
 slider.oninput=()=>{$('testAzValue').textContent=slider.value+'°';slider.style.setProperty('--v',(+slider.value+180)/3.6+'%')};
 const ac=context(),buf=ac.createBuffer(1,Math.floor(ac.sampleRate*1.3),ac.sampleRate),x=buf.getChannelData(0);
 let rand=824,low=0;for(let j=0;j<x.length;j++){
 let u=(rand=Math.imul(rand,1664525)+1013904223>>>0)/2147483648-1;
 low=.96*low+.04*u;x[j]=(.048*u+.135*low)*Math.min(1,j/900,(x.length-j)/1500)
 }
 const stop=()=>{if(src)try{src.stop()}catch{}};
 $('modal').addEventListener('close',stop,{once:true});
 document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=async()=>{
 try{
 await ac.resume();await loadBank;if(!b.isConnected||!$('modal').open)return;
 stop();if(ac.destination.channelCount!==2)ac.destination.channelCount=2;
 const az=+slider.value,el=+b.dataset.angle;
 src=ac.createBufferSource();src.buffer=buf;let f=bFilter(ac,az,el),gain=ac.createGain();gain.gain.value=amp(Math.min(0,masterDb));src.connect(f);f.connect(gain);gain.connect(ac.destination);src.start();
 document.querySelectorAll('[data-angle]').forEach(k=>pressed(k,k===b));
 $('testInfo').textContent=tr('Azimut')+' '+az+'° · '+tr('Elevación')+' '+el+'°'+(el<-40?' · '+tr('respuesta estimada'):'')
 }catch(e){$('testInfo').textContent=tr(e.message)}
 })
}
