// node pilquit.js game "cond" ...: autopilot plays until cond(moment) is true, the player leaves, then the airport runs on for 5 minutes of its own time
const [,,m,...L]=process.argv;const S=[];
S.push(['boot',`(()=>{const A=AL.app;window.G=AL.play_;A.ren.render=()=>{};window.TT=0;window.tq=[];window.setTimeout=(f,t)=>{tq.push([TT+(t||0)/1000,f]);return tq.length;};window.f1=()=>{A.frame(1/30);TT+=1/30;for(const q of tq.slice())if(q[0]<=TT){tq.splice(tq.indexOf(q),1);q[1]();}};return 1})()`]);
L.forEach((c,i)=>{ S.push(['play '+c,`(()=>{window.hit=0;window.ok=(${c});G.startMode('${m}');G.bot({skill:1});return 1})()`]);
 for(let j=0;j<32;j++)S.push(['.',`(()=>{for(let n=0;n<450&&!hit;n++){hit=ok(G.mode&&G.mode.state&&G.mode.state.moment||{});if(!hit)f1();}return ''})()`]);
 S.push(['leave',`(()=>{window.pl=AL.sim.hero.plane;window.at=()=>pl?[pl.mode,pl.x|0,pl.y|0,pl.z|0,'on'+pl.on,'pilot'+!!pl.pilot].join('/'):'none';const a=at();G.quit();return ['hit '+!!hit,TT|0,AL.sim.t|0,a,'after '+at(),'hideP '+AL.hideP,'cine '+G.cine,'noPA '+AL.noPA]})()`]);
 for(let j=0;j<8;j++)S.push(['  later',`(()=>{const s=AL.sim,e=s.t+40;let w=0;while(s.t<e&&w++<1500)f1();const rw=AL.sim.rw;return [s.t|0,at(),'runway '+(rw&&rw.line===pl?'held by us':'free of us'),'departures using it '+s.planes.filter(q=>q.on&&q!==pl&&q.out&&q.mode==='roll'&&q.y<400).length]})()`]); });
require('./noshot')(S,'index.html');
