import {webkit} from 'playwright-core';
import {pathToFileURL} from 'node:url';
const b=await webkit.launch({headless:true});
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1.25});
 p.on("pageerror",e=>console.log(e.message));p.on("console",e=>console.log(e.text().slice(0,340)));
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
 await p.waitForTimeout(7200);
 console.log(await p.evaluate(async()=>{
  const c=document.querySelector('canvas'),gl=c.getContext("webgl2"),m=document.querySelector('audio'),out=[navigator.userAgent,!!gl,gl?.getParameter(gl.RENDERER),gl?.isContextLost(),m.canPlayType('audio/mpeg'),m.canPlayType('audio/wav'),m.networkState,m.readyState,m.error?.message];
  if(gl)await new Promise(r=>requestAnimationFrame(()=>{const a=new Uint8Array(400);gl.readPixels(190,400,10,10,gl.RGBA,gl.UNSIGNED_BYTE,a);out.push(Math.max(...a.filter((x,i)=>i%4!==3)),gl.getError(),c.toDataURL().length);r()}));
  try{const ctx=new AudioContext();const bytes=Uint8Array.from(atob(m.src.split(',')[1]),c=>c.charCodeAt(0)); const buf=await ctx.decodeAudioData(bytes.buffer);out.push(buf.duration)}
  catch(e){out.push(e.message)}
  return out;
 }));
 await p.screenshot({path:'tests/wpd.jpg',quality:91});
 await p.screenshot({path:'tests/wpc.jpg',quality:91,scale:'css'});
 await p.addStyleTag({content:'#world {transform:translateZ(0);will-change:transform;}'});
 await p.waitForTimeout(500);await p.screenshot({path:'tests/wpz.jpg',quality:91,scale:'css'});
}finally{await b.close()}


