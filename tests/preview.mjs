import { chromium } from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const url=pathToFileURL(process.cwd()+'/index.html').href;
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...(process.env.CPU?['--disable-webgl']:[])]});
try{
 const [width,height,id]=process.argv[2]==='phone'?[390,844,'m']:[1366,768,'d'];
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:id==='m',reducedMotion:process.env.FAST?'reduce':'no-preference'});
 p.on('pageerror',e=>console.error(e));p.on('console',e=>console.log(e.text().slice(0,480)));
 await p.goto(url);p.setDefaultTimeout(90000);
 const capture=async suffix=>{console.log(suffix,await p.evaluate(()=>[performance.now(),document.querySelector('main').dataset.phase]));await p.screenshot({path:'tests/'+(process.env.CPU?'cpu':'')+id+suffix+'.jpg',quality:94})};
 if(!process.env.FAST){await p.waitForTimeout(1660);await capture('intro')}
 await p.waitForSelector('[data-phase=ready]');await p.waitForTimeout(980);await capture('ready');
 await p.evaluate(()=>{for(const key of ['click','pointerdown','pointerup','pointercancel'])document.addEventListener(key,e=>console.log(key,e.target.tagName,e.button,e.clientX,e.clientY,e.detail,document.querySelector('main').dataset.phase))});await p.locator('#pull').tap();console.log(await p.locator('main').getAttribute('data-phase'));
 if(!process.env.FAST){await p.waitForTimeout(2870);await capture('magic')}
 await p.waitForSelector('[data-phase=gift]');await p.waitForTimeout(860);await capture('gift');
 await p.touchscreen.tap(width*.88,height*.51);
 assert.equal(await p.locator('main').getAttribute('data-phase'),'gift');
 await p.touchscreen.tap(width*.5,height*.775);
 console.log('clicked',await p.locator('main').getAttribute('data-phase'));
 if(!process.env.FAST){await p.waitForTimeout(1850);await capture('open')}
 await p.waitForSelector('[data-phase=final]');await p.waitForTimeout(1550);await capture('final');
}finally{await browser.close()}
