/* Airport simulation, part 4: the outside. Harbour Link trains, Harbour Junction (metro and Coast Line), long stay parking, petrol, waiting lot, hotel, joggers.
   Called by sim.js with its road helpers in c. Adds sim.link, sim.lkQ, sim.byLink (arrive), sim.ways.link, sim.linkOff (leave). */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, L=A.L.LAND, PI=Math.PI, H=L.H, F1=L.F1;
A.simLand=(X,W,c)=>{
  const {sim,P,rr,ri,pick,chance,Person,walk,mkVeh,rmVeh,drive,run,DT}=X,{road,roomAt,holdCar,carType,mkCar,rmCar,AX}=c, K=L.lk,J=L.jn,Z=K.z,Y=K.y, OUT=1180;
  const up=(x,z)=>[x,F1,z,4],gr=(x,z)=>[x,0,z,3],hi=(x,z)=>[x,Y,z,4],pf=(x,z)=>[x,J.plat.y,z,3];

  /* ================================================================ Harbour Link: a loop with eight halts, trains keep their distance */
  const NT=6,HL=K.halts,LT=K.LT,DO=L.air.doors; const Q=sim.lkQ=HL.map(()=>[]);
  sim.link=Array.from({length:NT},(_,j)=>{ const R={},t={line:'link',dz:L.D,N:K,k:10+j,j,name:'Harbour Link',s:0,x:0,y:Y,z:0,yaw:0,dir:1,doors:0,load:0,len:36,on:1,stop:-1,next:0,v:0,pose:d=>K.at(t.s+d,R)}; t.s=j*LT/NT+20; let k=0;while(k<8&&HL[k].s<t.s)k++; t.next=k%8; const q=K.at(t.s,R); t.x=t.px=q.x;t.z=q.z;t.ps=t.s;t.yaw=q.h; sim.trains.push(t); return t; });
  const wrap=d=>((d%LT)+LT)%LT, lim=x=>x>634||x<-722?9.5:20;
  for(const t of sim.link) run((function*(){ const R={}; while(1){ const h=HL[t.next]; let rem=wrap(h.s-t.s);
      while(rem>.03){ const gap=wrap(sim.link[(t.j+1)%NT].s-t.s)-46; const w=Math.min(lim(t.x),Math.sqrt(2.4*rem)+.08,Math.sqrt(2*Math.max(0,gap))); t.v+=Math.max(-3*DT,Math.min(1.9*DT,w-t.v)); const d=Math.min(rem,Math.max(0,t.v)*DT); t.s+=d; rem-=d; const q=K.at(t.s,R); t.x=q.x;t.z=q.z;t.yaw=q.h; yield 0; }
      t.v=0; t.stop=t.next; while(t.doors<1){t.doors=Math.min(1,t.doors+DT*1.2);yield 0;} yield 2.6; const q=Q[t.stop]; yield ()=>!sim.off.link||t.load>0||Q.some(a=>a.length); let n=0; for(let w=0;w<5;w++){ while(q.length&&t.load+n<150){const p=q.shift();if(p&&p.ok){p.tr=t;p.ok2=1;n++;}} yield 1; if(!q.length&&w>1)break; }
      const L0=t.load+n; for(let w=0;w<18&&t.load<L0-1&&n;w++){ yield .3; if(!q.length&&t.load>=L0)break; } yield .7; while(t.doors>0){t.doors=Math.max(0,t.doors-DT*1.2);yield 0;} t.stop=-1; t.next=(t.next+1)%8; } })(),-1);
  /* from a mezzanine at stop a to the mezzanine at stop b */
  function* ride(p,a,b){ const s=K.stops[a],e=chance(.5)?1:-1,dir=K.stops[b].x>s.x?1:-1,h=HL.findIndex(q=>q.k===a&&q.dir===dir),to=HL.findIndex(q=>q.k===b&&q.dir===dir),wz=dir>0?Z+2.4:Z-2.4,D=pick(DO);
    yield* walk(p,[up(s.x+e*rr(3,5),Z+.62),up(s.x+e*6.2,Z+.62)]); yield* walk(p,[hi(s.x+e*18.2,Z+.62)],1.05); yield* walk(p,[hi(s.x+e*rr(19.4,21),wz+rr(-.3,.3)),hi(s.x+D+rr(-1,1),wz+dir*rr(-.7,.4))]);
    p.face(dir>0?PI:0).say('Waiting for the Harbour Link to '+K.stops[b].n); p.ok2=0; Q[h].push(p); yield ()=>p.ok2===1; const T=p.tr,tz=Z+dir*K.o,lx=rr(-.9,.9); if(T.stop===h&&T.doors>.5) yield* walk(p,[hi(s.x+D,Z+dir*3.2),hi(s.x+D,tz-dir*.6),hi(s.x+D+rr(-1.4,1.4),tz+lx*.8)],1.6);
    p.ride={o:T,ox:(p.x-s.x)*dir,oz:(p.z-tz)*dir,yw:pick([0,PI,PI/2,-PI/2])+rr(-.4,.4)}; T.load++; p.say('Riding the Harbour Link to '+K.stops[b].n); yield ()=>T.stop===to&&T.doors>.8; yield rr(0,2); T.load--; const ox=p.ride.ox; p.ride=null; const bx=K.stops[b].x,d1=DO.reduce((m,n)=>Math.abs(n-ox)<Math.abs(m-ox)?n:m)*dir,f=d1>0?1:-1;
    yield* walk(p,[hi(bx+d1,tz),hi(bx+d1+rr(-.3,.3),Z+dir*rr(2.1,2.7))],1.5); yield* walk(p,[hi(bx+f*rr(19.2,20.4),Z+dir*rr(1.6,2.6)),hi(bx+f*18.2,Z-.62)]); yield* walk(p,[up(bx+f*6.2,Z-.62)],1.05); }
  const lot={P3:L.P3,P4:L.P4}, foot=k=>[K.stops[k].x,Z-12];
  /* from the ground to the mezzanine and back, at the two stops with stairs down */
  const climb=function*(p,k){ const x=K.stops[k].x+.62; yield* walk(p,[gr(x+rr(-.6,.6),Z-13.5),gr(x,Z-12)]); yield* walk(p,[up(x,Z-3.6)],.95); }, down=function*(p,k){ const x=K.stops[k].x-.62; yield* walk(p,[up(x,Z-3.6)]); yield* walk(p,[gr(x,Z-12)],.95); yield* walk(p,[gr(x+rr(-1,1),Z-14)]); };
  const jUp=function*(p){ const e=J.esc; yield* walk(p,[pf(e.foot[0]-1.2,e.foot[2]+rr(-1.5,1.5)),pf(e.foot[0],e.foot[2]+.62)]); yield* walk(p,[[e.top[0],F1,e.top[2]+.62,4]],.9); yield* walk(p,[up(J.brX+rr(-1.4,1.4),-202.5),up(J.brX+rr(-1.4,1.4),Z-3.6)]); };
  const jDown=function*(p){ const e=J.esc; yield* walk(p,[up(J.brX+rr(-1.4,1.4),Z-3.6),up(J.brX+rr(-1.4,1.4),-203),[e.top[0],F1,e.top[2]-.62,4]]); yield* walk(p,[pf(e.foot[0],e.foot[2]-.62)],.9); };
  const inT=function*(p){ yield* walk(p,[up(H+rr(-2,2),Z+rr(1,3)),up(H+rr(-2.4,2.4),-158)]); yield* c.viaBridge(p); };
  sim.ways.link=k=>function*(p){ if(k===0)yield* jUp(p); else yield* climb(p,k); yield* ride(p,k,2); yield* inT(p); };
  /* leaving: from the sky bridge */
  sim.linkOff=function*(p,how){ const k=how==='metro'||how==='coast'?0:how==='P3'?1:3; yield* walk(p,[up(H+rr(-2,2),-160),up(H+rr(-1,1),Z)]); yield* ride(p,2,k); if(k===0){yield* jDown(p);yield* board(p,how==='metro'?0:1);} else { yield* down(p,k); if(how==='hotel')yield* toHotel(p); else yield* fetchCar(p,how); } };

  /* ================================================================ Harbour Junction: metro (0) and Coast Line (1) end here */
  const jq=[[],[]]; const OFF=[[-29,-22,-15,-7,0,7,15,22,29],[-40,-33,-26,-18,-11,-4,4,11,18,26,33,40]];
  const T2=sim.jn=[0,1].map(k=>{const t={line:k?'coast':'metro',dz:L.D,k:20+k,x:-1200,px:-1200,z:J.tracks[k],y:0,yaw:0,dir:1,doors:0,len:k?88:66,on:0,side:k?1:-1,cut:J.cut};sim.trains.push(t);return t;});
  const edge=k=>J.tracks[k]+(k?3.2:-3.2);
  function* board(p,k){ const T=T2[k],ox=pick(OFF[k]),x=Math.max(J.plat.x0+3,Math.min(J.esc.foot[0]-3,J.stop[k]+ox)); p.say(k?'Waiting for the Coast Line':'Waiting for the metro'); yield* walk(p,[pf(J.esc.foot[0]-2,-205+rr(-1,1)),pf(x+rr(-1.4,1.4),edge(k)+(k?1:-1)*rr(0,1.6))]); p.face(k?0:PI);
    for(let w=0;w<8;w++){ yield ()=>T.doors>.85; yield rr(0,2.5); if(T.doors<.9)continue; const d=OFF[k].reduce((m,n)=>Math.abs(J.stop[k]+n-p.x)<Math.abs(J.stop[k]+m-p.x)?n:m); yield* walk(p,[pf(J.stop[k]+d,edge(k)),pf(J.stop[k]+d,J.tracks[k]+rr(-.7,.7))],1.3); if(T.doors<.3||!T.on){yield* walk(p,[pf(p.x,edge(k))]);continue;} p.ride={o:T,ox:p.x-T.x,oz:p.z-T.z}; p.note(k?'Took the Coast Line':'Took the metro'); yield ()=>!T.on; break; } }
  const local=(k,x)=>{ const p=new Person(0,x,J.plat.y,J.tracks[k]+rr(-.7,.7),3); if(!p.ok)return; W.ident(p); p.kind='local'; p.need=null; p.from='Town'; p.to='Town'; p.title='Changing trains'; p.carry(chance(.3)?1:0); p.say('On the way to work'); p.g=(function*(){ yield rr(0,2); yield* walk(p,[pf(p.x,edge(k))],1.3); if(chance(.75)||sim.off.link){ p.note(k?'Changing to the metro':'Changing to the Coast Line'); if(chance(.4)){yield* walk(p,[pf(rr(-790,-716),-205+rr(-1.2,1.2))]);p.act(3).say('Checking the time');yield rr(4,16);p.act(0);} yield* board(p,1-k);} else { p.note('Off to work at the business park'); yield* jUp(p); yield* ride(p,0,1); yield* down(p,1); yield* walk(p,[gr(-268,-176),gr(pick([-404,-356,-310])+rr(-2,2),-186)]); } })(); };
  T2.forEach((t,k)=>run((function*(){ if(k)yield 26; let first=1; while(1){ t.on=1;t.dir=1;t.x=t.px=first?J.stop[k]-90:-1160; first=0; let v=20; while(J.stop[k]-t.x>.04){const rem=J.stop[k]-t.x;v=Math.min(20,Math.sqrt(2*1.1*rem)+.1);t.x+=Math.min(rem,v*DT);yield 0;} while(t.doors<1){t.doors=Math.min(1,t.doors+DT*.8);yield 0;}
      const q=jq[k]; for(let n=10+ri(9);n--;) local(k,t.x+pick(OFF[k])+rr(-.4,.4)); let n=0; while(q.length&&n<130){ const f=q.shift(),p=sim.newPax(f,t.x+pick(OFF[k])+rr(-.4,.4),J.plat.y,t.z+rr(-.8,.8),3); if(p)sim.startPax(p,f,k?'Coast Line and Harbour Link':'metro and Harbour Link',function*(p){ yield* walk(p,[pf(p.x,edge(k))],1.2); yield* sim.ways.link(0)(p); }); if(++n%6===0)yield .5; }
      yield 20; while(t.doors>0){t.doors=Math.max(0,t.doors-DT*.8);yield 0;} yield 1.4; v=0;t.dir=-1; while(t.x>-1160){v=Math.min(22,v+1.1*DT);t.x-=v*DT;yield 0;} t.on=0; yield rr(5,14); } })(),-1));

  /* ================================================================ long stay: drive in, park, walk to the train */
  const PK={P3:{...L.P3,k:1},P4:{...L.P4,k:3},PW:{...L.PW}}; for(const q in PK){const o=PK[q];o.by=o.xs.map(()=>null);o.lane=o.south?-153:-157.5;o.far=o.south?-154.4:-157.5;o.sg=o.south?1:-1;
    if(q!=='PW')o.xs.forEach((x,i)=>{if(chance(.62)){const v=mkVeh(carType('car'),x,0,o.z,o.yaw);o.by[i]=v;}});}
  function* park(o,type){ const f=[];o.by.forEach((v,i)=>{if(!v)f.push(i);}); if(!f.length)return -1; const i=pick(f); o.by[i]={res:1}; yield ()=>roomAt(AX,o.lane); const v=mkCar(type||carType('car'),AX,o.lane); v.res=1; o.by[i]=v; const x=o.xs[i]; yield* drive(v,[[o.ent-12,0,o.lane],[o.ent,0,o.lane+o.sg*7],[o.ent,0,o.ais],...(Math.abs(x-o.ent)>5?[[x,0,o.ais]]:[]),[x,0,o.z]],{v:11,r:4,hold:holdCar}); v.yaw=o.yaw; const k=road.indexOf(v); if(k>=0)road.splice(k,1); v.res=0; return i; }
  function* leave(o,i){ const v=o.by[i]; if(!v||!v.type)return; v.res=1; road.push(v); yield* drive(v,[[v.x,0,o.ais]],{v:2.6,rev:1,r:0}); v.rev=0; o.by[i]=null; yield* goOut(v,o.ex,o.ais,o.lane,o.far,o.sg); }
  function* goOut(v,ex,ais,lane,far,sg){ yield* drive(v,[[ex-.1,0,ais],[ex,0,lane+sg*8]],{v:8,r:4,hold:holdCar}); let w=0; yield ()=>(w+=DT)>100||!road.some(q=>q!==v&&q.on&&Math.abs(q.z-lane)<2&&q.x>ex-(lane>-155?46:24)&&q.x<ex+14); yield* drive(v,[[ex,0,lane+sg*4],[ex+9,0,lane],...(sg>0?[[Math.max(ex+40,H),0,lane],[Math.max(ex+90,H+60),0,far]]:[]),[OUT,0,far]],{v:12,r:5,hold:holdCar,thru:1}); rmCar(v); }
  function* fetchCar(p,n){ const o=PK[n],f=[];o.by.forEach((v,i)=>{if(v&&v.type&&!v.res&&!v.path)f.push(i);}); if(!f.length)return; const i=pick(f),v=o.by[i],x=o.xs[i]; v.res=1; p.say('Finding the car in '+n); yield* walk(p,[gr(p.x+rr(-1,1),o.ais-rr(.5,2)),gr(x+1.2,o.ais-1.5),gr(x+1.2,o.z)]); p.note('Drove home from '+n); run((function*(){yield 3;yield* leave(o,i);})(),-1); }
  sim.fetchCar=fetchCar;
  /* ---- the hotel ---- */
  const HD=[615,-198.5]; function* toHotel(p){ p.say('Walking to the hotel'); yield* walk(p,[gr(613.5+rr(-1,1),-190),gr(HD[0]+rr(-2,2),HD[1])]); p.note('Checked in at The Nest'); }
  sim.byLink=function*(fl,w,m){ if(w==='metro'||w==='coast'){ for(let k=0;k<m;k++)jq[w==='metro'?0:1].push(fl); return; }
    if(w==='hotel'){ for(let k=0;k<m;k++){ const p=sim.newPax(fl,HD[0]+rr(-2,2),0,HD[1]+rr(0,1.5),3); if(p)sim.startPax(p,fl,'Harbour Link from the hotel',sim.ways.link(3)); yield 1.1; } return; }
    const o=PK[w],i=yield* park(o); if(i<0){jq[0].push(fl);return;} for(let k=0;k<m;k++){ const p=sim.newPax(fl,o.xs[i]+1.3,0,o.z+k*.7,3); if(p)sim.startPax(p,fl,'car, long stay '+w,function*(p){yield* walk(p,[gr(p.x+rr(-.4,.4),o.ais-1.4)]);yield* sim.ways.link(o.k)(p);}); yield .9; } };
  /* a few people are already on their way when the simulation starts, so nothing looks shut */
  run((function*(){ yield 1; for(let k=0;k<26;k++){ const p=new Person(0,rr(J.plat.x0+4,J.plat.x1-8),J.plat.y,rr(-207.5,-202.5),3); if(!p.ok)break; W.ident(p); p.kind='local';p.need=null;p.from=p.to='Town';p.title='Changing trains'; p.g=board(p,k&1); } })(),-1);

  /* ================================================================ errands: petrol, waiting for a call, deliveries */
  const errand=(every,fn)=>run((function*(){ yield rr(0,every); while(1){ run(fn(),-1); yield every*rr(.6,1.4); } })(),-1);
  const pumps=[-295.3,-288,-280.7].flatMap(x=>[[x,-128,0],[x,-120.5,0]]), pb=pumps.map(()=>null);
  errand(36,function*(){ const f=pb.map((v,i)=>v?-1:i).filter(i=>i>=0&&(i&1||!pb[i+1])); if(!f.length)return; const i=pick(f),[x,z]=pumps[i]; pb[i]=1; yield ()=>roomAt(AX,-153); const v=mkCar(chance(.25)?'taxi':carType('car'),AX,-153); yield* drive(v,[[-334,0,-153],[-322,0,-146],[-318,0,-138.8],[x-3,0,-138.8],[x,0,-134],[x,0,z]],{v:11,r:3,hold:holdCar}); const d=new Person(8,x+1.3,0,z,3); if(d.ok){d.name='A driver';d.title='Filling up';d.kind='staff';d.g=(function*(){d.face(-PI/2).act(5).say('Filling the tank');yield 8;d.act(0).say('Paying at the till');yield* walk(d,[gr(x+1.3,-113),gr(rr(-296,-282),-108.6)]);d.act(3);yield rr(4,8);d.act(0);yield* walk(d,[gr(x+1.3,-113),gr(x+1.3,z)]);})();yield ()=>!d.ok;} pb[i]=null; yield* drive(v,[[x,0,-115.5],[x+3,0,-111.8],[-268,0,-111.8]],{v:5,r:3,hold:holdCar}); yield* goOut(v,-254,-111.8,-153,-154.4,1); });
  errand(44,function*(){ const o=PK.PW,i=yield* park(o); if(i<0)return; const x=o.xs[i]; if(chance(.6)){ const d=new Person(8,x+1.3,0,o.z,3); if(d.ok){d.name='A driver';d.title='Waiting for a call';d.kind='staff';d.g=(function*(){const s=rr(0,4)*.8;yield* walk(d,[gr(x+1.3,-119.6),gr(-175+s*2,-116.6),gr(-170-s,-114.2)]);d.face(0).act(3).say('Choosing a taco');yield rr(12,30);d.act(4).say('Eating by the food truck');yield rr(10,25);d.act(0);yield* walk(d,[gr(-172,-116.6),gr(x+1.3,-119.6),gr(x+1.3,o.z)]);})();yield ()=>!d.ok;} } else yield rr(30,80); yield* leave(o,i); });
  errand(24,function*(){ yield ()=>roomAt(AX,-153); const v=mkCar(pick(['van','catering','van2']),AX,-153); yield* drive(v,[[-572,0,-153],[-560,0,-146],[-560,0,-139.6],[rr(-520,-420),0,-139.6]],{v:11,r:5,hold:holdCar}); yield rr(8,20); yield* goOut(v,-372,-139.6,-153,-154.4,1); });
  errand(30,function*(){ yield ()=>roomAt(AX,-157.5); const v=mkCar(pick(['taxi','coach','taxi','car']),AX,-157.5); yield* drive(v,[[566,0,-157.5],[578,0,-165],[578,0,-181],[rr(598,606),0,-184.6]],{v:12,r:5,hold:holdCar}); for(let k=0;k<(v.type==='coach'?12:2);k++){const p=new Person(0,v.x+rr(-1,2),0,-187,3);if(p.ok){W.ident(p);p.kind='local';p.need=null;p.from=p.to='Puffin Bay';p.title='Hotel guest';p.carry(4);p.g=(function*(){yield* walk(p,[gr(HD[0]+rr(-3,3),HD[1])]);})();}yield .8;} yield rr(5,12); yield* goOut(v,652,-184.6,-157.5,-157.5,-1); });

  /* ================================================================ life along the road */
  const loop=(role,name,title,pts,sp,does)=>{ const n=ri(pts.length),p=new Person(role,pts[n][0],0,pts[n][1],3); if(!p.ok)return; W.ident(p); p.kind='staff';p.need=null; p.title=title; if(name)p.name=name; p.v=sp; p.g=(function*(){ let k=n; while(1){ k=(k+1)%pts.length; p.say(does); yield* walk(p,[gr(pts[k][0]+rr(-.3,.3),pts[k][1]+rr(-.3,.3))]); if(pts[k][2]){p.act(pts[k][3]||0);yield pts[k][2]*rr(.6,1.4);p.act(0);} } })(); };
  for(let k=0;k<7;k++) loop(8,0,'Out for a run',[[-640+k*20,-146.8],[-70,-146.8,3],[-70-k,-146.4]],3+k*.12,'Running laps before breakfast');
  for(let k=0;k<4;k++) loop(5,0,'Gardener',[[-590+k*9,-182,9,5],[-520-k*6,-178,12,5],[-556+k*5,-174,8,5]],1.2,'Looking after the flower beds');
  for(let k=0;k<10;k++) loop(8,0,'Office worker',[[-404+(k%3)*47,-187,1],[-400+k*11,-189.5,30,k&1?4:3],[-390+k*8,-187,3]],1.7,'Having lunch outside');
  for(let k=0;k<8;k++) loop(8,0,'Taxi driver',[[505+k%4*1.3,-104.6+(k>>2)*1.4,40,k&1?4:3],[424+k*10,-131.5,5],[500,-106,2]],1.6,'On a break');
  for(let k=0;k<8;k++) loop(8,0,'Hotel guest',[[600+k*4,-190,6,k&1?3:0],[590+k*7,-228,2],[606+k*3,-240.4,40,k&1?2:3],[655,-215,1]],1.4,'Enjoying the hotel');
  for(let k=0;k<9;k++) loop(8,0,'Visitor',[[-612+k*3,-184.6,25,k%3===0?6:3],[-560+k*4,-172,10,k&1?6:3],[-515,-178+k*.4,12,3]],1.4,'Taking photos at the big puffin');
  for(let k=0;k<6;k++) W.staff(k<3?8:5,rr(-686,-660),rr(-200,-184),0,3,function*(p){while(1){p.say(k<3?'Waiting for a coach':'Coach driver, on a break').face(rr(0,6)).act(pick([0,3,4]));yield rr(6,20);}},k<3?'Coach passenger':'Coach driver');
};
}
