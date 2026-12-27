import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
p.on('pageerror',console.error);
await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
await p.waitForSelector('[data-phase=ready]');
await p.waitForTimeout(1150);
await p.screenshot({path:'tests/cover.jpg',quality:96});
await p.mouse.click(720,706);
await p.waitForSelector('[data-phase=final]',{timeout:27000});
console.log('Single click on gift ok');
await p.keyboard.press('Escape');
await p.keyboard.press('ArrowUp');
await p.waitForSelector('[data-phase=gift]');
await p.waitForTimeout(480);await p.screenshot({path:'tests/full.jpg',quality:96});
for(const [width,height] of [[320,568],[844,390],[768,1024],[1000,900]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(550);
 await p.screenshot({path:'tests/g'+width+'.jpg',quality:90});
}
}finally{await browser.close()}
