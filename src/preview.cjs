// Scoped LAN preview for the single greeting card. No directory listing.
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const token='/'+require('node:crypto').randomBytes(16).toString('hex');
const localTest=process.argv.includes('--test');
const card=fs.readFileSync(path.join(__dirname,'index.html'));
const adapter=Object.entries(os.networkInterfaces()).filter(([name])=>!/Virtual|VMware|Loopback|WSL|vEthernet/i.test(name))
  .sort(([a],[b])=>Number(/Wi-Fi|WLAN/i.test(b))-Number(/Wi-Fi|WLAN/i.test(a)))
  .flatMap(([,items])=>items).find(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address));
if(!adapter&&!localTest){console.error('请先将这台电脑连上家庭 Wi-Fi，再重新运行。'); process.exit(1)}
const address=localTest?'127.0.0.1':adapter.address;
const server=http.createServer((request,response)=>{
  if(request.url!==token||!['GET','HEAD'].includes(request.method)){
    response.writeHead(404); response.end();return;
  }
  response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
  response.end(card);
});
server.listen(0,address,()=>{
  const link='http://'+address+':'+server.address().port+token;
  const qr=new QRCode({content:link,padding:4,width:300,height:300,ecl:'M'}).svg();
  const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>手机预览</title>
  <style>body{margin:0;background:#051831;color:#fff7d4;display:grid;place-content:center;text-align:center;min-height:100vh;font-family:system-ui}h1{font:normal 30px serif}svg{margin:12px auto;display:block;border-radius:12px}p{line-height:1.8;color:#e9f2ff}a{color:#b1f4f2}</style>
  <h1>用手机打开圣诞贺卡</h1><p>手机和电脑连上同一个 Wi-Fi，再用手机相机扫码。</p>${qr}
  <p>只在你信任的网络中使用。关闭命令窗口后，链接失效。<br>如果手机无法访问，请检查网络是否允许设备互访。</p>
  <a href="${link}">${link}</a></html>`;
  const dashboard=http.createServer((req,res)=>{
    if(req.url!=='/'||req.headers.host!=='127.0.0.1:'+dashboard.address().port){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end(html);
  });
  dashboard.listen(0,'127.0.0.1',()=>{
    const home='http://127.0.0.1:'+dashboard.address().port+'/';
    console.log('扫码页 '+home+'\n手机地址 '+link+'\n保持窗口开启。按 Ctrl+C 结束预览。');
    if(!localTest&&process.platform==='win32')require('node:child_process').spawn('explorer.exe',[home],{windowsHide:true});
  });
});
