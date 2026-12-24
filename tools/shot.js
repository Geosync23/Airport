const {chromium}=require('playwright'),http=require('http'),fs=require('fs');
const root='/home/user/airliner',tdir=__dirname;
module.exports=async(shots,page0='ext.html',size={width:1000,height:620})=>{
 const srv=http.createServer((q,s)=>{const u=q.url.split('?')[0];const f=u==='/three.js'?tdir+'/node_modules/three/build/three.min.js':fs.existsSync(tdir+u)&&u!=='/'?tdir+u:root+(u==='/'?'/index.html':u);fs.readFile(f,(e,d)=>{s.writeHead(e?404:200,{'content-type':u.endsWith('.js')?'text/javascript':'text/html'});s.end(d);});}).listen(0);
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:size});
 p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|404/.test(m.text())&&console.log('C',m.text().slice(0,500)));let bad=0;p.on('console',m=>{if(m.type()==='error'&&/Error:/.test(m.text())&&!/ERR_FAILED/.test(m.text()))bad=1;});p.on('pageerror',e=>{bad=1;console.log('E',e.stack.slice(0,600));});
 await p.route(/jsdelivr|googleapis/,r=>r.request().url().includes('three')?r.fulfill({path:tdir+'/node_modules/three/build/three.min.js',contentType:'text/javascript'}):r.abort());await p.addInitScript('window.TEST=1');
 await p.goto(`http://localhost:${srv.address().port}/${page0}`);for(let i=0;i<240&&!bad;i++){if(await p.evaluate('!!window.ready').catch(()=>0))break;await new Promise(r=>setTimeout(r,250));}
 if(bad){await b.close();srv.close();return;}
 for(const [n,f] of shots){const t=Date.now();try{console.log(n,JSON.stringify(await p.evaluate(f)),Date.now()-t+'ms');}catch(e){console.log(n,e.message.slice(0,400));}await p.screenshot({path:tdir+'/'+n+'.png'});}
 await b.close();srv.close();};
