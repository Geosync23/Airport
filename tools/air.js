const l=console.log;console.log=()=>{};const mins=+process.argv[2]||12;process.argv[2]=94;process.argv[3]=1;const s=require('./ap.js');console.log=l;const L=AL.L,P=s.P;
const near={},rides=[0,0],t0=new Map(),wait=[],ride=[];let mx=0,mq=0;const m0={...s.stats},veh={};const trips=[0,0];let ls=s.air.map(a=>a.stop);
const doing=new Map();
for(let i=0;i<mins*600;i++){s.step();
 s.air.forEach((a,j)=>{if(a.stop!==ls[j]){if(a.stop<0)trips[j]++;ls[j]=a.stop;}mx=Math.max(mx,a.load);});mq=Math.max(mq,...s.airQ.flat().map(q=>q.length));
 for(const p of s.person)if(p){const d=p.doing||'',k=/^Waiting for the air/.test(d)?1:/^Riding the air/.test(d)?2:0,o=doing.get(p)||[0,s.t];if(k!==o[0]){if(o[0]===1&&k===2)wait.push(s.t-o[1]);if(o[0]===2)ride.push(s.t-o[1]);doing.set(p,[k,s.t]);}}
 if(i%3===0)for(const [x,z] of L.air.feet){for(const v of s.veh)if(v.on&&v.y<2){const d=Math.hypot(v.x-x,v.z-z);if(d<3.2){const k='leg '+(x|0)+','+(z|0)+' '+v.type;near[k]=Math.min(near[k]||9,+d.toFixed(1));}}
  for(const p of s.planes)if(p.on&&p.y<3){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz>600)continue;const S=Math.sin(p.yaw),C=Math.cos(p.yaw),f=-(dx*S+dz*C),q=Math.abs(dx*C-dz*S);if((Math.abs(f)<20&&q<3)||(f<6-q*.45+1&&f>-3-q*.35&&q<18.5&&f>-10)||(f<-13&&f>-20&&q<7)){const k='PLANE leg '+(x|0)+','+(z|0)+' '+p.mode;near[k]=(near[k]||0)+1;}}}
}
const av=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(0)+' (max '+Math.max(...a).toFixed(0)+', n '+a.length+')':'-';
l('trips',trips,'maxload',mx,'maxq',mq,'wait',av(wait),'ride',av(ride));l('near',JSON.stringify(near));
l('missed',s.stats.missed-m0.missed,'boarded',s.stats.board-m0.board,'dep',s.stats.dep-m0.dep,'late',s.stats.late-m0.late,'people',s.person.filter(Boolean).length);
const byc={};for(const p of s.person)if(p&&p.role===0){const k=p.fr;byc[k]=(byc[k]||0)+1;}l('per frame',JSON.stringify(byc));
const stuck=s.person.filter(p=>p&&(P.lvl[p.i]===5)&&!p.path&&!/air train/.test(p.doing||'')).slice(0,5).map(p=>[p.doing,p.x|0,p.z|0]);l('odd',JSON.stringify(stuck));
const A=[0,0,0,0],B=[0,0,0,0];for(const p of s.person)if(0)A[0]++;
