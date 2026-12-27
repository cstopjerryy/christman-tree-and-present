import * as T from 'three';
import {group,mesh,TAU,V,rand} from './models.js';
const {sin,cos,PI,pow}=Math;
// Points are specified in metres. The core of a light stays white even as its halo falls away.
export function cloud(root,points,extra={}){
 const buf=new T.BufferGeometry(),p=[],c=[],aux=[];
 for(const [x,y,z,col,size,kind=0,seed=rand()] of points){
  p.push(x,y,z);c.push(((col>>16)&255)/255,((col>>8)&255)/255,(col&255)/255);aux.push(size,kind,seed)
 }
 for(const [key,a] of Object.entries({position:p,tint:c,aux}))buf.setAttribute(key,new T.Float32BufferAttribute(a,3));
 const uniforms={time:{value:0},focal:{value:1},alpha:{value:1},on:{value:0},form:{value:1},...extra};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 attribute vec3 tint,aux;
 uniform float time,focal,alpha,on,form;
 varying vec3 vColor;
 varying float vKind,vLight;
 void main(){
  vec3 p=position;
  float reveal=form>1.5?1.:smoothstep(0.,.26,form*1.32-p.y*.098);
  if(form<1.&&aux.y<4.){
    float a=(1.-reveal)*4.;
    p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz*(1.+.75*(1.-reveal));
    p.y*=.15+.85*reveal;
  }
  if(aux.y>3.5){
    p.y=mod(position.y-time*(.45+aux.z*1.13),18.)-2.;
    p.x+=.45*sin(time*1.26+position.y*4.)-.29*cos(time*.65+position.z);
    reveal=1.;
  }
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp(aux.x*focal/(-view.z),1.25,105.);
  float wave=.71+.29*sin(time*(1.7+aux.z*2.)+aux.z*543.);
  float value=aux.y<.5?(.52+.64*on):(.8+.28*on);
  vLight=wave*alpha*reveal*value;
  vColor=tint;vKind=aux.y;
 }`,
 fragmentShader:`
 varying vec3 vColor;
 varying float vKind,vLight;
 void main(){
  vec2 q=abs(gl_PointCoord-.5)*2.;
  float r=length(q);if(r>1.)discard;
  float k=pow(1.-r,3.);
  if(vKind<.5)k=1.-smoothstep(.18,1.,r);
  else if(vKind<1.5)k=2.*exp(-r*7.)+.18*(1.-r)*(1.-r);
  else if(vKind<2.5)k=.42*exp(-r*4.)+1.6*exp(-r*17.)+.66*pow(1.-min(q.x,q.y),28.)*(1.-r);
  else if(vKind>3.5)k=.8*(1.-smoothstep(.17,1.,r));
  gl_FragColor=vec4(vColor*max(1.,k*vLight),min(1.,k*vLight));
 }`});
 const obj=new T.Points(buf,material);root.add(obj);obj.frustumCulled=false;
 obj.renderOrder=2;return uniforms;
}
function ornaments(parent,balls){
 const mat=new T.ShaderMaterial({
 vertexShader:`
 varying vec3 N,C;
 void main(){N=normalize(normalMatrix*mat3(instanceMatrix)*normal);C=instanceColor;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,fragmentShader:`
 varying vec3 N,C;
 void main(){
 vec3 n=normalize(N);
 float a=dot(n,normalize(vec3(-.48,.69,.56)));
 float b=dot(n,normalize(vec3(.7,.38,.68)));
 vec3 c=C*(.43+.54*n.y+.52*max(a,0.)+.34*max(b,0.));
 c+=vec3(1.,.95,.8)*pow(max(a,0.),39.)*1.8;
 c+=vec3(1.,.7,.26)*pow(max(b,0.),80.);
 c+=vec3(.92,.64,.3)*pow(1.-abs(n.z),2.)*.88;
 c+=C*.8*exp(-100.*pow(abs(n.y+.62),2.));
 gl_FragColor=vec4(c,1.);
 }`
 });
 const inst=new T.InstancedMesh(new T.SphereGeometry(1,14,10),mat,balls.length);
 const m=new T.Matrix4();
 balls.forEach(([x,y,z,r,c],i)=>{
  inst.setMatrixAt(i,m.makeScale(r,r,r).setPosition(x,y,z));
  inst.setColorAt(i,new T.Color(c).convertLinearToSRGB());
 });
 inst.frustumCulled=false;parent.add(inst);return inst;
}
export function pine(scene){
 const root=group(scene),fir=group(root),points=[],balls=[],pineGeo=[],colors=[];
 const leaf=(b,t,side,c)=>{
  for(const v of [b.clone().sub(side),b.clone().add(side),t]){
   pineGeo.push(...v.toArray());colors.push(...new T.Color(c).toArray());
  }
 };
 const tips=[0x165748,0x0a4b39,0x0a3428,0x0b584d,0x367463,0x7a9a84];
 // Each branch bears curved sprays, forked on alternate sides, in 24 whorls.
 for(let j=0;j<24;j++){
  const f=j/23,y=9.16-8.04*f,r=.22+3.16*f**.86;
  const n=11+Math.floor(22*f);
  for(let k=0;k<n;k++){
    const a=TAU*(k+.45*rand())/n+j*2.4;
    const length=r*(.87+.15*rand()),dy=rand()*.27;
    const out=new V(sin(a),0,cos(a)), side=new V(cos(a),0,-sin(a));
    for(let q=1;q<=10;q++){
      const p=q*.097;
      const trunk=out.clone().multiplyScalar(length*p);
      trunk.y=y+(.49+.65*f)*(1-p)-.2*sin(PI*p)+dy;
      for(let d of [-1,1]){
        const tip=trunk.clone().addScaledVector(out,.14+.26*f).addScaledVector(side,d*(.13+.31*f)*(.45+rand()*.6));
        tip.y+=rand()*.28-.12;
        leaf(trunk,tip,side.clone().multiplyScalar(.09+.04*f),tips[Math.floor(rand()*4)]);
        for(let l=0;l<5;l++){
          const base=trunk.clone().lerp(tip,l*.2);
          const end=base.clone().addScaledVector(side,d*(.07+rand()*.09)).addScaledVector(out,.07+rand()*.2);
          end.y+=rand()*.2-.045;
          leaf(base,end,new V(.024,.04,.017),tips[Math.floor(rand()*6)]);
          if(rand()<.45)points.push([...end.toArray(),rand()<.74?0x79bcac:0xffe2a1,.013+rand()*.044,0]);
        }
      }
      if(rand()<.52){
       const b=trunk.clone().addScaledVector(out,.32);
       points.push([...b.toArray(),rand()<.66?0xffad37:0xfff0b8,rand()*.17+.08,1]);
      }
    }
    if(k%2===0&&j%2===0&&j>0){
     const center=out.clone().multiplyScalar(length+.29);
     center.y=y+.12+dy;
     balls.push([...center.toArray(),(.093+.083*rand())*(.64+.42*f),rand()<.57?0xec0622:rand()<.8?0xffbd42:0xffe2b8]);
    }
  }
 }
 // Continuous spiral and scalloped fairy lights occupy distinct radii in 3D.
 for(let i=0;i<5700;i++){
   const u=i/5700,a=u*TAU*5.32-.7, y=9.44-8.34*u;
   const r=.23+3.53*pow(u,.87);
   const noise=rand()**3,offset=(rand()-.5)*.45*noise;
   const x=(r+offset)*sin(a),z=(r+offset)*cos(a);
   points.push([x,y+(rand()-.5)*noise*.43,z,i%3?0xffa726:0xfff7c6,.048+rand()*.085,1]);
   if(i%33===0)points.push([x,y,z,0xffcd78,.38+rand()*.6,2]);
 }
 for(let i=0;i<1800;i++){
   const u=rand(),a=TAU*rand(),r=(.34+u**.84*3.66)*(.87+.35*rand());
   points.push([sin(a)*r,9.31-u*8.48,cos(a)*r,rand()<.5?0xffe1a0:0xffb246,.012+rand()*.078,0]);
 }
  const foot=group(fir);
 const wood=new T.MeshStandardMaterial({color:0x301509,roughness:.8});
 mesh(foot,new T.CylinderGeometry(.38,.5,2,24),wood,0,.93);
 mesh(foot,new T.CylinderGeometry(1.4,1.56,.38,48),new T.MeshStandardMaterial({color:0x66101a}),0,.19);
 const gilded=new T.MeshStandardMaterial({color:0xffcc61,metalness:.42,emissive:0x996127});
 for(const y of [.055,.37])mesh(foot,new T.TorusGeometry(y>.3?1.41:1.55,.028,6,70),gilded,0,y).rotation.x=PI/2;
 for(let j=0;j<1000;j++){
   const a=rand()*TAU, r=1.5+rand()*2.58, y=.035+rand()**3*.26;
   points.push([cos(a)*r,y,sin(a)*r,j%2?0xffc256:0xffeeae,.037+rand()*.11,1]);
 }
 const buf=new T.BufferGeometry();buf.setAttribute('position',new T.Float32BufferAttribute(pineGeo,3));
 buf.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const leaves=mesh(fir,buf,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 const toys=ornaments(fir,balls);
 const glow=cloud(root,points);
 return {root,fir,glow,leaves,toys,points,balls};
}
export function street(scene){
 const rows=group(scene),dots=[];
 for(let i=0;i<4;i++){
  const z=32-i*3.4;
  for(let k=-1;k<=1;k++){
    const path=[];
    for(let j=0;j<=66;j++){
      const x=(j/66-.5)*21,y=7.4+i*.51+.044*x*x+k*.53+.34*sin(x*.7+i);
      path.push(new V(x,y,z));dots.push([x,y,z,0xffbe4d,.57,1]);
      if(j%6===0)dots.push([x,y,z,0xffb33d,1.64,2]);
    }
    mesh(rows,new T.TubeGeometry(new T.CatmullRomCurve3(path),66,.012,4),new T.MeshBasicMaterial({color:0xd88535}));
  }
 }
 const glow=cloud(rows,dots);return {rows,glow};
}



