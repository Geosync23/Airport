// node curb.js [seconds]: how the kerbs do, without pictures: use of the shuttle stops, app rides, drop-off roads, queues, and vehicles or people who stand still too long
const secs=+process.argv[2]||600,l=console.log;console.log=()=>{};process.argv[2]=94;process.argv[3]=30;const s=require('./ap.js');console.log=l;const H=198,P=s.P,st={},vs={};let app=0,sh=0,left=0,by=0;const notes={};
const T0=s.t;let occ=0,occN=0,out=0;for(let i=0;i<secs*10;i++){s.step();if(i%50)continue;occN++;occ+=s.stalls.filter(q=>q.by&&q.by.open).length;out+=s.veh.filter(v=>v.on&&v.lvl===4&&v.z<-222&&v.z>-233&&v.v<.2).length;
 for(const v of s.veh){if(!v.on||!v.path){delete vs[v.id];continue;}const e=vs[v.id]||(vs[v.id]={x:v.x,z:v.z,t:s.t});if(Math.hypot(v.x-e.x,v.z-e.z)>3){e.x=v.x;e.z=v.z;e.t=s.t;}e.v=v;e.l=s.t;}
}
const stuck=Object.values(vs).filter(e=>e.l>s.t-6&&s.t-e.t>40).map(e=>[e.v.type,(e.v.x-H).toFixed(0),(e.v.z+72).toFixed(0),(s.t-e.t).toFixed(0)]);
l({t:(s.t-T0).toFixed(0),app:s.stats.app,shuttle:s.stats.shut,appLost:s.stats.appLost,stallsInUse:(occ/occN).toFixed(1),outerKerb:(out/occN).toFixed(1),taxiQueue:s.taxiQ.a.length,shuttleWait:s.shut.map(q=>q.q),stuckVehicles:stuck.length,stuck:stuck.slice(0,10),people:P.n,missed:s.stats.missed,board:s.stats.board});
{const B=AL.L.LAND.bays,up=B.map((b,i)=>b.s?i:-1).filter(i=>i>=0);l('deck bays',up.length,'taken',up.filter(i=>s.bays[i]).length,'arrived by car to a deck',(s.deckIn||0),'left',(s.deckOut||0));}
