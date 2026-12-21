'use strict';
let meterModule,meterWorker,measurement={},monitorNames=['L','R'],meterPaused=false;
async function connectMeter(ac,graph,profile){
 if(!ac.audioWorklet)return;
 try{
  await (meterModule??=ac.audioWorklet.addModule('./tap.js'));
  if(graph!==currentMix)return;
  meterWorker??=new Worker('loudness.js',{type:'module'});
  meterWorker.onmessage=e=>{measurement=e.data;paintReadout()};
  meterWorker.onerror=()=>{meterWorker.terminate();meterWorker=null;toast('Medición de sonoridad no disponible.')};
  const names=layouts[profile.slice(1)]||['L','R'],ch=new MessageChannel();
  const tap=new AudioWorkletNode(ac,'spatial-tap',{numberOfInputs:1,numberOfOutputs:0,channelCountMode:'explicit',channelCount:names.length,channelInterpretation:'discrete',processorOptions:{n:names.length}});
  graph.tapSource.connect(tap);
  graph.disconnectTap=()=>{try{graph.tapSource.disconnect(tap);tap.port.close()}catch{}};
  graph.initTap=when=>tap.port.postMessage({link:ch.port1,start:Math.round(when*ac.sampleRate)},[ch.port1]);
  meterWorker.postMessage({link:ch.port2,names,rate:ac.sampleRate,paused:meterPaused,clear:monitorNames.join()!==names.join()},[ch.port2]);
  if(names.join()!==monitorNames.join()){monitorNames=names;measurement={};meterChannels()}
 }catch(e){console.warn(e.message)}
}
const desk=$('meterDesk');
const buttonsMeter=document.querySelectorAll('[data-listen]');
for(const btn of buttonsMeter)btn.onclick=()=>{if(mode!==btn.dataset.listen)setMode(btn.dataset.listen)};
function meterChannels(){
 for(const btn of buttonsMeter)pressed(btn,btn.dataset.listen===mode);
 $('strips').innerHTML=monitorNames.map(n=>'<div><span><i></i></span><small>'+n+'</small></div>').join('');
 $('meterMode').textContent=layouts[mode.slice(1)]?mode.slice(1):mode==='bin'?'Binaural':'Stereo';
}
function paintReadout(){
 if(desk.hidden)return;
 const m=measurement;
 for(let k of ['m','s','i','lra','tp','dialogue','percent']){
  const v=m[k];$('lu-'+k).textContent=Number.isFinite(v)?v.toFixed(1)+(k==='percent'?' %':''):'—'
 }
 $('lu-tp').style.color=m.tp>0?'#ff9486':'';
 document.querySelectorAll('#strips i').forEach((el,i)=>el.style.height=clamp(100+(playing?(m.levels?.[i]??-60):-60)*100/60,0,100)+'%');
 for(const k of ['m','s'])$(k+'Bar').style.height=clamp(100+(Number.isFinite(m[k])?m[k]:-60)*100/60,0,100)+'%';
 $('meterTime').textContent=formatTime((m.ticks||0)/10)
}
function resetMeter(){measurement={};meterWorker?.postMessage({reset:true});paintReadout()}
$('meterReset').onclick=resetMeter;
$('meterPause').onclick=()=>{meterPaused=!meterPaused;pressed($('meterPause'),meterPaused);$('meterPause').innerHTML=icon(meterPaused?'play':'pause');meterWorker?.postMessage({paused:meterPaused})};
$('levels').onclick=()=>{
 desk.hidden=!desk.hidden;if(desk.hidden)return;
 monitorNames=layouts[mode.slice(1)]||['L','R'];meterChannels();paintReadout();
 $('gain').value=masterDb;$('gain').oninput()
};
$('meterClose').onclick=()=>{
 desk.hidden=true;
 if(desk.contains(document.activeElement))$('levels').focus({preventScroll:true})
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!desk.hidden&&!$('modal').open&&$('glassPanel').hidden&&
    !e.target.closest('select')&&!e.defaultPrevented)$('meterClose').click()
});
groupInput($('gain'));
$('gain').oninput=()=>{
 const control=$('gain');masterDb=+control.value;control.style.setProperty('--v',(masterDb+48)/54*100+'%');
 $('gainVal').textContent=masterDb.toFixed(1)+' dB';
 if(currentMix){ramp(currentMix.sum.gain,amp(masterDb),ctx);if(currentMix.tapSource!==currentMix.sum)ramp(currentMix.tapSource.gain,amp(masterDb),ctx)}
};
window.meterReady=true;
