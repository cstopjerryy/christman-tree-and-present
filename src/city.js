import * as T from 'three';
import {group,mesh,rand,V,TAU} from './models.js';
import {cloud} from './pine.js';
const {sin,cos,PI}=Math;
const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,9);
const unit=new T.Object3D();
// Group repeated geometry by primitive so a street of windows, columns and lamps costs a handful of draws.
export function kit(parent,shaded=false){
 const batches=new Map();
 function shape(geo,x,y,z,w,h,d,color,ry=0,rx=0,rz=0){
  if(!batches.has(geo))batches.set(geo,[]);
  unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.set(rx,ry,rz,'YXZ');unit.updateMatrix();
  batches.get(geo).push([unit.matrix.clone(),new T.Color(color)]);
 }
 const box=(...a)=>shape(cube,...a),orb=(...a)=>shape(ball,...a);
 const tubes=new Map();
 const post=(x,y,z,top,bottom,height,color,sides=12,ry=0)=>{
   const key=[top/bottom,sides].join('-');
   if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(top/bottom,1,1,sides));
   shape(tubes.get(key),x,y,z,bottom,height,bottom,color,ry);
 };
 function seal(){
  for(const [geo,list] of batches){
   const m=new T.InstancedMesh(geo,shaded?new T.MeshLambertMaterial():new T.MeshBasicMaterial(),list.length);
   list.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col)});
   parent.add(m);
  }
 }
 return {box,orb,post,shape,seal};
}
export function texture(id){
 const img=document.getElementById(id),tex=new T.Texture(img);tex.anisotropy=4;
 if(img.complete)tex.needsUpdate=true;
 img.addEventListener('load',()=>tex.needsUpdate=true);
 return tex;
}
function clockTower(scene,map){
 const tower=group(scene),{box,post,seal}=kit(tower);
 const iron=0x101929,gold=0xfaba64,stone=0xb87434;
 const face=mesh(tower,new T.BoxGeometry(4,12,4),new T.MeshBasicMaterial({map}),0,7.9,0);
 box(0,.96,0,4.2,2,4.2,0x574334);
 for(const y of [1.95,4.6,6.9,9.5,10.22,13.94,14.27]){
  box(0,y,0,4.17,.11,4.17,stone);
  box(0,y+.065,0,4.22,.035,4.22,gold);
 }
 for(const i of [-1,1])for(const j of [-1,1]){
   box(i*2,7.96,j*2,.15,12.9,.15,stone);
   box(i*2.06,8,j*2.06,.035,12.86,.035,gold);
   post(i*2,14.93,j*2,0,.25,1.33,gold,4);
 }
 post(0,15.25,0,1.29,3.08,2.07,iron,4,PI/4);
 box(0,16.68,0,1.88,.97,1.88,0x985029);
 for(let i=-4;i<=4;i++)for(const s of [-1,1]){
   box(i*.21,16.69,s*.95,.08,.78,.08,0xffd07c);
   box(s*.95,16.69,i*.21,.08,.78,.08,0xffd07c);
 }
 box(0,17.16,0,2.25,.13,2.25,gold);
 post(0,18.47,0,.05,1.6,2.59,iron,4,PI/4);
 const segments=[];
 for(const i of [-1,1])for(const j of [-1,1]){
   for(const [r1,h1,r2,h2] of [[2.17,14.24,.92,16.28],[1.11,17.23,.01,19.77]]){
     const a=new V(i*r1,h1,j*r1),b=new V(i*r2,h2,j*r2);
     segments.push(a,b);
     const ray=mesh(tower,new T.CylinderGeometry(.018,.035,a.distanceTo(b),5),new T.MeshBasicMaterial({color:gold}));
     ray.position.copy(a).lerp(b,.5);ray.quaternion.setFromUnitVectors(new V(0,1,0),b.sub(a).normalize());
   }
 }
 post(0,20.07,0,.026,.055,.97,gold);post(0,19.84,0,.12,.11,.18,0xffffbf);
 seal();tower.rotation.y=.17;
 return tower;
}
export function london(scene){
 scene.fog=new T.FogExp2(0x243858,.009);
 const globe=mesh(scene,new T.SphereGeometry(145,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 q;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.31,74.51)))*3721.3);}
 float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){
   vec3 d=normalize(q);vec2 uv=d.xy*vec2(6.,12.);
   float clouds=n(uv)*.55+n(uv*2.2)*.26+n(uv*5.3)*.13+n(uv*11.)*.06;
   float haze=exp(-max(.0,d.y)*6.);
   vec3 sky=mix(vec3(.011,.036,.101),vec3(.125,.25,.426),haze+.47*clouds*clouds);
   sky+=vec3(.21,.098,.03)*pow(haze,3.);
   gl_FragColor=vec4(sky,1.);
 }`}));
 globe.renderOrder=-20;
 const indigo=0x10192a,black=0x0a101a,brass=0xb47739,cream=0xffe49a,snow=0x8497b3;
 const avenue=group(scene),{box,post,orb,seal}=kit(avenue);
 const lights=[],ben=texture('ben'),shops=texture('shops');
 shops.colorSpace=ben.colorSpace=T.SRGBColorSpace;
 const tower=clockTower(scene,ben);
 const bulbs=(x,y,z,w=.19,c=0xffc059)=>lights.push([x,y,z,c,w,1]);
 for(let i=0;i<800;i++)lights.push([(rand()-.5)*171,7+rand()*53,-88,0xc9dcff,.034+rand()*.19,0]);
 // The colonnades are assembled in short sections around the clearing.
 const facade=new T.MeshBasicMaterial({map:shops,color:0xd1cecb});
 function block(x,z,yaw,width,height,detail){
  const row=group(avenue,x,0,z);row.rotation.y=yaw;
  const offset=(u,y,d)=>[x+cos(yaw)*u+sin(yaw)*d,y,z-sin(yaw)*u+cos(yaw)*d];
  const unit=(u,y,d,w,h,r,c,pitch=0)=>box(...offset(u,y,d),w,h,r,c,yaw,pitch);
  mesh(row,new T.BoxGeometry(width,height,7),facade,0,height/2,-3.5);
  unit(0,height+.4,-3.28,width,.88,6.47,indigo);
  unit(0,height+.95,-3.3,width*.985,.53,5.1,0x32364a);
  for(const j of [0,.4,.94,1]){
    unit(0,height*j,.08,width,.13,.32,0x594136);
    unit(0,height*j+.074,.1,width,.05,.34,snow);
  }
  for(let i=0;i<9;i++){
    const u=width*((i+.5)/9-.5);
    unit(u-width/18,height*.66,.012,.16,height*.5,.19,0x80604a);
    if(!detail)continue;
    unit(u,height*.245,.47,width/9*.95,.08,1.12,i%2?0x5b0616:0x12372d,.4);
    unit(u,height*.245-.27,.97,width/9*.96,.21,.08,i%2?0x8e101c:0x0d3829);
    unit(u,height*.245-.37,.98,width/9*.96,.028,.065,0xdca552);
    for(let k=0;k<=14;k++){
      const t=k/15,b=u+(t-.5)*(width/9);
      bulbs(...offset(b,height*.5-.51*sin(PI*t),.18),.24);
      if(k%2===0)bulbs(...offset(b,height+.13,.2),.24);
    }
  }
 }
 for(const s of [-1,1]){
   block(s*12.3,2,-s*PI/2,23,11.7,true);
   block(s*18.77,-14.55,-s*.66,16.26,7.15,true);
   block(s*22.6,-28.9,-s*PI/2,18,9.7,true);
   block(s*14,-46,-s*.23,21,9.5,false);
   block(s*17,-61,0,33,11.25,false);
   for(let j=0;j<8;j++){
     const x=s*(j*3+3),y=6+rand()*10;
     box(x,y*.5,-55,2.9,y,3,0x171e2c);
     for(let k=0;k<6;k++)bulbs(x-.69,y-k*1.18-.6,-53.46,.44);
   }
 }
 box(0,5.5,-64,5,11,1,0x172537);
 // Victorian lanterns and the lights hanging between their poles.
 function lamp(x,z,mul){
  const h=4.04*mul;
  post(x,.34,z,.17,.28,.68,black);
  post(x,h/2,z,.053,.106,h,black);
  for(const y of [.08,.62,.72,h-.23,h-.14])post(x,y,z,.148,.148,.058,brass);
  post(x,h,z,.33,.133,.26,black,6);
  post(x,h+.45,z,.31,.21,.65,cream,6);
  post(x,h+.89,z,.08,.41,.24,black,6);post(x,h+.996,z,.048,.29,.168,snow,6);
  post(x,h+1.16,z,.018,.07,.26,brass);
  for(let j=0;j<6;j++)post(x+sin(j*TAU/6)*.26,h+.46,z+cos(j*TAU/6)*.26,.022,.019,.67,black,5);
  bulbs(x,h+.46,z+.4,2.05);bulbs(x,h+.46,z+.48,4.36,0xff9835);
  for(let k=0;k<12;k++)bulbs(x+.3*sin(k),h+.34+.18*cos(k),z+.41,.74,0xffb141);
  for(let k=0;k<29;k++)bulbs(x+sin(k*.62)*.104,h-.19-k*.061,z+cos(k*.62)*.105,.19);
 }
 for(const s of [-1,1]){
   for(let j=0;j<6;j++)lamp(s*(j>2?10.3:j===0?10.72:8.67),4-j*6.25,1.06-j*.025);
   for(let j=0;j<6;j++)lamp(s*(2.7+j*2.77),-24,1);
   for(let k=0;k<4;k++)for(let j=0;j<157;j++){
     const f=j/156;
     const d=18+9*f;
     const u=s*(.725-.385*f)*d;
     const y=3.47+d*(.527-.105*f-(.115+.027*k)*sin(PI*f)+.009*k);
     bulbs(u,y,22.35-d,.115+.14*rand());
     if(j%9===0)bulbs(u,y,22.32-d,.53);
   }
   const sx=s*9.18,sy=3.47+27*.435;
   for(let j=0;j<140;j++){
     const a=TAU*Math.floor(j/14)/10,f=(j%14)/14,r=j%28<14?.73:.33,b=a+TAU/10;
     bulbs(sx+sin(a)*r*(1-f)+sin(b)*(1.06-r)*f,sy+cos(a)*r*(1-f)+cos(b)*(1.06-r)*f,-4.65,.18);
   }
   bulbs(sx,sy,-4.65,1.19);
   for(let j=0;j<37;j++)bulbs(sx,sy+.73+j*.101,-4.65,.105);
   for(let j=0;j<92;j++){
     const f=j/92;
     const y=5.9-sin(f*PI)*1.55;
     bulbs(s*(.21+16*f),y,-23,.26);
   }
 }
 // A red K6 telephone kiosk on the pavement.
 const kiosk=group(scene,-9.94,0,1.3),cab=kit(kiosk);
 for(const s of [-1,1]){
  for(const b of [-1,1])cab.box(s*.58,1.43,b*.58,.125,2.86,.125,0xab0a16);
  cab.box(.548*s,1.43,0,.064,2.39,1.08,0x231e27);
  cab.box(0,1.43,.548*s,1.09,2.39,.064,0x592624);
  for(let i=0;i<8;i++){
    cab.box(0,.5+i*.26,s*.59,1.06,.043,.061,0xad1018);
    cab.box(s*.59,.5+i*.26,0,.061,.043,1.06,0xb91024);
  }
  cab.box(.19*s,1.51,.59,.04,2.1,.056,0xd1262d);
 }
 cab.box(0,2.72,0,1.26,.35,1.26,0xc3091b);
 cab.box(0,2.72,.64,1.04,.197,.025,cream);
 cab.box(0,.23,0,1.25,.46,1.25,0x8b0914);cab.orb(0,2.86,0,.87,.23,.83,0xba1321);cab.orb(0,2.95,0,.79,.175,.79,snow);
 cab.seal();kiosk.rotation.y=.19;
 const enamel=document.createElement('canvas');enamel.width=240;enamel.height=500;
 const ink=enamel.getContext('2d');
 ink.fillStyle='#81051a';ink.fillRect(0,0,240,500);ink.fillStyle='#ffeac2';ink.fillRect(15,12,210,42);
 ink.fillStyle='#2f1d22';ink.textAlign='center';ink.font='bold 29px Georgia';ink.fillText('TELEPHONE',120,44,195);
 for(let i=0;i<3;i++)for(let j=0;j<8;j++){
   const u=[22,68,180][i],v=72+j*47,b=[38,104,38][i];
   const g=ink.createLinearGradient(u,v,u+b,v+40);
   g.addColorStop(0,'#ffb25f');g.addColorStop(.23,'#854125');g.addColorStop(1,'#201e28');
   ink.fillStyle=g;ink.fillRect(u,v,b,41);
   for(let f=0;f<13;f++){ink.fillStyle=rand()>.6?'#ffd27c':'#29161b';ink.fillRect(u+rand()*b,v+rand()*38,3,4)}
 }
 ink.fillStyle='#efb562';ink.fillRect(210,260,8,47);
 const pane=new T.CanvasTexture(enamel);pane.colorSpace=T.SRGBColorSpace;
 mesh(kiosk,new T.PlaneGeometry(1.21,2.65),new T.MeshBasicMaterial({map:pane}),0,1.542,.663);
 
 const bus=group(scene,8,0,-10.6),parts=kit(bus);
 parts.box(0,2.26,0,2.52,3.95,8.4,0xb10e17);
 parts.box(0,4.22,0,2.48,.115,8.32,0xb8bbc4);
 for(const s of [-1,1]){
  for(let j=0;j<7;j++)for(const level of [1.66,3.44]){
    parts.box(s*1.267,level,-3.51+j*1.16,.036,1.06,1.013,0x251e26);
    parts.box(s*1.293,level+.31,-3.51+j*1.16,.025,.28,.96,0xffb054);
  }
  for(const z of [-2.74,2.68]){
    parts.orb(1.18*s,.53,z,.27,.59,.59,black);parts.orb(1.28*s,.53,z,.21,.29,.29,0x932129);
  }
  for(const y of [1.62,3.47]){
   parts.box(s*.58,y,4.225,1.08,.95,.035,0x151b2b);
   parts.box(s*.58,y+.36,4.26,1.04,.19,.03,0xffbb55);
  }
  parts.orb(.91*s,.774,4.237,.116,.116,.06,cream);
 }
 parts.box(0,.394,4.234,2.54,.12,.12,0x121625);
 parts.box(0,2.66,4.23,2.29,.46,.026,0x181827);
 parts.box(0,2.66,4.25,1.32,.063,.026,0xffc958);
 const front=texture('busFront');front.colorSpace=T.SRGBColorSpace;
 mesh(bus,new T.PlaneGeometry(2.55,3.97),new T.MeshBasicMaterial({map:front}),0,2.253,4.345);
 for(const sign of [-1,1]){
  for(let i=0;i<7;i++)for(const y of [1.71,3.48]){
    for(let k=0;k<7;k++){
     const dy=rand()*.59-.36;
     parts.box(sign*1.319,y+dy,-3.91+i*1.16+rand()*.88,.022,.04+rand()*.11,.024+rand()*.062,rand()<.5?0x76452a:0xf7ac56);
    }
  }
 }
 parts.seal();bus.rotation.y=-.16;bus.scale.setScalar(.85);
 seal();
 const glow=cloud(avenue,lights);glow.form.value=2;
 return {tower,avenue,glow,kiosk,bus,resize(aspect){
   const v=Math.min(1,aspect/1.74);
   tower.position.set(-Math.max(6.79,14.78*v),0,-31);
   tower.scale.setScalar(Math.min(1.09,.74+.36*v));
   kiosk.position.x=-Math.max(6.3,8.64*v);
   bus.position.x=Math.max(5.7,9.54*v);
 }};
}
