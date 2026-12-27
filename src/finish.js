import * as T from 'three';
import {mesh,group,rand} from './models.js';
// Handmade studio reflection bands on the curved satin ribbon and gold trim.
export function finish(gift,scene){
 const satin=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 varying vec3 N,P;
 void main(){N=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
 varying vec3 N,P;
 void main(){
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec3 R=reflect(normalize(P),n);
 float band=.5+.27*sin(7.*R.x+3.*R.y+1.)+.13*cos(17.*R.y-4.*R.x)+.09*sin(25.*R.x-9.*R.z);
 float glow=pow(max(0.,dot(R,normalize(vec3(-.32,.5,.67)))),14.);
 float edge=pow(1.-abs(dot(n,normalize(P))),2.);
 float s=clamp(band*.85+glow+edge*.4+.14*n.y,0.,1.);
 vec3 col=mix(vec3(.48,.17,.044),vec3(1.,.68,.22),smoothstep(.0,.73,s));
 col=mix(col,vec3(1.,.996,.86),smoothstep(.53,1.,s));
 gl_FragColor=vec4(col,1.);
 }`});
 gift.root.traverse(m=>{
  if(!m.isMesh)return;
  if(m.material.metalness>.35)m.material=satin;
 });
 const stamp=document.createElement('canvas');stamp.width=stamp.height=512;
 const c=stamp.getContext('2d');
 c.fillStyle='#01030e';c.shadowColor='#00030c';c.shadowBlur=37;
 for(let i=0;i<3;i++)c.fillRect(138,140,236,232);
 const base=mesh(gift.root,new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false}),0,.002,0);
 base.rotation.x=-Math.PI*.5;base.renderOrder=-1;
 const edge=new T.MeshBasicMaterial({color:0xffdfa1});
 for(const k of [-1,1]){
   for(let side of [-1,1]){
    mesh(gift.base,new T.BoxGeometry(.012,1.13,.018),edge,side*.125,.58,.915*k);
    mesh(gift.base,new T.BoxGeometry(.015,1.13,.013),edge,k*.933,.58,side*.125);
   }
 }
}
