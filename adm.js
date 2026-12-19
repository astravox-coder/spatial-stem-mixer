'use strict';
// 7.1.2 in room-centric order. Positive X is listener right, positive Y is front.
const bed=[
 ['Left','L',-1,1,0],['Right','R',1,1,0],['Center','C',0,1,0],['LFE','LFE',-1,1,-1],
 ['LeftSideSurround','Lss',-1,0,0],['RightSideSurround','Rss',1,0,0],
 ['LeftRearSurround','Lrs',-1,-1,0],['RightRearSurround','Rrs',1,-1,0],
 ['LeftTopSurround','Lts',-1,0,1],['RightTopSurround','Rts',1,0,1]
];
const admOptions={fps:2,downmix:1,warp:0,bedMode:3};
function admTime(samples,rate){
 const units=Math.round(samples*1e5/rate), seconds=Math.floor(units/1e5);
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(units%1e5).padStart(5,'0')
}
function objectXYZ(s,side){
 const [az,el]=direction(s,side),a=az*rad,r=radius(s.d)/5.7;
 return [r*Math.sin(a),r*Math.cos(a),Math.max(0,el/90)].map(x=>+x.toFixed(6))
}
function dbmd(channels){
 const {fps,downmix,warp,bedMode}=admOptions;
 const base=pack(96),meta=pack(248),extra=pack(142+2*channels.length);
 base.b[1]=0x47;base.b[5]=0x60;base.w(8,0x2424);
 meta.t(32,'Dolby Renderer by astravox');meta.b[96]=1;meta.b[111]=0x20|fps;
 meta.b[139]=downmix<<4;meta.b[152]=warp;
 extra.u(0,0xf8726fbd);extra.w(4,channels.length);
 for(let j=0;j<9;j++)extra.b[7+j*15]=1; // automatic trims
 channels.forEach(({s},j)=>{
   extra.b[142+j]=s?.bypass?1:0;
   extra.b[142+channels.length+j]=128|(s?s.brm:bedMode)
 });
 const bytes=[6,0,0,1];
 for(const [id,{b}] of [[7,base],[9,meta],[10,extra]]){
   bytes.push(id,b.length&255,b.length>>8,...b,(-b.reduce((n,v)=>n+v,b.length))&255)
 }
 return chunk('dbmd',Uint8Array.from([...bytes,0,0]))
}
function masterMetadata(channels,rate,frames){
 const duration=admTime(frames,rate),zero=admTime(0,rate),ids=pack(4+40*channels.length);
 ids.w(0,channels.length);ids.w(2,channels.length);
 const objects=[],packs=[],formats=[],streams=[],tracks=[],uids=[],refs=[],bedRefs=[],bedTracks=[];
 const start='start="'+zero+'" duration="'+duration+'"',pcm='formatLabel="0001" formatDefinition="PCM"';
 const type=k=>'typeLabel="'+(k?'0001':'0003')+'" typeDefinition="'+(k?'DirectSpeakers':'Objects')+'"';
 const ref=(key,id)=>'<audio'+key+'IDRef>'+id+'</audio'+key+'IDRef>';
 channels.forEach(({s,side},j)=>{
   const direct=j<10,id=hex(4097+j,4),code=(direct?'0001':'0003')+hex(4097+(direct?j:j-10),4);
   const packID=direct?'AP_00011001':'AP_'+code,uid='ATU_'+hex(1+j,8),trackID='AT_'+code+'_01',pos=4+40*j;
   const name=direct?'RoomCentric'+bed[j][0]:xmlSafe(Array.from(s.name).slice(0,56).join('')+(side<0?' L':side>0?' R':''));
   ids.w(pos,1+j);ids.t(pos+2,uid);ids.t(pos+14,trackID);ids.t(pos+28,packID);
   const trackRef='<audioTrackUIDRef>'+uid+'</audioTrackUIDRef>',chRef=ref('ChannelFormat','AC_'+code),packRef=ref('PackFormat',packID);
   if(direct){bedRefs.push(chRef);bedTracks.push(trackRef)}
   else{
     refs.push(ref('Object','AO_'+id));
     objects.push(`<audioObject audioObjectID="AO_${id}" audioObjectName="${name}" ${start}>${packRef}${trackRef}</audioObject>`);
     packs.push(`<audioPackFormat audioPackFormatID="${packID}" audioPackFormatName="${name}" ${type(false)}>${chRef}</audioPackFormat>`)
   }
   const xyz=direct?bed[j].slice(2):objectXYZ(s,side);
   const positions=xyz.map((v,i)=>`<position coordinate="${'XYZ'[i]}">${v}</position>`).join('');
   const size=(s?.size||0)/100;
   const extent=direct?'':`<width>${size}</width><height>${size}</height><depth>${size}</depth>`;
   formats.push(`<audioChannelFormat audioChannelFormatID="AC_${code}" audioChannelFormatName="${name}" ${type(direct)}><audioBlockFormat audioBlockFormatID="AB_${code}_00000001"${direct?'':' rtime="'+zero+'" duration="'+duration+'"'}>${direct?'<speakerLabel>RC_'+bed[j][1]+'</speakerLabel>':''}<cartesian>1</cartesian>${positions}${extent}</audioBlockFormat></audioChannelFormat>`);
   streams.push(`<audioStreamFormat audioStreamFormatID="AS_${code}" audioStreamFormatName="PCM_${name}" ${pcm}>${chRef}${packRef}${ref('TrackFormat',trackID)}</audioStreamFormat>`);
   tracks.push(`<audioTrackFormat audioTrackFormatID="${trackID}" audioTrackFormatName="PCM_${name}" ${pcm}>${ref('StreamFormat','AS_'+code)}</audioTrackFormat>`);
   uids.push(`<audioTrackUID UID="${uid}" sampleRate="${rate}" bitDepth="24">${ref('TrackFormat',trackID)}${packRef}</audioTrackUID>`)
 });
 objects.unshift(`<audioObject audioObjectID="AO_1001" audioObjectName="Bed 7.1.2" ${start}>${ref('PackFormat','AP_00011001')}${bedTracks.join('')}</audioObject>`);
 packs.unshift(`<audioPackFormat audioPackFormatID="AP_00011001" audioPackFormatName="Bed 7.1.2" ${type(true)}>${bedRefs.join('')}</audioPackFormat>`);
 const xml=`<?xml version="1.0" encoding="UTF-8"?><ebuCoreMain xmlns="urn:ebu:metadata-schema:ebuCore_2017"><coreMetadata><format><audioFormatExtended>
 <audioProgramme audioProgrammeID="APR_1001" audioProgrammeName="Atmos_Master" start="${zero}" end="${duration}">${ref('Content','ACO_1001')}${refs.length?ref('Content','ACO_1002'):''}</audioProgramme>
 <audioContent audioContentID="ACO_1001" audioContentName="Bed"><dialogue mixedContentKind="0">2</dialogue>${ref('Object','AO_1001')}</audioContent>
 ${refs.length?'<audioContent audioContentID="ACO_1002" audioContentName="Objects"><dialogue mixedContentKind="0">2</dialogue>'+refs.join('')+'</audioContent>':''}
 ${[objects,packs,formats,streams,tracks,uids].flat().join('\n')}
 </audioFormatExtended></format></coreMetadata></ebuCoreMain>`;
 if(new DOMParser().parseFromString(xml,'application/xml').querySelector('parsererror'))throw Error('XML ADM inválido.');
 return [chunk('axml',textBytes(xml)),chunk('chna',ids.b),dbmd(channels)]
}
function bedWeights(s,side){
 const [az,el]=direction(s,side),a=az*rad,h=clamp(el/90,0,1)*Math.PI/2;
 const w=matrix(az,0,['L','R','C','LFE','Ls','Rs','Lrs','Rrs']).map(v=>v*Math.cos(h));
 return [...w,...stereo(az,el).map(v=>v*Math.sin(h))]
}
const modesBRM=['Off','Near','Far','Mid'];
function admSelect(id,label,labels,value,first=0){
 return '<label>'+label+'<select id="'+id+'">'+labels.map((name,i)=>'<option value="'+(i+first)+'" '+(value===i+first?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'
}
$('metadata').onclick=()=>{
 const s=current();if(!s)return;
 const group=[...selected];
 modal('Metadatos ADM',`<p>Solo para ADM BWF con cama. El monitoreo KEMAR no simula los modos binaurales Dolby.</p>
 ${admSelect('routeBed','Asignación',['Objeto','Cama 7.1.2'],+s.toBed)}
 <div id="objectOptions">${admSelect('brm','Modo binaural',modesBRM,s.brm)}
 <label>Tamaño del objeto <output id="sizeVal"></output><input type="range" min="0" max="100" value="${s.size}" id="objSize"></label>
 <label><input type="checkbox" id="bypass" ${s.bypass?'checked':''}> Ignorar ajustes de nivel de reducción</label>
 <p id="coords"></p></div><p>Al asignar a la cama se suman las señales y dejan de ser objetos independientes.</p>
 <button id="acceptMeta" class="primary">Aplicar a la selección</button>`);
 $('coords').textContent=group.length===1?sides(s).map(side=>(side===0?'':side<0?'L  ':'R  ')+objectXYZ(s,side).map((n,i)=>'XYZ'[i]+' '+n.toFixed(3)).join('   ')).join('  /  '):'';
 $('routeBed').onchange=()=>$('objectOptions').hidden=$('routeBed').value==='1';$('routeBed').onchange();
 $('objSize').oninput=()=>{$('sizeVal').textContent=$('objSize').value+' %';$('objSize').style.setProperty('--v',$('objSize').value+'%')};$('objSize').oninput();
 $('acceptMeta').onclick=()=>{
  remember();for(let item of group)Object.assign(item,{toBed:!!+$('routeBed').value,brm:+$('brm').value,bypass:$('bypass').checked,size:+$('objSize').value});
  $('modal').close();refresh()
 }
};
function masterControls(){
 const a=admOptions;
 return '<div id="masterOptions">'+admSelect('fps','Frecuencia de fotogramas',['23.976','24','25','29.97 DF','29.97 NDF','30'],a.fps,1)+
 admSelect('bedMode','Modo binaural de la cama',modesBRM,a.bedMode)+
 admSelect('downmix','5.1 → 2.0',['Auto','Lo/Ro','Lt/Rt · Pro Logic','Lt/Rt · Pro Logic II','Direct stereo'],a.downmix)+
 admSelect('warp','5.1 / 5.1.x',['Direct','Direct + Room Balance','Pro Logic IIx','Lo/Ro'],a.warp)+
 '</div><p id="capacity"></p><button id="assignBed" hidden>Asignar las últimas pistas a la cama</button>'
}
