/* AIRPORT MANAGER, the game itself without a page. Runs in Node (tools/mgr.js) and in the browser (m_mgr.js).
   AL.MGR.fresh(mode) makes a new saved game M (plain data). AL.MGR.core(M,world,cb) runs it. AL.MGR.world(sim) is the real simulation; tools/mgr.js has a quick stand-in with the same few functions.
   Time: M.abs = minutes since the start of day 1 (day 1 begins at 0). One minute is 5 seconds of motion. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, D=A.MD, clamp=(v,a=0,b=100)=>v<a?a:v>b?b:v, DAY=1440, SEC=5, GAP=41;
const L=()=>A.L, rnd=(a,b)=>a+(b-a)*Math.random(), pick=a=>a[Math.floor(Math.random()*a.length)], sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const NEW={6:0,4:0};
const CAT={landing:'Landing fees',pax:'Passenger fees',shops:'Shops',parking:'Parking and transport',other:'Other',wages:'Wages',running:'Running costs',upkeep:'Repairs',ads:'Advertising',refunds:'Refunds',loans:'Loans',projects:'Openings and upgrades',council:'Council share'};
const INC=['landing','pax','shops','parking','other'], OUT=['wages','running','upkeep','ads','refunds','loans','projects','council'];
const START={0:6,4:5,3:7,1:6,2:8,5:10};
const CAPS={lane:150,rw1:5.4,rw2:17,desk:110};          // people per lane and hour, movements per hour with one and two runways, suitcases per desk and hour
const fresh=(mode='camp',name='')=>{ const M={v:2,mode,abs:DAY+6*60+38,day:1,cash:mode==='free'?60000:14000,pop:mode==='free'?58:24,mood:80,sat:{queue:74,time:78,bags:78,clean:76,shops:mode==='free'?70:48},chap:0,seen:-1,open:{core:1},
  price:{pax:6,rent:20,coffee:1,park:1},ads:0,wage:0,con:[],plan:[],eid:0,staff:{sec:[4,4,2],desk:[3,3,1],ramp:[10,10,5],clean:[2,2,1],eng:[1,1,0]},train:{sec:0,desk:0,ramp:0,clean:0,eng:0},tired:{sec:12,desk:10,ramp:14,clean:12,eng:10},
  wear:{belts:78,bridges:82,scan:80,runway:86,halls:80},dirt:{},up:[],pol:{},loans:[],led:{},days:[],hist:[],log:[],fx:[],ask:null,evAt:DAY+11*60,warn:0,talk:{},won:0,tut:0,tot:{pax:0,flights:0,late:0,missed:0,lost:0},now:{pax:0,flights:0,late:0,missed:0,lost:0,delay:0}};
  const C=core(M,null,{}); if(mode==='free'){ for(const m of D.MOD)M.open[m.id]=1; for(const a of D.AIR)M.con.push({al:a.id,fee:a.fee,happy:66,since:1,till:14+a.id}); const n={0:22,3:22,1:16,2:18,5:18,4:12}; for(const a of D.AIR)for(let i=0;i<n[a.id];i++)C.addFlight(a.id); C.placeAll(); C.matchStaff(); M.train={sec:1,desk:1,ramp:1,clean:1,eng:1}; }
  else { M.con.push({al:0,fee:104,happy:68,since:1,till:14}); for(let i=0;i<6;i++)C.addFlight(0); [[7,[425,615,840,1020]],[6,[525,900]]].forEach(([g,ts])=>ts.forEach(t=>{const e=M.plan.find(e=>e.g<0);e.g=g;e.t=t;})); }
  return M; };

const core=(M,W,cb)=>{
 const C={M,W,CAT,INC,OUT,CAPS,pick,GAP};
 const has=id=>M.up.includes(id), fxOn=C.fxOn=k=>M.fx.some(f=>f.k===k&&f.till>M.abs), tod=C.tod=()=>M.abs%DAY;
 const say=C.say=(who,t,kind='log')=>{ M.log.unshift({at:M.abs,who,t,kind}); if(M.log.length>60)M.log.length=60; if(cb.say)cb.say(who,t,kind); };
 /* ------------------------------------------------ money */
 C.book=(k,v)=>{ if(!v)return; M.cash+=v; M.led[k]=(M.led[k]||0)+v; if(cb.money)cb.money(k,v); }; C.pay=(k,v)=>C.book(k,-v);
 C.fx=(k,min)=>{ M.fx=M.fx.filter(f=>f.k!==k); M.fx.push({k,till:M.abs+min}); }; C.cheer=v=>{ M.pop=clamp(M.pop+v); };
 C.tiredAll=()=>sum(Object.keys(D.DEPT),k=>M.tired[k])/5; C.wearAll=()=>sum(Object.values(M.wear),v=>v)/5;
 C.wageOf=k=>D.DEPT[k].wage*(1+.12*M.wage)*(M.pol.breaks?1.06:1); C.wageDay=()=>sum(Object.keys(D.DEPT),k=>C.wageOf(k)*sum(M.staff[k],v=>v));
 C.runDay=()=>sum(D.MOD,m=>M.open[m.id]?m.run:0); C.adsDay=()=>[0,600,1700,4200][M.ads];
 C.sat=()=>{const s=M.sat;return clamp((s.queue*1.2+s.time*1.2+s.bags+s.clean*.8+s.shops*.8)/5*.8+M.mood*.2);};
 C.sad=()=>M.con.slice().sort((a,b)=>a.happy-b.happy)[0]; C.nightFlights=()=>M.plan.filter(e=>e.g>=0&&(e.t<360||e.t+e.turn>1380)).length>2?1:0;
 C.someFlight=()=>{const e=pick(M.plan.filter(e=>e.g>=0));return e?A_[e.al].name+' '+e.no:'Somebody';};
 const A_=A.AIRNAMES||[{name:'Puffin'},{name:'Mistral Air'},{name:'Northern Lights'},{name:'Sunhop'},{name:'Kestrel Regional'},{name:'Bluefin Airways'}]; C.air=al=>({...D.air(al),name:A_[al].name});
 /* ------------------------------------------------ gates and the timetable */
 C.modOf=g=>D.MOD.find(m=>m.gates&&m.gates.includes(g)); C.gateOpen=g=>!!M.open[C.modOf(g).id]; C.gates=()=>D.MOD.filter(m=>M.open[m.id]&&m.gates).flatMap(m=>m.gates).sort((a,b)=>a-b);
 C.addFlight=al=>{ const a=D.air(al); let no;do{no=100+Math.floor(Math.random()*890);}while(no%10<2||M.plan.some(e=>Math.abs(e.no-no)<2)); const e={id:++M.eid,al,g:-1,t:0,no,city:pick(a.cities),turn:a.turn}; M.plan.push(e); return e; };
 /* why a flight cannot stand there, or '' */
 C.clash=(e,g,t)=>{ if(g<0||!C.gateOpen(g))return 'That gate is closed'; if(t<300)return 'Nobody is up before 05:00'; if(t+e.turn>1435)return 'It has to leave before midnight'; if(M.pol.quiet&&(t<360||t+e.turn>1380))return 'Quiet nights: nothing before 06:00 or after 23:00'; const o=M.plan.find(o=>o!==e&&o.g===g&&t<o.t+o.turn+GAP&&o.t<t+e.turn+GAP); return o?`Too close to ${A_[o.al].name} ${o.no}`:''; };
 /* people and planes per half hour, from the plan */
 C.loadF=()=>clamp(.52+.46*M.pop/100+(M.open.rail?.025:0)+(M.open.link?.025:0)-(M.price.pax-6)*.022,.3,1.02);
 C.fore=()=>{ const f={sec:Array(48).fill(0),mov:Array(48).fill(0),bag:Array(48).fill(0),gnd:Array(48).fill(0)},lf=C.loadF(); for(const e of M.plan)if(e.g>=0){ const n=D.air(e.al).n*lf,d=e.t+e.turn,far=e.g>13?55:0; for(let m=0;m<80;m+=5){const b=Math.floor((d-165-far+m)/30);if(b>=0){f.sec[b]+=n/16;f.bag[Math.max(0,b)]+=n*.4/16;}} f.mov[Math.floor(e.t/30)]++;f.mov[Math.min(47,Math.floor(d/30))]++; for(let m=e.t;m<d;m+=30)f.gnd[Math.min(47,Math.floor(m/30))]++; } return f; };
 C.place=(e,near)=>{ const f=C.fore(),a=D.air(e.al); let best=null,bs=1e9; const early=tod(); for(const g of C.gates())for(let t=a.win[0];t<=a.win[1];t+=15){ if(C.clash(e,g,t))continue; const b=Math.floor(t/30),d=Math.min(47,Math.floor((t+e.turn)/30)); let s=((f.mov[b]+(f.mov[b+1]||0)*.5+f.mov[d]*.7)*(M.open.rw2?5:16))+f.sec[Math.max(0,d-4)]*.12+Math.abs(t-(near===undefined?(a.win[0]+a.win[1])/2:near))*(near===undefined?.004:.2); if(a.need==='b')s+=g>13&&g<22?0:22;else if(a.need==='c')s+=g>21?0:22;else s+=g>13?14:0; s+=rnd(0,6); if(s<bs){bs=s;best=[g,t];} } if(best){e.g=best[0];e.t=best[1];} return !!best; };
 C.placeAll=()=>{let n=0;for(const e of M.plan)if(e.g<0&&C.place(e))n++;return n;};
 /* after a rule changed: send back what no longer fits */
 C.replan=()=>{ let n=0; for(const e of M.plan)if(e.g>=0&&C.clash(e,e.g,e.t)){e.g=-1;n++;} return n; };
 /* ------------------------------------------------ staff */
 C.shift=(m=tod())=>m>=240&&m<720?0:m>=720&&m<1200?1:2;
 C.maxOf=k=>k==='sec'?(M.open.sec3?12:M.open.sec2?8:3):k==='desk'?(M.open.desks?24:12):99;
 C.units=(k,s=C.shift())=>Math.min(C.maxOf(k),Math.floor(M.staff[k][s]/D.DEPT[k].per));
 C.lanes=()=>Math.max(0,C.units('sec')-(fxOn('lanes2')?2:0));
 /* what the plan asks for, per department and shift, in people */
 C.need=()=>{ const f=C.fore(),o={}; const top=(a,s)=>{let m=0;for(let b=0;b<48;b++)if(C.shift(b*30+15)===s)m=Math.max(m,(a[b]+(a[b+1]||a[b]))/1);return m;}; const tot=M.plan.filter(e=>e.g>=0).length;
  for(let s=0;s<3;s++){ const sec=Math.ceil(top(f.sec,s)/(CAPS.lane*(1/C.paceOf('sec')))*1.12),desk=Math.ceil(top(f.bag,s)/(CAPS.desk*(1/C.paceOf('desk')))*1.15),gnd=top(f.gnd,s)/2; const v={sec:sec*2,desk,ramp:Math.ceil(gnd*1.02)*5,clean:Math.ceil(gnd*.55+(gnd?.6:0)),eng:Math.ceil(tot*(s===2?.09:.115))}; for(const k in v)(o[k]=o[k]||[])[s]=Math.min(v[k],C.maxOf(k)*D.DEPT[k].per); } return o; };
 C.matchStaff=()=>{ const n=C.need(); for(const k in n)M.staff[k]=n[k].slice(); };
 C.paceOf=k=>{ const t=1+.55*Math.max(0,M.tired[k]-20)/100,q=1-.07*M.train[k]; let v=t*q*(fxOn('slow')?1.25:1); if(k==='sec'&&has('trays'))v*=.8; if(k==='desk'&&has('drop'))v*=.75; if(k==='ramp')v*=(has('loader')?.84:1)*(fxOn('slowramp')?1.35:1)*(fxOn('fastramp')?.8:1)*(fxOn('gusts')?1.15:1); return v; };
 C.trainCost=k=>[4000,9000,20000][M.train[k]]*(1+sum(M.staff[k],v=>v)/60); C.trainUp=k=>{ if(M.train[k]>2)return; const c=Math.round(C.trainCost(k)); if(M.cash<c)return 'Not enough money'; C.pay('projects',c);M.train[k]++;M.tired[k]=Math.max(0,M.tired[k]-10); return ''; };
 /* ------------------------------------------------ opening things */
 C.canShop=id=>M.open[id]||M.mode==='free'||D.CH.slice(0,M.chap+1).some(c=>c.shop.includes(id)); C.modWhy=m=>m.req&&!m.req.some(r=>M.open[r])?'Needs '+m.req.map(r=>D.MOD.find(q=>q.id===r).n).join(' or '):'';
 C.openMod=id=>{ const m=D.MOD.find(q=>q.id===id); if(M.open[id]||!C.canShop(id))return 'Not yet'; const w=C.modWhy(m);if(w)return w; if(M.cash<m.cost)return 'Not enough money'; C.pay('projects',m.cost);M.open[id]=1; C.cheer(1.5); say('ops',m.n+' is open.','open'); if(cb.opened)cb.opened(m); return ''; };
 /* resting something to save money. Only when nothing is planned there */
 C.closeMod=id=>{ const m=D.MOD.find(q=>q.id===id); if(id==='core')return 'Then we would have to go home'; if(m.gates&&M.plan.some(e=>m.gates.includes(e.g)))return 'There are flights planned there'; if(m.gates&&W&&W.busyAt(m.gates))return 'There is still an aircraft there'; if(id==='rw2'&&(M.open.b||M.open.c))return 'The far concourses need it'; M.rest=M.rest||{};M.rest[id]=1;delete M.open[id]; say('ops',m.n+' is resting.'); return ''; };
 C.costMod=m=>M.rest&&M.rest[m.id]?Math.round(m.cost*.08):m.cost; for(const m of D.MOD)void m;
 { const o=C.openMod; C.openMod=id=>{ const m=D.MOD.find(q=>q.id===id); if(M.rest&&M.rest[id]){ if(M.open[id])return ''; const c=C.costMod(m); if(C.modWhy(m))return C.modWhy(m); if(M.cash<c)return 'Not enough money'; C.pay('projects',c);M.open[id]=1;delete M.rest[id];say('ops',m.n+' is open again.','open');if(cb.opened)cb.opened(m);return ''; } return o(id); }; }
 C.buy=id=>{ const u=D.UP.find(q=>q.id===id); if(has(id))return ''; if(M.cash<u.cost)return 'Not enough money'; C.pay('projects',u.cost);M.up.push(id); say('ops',u.n+': done.'); return ''; };
 C.overhaul=k=>{ const c=C.overCost(k); if(M.cash<c)return 'Not enough money'; if(c<100)return 'It is in fine shape'; C.pay('upkeep',c);M.wear[k]=100; return ''; }; C.overCost=k=>Math.round((100-M.wear[k])*(60+M.plan.length*1.6)/50)*50;
 C.borrow=i=>{ const l=D.LOAN[i]; if(M.loans.length>=2)return 'The bank says two loans are plenty'; C.book('loans',l.amt);M.loans.push({day:l.day,left:l.days,amt:l.amt}); say('fin',`The bank has lent us ${C.usd(l.amt)}. It would like it back.`); return ''; };
 C.usd=v=>(v<0?'-':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US'); C.k=v=>{const a=Math.abs(v);return (v<0?'-':'')+'$'+(a>=1e6?(a/1e6).toFixed(2)+'m':a>=1e5?Math.round(a/1000)+'k':a>=1e4?(a/1000).toFixed(1).replace('.0','')+'k':Math.round(a).toLocaleString('en-US'));};
 /* ------------------------------------------------ airlines */
 C.callers=()=>D.AIR.filter(a=>!M.con.some(c=>c.al===a.id)&&(M.mode==='free'||D.CH.slice(0,M.chap+1).some(c=>c.air.includes(a.id)))&&(!a.need||M.open[a.need]));
 C.limit=(al,sweet)=>{ const a=D.air(al),t=M.talk[al]||(M.talk[al]={m:rnd(-5,6)}); return a.fee+t.m+(M.pop-40)*.25+(sweet==='party'?9:sweet==='turn'?7:0); };
 C.SWEET=[{id:'',n:'Nothing extra',d:'Just the number.'},{id:'party',n:'A launch party',d:'2,500 for balloons. Worth about nine points.'},{id:'turn',n:'A punctuality promise',d:'Free now. Costs 400 for every flight more than half an hour late.'}];
 /* an offer. returns {r:'yes'|'counter'|'no'|'walk',fee,t} */
 C.offer=(al,fee,sweet='')=>{ const a=D.air(al),t=M.talk[al]||(C.limit(al),M.talk[al]); if(t.till>M.abs)return {r:'walk',t:a.walk}; const lim=C.limit(al,sweet); if(fee<=lim){ if(sweet==='party')C.pay('other',2500); M.con.push({al,fee,happy:clamp(62+(lim-fee)*.5),since:M.day,till:M.day+14,vow:sweet==='turn'?1:0}); const n=START[al];for(let i=0;i<n;i++)C.addFlight(al); delete M.talk[al]; C.cheer(2); say('ops',`${A_[al].name} has signed. ${n} flights a day to find room for.`,'good'); if(cb.signed)cb.signed(al); return {r:'yes',t:a.yes,n}; }
  t.tries=(t.tries||0)+1; if(t.tries>=3||fee>lim+45){ t.till=M.abs+DAY*1.2;t.tries=0; return {r:'walk',t:a.walk}; } if(fee<=lim+16)return {r:'counter',fee:Math.floor(lim),t:`${a.counter} ${Math.floor(lim)}%.`}; return {r:'no',t:a.no}; };
 C.more=al=>{ const c=M.con.find(c=>c.al===al),n=M.plan.filter(e=>e.al===al).length,a=D.air(al); if(c.asked===M.day)return {r:0,t:'You have asked once today. '+a.boss.split(' ')[0]+' is thinking.'}; c.asked=M.day; if(c.happy<56)return {r:0,t:'"More? Let us first enjoy the ones we have."'}; if(M.pop<14+n*1.45)return {r:0,t:'"We would, if more people had heard of you."'}; const k=clamp(Math.round(n*.3),2,6); for(let i=0;i<k;i++)C.addFlight(al); return {r:k,t:`"${k} more a day. ${al===3?'Boom.':'Agreed.'}"`}; };
 C.drop=e=>{ M.plan=M.plan.filter(q=>q!==e); const c=M.con.find(c=>c.al===e.al); if(c)c.happy-=9; };
 const leave=c=>{ M.con=M.con.filter(q=>q!==c); M.plan=M.plan.filter(e=>e.al!==c.al); M.talk[c.al]={m:-6,till:M.abs+DAY*3}; C.cheer(-5); say('ops',`${A_[c.al].name} has left us. ${D.air(c.al).boss} took the good pen.`,'bad'); };
 /* ------------------------------------------------ what the simulation reports */
 const ema=(k,v,a)=>{M.sat[k]+=(clamp(v)-M.sat[k])*a;};
 C.meter=(k,v,p)=>{ if(k==='sec'){ ema('queue',118-v*.62,.006);C.secW=(C.secW||60)+(v-(C.secW||60))*.03;M.wear.scan-=.0034; } else if(k==='desk'){ ema('queue',112-v*.6,.003);C.deskW=(C.deskW||20)+(v-(C.deskW||20))*.04; } else if(k==='bag')ema('bags',118-v*.32,.008); else if(k==='lost'){ ema('bags',0,.022);M.now.lost++; } else if(k==='board'){ M.mood+=(v-M.mood)*.008;M.now.pax++;M.tot.pax+=v>50?1:0;M.wear.halls-=.0024; } else if(k==='missed'){ M.now.missed++;M.tot.missed++; if(M.pol.refund){C.pay('refunds',90);C.cheer(-.01);}else C.cheer(-.045); } else if(k==='wc'){ const d=M.dirt[v.id]||0; ema('clean',112-d*1.15,.02); M.dirt[v.id]=Math.min(100,d+.62); if(p&&d>55)p.mood-=(d-50)*.35; } };
 C.sale=v=>{ C.book('shops',v*M.price.rent/100*1.05*(M.pol.local?.85:1)); };
 C.ride=w=>{ C.book('parking',w==='park'||w==='P3'||w==='P4'?13*M.price.park:w==='hire'?10*M.price.park:w==='taxi'?3:w==='car'?1:2.5); };
 C.landed=(e)=>{ const c=M.con.find(c=>c.al===e.al); if(c)C.book('landing',650*c.fee/100); M.wear.runway-=fxOn('gusts')?.6:.22;M.wear.bridges-=.27; if(cb.landed)cb.landed(e); };
 C.departed=(e,delay,n)=>{ const c=M.con.find(c=>c.al===e.al),a=D.air(e.al); delay=Math.max(0,delay); C.book('pax',n*M.price.pax); M.now.flights++;M.tot.flights++;M.now.delay+=delay; if(delay>15){M.now.late++;M.tot.late++;} ema('time',delay<8?100:104-delay*1.35,.07); M.wear.belts-=n*.45*(has('sensor')?.003:.006); if(c){ c.happy=clamp(c.happy+(delay<10?.35:-delay*.018*(a.cares.time||.5))*.8); if(c.vow&&delay>30)C.pay('refunds',400); } if(delay>90)C.pay('refunds',500); if(cb.departed)cb.departed(e,delay,n); };
 /* ------------------------------------------------ choices */
 C.askOf=()=>{ const q=M.ask; if(!q)return null; if(q.id==='more'){const a=C.air(q.al);return {who:'ops',n:a.name+' wants more',t:`${a.boss} would like to fly ${q.k} more a day. "Business is good. Do not let it go to your head."`,air:q.al,c:[{t:`Take all ${q.k}`,d:'They need gates.',go:()=>{for(let i=0;i<q.k;i++)C.addFlight(q.al);const m=M.con.find(c=>c.al===q.al);if(m)m.happy=clamp(m.happy+4);return `${q.k} more ${a.name} flights are waiting on the plan.`;}},{t:'Not yet',d:'Better a few good ones.',go:()=>'You said not yet. That is also an answer.'}]};}
  if(q.id==='renew'){const a=C.air(q.al);return {who:'fin',n:'Contract ends: '+a.name,t:`${a.boss} will sign for two more weeks at ${q.fee}%. It was ${q.old}%. ${q.fee<q.old?'"You know why," they add.':'"We have been treated well," they add.'}`,air:q.al,c:[{t:`Sign at ${q.fee}%`,d:'Two more weeks.',go:()=>{const c=M.con.find(c=>c.al===q.al);if(c){c.fee=q.fee;c.till=M.day+14;}return `${a.name} stays, at ${q.fee}%.`;}},{t:'Hold out for ten more',d:'They may not enjoy it.',go:()=>{const c=M.con.find(c=>c.al===q.al);if(c){c.till=M.day+14;if(c.happy>64){c.fee=q.fee+10;return `They signed at ${c.fee}%, and sighed.`;}c.happy-=16;c.fee=q.fee;return 'They signed at the old number, without a handshake.';}return '';}}]};}
  if(q.id==='final')return {who:'rival',n:'The pen',t:D.FINAL.t,final:1,c:D.FINAL.c.map(c=>({...c,go:()=>{M.won=c.id;return D.FINAL.r[c.id];}}))};
  if(q.id==='bank')return {who:'chair',n:'The till is empty',t:'You owe more than you own. The council can help once. After that, it would have to be somebody else sitting in that chair.',c:[{t:'Take the help',d:'25,000, and some humility.',go:()=>{C.book('other',25000);M.warn=2;C.cheer(-6);return 'The council has paid the bills. The puffin statue is now officially its own.';}},{t:'Manage alone',d:'Brave.',go:()=>{M.warn=2;return 'You said you would manage. Odile has hidden the biscuits.';}}]};
  const e=D.EV.find(e=>e.id===q.id); return e?{...e,t:typeof e.t==='function'?q.t:e.t}:null; };
 C.answer=i=>{ const e=C.askOf(); if(!e)return ''; M.ask=null; const r=e.c[i].go(M,C)||''; for(const k in M.wear)M.wear[k]=clamp(M.wear[k]); for(const c of M.con)c.happy=clamp(c.happy); say(e.who,r); M.evAt=M.abs+rnd(300,660); return r; };
 const trouble=()=>{ if(M.ask||M.abs<M.evAt)return; const h=tod()/60; if(h<6.5||h>20.5)return; const l=D.EV.filter(e=>e.id!==M.lastEv).map(e=>[e,Math.max(0,e.w(M,C))*(e.id==='storm'&&M.mode==='camp'&&D.CH[M.chap]&&D.CH[M.chap].storm?3:1)]); let s=sum(l,q=>q[1])*Math.random(); for(const [e,w] of l){ s-=w; if(s<=0&&w>0){ M.ask={id:e.id,at:M.abs,t:typeof e.t==='function'?e.t(M,C):0};M.lastEv=e.id; if(cb.ask)cb.ask(); return; } } };
 const raise=o=>{ if(M.ask)return false; M.ask={...o,at:M.abs}; if(cb.ask)cb.ask(); return true; };
 /* ------------------------------------------------ the end of a day */
 const close=()=>{ if(M.led.x)delete M.led.x; for(const l of M.loans){C.pay('loans',l.day);l.left--;} M.loans=M.loans.filter(l=>l.left>0); const op=sum(INC,k=>M.led[k]||0)+sum(['wages','running','upkeep','ads','refunds'],k=>M.led[k]||0); if(op>5000)C.pay('council',Math.round((op-5000)*.3)); const n=M.now,led={};for(const k in M.led)led[k]=Math.round(M.led[k]); const d={d:M.day,led,profit:Math.round(op),cash:Math.round(M.cash),pop:+M.pop.toFixed(1),sat:Math.round(C.sat()),parts:Object.fromEntries(Object.entries(M.sat).map(([k,v])=>[k,Math.round(v)])),flights:n.flights,pax:n.pax,late:n.late,missed:n.missed,lost:n.lost,delay:n.flights?Math.round(n.delay/n.flights):0}; M.days.push(d);if(M.days.length>60)M.days.shift();
  for(const c of M.con){ const a=D.air(c.al),w=a.cares; let t=0,s=0;for(const k in w){const v=k==='price'?clamp(80+(a.fee-c.fee)*1.4):M.sat[k];t+=v*w[k];s+=w[k];} t=t/s+(a.fee-c.fee)*.35+(M.open.b||a.need!=='b'?0:-20); const un=M.plan.filter(e=>e.al===c.al&&e.g<0).length; t-=un*4; const bad=M.plan.filter(e=>e.al===c.al&&e.g>=0&&(e.t<a.win[0]||e.t>a.win[1])).length;t-=bad*3; c.happy=clamp(c.happy+(clamp(t)-c.happy)*.22); if(c.happy<14)leave(c); else if(c.happy<30&&!c.sour){c.sour=1;say('ops',`${a.boss} (${A_[c.al].name}) is not happy, and is telling other airlines about it.`,'bad');} else if(c.happy>45)c.sour=0; }
  M.led={};M.now={pax:0,flights:0,late:0,missed:0,lost:0,delay:0}; M.day++;
  if(M.cash<-12000&&!M.warn){M.warn=1;M.ask=null;raise({id:'bank'});} else if(M.cash<-45000&&M.warn===2){M.lost=1;}
  const nw=M.con.find(c=>c.till<=M.day); if(nw&&!M.ask)raise({id:'renew',al:nw.al,old:nw.fee,fee:Math.round(clamp(D.air(nw.al).fee+(M.pop-45)*.3+(nw.happy-60)*.25,60,175))}); if(cb.day)cb.day(d); };
 /* ------------------------------------------------ one minute */
 let mm=Math.floor(M.abs);
 const minute=()=>{ mm++; const m=mm%DAY; if(m===0)close(); if(m===240||m===720||m===1200){ const s=C.shift(m); C.pay('wages',sum(Object.keys(D.DEPT),k=>C.wageOf(k)*M.staff[k][s])); } C.pay('running',C.runDay()/DAY); if(M.ads)C.pay('ads',C.adsDay()/DAY);
  const s=C.shift(m),b=W?W.busy():{}; for(const k in D.DEPT){ const l=b[k]||0; let d=(l-.72)*9/60; if(M.wage<0)d+=.02; if(M.wage>0)d-=.012; if(d>0&&M.pol.breaks)d*=.5; M.tired[k]=clamp(M.tired[k]+Math.max(-.12,d)); }
  /* cleaners go to the worst restroom first, engineers to the worst machine */
  let c=M.staff.clean[s]*.42*(1+.15*M.train.clean)/(1+.5*M.tired.clean/100); const l=Object.keys(M.dirt).sort((a,q)=>M.dirt[q]-M.dirt[a]); for(const k of l){const x=Math.min(c,M.dirt[k]);M.dirt[k]-=x;c-=x;if(c<=0)break;} let e=M.staff.eng[s]*.0135*(1+.2*M.train.eng); const w=Object.keys(M.wear).sort((a,q)=>M.wear[a]-M.wear[q]); for(const k of w.slice(0,2))M.wear[k]=Math.min(100,M.wear[k]+e/2); for(const k in M.wear)M.wear[k]=clamp(M.wear[k]);
  if(m%10===0){ const open=W?W.shops():8,fl=Math.max(1,M.plan.filter(e=>e.g>=0).length); const T=40+38*(1-Math.exp(-open*5/(fl+6)))+(has('water')?7:0)+(M.pol.local?8:0)-(M.price.coffee-1)*38-(M.price.rent-20)*.7-(100-M.wear.halls)*.12; M.sat.shops+=(clamp(T)-M.sat.shops)*.03; const goal=C.sat()+[0,6,11,15][M.ads]+(M.pol.local?3:0)+(M.pol.quiet?2:0)+(M.open.rail?2:0)+(M.open.link?2:0)-(M.price.park-1)*5-8; M.pop=clamp(M.pop+(goal-M.pop)*.0021); }
  if(m%60===0){ M.hist.push([mm,Math.round(M.cash),+M.pop.toFixed(1),Math.round(M.sat.queue),Math.round(M.sat.time)]);if(M.hist.length>240)M.hist.shift(); if(cb.hour)cb.hour(m/60);
   if(m===10*60&&!M.ask){ const h=M.con.filter(c=>c.happy>70&&c.asked!==M.day&&M.pop>16+M.plan.filter(e=>e.al===c.al).length*1.5); if(h.length&&Math.random()<.65&&!M.plan.some(e=>e.g<0)){const c=pick(h);c.asked=M.day;raise({id:'more',al:c.al,k:clamp(Math.round(M.plan.filter(e=>e.al===c.al).length*.25),2,6)});} } }
  if(M.ask&&!['final','bank'].includes(M.ask.id)&&M.abs-M.ask.at>240){const e=C.askOf();C.answer(e?e.c.length-1:0);say('ops','Nobody answered in time, so somebody downstairs decided.');}
 };
 /* the clock of the world has moved to abs */
 C.tick=abs=>{ if(abs>M.abs)M.abs=abs; while(mm<Math.floor(M.abs))minute(); trouble(); M.fx=M.fx.filter(f=>{ if(f.till>M.abs)return true; if(cb.fxEnd)cb.fxEnd(f.k);return false; }); C.check(); };
 /* ------------------------------------------------ chapters */
 C.goals=()=>M.mode==='camp'&&D.CH[M.chap]?D.CH[M.chap].goals.map(g=>{const v=g.f(M,C);return {t:g.t,v,to:g.to,u:g.u,ok:v>=g.to};}):[];
 C.check=()=>{ if(M.mode!=='camp'||M.chap>=D.CH.length||M.seen<M.chap)return; const g=C.goals(); if(!g.every(q=>q.ok)){M.gt=0;return;} if(M.chap===D.CH.length-1){ if(!M.won){if(!M.ask)raise({id:'final'});return;} M.chap++; if(cb.finished)cb.finished(); return; } const c=D.CH[M.chap]; M.chap++; if(c.gift)C.book('other',c.gift); if(cb.chapter)cb.chapter(c,M.chap); };
 /* ------------------------------------------------ what the advisers think. most urgent first */
 C.advice=()=>{ const o=[],a=(p,who,t,go)=>o.push({p,who,t,go}); const un=M.plan.filter(e=>e.g<0).length,n=C.need(),s=C.shift(),L0=C.lanes(); const f=C.fore(),cap=(M.open.rw2?CAPS.rw2:CAPS.rw1); let pk=0,pb=0;for(let b=0;b<47;b++){const v=f.mov[b]+f.mov[b+1];if(v>pk){pk=v;pb=b;}}
  if(un)a(95,'ops',`${un} flight${un>1?'s have':' has'} no gate yet. An airline will only wait so long.`,'plan');
  if(pk>cap*1.15)a(80,'ops',`${Math.round(pk)} aircraft want the runway around ${C.hm(pb*30)}. It manages ${Math.round(cap)} an hour. Move some.`,'plan');
  for(const k in D.DEPT){ const d=D.DEPT[k]; for(let i=0;i<3;i++)if(M.staff[k][i]<n[k][i]*.8-d.per*.5){a(70+(k==='sec'?6:k==='ramp'?5:0),k==='sec'||k==='desk'||k==='clean'?'pax':'ops',`${d.n} is short in the ${D.SHIFT[i].n.toLowerCase()} shift. The plan needs about ${n[k][i]}, we have ${M.staff[k][i]}.`,'staff');break;} if(sum(M.staff[k],v=>v)>sum(n[k],v=>v)*1.6+d.per*2)a(42,'fin',`We pay for more ${d.n.toLowerCase()} than the plan needs. They have started a chess league.`,'staff'); if(M.tired[k]>58)a(66,'ops',`${d.n} is exhausted. Hire, train or give them proper breaks.`,'staff'); }
  for(const k in M.wear)if(M.wear[k]<52)a(64,'ops',`${D.WEAR[k].n}: ${Math.round(M.wear[k])}%. ${D.WEAR[k].d}`,'works');
  if(M.cash<3000)a(88,'fin','The till is nearly empty. A small loan is dull but it is not shameful.','money');
  if(M.sat.clean<55)a(60,'pax','The restrooms are being discussed. Not kindly.','staff'); if(M.sat.queue<55)a(68,'pax','The queue at security has its own weather by now.','staff'); if(M.sat.shops<45)a(40,'pax','There is not enough to eat. People are looking at the ferns.','works');
  const sad=C.sad(); if(sad&&sad.happy<38)a(72,'fin',`${D.air(sad.al).boss} is close to leaving. ${D.air(sad.al).likes} That is all they want.`,'air');
  if(M.price.coffee>1.45)a(38,'town','A coffee costs more than my hat.','money'); if(M.price.pax>10)a(44,'fin','The passenger fee is scaring people away. Lovely margin, though.','money'); if(M.price.park>1.5)a(36,'town','People now park in my street, and wave.','money');
  if(!M.pol.quiet&&C.nightFlights())a(30,'town','The late ones shake the cups in my cupboard. Just saying.','works');
  const c=C.callers()[0]; if(c)a(62,'ops',`${c.boss} of ${A_[c.id].name} is waiting for a call.`,'air');
  if(M.mode==='camp'&&D.CH[M.chap]){ const x=D.MOD.filter(m=>!M.open[m.id]&&C.canShop(m.id)&&!C.modWhy(m)&&C.costMod(m)<=M.cash*.8)[0]; if(x)a(50,'fin',`We could afford to open this: ${x.n}. ${C.usd(C.costMod(x))}.`,'works'); }
  if(M.cash>90000&&M.loans.length===0&&M.ads<2)a(28,'fin','Money is lying about. Advertise, train somebody, buy a radar.','money');
  if(!o.length)a(10,'pax','Nothing to report. I am enjoying it while it lasts.'); return o.sort((x,y)=>y.p-x.p); };
 C.hm=m=>{m=((Math.round(m)%DAY)+DAY)%DAY;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
 /* ------------------------------------------------ a sensible player, for tests, the autopilot and nobody else */
 C.auto=()=>{ if(M.ask){const e=C.askOf();C.answer(M.cash<4000&&e.c.length>1&&!['more','renew','bank','final'].includes(M.ask.id)?1:0);} for(const a of C.callers()){ if(M.talk[a.id]&&M.talk[a.id].till>M.abs)continue; const room=C.gates().length*6.5-M.plan.length; if(room<START[a.id]*.7)continue; let r=C.offer(a.id,Math.round(a.fee+(M.pop-40)*.2+4)); if(r.r==='counter')r=C.offer(a.id,r.fee); }
  const used=M.plan.length,slots=C.gates().length*6.5; if(used<slots*.86)for(const c of M.con)if(c.asked!==M.day&&c.happy>60){C.more(c.al);break;} C.placeAll(); C.matchStaff();
  const cap=C.adsDay(); for(const m of D.MOD)if(!M.open[m.id]&&C.canShop(m.id)&&!C.modWhy(m)&&M.cash>C.costMod(m)*1.12+C.wageDay()*.8){ if(m.gates&&used<slots*.62&&M.mode==='camp'&&!C.goals().some(g=>!g.ok&&/open/i.test(g.t)))continue; C.openMod(m.id); break; }
  if(M.cash>60000)for(const u of D.UP)if(!has(u.id)&&M.cash>u.cost*3.5){C.buy(u.id);break;} if(M.cash>30000)for(const k in M.train)if(M.train[k]<2&&M.cash>C.trainCost(k)*5){C.trainUp(k);break;} M.ads=M.cash>70000?2:M.cash>16000?1:0; for(const k in M.wear)if(M.wear[k]<45&&M.cash>C.overCost(k)*4)C.overhaul(k); if(M.day>2)M.pol.breaks=1; };
 return C; };

/* ================================================================ the real simulation */
const world=sim=>{ const X=sim.X,L=A.L,P=sim.VP,rw=sim.rw,IG=sim.ig; let C=null,M=null,on=0,c0=0,live=[],crews=0,hid=[],watch=[],ct=0; const W={get live(){return live;},get crews(){return crews;}};
 const now=()=>sim.clock0+sim.t/SEC, tOf=a=>sim.t+(a-now())*SEC; W.now=now;
 const mine=(e,day)=>live.some(f=>f.e===e&&f.day===day);
 const launch=(e,day,boot)=>{ const G=sim.gates[e.g],a=C.air(e.al),scale=(W.scale||1); G.turnT=e.turn*SEC; let arr0=day*DAY+e.t; const n=clamp(Math.round(a.n*C.loadF()*rnd(.92,1.07)*scale),12,L.cab.rows*6-4); const pr=IG.mkPair(e.g,tOf(arr0+e.turn),0,{al:e.al,no:e.no,to:e.city,from:e.city,n,na:Math.round(n*rnd(.86,1.05))}); const f={e,day,al:e.al,g:e.g,arr:pr.arr,dep:pr.dep,t0:pr.dep.tDep,st:'due'}; pr.dep.mgr=f; live.push(f); G.todo.push(f);
  if(boot&&boot.stand){ f.stand=1; const w=sim.standOf(e.g),p=IG.mkPlane(e.al,IG.reg()),yw=w.s>0?0:Math.PI; Object.assign(p,{x:w.X,px:w.X,y:0,py:0,z:w.Z,pz:w.Z,yaw:yw,pyaw:yw,mode:'stand',v:0,arr:pr.arr,dep:pr.dep}); f.plane=G.plane=p; pr.arr.tArr=sim.t; } else if(tOf(now())+190>pr.arr.tArr)pr.arr.tArr=sim.t+190;
  X.run(sim.demand(pr.dep,boot?1:0),-1); if(M.open.garage)X.run(IG.meeters(pr.arr),-1); else pr.arr.greet=[]; return f; };
 /* what a gate does all day: take the next flight, bring it in, turn it round */
 function* gate(G){ while(1){ yield ()=>G.todo.length; const f=G.todo.shift(),{arr,dep}=f; G.cur=f; G.next=f; X.run((function*(){yield ()=>dep.tDep-sim.t<370;yield* IG.makeup(G,dep);})()); X.run((function*(){yield ()=>dep.tDep-sim.t<(L.frOf(dep.gate).k?650:520);yield* IG.crewIn(G,dep);})()); let p=f.plane;
   if(!f.stand){ yield ()=>sim.t>=arr.tArr-185; f.st='hold'; yield ()=>!sim.hold.in&&(!rw.R||rw.R.x>-950)&&!(rw.one&&(rw.line||rw.L&&rw.L.x<400))&&!sim.longR; if(rw.one)rw.R=rw.R||1; p=IG.mkPlane(dep.airline,IG.reg()); f.plane=G.plane=p; arr.plane=dep.plane=p;p.arr=arr;p.dep=dep; G.flight=dep;G.arr=arr;dep.gq=G.q; f.st='in'; yield* IG.inbound(p,arr); } else {G.flight=dep;G.arr=arr;dep.gq=G.q;arr.plane=dep.plane=p;}
   f.st='wait'; C.landed(f.e); const w0=sim.t; f.w0=w0; yield ()=>crews<C.units('ramp')||C.units('ramp')===0&&sim.t-w0>500; crews++; f.crew=1; f.st='turn'; if(M.pol.kind)dep.call=0; yield* IG.turn(G,arr,dep,p,false); } }
 sim.nextPair=null; const pushed=G=>{ const f=G.cur; if(!f)return; if(f.crew){f.crew=0;crews=Math.max(0,crews-1);} f.st='out'; G.next=null; C.departed(f.e,(sim.t-f.t0-W.PUSH)/SEC,f.dep.boarded); };
 W.PUSH=95;
 const LEAD=g=>g>13?1010:690;
 /* put new flights on, once a second */
 const feed=()=>{ const a=now(),day=Math.floor(a/DAY); for(const e of M.plan){ if(e.g<0)continue; for(const d of [day,day+1]){ const t=(d*DAY+e.t-a)*SEC; if(t<LEAD(e.g)&&t>W.min&&!(M.flown&&M.flown[e.id]===d)&&!mine(e,d)&&C.gateOpen(e.g)){ (M.flown=M.flown||{})[e.id]=d; launch(e,d); } } } live=live.filter(f=>f.st!=='out'||f.plane&&f.plane.on); sim.flights=sim.flights.filter(f=>{const q=(f.dir==='D'?f:f.dep).mgr;return !q||live.includes(q);}); };
 /* staff of something closed go home: hidden and standing still, and back exactly as they were */
 const away=(p,yes)=>{ const h=p.mgrHid; if(yes&&!h){ p.mgrHid={g:p.g,path:p.path,lvl:P.lvl[p.i]}; p.g=null;p.path=null;P.lvl[p.i]=9;P.spd[p.i]=0; hid.push(p); } else if(!yes&&h){ p.g=h.g;p.path=h.path;P.lvl[p.i]=h.lvl;p.mgrHid=null; hid=hid.filter(q=>q!==p); } };
 const unitOpen=u=>u.fr?C.gateOpen(13+u.fr*4):[16,18,19,24].includes(u.id)?true:u.x<91?!!M.open.aw:u.x>272?!!M.open.ae:!!M.open.shops; W.unitOpen=unitOpen; const nm=g=>L.gateName(g);
 const roster=()=>{ watch=[]; const byGate={};for(let g=0;g<L.NG;g++)byGate[nm(g)]=g; let cl=0; for(let i=0;i<P.cap;i++){ const p=sim.person[i]; if(!p||p.kind!=='staff')continue; const t=p.title||''; let m;
   if((m=/(?:gate|chute) ([ABC]\d+)$/.exec(t))){const g=byGate[m[1]];watch.push([p,()=>!C.gateOpen(g)]);} else if((m=/lane (\d+)$/.exec(t))){const k=m[1]-1;watch.push([p,()=>!sim.lanes[k].open]);} else if(/^Check-in agent/.test(t)){const d=sim.desks.find(d=>d.agent===p);if(d)watch.push([p,()=>!!d.shut]);} else if(/^(Assistant|Cook)/.test(t)&&P.lvl[p.i]===1){const u=sim.units.reduce((a,u)=>Math.abs(u.x-p.x)<Math.abs(a.x-p.x)?u:a);watch.push([p,()=>!!u.shut]);} else if(t==='Airport police'&&p.x>1500){const f=p.fr;watch.push([p,()=>!C.gateOpen(13+f*4)]);} else if(t==='Cleaner'&&P.lvl[p.i]===1&&p.z>-60){const f=p.fr,k=cl++;watch.push([p,()=>f?!C.gateOpen(13+f*4):k>M.staff.clean[C.shift()]]);} } };
 const MID=[5,6,4,7,3,8,2,9,1,10,0,11];
 /* the switches of the simulation follow the saved game */
 W.apply=()=>{ const n=C.lanes(); for(let k=0;k<12;k++)sim.lanes[MID[k]].open=k<n?1:0; if(!n)sim.lanes[5].open=0;
  { const max=C.maxOf('desk'),w=C.units('desk'),al=[...new Set(M.con.map(c=>c.al))],ds=sim.desks.slice(0,max); const order=[];for(let i=0;i<24;i++)for(const a of al){const d=ds.filter(d=>d.air===a)[i];if(d)order.push(d);} for(const d of ds)if(!order.includes(d))order.push(d); sim.desks.forEach(d=>{const k=order.indexOf(d);d.shut=k<0||k>=Math.max(1,w)?1:0;}); }
  const rent=1+(M.price.rent-20)/60; for(const u of sim.units){ u.shut=!unitOpen(u); if(u.kind!=='toilet')u.price=rent*(u.kind==='coffee'||u.kind==='bar'?M.price.coffee:1); }
  const o=sim.off; o.rail=!M.open.rail;o.tram=!M.open.tram;o.link=!M.open.link;o.air0=!M.open.b;o.air1=!M.open.c; sim.hold.in=C.fxOn('storm')?1:0;sim.hold.out=C.fxOn('puffins')||C.fxOn('storm')?1:0; sim.beltStop=C.fxOn('belt')?1:0; if(sim.beltStop)sim.beltOn.loop=0;else sim.beltOn.loop=1; const cl=M.staff.clean[C.shift()]; sim.pace.sec=C.paceOf('sec');sim.pace.desk=C.paceOf('desk');sim.pace.ramp=C.paceOf('ramp');sim.pace.clean=C.paceOf('clean')*(cl>=crews*.55?1:1.9-cl/Math.max(.6,crews*.55)*.9);
  if(!!rw.one!==!M.open.rw2&&!rw.R&&!rw.L&&!rw.line&&!rw.xq&&!rw.crossing)rw.one=M.open.rw2?0:1; for(const f of live)if(M.pol.kind&&f.dep.board&&!f.dep.shut&&!f.kd&&f.dep.boarded<f.dep.npax&&f.dep.tDep-sim.t<70){f.kd=1;f.dep.tDep+=32;}
  for(const [p,shut] of watch)if(p.ok)away(p,shut()); };
 W.modeOf=w=>{ const o=M.open; let r=w; if((w==='park'||w==='P3'||w==='P4')&&Math.random()<(M.price.park-1)*.55)r='taxi'; if((r==='park'||r==='hire')&&!o.garage||r==='train'&&!o.rail||/^(metro|coast|P3|P4|hotel)$/.test(r)&&!o.link)r=pick(['taxi','taxi','car','bus','bus']); C.ride(r); return r; };
 W.wayOf=w=>{ const o=M.open; if((w==='car'||w==='garage'||w==='hire')&&!o.garage||w==='train'&&!o.rail||/^(metro|coast|P3|P4|hotel)$/.test(w)&&!o.link)return pick(['taxi','taxi','lift','bus','bus']); return w; };
 /* how hard everybody is working, 1 = flat out */
 W.busy=()=>{ const n=C.lanes(),q=sim.secQ.a.length,ra=C.units('ramp'),wait=live.filter(f=>f.st==='wait').length; let dq=0,dn=0;for(const d of sim.desks)if(!d.shut){dn++;dq+=d.q.a.length;} let dirt=0;for(const k in M.dirt)dirt=Math.max(dirt,M.dirt[k]); const s=C.shift(); return {sec:M.staff.sec[s]?Math.min(1.7,.35+q/(n*14+1)):0,desk:M.staff.desk[s]?Math.min(1.6,.35+dq/(dn*3+1)):0,ramp:ra?Math.min(1.6,(crews+wait*.6)/ra):0,clean:M.staff.clean[s]?.35+dirt/70:0,eng:M.staff.eng[s]?.4+Math.max(0,75-C.wearAll())/45:0}; };
 W.shops=()=>sim.units.filter(u=>!u.shut&&u.kind!=='toilet').length; W.busyAt=gs=>live.some(f=>gs.includes(f.g)&&f.st!=='out')||hid.length<0; W.quiet=()=>!live.some(f=>f.st!=='out');
 /* minutes that can be jumped because nothing is happening */
 W.skipTo=()=>{ if(!W.quiet()||M.ask)return 0; const a=now(); let b=1e9; for(const e of M.plan)if(e.g>=0)for(const d of [Math.floor(a/DAY),Math.floor(a/DAY)+1]){const t=d*DAY+e.t-LEAD(e.g)/SEC;if(t>a&&!(M.flown&&M.flown[e.id]===d))b=Math.min(b,t);} if(b>1e8)b=(Math.floor(a/DAY)+1)*DAY+300; b-=4; return b-a>25?b:0; };
 W.skip=()=>{ const b=W.skipTo(); if(b){sim.clock0+=b-now();C.tick(b);} return b; };
 let stop=null;
 W.start=core=>{ C=core;M=C.M;C.W=W; if(!on){c0=sim.clock0;on=1;} sim.wipe(); crews=0;live=[];hid=[];watch=[]; sim.clock0=M.abs-sim.t/SEC; rw.one=M.open.rw2?0:1; for(const G of sim.gates){G.todo=[];G.cur=null;} roster(); W.min=-60; W.apply();
  sim.nextPair=pushed; sim.meter=(k,v,p)=>C.meter(k,v,p); sim.modeOf=W.modeOf; sim.wayOf=W.wayOf; for(const u of sim.units)u.sold=(p,c)=>C.sale(c);
  /* the airport is already awake: aircraft that should be on stand are on stand, travellers are on their way */
  const a=M.abs,day=Math.floor(a/DAY); M.flown=M.flown||{}; for(const e of M.plan){ if(e.g<0||!C.gateOpen(e.g))continue; const t=day*DAY+e.t; if(M.flown[e.id]===day)delete M.flown[e.id]; if(t+e.turn<a+58){M.flown[e.id]=day;continue;} if(t<a+6){M.flown[e.id]=day;launch(e,day,{stand:1});} else if((t-a)*SEC<LEAD(e.g)){M.flown[e.id]=day;launch(e,day,{});} }
  for(const G of sim.gates)X.run(gate(G),G.g); X.run((function*(){while(1){yield 1;C.tick(now());if(!on)return;feed();W.apply();}})(),'mgr'); };
 W.stop=()=>{ if(!on)return; on=0; X.killTag('mgr'); for(const p of hid.slice())if(p.ok)away(p,0); hid=[];watch=[];live=[]; sim.wipe(); Object.assign(sim,{nextPair:null,meter:null,modeOf:null,wayOf:null,beltStop:0}); sim.pace={desk:1,sec:1,ramp:1,clean:1};sim.hold={in:0,out:0};for(const k in sim.off)delete sim.off[k]; rw.one=0;sim.beltOn.loop=1; for(const l of sim.lanes)l.open=1; for(const d of sim.desks)delete d.shut; for(const u of sim.units){delete u.shut;delete u.price;delete u.sold;} for(const G of sim.gates){delete G.todo;delete G.cur;} sim.clock0=c0; sim.startAll(); C=M=null; };
 return W; };
A.MGR={fresh,core,world,CAT,INC,OUT};
}
