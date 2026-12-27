import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...(process.env.CPU?['--disable-webgl']:[])]});
try{
const phone=process.argv[2]!=='desktop',width=phone?390:1366,height=phone?844:768;
const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:phone});
const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
p.on('console',e=>console.log(e.text().slice(0,270)));
await p.addInitScript(()=>{
 let now=1,cb,original=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>{if(!cb||cb===f){cb=f;return 1000}return original(f)};
 window.step=(n)=>{while(n>0){let part=Math.min(n,300);cb(now+=part);n-=part}};
});
await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
const step=n=>p.evaluate(n=>window.step(n),n);
const shot=async name=>{console.log(name);await p.screenshot({path:'tests/'+(process.env.CPU?'soft':phone?'p':'w')+name+'.jpg',quality:95})};
await step(16);await p.keyboard.press('Enter');await step(100);await p.keyboard.press('Enter');await step(7200);await p.keyboard.press('Enter');
let t=0;
for(let [time,stage] of [[2440,'near'],[3690,'shake'],[4640,'pop'],[5820,'sweets'],[6880,'float'],[8350,'rain'],[10290,'exit'],[15420,'reveal'],[19400,'end']]){
 await step(time-t);t=time;if(stage==='end')await p.waitForTimeout(1630);await shot(stage);
}
assert.equal(await p.locator('main').getAttribute('data-phase'),'final');
assert.deepEqual(errors,[]);
}finally{await browser.close()}
