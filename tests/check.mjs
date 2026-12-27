import {chromium,webkit} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
const isWK=!!process.env.WK;
const server=spawn(process.execPath,['phone.cjs','--test']);
const [line]=await once(server.stdout,'data');
const [home,link]=line.toString().match(/http:\/\/127\.0\.0\.1:\d+\/\w*/g);
assert.equal(await (await fetch(link)).text(),readFileSync('index.html','utf8'));
assert.match(await (await fetch(home)).text(),/<svg/);
assert.equal((await fetch(link+'/index.html')).status,404);
const b=isWK?await webkit.launch({headless:true}):await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:isWK?2:1.25});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',e=>{console.log(e.text().slice(0,170));if(e.type()==='error')errors.push(e.text().slice(0,200))});
 await p.goto(isWK?link:pathToFileURL(process.cwd()+'/index.html').href);
 const get=()=>p.locator('main').getAttribute('data-phase');
 const wait=async(phase,ms=0)=>{await p.waitForSelector('[data-phase='+phase+']',{timeout:64000});await p.waitForTimeout(ms);console.log(phase,await p.evaluate(()=>performance.now()))};
 const capture=name=>p.screenshot({path:'tests/'+(isWK?'wk':'touch')+name+'.jpg',quality:93,scale:'css'});
 await wait('ready',850);
 const painted=await p.evaluate(()=>document.querySelector('#world').toDataURL().length);
 console.log('frame size',painted);assert(painted>60000);
 await capture('ready');
 if(!isWK){
  const session=await p.context().newCDPSession(p);
  const stroke=async(x,y,dx,dy)=>{
   const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
   await touch('touchStart',x,y);
   for(let i=1;i<=6;i++)await touch('touchMove',x+dx*i/6,y+dy*i/6);
   if(dy>100){await p.waitForTimeout(490);await capture('swirl')}
   await touch('touchEnd');
  };
  await stroke(168,487,110,6);assert.equal(await get(),'ready');
  await stroke(195,290,0,163);
 }else await p.locator('#pull').tap();
 await wait('midnight',1280);await capture('magic');
 if(!isWK){await p.waitForTimeout(1160);await capture('sky')}
 console.log('music',await p.evaluate(()=>[document.querySelector('audio').currentTime,document.querySelector('audio').duration]));
 await wait('gift',810);await capture('gift');
 await p.touchscreen.tap(30,420);assert.equal(await get(),'gift');
 await p.touchscreen.tap(195,665);await wait('opening',1240);await capture('open');
 await p.waitForFunction(()=>document.querySelector('#narration').textContent.includes('法棍'),null,{timeout:26000});await capture('surprise');
 await wait('final',1540);await capture('final');
 await p.locator('#pull').tap();await wait('intro');
 await p.locator('#music').tap();await p.waitForTimeout(400);console.log('audio after tap',await p.evaluate(()=>[document.querySelector('audio').paused,document.querySelector('audio').readyState]));
 await p.touchscreen.tap(184,380);await wait('ready');
 assert.deepEqual(errors,[]);console.log('Checks passed.');
}finally{await b.close();server.kill()}
