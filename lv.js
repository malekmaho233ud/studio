const http=require('http');
const WSmod=(()=>{try{return require('ws')}catch(e){return global.WebSocket}})();
const CDP=process.argv[2]||'127.0.0.1', PORT=+(process.argv[3]||3000), TOK=process.argv[4]||'';
let ws=null, clients=new Set(), last=null;
function get(u){return new Promise((res,rej)=>{http.get(u,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d))}catch(e){rej(e)}})}).on('error',rej)})}
function send(o){try{ws.send(JSON.stringify(o))}catch(e){}}
function push(){if(!last)return;for(const c of clients){try{c.write('--f\r\nContent-Type: image/jpeg\r\nContent-Length: '+last.length+'\r\n\r\n');c.write(last);c.write('\r\n')}catch(e){}}}
function handle(m){if(m.method==='Page.screencastFrame'){last=Buffer.from(m.params.data,'base64');send({id:0,method:'Page.screencastFrameAck',params:{sessionId:m.params.sessionId}});push()}}
async function connect(){try{const l=await get('http://'+CDP+':9222/json/list');const p=l.find(t=>t.type==='page')||l[0];ws=new WSmod(p.webSocketDebuggerUrl);
const onOpen=()=>{send({id:1,method:'Page.enable'});send({id:2,method:'Page.startScreencast',params:{format:'jpeg',quality:65,maxWidth:1000,maxHeight:900,everyNthFrame:1}})};
if(ws.on){ws.on('open',onOpen);ws.on('message',m=>handle(JSON.parse(m)));ws.on('close',()=>setTimeout(connect,2000))}
else{ws.onopen=onOpen;ws.onmessage=e=>handle(JSON.parse(e.data));ws.onclose=()=>setTimeout(connect,2000)}
}catch(e){setTimeout(connect,2000)}}
setInterval(push,1500);
const PAGE='<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>studio</title><style>body{margin:0;background:#111;color:#eee;font:14px system-ui}img{width:100%;display:block}#b{position:fixed;bottom:0;left:0;right:0;background:#222;padding:8px;display:flex;gap:6px}#t{flex:1;font-size:16px;padding:8px}button{font-size:16px;padding:8px 10px}</style><img id=i src="/stream"><div id=b><input id=t placeholder="type here"><button onclick="go()">Send</button><button onclick="k(1)">Enter</button><button onclick="k(2)">Tab</button><button onclick="k(3)">Del</button></div><script>var T=new URLSearchParams(location.search).get("t")||"";var K=["","Enter","Tab","Backspace"];function go(){var v=document.getElementById("t").value;if(!v)return;fetch("/type?t="+T,{method:"POST",body:v}).then(function(){document.getElementById("t").value=""})}function k(n){fetch("/key?t="+T+"&k="+K[n])}document.getElementById("i").addEventListener("click",function(e){var r=e.target.getBoundingClientRect();var x=Math.round((e.clientX-r.left)/r.width*1000);var y=Math.round((e.clientY-r.top)/r.height*900);fetch("/click?t="+T+"&x="+x+"&y="+y)});</script>';
http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
if(u.pathname==='/stream'){res.writeHead(200,{'Content-Type':'multipart/x-mixed-replace; boundary=f','Cache-Control':'no-store'});clients.add(res);req.on('close',()=>clients.delete(res));push();return}
if(u.pathname==='/type'&&req.method==='POST'){let b='';req.on('data',c=>b+=c);req.on('end',()=>{send({id:10,method:'Input.insertText',params:{text:b}});res.end('ok')});return}
if(u.pathname==='/key'){const key=u.searchParams.get('k');const codes={Enter:13,Tab:9,Backspace:8};
send({id:11,method:'Input.dispatchKeyEvent',params:{type:'rawKeyDown',windowsVirtualKeyCode:codes[key]||0,key:key}});
send({id:12,method:'Input.dispatchKeyEvent',params:{type:'keyUp',windowsVirtualKeyCode:codes[key]||0,key:key}});res.end('ok');return}
if(u.pathname==='/click'){const x=+u.searchParams.get('x'),y=+u.searchParams.get('y');
send({id:13,method:'Input.dispatchMouseEvent',params:{type:'mousePressed',x:x,y:y,button:'left',clickCount:1}});
send({id:14,method:'Input.dispatchMouseEvent',params:{type:'mouseReleased',x:x,y:y,button:'left',clickCount:1}});res.end('ok');return}
res.writeHead(200,{'Content-Type':'text/html'});res.end(PAGE)}).listen(PORT,()=>console.log('live-view up on '+PORT));
connect();
