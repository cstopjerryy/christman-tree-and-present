import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {rand,TAU,V} from './models.js';
const {sin,cos,sqrt,PI}=Math;
// Bake the small decorations into a single shaded mesh per keepsake.
const pearl=new T.SphereGeometry(1,16,10),seed=new T.SphereGeometry(1,8,5),obj=new T.Object3D();
const material=new T.MeshPhongMaterial({vertexColors:true,fog:false,shininess:32,specular:0x37322f,side:T.DoubleSide});
function sculpture(build){
 const pos=[],norm=[],tints=[],index=[];
 const m=new T.Matrix3(),v=new V(),c=new T.Color();
 function add(g,color,x,y,z,w=1,h=1,d=1,rz=0,rx=0,ry=0){
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();m.getNormalMatrix(obj.matrix);
   const p=g.attributes.position,n=g.attributes.normal,off=pos.length/3;
   c.set(color);
   for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(obj.matrix);pos.push(v.x,v.y,v.z);
     v.fromBufferAttribute(n,i).applyNormalMatrix(m);norm.push(v.x,v.y,v.z);tints.push(c.r,c.g,c.b);
   }
   if(g.index)for(const id of g.index.array)index.push(off+id);
   else for(let i=0;i<p.count;i++)index.push(off+i);
 }
 const oval=(col,x,y,z,w,h=w,d=w,r=0,rx=0,ry=0)=>add(Math.max(w,h,d)<.11?seed:pearl,col,x,y,z,w,h,d,r,rx,ry);
 const box=(col,x,y,z,w,h,d,r=.035,ang=0)=>add(new RoundedBoxGeometry(w,h,d,2,r),col,x,y,z,1,1,1,ang);
 const line=(col,r,...path)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new V(...p))),path.length*3,r,6),col,0,0,0);
 const disc=(col,x,y,z,r,h)=>add(new T.CylinderGeometry(r,r,h,40),col,x,y,z,1,1,1,0,PI/2);
 const ring=(col,x,y,z,r,b)=>add(new T.TorusGeometry(r,b,6,32),col,x,y,z);
 build({oval,box,add,line,disc,ring});
 const g=new T.BufferGeometry();
 for(const [attr,arr] of [['position',pos],['normal',norm],['color',tints]])g.setAttribute(attr,new T.Float32BufferAttribute(arr,3));
 g.setIndex(index);
 return new T.Mesh(g,material);
}
const milk=0xfff4ce,cocoa=0x361720,cinnamon=0xb45315,crust=0xe98526,lemon=0xffcd4f;
function cookie({oval,disc,ring},x=0,y=0,z=0,s=1){
 disc(milk,x,y,z,.358*s,.155*s);
 for(const k of [-1,1]){
  disc(0x291521,x,y,z+k*.102*s,.389*s,.083*s);
  const face=z+k*.147*s;
  ring(0x512a28,x,y,face,.303*s,.013*s);ring(0x67332b,x,y,face,.137*s,.014*s);
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    oval(0x482128,x+.351*s*sin(a),y+.351*s*cos(a),face,.025*s,.041*s,.016*s,-a);
    if(i%4===0)for(const j of [-1,1])oval(0x603730,x+.22*s*sin(a+j*.108),y+.22*s*cos(a+j*.108),face,.025*s,.057*s,.018*s,-a-j*.52);
  }
  for(let i=0;i<6;i++)oval(0x724129,x+.058*s*sin(i*TAU/6),y+.058*s*cos(i*TAU/6),face,.017*s,.041*s,.021*s,-i*TAU/6);
 }
}
function ice({oval},col,x,y,z,r,chips){
 oval(col,x,y,z,r,r*.97,r);
 for(let j=0;j<14;j++){
  const a=TAU*j/14;
  oval(col,x+.79*r*sin(a),y-r*.52,z+.79*r*cos(a),r*.28,r*.21,r*.256);
 }
 for(let j=0;j<68;j++){
   const a=rand()*TAU,b=rand()*1.6-.55;
   oval(chips[j%chips.length],x+r*sin(a)*cos(b),y+r*sin(b),z+r*cos(a)*cos(b),.012+rand()*.021,.012+rand()*.016,.016,rand()*3);
 }
}
function gelato(p){
 const {add,oval,line}=p;
 add(new T.CylinderGeometry(.295,.015,.855,36),0xe38c36,0,-.325,0);
 for(const k of [-1,1])for(let j=0;j<11;j++){
   const path=[];
   for(let i=0;i<=11;i++){
     const f=i/11,a=j*TAU/11+k*2.35*f;
     path.push([(.072+.224*f)*cos(a),-.58+.68*f,(.072+.224*f)*sin(a)]);
   }
   line(0xffc46b,.009,...path);
 }
 add(new T.TorusGeometry(.295,.033,8,32),0xffbc58,0,.085,0,1,1,1,0,PI/2);
 ice(p,0xffdfb6,-.024,.216,0,.336,[0x783e21,cocoa,0xdb9554]);
 ice(p,0xb4da65,.043,.571,0,.306,[0x4f7630,0x8fad33,0xfde791]);
 oval(0xe30823,.122,.883,0,.097);
 line(0x482114,.013,[.11,.93,0],[.13,1.01,0],[.22,1.079,0]);
 oval(0x469438,.008,.921,0,.137,.055,.033,-.48);
}
function baguette({oval,add}){
 const path=[[0,-.84],[.088,-.815],[.141,-.73],[.164,-.59],[.178,-.31],[.181,.27],[.153,.62],[.119,.76],[.063,.826],[0,.842]];
 add(new T.LatheGeometry(path.map(q=>new T.Vector2(...q)),32),0xe9872b,0,0,0);
 for(let i=0;i<5;i++){
  const h=i*.255-.51,z=.159-.061*h*h;
  for(const k of [-1,1]){
   oval(cinnamon,0,h,z*k,.152,.061,.049,.61);
   oval(0xffdf96,-.006,h+.018,z*k,.145,.046,.061,.61);
  }
 }
 for(let i=0;i<110;i++){
   const y=rand()*1.32-.66,a=rand()*TAU,r=.18-y*y*.083;
   oval(i%2?0xffe7ad:0xc15c16,r*sin(a),y,r*cos(a),.009,.018,.01,a);
 }
}
function tanghulu({oval,add}){
 add(new T.CylinderGeometry(.016,.018,1.83,8),0xf9c887,0,-.047,0);
 for(let j=0;j<5;j++){
   const y=j*.278-.303,r=.163-j*.004;
   oval(0xca0015,0,y,0,r);
   oval(0xff4524,0,y+.03,.034,r*.83,r*.83,r*.83);
   oval(0xfff9d7,-.055,y+.061,r*.86,.029,.042,.014,-.62);
   for(let i=0;i<6;i++){
    let a=rand()*3,b=rand()-.51;
    oval(0xffd48a,r*cos(a)*cos(b),y+r*sin(b),r*sin(a)*cos(b),.009,.018,.009,a);
   }
 }
}
function hydrangea({oval,line}){
 line(0x4b893c,.027,[.09,-.72,0],[0,-.34,0],[0,.28,0]);
 for(const k of [-1,1]){
  oval(k>0?0x307142:0x4e9b4a,.232*k,-.254,0,.315,.134,.05,k*.49);
  line(0xa4c755,.009,[0,-.364,.045],[.263*k,-.25,.05],[.47*k,-.138,.022]);
 }
 const blues=[0x8099fc,0xa7cffc,0xcdacfd,0x6480ed,0xd6e6ff];
 oval(0x6353b4,0,.182,0,.38);
 const normal=new V(),q=new T.Quaternion(),e=new T.Euler(),a=new V();
 for(let i=0;i<58;i++){
  const h=(i+.5)/29-1,l=sqrt(1-h*h),theta=i*2.4;
  normal.set(l*sin(theta),h,l*cos(theta));q.setFromUnitVectors(new V(0,0,1),normal);
  const x=normal.x*.38,y=normal.y*.38+.182,z=normal.z*.38;
  for(let j=0;j<4;j++){
    const t=j*PI*.5+theta;
    a.set(.068*cos(t),.068*sin(t),0).applyQuaternion(q);
    e.setFromQuaternion(q.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),t)));
    oval(blues[i%5],x+a.x,y+a.y,z+a.z,.08,.054,.031,e.z,e.x,e.y);
  }
  oval(0xffdf82,x+normal.x*.033,y+normal.y*.033,z+normal.z*.033,.027);
 }
}
function chocolate({box,line}){
 box(0x572620,0,0,0,.673,1.146,.104);
 for(const s of [-1,1])for(let i=-1;i<2;i++)for(let j=-2;j<=2;j++){
  box(0x91452a,i*.219,j*.225,.078*s,.21,.22,.104,.045);
  box(0x713121,i*.219,j*.225,.132*s,.13,.14,.012,.006);
 }
 box(0xffdfa3,0,-.296,0,.719,.61,.313,.022);
 box(0xbf0c25,0,-.364,0,.724,.524,.329,.02);
 for(const y of [-.54,-.18])box(lemon,0,y,0,.731,.027,.34);
 line(lemon,.012,[0,-.457,.175],[-.127,-.314,.175],[-.077,-.27,.175],[0,-.308,.175],[.077,-.27,.175],[.127,-.314,.175],[0,-.457,.175]);
}
function pineapple({box,oval,line}){
 box(0xde8022,0,0,0,.837,.812,.462,.112);
 box(0xffc860,0,0,.086,.801,.78,.34,.097);
 oval(0xa25012,0,-.089,.24,.168,.207,.039);
 oval(0xffb532,0,-.089,.25,.145,.187,.039);
 for(let k=-2;k<=2;k++)oval(0xa35c18,.062*k,.173-.01*k*k,.253,.027,.103,.016,-k*.48);
 for(let k=-1;k<=1;k++)for(let s of [-1,1])line(0xc07121,.009,[-.102,-.09+k*.065+s*.073,.275],[0,-.09+k*.065,.29],[.102,-.09+k*.065-s*.073,.275]);
 for(let i=0;i<75;i++){
   const x=rand()*.708-.354,y=rand()*.694-.347;
   if(Math.abs(x)>.209||Math.abs(y)>.299)oval(i%2?0xee9627:0xffe195,x,y,.256,.011);
 }
}
function taiyaki(p){
 const {oval,line}=p;
 for(const k of [-1,1])oval(crust,k*.132,-.545,0,.254,.114,.082,k*.59);
 oval(crust,0,-.026,0,.355,.485,.225);
 for(let s of [-1,1]){
  for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
   let x=j*.161,y=-.29+i*.105;
   const z=.227*sqrt(1-(x/.355)**2-((y+.026)/.49)**2)*s;
   line(0xffbe64,.014,[x-.08,y+.05,z*.89],[x,y-.019,z],[x+.08,y+.05,z*.89]);
  }
  oval(0x613013,-.16,.167,s*.183,.062);
  oval(milk,-.171,.183,s*.232,.021);
  oval(0xfab45f,.216,-.132,s*.194,.162,.071,.046,-.6);
 }
 oval(0xffc466,0,.291,0,.392,.1,.295);
 ice(p,0xfff3dc,.012,.477,0,.315,[0x281318,0x402626,cocoa]);
 cookie(p,.174,.743,-.04,.552);
}
export function treats(){return [gelato,baguette,hydrangea,chocolate,taiyaki, cookie,pineapple,tanghulu].map(sculpture)}
