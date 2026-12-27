import * as T from 'three';
import {group,rand,V,TAU} from './models.js';
import {kit} from './city.js';
import {cloud} from './pine.js';
const {sin,cos,PI,abs,max,min}=Math;
export function gifts(scene){
 const root=group(scene);
 const parcels=kit(root,true);
 const palette=[[0x315f60,0xe3c186],[0x773348,0xffc980],[0xd7a672,0x942733],[0x293956,0xc79045],[0x196450,0xffedb9],[0xecd6ad,0x6f2735]];
 const boxes=[];
 for(const s of [-1,1]){
   for(const [px,z,width,height,y] of [[1.24,2.28,1.32,.91,0],[1.38,2.24,.69,.48,.91],[2.52,1.74,1.13,.81,0],[3.52,.65,1.12,1.09,0],[2.55,2.97,.86,.62,0],[1.56,3.56,.84,.79,0],[3.41,2.26,.78,.71,0],[2.31,-.38,1.18,1.03,0],[.37,1.79,.73,.77,0]]){
     const x=s*px,ang=(rand()-.5)*.78;
     const [paper,tie]=palette[(boxes.length+(s<0?1:3))%6];
     const W=width,D=width*.91,H=height;
     const add=(dx,dy,dz,w,h,d,col)=>parcels.box(x+dx*cos(ang)+dz*sin(ang),y+dy,z+dz*cos(ang)-dx*sin(ang),w,h,d,col,ang);
     if(y===0)add(0,.008,0,W*1.08,.014,D*1.1,0x070f1f);
     add(0,H*.49,0,W,H*.98,D,paper);
     add(0,H*.8,0,W+.03,.056,D+.035,0x231e25);
     add(0,H*.91,0,W+.055,H*.18,D+.055,paper);
     add(0,H*.502,0,W*.148,H*1.009,D+.066,tie);
     add(0,H*.502,0,W+.068,H*1.014,D*.16,tie);
     for(const k of [-1,1]){
       const dx=W*.138*k;
       parcels.shape(ribbon,x+dx*cos(ang),y+H+.098,z-dx*sin(ang),W*.164,.069,.071,tie,ang,.25,k*.34);
     }
     parcels.orb(x,y+H+.063,z,.086,.086,.077,tie);
     boxes.push({x,y,z,W,H,paper,tie});
   }
 }
 parcels.seal();
 const halo=group(scene,0,.08,3.65);
 const beads=[];
 for(let i=0;i<620;i++){
   const f=rand(),a=f*TAU,b=rand()**3,r=1.19+(rand()-.38)*.53*b;
   beads.push([sin(a)*r,.93+.71*sin(a)+.43*b*(rand()-.34),cos(a)*r,rand()<.56?0xffbd34:0xfff69c,.055+.097*rand(),1]);
   if(i%14===0)beads.push([sin(a)*r,.93+.71*sin(a),cos(a)*r,0xffeba0,.54,2]);
 }
 for(let i=0;i<98;i++){
   const a=i*2.4;
   beads.push([cos(a)*.79,rand()*1.96,sin(a)*.79,0xffeb9d,.026+rand()*.09,0]);
 }
 const glow=cloud(halo,beads);
 return {root,halo,glow,boxes};
}
const ribbon=new T.TorusGeometry(1,.21,5,19);
// A single instanced crowd with phase-matched feet, opposing arm swings and a separate coat silhouette.
export function shoppers(scene){
 const people=[],pose=new T.Object3D(),local=new T.Object3D(),matrix=new T.Matrix4();
 const mat=new T.MeshLambertMaterial({vertexColors:false});
 const parts=new T.InstancedMesh(new T.SphereGeometry(1,9,7),mat,1050);
 const coats=new T.InstancedMesh(new T.CylinderGeometry(.74,1,1,10),mat,62);
 parts.frustumCulled=coats.frustumCulled=false;
 scene.add(parts,coats);
 const colors=[0x261e27,0x182033,0x38374a,0x12161c,0x241119,0x62322a,0x20313d,0x1b3832,0x92312d,0x473627];
 const accessories=[0x941729,0x1e2a37,0xc9a783,0x273848,0x21202d,0x983a25,0x684322];
 for(let i=0;i<46;i++){
  const lane=i%5,side=i%2?1:-1;
  people.push({scale:.85+rand()*.22,dir:side,z:lane===0?-4.55-rand()*1.7:lane===1?-14.9-rand()*1:lane===2?-15-rand()*3:-21-rand()*2.5,
   start:rand()*45,speed:.72+rand()*.7,style:i%3,
   coat:colors[~~(rand()*colors.length)],scarf:accessories[~~(rand()*accessories.length)],skin:rand()<.5?0x965541:0xc78865});
 }
 let first=true;
 function walk(t,focus){
   let idx=0,j=0;
   function ell(x,y,z,w,h,d,c,angle=0){
    local.position.set(x,y,z);local.scale.set(w,h,d);local.rotation.set(0,0,angle);local.updateMatrix();
    parts.setMatrixAt(idx,matrix.multiplyMatrices(pose.matrix,local.matrix));if(first)parts.setColorAt(idx,new T.Color(c));idx++;
   }
   for(const a of people){
    const x=((a.start+a.speed*t)%44-22)*a.dir,z=a.z+.24*sin(x*.39);
    const q=(a.start+t*a.speed)*5.43/a.scale,step=sin(q),up=.032*abs(cos(q));
    a.x=x;a.floorZ=z;a.step=step;
    pose.position.set(x,.014,z);pose.rotation.y=(a.dir===1?0:PI)+.084*cos(.39*x);pose.scale.setScalar(a.scale);pose.updateMatrix();
    const dark=0x100f19;
    ell(0,.004,0,.43,.007,.27,0x030613);
    for(const side of [-1,1]){
     const p=step*side,raise=max(0,cos(q)*side)*.13,knee=.14*p+raise;
     ell(knee*.5,.599+up,.09*side,.085,.239,.089,dark,-p*.39+raise);
     ell(.23*p+raise*.24,.262+raise*.53,.091*side,.066,.222-raise*.24,.077,dark,p*.46-raise*1.91);
     ell(.305*p+.044,.067+raise,.091*side,.139,.067,.081,dark,-raise*1.5);
    }
    const long=a.style===0?.19:0;
    local.position.set(0,1.014+up-long/2,0);local.rotation.z=-.063;local.scale.set(.192,.69+long,.234);local.updateMatrix();
    coats.setMatrixAt(j,matrix.multiplyMatrices(pose.matrix,local.matrix));if(first)coats.setColorAt(j,new T.Color(a.coat));j++;
    ell(.022,1.32+up,0,.156,.118,.205,a.coat);
    ell(.038,1.406+up,0,.163,.073,.176,a.scarf);
    ell(.054,1.569+up,0,.12,.151,.126,a.skin);
    ell(-.004,1.618+up,0,.132,.148,.137,dark);
    if(a.style!==2){ell(.031,1.692+up,0,.15,.091,.149,a.scarf);ell(.023,1.793+up,0,.052,.052,.052,a.scarf)}
    for(const side of [-1,1]){
      const p=step*side,bend=.15*p;
      ell(-bend*.5,1.193+up,.209*side,.077,.194,.084,a.coat,-.41*p);
      ell(.046-bend*1.3,.937+up,.221*side,.067,.145,.068,a.coat,.34-p*.32);
      ell(.087-bend*1.47,.807+up,.218*side,.063,.067,.069,0x1c1820);
    }
    if(a.style===1)ell(.085-step*.18,.575+up,.275,.187,.192,.082,0x8f5739);
   }
   parts.count=idx;coats.count=j;
   parts.instanceMatrix.needsUpdate=coats.instanceMatrix.needsUpdate=true;
   first=false;
 }
 return {people,walk};
}
