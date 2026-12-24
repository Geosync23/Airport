// drive the game with the autopilot, no rendering: node pl.js '{"run":1}' maxSeconds [shotPrefix t1,t2..]
const [,,o='{}',max='700']=process.argv;
const step=n=>`(async()=>{const A=AL.app,G=AL.play_,R=A.ren;if(!window.rr){window.rr=R.render;R.render=()=>{};window.log=[];window.TT=0;window.tq=[];window.setTimeout=(f,t)=>{tq.push([TT+(t||0)/1000,f]);return tq.length;};G.start(0);G.bot(${o});window.lg='';}
let n=0;while(n++<${n}){A.frame(1/30);TT+=1/30;for(const q of tq.slice())if(q[0]<=TT){tq.splice(tq.indexOf(q),1);q[1]();}const s=G.state();window.phs=window.phs||'';if(s.ph!==phs){phs=s.ph;log.push('   PHASE '+phs+' '+(TT|0));}const k=s.goal+'|'+(s.ask||s.cur||'')+'|'+s.mode;if(k!==lg){lg=k;log.push(TT.toFixed(0)+'s '+k+' @'+s.x+','+s.z+' left '+s.left);}if(document.querySelector('#pover.en'))break;}
const l=log.splice(0);return [document.querySelector('#pover.en h2')?.textContent||0,TT|0,JSON.stringify(G.state()).slice(0,400),...l];})()`;
const shots=[];for(let i=0;i<max/40;i++)shots.push(['pl'+i,step(1200)]);
const orig=console.log;let stop=0;console.log=(...a)=>{if(stop)return;const s=a[1];try{const j=JSON.parse(s);orig(a[0],j[0],j[1],j[2],a[2]);j.slice(3).forEach(x=>orig('   ',x));if(j[0]){stop=1;process.exit();}}catch(e){orig(...a);}};
require('./noshot')(shots,'index.html');
