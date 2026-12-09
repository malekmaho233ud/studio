const http=require('http');
const WSmod=(()=>{try{return require('ws')}catch(e){return global.WebSocket}})();
const CDP=process.argv[2]||'127.0.0.1', PORT=+(process.argv[3]||3000), TOK=process.argv[4]||'';
let ws=null, clients=new Set(), last=null, vw=1280, vh=900, msgId=100;
function get(u){return new Promise((res,rej)=>{http.get(u,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d))}catch(e){rej(e)}})}).on('error',rej)})}
function send(o){try{ws.send(JSON.stringify(o))}catch(e){}}
function push(){if(!last)return;for(const c of clients){try{c.write('--f\r\nContent-Type: image/jpeg\r\nContent-Length: '+last.length+'\r\n\r\n');c.write(last);c.write('\r\n')}catch(e){}}}
function handle(m){
  if(m.method==='Page.screencastFrame'){last=Buffer.from(m.params.data,'base64');send({id:0,method:'Page.screencastFrameAck',params:{sessionId:m.params.sessionId}});push();return}
  if(m.id===1&&m.result&&m.result.cssVisualViewport){vw=Math.round(m.result.cssVisualViewport.clientWidth);vh=Math.round(m.result.cssVisualViewport.clientHeight)}
}
async function connect(){try{const l=await get('http://'+CDP+':9222/json/list');const p=l.find(t=>t.type==='page')||l[0];ws=new WSmod(p.webSocketDebuggerUrl);
const onOpen=()=>{send({id:1,method:'Page.getLayoutMetrics'});send({id:2,method:'Page.enable'});send({id:3,method:'Page.startScreencast',params:{format:'jpeg',quality:60,maxWidth:1280,maxHeight:900,everyNthFrame:1}});setTimeout(()=>send({id:1,method:'Page.getLayoutMetrics'}),1500)};
if(ws.on){ws.on('open',onOpen);ws.on('message',m=>handle(JSON.parse(m)));ws.on('close',()=>setTimeout(connect,2000))}
else{ws.onopen=onOpen;ws.onmessage=e=>handle(JSON.parse(e.data));ws.onclose=()=>setTimeout(connect,2000)}
}catch(e){setTimeout(connect,2000)}}
setInterval(push,1500);
const KEYS={Enter:{k:'Enter',c:'Enter',v:13},Tab:{k:'Tab',c:'Tab',v:9},Backspace:{k:'Backspace',c:'Backspace',v:8},Delete:{k:'Delete',c:'Delete',v:46},Escape:{k:'Escape',c:'Escape',v:27},ArrowUp:{k:'ArrowUp',c:'ArrowUp',v:38},ArrowDown:{k:'ArrowDown',c:'ArrowDown',v:40},ArrowLeft:{k:'ArrowLeft',c:'ArrowLeft',v:37},ArrowRight:{k:'ArrowRight',c:'ArrowRight',v:39},Home:{k:'Home',c:'Home',v:36},End:{k:'End',c:'End',v:35},PageUp:{k:'PageUp',c:'PageUp',v:33},PageDown:{k:'PageDown',c:'PageDown',v:34}};
function keyDown(k,mods,extra){const d=KEYS[k]||{k:k,c:'Key'+k.toUpperCase(),v:k.toUpperCase().charCodeAt(0)};const p={type:'rawKeyDown',modifiers:mods||0,key:d.k,code:d.c,windowsVirtualKeyCode:d.v,nativeVirtualKeyCode:d.v};
 if(mods&&mods&2){p.commands=[]} send({id:++msgId,method:'Input.dispatchKeyEvent',params:p});send({id:++msgId,method:'Input.dispatchKeyEvent',params:{type:'keyUp',modifiers:mods||0,key:d.k,code:d.c,windowsVirtualKeyCode:d.v,nativeVirtualKeyCode:d.v}});}
const PAGE=`<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1"><title>studio</title><style>
*{box-sizing:border-box}body{margin:0;background:#0b0b0d;color:#e8e8ea;font:15px system-ui,-apple-system,Segoe UI,Roboto}
#wrap{padding-bottom:190px}#scr{width:100%;display:block;touch-action:manipulation;background:#000}
#bar{position:fixed;left:0;right:0;bottom:0;background:#17171b;border-top:1px solid #2c2c33;padding:6px}
.row{display:flex;gap:6px;margin-bottom:6px}
input{flex:1;min-width:0;font-size:16px;padding:9px;border-radius:8px;border:1px solid #333;background:#0f0f12;color:#eee}
button{font-size:14px;padding:9px 11px;border-radius:8px;border:1px solid #333;background:#232329;color:#eee;white-space:nowrap}
button:active{background:#3a3a44}b.go{background:#2b6cb0;border-color:#2b6cb0}
.keys{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}
.keys::-webkit-scrollbar{height:0}
#st{font-size:11px;color:#888;padding:2px 2px 0}
</style></head><body>
<div id=wrap><img id=scr src="/stream"></div>
<div id=bar>
 <div class=row><input id=url placeholder="address"><button class=go onclick="nav()">Go</button></div>
 <div class=row><input id=t placeholder="type / paste here" autocomplete=off autocapitalize=off spellcheck=false><button class=go onclick="sendTxt()">Send</button></div>
 <div class=keys>
  <button onclick="key('Enter')">Enter</button>
  <button onclick="key('Tab')">Tab</button>
  <button onclick="key('Backspace')">&#9003;</button>
  <button onclick="key('Delete')">Del</button>
  <button onclick="key('Escape')">Esc</button>
  <button onclick="key('ArrowUp')">&#8593;</button>
  <button onclick="key('ArrowDown')">&#8595;</button>
  <button onclick="key('ArrowLeft')">&#8592;</button>
  <button onclick="key('ArrowRight')">&#8594;</button>
  <button onclick="key('PageUp')">PgUp</button>
  <button onclick="key('PageDown')">PgDn</button>
  <button onclick="combo('a')">Ctrl+A</button>
  <button onclick="combo('c')">Ctrl+C</button>
  <button onclick="pasteBtn()">Paste</button>
  <button onclick="combo('z')">Ctrl+Z</button>
  <button onclick="combo('t')">Ctrl+T</button>
  <button onclick="combo('w')">Ctrl+W</button>
  <button onclick="combo('l')">Ctrl+L</button>
 </div>
 <div id=st>tap the screen to click</div>
</div>
<script>
var T=new URLSearchParams(location.search).get('t')||'';
function q(p){return p+(p.indexOf('?')<0?'?':'&')+'t='+encodeURIComponent(T)}
function sendTxt(){var el=document.getElementById('t');var v=el.value;if(!v)return;fetch(q('/type'),{method:'POST',body:v}).then(function(){el.value=''})}
function key(k){fetch(q('/key?k='+k))}
function combo(k){fetch(q('/combo?k='+k))}
function nav(){var u=document.getElementById('url').value.trim();if(!u)return;if(!/^https?:|^about:/.test(u))u='https://'+u;fetch(q('/nav?u='+encodeURIComponent(u)))}
function pasteBtn(){if(navigator.clipboard&&navigator.clipboard.readText){navigator.clipboard.readText().then(function(v){if(v){fetch(q('/type'),{method:'POST',body:v})}},function(){document.getElementById('t').focus()})}else{document.getElementById('t').focus()}}
document.getElementById('t').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();sendTxt()}});
document.getElementById('url').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();nav()}});
var img=document.getElementById('scr');
img.addEventListener('click',function(e){var r=img.getBoundingClientRect();var x=Math.round((e.clientX-r.left)/r.width*SW);var y=Math.round((e.clientY-r.top)/r.height*SH);fetch(q('/click?x='+x+'&y='+y))});
var SW=1280,SH=900;
fetch(q('/size')).then(function(r){return r.json()}).then(function(j){SW=j.w;SH=j.h;document.getElementById('st').textContent='screen '+j.w+'x'+j.h+' - tap to click'});
</script></body></html>`;
http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
 if(u.pathname==='/stream'){res.writeHead(200,{'Content-Type':'multipart/x-mixed-replace; boundary=f','Cache-Control':'no-store'});clients.add(res);req.on('close',()=>clients.delete(res));push();return}
 if(u.pathname==='/size'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({w:vw,h:vh}));return}
 if(u.pathname==='/type'&&req.method==='POST'){let b='';req.on('data',c=>b+=c);req.on('end',()=>{send({id:++msgId,method:'Input.insertText',params:{text:b}});res.end('ok')});return}
 if(u.pathname==='/key'){keyDown(u.searchParams.get('k'),0);res.end('ok');return}
 if(u.pathname==='/combo'){const k=(u.searchParams.get('k')||'a').toLowerCase();send({id:++msgId,method:'Input.dispatchKeyEvent',params:{type:'rawKeyDown',modifiers:2,key:k,code:'Key'+k.toUpperCase(),windowsVirtualKeyCode:k.toUpperCase().charCodeAt(0),nativeVirtualKeyCode:k.toUpperCase().charCodeAt(0)}});send({id:++msgId,method:'Input.dispatchKeyEvent',params:{type:'keyUp',modifiers:2,key:k,code:'Key'+k.toUpperCase(),windowsVirtualKeyCode:k.toUpperCase().charCodeAt(0),nativeVirtualKeyCode:k.toUpperCase().charCodeAt(0)}});res.end('ok');return}
 if(u.pathname==='/click'){const x=+u.searchParams.get('x'),y=+u.searchParams.get('y');send({id:++msgId,method:'Input.dispatchMouseEvent',params:{type:'mousePressed',x:x,y:y,button:'left',clickCount:1}});send({id:++msgId,method:'Input.dispatchMouseEvent',params:{type:'mouseReleased',x:x,y:y,button:'left',clickCount:1}});res.end('ok');return}
 if(u.pathname==='/nav'){send({id:++msgId,method:'Page.navigate',params:{url:u.searchParams.get('u')}});res.end('ok');return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(PAGE)}).listen(PORT,()=>console.log('live-view up on '+PORT));
connect();
