import * as T from 'three';
import {mesh} from './models.js';
// Keep the same transfer function for normal and off-screen rendering. The particle shaders
// already author their output in display space, so only standard materials need conversion.
export function optics(renderer,scene,camera,stones){
 const picture=new T.WebGLRenderTarget(2,2,{depthTexture:new T.DepthTexture(2,2),depthBuffer:true});
 const mirror=new T.WebGLRenderTarget(2,2,{depthBuffer:true});
 const street=new T.ShaderMaterial({uniforms:{wet:{value:mirror.texture},stone:{value:stones},surge:{value:0},lit:{value:0}},
  vertexShader:`varying vec3 ground; varying vec4 clip;
  void main(){ground=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(ground,1.);gl_Position=clip;}`,
  fragmentShader:`
  varying vec3 ground;varying vec4 clip;
  uniform sampler2D wet,stone;uniform float surge,lit;
  void main(){
    vec2 p=ground.xz;
    vec3 textureColor=texture2D(stone,p*.158).rgb;
    vec3 rough=texture2D(stone,p*.212+.35).rgb;
    vec2 screen=.5+.5*clip.xy/clip.w;
    float breakup=rough.b-textureColor.b;
    screen+=vec2(.019*breakup,.076*breakup);
    vec2 dy=vec2(.001,.008+abs(breakup)*.062);
    vec3 reflection=texture2D(wet,screen).rgb*.30;
    for(int i=1;i<4;i++){
      float j=float(i);
      reflection+=(texture2D(wet,screen+dy*j).rgb+texture2D(wet,screen-dy*j).rgb)*(.198-j*.041);
    }
    float a=length(p*vec2(.87,1.));
    float path=smoothstep(5.,12.,abs(p.x));
    vec3 color=textureColor*vec3(.44,.53,.67);
    color+=reflection*vec3(1.19,1.,.87)*(.42+.73*rough.g+.19*path);
    color+=vec3(1.,.51,.125)*pow(max(0.,reflection.r-.18),1.36)*.95;
    color+=textureColor*vec3(1.4,.65,.14)*exp(-abs(a-3.4)*.88)*(.46+.39*lit);
    color*=.38+.62*smoothstep(1.2,4.6,a);
    color+=vec3(.69,.77,.89)*path*smoothstep(.27,.71,rough.b+textureColor.r*.3);
    gl_FragColor=vec4(mix(color*(1.-.68*surge),vec3(.115,.16,.25),smoothstep(25.,108.,clip.w)*.64),1.);
  }`});
 const road=mesh(scene,new T.PlaneGeometry(220,230),street,0,-.012,-22);road.rotation.x=-Math.PI/2;
 const screen=new T.Scene(),quad=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const lens=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{
    colorMap:{value:picture.texture},distanceMap:{value:picture.depthTexture},resolution:{value:new T.Vector2()},focus:{value:21},bloom:{value:0},open:{value:0},lights:{value:0}},
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 coord;uniform sampler2D colorMap,distanceMap;uniform vec2 resolution;uniform float focus,open,lights,bloom;
 void main(){
   float z=texture2D(distanceMap,coord).x;
   float viewZ=.12*180./(180.-z*(180.-.12));
   float delta=abs(viewZ-focus)/max(1.,viewZ);
   float defocus=smoothstep(.15,.81,delta);
   vec2 stepUV=vec2(resolution.y/resolution.x,1.)*(.00034+defocus*(.0010+open*.0065));
   vec3 base=texture2D(colorMap,coord).rgb,lit=vec3(0.);
   vec2 axis=vec2(0.,1.);
   for(int i=0;i<8;i++){
     axis=mat2(.7071,-.7071,.7071,.7071)*axis;
     vec3 c=texture2D(colorMap,coord+axis*stepUV*(.53+.47*mod(float(i),2.))).rgb;
     lit+=c*c;
   }
   vec3 col=mix(base,sqrt(lit*.125),defocus*.72+.04);
   float far=smoothstep(focus+2.,focus+15.-open*6.,viewZ);
   col*=1.-far*(.2*(1.-lights)+.66*open);
   col+=vec3(.009,.024,.054)*far;col*=1.-open*(1.-smoothstep(.0,.41,coord.y))*.85;
   if(bloom>.001){
     float bright=max(base.r,max(base.g,base.b));
     vec3 aura=sqrt(lit*.125);
     vec3 glow=base*(.82+.26*smoothstep(.2,.85,bright));
     glow+=.38*max(vec3(0.),aura-.26);
     col=mix(col,glow,bloom*.94);
   }
   gl_FragColor=vec4(col,1.);
 }`});
 mesh(screen,new T.PlaneGeometry(2,2),lens);
 const seen=new Set();
 scene.traverse(obj=>{
   const m=obj.material;
   if(!m||m.isShaderMaterial||seen.has(m))return;
   seen.add(m);
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor= sRGBTransferOETF(gl_FragColor);')};
 });
 let last=-50,frames=0;
 const resolution=new T.Vector2();
 return function render(t,focus,lights,dist,pointSets,drag,quality,bloom){
   renderer.getDrawingBufferSize(resolution).multiplyScalar(quality).floor();
   const {x,y}=resolution;
   if(picture.width!==x||picture.height!==y){
     picture.setSize(x,y);mirror.setSize(Math.ceil(x*.29),Math.ceil(y*.31));
     lens.uniforms.resolution.value.copy(resolution);last=-50;
   }
   street.uniforms.lit.value=lights;street.uniforms.surge.value=bloom;
   if((frames++<4||drag||t-last>.075||t<last||lights!==lens.uniforms.lights.value)&&focus<.96){
     last=t;road.visible=false;scene.scale.y=-1;
     for(const u of pointSets)u.focal.value*=.34;
     renderer.setRenderTarget(mirror);renderer.render(scene,camera);
     for(const u of pointSets)u.focal.value/=.34;
     road.visible=true;scene.scale.y=1;
   }
   lens.uniforms.focus.value=dist-2.2*(1.-focus);
   lens.uniforms.open.value=focus;lens.uniforms.bloom.value=bloom;
   lens.uniforms.lights.value=lights;
   renderer.setRenderTarget(picture);renderer.render(scene,camera);
   renderer.setRenderTarget(null);renderer.render(screen,quad);
 };
}
