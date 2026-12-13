// An isolated host for testing Cocos' actual WeChat entry and adapter. No accounts or remote services.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const folder=path.resolve(__dirname,'../temp/test'),root=path.resolve(process.argv[2] || path.join(__dirname,'../wechatgame'));
const output=path.resolve(folder+'/qa/wx'+(process.env.W||390));fs.mkdirSync(output,{recursive:true});
const data={};for(let f of fs.readdirSync(root,{recursive:true})){
 const abs=path.join(root,f);if(!fs.statSync(abs).isFile())continue;
 data[f.replaceAll('\\','/')]=/\.(js|json|bin)$/.test(f)?fs.readFileSync(abs).toString('base64'):true;
}
const server=http.createServer((req,res)=>{
 let f=decodeURIComponent(req.url.split('?')[0]).slice(1);
 if(!f)return res.writeHead(200,{'Content-Type':'text/html'}).end('<meta charset="utf-8"><body style="background:#071d2e;margin:0;overflow:hidden"></body>');
 if(f==='favicon.ico')return res.writeHead(204).end();
 if(!Object.hasOwn(data,f))return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.mp3':'audio/mpeg'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(path.join(root,f)).pipe(res);
});
async function bootstrap({data,w,h,notch}){
 const browser=window,doc=document;
 const keys={},events={},storage={},written={},loaded={};const no=()=>{};
 storage.musicConfigKey=JSON.stringify({bgm_switch:0,bgm_volum:0,sfx_switch:0,sfx_volum:0});
 storage.saveGuildChapter='28';storage.saveLevelKey1=JSON.stringify({Ordinary:10004,Elite:11001,Difficulty:12001});
 const info={brand:'QA',model:'touch',version:'8.0',platform:'android',system:'Android 14',SDKVersion:'3.18.1',language:'zh_CN',windowWidth:w,windowHeight:h,screenWidth:w,screenHeight:h,pixelRatio:3,devicePixelRatio:3,statusBarHeight:notch,safeArea:{top:notch,left:0,right:w,bottom:h-26,width:w,height:h-26-notch}};
 const capsule={top:notch+4,bottom:notch+36,left:w-96,right:w-10,width:86,height:32};
 function normalize(n){return decodeURIComponent(n.replace(/^(\.\/|\/)/,'').split('?')[0])}
 function read(n,encoding){
  let k=normalize(n);if(k in written)return written[k];
  if(typeof data[k]!=='string')throw Error('Missing local asset '+k);
  const b=Uint8Array.from(atob(data[k]),v=>v.charCodeAt(0));return encoding?new TextDecoder().decode(b):b.buffer;
 }
 const file={
  readFileSync:read,writeFileSync(n,v){written[normalize(n)]=v},mkdirSync:no,accessSync(n){return !!data[normalize(n)]},
  readFile(o){let d;try{d=read(o.filePath,o.encoding)}catch(e){o.fail?.({errMsg:e.message});return}setTimeout(()=>o.success?.({data:d}),0)},
  writeFile(o){this.writeFileSync(o.filePath,o.data);o.success?.({})},
  access(o){(data[normalize(o.path)]?o.success:o.fail)?.({})},unlink(o){o.success?.({})},rmdirSync:no
 };
 let main;
 const wx={
  env:{USER_DATA_PATH:'localdata'},getSystemInfoSync:()=>info,getWindowInfo:()=>info,getMenuButtonBoundingClientRect:()=>capsule,
  getOpenDataContext:()=>({postMessage:no}),getFileSystemManager:()=>file,
  createCanvas(){let n=doc.createElement('canvas');if(!main){main=n;n.width=w;n.height=h;doc.body.appendChild(n)}return n},
  createImage(){return new browser.Image()},createInnerAudioContext(){return new Proxy({paused:true,duration:.1},{get:(o,k)=>k in o?o[k]:no})},
  getStorageSync:k=>storage[k]||'',getStorageInfoSync:()=>({keys:Object.keys(storage)}),setStorageSync(k,v){storage[k]=v},removeStorageSync(k){delete storage[k]},
  loadFont(n){const face=new FontFace('TestFont','url("'+n+'")');doc.fonts.add(face);face.load();return 'TestFont'},
  loadSubpackage(o){keys.package=o.name;setTimeout(()=>{req('subpackages/'+o.name+'/game.js');o.success?.({})},0);return {onProgressUpdate:no}},
  setPreferredFramesPerSecond:no,onNetworkStatusChange:no,onAccelerometerChange:no,onAudioInterruptionEnd:no,onAudioInterruptionBegin:no,
  request(o){o.fail?.({errMsg:'Local tests only'})}
 };
 for(const k of ['TouchStart','TouchMove','TouchCancel','TouchEnd','KeyDown','KeyUp','Error','Show','Hide','WindowResize','DeviceOrientationChange']){
  wx['on'+k]=cb=>(events[k]||=[]).push(cb);wx['off'+k]=cb=>{events[k]=(events[k]||[]).filter(x=>x!==cb)};
 }
 const g=browser.G={wx,devicePixelRatio:info.pixelRatio,window:null,document:null,canvas:null,console,performance,requestAnimationFrame:browser.requestAnimationFrame.bind(browser),cancelAnimationFrame:browser.cancelAnimationFrame.bind(browser),setTimeout:browser.setTimeout.bind(browser),clearTimeout:browser.clearTimeout.bind(browser),setInterval:browser.setInterval.bind(browser),clearInterval:browser.clearInterval.bind(browser),require:req,Blob:browser.Blob,URL:browser.URL,WebGLRenderingContext:browser.WebGLRenderingContext};
 g.window=g;g.GameGlobal=g;g.globalThis=g;g.global=g;g.self=g;
 function req(n){
   let k=normalize(n);if(!k.endsWith('.js'))k+='.js';if(k in loaded)return loaded[k].exports;
   const m=loaded[k]={exports:{}};
   const script=read(k,'utf8');
   new Function('game','module','exports','with(game){return (function(){\n'+script+'\n}).call(game)}\n//# sourceURL='+k)(g,m,m.exports);
   return m.exports;
 }
 browser.hook={info,capsule,keys,storage,events,emit(k,p={}){for(const fn of events[k]||[])fn(p)},tap(x,y){const p={identifier:1,clientX:x,clientY:y,pageX:x,pageY:y,x,y};
 this.emit('TouchStart',{touches:[p],changedTouches:[p],timeStamp:Date.now()});this.emit('TouchEnd',{touches:[],changedTouches:[p],timeStamp:Date.now()+45})}};
 req('game.js');
 if(main){main.style.width=w+'px';main.style.height=h+'px';}
 const pill=doc.createElement('div');pill.style.cssText='position:fixed;top:'+capsule.top+'px;left:'+capsule.left+'px;width:86px;line-height:32px;text-align:center;background:#091526bb;border-radius:18px;color:white;font:16px/32px sans-serif';pill.textContent='•••  │  ◉';doc.body.appendChild(pill);
 browser.ui=key=>{let v=g.__require?.('UIManager').default.getViewClass(g.__require('UIPath').UIPath[key]);return v?.node.activeInHierarchy?v:null};
 browser.find=function scan(n,k){if(!n?.activeInHierarchy)return;if(n.name===k)return n;for(let child of n.children){let o=scan(child,k);if(o)return o}};
 browser.el=k=>browser.find(g.cc?.director?.getScene(),k);
 browser.pos=n=>{let cc=g.cc,p=n.convertToWorldSpaceAR(cc.v2()),v=cc.view.getViewportRect();return [(p.x*cc.view.getScaleX()+v.x)*w/main.width,h-(p.y*cc.view.getScaleY()+v.y)*h/main.height]};
}
(async()=>{
 let b,page;let log=[],errors=[];let result;
 const w=+process.env.W||390,h=+process.env.H||844,notch=+process.env.NOTCH||47;
 const shot=async n=>{await page.waitForTimeout(520);await page.screenshot({path:path.join(output,n+'.png'),timeout:6000})};
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH || undefined,args:['--mute-audio','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 page=await b.newPage({viewport:{width:w,height:h},hasTouch:true});page.on('pageerror',e=>{console.error(e.stack?.slice(0,850));errors.push(e.stack)});page.on('console',m=>{log.push(m.text().slice(0,300));if(m.type()==='error')errors.push(m.text().slice(0,300))});
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(bootstrap,{data,w,h,notch});
 const until=(fn,k)=>page.waitForFunction(fn,k,{timeout:15000,polling:110});
 const tap=async k=>{await until(k=>!!el(k),k);await page.waitForTimeout(450);await page.evaluate(k=>{const [x,y]=pos(el(k)),c=hook.capsule;
 if(x>=c.left&&x<=c.right&&y>=c.top&&y<=c.bottom)throw Error('Touch overlaps system menu: '+k);
 if(y>hook.info.safeArea.bottom||y<hook.info.safeArea.top)throw Error('Touch outside vertical safe area: '+k);
 hook.tap(x,y)},k)};
 await until(()=>!!ui('UITop'));await shot('port');
 await tap('QuickSail');await until(()=>el('Launch'));await shot('brief');
 const safe=await page.evaluate(()=>({
   trace:(()=>{let n=el("Launch"),out=[];for(;n;n=n.parent)out.push([n.name,pos(n),n.y,n.height,n.anchorY,n.scale]);return out})(),
   shadeY:el("BattleBrief").convertToNodeSpaceAR(G.cc.Canvas.instance.node.convertToWorldSpaceAR(G.cc.v2())).y,
   rect:G.cc.sys.getSafeAreaRect(),
   top:pos(el('Close'))[1]-el('Close').height/2*el('Body').scale*hook.info.windowHeight/G.cc.Canvas.instance.node.height,
   launch:pos(el('Launch')),menu:hook.capsule.bottom,bottom:hook.info.safeArea.bottom,
 }));
 assert(safe.top>=safe.menu&&safe.launch[1]<safe.bottom&&Math.abs(safe.launch[0]-.62*w)<.18*w,JSON.stringify(safe));
 await tap('Close');await until(()=>!el('BattleBrief'));await tap('QuickSail');await until(()=>el('Launch'));
 const captain=Number(process.env.CAPTAIN||0);
 await tap('ChangeCaptain');await until(()=>el('Assign'));await tap('Captain'+captain);await shot('captain');await tap('Assign');await until(()=>!el('CaptainRoom'));
 await tap('Launch');await until(()=>el('CaptainOrder'));await tap('RecruitTouch');await until(()=>ui('UIBattle')?._recruits>0);
 await until(()=>ui('UIBattle').nodeMonsterBirth.children.some(n=>n.getComponent('Monster')?.canTakeCommandDamage));
 await page.evaluate(()=>hook.tap(...pos(el('CaptainOrder'))));await until(()=>ui('UIBattle').orders>0);
 assert.equal(await page.evaluate(()=>ui('UIBattle').captain),captain);await shot('battle');
 await page.evaluate(()=>hook.emit('Hide'));await page.waitForTimeout(420);await page.evaluate(()=>hook.emit('Show'));await until(()=>!!ui('UIBattleQuit'));await shot('resume');
 await tap('btnContinue');await until(()=>!G.cc.director.isPaused()&&!ui('UIBattleQuit'));
 await tap('btnSuspend');await until(()=>ui('UIBattleQuit'));await tap('btnQuit');await until(()=>!ui('UIBattle'));
 result=await page.evaluate(()=>({package:hook.keys.package,platform:G.cc.sys.platform,ratio:G.cc.view.getDevicePixelRatio(),wx:G.cc.sys.WECHAT_GAME,level:G.__require('DLocal').default.getLevelData()}));
 result.captain=captain;result.h=h;result.w=w;result.orders=true;assert.equal(result.package,'resources');assert.equal(result.platform,result.wx);assert.equal(result.ratio,2);assert.deepEqual(errors,[]);console.log('wx simulation PASS',result);
 }catch(e){console.error(e.stack?.slice(0,750),log.slice(-6));if(page)await shot('failure').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({result,log,errors,ok:!process.exitCode},null,2));await b?.close();server.close()}
})();
