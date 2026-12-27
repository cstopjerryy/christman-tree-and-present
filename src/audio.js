import {POP,REVEAL} from './unbox.js';
import {volley} from './winter.js';

export function soundtrack(song,button){
 let enabled=true,context=null,blocked=false,last=-1,cycle=-1,prev=0;
 const live=new Set(),ready={},samples={},bank=JSON.parse(document.getElementById('sounds').textContent);
 const Ctx=window.AudioContext||window.webkitAudioContext;
 song.loop=true;song.volume=.61;
 function state(){
   const active=enabled&&!blocked;
   button.setAttribute('aria-pressed',String(active));
   button.title=active?'关闭声音':'开启声音';button.setAttribute('aria-label',button.title);
 }
 function load(){
   if(!Ctx||context)return;
   try{
     context=new Ctx();
     for(const [key,encoded] of Object.entries(bank)){
       const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
       samples[key]=context.decodeAudioData(bytes.buffer).then(b=>(ready[key]=b)).catch(()=>null);
     }
   }catch{}
 }
 function play(){
   if(!enabled)return;
   load();
   if(context&&context.state!=='running')context.resume().catch(()=>{});
   if(song.paused)song.play().then(()=>{blocked=false;state()}).catch(()=>{blocked=song.paused;state()});
 }
 function stop(){
   for(const src of live)src.stop();
   live.clear();
 }
 function reset(){
   prev=0;last=-1;cycle=-1;stop();song.currentTime=0;
 }
 function sound(id,level=1,pitch=1,pan=0){
   if(!enabled||!context||!samples[id]||document.hidden)return;
   function trigger(buffer){
     if(!buffer||!enabled||document.hidden)return;
     const src=context.createBufferSource(),gain=context.createGain();
     src.buffer=buffer;src.playbackRate.value=pitch;gain.gain.value=level;
     src.connect(gain);
     if(pan&&context.createStereoPanner){
       const node=context.createStereoPanner();node.pan.value=pan;gain.connect(node);node.connect(context.destination);
     }else gain.connect(context.destination);
     live.add(src);src.onended=()=>live.delete(src);src.start();
   }
   if(ready[id])trigger(ready[id]);else samples[id].then(trigger);
 }
 button.onclick=()=>{
   enabled=!enabled||blocked;
   blocked=false;
   if(enabled)play();else{song.pause();stop()}
   state();
 };
 // Retry only from a user gesture on browsers which refuse audible autoplay.
 const resume=e=>{if(!button.contains(e.target))play()};
 for(const evt of ['pointerdown','pointerup','keydown','touchend'])document.addEventListener(evt,resume,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 function tick(age,shells,sec){
   if(shells){
     const round=Math.floor(age/9.8),at=age%9.8;
     if(round!==cycle){last=-1;cycle=round}
     for(let j=0;j<volley.length;j++){
       const cue=volley[j]-.046;
       if(last<cue&&cue<=at&&at-cue<.42){
         const level=(j<2?.72:j>11?.46:.55)*(round?.56:1);
         sound('fire',level,.83+(j*13%9)*.052,j%2?.34:-.34);
         if(j===1||j===6||j===13)sound('glint',.24,1.48);
       }
     }
     last=at;
   }
   if(prev<2.52&&sec>=2.52)sound('glint',.57,.79);
   if(prev<POP-.05&&sec>=POP-.05)sound('pop',.82);
   if(prev<POP+1.35&&sec>=POP+1.35)sound('glint',.52,1.26,-.4);
   if(prev<POP+3.5&&sec>=POP+3.5)sound('glint',.47,1.09,.41);
   if(prev<REVEAL+.44&&sec>=REVEAL+.44)sound('glint',.79,.84);
   prev=sec;
 }
 state();
 return {play,reset,sound,tick};
}
