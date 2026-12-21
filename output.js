'use strict';
function textBytes(s){return new TextEncoder().encode(s)}
function pack(n){let b=new Uint8Array(n),v=new DataView(b.buffer);
 return {b,w:(i,x)=>v.setUint16(i,x,true),u:(i,x)=>v.setUint32(i,x,true),t:(i,s)=>b.set(textBytes(s),i),q:(i,x)=>{v.setUint32(i,x,true);v.setUint32(i+4,Math.floor(x/4294967296),true)}}}
function chunk(tag,body){const {b,t,u}=pack(8+body.length+(body.length%2));t(0,tag);u(4,body.length);b.set(body,8);return b}
function xmlSafe(s){return s.replace(/[\x00-\x1f]/g,' ').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
const hex=(n,k)=>n.toString(16).toUpperCase().padStart(k,'0');
function admMetadata(channels,rate){
 let names=['audioObject','audioPackFormat','audioChannelFormat','audioStreamFormat','audioTrackFormat','audioTrackUID'],groups=names.map(()=>''),refs='';
 const ids=pack(4+channels.length*40);ids.w(0,channels.length);ids.w(2,channels.length);
 channels.forEach(({s,side},j)=>{
 const idx=hex(4097+j,4),code='0003'+idx,uid='ATU_'+hex(j+1,8),name=xmlSafe(s.name+(side<0?' L':side>0?' R':'')),off=4+40*j;
 ids.w(off,j+1);ids.t(off+2,uid);ids.t(off+14,'AT_'+code+'_01');ids.t(off+28,'AP_'+code);
 let [az,el]=direction(s,side);if(s.d===0&&el===0||Math.abs(el)===90)az=0;
 refs+='<audioObjectIDRef>AO_'+idx+'</audioObjectIDRef>';
 const attr=' typeLabel="0003" typeDefinition="Objects"',pcm=' formatLabel="0001" formatDefinition="PCM"';
 groups[0]+='<audioObject audioObjectID="AO_'+idx+'" audioObjectName="'+name+'"><audioPackFormatIDRef>AP_'+code+'</audioPackFormatIDRef><audioTrackUIDRef>'+uid+'</audioTrackUIDRef></audioObject>';
 groups[1]+='<audioPackFormat audioPackFormatID="AP_'+code+'" audioPackFormatName="'+name+'"'+attr+'><audioChannelFormatIDRef>AC_'+code+'</audioChannelFormatIDRef></audioPackFormat>';
 groups[2]+='<audioChannelFormat audioChannelFormatID="AC_'+code+'" audioChannelFormatName="'+name+'"'+attr+'><audioBlockFormat audioBlockFormatID="AB_'+code+'_00000001"><position coordinate="azimuth">'+(-az)+'</position><position coordinate="elevation">'+el+'</position><position coordinate="distance">1.0</position></audioBlockFormat></audioChannelFormat>';
 groups[3]+='<audioStreamFormat audioStreamFormatID="AS_'+code+'" audioStreamFormatName="'+name+'"'+pcm+'><audioChannelFormatIDRef>AC_'+code+'</audioChannelFormatIDRef><audioTrackFormatIDRef>AT_'+code+'_01</audioTrackFormatIDRef></audioStreamFormat>';
 groups[4]+='<audioTrackFormat audioTrackFormatID="AT_'+code+'_01" audioTrackFormatName="'+name+'"'+pcm+'><audioStreamFormatIDRef>AS_'+code+'</audioStreamFormatIDRef></audioTrackFormat>';
 groups[5]+='<audioTrackUID UID="'+uid+'" sampleRate="'+rate+'" bitDepth="24"><audioTrackFormatIDRef>AT_'+code+'_01</audioTrackFormatIDRef><audioPackFormatIDRef>AP_'+code+'</audioPackFormatIDRef></audioTrackUID>'
 });
 const xml='<?xml version="1.0" encoding="UTF-8"?><ebuCoreMain xmlns="urn:ebu:metadata-schema:ebuCore_2017"><coreMetadata><format><audioFormatExtended version="ITU-R_BS.2076-2"><audioProgramme audioProgrammeID="APR_1001" audioProgrammeName="Dolby Renderer by astravox"><audioContentIDRef>ACO_1001</audioContentIDRef></audioProgramme><audioContent audioContentID="ACO_1001" audioContentName="Music">'+refs+'</audioContent>'+groups.join('')+'</audioFormatExtended></format></coreMetadata></ebuCoreMain>';
 return [chunk('axml',textBytes(xml)),chunk('chna',ids.b)]
}
function header(n,rate,frames,objects=null,master=false){
 const bytes=frames*n*3,large=bytes>0xfff00000,ext=n>2&&!objects;
 
 const fmt=pack(ext?40:16);fmt.w(0,ext?65534:1);fmt.w(2,n);fmt.u(4,rate);fmt.u(8,rate*3*n);fmt.w(12,n*3);fmt.w(14,24);
 if(ext){fmt.w(16,22);fmt.w(18,24);fmt.u(20,({6:0x60f,8:0x63f,10:0x2d60f,12:0x2d63f})[n]);fmt.b.set([1,0,0,0,0,0,16,0,128,0,0,170,0,56,155,113],24)}
 const hdr=pack(12),data=pack(8),ds=pack(28);
 hdr.t(0,large?(objects?'BW64':'RF64'):'RIFF');hdr.t(8,'WAVE');data.t(0,'data');data.u(4,large?0xffffffff:bytes);
 const parts=[hdr.b,chunk('fmt ',fmt.b)];
 if(objects){
 const bext=pack(602);bext.t(0,'Dolby Renderer by astravox | ADM');bext.t(256,'astravox');bext.t(320,new Date().toISOString().slice(0,10));bext.t(330,'00:00:00');
 parts.push(chunk('bext',bext.b),...(master?masterMetadata(objects,rate,frames):admMetadata(objects,rate)))
 }
 parts.push(data.b);
 const size=parts.reduce((a,b)=>a+b.length,0)-8+bytes+bytes%2+(large?36:0);
 hdr.u(4,large?0xffffffff:size);
 if(large){ds.q(0,size);ds.q(8,bytes);ds.q(16,frames);parts.splice(1,0,chunk('ds64',ds.b))}
 return parts
}
function encodePCM(arrays,n,from=0,gains=null){
 let out=new Uint8Array(n*arrays.length*3),j=0,peak=0;
 for(let i=from;i<from+n;i++)for(let c=0;c<arrays.length;c++){
 let value=(arrays[c][i]||0)*(gains?gains[c]:1);peak=Math.max(peak,Math.abs(value));
 let v=clamp(Math.round(value*8388608),-8388608,8388607);out[j++]=v;out[j++]=v>>8;out[j++]=v>>16
 }
 return {out,peak}
}
async function bounce(profile,list,progress,sink=null){
 if(!list.length)throw Error('La sesión está vacía.');
 const rate=context().sampleRate,frames=Math.max(...list.map(s=>Math.round(s.audio.duration*rate))),master=profile==='master',isAdm=master||profile==='adm';
 if(isAdm&&rate!==48000)throw Error('Este navegador no permitió iniciar la sesión ADM a 48 kHz.');
 const emitters=list.flatMap(s=>sides(s).map((side,i)=>({s,side,index:i,data:null,gain:audible(s,list)?trim(s)*amp(masterDb):0})));
 const channels=master?[...bed.map(()=>({})),...emitters.filter(ch=>!ch.s.toBed)]:emitters;
 const routed=master?emitters.filter(ch=>ch.s.toBed):[];
 for(let ch of routed)ch.weights=bedWeights(ch.s,ch.side);
 let n=isAdm?channels.length:layouts[profile.slice(1)]?.length||2;
 if(master&&n>128)throw Error('Máximo de 118 objetos. Asigna pistas a la cama 7.1.2.');if(n>144)throw Error('El límite de intercambio de esta versión es de 144 emisores.');
 let parts=header(n,rate,frames,isAdm?channels:null,master),peak=0;
 let written=parts.reduce((n,a)=>n+a.byteLength,0);if(sink)for(const p of parts)await sink.write(p);
 if(profile==='bin'&&!await loadBank)throw Error('No se pudo cargar KEMAR.');
 const sameRate=list.every(s=>s.audio.sampleRate===rate);
 const useSub=(master||profile.startsWith('d'))&&list.some(s=>s.lfe);
 const f=2*Math.PI*120/rate,ca=Math.cos(f),alpha=Math.sin(f)*Math.SQRT1_2;
 const b0=(1-ca)*.5/(1+alpha),a1=-2*ca/(1+alpha),a2=(1-alpha)/(1+alpha);
 let z1=0,z2=0;
 if(isAdm&&!sameRate)throw Error('Las fuentes de la sesión tienen frecuencias distintas.');
 const gains=channels.map(v=>v.gain);
 if(!isAdm&&profile!=='bin'&&sameRate)for(let ch of channels){
 let [az,el]=direction(ch.s,ch.side);if(!ch.s.d&&!el)az=0;
 ch.weights=(profile==='st'?stereo(az,el):matrix(az,el,layouts[profile.slice(1)])).map(v=>v*ch.gain)
 }
 const binaural=profile==='bin'&&sameRate?await BatchFIR.offline(list,rate,masterDb):null;
 const size=Math.max(12000,Math.min(rate*4,Math.floor(2400000/Math.max(n,emitters.length))));
 const block=binaural?128*Math.floor(size/128):size;
 for(let pos=0;pos<frames;pos+=block){
 let count=Math.min(frames-pos,block),result;
 const lead=profile==='bin'&&!binaural?Math.min(pos,1024):0;
 const pages=await Promise.all(list.map(s=>audioPage(s.audio,pos-lead,count+lead)));
 const buffers=new Map(list.map((s,i)=>[s,pages[i]]));
 const empty=new Float32Array(0);
 for(let ch of emitters)ch.data=buffers.get(ch.s)?.getChannelData(ch.index)||empty;
 const arrays=channels.map(v=>v.data);
 if(master){
 const bus=bed.map(()=>new Float32Array(count));
 for(let {weights,gain,data} of routed)weights.forEach((v,i)=>{
 if(!v||!gain)return;
 const scale=v*gain,dst=bus[i],end=Math.min(count,data.length);
 for(let j=0;j<end;j++)dst[j]+=scale*data[j]
 });
 if(useSub){
 for(let {s,data,gain} of emitters)if(s.lfe&&gain){
 const end=Math.min(count,data.length),send=gain*amp(-10);
 for(let j=0;j<end;j++)bus[3][j]+=send*data[j]
 }
 for(let i=0;i<count;i++){const x=b0*bus[3][i],y=x+z1;z1=2*x-a1*y+z2;z2=x-a2*y;bus[3][i]=y}
 }
 result=encodePCM([...bus,...arrays.slice(10).map(a=>a)],count,0,[...bed.map(()=>1),...gains.slice(10)])
 }else if(isAdm)result=encodePCM(arrays,count,0,gains);
 else if(binaural)result=encodePCM(binaural(arrays,count),count);
 else if(profile==='bin'||!sameRate){
 const ac=new OfflineAudioContext(n,count+lead,rate),graph=mixGraph(ac,list.map((s,i)=>({...s,audio:pages[i]})).filter(s=>s.audio),profile,ac.destination);
 graph.start(0,0);const rendered=await ac.startRendering();
 result=encodePCM(Array.from({length:n},(_,i)=>rendered.getChannelData(i)),count,lead);
 }else{
 const output=Array.from({length:n},()=>new Float32Array(count));
 for(let {data,weights} of channels)weights.forEach((v,i)=>{if(Math.abs(v)<1e-10)return;let dst=output[i],end=Math.min(count,data.length);for(let j=0;j<end;j++)dst[j]+=v*data[j]});
 if(useSub){
 const sub=output[3];
 for(let {data,gain,s} of channels)if(s.lfe&&gain){
 let end=Math.min(count,data.length),send=gain*amp(-10);for(let i=0;i<end;i++)sub[i]+=data[i]*send
 }
 for(let i=0;i<count;i++){
 let x=b0*sub[i],y=x+z1;z1=2*x-a1*y+z2;z2=x-a2*y;sub[i]=y
 }
 }
 result=encodePCM(output,count)
 }
 peak=Math.max(peak,result.peak);written+=result.out.length;if(sink)await sink.write(result.out);else parts.push(new Blob([result.out]));
 if(!progress((pos+count)/frames))return;
 await new Promise(r=>setTimeout(r,0))
 }
 if(n*frames%2){written++;if(sink)await sink.write(new Uint8Array(1));else parts.push(new Uint8Array(1))}
 if(sink)return {blob:{size:written},peak};
 return {blob:new Blob(parts,{type:'audio/wav'}),peak}
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000)}
function snapshot(){return {version:'1.6.0-pre1',admOptions,masterDb,tracks:stems.map(s=>({name:s.name,channels:s.n,duration:s.audio.duration,...Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]]))}))}}
function saveSettings(){download(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),'Dolby-Renderer-Session.json')}
async function readSettings(file){
 try{
 const data=JSON.parse(await file.text()),pending=[...stems],edits=[];
 if(!Number.isFinite(data.masterDb)||!Array.isArray(data.tracks)||data.tracks.length!==stems.length)throw Error();
 for(let t of data.tracks){let i=pending.findIndex(s=>s.name===t.name&&s.n===t.channels&&Math.abs(s.audio.duration-t.duration)<.05);
 if(i<0)throw Error();const v={mute:t.mute===true,solo:t.solo===true,lfe:t.lfe===true,brm:[0,1,2,3].includes(t.brm)?t.brm:3,bypass:!!t.bypass,toBed:!!t.toBed,size:clamp(+t.size||0,0,100)};
 for(let [key,,lo,hi] of controls){if(!Number.isFinite(t[key]))throw Error();v[key]=clamp(t[key],lo,hi)}
 edits.push([pending.splice(i,1)[0],v])
 }
 halt();remember();
 if(data.admOptions)for(const [k,set] of Object.entries({fps:[1,2,3,4,5,6],downmix:[0,1,2,3,4],warp:[0,1,2,3],bedMode:[0,1,2,3]}))if(set.includes(data.admOptions[k]))admOptions[k]=data.admOptions[k];
 for(let [s,v] of edits)Object.assign(s,v);masterDb=clamp(data.masterDb,-48,6);$('gain').value=masterDb;$('gain').oninput();refresh();Windows.dismiss();toast('Ajustes restaurados')
 }catch{toast('Importa primero los mismos WAV de la sesión guardada.')}
}
function showExport(){
 const opts=[['bin','Binaural KEMAR'],['st','Estéreo'],...Object.keys(layouts).map(n=>['d'+n,'PCM '+n]),['adm','ADM · BWF / BW64'],['master','ADM BWF · Atmos 7.1.2 + Objects (β)']];
 modal('Exportar sesión','<label for="format">Formato de salida</label><select id="format">'+opts.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select><p id="describe"></p>'+masterControls()+'<p id="details"></p><label id="streamLabel" hidden><input type="checkbox" id="streamSave"> Escribir directamente en disco</label><button id="build" class="primary">Renderizar WAV</button><hr><button id="saveSet">Guardar ajustes JSON</button><button id="loadSet">Abrir ajustes JSON</button><input hidden type="file" id="setFile" accept=".json"><p>El JSON guarda posiciones y niveles. Para restaurarlo, importa primero los mismos archivos de audio.</p>');
 let type=$('format');type.value='master';
 $('streamLabel').hidden=!window.showSaveFilePicker;
 for(let k of Object.keys(admOptions))$(k).onchange=()=>admOptions[k]=+$(k).value;
 type.onchange=()=>{
 const v=type.value,L=layouts[v.slice(1)],master=v==='master',n=master?10+stems.reduce((a,s)=>a+(s.toBed?0:s.n),0):L?.length||(v==='adm'?stems.reduce((a,s)=>a+s.n,0):2);
 const opening=master&&$('masterOptions').hidden;
 $('masterOptions').hidden=$('capacity').hidden=!master;
 if(opening&&$('modal').open)Windows.reveal($('masterOptions'));
 $('assignBed').hidden=!master||n<=128;
 $('build').disabled=master&&n>128;
 $('capacity').textContent=(n-10)+' / 118 '+tr('objetos')+' · '+stems.filter(s=>s.toBed).length+' '+tr('pistas en la cama')+(n>128?' · '+tr('Exceso de objetos'):'');
 $('capacity').style.color=n>128?'#be203c':'';
 $('assignBed').onclick=()=>{
  let count=n;remember();
  for(const s of [...stems].reverse())if(count>128&&!s.toBed){s.toBed=true;count-=s.n}
  refresh();type.onchange()
 };
 $('describe').textContent=master?tr('Cama 7.1.2 y objetos estáticos. Incluye axml, chna y dbmd. Las elevaciones negativas se ajustan a 0°. Sin validación oficial Dolby.'):v==='adm'?tr('ADM polar para EBU. Un objeto por emisor, sin cama ni LFE.'):L?tr('Orden WAV')+' · '+L.join(', ')+'. LFE −10 dB / 120 Hz.':v==='bin'?tr('Render binaural con filtros KEMAR.'):tr('Paneo de potencia constante sin HRTF.');
 const size=3*n*context().sampleRate*Math.max(...stems.map(s=>s.audio.duration))/1e6;
 $('streamSave').checked=!!window.showSaveFilePicker&&size>400;
 $('details').textContent=n+' '+tr('canales')+' · '+context().sampleRate/1000+' kHz · 24 bits · '+size.toFixed(1)+' MB. '+tr('Se aplican máster, distancia, silencios y solos. Sin referencias externas.')
 };type.onchange();
 $('saveSet').onclick=saveSettings;$('loadSet').onclick=()=>$('setFile').click();$('setFile').onchange=e=>readSettings(e.target.files[0]);
 $('build').onclick=async()=>{
 halt(false);stopPreview();let val=type.value,sink;
 if($('streamSave').checked){
 try{const file=await window.showSaveFilePicker({suggestedName:'Dolby-Renderer-'+val+'.wav'});sink=await file.createWritable()}
 catch(e){if(e.name!=='AbortError')$('details').textContent=e.message;return}
 }
 $('content').innerHTML='<p>Renderizando en este dispositivo…</p><progress max="1" value="0" id="bar"></progress><button id="cancel">Cancelar</button>';
 let bar=$('bar');$('cancel').onclick=()=>Windows.dismiss();
 try{
 const result=await bounce(val,stems.map(s=>({...s})),p=>{bar.value=p;return $('modal').open&&!$('modal').hasAttribute('data-leaving')&&bar.isConnected},sink);
 if(!result||!bar.isConnected){await sink?.abort();return}await sink?.close();
 let {peak,blob}=result;
 $('content').innerHTML='<b>'+tr('Render terminado')+' · '+(blob.size/1e6).toFixed(2)+' MB</b><p>'+tr('Pico de muestra')+' '+(peak===0?'−∞':db(peak).toFixed(2))+' dBFS. '+(peak>=1?tr('Hay recorte. Reduce el máster antes de volver a exportar.'):'')+'</p><button class="primary" id="dl">Descargar WAV</button><button id="back">Volver a formatos</button>';
 $('dl').hidden=!!sink;$('dl').onclick=()=>download(blob,'Dolby-Renderer-'+val+'.wav');$('back').onclick=showExport
 }catch(e){try{await sink?.abort()}catch{}if(bar.isConnected)$('content').textContent=tr('No se pudo exportar.')+' '+tr(e.message)}
 }
}
$('export').onclick=showExport;
