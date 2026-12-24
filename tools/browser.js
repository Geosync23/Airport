/* Browser harness. require('./browser')(shots, {page, size, touch, pictures, out}). shots: [[name, "js expression, may be a promise"], ...]
   window.TEST=1 stops the page's own loop: call AL.app.frame(dt) yourself. At most 3 browsers run at once on this machine (others wait for a slot). */
const fs=require('fs'),path=require('path'),http=require('http');
let chromium;try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/node22/lib/node_modules/playwright'));}
const root=path.join(__dirname,'..'),three=path.join(__dirname,'node_modules/three/build/three.min.js'),SLOTS=+process.env.PB_SLOTS||process.env.SLOTS||3;
const alive=p=>{try{process.kill(p,0);return true;}catch(e){return false;}};
const slot=async()=>{for(let n=0;;n++){for(let i=0;i<SLOTS;i++){const f='/tmp/pb_slot_'+i;try{fs.writeFileSync(f,String(process.pid),{flag:'wx'});process.on('exit',()=>{try{fs.unlinkSync(f);}catch(e){}});for(const s of ['SIGTERM','SIGINT'])process.on(s,()=>process.exit(1));return;}catch(e){let p=0;try{p=+fs.readFileSync(f,'utf8');}catch(_){}if(p&&!alive(p))try{fs.unlinkSync(f);}catch(_){}}}if(n===20)console.log('(waiting for a browser slot)');await new Promise(r=>setTimeout(r,500));}};
module.exports=async(shots,o={})=>{ await slot(); const out=o.out||path.join(__dirname,'out'); fs.mkdirSync(out,{recursive:true});
 const srv=http.createServer((q,s)=>{const u=q.url.split('?')[0];fs.readFile(root+(u==='/'?'/index.html':u),(e,d)=>{s.writeHead(e?404:200,{'content-type':u.endsWith('.js')?'text/javascript':'text/html'});s.end(d);});}).listen(0);
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const ctx=await b.newContext({viewport:o.size||{width:1000,height:620},hasTouch:!!o.touch,isMobile:!!o.touch});const p=await ctx.newPage();
 let bad=0,errs=0,up=0;p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|404|ERR_FAILED/.test(m.text())){errs++;if(errs<12)console.log('CONSOLE',m.text().slice(0,500));}if(m.type()==='error'&&/Error:/.test(m.text())&&!/ERR_FAILED/.test(m.text()))bad=1;});p.on('pageerror',e=>{errs++;if(!up)bad=1;if(errs<12)console.log('ERROR',(e.stack||e).toString().slice(0,700));});
 await p.route(/jsdelivr|googleapis/,r=>r.request().url().includes('three')?r.fulfill({path:three,contentType:'text/javascript'}):r.abort());await p.addInitScript('window.TEST=1');
 const t0=Date.now();await p.goto(`http://localhost:${srv.address().port}/${o.page||'index.html'}`);for(let i=0;i<240&&!bad;i++){if(await p.evaluate('!!window.ready').catch(()=>0))break;await new Promise(r=>setTimeout(r,250));}
 up=1;console.log(bad?'FAILED TO START':'ready',((Date.now()-t0)/1000).toFixed(0)+'s');
 /* a step that takes too long is probably an endless loop: stop the page where it is and say which lines it is on, then give up */
 let cd=null;try{cd=await p.context().newCDPSession(p);await cd.send('Debugger.enable');cd.on('Debugger.paused',e=>{console.log('STUCK in:');for(const f of e.callFrames.slice(0,9))console.log('  '+(f.functionName||'?')+' '+f.url.split('/').pop()+':'+(f.location.lineNumber+1)+':'+f.location.columnNumber);process.exit(3);});}catch(e){}
 const stuck=()=>{if(cd)cd.send('Debugger.pause').catch(()=>{});};
 if(!bad)for(const [n,f] of shots){const t=Date.now();const dog=setTimeout(stuck,(+process.env.STUCK||o.stuck||45)*1000);try{const r=typeof f==='function'?await f(p):await p.evaluate(f);console.log(n,typeof r==='string'?r:JSON.stringify(r),Date.now()-t+'ms');}catch(e){errs++;console.log(n,'FAILED',e.message.slice(0,500));}clearTimeout(dog);if(o.pictures&&n[0]!=='~')await p.screenshot({path:path.join(out,n+'.png')});}
 console.log('errors',errs);await b.close();srv.close();return errs; };
