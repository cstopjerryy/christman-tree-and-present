import {build} from 'esbuild';
import {readFileSync as read, writeFileSync as write} from 'node:fs';
import sharp from 'sharp';
const utf=p=>read(p,'utf8');
const data=(mime,b)=>'data:'+mime+';base64,'+b.toString('base64');
const js=await build({entryPoints:['src/show.js'],bundle:true,minify:true,legalComments:'inline',target:'es2020',write:false});
let html=utf('src/card.html').replace('/*STYLE*/',()=>utf('src/style.css')).replace('/*SHOW*/',()=>js.outputFiles[0].text.replaceAll('</script','<\\/script'));
for(const name of ['london','phone','copella','ben','shops','stones','bus']){
 const bytes=name==='copella'?read('assets/copella.png'):await sharp('assets/'+name+'.png').resize({width:name==='bus'?396:name==='ben'?448:name==='stones'?896:1600,withoutEnlargement:true}).webp({quality:['phone','london'].includes(name)?80:92}).toBuffer();
 html=html.replaceAll('@'+name+'@',data(name==='copella'?'image/png':'image/webp',bytes));
}
for(const id of ['fire','pop','glint'])html=html.replace('@'+id+'@',read('assets/'+id+'.mp3').toString('base64'));
html=html.replace('@music@',data('audio/mpeg',read('assets/score.mp3')));
for (const [font,weight] of [['great-vibes',400],['cormorant-garamond',500]]){
 const folder='node_modules/@fontsource/'+font+'/';
 html=html.replace('@'+font+'@',data('font/woff2',read(folder+'files/'+font+'-latin-'+weight+'-normal.woff2')));
}
for(const lib of ['three','@fontsource/great-vibes','@fontsource/cormorant-garamond']){
 html=html.replace('</head>', '<!-- '+utf('node_modules/'+lib+'/LICENSE').replaceAll('--','- -')+' -->\n</head>');
}
write('index.html',html);
const qr='node_modules/qrcode-svg/';
write('phone.cjs','/*'+utf(qr+'LICENSE')+'*/\n'+utf(qr+'lib/qrcode.js')+'\n'+utf('src/preview.cjs'));
write('手机扫码预览.cmd',['@echo off','chcp 65001 >nul','cd /d "%~dp0"','node phone.cjs','if errorlevel 1 pause',''].join('\r\n'));
