import {shadows} from './shadows.js';
import {soundtrack} from './audio.js';
import {unbox,POP,REVEAL,END} from './unbox.js';
import {gifts,shoppers} from './square.js';
import {london,texture} from './city.js';
import {winter} from './winter.js';
import {optics} from './optics.js';
import {finish} from './finish.js';
import * as T from 'three';
import {V,mesh,group,lights,star,present,bottle,rand} from './models.js';
import {pine,street} from './pine.js';
import {clamp,smooth,light,warm,spark,ice,flare,rays,petals} from './effects.js';
import {software} from './software.js';
const {sin,cos,min,max,PI,exp}=Math;
const $=id=>document.getElementById(id),stage=$('stage'),song=$('song'),city=$('city'),canvas=$('world'),ctx=$('light').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.12,180);
let renderer=null,earlyOpen=false;
const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true});
if(gl)renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
const lamp=lights(scene),tree=pine(scene),lantern=star(scene),avenue=street(scene);
const gift=present(scene),juice=bottle(scene,$('apple'));
$('apple').onload=()=>juice.children[0].material.map.needsUpdate=true;
finish(gift,scene);
const town=london(scene),parcels=gifts(scene),crowd=shoppers(scene),weather=winter(scene);
const pavement=texture('stones');
pavement.wrapS=pavement.wrapT=T.RepeatWrapping;
if(renderer)city.hidden=true;
const shadow=(parent,x,y,z,w,d,shade,add=false)=>{
 const tex=new T.CanvasTexture(shade),mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});
 const m=mesh(parent,new T.PlaneGeometry(w,d),mat,x,y,z);m.rotation.x=-PI/2;m.renderOrder=-2;return m;
};
const contact=document.createElement('canvas');contact.width=contact.height=128;
const pen=contact.getContext('2d'),s=pen.createRadialGradient(64,64,0,64,64,64);
s.addColorStop(0,'#00020b');s.addColorStop(.57,'#010410d6');s.addColorStop(1,'#01041100');pen.fillStyle=s;pen.fillRect(0,0,128,128);
const ground=shadow(scene,0,.006,0,12,10,warm,true);
const baseShadow=shadow(gift.root,0,0,0,3.8,3.6,contact);
const glow=shadow(gift.root,0,-.004,0,6,5,warm,true);
const surprise=unbox(scene,!!renderer);
const shade=renderer&&shadows(scene);
const film=renderer&&optics(renderer,scene,camera,pavement);
// Fade the fir and surrounding packages into sparks in place as the lens approaches the lid.
const dissolve={value:0};
for(const item of [tree.fir,parcels.root]){
 item.traverse(obj=>{
   const m=obj.material;
   if(!m||m.userData.fades)return;
   m.userData.fades=true;
   const prepare=m.onBeforeCompile;
   m.customProgramCacheKey=()=>'close-up';
   m.onBeforeCompile=function(s,r){
     prepare.call(this,s,r);
     s.uniforms.dissolve=dissolve;
     s.fragmentShader='uniform float dissolve;\n'+s.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `void main(){
       if(dissolve>0.){
         float spark=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
         if(spark<dissolve) discard;
       }`);
   };
 });
}
const sources=[tree.glow,avenue.glow,town.glow,parcels.glow,weather.u];
let push=0,collect=0,spin=0,grip=0,held=0;
let w,h,tall,pixel,quality=1,elapsed=0,t=0,phase='intro',rot=0,angle=0,progress=0,origin=0,pointer=null;
let mx=0,my=0,px=0,py=0,flash=-100,giftCenter,screenRadius=44,starPoint,frameTime=0,misses=0;
function resize(){
 w=stage.clientWidth;h=stage.clientHeight;tall=w/h<=.93;camera.aspect=w/h;town.resize(camera.aspect);
 camera.fov=tall?max(44,2*Math.atan(.198*w**-1*h)*180/PI):44;camera.updateProjectionMatrix();
 pixel=min(devicePixelRatio||1,1.72,Math.sqrt(1790000/(w*h)));
 if(renderer){renderer.setPixelRatio(pixel);renderer.setSize(w,h,false)}
 else{canvas.width=w*pixel;canvas.height=h*pixel}
 const d=min(devicePixelRatio||1,1.55);
 ctx.canvas.width=w*d;ctx.canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
}
resize();window.addEventListener('resize',resize);
function project(v){v.project(camera);return [(1+v.x)*.5*w,(1-v.y)*.5*h]}
const point=(obj,x=0,y=0,z=0)=>project(obj.localToWorld(new V(x,y,z)));
function set(next){
 phase=next;elapsed=0;stage.dataset.phase=phase;
 $('pull').disabled=!['ready','gift','final'].includes(phase);
 $('instruction').textContent=phase==='final'?'再看一次':phase==='gift'?'To 珂':'按住星星，往下拉';
 $('heading').textContent=phase==='ready'?'A London Christmas':'Merry Christmas';
 $('line').textContent=phase==='final'?'':phase==='gift'?'这个是给你的，拆开看看？':'来，一起把树点亮吧。';
 if(phase==='gift')stage.style.cursor='default';
 else stage.style.cursor=phase==='final'?'default':'grab';
}
function replay(){
 delete stage.dataset.hold;push=collect=spin=grip=held=0;earlyOpen=false;progress=origin=rot=angle=0;pointer=null;flash=-100;
 trackSound.reset();
 set(reduced?'ready':'intro');
}
const trackSound=soundtrack(song,$('music')),play=trackSound.play;
$('again').onclick=()=>{replay();play()};
function ignite(){
 if(phase!=='ready')return;
 origin=progress;flash=t;set('midnight');play();trackSound.sound('glint',.68);
}
function open(){
 if(phase!=='gift')return;
 set('opening');play();if(reduced)trackSound.sound('pop',.48);
}
function action(){
 if(phase==='ready')ignite();
 else if(phase==='gift')open();
 else if(phase==='final'){replay();play()}
 else if(phase==='intro')set('ready');
}
$('pull').onclick=e=>{if(!e.detail||phase==='final')action()};
const ray=new T.Raycaster();
function hit(x,y){
 if(!giftCenter)return false;
 ray.setFromCamera(new T.Vector2(x/w*2-1,1-y/h*2),camera);
 return ray.intersectObjects([gift.base,gift.lid],true).length>0 ||
 Math.hypot(x-giftCenter[0],y-giftCenter[1])<min(29,screenRadius*.89);
}
function track(e){mx=2*e.clientX/w-1;my=2*e.clientY/h-1}
stage.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('nav')||phase==='final')return;
 
 if(!['intro','ready','midnight','gift'].includes(phase))return;
 track(e);stage.setPointerCapture(e.pointerId);
 const x=e.clientX,y=e.clientY;
 pointer={id:e.pointerId,x,y,rot,tx:x,ty:y,initial:phase,over:hit(x,y),cue:!!e.target.closest('button')};
 if(phase!=='gift'||pointer.over)play();
});
stage.addEventListener('pointermove',e=>{
 if(!e.isPrimary)return;
 track(e);
 if(!pointer){
   if(phase==='gift')stage.style.cursor=hit(e.clientX,e.clientY)?'pointer':'grab';
   return;
 }
 if(e.pointerId!==pointer.id)return;
 const p=pointer,dx=e.clientX-p.x,dy=e.clientY-p.y;p.tx=e.clientX;p.ty=e.clientY;
 if(!p.mode&&Math.hypot(dx,dy)>7)p.mode=Math.abs(dx)>Math.abs(dy)?'spin':'down';
 if(p.mode==='spin')rot=p.rot+dx*4.3/w;
 if(p.mode==='down'&&phase==='ready'){
    grip=clamp(dy/(h*.228));
    if(grip>.035&&!stage.dataset.hold){stage.dataset.hold='1';trackSound.sound('glint',.4,.81)}
    progress=grip*.54;
 }
});
function release(e){
 if(!pointer||e.pointerId!==pointer.id)return;
 const p=pointer;pointer=null;delete stage.dataset.hold;
 const distance=grip;grip=0;
 if(e.pointerType!=='mouse')mx=my=0;
 if(e.type!=='pointerup'||p.mode==='spin')return;
 if(p.initial==='intro'){if(phase==='intro')set('ready');return}
 if(phase==='gift'&&!p.mode&&(p.cue||(p.over&&hit(e.clientX,e.clientY))))open();
 if((phase==='ready'||phase==='midnight')&&p.over&&!p.mode&&hit(e.clientX,e.clientY))earlyOpen=true;
 if(phase==='ready'&&(distance>.235||p.cue||(!p.mode&&(p.over||(p.y<h*.68&&Math.abs(p.x-w/2)<min(w*.4,h*.22))))))ignite();
}
stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
stage.addEventListener('pointerleave',()=>{if(!pointer)mx=my=0});
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.key==='Escape')replay();
 if(e.key==='ArrowDown'||e.key==='ArrowUp'||(['Enter',' '].includes(e.key)&&!e.target.closest('button'))){e.preventDefault();action()}
});
function words(message,a){
 const el=$('narration');
 if(el.textContent!==message)el.textContent=message;
 el.style.opacity=clamp(a);
 el.style.transform='translateY('+(1-a)*12+'px)';
}
const sequence=(v,a,b)=>smooth((v-a)/.55)*(1-smooth((v-b)/.5));
function update(dt){
 const k=reduced?1:1-exp(-dt*6);
 px+=(mx-px)*k;py+=(my-py)*k;angle+=(rot-angle)*k;
 if(phase==='intro'&&elapsed>5.55)set('ready');
 if(phase==='midnight'){
   flash=t-elapsed;
   progress=origin+(1-origin)*smooth(elapsed/1.14);
   if(reduced||elapsed>7.1){progress=1;set('gift')}
 }
 if(phase==='ready'&&!pointer)progress*=1-k;
 if(phase==='gift'&&earlyOpen&&elapsed>.84)open();
 if(phase==='opening'&&(reduced||elapsed>END))set('final');
 const intro=phase==='intro',mid=phase==='midnight',done=phase==='final';
 const fly=intro?smooth(elapsed/5.16):1;
 const form=intro?smooth((elapsed-2.3)/3.08):1;
 const sec=done?END:phase==='opening'?elapsed:0;
 const focus=smooth(sec/2.69),unfold=clamp((sec-POP)/1.79),show=smooth((sec-REVEAL)/4.01);
 const loosen=smooth((sec-2.46)/1.55);
 const lift=(1-(1-clamp((sec-POP+.03)/2.75))**3)*(1-smooth((sec-11.3)/2.64));
 const close=focus*(1-smooth((sec-POP+.12)/1.1));
 const kick=max(0,sec-POP);
 const ripple=kick>0?sin(30*kick)*exp(-4.58*kick):0;
 surprise.update(sec,w/h,pixel*quality*h);
 const lightUp=progress,age=t-flash;
 const flashK=mid?sin(PI*clamp(elapsed/3.6)):0;
 // Follow the finger with a short damped push, then spring wide on release.
 const target=(phase==='ready'?smooth(grip):mid?smooth(origin/.54)*(1-smooth(elapsed/.62)):0);
 push+=(target-push)*(1-exp(-dt*12));
 const zoom=reduced?0:-3.75*push+(mid?2.34*smooth(elapsed/.84)*(1-smooth((elapsed-1.01)/2.69)):0);
 $('intro').style.opacity=intro?sequence(elapsed,.18,2.62):0;
 $('intro').style.transform='scale('+(1.08-.08*fly)+')';
 if(mid&&elapsed>2.4)words('快看，放烟花了！',sequence(elapsed,2.4,4.77));
 else if(sec>1&&sec<4.1)words('咦，它自己会动？',sequence(sec,1.26,3.18));
 else if(sec>5.13&&sec<8.9)words('我就说，法棍得斜着放。',sequence(sec,5.2,8.16));
 else if(sec>11.54&&sec<13.96)words('等等，底下还有！',sequence(sec,11.54,13.43));
 else words('',0);
 const arc=(.217*(1-fly)+(tall?.022:.072)*px+.018*sin(t*.55)+(tall?.048:.119)*flashK+(tall?.024:.07)*sin(angle))*(1-focus)+.21*close+.06*lift*sin(sec*.81)+.013*ripple;
 const distance=22.35+14.1*(1-fly)+zoom-.23*flashK-13.55*focus-1.96*close+9.75*lift+.53*ripple;
 const aim=5.55-.53*(1-fly)-3.34*focus-1.19*close+3.15*lift+.051*ripple;
 camera.position.set(distance*sin(arc),3.53+5.61*(1-fly)-.36*focus-.93*flashK+.44*py*(1-focus)+close*.44+1.11*lift,distance*cos(arc)+3.65*focus);
 camera.lookAt(0,aim,3.65*focus);camera.updateMatrixWorld();
 const f=h*.5/Math.tan(camera.fov*PI/360);
 if(!renderer)city.style.filter='brightness('+(max(.23,.59+.14*fly+.27*lightUp-.73*focus))+') blur('+(focus*5)+'px)';
  avenue.rows.visible=intro&&elapsed<4.5;
 const stretch=(1.016+.069*lightUp),side=tall?min(1.12,.82+(w/h-.42)*.94):1.27;
 tree.root.scale.set(side*(.89+.11*progress),stretch,side*(.89+.11*progress));
 tree.root.rotation.y=angle+t*.068+2.36*progress+flashK*.81;
 tree.fir.visible=form>.6&&focus<.93;
 dissolve.value=smooth((focus-.24)/.66);
 tree.fir.scale.setScalar(max(.001,smooth((form-.6)/.4)*(.94+.06*progress)));
 tree.toys.visible=true;
 tree.toys.scale.setScalar(.961+.039*progress);
 tree.leaves.material.color.setScalar((.45+progress*.42)*(1-focus*.82));
 for(const u of [tree.glow,avenue.glow,town.glow,parcels.glow]){
   u.time.value=t;u.focal.value=f*pixel*quality;u.on.value=progress;
 }
 tree.glow.form.value=form;tree.glow.alpha.value=1.21*(1-focus)+.36*lift;
 scene.fog.density=.009+.034*lift;
 scene.fog.color.setRGB(.015-.012*lift,.032-.025*lift,.083-.053*lift);
 town.glow.alpha.value=(.8+progress*.39)*(1-.79*lift);
 crowd.walk(t,focus);
 parcels.root.visible=form>.08&&focus<.94;
 parcels.root.scale.set(tall?.81:1,max(.001,smooth((form-.08)/.61)),1);
 if(!renderer)parcels.root.scale.y*=1-dissolve.value;
 parcels.halo.visible=form>.54&&focus<.92;
 parcels.halo.rotation.y=t*1.95;
 parcels.halo.scale.setScalar(.985+.062*sin(t*2.42));
 parcels.glow.alpha.value=(1-smooth(focus))*(1.26+.42*sin(t*3.21));
 const u=weather.u;
 const pull=mid?max(origin/.54,smooth(elapsed/.72))*(1-smooth((elapsed-1.37)/1.55)):grip;
 collect+=(pull-collect)*(1-exp(-dt*10.3));
 held+=((pointer&&phase==='ready'&&pointer.mode!=='spin'?1:0)-held)*k;
 spin+=dt*collect*1.35;
 u.finger.value.set(pointer?mx:px,pointer?-my:-py);u.phase.value=reduced?0:collect;u.held.value=held;u.swirl.value=spin;
 u.focal.value=f*pixel*quality;u.time.value=t;u.aspect.value=w/h;u.portrait.value=tall?1:0;
 u.fade.value=1-focus*.67;u.age.value=age;
 weather.shells.visible=!reduced&&age<29&&age>=.17&&focus<.16;
 if(!reduced)trackSound.tick(age,weather.shells.visible,sec);
 lantern.position.set(1.9*sin(form*10)*(1-form),.7+form*(9.85*stretch-.7),1.9*(1-form));
 lantern.rotation.set(.1*sin(t),.32*sin(t*1.02)+form*PI*2,.1*sin(t*1.1));
 lantern.scale.setScalar((.42+.12*progress+.05*sin(t*2.1))*(1-focus+lift)*(intro?smooth((elapsed-2.24)/.67):1));
 lamp.intensity=11+11*progress+unfold*2;
 gift.root.position.y=.015;
 const rock=(sec<POP?sin(sec*18.6)*smooth((sec-1.46)/1.93):0);
 gift.root.rotation.y=-.247+.22*focus+.055*rock;
 gift.root.rotation.z=.035*rock;
 gift.root.visible=show<.96&&form>.18;
 const size=.92*smooth((form-.18)/.6)*(1-smooth((show-.31)/.67)),spring=.071*ripple-.053*Math.abs(rock);
 gift.root.scale.set(size*(1-spring*.4),size*(1+spring),size*(1-spring*.4));
 gift.bows.forEach((wing,i)=>{
   const sign=i?1:-1;
   wing.position.set(sign*.55*loosen,.29*loosen,-.08*loosen);
   wing.rotation.z=sign*(-.9*loosen+.18*rock);
   wing.scale.set(1+.43*loosen,1-.71*loosen,1-.29*loosen);
 });
 gift.knot.scale.set(.186,.151,.171).multiplyScalar(1-loosen);
 const bump=.104*Math.abs(rock)+.15*loosen*(1-unfold);
 gift.lid.position.set(-4.91*unfold**1.45,1.14+bump+4.38*sin(PI*.83*unfold)+unfold*.82,-1.24*unfold);
 gift.lid.rotation.set(-unfold*2.4,.86*unfold,unfold*3.92+.14*rock);
 gift.lid.scale.setScalar(1-smooth((unfold-.58)/.42));
 gift.lid.visible=unfold<.998;
 gift.lid.position.y+=phase==='gift'?.045*(1+sin(t*3.1)):0;
 ground.material.opacity=(.26*form+.19*lightUp)*(1-focus);glow.material.opacity=.1+.14*progress;
 juice.visible=show>.005;juice.scale.setScalar((.25+.64*show)*(tall?.95:1));
 juice.position.set(0,.26+show*.97+.044*sin(t*1.7),3.65);
 juice.rotation.set(0,(show-1)*.57+.094*sin(t*.86),(1-show)*.19);
 if(shade)shade({tree,parcels,gift,juice,crowd,town,surprise,form,focus,show});
 scene.updateMatrixWorld();
 giftCenter=point(gift.root,0,.82,0);
 screenRadius=Math.abs(point(gift.root,1,.82,0)[0]-giftCenter[0]);
 starPoint=point(lantern);
 if(renderer)film(t,focus,progress,distance-5.3*lift,sources,!!pointer,quality,lift);
 else software({canvas,camera,scene,tree,juice,gift,form,t,starPoint,progress,focus,giftCenter,screenRadius,project,point,w,h,pixel,parcels,crowd,collect,spin,held,px,py,age});
 drawFX({sec,t,age,mid,fly,form,unfold,show,focus, lift,f});
}
function drawFX({lift,sec,t,age,mid,fly,form,unfold,show,focus,f}){
 ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='lighter';
 const [x,y]=starPoint,r=h*.032;
 const [gx,gy]=giftCenter,R=screenRadius;
 if(mid)rays(ctx,w*.5,h*.79,h*.71,age);
  const flight=phase==='intro'?smooth((elapsed-1.08)/1.63):1;
 if(phase==='intro'&&elapsed<3.42){
  const [sx,sy]=renderer?point(town.tower,0,11.9,2):[w*(tall?.159:.256),h*(tall?.6:.354)];
  const burst=sequence(elapsed,.47,2.55);
  flare(ctx,sx,sy,r*.9,t,burst);
  for(let j=0;j<160;j++){
    const q=flight-j*.0034;if(q<0)continue;
    const a=sx+(x-sx)*q+sin(PI*q)*min(w*.29,h*.62),b=sy+(y-sy)*q-sin(PI*q)*h*.245;
    const dust=(j%4===0?j*.13:0);
    light(ctx,j%3===0?warm:spark,a+dust*sin(j*26+t),b+dust*cos(j*72+t),j?10:55,burst*(1-j/160));
    if(j===0)flare(ctx,a,b,r*.65,t,burst);
  }
 }
 flare(ctx,x,y,r*(1+.46*lift),t,flight*(1-focus+lift));
 if(phase==='gift'){
   const beat=.7+.26*sin(t*3);
   flare(ctx,gx,gy-R*.66,R*.28,t,beat);
   light(ctx,warm,gx,gy,R*4.26,.18*beat);
 }
 if(phase==='opening'){
    const heat=smooth((sec-2)/2.11)*(1-show);
    light(ctx,warm,gx,gy-R*.31,4.4*R,heat*(.49+.13*sin(sec*4)),2.18*R);
    light(ctx,spark,gx,gy-R*.42,1.81*R,heat*(.42+.43*smooth((sec-9)/2.34)),3*R);
    surprise.draw(ctx,sec,point,w,h,R,t);
 }
 if(!renderer&&focus<.9&&form>.7){
   // Vertical highlights broken by the wet paving stones.
   const [cx,cy]=point(gift.root,0,0,1.04);
   for(let i=0;i<218;i++){
    const a=sin(i*267.4),b=(i*71%219)/219,m=cos(i*96.33);
    light(ctx,Math.abs(a)<.25?warm:spark,cx+R*a*2.85,cy+(b-.26)*h*.214+sin(i+t)*1.3,5+R*.69*(m+1),form*(1-b)*(.18+.13*sin(t*2+i)),2.8);
   }
 }
 if(pointer&&phase==='ready'&&pointer.mode!=='spin'){
  for(let j=0;j<34;j++){
   const q=j/34;
   light(ctx,spark,pointer.tx+(x-pointer.tx)*q+sin(q*8+t)*22,pointer.ty+(y-pointer.ty)*q,13,.54);
  }
 }
 ctx.restore();
 if(show>.07)petals(ctx,w*.5,h*.46,min(h*.282,w*.47),t,show*1.05);
}
function frame(now){
 if(frameTime===0)frameTime=now;
 const dt=(now-frameTime)/1000;frameTime=now;
 if(!document.hidden){
  if(dt>.064&&!reduced&&quality===1&&++misses===11)quality=pixel>1.22?.76:.86;
  if(!reduced)t+=min(.24,dt);
  elapsed+=min(dt,phase==='opening'?.31:.68);
  update(min(dt,.22));
 }
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>frameTime=0);
replay();play();requestAnimationFrame(frame);
