// Canvas projection for browsers without WebGL2. Shares the perspective camera and animation timeline.
import {V} from './models.js';
import {Matrix4} from 'three';
import {warm,spark,light,smooth} from './effects.js';
const {sin,cos,PI,max,min}=Math;
const tau=2*PI;
function polygon(c,points,col){
 c.beginPath();for(const p of points)c.lineTo(...p);
 c.closePath();c.fillStyle=col;c.fill();
}
function pack(ctx,gift,point,lid){
 const obj=lid?gift.lid:gift.base, v=(x,y,z)=>point(obj,x,y,z);
 const y=lid?.15:1.125,b=lid?-.15:.01,w=lid?.97:.91;
 const face=(a,r,lo,hi,z)=>[v(a,lo,z),v(r,lo,z),v(r,hi,z),v(a,hi,z)];
 const depth=(x,r)=>[v(x,b,-w),v(x,b,w),v(x,y,w),v(x,y,-w)];
 const center=v(0,0,0),side=v(1,0,0);
 const d=side[0]-center[0];
 function satin(){
  const g=ctx.createLinearGradient(center[0]-d*.17,0,center[0]+d*.17,0);
  for(const [p,c] of [[0,'#9c4f16'],[.15,'#ffce6a'],[.42,'#fff7b8'],[.85,'#dc882b'],[1,'#ffa938']])g.addColorStop(p,c);
  return g;
 }
 polygon(ctx,depth(-w),'#740019');polygon(ctx,depth(w),'#650818');
 polygon(ctx,face(-w,w,b,y,w),lid?'#bd102b':'#98081f');
 polygon(ctx,face(-.145,.145,b,y,w),satin());
 const top=(x,x2)=>[v(x,y,w),v(x2,y,w),v(x2,y,-w),v(x,y,-w)];
 polygon(ctx,top(-w,w),lid?'#df1023':'#520414');
 if(lid){
   polygon(ctx,face(-w,w,b,b+.024,w),'#ffe29c');
   polygon(ctx,top(-.145,.145),satin());
   for(const sign of [-1,1]){
     ctx.beginPath();ctx.moveTo(...v(0,.28,0));
     ctx.bezierCurveTo(...v(.68*sign,.99,0),...v(.99*sign,.32,0),...v(.2*sign,.28,.05));
     ctx.quadraticCurveTo(...v(.6*sign,.15,1),...v(.49*sign,-.1,1.1));
     ctx.lineWidth=max(1,d*.16);ctx.strokeStyle='#ffd989';ctx.stroke();
   }
 }
}
export function software({canvas,camera,tree,juice,gift,form,t,starPoint,progress,focus,giftCenter,screenRadius,point,w,h,pixel,parcels,crowd,collect,spin,held,px,py,project}){
 const p=canvas.getContext('2d');p.globalAlpha=1;p.setTransform(pixel,0,0,pixel,0,0);p.clearRect(0,0,w,h);
 const m=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(tree.root.matrixWorld),v=new V();
 const map=(x,y,z)=>{v.set(x,y,z).applyMatrix4(m);return [(1+v.x)*w*.5,(1-v.y)*h*.5]};
 p.save();
 if(focus<.97){
  for(const a of crowd.people.slice(0,20)){
    const off=a.start+a.speed*t,x=(off%44-22)*a.dir;
    const [sx,sy]=project(new V(x,0,a.z)),[,top]=project(new V(x,1.75*a.scale,a.z));
    const scale=(sy-top)/1.75;
    if(sx<-50||sx>w+50||scale<1)continue;
    p.save();p.translate(sx,sy);p.scale(a.dir*scale,scale);
    p.globalAlpha=.9*(1-focus);p.lineCap='round';p.strokeStyle='#101323';p.lineWidth=.13;
    for(let k of [-1,1]){
      p.beginPath();p.moveTo(0,-.71);p.lineTo(k*.29*sin(off*5.43),-.058-.14*max(0,k*cos(off*5.43)));p.stroke();
    }
    polygon(p,[[-.24,-.56],[-.13,-1.38],[.13,-1.38],[.24,-.56]],'#'+a.coat.toString(16).padStart(6,'0'));
    p.fillStyle='#221b25';p.beginPath();p.arc(.02,-1.55,.17,0,tau);p.fill();
    p.fillStyle='#'+a.scarf.toString(16).padStart(6,'0');p.fillRect(-.15,-1.44,.34,.12);
    p.restore();
  }
  p.globalCompositeOperation='lighter';
  let i=0;
  const color=['#a0f8d6','#ffefa2','#fff9c8','#ffdb94'];
  for(const [x,y,z,col,r,kind,seed] of tree.points){
   if(y>form*12||i++%2===0)continue;
   const [a,b]=map(x,y,z);
   p.globalAlpha=(.68+.27*sin(t*2+seed*25))*(1-focus)*form;
   p.fillStyle=color[kind===0&&col===0x79bcac?0:kind+1];
   const size=max(.96,r*h*.028);
   if(kind===2)light(p,spark,a,b,size*1.6,p.globalAlpha);
   else p.fillRect(a,b,min(size,2),min(size,2));
  }
  p.globalCompositeOperation='source-over';
  if(progress>.13)for(const [x,y,z,r,col] of tree.balls){
   if(x*sin(-tree.root.rotation.y)+z*cos(tree.root.rotation.y)<0)continue;
   const [a,b]=map(x,y,z),s=r*h*.053;
   const g=p.createRadialGradient(a-s*.36,b-s*.5,s*.02,a,b,s);
   g.addColorStop(0,'white');g.addColorStop(.28,col===0xec0622?'#ff3937':'#fff49e');g.addColorStop(1,col===0xec0622?'#8e0015':'#db8314');
   p.fillStyle=g;p.globalAlpha=1-focus;p.beginPath();p.arc(a,b,s,0,tau);p.fill();
  }
  const r=h*.027;
  p.globalAlpha=form;polygon(p,Array.from({length:10},(_,i)=>[starPoint[0]+sin(i*PI/5)*r*(i%2?.42:1),starPoint[1]-cos(i*PI/5)*r*(i%2?.42:1)]),'#ffdd79');
 }
 p.restore();
 if(parcels.root.visible){
  p.save();
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  for(const {x,y,z,W,H,paper,tie} of [...parcels.boxes].sort((a,b)=>a.z-b.z||a.y-b.y)){
    const [a,b]=point(parcels.root,x-W/2,y,z+W*.45),[c,d]=point(parcels.root,x+W/2,y+H,z+W*.45);
    const s=c-a;
    p.fillStyle=hex(paper);p.fillRect(a,d,s,b-d);
    p.fillStyle='#0c0c15ad';p.fillRect(a,d+(b-d)*.22,s,1.4);
    p.fillStyle='#ffeac542';p.fillRect(a-1,d,s+2,(b-d)*.22);
    p.fillStyle=hex(tie);p.fillRect(a+.41*s,d,.16*s,b-d);
    for(const side of [-1,1]){
      p.beginPath();p.ellipse(a+s*(.5+side*.12),d-s*.072,s*.145,s*.055,-side*.35,0,tau);
      p.lineWidth=max(1,s*.036);p.strokeStyle=hex(tie);p.stroke();
    }
  }
  p.restore();
 }
 if(gift.root.visible){
   p.save();const [x,y]=giftCenter;p.fillStyle='#020413bf';p.beginPath();p.ellipse(x,y+screenRadius*.8,screenRadius*1.49,screenRadius*.26,0,0,tau);p.fill();p.restore();
   pack(p,gift,point,false);if(gift.lid.visible)pack(p,gift,point,true);
   if(parcels.halo.visible)for(let i=0;i<250;i++){
     const a=tau*i/250;
     if(cos(a+parcels.halo.rotation.y)<-.07)continue;
     const [cx,cy]=point(parcels.halo,1.21*sin(a),.93+.71*sin(a)+.043*cos(27*i),1.21*cos(a));
     light(p,i%7?spark:warm,cx,cy,i%13?5:14,1-focus);
   }
 }
 if(juice.visible){
  const img=document.getElementById('apple'),[x,b]=point(juice),[,y]=point(juice,0,2.97,0),s=(b-y)/1024;
  if(s>0&&img.complete){
   p.save();p.translate(x,y);p.scale(s,s);p.translate(-172,0);
   const path=new Path2D('M90 20Q90 3 165 2Q248 2 251 18L252 73Q259 86 245 90L242 110L248 121L249 214C250 337 340 356 340 486Q343 521 326 549L329 936C341 950 357 1001 307 1016Q274 1023 174 1021L41 1017C-3 1015 -2 952 15 939L16 550Q0 536 2 480C2 369 94 335 94 211L94 124L101 110L101 90Q85 90 90 74Z');
   p.clip(path);p.drawImage(img,0,0);p.restore();
  }
 }
 for(let i=0;i<1420;i++){
  const a=spin*(4+i%4)+t*.73+i*14.671,f=(i*93%1421)/1421;
  let x=(i*97+sin(t+i)*22+w)%w,y=(i*83+t*(14+i%53))%h;
  const dx=x-(px+1)*w*.5,dy=y-(py+1)*h*.5,force=held*6*Math.exp(-Math.hypot(dx,dy)*13/h);
  const radius=(.036+.218*f)*h;
  x+=(dx*force)*(1-collect)+(w*.5+sin(a)*radius-x)*collect;
  y+=(dy*force)*(1-collect)+(starPoint[1]+h*(.038+.55*f)+sin(a*2)*7-y)*collect;
  light(p,collect>.42||i%4===0?warm:spark,x,y,2+i%9,(.66+.29*sin(i+t))*(1-focus*.8));
 }
}
