'use strict';
const icons={
 menu:'M3 6h18M3 12h18M3 18h18',box:'M12 2 2.8 7v10l9.2 5 9.2-5V7L12 2Zm0 20V12M3 7l9 5 9-5',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M18 6 6 18',compare:'M3 7v10M7 4v16M11 9v6M15 6v12M19 3v18M23 9v6',out:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 multi:'M3 7v3m0 3v3m0 3v2h2m3 0h3m3 0h3m2-2v-3m0-3v-2M3 5h3m3 0h2M18 1v8m-4-4h8',
 top:'M3 3h18v18H3zM12 5v14M5 12h14',front:'M2 5h20v14H2zM5 16h14',speaker:'M5 2.5h14v19H5zM15.5 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M13 7a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',dots:'M5 12h.1m6.9 0h.1m6.9 0h.1',drag:'M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1',
 reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 .8 7',undo:'m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-3',
 sliders:'M2 6h4m4 0h12M2 12h12m4 0h4M2 18h5m4 0h11M6 4h4v4H6zM14 10h4v4h-4zM7 16h4v4H7z',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
 stop:'M6 6h12v12H6z',play:'M7 4v16l13-8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',loop:'M5 16H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h14l-3-3m3 3-3 3m4-1h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6l3-3m-3 3 3 3',
 phones:'M3 15v-3a9 9 0 1 1 18 0v3M3 14a2 2 0 0 1 2-2h2v9H5a2 2 0 0 1-2-2zM21 14a2 2 0 0 0-2-2h-2v9h2a2 2 0 0 0 2-2z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2M12 17h.1',
 down:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',mono:'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0',stereo:'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M22 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0'
};
function icon(n,size=19){return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" stroke="currentColor" fill="'+(['play','pause','stop'].includes(n)?'currentColor':'none')+'" stroke-width="'+(['drag','dots'].includes(n)?3.1:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>{if(b.textContent)b.classList.add('hasText');b.insertAdjacentHTML('afterbegin',icon(b.dataset.i));if(b.title)b.setAttribute('aria-label',b.title)});
let selected=new Set(),multi=false,historyStack=[],isDemo=true,toastTimeout,folded=false;
const current=()=>[...selected].at(-1),colors=['#ff8c56','#67c6ec','#b7a3ff','#7bdaba','#f3c271','#ed89ac'];
function pressed(b,on){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').hidden=true,4400)}
function modal(t,html){$('title').textContent=t;$('content').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
$('dismiss').onclick=()=>$('modal').close();
function formatTime(t,ms=false){const i=Math.floor(t*100+.0001),n=x=>String(x).padStart(2,'0');return n(Math.floor(i/6000))+':'+n(Math.floor(i/100)%60)+(ms?'.'+n(i%100):'')}
function choose(s){
 if(!s||!multi)selected.clear();
 if(s){if(selected.has(s))selected.delete(s);else selected.add(s)}
 if(s&&innerWidth<=720&&!multi)$('panel').hidden=true;
 $('showInspect').hidden=!(innerWidth<=720&&multi&&!$('panel').hidden);refresh()
}
function remember(){historyStack.push(stems.map(s=>[s,Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]]))]));if(historyStack.length>50)historyStack.shift();$('undo').disabled=false}
$('undo').onclick=()=>{const a=historyStack.pop();if(a){for(let [s,d] of a)Object.assign(s,d);updateMix();refresh()}};
$('multi').onclick=()=>{multi=!multi;pressed($('multi'),multi);if(!multi&&current())selected=new Set([current()]);refresh();toast(multi?'Selección múltiple activa · toca para añadir o quitar':'Selección individual')};
$('menu').onclick=()=>{if($('room').hidden)page(false);$('panel').hidden=!$('panel').hidden;if(!$('panel').hidden&&innerWidth<=720&&current())hideInspector();draw();drawWaves()};
$('close').onclick=hideInspector;
function hideInspector(){$('inspector').hidden=true;$('showInspect').hidden=!current()}
$('showInspect').onclick=()=>{$('showInspect').hidden=true;if(innerWidth<=720)$('panel').hidden=true;refresh()};
$('collapse').onclick=()=>{folded=!folded;$('inspector').classList.toggle('mini',folded);$('collapse').innerHTML=icon(folded?'plus':'minus');draw();fitInspector()};
let win=null;
$('dragbar').onpointerdown=e=>{if(e.target.closest('button'))return;const p=$('inspector');win={x:e.clientX-p.offsetLeft,y:e.clientY-p.offsetTop};$('dragbar').setPointerCapture(e.pointerId)};
$('dragbar').onpointermove=e=>{if(win)fitInspector(e.clientX-win.x,e.clientY-win.y)};
$('dragbar').onpointercancel=$('dragbar').onpointerup=()=>win=null;
function fitInspector(x,y){let v=$('inspector');if(v.hidden||x==null&&!v.style.left)return;
 v.style.left=clamp(x??v.offsetLeft,0,$('room').clientWidth-v.offsetWidth)+'px';v.style.top=clamp(y??v.offsetTop,0,$('room').clientHeight-v.offsetHeight)+'px';v.style.right='auto'}
const controls=[['az','Azimut',-180,180,1,'°'],['el','Elevación',-90,90,1,'°'],['d','Distancia',0,20,.01,' m'],['width','Anchura estéreo',0,180,1,'°'],['level','Ganancia',-60,18,.1,' dB']];
function changeValue(key,val){for(let s of selected)s[key]=val;changed()}
function buildControls(root,s){
 root.replaceChildren();
 for(let [key,label,min,max,step,unit] of controls){
 const c=document.createElement('div');c.className='ctrl';c.dataset.key=key;c.item=s;
 c.innerHTML='<label>'+label+'<span class="value"><input aria-label="'+label+' exacto" type="number" inputmode="decimal">'+unit+'</span></label><input type="range" aria-label="'+label+'">';
 let [num,r]=c.querySelectorAll('input');
 for(let a of [r,num])Object.assign(a,{min,max,step});
 const edit=v=>{if(!selected.has(s)&&s){if(multi)selected.add(s);else selected=new Set([s]);$('showInspect').hidden=true;highlightSelection()}changeValue(key,clamp(+(Math.round(v/step)*step).toFixed(2),min,max))};
 r.onpointerdown=()=>remember();r.onkeydown=e=>{if(!e.repeat)remember()};r.oninput=()=>edit(+r.value);
 num.onfocus=()=>{remember();num.select()};num.onchange=()=>{if(num.value!=='')edit(+num.value);syncControls()};num.onblur=()=>syncControls();num.onkeydown=e=>{if(e.key==='Enter')num.blur()};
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
 modal('Eliminar pistas','<p>Se quitarán '+items.length+' pistas de esta sesión. Los archivos originales se conservan.</p><button id="yes" class="primary">Eliminar</button>');
 $('yes').onclick=()=>{halt();stems=stems.filter(s=>!items.includes(s));selected.clear();historyStack=[];$('modal').close();refresh()}
}
function listTracks(){
 const list=$('tracks'),top=list.scrollTop;list.replaceChildren();$('count').textContent=stems.length+(isDemo&&stems.length?' · Demo':'');
 if(!stems.length)list.innerHTML='<p style="padding:16px">Importa stems WAV o abre la demo desde el menú de sesión.</p>';
 stems.forEach((s,i)=>{
 const row=document.createElement('div');row.className='track'+(selected.has(s)?' sel':'');
 row.innerHTML='<button class="pick"><span class="num">'+String(i+1).padStart(2,'0')+'</span><span></span>'+icon(s.n===2?'stereo':'mono',16)+'</button><div class="sub"><canvas></canvas><div class="trackTools"><button title="Silenciar">M</button><button title="Solo">S</button></div><button class="fold" title="Controles de pista">'+icon(s.open?'up':'down',15)+'</button></div>';
 const [p,m,b,f]=row.querySelectorAll('button');p.children[1].textContent=s.name;p.title=s.name;
 p.onclick=()=>choose(s);row.querySelector('canvas').onclick=()=>choose(s);
 pressed(m,s.mute);pressed(b,s.solo);m.onclick=()=>toggleMute('mute',s);b.onclick=()=>toggleMute('solo',s);
 f.onclick=()=>{s.open=!s.open;if(s.open&&!selected.has(s)){if(!multi)selected.clear();selected.add(s)}refresh()};
 if(s.open){let box=document.createElement('div');box.className='extra';buildControls(box,s);row.append(box)}
 list.append(row)
 });list.scrollTop=top;drawWaves()
}
function refresh(){listTracks();highlightSelection()}
function highlightSelection(){
 document.querySelectorAll('.track').forEach((row,i)=>row.classList.toggle('sel',selected.has(stems[i])));
 const s=current();$('inspector').hidden=!s||!$('showInspect').hidden;if(!s){$('showInspect').hidden=true;syncControls()}
 if(s){
 $('obj').textContent=selected.size>1?selected.size+' pistas':s.name;
 $('meta').textContent=selected.size>1?'Edición conjunta · valores absolutos':(s.n===1?'Mono':'Estéreo')+'  ·  '+(s.rate/1000)+' kHz  ·  '+s.bits+' bit  ·  '+formatTime(s.audio.duration);
 pressed($('lfe'),s.lfe);pressed($('mute'),s.mute);pressed($('solo'),s.solo);syncControls();fitInspector()
 }
 $('undo').disabled=!historyStack.length;$('export').disabled=!stems.length;transport();draw()
}
function peaks(audio,n=1024){
 const y=new Float32Array(n);
 for(let c=0;c<audio.numberOfChannels;c++){
 const data=audio.getChannelData(c),k=data.length/n;
 for(let i=0;i<n;i++){let p=y[i];for(let j=Math.floor(i*k);j<(i+1)*k&&j<data.length;j+=Math.max(1,Math.floor(k/240)))p=Math.max(p,Math.abs(data[j]));y[i]=p}
 }
 return y
}
function wave(c,a,color,progress=-1){
 let [p,w,h]=sizeCanvas(c);if(!w||!h)return;
 let peak=Math.max(.0001,...a);
 for(let i=0;i<w;i+=3){
 let v=Math.max(1.2,h*.46*(a[Math.floor(i/w*a.length)]/peak)**.75);
 p.fillStyle=i/w<progress?'#ff894c':color;p.fillRect(i,h/2-v,2,v*2)
 }
 if(progress>=0){p.fillStyle='#ff884d';p.fillRect(Math.min(w-2,progress*w),0,2,h)}
}
let mixPeaks=new Float32Array(1024);
function drawWaves(){
 let ref=mode==='apple'?refA:mode==='dolby'?refD:null;
 mixPeaks=new Float32Array(1024);
 document.querySelectorAll('.track canvas').forEach((c,i)=>{
 let s=stems[i];s.peaks??=peaks(s.audio);
 wave(c,s.peaks,colors[i%colors.length]);if(!ref&&audible(s))for(let j=0;j<1024;j++)mixPeaks[j]+=trim(s)*(s.peaks[Math.floor(j*lengthSec()/s.audio.duration)]||0)
 });
 if(ref)mixPeaks=ref.peaks??=peaks(ref.audio);clock()
}
function clock(){
 const t=now(),n=lengthSec(),f=n?t/n:0;
 $('clock').textContent=formatTime(t,true);$('duration').textContent='/ '+formatTime(n,true);
 if(!seeking)$('seek').value=f;wave($('wave'),mixPeaks,'#627286',f)
}
let seeking=false,wasPlaying=false;
function transport(){
 $('play').disabled=!lengthSec();$('play').innerHTML=icon(playing?'pause':'play',23);$('play').title=playing?'Pausar':'Reproducir';$('play').setAttribute('aria-label',$('play').title);
 $('seek').disabled=!lengthSec();drawWaves();
 if('mediaSession'in navigator)navigator.mediaSession.playbackState=playing?'playing':'paused'
}
$('seek').oninput=()=>{if(!seeking){wasPlaying=playing;seeking=true;halt(false)}offset=+$('seek').value*lengthSec();clock()};
$('seek').onchange=()=>{if(seeking&&wasPlaying)start();seeking=false};
$('loop').onclick=()=>{loop=!loop;pressed($('loop'),loop)};
$('play').onclick=()=>{if(!$('pair').hidden)stopPreview();playing?halt(false):start()};
$('stop').onclick=()=>{halt();stopPreview()};
document.onkeydown=e=>{if(e.code==='Space'&&!$('modal').open&&!/INPUT|SELECT|BUTTON/.test(e.target.tagName)){e.preventDefault();$('play').click()}};
if('mediaSession'in navigator)try{for(let [a,b] of Object.entries({play:()=>start(),pause:()=>halt(false),stop:()=>halt()}))navigator.mediaSession.setActionHandler(a,b)}catch{}
function meters(){
 const m=meterValues(),peak=Math.max(-200,...m),[p,w,h]=sizeCanvas($('vu'));
 for(let ch=0;ch<2;ch++)for(let x=0;x<w;x+=4){const t=x/w*60-60;p.fillStyle=t<(m[ch]??-200)?t>-3?'#ff7053':t>-12?'#f8cb69':'#80dac3':'#39424d';p.fillRect(x,1+10*ch,3,7)}
 $('peak').textContent=(peak<=-100?'−∞':peak.toFixed(1))+' dBFS';$('peak').style.color=peak>=0?'#ff7459':'';
 document.querySelectorAll('.meterRow').forEach((el,i)=>{const v=m[i]??-200;el.children[1].value=v;el.lastChild.textContent=v<-99?'−∞':v.toFixed(1)})
}
setInterval(()=>{if(playing){if(now()>=lengthSec()){halt();if(loop)start(0)}else clock()}if(playing||$('modal').open||$('peak').textContent!=='−∞ dBFS')meters()},65);
$('levels').onclick=()=>{
 let names=mode.startsWith('d')&&mode!=='dolby'?layouts[mode.slice(1)]:['L','R'];
 modal('Salida · pico de muestra',names.map(n=>'<div class="meterRow"><span>'+n+'</span><meter min="-60" max="0" value="-60"></meter><span>−∞</span></div>').join('')+'<label>Máster <output id="gainVal">'+masterDb+' dB</output><input id="gain" type="range" min="-48" max="6" step=".1" value="'+masterDb+'"></label><p>La ganancia se aplica al monitor y a la exportación. Evita llegar a 0 dBFS. Los picos no son True Peak.</p>');
 let control=$('gain');control.oninput=()=>{masterDb=+control.value;control.style.setProperty('--v',(masterDb+48)/54*100+'%');$('gainVal').textContent=masterDb+' dB';if(currentMix)ramp(currentMix.sum.gain,amp(masterDb),ctx)};control.oninput()
};
function populateModes(){
 $('mode').innerHTML='<option value="bin">Binaural · KEMAR</option><option value="st">Estéreo</option><optgroup label="Audífonos">'+Object.keys(layouts).map(n=>'<option value="v'+n+'">'+n+' virtual</option>').join('')+'</optgroup><optgroup label="Salidas físicas">'+Object.keys(layouts).map(n=>'<option value="d'+n+'">'+n+' discreto</option>').join('')+'</optgroup><optgroup label="Referencias externas"><option value="dolby">Dolby · WAV</option><option value="apple">Apple · WAV</option></optgroup>';
 $('mode').value=mode
}
$('mode').onchange=e=>{let v=e.target.value;if(v==='apple'&&!refA||v==='dolby'&&!refD){e.target.value=mode;references(v)}else setMode(v)};
function references(target){
 modal('Referencias externas','<p>Importa renders estéreo del mismo proyecto, con el mismo inicio. Al cambiar de monitor se conserva el tiempo. Estos archivos se reproducen tal cual con el nivel máster, sin volver a espacializarlos.</p>'+['dolby','apple'].map(n=>'<label>'+(n==='dolby'?'Dolby Renderer':'Apple Renderer')+'<br><input type="file" accept=".wav,audio/wav" id="ref'+n+'"></label><span id="name'+n+'"></span>').join('')+'<p>Los motores de Dolby y Apple no están integrados. El botón de audífonos permite cambiar las referencias.</p>');
 for(let n of ['dolby','apple']){
 $('name'+n).textContent=(n==='apple'?refA:refD)?.name||'Sin archivo';
 $('ref'+n).onchange=async e=>{try{let f=await readFile(e.target.files[0],true);if(n==='apple')refA=f;else refD=f;$('name'+n).textContent=f.name;if(target===n||mode===n){setMode(n);$('modal').close()}}catch(e){$('name'+n).textContent=e.message}}
 }
}
$('refs').onclick=()=>references();
function page(pair){
 $('pair').hidden=!pair;$('room').hidden=pair;$('roomTab').classList.toggle('active',!pair);$('pairTab').classList.toggle('active',pair);
 if(pair){halt(false);drawPair()}else{stopPreview();drawWaves();draw()}
}
$('roomTab').onclick=()=>page(false);$('pairTab').onclick=()=>page(true);
function insertTracks(list){
 if(!list.length)return;halt();page(false);
 if(isDemo){stems=[];isDemo=false}
 stems.push(...list);historyStack=[];selected=new Set([list[0]]);$('showInspect').hidden=true;
 if(innerWidth<=720)$('panel').hidden=true;
 if(['apple','dolby'].includes(mode))setMode('bin');
 refresh()
}
async function addFiles(files){
 if(!files.length)return;
 let done=[],errs=[];$('add').disabled=true;
 for(let f of files){try{toast('Abriendo '+f.name);done.push(track(await readFile(f)))}catch(e){errs.push(f.name+' · '+e.message)}}
 insertTracks(done);$('add').disabled=false;toast(done.length+' pistas importadas'+(errs.length?' · '+errs.join(' / '):''))
}
$('add').onclick=$('add2').onclick=()=>$('files').click();
$('files').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
document.ondragover=e=>e.preventDefault();document.ondrop=e=>{e.preventDefault();if(!$('modal').open)addFiles([...e.dataTransfer.files])};
$('session').onclick=()=>{
 modal('Sesión'+(isDemo?' · Demo':''),'<p>'+(isDemo?'La primera importación sustituye las pistas de demostración.':'Las pistas se conservan mientras la página siga abierta.')+'</p><button id="all">Seleccionar todas</button><button id="restore">Restablecer ajustes</button><button id="empty">Vaciar sesión</button><button id="demo">Cargar demo</button><button id="elevationTest">Prueba de elevación</button><button id="levelMenu">Nivel máster y medidores</button><button id="guide">Guía del mezclador</button>');
 $('all').onclick=()=>{$('modal').close();multi=true;pressed($('multi'),true);selected=new Set(stems);$('showInspect').hidden=true;refresh()};
 $('restore').onclick=()=>{$('modal').close();remember();for(let s of stems)Object.assign(s,defaults);updateMix();refresh()};
 $('empty').onclick=()=>{$('modal').close();confirmClear([...stems])};
 $('demo').onclick=()=>{if(!stems.length||isDemo||confirm('¿Sustituir la sesión actual por la demo?')){$('modal').close();demo()}};
 $('levelMenu').onclick=()=>{$('levels').click()};
 $('elevationTest').onclick=()=>{testHeight()};
 $('guide').onclick=()=>{$('help').click()}
};
$('help').onclick=()=>modal('Spatial Stem Mixer · 0.5.0','<b>Sesión local</b><p>La primera importación sustituye la demo. Guarda tus ajustes antes de recargar. El audio se procesa en este dispositivo.</p><b>Posición y selección</b><p>Arrastra una esfera sobre el plano horizontal. Usa la vista frontal para moverla verticalmente o pulsa Mayús al arrastrar. Pellizca para acercar. Toca el fondo para deseleccionar. El cuadrado punteado activa la selección múltiple. Puedes escribir valores exactos.</p><b>Audífonos</b><p>La elevación gráfica es lineal e independiente de la distancia horizontal. A ±90° la dirección sonora se centra. Por debajo de −40° las respuestas son estimadas. Usa Estéreo para comparar sin HRTF. El icono de audífonos abre los renders externos.</p><p>HRTF © 1994 MIT Media Laboratory, Bill Gardner y Keith Martin. Filtros derivados de KEMAR. La escucha en segundo plano depende de iPadOS.</p>');
function demo(){
 halt();mode='bin';populateModes();isDemo=true;masterDb=-3;historyStack=[];
 const rate=48000,duration=16,len=rate*duration;
 const settings=[['Piano eléctrico',-32,24,7,32,2],['Bajo',-6,-35,5,0,1],['Batería',76,63,11,0,1],['Sintetizador',-128,45,11,40,2],['Percusión',121,-45,10,0,1]];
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
 multi=false;pressed($('multi'),false);selected=new Set([stems[0]]);$('panel').hidden=innerWidth<960;$('showInspect').hidden=innerWidth>=800;refresh();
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
 $('testInfo').textContent='Azimut '+az+'° · elevación '+el+'°'+(el<-40?' · respuesta estimada':'')
 }catch(e){$('testInfo').textContent=e.message}
 })
}
