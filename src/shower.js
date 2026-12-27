import * as T from 'three';
import {group,V,TAU,rand} from './models.js';
import {smooth,clamp} from './effects.js';
const {cos,sin,min,max,PI,exp}=Math;
// One mesh per parcel including the bands on the sides, the lid and two loops of ribbon.
function parcel(color,ribbon){
 const p=[],n=[],c=[],idx=[],transform=new T.Object3D(),vec=new V(),mat=new T.Matrix3();
 function part(g,hue,x,y,z,w,h,d,lean=0){
   const offset=p.length/3,rgb=new T.Color(hue);
   transform.position.set(x,y,z);transform.rotation.set(.0,0,lean);transform.scale.set(w,h,d);
   transform.updateMatrix();mat.getNormalMatrix(transform.matrix);
   for(let j=0;j<g.attributes.position.count;j++){
     vec.fromBufferAttribute(g.attributes.position,j).applyMatrix4(transform.matrix);p.push(vec.x,vec.y,vec.z);
     vec.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(mat);n.push(vec.x,vec.y,vec.z);
     c.push(rgb.r,rgb.g,rgb.b);
   }
   for(const i of g.index.array)idx.push(i+offset);
 }
 const cube=new T.BoxGeometry(),bow=new T.TorusGeometry(1,.235,4,10);
 part(cube,color,0,0,0,1,.86,.92);
 part(cube,color,0,.365,0,1.055,.23,.968);
 part(cube,ribbon,0,.024,0,1.067,.937,.164);
 part(cube,ribbon,0,.024,0,.164,.937,.982);
 for(const k of [-1,1])part(bow,ribbon,k*.152,.581,0,.168,.086,.15,k*.35);
 const geo=new T.BufferGeometry();
 for(const [key,a] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(a,3));
 geo.setIndex(idx);return geo;
}
function fountain(root){
 const geometry=new T.BufferGeometry(),attr=[];
 for(let i=0;i<28700;i++)attr.push(rand(),rand(),rand());
 geometry.setAttribute('position',new T.Float32BufferAttribute(attr,3));
 const uniforms={time:{value:0},aspect:{value:1},focal:{value:1}};
 const mist=new T.Points(geometry,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 uniform float time,aspect,focal;
 varying vec3 col;
 varying float intensity,kind;
 float hash(float n){return fract(sin(n*317.8)*23725.43);}
 void main(){
   float a=position.x,b=position.y,k=position.z;
   float delay=hash(b+1.);
   float wave=hash(k-.1);
   float band=max(.47,aspect);
   float appear=smoothstep(.0,.22,time);
   float fade=1.-smoothstep(7.5,10.25,time);
   vec3 p;
   float size;
   kind=hash(a*4.2);
   if(k<.71){
     // Several overlapping firework-like jets, with drag, gravity and independent depth.
     float lag=delay<.48?delay*.42:.5+floor(wave*4.)*1.52+.46*hash(a);
     float t=max(0.,time-lag);
     float h=mix(1.32,16.5,pow(hash(a+b),1.26));
     float duration=2.05+4.46*hash(k);
     float u=t/duration;
     float d=1.-exp(-t*(1.1+2.2*wave));
     float x=(a-.5)*22.*band;
     float z=(b-.32)*19.;
     p=vec3(x*d+sin(u*7.+a*23.)*u,1.13+h*4.*u*(1.-u),3.65+z*d);
     appear*=smoothstep(0.,.35,t)*(1.-smoothstep(.7,1.,u));
     col=mix(vec3(1.,.47,.088),vec3(1.,.95,.74),hash(k+1.));
     if(kind>.72)col=vec3(.78,.93,1.);
     size=(.069+.178*pow(hash(b+.3),3.))*mix(.76,1.1,smoothstep(.45,1.5,aspect));
   }else if(k<.9){
     // Ripple launched up the trunk then across the street like a breaking wave of stars.
     float f=fract(a+time*.043);
     float radius=1.45+5.9*f;
     float q=f*14.4+time*1.8;
     float n=(b-.5)*pow(hash(k),3.);
     p=vec3(sin(q)*radius,10.63-f*9.+n*2.18,cos(q)*radius+1.56+n);
     p.x+=n*2.5;
     col=mix(vec3(1.,.485,.053),vec3(1.,.99,.81),b);
     size=.042+.076*hash(a);
     appear*=smoothstep(.25,1.46,time)*(1.-smoothstep(6.,8.59,time));
   }else{
     float x=(a-.5)*21.*band;
     float layer=step(.952,k);
     float v=hash(b+k);
     float phase=a*6.55-time*.97+layer*1.32;
     float n=(b-.5)*(.11+1.61*v*v);
     float z=5.85+3.21*sin(phase*.7)+n;
     p=vec3(x,7.65+1.66*cos(phase)+n-layer*1.75,z);
     col=mix(vec3(.035,.85,.79),vec3(.37,1.,.87),v);
     size=.28+.68*v;
     appear*=smoothstep(.52,1.89,time)*(1.-smoothstep(5.3,8.24,time))*.172*min(1.,band*.78);
   }
   vec4 view=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*view;
   gl_PointSize=clamp(focal*size/max(1.,-view.z),1.5,68.);
   intensity=appear*fade*(.92+.54*sin(5.1*time+a*152.));
   if(p.y<.0||intensity<.008||view.z>-.68)gl_Position=vec4(2.,2.,2.,1.);
 }`,
 fragmentShader:`
 varying vec3 col;varying float intensity,kind;
 void main(){
   vec2 d=abs(gl_PointCoord-.5)*2.;
   float r=length(d);if(r>1.)discard;
   float g=1.84*exp(-5.4*r)+.082*(1.-r);
   if(kind>.945)g+=(1.-r)*pow(1.-min(d.x,d.y),15.);
   gl_FragColor=vec4(col,intensity*g);
 }`}));
 mist.frustumCulled=false;mist.renderOrder=5;root.add(mist);
 return uniforms;
}
export function shower(root){
 const uniforms=fountain(root),local=new T.Object3D();
 const palette=[[0xe1122b,0xffe89b],[0x0da17c,0xffedc2],[0xa70e25,0xffbd35],[0xffc225,0xce1635],[0x174f94,0xffcf63],[0xffebc8,0xc90822]];
 const paper=new T.MeshPhongMaterial({vertexColors:true,fog:false,shininess:41,specular:0x554337});
 const chrome=new T.MeshPhongMaterial({fog:false,shininess:64,specular:0xfff0c8});
 const bins=palette.map(([c,r])=>new T.InstancedMesh(parcel(c,r),paper,42));
 bins.push(new T.InstancedMesh(new T.SphereGeometry(.5,10,8),chrome,228));
 bins.push(new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshPhongMaterial({side:T.DoubleSide,fog:false,shininess:18,specular:0xffffde}),821));
 const hues=[0xffc027,0xeffcff,0xff3a45,0xaad8ff,0xffefa1,0x86d9bd,0xffad45];
 const paths=[],additional=18;
 bins.forEach((bin,j)=>{
   root.add(bin);bin.frustumCulled=false;
   for(let i=0;i<bin.count;i++){
     if(j>=6)bin.setColorAt(i,new T.Color(hues[~~(rand()*hues.length)]));
     const wave=rand(),near=rand(),speed=rand();
     const b={bin,i,j,lag:wave<.49?rand()*.31:1.04+Math.floor(rand()*4)*1.44+rand()*.69,
       duration:3.34+rand()*3.65,side:(rand()-.5)*20,drift:rand()*TAU,sky:3.3+rand()*12.1,
       depth:near*18.7-6.6,spin:rand()*TAU,speed:.39+speed*1.48,
       size:j===7?.035+rand()*.094:j===6?.07+rand()**2*.269:.117+rand()**1.7*.434};
     paths.push(b);
   }
 });
 // A lower arc drifts past the shop windows just as the first spray begins to fall.
 for(let j=0;j<6;j++){
    const bin=new T.InstancedMesh(bins[j].geometry,paper,additional);
    bin.frustumCulled=false;root.add(bin);bins.push(bin);
    for(let i=0;i<additional;i++){
      const side=(i%2?1:-1)*(1.52+rand()*6.86);
      paths.push({bin,i,j,side,lag:.6+rand()*4.44,duration:3.12+rand()*2.82,
        drift:rand()*TAU,sky:1.21+rand()*4.86,depth:rand()*9.48,spin:rand()*TAU,
        speed:.85+rand()*1.56,size:.102+rand()*.247});
    }
 }
 function update(u,aspect,focal){
   uniforms.time.value=u;uniforms.aspect.value=aspect;uniforms.focal.value=focal;
   const wide=max(.47,aspect),fade=1-smooth((u-7.08)/2.73);
   for(const b of paths){
     const t=u-b.lag,q=clamp(t/b.duration);
     if(t<0||q>=1||fade===0){local.scale.setScalar(0)}
     else{
      const drag=1-exp(-t*(1.22+b.speed*.62));
      const pulse=4*q*(1-q),twist=b.drift+t*1.28;
      const z=3.65+b.depth*drag+sin(twist)*pulse*1.25;
      const x=wide*(drag*b.side+(.64+q)*pulse*cos(twist)+q*b.side*.21);
      const y=1.08+b.sky*pulse-1.32*q;
      const s=b.size*smooth(t/.36)*(1-smooth((q-.79)/.21))*fade*(1-.52*smooth((z-9)/6));
      local.position.set(x,y,z);local.scale.set(s,b.j===7?s*1.85:s,s);
      local.rotation.set(b.spin+t*b.speed,b.drift+t*b.speed*.91,b.spin+t*b.speed*1.24);
     }
     local.updateMatrix();b.bin.setMatrixAt(b.i,local.matrix);
   }
   for(const bin of bins)bin.instanceMatrix.needsUpdate=true;
 }
 return {update,paths};
}
