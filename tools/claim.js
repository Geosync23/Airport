// node claim.js [seconds]: the ground floor without pictures: how long arriving passengers take, who is stuck, and who stands inside something solid
const secs=+process.argv[2]||500;
require('./browser')([['claim',`(async()=>{const s=AL.sim,P=s.P,L=AL.L,H=L.H,st={},done=[];let inC=0,obs=0,n=0;const m=AL.play_.MAP.f0;const hit={};
 for(let i=0;i<${secs}*10;i++){s.step();if(i%20===0){for(let q=0;q<P.cap;q++){if(!P.on[q]||P.lvl[q]!==0)continue;const x=P.x[q],z=P.z[q];if(z>-84||z<-203||Math.abs(x-H)>99)continue;n++;const c=m.a[Math.floor((z-m.z0)/.25)*m.w+Math.floor((x-m.x0)/.25)]&1;if(c&&P.act[q]!==2){obs++;const k=Math.round((x-H)/4)*4+','+Math.round(z/4)*4;hit[k]=(hit[k]||0)+1;}
  const e=st[q]||(st[q]={x,z,t:s.t});if(Math.hypot(e.x-x,e.z-z)>1){e.x=x;e.z=z;e.t=s.t;}}for(const q in st)if(!P.on[q]||P.lvl[q]!==0)delete st[q];}}
 const stuck=Object.entries(st).filter(([q,e])=>s.t-e.t>250&&s.person[q]&&s.person[q].kind==='arr').map(([q,e])=>[(e.x-H).toFixed(0),e.z.toFixed(0),s.person[q].doing]);
 return {inHall:Object.keys(st).length,stuck:stuck.slice(0,8),nStuck:stuck.length,insideSolid:(100*obs/n).toFixed(2)+'%',where:Object.entries(hit).sort((a,b)=>b[1]-a[1]).slice(0,10)};})()`]],{stuck:200});
