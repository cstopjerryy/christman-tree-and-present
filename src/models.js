import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const V=T.Vector3, TAU=Math.PI*2;
const {sin,cos,pow,PI}=Math;
let seed=251226;
export const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const geo=new T.SphereGeometry(1,16,12);
const material=(color,metalness=.13,roughness=.34,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
const brass=material(0xffb24e,.52,.24,{emissive:0x562300});
const silk=material(0xffcd70,.44,.3,{side:T.DoubleSide,emissive:0x552305});
const velvet=material(0xa1081a,.16,.46,{emissive:0x23000a});
export function mesh(parent,geometry,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;
}
export function group(parent,x=0,y=0,z=0){
 const m=new T.Group();m.position.set(x,y,z);parent.add(m);return m;
}
function box(parent,w,h,d,mat,x,y,z,r=.015){
 return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
}
function ribbon(parent,path,width,twist,mat=silk){
 const curve=new T.CatmullRomCurve3(path.map(a=>new V(...a)));
 const a=[],indices=[];
 for(let i=0;i<=48;i++){
   const t=i/48,p=curve.getPointAt(t),ax=curve.getTangentAt(t);
   const side=new V(0,0,1).cross(ax).normalize().applyAxisAngle(ax,twist(t));
   for(let u=-2;u<=2;u++){
     const v=p.clone().addScaledVector(side,width*u*.25).addScaledVector(ax.clone().cross(side),.022*(1-u*u*.25));
     a.push(...v.toArray());
     if(i&&u>-2){const k=i*5+u+2;indices.push(k-6,k-1,k,k-6,k,k-5)}
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(indices);g.computeVertexNormals();
 return mesh(parent,g,mat);
}
function printedPaper(){
 const c=document.createElement('canvas');c.width=c.height=512;
 const p=c.getContext('2d');p.fillStyle='#8c0115';p.fillRect(0,0,512,512);
 for(let i=0;i<24000;i++){
  p.fillStyle=rand()>.5?'#ffac8d32':'#63132850';p.fillRect(rand()*512,rand()*512,2,1);
 }
 for(let i=0;i<320;i++){
  p.save();p.translate(rand()*512,rand()*512);p.rotate(rand());p.fillStyle='#f6bc64';
  const r=rand()*5+1;p.beginPath();for(let j=0;j<8;j++){p.lineTo(0,j%2?r*.3:r);p.rotate(PI/4)}p.fill();p.restore();
 }
 const a=p.createLinearGradient(0,0,0,512);a.addColorStop(0,'#21000bd3');a.addColorStop(.21,'#64061928');a.addColorStop(.68,'#fe32451a');a.addColorStop(1,'#32041499');p.fillStyle=a;p.fillRect(0,0,512,512);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return material(0xffffff,.11,.41,{map,emissive:0x190007});
}
export function present(scene){
 const root=group(scene,0,.01,3.65),base=group(root),lid=group(root,0,1.14);
 root.rotation.y=-.235;
 const paper=printedPaper(),bows=[];
 for(const k of [-1,1]){
   box(base,1.83,1.13,.07,paper,0,.58,.865*k);
   box(base,.07,1.13,1.68,paper,.88*k,.58,0);
   box(base,.29,1.15,.02,silk,0,.58,.91*k);
   box(base,.02,1.15,.29,silk,.928*k,.58,0);
   box(base,1.82,.035,.07,brass,0,1.13,.868*k);
 }
 box(base,1.82,.07,1.76,velvet,0,.05,0);
 box(lid,1.95,.31,1.92,velvet,0,0,0,.035);
 box(lid,1.96,.028,1.93,brass,0,-.134,0);
 box(lid,.32,.335,1.936,silk,0,0,0);box(lid,1.962,.335,.31,silk,0,0,0);
 for(const k of [-1,1]){
  const wing=group(lid);bows.push(wing);
  const path=[[.01,.27,0],[.23,.51,-.01],[.55,.66,-.06],[.72,.53,-.04],[.57,.32,.04],[.27,.25,.07],[.04,.28,.04]];
  ribbon(wing,path.map(([x,y,z])=>[x*k,y,z]),.25,t=>k*(1.24+.98*sin(t*TAU+.7)));
  ribbon(wing,[[0,.29,.05],[.32*k,.34,.24],[.53*k,.2,.64],[.63*k,.18,.95],[.61*k,-.03,1.03],[.53*k,-.23,1.07]],.19,t=>k*(1.05-t*1.25));
 }
 const knot=mesh(lid,geo,brass,0,.345,.06);knot.scale.set(.186,.151,.171);
 return {root,base,lid,bows,knot};
}
export function bottle(scene,img){
 const root=group(scene,0,.05,3.65);
 const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.needsUpdate=true;
 // Trace the actual silhouette. Front projection preserves the proportions of the label on curved glass.
 const profile=[[0,0],[3,61],[6,70],[17,80],[45,84],[72,83],[79,86],[91,73],[110,70],[123,76],[202,76],[247,80],[291,92],[331,111],[372,135],[413,155],[450,165],[482,169],[520,168],[542,161],[557,155],[565,156],[938,157],[950,165],[972,169],[992,165],[1008,151],[1017,130],[1021,80],[1022,0]];
 const lathe=new T.LatheGeometry(profile.reverse().map(([y,r])=>new T.Vector2(r/344,(1022-y)/344)),72);
 const pos=lathe.attributes.position,uv=lathe.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)*.985,(pos.getY(i)*344+2)/1024);
 const mat=new T.MeshPhongMaterial({map:tex,color:0xbbb9ba,specular:0x253028,shininess:68,emissiveMap:tex,emissive:0x929292});
 mesh(root,lathe,mat);
 mesh(root,new T.CylinderGeometry(.228,.231,.014,56),material(0x00502f),0,2.968);
 return root;
}
export function star(scene){
 const points=[],color=[];
 for(let i=0;i<10;i++){
   const corner=j=>[sin(j*PI/5)*(j%2?.435:1),cos(j*PI/5)*(j%2?.435:1),0];
   const a=corner(i),b=corner(i+1);
   for(const k of [-1,1]){
     points.push(...a,...b,0,0,k*.34);
     for(const col of [i%2?0xfff898:0xfff5bc,i%2?0xffd36a:0xf29a22,i%2?0xffaf20:0xfffcef])color.push(...new T.Color(col).toArray());
   }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.setAttribute('color',new T.Float32BufferAttribute(color,3));
 return mesh(scene,geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
}
export function lights(scene){
 scene.add(new T.HemisphereLight(0xfff6dc,0xd4a4ae,1.12));
 const sun=new T.DirectionalLight(0xffedb0,2.27);sun.position.set(5,9,5);scene.add(sun);
 const rim=new T.DirectionalLight(0xb0d8ff,2.3);rim.position.set(-5,7,-3);scene.add(rim);
 const lamp=new T.PointLight(0xffbb60,24,11);lamp.position.set(-2,3,6);scene.add(lamp);
 return lamp;
}
