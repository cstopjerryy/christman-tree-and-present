import {rand,TAU} from './models.js';
const {sin,cos,exp,min,max,pow}=Math;
export const clamp=t=>min(1,max(0,t));
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
function stamp(rgb,sharp){
 const c=document.createElement('canvas');c.width=c.height=128;
 const p=c.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64);
 for(const [s,a] of sharp?[[0,1],[.08,1],[.2,.42],[.42,.09],[1,0]]:[[0,1],[.14,.74],[.43,.26],[.72,.06],[1,0]])g.addColorStop(s,'rgba('+rgb+','+a+')');
 p.fillStyle=g;p.fillRect(0,0,128,128);return c;
}
export const warm=stamp('255,158,39'),spark=stamp('255,222,141',1),ice=stamp('160,218,255',1);
const colors=[spark,ice,stamp('255,54,35',1),stamp('255,175,59',1)];
export function light(p,img,x,y,w,a,h=w){
 if(a<=0||w<=0)return;
 p.globalAlpha=clamp(a);p.drawImage(img,x-w/2,y-h/2,w,h);
}
const trails=Array.from({length:112},(_,i)=>({a:i*TAU/112,f:rand(),v:.22+.78*rand()**.53}));
export function flare(p,x,y,r,t,power=1){
 p.save();p.translate(x,y);p.rotate(.1*sin(t));
 light(p,warm,0,0,r*8,.5*power);
 light(p,spark,0,0,r*3,.72*power);
 light(p,spark,0,0,r*9,.8*power,r*.16);
 light(p,spark,0,0,r*.21,.65*power,r*10);
 p.restore();
}
export function rays(p,x,y,h,age){
 const strength=smooth(age*2.9)*(1-smooth((age-1.04)*.93));
 if(!strength)return;
 light(p,warm,x,y-h*.39,h*.28,.48*strength,h*1.6);
 light(p,spark,x,y-h*.68,h*.24,strength,h*.16);
 for(let i=0;i<90;i++){
  const {f,a}=trails[i],r=age*h*(.08+.44*f);
  light(p,spark,x+cos(a)*r,y-h*.34+sin(a)*r,h*.039,strength);
 }
}
export function petals(p,x,y,r,t,age){
 for(let i=0;i<110;i++){
  const {a,v,f}=trails[i],theta=a+t*(.26+f*.38),radius=r*v*(1.4-.47*smooth(age));
  const u=x+cos(theta)*radius,j=y+sin(theta)*radius*.82+(1-smooth(age))*r*.55;
  if(Math.abs(u-x)<r*.22&&Math.abs(j-y)<r*.63)continue;
  light(p,spark,u,j,7+v*19,f*.9+.1);
  if(i%6)continue;
  p.save();p.globalAlpha=.68+f*.3;p.translate(u,j);p.rotate(t+f*2);
  const unit=r*(.009+v*.012);
  for(let k=0;k<5;k++){p.rotate(TAU/5);p.fillStyle='#fff9db';p.beginPath();p.ellipse(0,unit,unit*.73,unit,0,0,TAU);p.fill()}
  p.fillStyle='#ffb52b';p.beginPath();p.arc(0,0,unit*.58,0,TAU);p.fill();p.restore();
 }
}
