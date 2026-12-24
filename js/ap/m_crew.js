/* CABIN CREW, the jobs: one full departure, a red-eye arrival, and the purser's view from above. All on real flights; the scenes are in m_cabin.js, m_cabin2.js and m_cabin3.js */
{
const PI=Math.PI,{clamp}=AL,FL=AL.FLOOR,CAB=AL.CAB,{pick,first}=CAB;
/* wait inside the aircraft: watch from a good spot, time runs fast after a moment. shot: aisle, back, window */
const SHOT={aisle:S=>{S.hideIf=(x,z)=>Math.abs(x)<.4&&z<-9.6;S.to(0,FL+1.52,-11.3,PI,-.16,64,{cut:1,pf:86});},back:S=>{S.hideIf=(x,z)=>Math.abs(x)<.4&&z>9.8;S.to(0,FL+1.52,11.3,0,-.16,64,{cut:1,pf:86});},window:S=>{const z=CAB.rowZ(5)-.05;S.hideIf=(x,Z)=>x>0&&Math.abs(Z-z)<.7;S.to(1.02,FL+1.2,z,-PI/2-.32,-.07,58,{cut:1,pf:74});}};
const ride=(until,title,line,shot,slow=3,sp=7)=>({id:'ride',make:(k,mg)=>{ let S=null;const m={st:{state:'ride'},*run(ctx){ if(until())return {score:1}; S=CAB.stage(k,ctx);SHOT[shot](S);k.aim(title,line);const t0=k.time,s0=k.sim.t;yield ()=>until()||k.time-t0>slow;if(!until()){k.G.fast=1;k.speed(sp);yield ()=>until()||k.sim.t-s0>800;k.speed(1);k.G.fast=0;} return {score:1}; },update(){ if(!S)return;const p=S.plane;S.bump=p&&p.mode==='roll'?clamp(p.v/70)*.5:0; },clock:()=>['On board',k.sim.clock?'':'' ,1,0],end(){k.speed(1);k.G.fast=0;}};return CAB.host(m,()=>S);}});
/* play a waiting scene without it counting as a result */
const wait=function*(H,c,...a){ yield* H.play(ride(...a),c); H.results.pop(); };
/* a scene, if it is not too late for it */
const step=function*(H,id,c){ const m=AL.MOMENTS[id]; if(m.gone&&m.gone({...c,plane:c.plane}))return null; return yield* H.play(id,c); };
const ctxOf=(sim,o)=>{ const c={...o,aboard:1};c.G=sim.gates[(o.fl||o.arr).gate];return c; };
/* the plane of a flight can be found only after it has been assigned */
const planeOf=f=>f.plane;
/* a departure that has already left the gate, so the cruise is not far away */
const soonUp=function*(k){ const sim=k.sim,find=()=>sim.flights.filter(f=>f.dir==='D'&&f.shut&&!f.mine&&f.plane&&f.plane.on&&f.plane.dep===f&&f.gate<14&&f.plane.mode!=='air'&&f.plane.y<2&&(f.plane.out||f.plane.mode==='push')).sort((a,b)=>a.tDep-b.tDep)[0]; let f=find()||sim.findFlight({min:44,max:260,test:q=>q.gate<14&&q.plane&&q.plane.on&&q.plane.mode==='stand'})[0]; if(!f)f=yield* AL.getFlight(k,{min:44,max:900,test:q=>q.gate<14}); f.mine=1; return f; };

AL.job({id:'crew',game:'flight',name:'Cabin crew: gate to cruise',line:'From the first hello to thirty-four thousand feet',pitch:'Greet them, pack their bags, arm the doors, do the dance with the belt, and push a trolley past a hundred feet. One of the passengers has a beak.',order:20,go:'Tie the scarf',cast:{look:CAB.LOOK,pack:0},end:H=>{if(H.tidy)H.tidy();H.tidy=null;},
 script:function*(H){ const k=H.k,sim=k.sim; const fl=yield* AL.getFlight(k,{dir:'D',min:172,max:460,test:f=>f.gate<14&&f.plane&&f.plane.on&&f.plane.mode==='stand'}); const p=planeOf(fl); fl.holdFor={line:1}; const c=ctxOf(sim,{fl,plane:p}); /* also called when the player leaves half way */ H.tidy=()=>{fl.holdFor=null;p.stay=0;p.keepFocus=0;};
  try{ yield* H.title('Cabin crew',fl.no+' to '+fl.city,'You have the front door'); yield* wait(H,c,()=>fl.board&&fl.onboard>=2||fl.shut,'Cabin ready','Boarding starts any minute','aisle',2.5);
   yield* step(H,'cab_greet',c); yield* H.title('Cabin crew','Bags in the lockers','Everything fits. In theory',1.8); yield* step(H,'cab_bins',c);
   yield* wait(H,c,()=>fl.boarded>fl.npax*.7&&AL.MOMENTS.cab_seats.ready({...c,plane:c.plane})||fl.shut&&c.plane.doors.L1<.5,'Still boarding','There is a discussion about a seat','back',1.5); yield* step(H,'cab_seats',c);
   yield* wait(H,c,()=>fl.shut&&p.doors.L1<.05||p.out||p.mode==='push','Nearly full','The last few are on their way','back',2.5); yield* step(H,'cab_doors',c); yield* H.title('Cabin crew','Safety demonstration','In time with the purser',1.8); yield* step(H,'cab_demo',c);
   yield* H.title('Cabin crew','Cabin check','The runway waits for you',1.8); yield* step(H,'cab_secure',c); p.stay=1; fl.holdFor=null; AL.cabinSay('Purser','Cabin secure, captain. Whenever you like.',3.5);
   yield* wait(H,c,()=>p.mode==='roll'&&p.v>3&&p.out||p.y>3,'Take your seat','Cabin crew, seats for take-off','window',4,6); yield* wait(H,c,()=>p.y>220||fl.status==='Cruise','Take-off','Hands on your knees, eyes on the cabin','window',16,4); yield* wait(H,c,()=>fl.status==='Cruise','Climbing','Trolleys in a minute','aisle',2.5,9);
   yield* H.title('Cabin crew','Service','Six things, one hundred people',1.8); yield* step(H,'cab_trolley',c); yield* step(H,'cab_bumps',c); yield* step(H,Math.random()<.6?'cab_puffin':'cab_talk',c); yield* step(H,'cab_medic',c);
   const s=H.total(); H.finish({title:['The letters have begun','We did get there','They clapped, a bit','The best flight they ever had'][s>=.82?3:s>=.6?2:s>=.35?1:0],text:s>=.6?'Somebody drew you on a sick bag, with wings. It is going on the fridge.':'You found the last coffee cup in your own hood.'}); }
  finally { H.tidy(); } }});

AL.job({id:'redeye',game:'flight',name:'Red-eye arrival',line:'Everybody is asleep. Until they are not',pitch:'The last half hour of a night flight. Answer the bells in the dark, get the cabin ready before the wheels come down, and give everybody back what they forgot.',order:21,go:'Dim the lights',cast:{look:CAB.LOOK,pack:0},end:H=>{if(H.tidy)H.tidy();H.tidy=null;},
 script:function*(H){ const k=H.k,sim=k.sim; const a=yield* AL.getFlight(k,{dir:'A',min:325,max:900,test:(f,G)=>f.gate<14}); a.long=1; k.G.cine=true; yield* AL.hurry(k,()=>planeOf(a)&&planeOf(a).on&&planeOf(a).mode==='air'&&planeOf(a).arr===a,a.no+' from '+a.city+' is on its way in',10); k.G.cine=false; const p=planeOf(a),c=ctxOf(sim,{arr:a,fl:null,plane:p}),old=AL.S.cabin; H.tidy=()=>{AL.S.cabin=old;a.gap=0;p.keepFocus=0;};
  try{ AL.S.cabin=2; yield* H.title('Cabin crew',a.no+' from '+a.city,'Quiet, please. They are asleep'); yield* step(H,'cab_bell',c); AL.S.cabin=old; yield* step(H,'cab_medic2',c); AL.S.cabin=2; yield* wait(H,c,()=>p.mode!=='air'||p.x>-15000,'Still dark','Not long now','aisle',2.5,6); yield* H.title('Cabin crew','Ready for landing','One walk down the aisle',1.8); yield* step(H,'cab_land',c); AL.S.cabin=old;
   yield* wait(H,c,()=>p.mode!=='air'||p.x>-2600,'Take your seat','Cabin crew, seats for landing','window',3,5); yield* wait(H,c,()=>p.mode!=='air'&&p.v<32,'Landing','Nearly home','window',40,2); yield* wait(H,c,()=>p.mode==='stand'&&a.tOn!==undefined,'Taxiing in','Please stay in your seats. Please','back',3,8); a.gap=1.15; yield* step(H,'cab_bye',c); H.finish({text:H.total()>=.6?'They slept, they landed, they left with both shoes.':'The lost property shelf is full. It is a small shelf.'}); }
  finally { H.tidy(); } }});

AL.job({id:'purser',game:'flight',name:'Purser',line:'Three colleagues, one very narrow aisle',pitch:'The roof is off and you run the whole cabin from above. Send Pip, Maude and Otis to the bells, and keep the trolley moving. Nobody can get past the trolley.',order:22,go:'Take the lid off',cast:{look:CAB.LOOK,pack:0},end:H=>{if(H.tidy)H.tidy();H.tidy=null;},
 script:function*(H){ const k=H.k,sim=k.sim; const fl=yield* soonUp(k),p=planeOf(fl),c=ctxOf(sim,{fl,plane:p}); H.tidy=()=>{p.stay=0;p.keepFocus=0;};
  try{ p.stay=1; yield* H.title('Purser',fl.no+' to '+fl.city,'Your cabin, your crew'); yield* wait(H,c,()=>{if(fl.shut)p.stay=1;return fl.status==='Cruise';},'On the way up','The service starts in the cruise','window',5,9); if(fl.status==='Cruise'){ yield* H.play('cab_purser',c); yield* H.title('Purser','Second service','They are thirsty again. All of them',2); yield* H.play('cab_purser',{...c,level:1,secs:90}); }
   const r=H.results.filter(q=>q.id==='cab_purser'); H.finish({rows:r.map((q,i)=>[i?'Second service':'First service',q.note||'']),text:H.total()>=.8?'Pip wants to know if you ever blink.':'Otis is still behind the trolley. Somebody should tell him.'}); }
  finally { H.tidy(); } }});
}
