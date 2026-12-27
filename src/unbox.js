import * as T from 'three';
import {shower} from './shower.js';
import {treats} from './treats.js';
import {TAU,rand,group,V} from './models.js';
import {smooth,clamp,light,warm,spark,ice,flare} from './effects.js';
const {PI,sin,cos,min,max,exp,abs,pow}=Math;
export const POP=4.08,REVEAL=13.25,END=17.86;
// Sideways and upward impulse, depth, size, launch time, flight time and initial roll.
const layout=[
 [ .71,6.4,8.2,1.13,.05,4.68,-.14],
 [-.77,6.37,7.8,1.24,.74,4.34,.69],
 [ .21,8.41,6.7,1.21,.28,4.85,.23],
 [-.48,7.38,6.4,.96,2.46,4.92,-.3],
 [ .87,6.71,6.9,1.26,3.23,4.32,-.28],
 [-.44,7.39,7.35,1.02,4.32,4.26,.61],
 [-1.13,8.03,4.56,1.32,3.65,4.18,-.67],
 [ 1.12,8.19,4.41,1.12,1.42,4.72,-.51]
];
// The non-WebGL path paints the same geometry once in depth order.
function miniature(geo){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d'),{position,normal,color}=geo.attributes,idx=geo.index.array;
 const pts=[],faces=[],v=new V(),a=new V(.32,.76,.62).normalize(),axis=new V(0,1,0);
 for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyAxisAngle(axis,-.21);
   pts.push([128+v.x*107,128-v.y*107,v.z,.52+.73*max(0,v.fromBufferAttribute(normal,i).dot(a))]);
 }
 for(let i=0;i<idx.length;i+=3){
   const A=pts[idx[i]],B=pts[idx[i+1]],C=pts[idx[i+2]];
   if((B[0]-A[0])*(C[1]-A[1])>(C[0]-A[0])*(B[1]-A[1]))continue;
   faces.push([A,B,C,A[2]+B[2]+C[2],idx[i]]);
 }
 faces.sort((a,b)=>a[3]-b[3]);
 ctx.lineWidth=.57;const col=new T.Color();
 for(const [A,B,C,z,i] of faces){
   ctx.fillStyle=ctx.strokeStyle=col.fromBufferAttribute(color,i).multiplyScalar((A[3]+B[3]+C[3])/3).getStyle();
   ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.closePath();ctx.fill();ctx.stroke();
 }
 return canvas;
}
function pose(i,u,aspect){
 const [vx,h,d,size,lag,life,roll]=layout[i],dt=max(0,u-lag),k=clamp(dt/life);
 const p=k*(1-k)*4,side=Math.sign(vx),arc=1-exp(-dt*1.28);
 const drift=sin(k*TAU+i*2.28);
 return {
  x:max(.47,aspect)*(vx*(3.25*arc+1.43*k)+drift*.57*p),
  y:1.04+h*p-1.32*k,
  z:3.65+d*arc*(.71+.49*k)+.84*sin(k*PI*1.5),
  size:size*(.72+.32*smooth((aspect-.46)/.89))*smooth(dt/.44)*(1-smooth((k-.825)/.175)),
  spin:(k-.4)*1.66+sin(k*7+i)*.38+side*(1-smooth(k/.3))*4.14,
  lean:roll+side*(1-smooth(k/.28))*1.2+.18*drift+side*smooth((k-.6)/.4)*2.5,
  pitch:.12+.37*cos(i+dt*1.7)
 };
}
export function unbox(scene,hardware){
 const root=group(scene),snacks=treats(),sprites=hardware?[]:snacks.map(o=>miniature(o.geometry));
 root.add(...snacks);
 const spray=shower(root);
 const stars=Array.from({length:840},(_,i)=>({a:rand()*TAU,l:rand(),b:rand(),r:rand(),delay:i<530?.15*rand():rand()*5.94}));
 function update(seconds,aspect,focal){
   const u=seconds-POP;
   root.visible=u>=0&&u<10.26;
   if(!root.visible)return;
   spray.update(u,aspect,focal);
   snacks.forEach((item,i)=>{
     const p=pose(i,u,aspect);
     item.visible=p.size>.003;item.position.set(p.x,p.y,p.z);
     item.rotation.set(p.pitch,p.spin,p.lean,'ZXY');item.scale.setScalar(p.size);
   });
 }
 // The flare and short exposure trails track the projected three-dimensional paths.
 function draw(c,seconds,point,w,h,r,t){
   const u=seconds-POP,wide=smooth((w/h-.5)/.95);
   if(u<-.98||u>10.8)return;
   const [gx,gy]=point(root,0,1.13,3.65);
   const heat=smooth((u+.98)/.98)*(1-smooth(u/.91));
   light(c,warm,gx,gy,r*6.7,.83*heat,r*3.64);
   flare(c,gx,gy,r*.65,t,heat);
   if(u<0)return;
   const start=1-exp(-u*3.53);
   for(let j=0;j<2&&u<1.25;j++){
     const f=clamp((u-.13*j)/1.04);
     c.beginPath();c.ellipse(gx,gy-r*f,Math.max(.1,(1-(1-f)**3)*r*(4+j)),Math.max(.1,start*r*(1.86+j)),j?.42:-.22,0,TAU);
     c.lineWidth=1+2*(1-f);c.globalAlpha=.78*(1-f)**2;c.strokeStyle='#ffe77f';c.stroke();
   }
   stars.forEach(({a,l,b,r:seed,delay},i)=>{
     const s=u-delay;
     if(s<0||s>4.42)return;
     const reach=(1-exp(-s*2.23))*(.45+4.8*b);
     const y=1.1+reach*(.57+sin(a))-.53*s*s;
     if(y<0)return;
     const [x1,y1]=point(root,cos(a)*reach*(.58+wide*.73),y,3.65+(l-.5)*reach);
     if(x1<0||x1>w||y1>h) return;
     const intensity=(1-smooth((s-.27)/(1.31+seed*2)))*(.68+.32*sin(11*s+231*l));
     const img=i%6===1?ice:i%3?spark:warm;
     if(i%4===0&&s<.88){
       c.save();c.translate(x1,y1);c.rotate(Math.atan2(y1-gy,x1-gx));
       light(c,img,0,0,r*(.17+.68*seed)*(1-s),intensity,3.7);c.restore();
     }
     light(c,img,x1,y1,3+r*(.027+.114*seed),intensity);
   });
   if(!hardware&&root.visible){
     const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
     const wraps=['#d3092d','#005e35','#ac0611','#e2a100','#1f476a','#ffe79d'];
     for(const b of spray.paths){
       b.bin.getMatrixAt(b.i,m);m.decompose(v,q,s);
       if(!s.x)continue;
       const [x,y]=point(root,v.x,v.y,v.z);
       const d=(point(root,v.x+s.x,v.y,v.z)[0]-x);
       if(x<-50||x>w+50||y<-50||y>h+50||d<=0)continue;
       if(b.j>5){light(c,b.j===6?warm:spark,x,y,d*1.65,.94);continue}
       c.save();c.translate(x,y);c.rotate(u*b.speed+b.spin);c.globalAlpha=1;
       c.globalCompositeOperation='source-over';c.fillStyle=wraps[b.j];c.fillRect(-d/2,-d/2,d,d);
       c.fillStyle=b.j===5?'#c6031e':'#ffe294';c.fillRect(-d/2,-d*.092,d,.184*d);c.fillRect(-d*.092,-d*.5,.184*d,d);c.restore();
     }
   }
   snacks.forEach((item,i)=>{
     if(!item.visible||!root.visible)return;
     const [x,y]=point(item),scale=item.scale.x*abs(point(root,item.position.x+1,item.position.y,item.position.z)[0]-x);
     light(c,i===2?ice:warm,x,y,scale*1.93,.19);
     for(let j=1;j<38;j++){
       const p=pose(i,u-j*.011,w/h);
       const [sx,sy]=point(root,p.x,p.y,p.z);
       light(c,j%4?spark:warm,sx+sin(j*89+i)*scale*.15,sy+cos(j*77+i)*scale*.15,r*.14,(1-j/38)*p.size*.69);
     }
     if(!hardware){
       c.save();c.translate(x,y);c.rotate(-item.rotation.z);c.globalCompositeOperation='source-over';c.globalAlpha=1;
       c.drawImage(sprites[i],-scale*1.3,-scale*1.3,scale*2.6,scale*2.6);c.restore();
     }
   });
 }
 return {update,draw,root,snacks,paths:spray.paths};
}
