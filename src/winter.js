import * as T from 'three';
import {rand,TAU} from './models.js';
export const volley=[.74,1.02,1.51,1.79,2.27,2.48,2.91,3.37,3.69,4.28,4.49,4.96,5.28,5.48,5.73,5.96,6.09];
function make(scene,n,uniforms,vertex,frag,makeSeed){
 const a=new Float32Array(3*n);
 for(let i=0;i<n;i++)a.set(makeSeed(i),3*i);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(a,3));
 const obj=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,uniforms,vertexShader:vertex,fragmentShader:frag}));
 obj.frustumCulled=false;obj.renderOrder=4;scene.add(obj);return obj;
}
const lamp=`
varying vec3 lightColor;varying float softness;
void main(){
 vec2 xy=(gl_PointCoord-.5)*2.;
 float r=length(xy);if(r>1.)discard;
 float i=mix(exp(-4.4*r*r),exp(-6.6*r)*1.8+.07*(1.-r),softness);
 gl_FragColor=vec4(lightColor,i);
}`;
export function winter(scene){
 const u={time:{value:0},focal:{value:1},phase:{value:0},swirl:{value:0},age:{value:0},finger:{value:new T.Vector2()},aspect:{value:1},held:{value:0},fade:{value:1},portrait:{value:0}};
 // Stratify the flakes along the view frustum. Depth testing lets the tree hide the far layers.
 const snow=make(scene,4920,u,`
 uniform float time,phase,swirl,held,aspect,fade,focal;
 uniform vec2 finger;
 varying vec3 lightColor;varying float softness;
 void main(){
  vec3 seed=position;
  float id=seed.x*531.+seed.y*346.;
  float dust=step(.67,fract(id*43.));
  float d=3.4+seed.z*34.;
  vec2 ndc=seed.xy;
  ndc.x+=sin(time*.61+id)*.53/d+cos(.97*time+id*2.5)*.036;
  ndc.y-=time*mix(.89,.245,dust)*(1.1+fract(id)*.8)/d;
  ndc=mod(ndc+1.075,2.15)-1.075;
  vec2 delta=(ndc-finger)*vec2(aspect,1.);
  float dist=length(delta);
  ndc+=normalize(delta+vec2(.0001))*.46*exp(-dist*4.)*held/vec2(aspect,1.);
  vec3 p=vec3(ndc.x*d/projectionMatrix[0][0],ndc.y*d/projectionMatrix[1][1],-d);
  float rank=fract(id*235.);
  float wind=swirl*3.28+time*.51;
  float a=mix(seed.z*13.8+3.14159*step(.5,fract(id))+.6*rank*rank,id+swirl*seed.z,step(.66,rank))+wind;
  float radius=(1.02+rank*rank*.54)*(1.+3.35*seed.z);
  float h=.72+seed.z*9.67;
  vec3 orbit=vec3(sin(a)*radius,10.7-h+(.06+.53*rank*rank)*sin(id*2.+time*2.),cos(a)*radius);
  float join=smoothstep(.09*rank,.85+.15*rank,phase);
  p=mix(p,(modelViewMatrix*vec4(orbit,1.)).xyz,join);
  gl_Position=projectionMatrix*vec4(p,1.);
  float size=.026+.074*rank*rank;
  float nearBlur=1.-smoothstep(4.,12.,d);
  float scale=mix(size*(1.+nearBlur*1.25),.077+.137*rank,join);
  gl_PointSize=clamp(focal*scale/max(1.,-p.z),1.45,28.);
  float shimmer=.65+.35*sin(id*25.+time*2.41);
  softness=max(dust,join);
  vec3 tint=mix(vec3(.78,.91,1.),vec3(1.,.64,.23),max(dust,join));
  float fadeAtEdge=(1.-smoothstep(.89,1.075,abs(ndc.y)))*(1.-smoothstep(.9,1.075,abs(ndc.x)));
  lightColor=tint*shimmer*mix((.89-.63*nearBlur)*fadeAtEdge,1.58,join)*fade;
 }`,lamp,()=>[rand()*2.15-1.075,rand()*2.15-1.075,rand()]);
 // Shells fly in world space at different depths. Each star includes a trail sampled at earlier times.
 u.times={value:new Float32Array(volley)};
 const shells=make(scene,volley.length*124*17,u,`
 uniform float age,focal,portrait,aspect,fade;
 uniform float times[17];
 varying vec3 lightColor;varying float softness;
 float hash(float f){return fract(sin(f*23.28)*21876.565);}
 void main(){
  float n=position.x, k=position.y, q=position.z;
  float id=k+n*1237.;
  float az=k*2.39996;
  float el=1.-2.*(k+.5)/124.;
  vec3 v=vec3(cos(az)*sqrt(1.-el*el),el,sin(az)*sqrt(1.-el*el));
  float side=mod(n,2.)*2.-1.;
  float z=-44.-hash(n+12.)*46.;
  float range=22.-z;
  float cx=side*range*min(aspect,1.92)*(.095+.104*hash(n+18.)+.078*portrait);
  float cy=3.+range*(.215+.158*hash(n*6.3+3.));
  float t=mod(age,9.8)-times[int(n)]+.58;
  if(t<0.||t>3.85){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  float sec=t-q*.017;
  float v0=(.52+.52*hash(id+2.))*range*(.16-.069*portrait);
  float burst=max(sec-.58,0.);
  float radius=v0*(1.-exp(-2.31*burst))*(n>11.?1.19:1.);
  vec3 p=vec3(cx,cy,z)+radius*v;
  p.y-=burst*burst*1.86;
  p.x+=.63*burst*burst;
  float power=(1.-q/17.)*(1.-smoothstep(.22,2.24*hash(id+54.)+.83,burst));
  if(sec<.58){
    p.y=cy*(1.-pow(1.-sec/.58,1.54));
    power*=step(k,0.)*.98;
  }
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp(focal*(q<.5?.92:.435)*(1.-.3*portrait)/(-view.z),1.63,18.);
  vec3 color=mix(vec3(1.,.47,.083),vec3(1.,.9,.57),hash(id+23.));
  if(n==1.||n==4.)color=mix(vec3(1.,.28,.09),vec3(1.,.748,.43),hash(id));
  if(n==3.||n==6.||n==15.)color=vec3(.58,.82,1.);
  if(n==7.||n==13.)color=vec3(1.,.27,.29);
  if(n==5.||n==12.)color=vec3(.23,1.,.77);
  if(k<.5&&q<.5&&sec>.58){
    gl_PointSize=clamp(focal*.137,27.,138.);
    power=exp(-11.*burst)*.74;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cx,cy,z,1.);
  }
  softness=.24;
  lightColor=color*power*(q<.5?2.15:1.21)*(.86+.14*cos(31.*sec+id))*fade;
 }`,lamp,i=>[Math.floor(i/(124*17)),Math.floor(i/17)%124,i%17]);
 shells.renderOrder=1;
 return {u,shells,snow};
}
