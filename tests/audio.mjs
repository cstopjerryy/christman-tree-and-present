import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1024,height:640}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,170))});
 await p.addInitScript(()=>{
  window.fx=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const data=this.buffer.getChannelData(0);
    let peak=0;for(let j=0;j<data.length;j+=8)peak=Math.max(peak,Math.abs(data[j]));
    fx.push([+this.buffer.duration.toFixed(2),this.context.state,peak]);
    return start.apply(this,args);
  };
 });
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
 await p.waitForFunction(()=>song.currentTime>.13);
 assert(await p.evaluate(()=>song.loop&&song.autoplay&&!song.paused));
 const duration=await p.evaluate(()=>{song.currentTime=song.duration-.41;return song.duration});
 await p.waitForFunction(()=>song.currentTime<5&&!song.paused);
 console.log('auto and loop',duration,await p.evaluate(()=>song.currentTime));
 await p.waitForSelector('[data-phase=ready]');
 await p.keyboard.press('ArrowDown');
 await p.waitForSelector('[data-phase=gift]',{timeout:35000});
 const fire=await p.evaluate(()=>fx.filter(e=>e[0]>2.62&&e[0]<3));
 console.log('fireworks',fire.length,fire[0]);
 assert(fire.length>9&&fire.every(e=>e[1]==='running'&&e[2]>.05));
 await p.keyboard.press('Enter');await p.waitForSelector('[data-phase=opening]');
 await p.waitForFunction(()=>fx.some(e=>e[0]>4.5),null,{timeout:40000}).catch(async e=>{console.log(errors,await p.evaluate(()=>[fx,stage.dataset.phase]));throw e});
 console.log('pop',await p.evaluate(()=>fx.find(e=>e[0]>4.5)));
 await p.locator('#music').click();assert(await p.evaluate(()=>song.paused));
 const count=await p.evaluate(()=>fx.length);
 await p.waitForTimeout(2060);
 assert.equal(await p.evaluate(()=>fx.length),count);
 await p.locator('#music').click();
 await p.waitForFunction(()=>!song.paused);
 console.log('mute, resume ok');
 assert.deepEqual(errors,[]);
}finally{await b.close()}
