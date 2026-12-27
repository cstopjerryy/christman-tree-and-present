import * as T from 'three';
// Project soft contact and cast shadows onto the stone street in a single draw.
// The footprint widens with caster height. A rounded-square falloff suits the packages.
export function shadows(scene){
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),o=new T.Object3D();
 const a=new T.InstancedBufferAttribute(new Float32Array(1024*3),3);
 geo.setAttribute('shade',a);
 const pool=new T.InstancedMesh(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:`
  attribute vec3 shade;
  varying vec3 spec;
  varying vec2 q;
  void main(){
    spec=shade;q=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying vec3 spec;varying vec2 q;
  void main(){
    vec2 p=abs(q);
    float d=mix(length(p),pow(dot(p*p,p*p),.25),spec.z);
    float mask=1.-smoothstep(spec.y,1.,d);
    gl_FragColor=vec4(.004,.008,.029,spec.x*mask*mask);
  }`
 }),1024);
 scene.add(pool);pool.frustumCulled=false;pool.renderOrder=-1;
 const pos=new T.Vector3();
 let n=0;
 function spot(x,z,w,d,angle,alpha,core=.23,box=0){
   if(w<.008||d<.008||alpha<.008||n>=1024)return;
   o.position.set(x,.004,z);o.rotation.y=angle;o.scale.set(w,1,d);o.updateMatrix();
   pool.setMatrixAt(n,o.matrix);a.setXYZ(n++,alpha,core,box);
 }
 function airborne(x,y,z,w,opacity=1,box=0){
   if(w<.01||y>8||y<0)return;
   const blur=.23+y*.34;
   spot(x+.39*y,z+.29*y,w*1.66+blur,w*1.31+blur,-.51,.56*opacity/(1+y*.99),.38/(1+y),box/(1+y));
 }
 return function update({tree,parcels,gift,juice,crowd,town,surprise,form,focus,show}){
   n=0;
   spot(town.kiosk.position.x,1.43,2.38,2.35,.17,.86,.44,.88);
   spot(town.bus.position.x,-10.37,4,10,-.16,.86,.59,.74);
   spot(.23,.15,11.25*tree.root.scale.x,9.77,.1,.66*form*(1-focus));
   for(const b of parcels.boxes){
     if(b.y>0)continue;
     const x=b.x*parcels.root.scale.x;
     spot(x+.13,b.z+.12,b.W*1.95,b.W*1.88,-.16,.7*form*(1-focus),.35,.82);
   }
   for(const a of crowd.people){
     const s=a.scale;
     spot(a.x-.16,a.floorZ+.32,1.16*s,2.21*s,-.54,.56);
     spot(a.x,a.floorZ,(.76+.38*Math.abs(a.step))*s,.62*s,.04,.82,.3);
   }
   if(gift.root.visible){
     const s=gift.root.scale.x;
     spot(.27*s,3.65+.21*s,s*3.52,s*3.26,gift.root.rotation.y,.72,.43,.86);
     if(gift.lid.visible&&gift.lid.position.y>1.4){
       gift.lid.getWorldPosition(pos);airborne(pos.x,pos.y,pos.z,s*1.67,.82,.72);
     }
   }
   if(juice.visible)airborne(0,juice.position.y,3.65,1.36*show,1.53);
   if(surprise.root.visible){
     for(const item of surprise.snacks)if(item.visible){
       const p=item.position;airborne(p.x,p.y,p.z,item.scale.x,1.13);
     }
     for(const b of surprise.paths){
       if(b.j===7)continue;
       const m=b.bin.instanceMatrix.array,k=b.i*16;
       const w=Math.hypot(m[k],m[k+1],m[k+2]);
       if(w>.06)airborne(m[k+12],m[k+13],m[k+14],w,.67,b.j<6?.65:0);
     }
   }
   pool.count=n;a.needsUpdate=true;pool.instanceMatrix.needsUpdate=true;
 };
}
