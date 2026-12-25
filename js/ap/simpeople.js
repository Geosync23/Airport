/* Airport simulation, part 2: passengers, their needs and paperwork, suitcases, and terminal staff. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, L=A.L, LS=L.LAND, PI=Math.PI, H=L.H, F1=L.F1, F2=L.F2;
const FIRST='Ada Aki Alma Amara Anders Anouk Arlo Asha Beatriz Bram Caleb Camille Chidi Clara Dario Dara Delphine Dimitri Ebba Elif Emeka Enzo Esme Farah Felix Fern Gia Goran Greta Hana Hassan Hugo Ida Imani Ines Isak Ivy Jamal Jonas Juno Kai Kaya Keiko Lars Leila Leo Lina Lucas Luz Mabel Malik Mara Mateo Mika Milo Mina Nadia Nils Noor Nora Olga Omar Oona Oskar Otis Pablo Petra Priya Quinn Rafa Ravi Remy Rosa Ruben Sana Selma Silas Sofia Sven Tariq Tess Theo Tilda Tomas Uma Vera Viggo Wren Yara Yusuf Zadie Zoe'.split(' ');
const LAST='Abara Adler Almeida Andersen Aoki Baker Banerjee Barros Bell Berg Castillo Chandra Cho Cohen Costa Dahl Dunn Egede Eriksen Farrow Ferreira Finch Garcia Gray Haddad Hale Hart Holm Ibarra Ito Jansen Joshi Kaplan Khan Kim Kovac Lark Lind Lopez Marsh Mbeki Mendes Moreau Nakata Novak Nwosu Okafor Olsen Ortiz Park Patel Quist Rahman Reyes Rossi Sato Silva Singh Solberg Stone Tanaka Thorne Torres Vance Varga Voss Walsh Wong Yilmaz Zhang'.split(' ');
const TRIP=['Visiting family','Work trip','Beach week','A wedding','Going home','A job interview','Weekend break','A concert','University','Hiking holiday','Meeting an old friend','A cooking course','A puffin-watching trip','Moving house','A surprise party'];
A.simPeople=(X,opt)=>{
  const {sim,P,B,R,rr,ri,pick,chance,Person,Bag,walk,join,front,leaveQ,mkQueue,convey,run,EV,hooks,CLK}=X;
  const S=sim.stats;
  /* ---------------------------------------------------------------- routes. a route is a list of [x,y,z,level] */
  const con=(x,z)=>[x,F1,z,1], hall=(x,z)=>[x,F1,z,1], grd=(x,z)=>[x,0,z,0], out=(x,z)=>[x,0,z,3], up=(x,z)=>[x,F1,z,4];
  const lane=(x0,x1)=>x1>x0?rr(-54.9,-53.7):rr(-57.6,-56.2);        // keep right in the concourse
  /* anywhere in the concourse -> spine -> along -> near x1 */
  const spine=(p,x1)=>{const x=p.x,z=lane(x,x1);return Math.abs(x1-x)<3?[]:[con(x+Math.sign(x1-x)*Math.min(2,Math.abs(x1-x)*.4),z),con(x1-Math.sign(x1-x)*1.2+rr(-.6,.6),z)];};
  /* leaving a seat in a holdroom */
  const outHold=(p)=>{ if(p.z<-50||P.lvl[p.i]!==1)return []; const g=L.gx(p.gi??0); const r=p.seatR; const a=[]; if(r>=0){const az=r===0?-49.4:r===3?-40.4:-45.2; a.push(con(p.x,az));if(r>0)a.push(con(g+.6+rr(-.4,.4),az),con(g+.6,-50.2));} else a.push(con(p.x,-50.2)); p.seatR=-1; return a; };
  const leaveSeat=p=>{ if(p.seat){p.seat.o[p.seat.k]=null;p.seat=null;} p.act(0); };
  /* ---- getting about between the concourses. A is frame 0; each island has a north and a south side joined through its garden */
  const isl=k=>(k-1)>>1, overOf=()=>L.over[0], mid=k=>L.FR[k].k*L.VB, inw=k=>isl(k)===0?-L.FR[k].s:L.FR[k].s, gateV=k=>mid(k)-inw(k)*L.islHalf; // mid: middle of an island side. gateV: its end with the air train lobby, inw: the way in from there
  const dist=(p,x)=>{ const a=p.fr,b=L.frAt(x).k; if(a===b)return Math.abs(p.x-x); let d=0; if(a&&b&&isl(a)===isl(b))return Math.abs(p.x-mid(a))+Math.abs(x-mid(b))+25; if(a)d+=Math.abs(p.x-gateV(a))+190; if(b)d+=Math.abs(x-gateV(b))+190; const xa=a?overOf().x:p.x,xb=b?overOf().x:x; return d+Math.abs(xa-xb); };
  const wayX=(p,x)=>{const a=p.fr,b=L.frAt(x).k;return a===b?x:a===0?overOf().x:b&&isl(a)===isl(b)?mid(a):gateV(a);};        // where to head for inside the present frame
  function* cross(p,to){ // the garden in the middle of an island, from one side to the other
    const a=mid(p.fr),b=mid(to),e=rr(.4,3.6)*(chance(.5)?1:-1); yield* walk(p,[con(a+e,-57.6),con(a+e*.8,-66)]); p.rebase(to); yield* walk(p,[con(b-e*.8,-65),con(b-e,-57)]); }
  /* ride the air train on line j. up: away from concourse A. the person stands on the platform before and after */
  const AT=L.air, airQ=sim.airQ=[[[],[]],[[],[]]];
  function* airRide(p,j,up){ const N=AT.lines[j],e=N.e,t=()=>sim.air[j],i=ri(AT.doors.length),d=AT.doors[i],zc=up?AT.zA:259,y=up?AT.yA:AT.yI, wx=up?AT.x+e*rr(3.9,6.4):N.wait-e*rr(-.6,1.6), edge=up?AT.x+e*7.5:N.end-e*7.4, tx=up?N.X(AT.zA):N.track;
    yield* walk(p,[...(up?[[AT.x+e*rr(3.8,5.6),y,-53.6+rr(-.5,.6),5]]:[]),[wx,y,zc+d+rr(-1.1,1.1),5]]); p.face(up?-e*PI/2:e*PI/2); p.say('Waiting for the air train to concourse '+(up?N.name:'A')); p.ok2=0; const q=airQ[j][up?0:1]; q.push(p); yield ()=>p.ok2===1;
    const lx=rr(-.9,.9); yield* walk(p,[[edge,y,zc+d,5],[tx+(up?-e:e)*.5,y,zc+d,5],[tx+lx,y,zc+d+rr(-1.5,1.5),5]],1.6); const T=t(); p.ride={o:T,ox:p.z-zc,oz:(p.x-tx)*-1,yw:pick([0,PI,PI/2,-PI/2])+rr(-.4,.4)}; p.say('Riding the air train to concourse '+(up?N.name:'A')); T.load++;
    yield ()=>T.stop===(up?1:0)&&T.doors>.8; yield rr(0,2); T.load--; const o=p.ride.ox; p.ride=null; const z1=up?259:AT.zA,y1=up?AT.yI:AT.yA,d1=AT.doors.reduce((a,b)=>Math.abs(b-o)<Math.abs(a-o)?b:a),x1=up?N.track:N.X(AT.zA); P.y[p.i]=y1;
    yield* walk(p,[[x1,y1,z1+d1,5],[up?N.end-e*rr(5.2,6.6):AT.x+e*rr(4.4,6.2),y1,z1+d1+rr(-.4,.4),5]],1.6); if(!up)yield* walk(p,[[AT.x+e*rr(3.8,5.4),y1,-53.4+rr(0,1.4),5]]); }
  function* travel(p,x){ const to=L.frAt(x).k; if(p.fr===to)return; if(p.fr&&to&&isl(p.fr)===isl(to)){yield* walk(p,[...outHold(p),...spine(p,mid(p.fr))]);yield* cross(p,to);return;}
    if(p.fr){ const k=p.fr,j=isl(k),N=AT.lines[j],n=inw(k),g=gateV(k),s=k%2?-1:1,xe=N.esc+rr(-.12,.12)-.6; yield* walk(p,[...outHold(p),...spine(p,g+n*3)]); p.say('Taking the air train back to concourse A'); yield* walk(p,[con(g+n*1.4,-51.5+rr(-.5,.5)),con(g-n*.4,-51.5+rr(-.5,.5))]); p.rebase(0);
      yield* walk(p,[[N.end-N.e*3.6,F1,259+s*13.6,5],[xe+1.2,F1,259+s*13.3,5]]); yield* walk(p,[[xe+1.2,F1,259+s*12.7,5],[xe+1.2,AT.yI,259+s*2,5]],1.0); yield* airRide(p,j,0); }
    if(p.fr===0&&!to){ const e=overOf().x-pick([.75,2.25]),o=overOf(); yield* walk(p,[[e,o.y,-53.8,5],[e,o.y,o.z1,5],[e,F1,o.z0,5]],1.1); const q=o.x-rr(5,7); yield* walk(p,[con(e,-71.7),con(q,-71.9-rr(0,.8)),con(q-rr(.5,3),-59.2)]); }
    if(to){ const o=overOf(),j=isl(to),N=AT.lines[j],s=to%2?-1:1; if(P.lvl[p.i]!==5){ const e=o.x+pick([.75,2.25])+rr(-.1,.1); p.say('Taking the air train to concourse '+N.name); if(p.z>-71){const q=o.x+rr(4.8,6.6);yield* walk(p,[...outHold(p),...spine(p,q)]);yield* walk(p,[con(q,-60),con(q,-71.8-rr(0,.8))]);} yield* walk(p,[con(e,-71.7)]); yield* walk(p,[[e,F1,o.z0,5],[e,o.y,o.z1,5],[e,o.y,-53.9,5]],1.0); }
      yield* airRide(p,j,1); const xe=N.esc+rr(-.12,.12)-.6; yield* walk(p,[[xe,AT.yI,259+s*rr(.6,1.6),5],[xe,AT.yI,259+s*2,5]]); yield* walk(p,[[xe,F1,259+s*12.7,5]],1.0); yield* walk(p,[[N.end-N.e*3.4,F1,259+s*(14.3+rr(-.4,.4)),5],[N.end-N.e*.3,F1,259+s*(14.5+rr(-.5,.5)),5]]); p.rebase(to); P.lvl[p.i]=1; const g=gateV(to),n=inw(to); yield* walk(p,[con(g+n*1.6,-51.5+rr(-.5,.5)),con(g+n*4,-53+rr(-.8,.8))]); p.note('Rode the air train to concourse '+L.FR[to].name); } }
  sim.travel=travel;
  const doorX0=u=>{const t=L.unitPlan(u).till;return u.kind==='toilet'?u.x:u.kind==='charge'?u.x+u.w/2-1:t.x-1.1;};
  /* inside a shop: from its doorway to a spot, round the furniture */
  const inUnit=(u,s)=>{ const d=doorX0(u); if(u.kind==='toilet'){const g=s.x>u.x?1:-1;return s.sink?[con(u.x+g*.45,-58.6),con(u.x+g*.5,-61.5),con(s.x,-61.5),con(s.x,s.z)]:[con(u.x+g*.45,-58.6),con(u.x+g*.6,-61.6),con(s.x,-63),con(s.x,s.z)];}
    if(s.sit)return [con(d,-59),con(d,s.z+1.07),con(s.x,s.z+1.07),con(s.x,s.z)]; if(u.kind==='kids')return [con(d,-58.8),con(s.x,s.z)];
    if(s.z<-64)return [con(d,-59),con(d,-63.9),con(s.x,-63.9),con(s.x,s.z)]; return s.x<u.x-.5?[con(d,-59.1),con(s.x,-59.1),con(s.x,s.z)]:[con(d,-59.1),con(d,s.z),con(s.x,s.z)]; };
  const outUnit=(u,s)=>{const a=inUnit(u,s);a.pop();return a.reverse();};
  const toUnit=(p,u,s)=>{const d=doorX0(u)+rr(-.3,.3);return [...outHold(p),...spine(p,d),con(d,-57.6),...inUnit(u,s)];};
  const fromUnit=(p,u)=>p.z<-58.2?[...(p.at?outUnit(u,p.at):[]),con(doorX0(u)+rr(-.3,.3),-58.7),con(doorX0(u)+rr(-1,1),-57)]:[];

  /* ---------------------------------------------------------------- queues and counters */
  const units=sim.units=L.units.map(u=>({...u,q:mkQueue(d=>L.unitQueue(u,d/.95),F1,1,.95),spots:L.unitSpots(u),occ:[],served:0,busy:0}));
  units.forEach(u=>u.occ=u.spots.map(()=>null));
  const desks=sim.desks=L.desks.map((d,i)=>({...d,air:i%6===1?1:i%6===3?2:i%6===5?3:i<8?0:4+(i%2),q:mkQueue(s=>({x:d.x,z:-180.5-s,yaw:PI}),F1,1,.9),agent:null}));
  desks.forEach((d,i)=>{d.air=[0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5][i];});
  const kiosks=L.kiosks.map(k=>({...k,by:null}));
  const secQ=sim.secQ=mkQueue(d=>L.secQAt(Math.min(d,7*44-1)),F1,1,.72); secQ.fast=2.4;
  const docs=L.docs.map(d=>({...d,q:mkQueue(k=>({x:d.x-.9,z:-122.3-k,yaw:PI}),F1,1,.75)}));
  const lanes=sim.lanes; lanes.forEach((l,k)=>{const g=L.lanes[k];l.x=g.x;l.q=mkQueue(d=>({x:g.x,z:-116-d,yaw:PI}),F1,1,.85);l.scan=null;l.dv=[null,null,null];l.n=0;});
  const tramQ=[0,1,2].map(()=>[]);
  const exitN={};

  /* ---------------------------------------------------------------- identities */
  let seq=0;
  const ident=(p,o={})=>{ p.name=pick(FIRST)+' '+pick(LAST); p.age=(P.look[p.i]&31)===0?6+ri(8):18+Math.floor(Math.pow(R(),1.2)*62); if((P.look[p.i]&31)===0)p.child=1;
    p.ref=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[ri(32)]).join(''); p.trip=pick(TRIP); p.need={toilet:rr(.05,.6),food:rr(.1,.75),drink:rr(.1,.7),fun:rr(.2,.8),rest:rr(0,.4)}; p.spent=0; Object.assign(p,o); return p; };
  sim.docs=docs;
  /* needs creep up all the time, slowly */
  const needTick=()=>{ const pe=sim.person; for(let i=sim.tick%20;i<P.cap;i+=20){const p=pe[i];if(!p||!p.need)continue;const n=p.need,d=2/420;n.toilet=Math.min(1,n.toilet+d*.9);n.food=Math.min(1,n.food+d*.7);n.drink=Math.min(1,n.drink+d*.9);n.fun=Math.min(1,n.fun+d*1.1);n.rest=Math.min(1,n.rest+d*(P.act[i]===1?1.2:.2));
      const w=Math.max(n.toilet*1.1,n.food,n.drink);p.mood=Math.max(5,Math.min(100,p.mood+(w>.85?-1.2:p.q?-.25:.3)));} };
  hooks.push(needTick);

  /* ---------------------------------------------------------------- suitcases */
  const tail=(s,n)=>s.slice(n);
  function* bagOut(b,desk,fl){ // check-in belt -> scanner -> sorter -> chute -> cart
    const W=desk.side<0,c=W?L.belts.colW:L.belts.colE,dr=W?L.belts.dropW:L.belts.dropE,e=W?L.belts.edsW:L.belts.edsE,sd=W?-1:1;
    b.where='On the check-in belt'; yield* convey(b,[[desk.x+1.1,5.0,-176.4,1],c[1]],1.6);
    b.where='Going down to the baggage hall'; yield* convey(b,[dr[1],[...dr[2],0],dr[3],dr[4]],1.7);
    b.where='In the X-ray scanner'; yield* convey(b,[e[1],e[2]],1.1);
    /* sim.hall = somebody runs the bag hall: scan(b,fl,sd) and read(b,fl) may take a bag over, stop halts the sorter */
    const hs=sim.hall&&sim.hall.scan&&sim.hall.scan(b,fl,sd); if(hs)yield* hs; else if(chance(.05)){ b.where='Pulled aside for a hand search'; yield* convey(b,[[H+sd*36,.95,-77],[H+sd*42,.95,-72.6]],1); b.checked=1; yield rr(8,14); yield* convey(b,[[H+sd*36,.95,-74],[H+sd*34,.95,-77]],1); }
    yield* sortTo(b,fl,H+sd*28); }
  const loopS=(x,north)=>north?x-(H-72.5):145+PI*5.5+(H+72.5-x);
  function* sortTo(b,fl,x){
    yield* convey(b,[[x,.95,-77],[x,.95,-66.5]],1.5);
    const g=fl.gate, c=L.chute(g); let s=loopS(x,true); const s1=loopS(c.x,false); const ride=function*(to){ while(s<to){if(sim.beltStop){yield 1;continue;}if(sim.hall&&sim.hall.stop){yield 0;continue;}s+=b.fast?.62:.24;const q=L.loopAt(s);b.put(q.x,1.0,q.z,0,q.yaw);yield 0;} };
    /* too early: wait in the early-bag store */
    if(fl.makeup===0){ b.where='Waiting in the early-bag store'; const slot=ebs.findIndex(v=>!v); if(slot>=0){ ebs[slot]=b; const sx=L.ebs.x0+.8+(slot%20)*2,sy=.35+Math.floor(slot/20)*.95; yield* convey(b,[[sx,.95,-68.5],[sx,sy,L.ebs.z]],1.6); yield ()=>fl.makeup!==0; ebs[slot]=null; yield* convey(b,[[sx,.95,-68.5],[Math.min(sx+1,H+70),.95,-66.5]],1.6); s=loopS(b.x,true);} }
    b.where='On the sorter'; if(sim.hall&&sim.hall.read&&sim.hall.read(b,fl)){ /* a tag nobody can read goes round until somebody types a gate */ while(sim.hall&&b.sent===undefined)yield* ride(s+.2); let w=b.sent; if(w!==undefined&&w!==g&&sim.hall){ const c2=L.chute(w);let q=loopS(c2.x,false);while(q<s)q+=L.loopLen; yield* ride(q); b.where='In the wrong chute'; yield* convey(b,[[c2.x,.95,-55.5],[c2.x,.72,-50.4]],1.8); yield 4; yield* convey(b,[[c2.x,.95,-55.5]],1.2); b.where='On the sorter again'; } let q=s1;while(q<s)q+=L.loopLen; yield* ride(q); } else yield* ride(s1);
    b.where='Sliding down chute '+L.gateName(g); yield* convey(b,[[c.x,.95,-55.5],[c.x+rr(-.4,.4),.72,-50]],1.8); fl.atMake++;
    while(1){ yield ()=>fl.train||fl.makeup===2; if(fl.makeup===2)break; yield rr(.3,3); if(fl.train)break; }
    if(fl.makeup===2){ b.where='Missed the last cart. It will follow on the next flight'; b.late=1; if(sim.meter)sim.meter('lost',1); yield 20; S.lateBags=(S.lateBags||0)+1; return; }
    yield* load(b,fl.train); fl.loaded++; b.keep=1; }
  const ebs=Array(60).fill(null);
  /* put a bag on a cart of a train */
  function* load(b,tr){ const c=tr.train.reduce((a,v)=>v.bags.length<a.bags.length?v:a); const k=c.bags.length; c.bags.push(b); c.load=c.bags.length; b.cart=c; yield* convey(b,[[(b.x+c.x)/2,1.5,(b.z+c.z)/2],[c.x,1.1,c.z]],2.4); place(b,c,k); b.where='On a baggage cart'; }
  const place=(b,c,k)=>{ if(k<12){const l=Math.floor(k/6),m=k%6;b.ride={o:c,ox:(m%2?.36:-.36),oy:.62+l*.42,oz:-1+Math.floor(m/2)*.95};B.lvl[b.i]=0;}else{b.hide();b.ride={o:c,ox:0,oy:1,oz:0};B.lvl[b.i]=9;} };
  sim.place=place;
  /* arrivals: off the train, up and over, on to the carousel, round until somebody takes it */
  function* bagIn(b,inb){ b.ride=null; b.jump(b.x,.95,b.z,0); yield* convey(b,[[inb.pts[0][0],.95,-38.2],...inb.pts.map(q=>[...q])],1.6); const c=L.car[inb.id]; let s=3*7.4+PI*2.6; b.where='On carousel '+(inb.id+1); b.ready=1;
    while(!b.taken){ if(b.lifted){yield .1;continue;} s+=.085; const q=L.carAt(c,s); b.put(q.x,.62,q.z,0,q.yaw); yield 0; } }
  sim.bagIn=bagIn;

  /* ---------------------------------------------------------------- the airside life of a passenger */
  const KIND={toilet:['toilet'],food:['food'],drink:['coffee','bar'],fun:['shop','books','duty','pharmacy','kids'],rest:['lounge','charge']};
  /* the most convenient place for a need: here, on the way, or where the flight leaves from */
  const best=(p,k,gx)=>{ let b=null,bs=1e9; const pf=p.fr,gf=L.frAt(gx).k,wx=wayX(p,gx); for(const u of units){ if(u.shut||!KIND[k].includes(u.kind)||u.fr!==pf&&u.fr!==gf)continue; const here=u.fr===pf,a=here?p.x:u.fr?gateV(u.fr):overOf().x,z=here?wx:gx,lo=Math.min(a,z)-25,hi=Math.max(a,z)+25; const off=u.x<lo?lo-u.x:u.x>hi?u.x-hi:0; const s=Math.abs(u.x-a)*.5+(here?0:40)+off*2.2+u.q.n*9+rr(0,55)+(u.pull||0); if(s<bs){bs=s;b=u;} } return b; };
  const spot=(u,p,f)=>{ const a=[]; for(let i=0;i<u.spots.length;i++)if(!u.occ[i]&&(!f||f(u.spots[i])))a.push(i); if(!a.length)return -1; const i=pick(a); u.occ[i]=p; return i; };
  function* visit(p,u,quick){ p.at=null; const enter=function*(s){ yield* walk(p,toUnit(p,u,s)); p.at=s; }, exit=function*(){ yield* walk(p,fromUnit(p,u)); p.at=null; };
    if(p.fr!==u.fr)yield* travel(p,u.x);
    if(u.kind==='toilet'){ p.say('Going to the restroom'); let k; const c=s=>!s.sink; if((k=spot(u,p,c))<0){ yield* walk(p,[...outHold(p),...spine(p,u.x),con(u.x+rr(-1,1),-57.2+rr(0,1))]); for(let w=0;(k=spot(u,p,c))<0&&w<16;w++){p.say('Waiting for a cubicle');yield 1.5;} } if(k<0)return; if(sim.meter)sim.meter('wc',u,p); const s0=u.spots[k];
      yield* enter(s0); p.face(0).say('In the restroom'); yield quick?6:rr(8,15); p.need.toilet=0; u.occ[k]=null; const s=spot(u,p,c2=>c2.sink&&(c2.x>u.x)===(s0.x>u.x)); if(s>=0){const q=u.spots[s];yield* walk(p,[con(s0.x,-63),con(q.x,-61.6),con(q.x,q.z)]);p.at=q;p.face(PI).act(3).say('Washing hands');yield 3;u.occ[s]=null;} p.act(0).note('Used the restroom'); u.served++; yield* exit(); return; }
    const shop=['shop','books','duty','pharmacy','kids'].includes(u.kind);
    if(shop){ const k=spot(u,p); if(k<0)return; p.say('Browsing in '+u.name); yield* enter(u.spots[k]); p.face(u.spots[k].yaw); yield rr(6,18); p.act(3); yield 2; p.act(0); u.occ[k]=null; if(u.kind!=='kids'&&chance(.35)){const j=spot(u,p);if(j>=0){yield* walk(p,[...outUnit(u,p.at),...inUnit(u,u.spots[j])]);p.at=u.spots[j];p.face(p.at.yaw);yield rr(5,12);u.occ[j]=null;}} p.need.fun=Math.max(0,p.need.fun-.7); if(u.kind==='kids'||chance(.45*(u.price||1))){yield* exit();p.note('Looked round '+u.name);return;} yield* walk(p,outUnit(u,p.at).slice(0,-1)); p.at=null; }
    if(u.kind==='charge'||u.kind==='lounge'){ const k=spot(u,p,s=>s.sit); if(k<0)return; p.say('Heading for '+u.name); yield* enter(u.spots[k]); sit(p,u.spots[k]); if(u.style==='spa')p.act(7).say('In a massage chair'); else p.carry(16).say('Charging a phone at '+u.name); yield rr(20,50); p.drop(16).act(0); u.occ[k]=null; p.need.rest=0; p.note('Rested at '+u.name); yield* exit(); return; }
    if(u.q.n>8){p.say('The queue at '+u.name+' is too long');yield 1;if(shop)yield* exit();return;}
    p.say('Queueing at '+u.name); yield* join(p,u.q,w=>{const x=doorX0(u);return shop?[con(x,w.z)]:[...outHold(p),...spine(p,x),con(x,-57.6),con(w.x,-58.6)];}); yield* front(p,u.q,u.gate); p.face(0).act(3).say('Paying at '+u.name); u.q.hold=p; if(u.play)yield* u.play(p,u); else yield rr(2.2,4)*(u.slow||1); p.act(0);
    const it=pick(u.items),cost=it[1]*(u.price||1); p.spent+=cost;S.sales+=cost;u.served++;u.sales=(u.sales||0)+cost;if(u.sold)u.sold(p,cost); p.note(`Bought: ${it[0].toLowerCase()} at ${u.name} (${cost.toFixed(2)})`); const t=L.unitPlan(u).till;
    if(shop){p.carry(32);yield* walk(p,[con(t.x-1.1,t.z+.4)]);yield* exit();return;}
    if(u.kind==='coffee')p.carry(8);
    const seat=!quick&&(u.kind!=='coffee'||chance(.5))?spot(u,p,s=>s.sit):-1; yield* walk(p,[con(t.x-1.1,t.z+.3)]);
    if(seat>=0){ const s=u.spots[seat]; yield* walk(p,inUnit(u,s).slice(1)); p.at=s; sit(p,s); p.act(8).say((u.kind==='food'?'Eating at ':'Drinking at ')+u.name); yield rr(14,34); u.occ[seat]=null; p.act(0).drop(8); }
    if(u.kind==='food')p.need.food=0; p.need.drink=Math.max(0,p.need.drink-(u.kind==='food'?.4:1)); p.need.toilet=Math.min(1,p.need.toilet+.18); p.need.rest*=.4;
    yield* exit(); }
  const sit=(p,s,yb=F1)=>{p.jump(s.x,yb,s.z,1,s.yaw);P.act[p.i]=2;};
  /* ride the indoor tram towards x */
  const tramK=x=>{let b=0;L.tram.stops.forEach((s,k)=>{if(Math.abs(s-x)<Math.abs(L.tram.stops[b]-x))b=k;});return b;};
  function* tram(p,gx){ if(p.fr||sim.off.tram)return; const a=tramK(p.x),b=tramK(gx); if(a===b||!sim.tram)return; const sa=L.tramStair(a),sb=L.tramStair(b),e=.55; p.say('Going up to the tram');
    yield* walk(p,[...outHold(p),...spine(p,sa.x+1),con(sa.x+.5,sa.z-e)]); yield* walk(p,[[sa.topX,F2,sa.z-e,2]],.8); const wx=L.tram.stops[a]+pick([-10,-6,-2,2,6,10])+rr(-.3,.3); yield* walk(p,[[wx,F2,-53.4+rr(0,2),2]]); p.face(0).say('Waiting for the tram'); tramQ[a].push(p); p.tramTo=b; p.ok2=0;
    yield ()=>p.ok2===1; const ox=Math.max(-10.5,Math.min(10.5,wx-L.tram.stops[a]))+rr(-.3,.3); yield* walk(p,[[L.tram.stops[a]+ox,F2,-55.6+rr(-.9,.7),8]],1.3); p.ride={o:sim.tram,ox:p.x-sim.tram.x,oz:p.z-sim.tram.z}; p.say('Riding the tram'); p.on2=1; yield ()=>sim.tram.stop===b&&sim.tram.doors>.8; yield rr(0,1.6); p.ride=null; p.on2=0;
    yield* walk(p,[[p.x,F2,-55.4],[p.x,F2,-53.2,2],[sb.topX-.4,F2,sb.z+e,2]],1.2); yield* walk(p,[con(sb.x+.3,sb.z+e)],.8); yield* walk(p,[con(sb.x+1.5,-53.8)]); p.note('Rode the tram to '+['West','Central','East'][b]+' station'); }
  sim.tramQ=tramQ;

  /* gate seating */
  const gateSeats=L.gx?Array.from({length:L.NG},()=>new Array(72).fill(null)):[];
  function* gateWait(p,fl,till){ const g=fl.gate,gx=L.gx(g); if(p.seat)leaveSeat(p); if(p.fr!==L.frAt(gx).k)yield* travel(p,gx);
    if(p.z<-49.6||Math.abs(p.x-gx)>20){ yield* walk(p,[...outHold(p),...spine(p,gx+rr(-6,4))]); }
    p.gi=g; const o=gateSeats[g]; let k=-1; for(let t=0;t<14;t++){const c=ri(72);if(!o[c]){k=c;break;}} 
    if(k>=0){ o[k]=p;p.seat={o,k}; const r=Math.floor(k/18),sx=gx+L.seatX[k%18],sz=L.holdZ[r],az=r===0?-49.6:r===3?-40.4:-45.2; const pts=r===0?[con(sx,az)]:[con(gx+.6+rr(-.4,.4),-50),con(gx+.6+rr(-.4,.4),az),con(sx,az)]; yield* walk(p,pts); sit(p,{x:sx,z:sz,yaw:r%2?PI:0}); p.seatR=r; }
    else { yield* walk(p,[con(gx+rr(12,18),-50),con(gx+rr(12,18),rr(-47,-41))]); p.seatR=-1; p.face(rr(0,6.28)); }
    p.say('Waiting at gate '+L.gateName(g)); const u=R(); if(p.seat){ if(u<.12)p.act(7).say('Dozing at gate '+L.gateName(g)); else if(u<.6)p.carry(16); } yield till; p.drop(16); leaveSeat(p); }
  const tl=fl=>fl.tDep-sim.t;                                        // seconds of motion left before departure
  /* everything between security and the aircraft */
  function* airside(p,fl){ const gx=L.gx(fl.gate); p.seatR=-1; p.gi=fl.gate; let n=0; const isle=L.frAt(gx).k; if(isle&&p.fr!==isle&&!(p.fr&&isl(p.fr)===isl(isle))&&!fl.board&&chance(.88)){ if(p.need.toilet>.7)yield* visit(p,best(p,'toilet',p.x),true); if(!p.fr&&Math.abs(p.x-H)>150)yield* tram(p,H); yield* travel(p,gx); }
    while(true){ const walkT=dist(p,gx)/1.55+25, spare=tl(fl)-160-walkT; if(fl.board||spare<35)break;
      const N=p.need; let k=null,b=.42; for(const [q,w] of [['toilet',1.25],['food',1],['drink',.95],['fun',.8],['rest',.6]]){const v=N[q]*w+rr(-.1,.1);if(v>b){b=v;k=q;}}
      if(!k){ if(!p.fr&&Math.abs(p.x-wayX(p,gx))>125&&chance(.75))yield* tram(p,wayX(p,gx)); const end=sim.t+rr(30,70); yield* gateWait(p,fl,()=>fl.board||sim.t>end||tl(fl)<165); if(fl.board||tl(fl)<165)break; continue; }
      const u=best(p,k,gx); if(!u){N[k]=0;continue;} if(!p.fr&&Math.abs(wayX(p,u.x)-p.x)>140&&chance(.8))yield* tram(p,wayX(p,u.x)); const w0=N[k]; yield* visit(p,u,spare<70); if(p.z<-58.3)yield* walk(p,fromUnit(p,u)); if(N[k]>=w0-.01)N[k]*=.5; n++; }
    /* go to the gate, with a last comfort stop when there is time */
    if(p.need.toilet>.55&&tl(fl)>100){const u=best(p,'toilet',gx);yield* visit(p,u,true);}
    if(!p.fr&&Math.abs(p.x-wayX(p,gx))>150&&tl(fl)>250)yield* tram(p,wayX(p,gx)); p.say('Heading to gate '+L.gateName(fl.gate)); if(tl(fl)<70+dist(p,gx)/1.8){p.v=2.7;p.say('Running for gate '+L.gateName(fl.gate));}
    if(p.fr!==L.frAt(gx).k)yield* travel(p,gx);
    if(Math.abs(p.x-gx)>22||p.z<-50){yield* walk(p,[...outHold(p),...spine(p,gx+rr(-5,9))]);p.seatR=-1;}
    if(!fl.board&&!fl.shut)yield* gateWait(p,fl,()=>(fl.board&&(p.grp<=fl.group||tl(fl)<(fl.call?-150:90)))||fl.shut);
    else if(!fl.shut&&p.grp>fl.group)yield* gateWait(p,fl,()=>p.grp<=fl.group||tl(fl)<(fl.call?-150:90)||fl.shut);
    if(fl.shut)return yield* missed(p,fl);
    p.say('Queueing to board'); yield* join(p,fl.gq,w=>outHold(p)); yield* front(p,fl.gq,()=>!fl.scanBusy||fl.shut);
    if(fl.shut)return yield* missed(p,fl);
    fl.scanBusy=1; yield* walk(p,[con(gx+10,-38.7)],1.5); p.face(PI/2).act(3).say('Scanning the boarding pass'); const ag=fl.agent?yield* fl.agent(p,fl):yield rr(.2,.4); fl.scanBusy=0; if(ag==='no'&&!fl.shut){p.act(0);return yield* missed(p,fl);} if(ag==='wait'&&!fl.shut){p.act(0);yield* walk(p,[con(gx+rr(12,15),-39.6),con(gx+rr(12,17),rr(-46,-41))]);yield ()=>p.grp<=fl.group||p.recall||fl.shut||!fl.agent;p.recall=0;return yield* airside(p,fl);} fl.boarded++; S.board++; if(sim.meter)sim.meter('board',p.mood,p); p.act(0).note('Boarding pass scanned at gate '+L.gateName(fl.gate));
    p.drop(8|16); yield* walk(p,[con(gx+rr(6,8),-38),con(gx-12.6,-38+rr(-.2,.2)),con(gx-13.5,-36.4)]); yield* jetWalk(p,fl.gate,0,fl.greet&&fl.doorQ?Math.max(.4,.985-fl.doorQ.length*.045):1); return yield* aboard(p,fl); }
  /* t0 -> t1 along the glass bridge */
  function* jetWalk(p,g,a,b){ const o=rr(-.35,.35),pts=[]; const G=sim.gates[g]; for(let k=0;k<=8;k++){const t=a+(b-a)*k/8,q=A.jetPoint(g,G.jet,t);pts.push([q.x+Math.cos(q.yaw)*o,q.y,q.z-Math.sin(q.yaw)*o,5]);} p.say('Walking through the glass bridge'); yield* walk(p,pts); }
  const seatPos=(r,c)=>({x:L.cab.seatX[c],z:L.cab.row1+(r-1)*L.cab.pitch-L.cab.s0-.13});
  function* aboard(p,fl){ const pl=fl.plane; p.note('On board, seat '+p.seatNo); fl.onboard++; p.sat=1;p.lk=P.look[p.i]; if(!pl||!pl.hero){p.done=1;return;}
    /* flight.greet=function*(person,flight): somebody stands at the aircraft door and sees people one at a time. Returning 'no' sends the person back to the terminal */
    let inn=0; if(fl.greet){ const Q=fl.doorQ=fl.doorQ||[]; Q.push(p); let at=-1; while(fl.greet&&(fl.doorBusy||Q[0]!==p)){const n=Q.indexOf(p);if(n!==at){at=n;const j=A.jetPoint(fl.gate,sim.gates[fl.gate].jet,Math.max(.3,.985-n*.045));if(n)yield* walk(p,[[j.x,j.y,j.z,5]],.8);}p.act(0);yield .3;} {const n=Q.indexOf(p);if(n>=0)Q.splice(n,1);} if(fl.greet){ fl.doorBusy=1; const r=yield* fl.greet(p,fl); fl.doorBusy=0; inn=r==='in'; if(r==='no'){ fl.onboard--;fl.boarded--;p.sat=0;p.keep=0; const j=A.jetPoint(fl.gate,sim.gates[fl.gate].jet,1),g=fl.gate,gx=L.gx(g); p.jump(j.x,j.y,j.z,5); yield* jetWalk(p,g,1,0); yield* walk(p,[con(gx-13.5,-37.4),con(gx-8.2,-39.5),con(gx-8.2,-50)]); return yield* missed(p,fl); } } }
    /* the detailed aircraft: go down the aisle in aircraft coordinates and sit down */
    const F=L.cab.floor,s=seatPos(p.row,p.col); if(inn)p.v*=.85;else{p.jump(-1.5,F,-12.76,6,-PI/2);p.v*=.85;} p.say('Finding seat '+p.seatNo); const k=(x,z)=>[x,F,z,6];
    yield* walk(p,inn?[k(0,s.z-.32)]:[k(-.1,-12.76),k(0,s.z-.32)]); p.act(5).say('Lifting a bag into the locker'); yield rr(1.2,3.5); p.drop(2|1|32); p.jump(s.x,F,s.z,6,0); P.act[p.i]=2; p.say('In seat '+p.seatNo); pl.cabin.push(p); if(chance(.3))p.carry(16); p.keep=1; }
  function* missed(p,fl){ S.missed++; if(sim.meter)sim.meter('missed',1,p); p.note('Missed '+fl.no+'. The desk rebooks them for tomorrow'); EV('late',p.name+' missed '+fl.no+' to '+fl.city,{p:p.id}); p.mood=15; leaveSeat(p); yield* walk(p,[con(p.x,-50.4)]); yield rr(4,9); yield* leave(p,'train'); }
  sim.seatPos=seatPos;

  /* ---------------------------------------------------------------- arriving at the airport */
  const doorX=x=>{let b=L.doors1[0];for(const d of L.doors1)if(d!==H&&Math.abs(d-x)<Math.abs(b-x))b=d;return b;};
  function* checkin(p,fl){ // now inside a kerb door on F1
    const heavy=p.has(4);
    if(!heavy&&chance(.45)){ p.note('Already checked in online'); }
    else if(!heavy||chance(.35)){ const f=kiosks.filter(k=>!k.by).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)); const k=f[ri(Math.min(3,f.length))]; if(k){k.by=p;p.say('Printing a boarding pass'); yield* walk(p,[hall(k.x,k.z+(k.yaw?1:-1)*0+(k.yaw?.75:-.75))]); p.look(k.x,k.z).act(3); yield rr(5,10); p.act(0); k.by=null; p.note('Boarding pass printed at a kiosk');} }
    if(heavy){ let ds=desks.filter(d=>d.air===fl.airline&&!d.shut); if(ds.every(d=>d.q.n>=6)){ds=desks.filter(d=>!d.shut);if(!ds.length)ds=desks.slice();} ds.sort((a,b)=>a.q.n-b.q.n+rr(-.4,.4)); const d=ds[0]; p.say('Queueing for bag drop'); const tq=sim.t; yield* join(p,d.q,w=>[hall(d.x+rr(-1,1),Math.max(-201,w.z-2.5))]); yield* front(p,d.q,sim.deskGate); if(d.play){p.face(PI).act(0).say('At the check-in desk');if(yield* d.play(p,fl,d)){p.act(0);yield* walk(p,[hall(p.x-Math.sign(d.side)*2.2,-181.8)]);return;}} p.face(PI).act(3).say('At the check-in desk'); if(sim.meter)sim.meter('desk',sim.t-tq,p); yield rr(2,3.5)*sim.pace.desk;
      /* the suitcase goes on the scale and away */
      const b=new Bag((R()*4294967295)>>>0,p.x+.5,F1,p.z,1); p.drop(4|128); p.act(5); if(b.ok){ b.tag=fl.code+' '+(100000+ri(899999)); b.owner=p; p.bagB=b; b.flight=fl; b.kg=9+ri(22); fl.checked++; S.bags++; if(d.agent)d.agent.act(5); yield* (function*(){b.path=[[d.x+1.1,F1+.45,-179.2],[d.x+1.1,F1+.5,-178]];b.k=0;b.v=1.2;yield ()=>b.path===null;})(); if(d.agent)d.agent.act(3); yield 2; p.note(`Checked a ${b.kg} kg suitcase, tag ${b.tag}`); b.g=bagOut(b,d,fl); if(d.agent)d.agent.act(0);} yield rr(1.5,3); p.act(0); yield* walk(p,[hall(p.x-Math.sign(d.side)*2.2,-181.8)]); } }
  const pocc=sim.plazaOcc=L.plazaSeats.map(()=>null);
  /* ---- the garden hall between check-in and security. col: which promenade. seats: benches, cafe tables, the rim of the falls */
  const GH=L.gh, GD=L.gardenSeats, gocc=sim.gardenOcc=GD.map(()=>null), bridge=(x,s)=>[[x,F1,-156.5-s*10.6,1],[x,F1+GH.br*.85,-156.5-s*6,1],[x,F1+GH.br,-156.5,1],[x,F1+GH.br*.85,-156.5+s*6,1],[x,F1,-156.5+s*10.6,1]];
  const lawn=(p,k)=>{ const c=GH.cols[k],x=H+c+rr(-1,1)*(Math.abs(c)===27?.8:1.7); return [...(Math.abs(p.x-H)>56?[hall(H+Math.sign(p.x-H)*rr(50,55),Math.min(-182,p.z))]:[]),hall(x,-173.4),...(Math.abs(c)===27?bridge(x,1):[]),hall(x,-141+rr(-.6,.8))]; };
  function* garden(p,fl,crew){ if(p.z>-150)return; const s=p.x<H?-1:1, near=GH.cols.map((c,k)=>[Math.abs(H+c-p.x)+Math.abs(c+24)*.35+rr(0,26),k]).sort((a,b)=>a[0]-b[0]);
    if(!crew&&fl&&fl.tDep-sim.t>(L.frOf(fl.gate).k?560:360)&&chance(.45)){ let i=-1; for(let t=0;t<12&&i<0;t++){const q=ri(GD.length);if(!gocc[q]&&(GD[q].x-H)*s>-14)i=q;} if(i>=0){ const g=GD[i]; gocc[i]=p; p.say(g.say); yield* walk(p,[...(Math.abs(p.x-H)>56?[hall(H+s*rr(50,55),-182)]:[]),...g.in.map(q=>hall(q[0]+rr(-.4,.4),q[1]+rr(-.3,.3))),hall(g.x,g.z)]);
        if(g.sit){p.jump(g.x,F1,g.z,1,g.yaw);P.act[p.i]=g.act||2;} else p.face(g.yaw).act(g.act||0); if(!g.sit&&!g.act&&chance(.4))p.act(3); p.need.fun=Math.max(0,p.need.fun-.35); if(g.cafe){p.need.drink=Math.max(0,p.need.drink-.6);p.note('Had a coffee at '+g.cafe);} else p.note(g.note); yield Math.min(rr(18,55),Math.max(4,fl.tDep-sim.t-300)); p.act(0); gocc[i]=null; yield* walk(p,[...g.out.map(q=>hall(q[0]+rr(-.5,.5),q[1]+rr(-.4,.4)))]); return; } }
    if(!crew)p.say('Walking through the garden hall'); yield* walk(p,lawn(p,near[0][1])); }
  sim.garden=garden;
  function* security(p,crew){ yield* garden(p,p.fl,crew); p.say('Queueing for security'); const tq=sim.t;
    if(!crew){ yield* join(p,secQ,w=>[hall(H-23.4,-137)].concat(secQ.a.length*.72>200?[]:[hall(H-23.6,Math.min(-125,w.z))])); yield* front(p,secQ,()=>docs.some(d=>d.q.n<7)); const d=docs.filter(d=>d.q.n<7).sort((a,b)=>a.q.n-b.q.n||Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]||docs[0]; yield* join(p,d.q); yield ()=>d.q.a[0]===p&&p.qd<.1; p.face(-PI/2).act(3).say('Showing an ID'); yield rr(.4,.8)*sim.pace.sec; p.act(0); yield* front(p,d.q); }
    const l=lanes.filter((l,k)=>l.open&&(crew?k===L.lanes.length-1:1)).sort((a,b)=>a.q.n-b.q.n||Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]||lanes.find(l=>l.open)||lanes[3];
    yield* join(p,l.q,crew?()=>[hall(H+27,-137),hall(l.x,-122)]:null); yield* front(p,l.q,()=>l.dv.some(v=>!v)&&(!l.gate||l.gate(p))); const s=l.dv.findIndex(v=>!v); l.dv[s]=p; yield* walk(p,[hall(l.x+.15,-114.6+s*1.6)],1.3); p.face(-PI/2).act(5).say('Putting bags in a tray'); const kept=p.has(1|2|32|64); p.drop(1|2|32|64|8|16); if(l.play)l.play(p,kept,s); yield rr(1.5,3.4)*sim.pace.sec;
    p.act(0); yield ()=>!l.pre; l.pre=p; l.dv[s]=null; yield* walk(p,[hall(l.x-1,-110.4),hall(l.x-1,-109)],1.6); p.say('Next for the body scanner'); yield ()=>!l.scan; l.scan=p; l.pre=null; yield* walk(p,[hall(l.x-1,-107.5)],1.5); p.face(PI).act(4).say('In the body scanner'); yield .7*sim.pace.sec; p.act(0); l.n++; const beep=chance(.06); l.scan=null; yield* walk(p,[hall(l.x-1,-105.4)]); if(l.body)yield* l.body(p,l); else if(beep){l.alarm=1;p.act(4).say('A quick pat-down');p.note('Chosen for an extra check');yield 6;l.alarm=0;p.act(0);}
    yield* walk(p,[hall(l.x+.2,-104.4+rr(0,4))]); p.face(-PI/2).act(5).say('Collecting belongings'); if(l.wait)yield ()=>!l.wait||!l.wait(p); yield rr(2,4.5); p.carry(kept).act(0); if(!crew){p.note('Through security');if(sim.meter)sim.meter('sec',sim.t-tq,p);} yield* walk(p,[hall(l.x+rr(-1,1),-97.8)]); const far=p.fl&&L.frOf(p.fl.gate).k, u=(l.x-H)*.55, q=H+(u<0?-1:1)*Math.min(20,5.2+Math.abs(u)); const sd=u<0||u===0&&chance(.5)?-1:1,wx=H+sd*rr(8,Math.max(10,Math.min(20,Math.abs(l.x-H)*.8)));
    if(!crew&&p.fl&&p.fl.tDep-sim.t>(L.frOf(p.fl.gate).k?470:280)&&chance(.45)){ const S0=L.plazaSeats; let i=-1; for(let t=0;t<9&&i<0;t++){const k=ri(S0.length);if(!pocc[k]&&(S0[k].x-H)*sd>0)i=k;} if(i>=0){ const g=S0[i]; pocc[i]=p; p.say(g.say); yield* walk(p,[...g.in.map(q=>hall(q[0]+rr(-.3,.3),q[1]+rr(-.3,.3))),hall(g.x,g.z)]); if(g.sit){p.jump(g.x,F1,g.z,1,g.yaw);P.act[p.i]=chance(.2)?7:2;if(chance(.4))p.carry(16);} else p.face(g.yaw).act(chance(.5)?3:0); p.note(g.note); yield rr(14,38); p.drop(16).act(0); p.need.rest=Math.max(0,p.need.rest-.4); pocc[i]=null; yield* walk(p,g.out.map(q=>hall(q[0]+rr(-.4,.4),q[1]+rr(-.4,.4)))); } }
    if(far&&chance(.7)){yield* walk(p,[hall(wx,L.plz.light+rr(-1,1)),con(H+rr(4,8),-72.6-rr(0,.8))]);return;} yield* walk(p,[hall(wx,L.plz.light+rr(-1,1))]); yield* walk(p,[con(q+rr(-.6,1),-68),con(q,-58.5)]); }
  /* groups form at fixed spots in the check-in hall and downstairs, everyone facing the middle */
  const SPOTS=[-61,-54,-37,-31,-13,-7,8,14,31,37,54,61].flatMap(x=>[[x,-198.2],[x+2.6,-193.4],[x-1.5,-187.8]]).filter(s=>!(Math.abs(Math.abs(s[0])-46)<4)).map(s=>({x:H+s[0],z:s[1],n:0}));
  const LOW=L.arr.spots.map(s=>({x:H+s[0],z:s[1],n:0}));
  const nearSpot=(p,L0)=>{const f=L0.filter(s=>s.n<6).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));return f[ri(Math.min(5,f.length))];};
  const standAt=function*(p,s,mk){ const a=(s.n++)*1.05+rr(-.2,.2)+s.x; p.spot=s; yield* walk(p,[mk(s.x+Math.cos(a)*1.15,s.z+Math.sin(a)*1.15)]); p.look(s.x,s.z); };
  const WHY=['Checking the departure board','Waiting for the rest of the group','Repacking a bag','Making a phone call','Looking for a passport','Finishing a coffee'];
  function* linger(p,c,fl){ const s=nearSpot(p,SPOTS); if(!s)return; if(c)c.meetAt=s; p.say(c?'Saying goodbye to '+c.name:pick(WHY)); yield* standAt(p,s,hall); const t1=sim.t+Math.min(rr(35,95),Math.max(8,fl.tDep-sim.t-400)); while(sim.t<t1){p.act(pick([0,0,3,5,4]));yield rr(4,10);} if(c&&c.ok){p.act(4);c.act(4).say('One last hug');yield 2.5;p.note('Said goodbye to '+c.name);} p.act(0); s.n--; if(c)c.bye=1; }
  function* seeOff(c,p,at){ yield .7; c.say('Coming in with '+p.name); yield* at(c); yield ()=>c.meetAt||p.dead||p.fl.shut; if(c.meetAt){ yield* standAt(c,c.meetAt,hall); while(!c.bye&&!p.dead){c.act(pick([0,0,3]));yield 2;} c.meetAt.n--; c.act(6).say('Waving goodbye'); yield rr(4,9); c.act(0); } const ux=L.upX[c.x<H?0:1]; yield* walk(c,[hall(ux+.6,-197.2)]); yield* walk(c,[grd(ux+.6,-185.4)],.8); yield* onward(c,pick(['taxi','bus','app','shuttle'])); }
  function* depart(p,fl,how,at){ // at: function* bringing them to a door on F1
    p.note('Arrived by '+how); let c=null; if(/taxi|lift|car,/.test(how)&&chance(.24)){ c=new Person(8,p.x+.7,P.y[p.i],p.z+.5,P.lvl[p.i]); if(c.ok){ident(c);c.kind='staff';c.need=null;c.title='Seeing off '+p.name;c.g=seeOff(c,p,at);}else c=null; }
    yield* at(p); if(c||chance(.42))yield* linger(p,c,fl); yield* checkin(p,fl); yield* security(p); yield* airside(p,fl); }
  /* the ways in */
  const viaBridge=function*(p){ yield* walk(p,[up(H+rr(-2.2,2.2),-161.6-rr(0,3.5))]); if(!sim.walkSig){p.say('Waiting to cross').face(PI);yield ()=>sim.walkSig;yield rr(0,1);} yield* walk(p,[up(H+rr(-1.6,1.6),-140),up(H+rr(-1,1),-133),hall(H+rr(-2,2),-201)]); };
  const fromTrain=(tr,ox)=>function*(p){ const tz=LS.rail.tracks[tr.k],pz=-276; const st=LS.railStair[ox<0?0:1],y=LS.rail.plat.y; yield* walk(p,[[p.x,y,pz+(tz>pz?3:-3),3],[st+rr(-1,1),y,pz+rr(-.8,.8),3]]); yield* walk(p,[[H+(ox<0?-3:3),F1,-274,4]],.8); yield* viaBridge(p); };
  const fromLot=function*(p){ const ls=LS.lotStair,b=LS.bays[p.bayI===undefined?p.bay:p.bayI],j=rr(-.6,.6); yield* walk(p,[...(b?b.walk.map(q=>[q[0]+(b.s?j*.6:j),q[1],q[2]+(b.s?j*.5:j),3]):[out(ls.foot+1,p.z+rr(-1,1))]),out(ls.foot,ls.z)]); yield* walk(p,[[ls.top,F1,ls.z,4]],.8); yield* viaBridge(p); };
  const fromKerb=function*(p){ const d=doorX(p.x); yield* walk(p,[up(p.x+rr(-.6,.6),-134.4),up(d+rr(-1,1),-133),hall(d+rr(-1.5,1.5),-201)]); };
  const fromOuter=function*(p){ const c=H+L.curb.up.reduce((a,b)=>Math.abs(b-(p.x-H))<Math.abs(a-(p.x-H))?b:a),j=rr(-1.6,1.6); yield* walk(p,[up(p.x+rr(-.5,.5),-147.9+rr(-.4,.4)),up(c+j,-147.6)]); yield rr(0,1.2); yield* walk(p,[up(c+j,-134.3)]); const d=c===H?H:doorX(p.x); yield* walk(p,[up(d+rr(-1,1),-133),hall(d+rr(-1.5,1.5),-201)]); };
  const fromBus=function*(p){ const d=H-62; yield* walk(p,[out(p.x,-134),out(d+rr(-1,1),-133.2),grd(d+rr(-1,1),-202),grd(d+rr(-1,1),L.arr.mid),grd(L.upX[0]-.6,L.arr.mid),grd(L.upX[0]-.6,-185.4)]); yield* walk(p,[hall(L.upX[0]-.6,-197.4)],.8); yield* walk(p,[hall(L.upX[0]+rr(-2,2),-199.5)]); };
  const fromLow=function*(p){ let d=H-62;for(const e of [H-24,H+24])if(Math.abs(e-p.x)<Math.abs(d-p.x))d=e; const ux=L.upX[d<H?0:1]; yield* walk(p,[out(d+rr(-1,1),-133),grd(d+rr(-1,1),-202),grd(d+rr(-1,1),L.arr.mid),grd(ux-.6,L.arr.mid),grd(ux-.6,-185.4)]); yield* walk(p,[hall(ux-.6,-197.4)],.8); yield* walk(p,[hall(ux+rr(-2,2),-199.5)]); };
  const fromSide=function*(p){ const z=LS.link.z,e=p.x<H; yield* walk(p,[up(e?LS.garage.x1+3:LS.rental.x0-3,z+rr(-1,1)),up(H+(e?-1.6:1.6),z+rr(-1,1))]); yield* viaBridge(p); };
  sim.ways={fromOuter,fromSide,fromLow,fromTrain,fromLot,fromKerb,fromBus};

  /* a new departing passenger with ticket */
  const newPax=(fl,x,y,z,lvl)=>{ if(fl.off)return null; const p=new Person(0,x,y,z,lvl); if(!p.ok)return null; ident(p); p.kind='dep'; p.fl=fl; const k=fl.seats.pop()||[L.cab.rows,ri(6)]; p.row=k[0];p.col=k[1];p.seatNo=p.row+'ABCDEF'[p.col]; p.grp=L.cab.grp(p.row); p.cls=p.row<=5?'Front Row':'Standard'; p.from='Puffin Bay';p.to=fl.city; p.carry(chance(.45)?1:0).carry(chance(.5)?2:0).carry(chance(.05)?64:0); if(chance(.5))p.carry(4); fl.booked--; fl.pax.push(p); return p; };
  sim.newPax=newPax;sim.airside=(p,fl)=>airside(p,fl);sim.visit=(p,u)=>{leaveSeat(p);return visit(p,u,true);};
  const cameBy=()=>pick(['taxi','taxi','taxi','taxi','a lift from a friend','a lift from a friend','car, bay '+(1+ri(600)),'hire car','metro and Harbour Link','Harbour Link from the hotel','train from the city','train from the city','bus']);
  sim.early=(fl)=>{const p=newPax(fl,(k=>k&&chance(fl.tDep-sim.t<430?1:.85)?k*L.VB+rr(-85,85):rr(-90,480))(L.frOf(fl.gate).k),F1,rr(-57,-54),1);if(!p)return;p.drop(4);p.note('Arrived by '+cameBy());p.note('Through security');p.g=airside(p,fl);};
  /* suitcases that were checked in earlier and are coming off the scanner now */
  sim.preBags=(fl,n)=>{ let k=0; for(const p of fl.pax){ if(k>=n)break; if(p.bagB||!p.ok)continue; const b=new Bag((R()*4294967295)>>>0,H+rr(20,34),.95,-77,0); if(!b.ok)break; b.tag=fl.code+' '+(100000+ri(899999));b.owner=p;p.bagB=b;b.flight=fl;b.kg=9+ri(22);b.where='Just scanned';fl.checked++;const w=k*2.6,x=b.x; b.g=(function*(){yield w;yield* sortTo(b,fl,x);})(); k++; } };
  sim.early2=(fl)=>{const p=newPax(fl,H+rr(-55,55),F1,rr(-202,-188),1);if(!p)return;p.note('Arrived by '+cameBy());p.g=(function*(){yield rr(0,45);yield* checkin(p,fl);yield* security(p);yield* airside(p,fl);})();};
  sim.startPax=(p,fl,how,at)=>{p.g=depart(p,fl,how,at);};

  /* ---------------------------------------------------------------- arriving passengers */
  /* ground floor: main aisle -> a lane beside a carousel -> north aisle -> a portal in the customs wall. Round the carousels and gardens, never through them (L.clm) */
  const near1=(l,x)=>l.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a), aisle=()=>L.clm.aisle+rr(-2.3,2.1), nz=()=>L.clm.north+rr(-1.6,.5);
  /* the arrivals hall itself: by the corridors (L.arr), never across the shops and seats */
  const AR=L.arr, near0=x=>AR.cor.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a), jt=()=>rr(-1.5,1.5);
  const hallTo=(p,x1)=>{ const t=x1-H,c=near0(p.x-H),esc=Math.abs(Math.abs(t)-46)<2; if(p.z>-175)return []; if(esc)return [grd(H+c+jt(),p.z),grd(H+c+jt(),AR.mid),grd(x1+(t<0?-1:1)*.2+.6,AR.mid)]; if(AR.cor.includes(t))return Math.abs(t-(p.x-H))<9?[grd(x1+jt(),p.z)]:[grd(H+c+jt(),p.z),grd(H+c+jt(),AR.north+rr(-1,1.2)),grd(x1+jt(),AR.north+rr(-1,1.2))]; return []; };
  const toSpot=(p,s)=>{ const c=H+near0(s.x-H)+jt(); return [...low(p,c),grd(c,s.z)]; };
  const low=(p,x1)=>{ if(p.z<-141)return hallTo(p,x1); const o=[]; let x=p.x; if(p.z>-104){ const l=H+near1(L.clm.lanes,(p.x+x1)/2-H)+rr(-1,1); o.push(grd(p.x+(l>p.x?1:-1),aisle()),grd(l,aisle()),grd(l,nz())); x=l; } else if(p.z>-134){ const c=L.car[Math.max(0,Math.min(4,Math.round((p.x-H)/40)+2))],d=p.x-c.x; if(p.z>c.z-3&&Math.abs(d)<11.4){ x=c.x+(d>0?12.3:-12.3)+rr(-.5,.8)*(d>0?1:-1); o.push(grd(x,p.z)); } o.push(grd(x,nz())); }
    const m=near1(L.lowLanes,(x+x1)/2-H)+rr(-1.3,1.3); o.push(grd(H+m,-142.6),grd(H+m,-168.5),grd(x1+(Math.abs(x1-H)<3.4?4:Math.abs(Math.abs(x1-H)-46)<2?.6:rr(-1,1)),AR.south+rr(-1.6,1.6))); return o; };
  /* no bag yet: some sit down on the planted island in front of the belt until the first ones drop */
  const pods=L.car.map(()=>Array(12).fill(null)); function* podSit(p,c,lx){ const O=pods[c.id],z=L.clm.pod; for(let i=0;i<12;i++)if(O[i]&&(O[i].dead||!O[i].ok))O[i]=null; const fr=O.map((q,i)=>q?-1:i).filter(i=>i>=0); if(!fr.length||!chance(.6))return; const i=pick(fr),n=i<6,sx=c.x+(i%6-2.5)*1.45,sz=z+(n?-1.86:1.86); O[i]=p; yield* walk(p,[grd(lx,z+(n?-3.1:3.1)),grd(sx,z+(n?-3.1:3.1)),grd(sx,sz)]); p.face(n?0:PI).act(2).say('Waiting for the first bags'); const t0=sim.t; yield ()=>!p.bagIn||p.bagIn.dead||p.bagIn.ready||sim.t-t0>200; yield rr(0,3); p.act(0); O[i]=null; if(p.bagIn)p.note('Waiting for a suitcase at carousel '+(c.id+1)); yield* walk(p,[grd(sx,z+(n?-3.1:3.1)),grd(lx,z+(n?-3.1:3.1))]); }
  function* leave(p,how){ // from anywhere in the concourses to the outside world
    if(p.fr)yield* travel(p,0);
    const e=Math.abs(p.x-L.exitX[0])<Math.abs(p.x-L.exitX[1])?0:1; const gx=L.exitX[e]; if(Math.abs(p.x-gx)>140&&chance(.7))yield* tram(p,H);
    p.say('Heading for the exit'); yield* walk(p,[...outHold(p),...spine(p,gx+rr(-1,1)),con(gx+rr(-1,1),-58.5),con(gx+rr(-.4,.4),-72.3)]); yield* walk(p,[grd(gx+rr(-.4,.4),-84.2)],.8);
    if(p.bagIn){ const fl=p.fl,c=fl.car===undefined?L.car[2]:L.car[fl.car]; const a=rr(0,L.carLen); let q=L.carAt(c,a); const ox=(q.x-c.x)*1.12,oz=(q.z-c.z)*1.5; p.note('Waiting for a suitcase at carousel '+(c.id+1)); const lx=c.x+(ox>0?12.2:-12.2)+rr(-.8,.8); yield* walk(p,[grd(p.x+(lx>p.x?1:-1),aisle()),grd(lx,aisle()),grd(lx,-112.6)]); if(!p.bagIn.ready&&!p.bagIn.dead)yield* podSit(p,c,lx); yield* walk(p,[...(oz<0&&Math.abs(ox)<10?[grd(lx,c.z+oz-.4)]:[]),grd(c.x+ox,c.z+oz)]); p.look(c.x,c.z); const t0=sim.t;
      yield ()=>{const b=p.bagIn;return b.dead||b.give||(b.ready&&!b.held&&Math.hypot(b.x-p.x,b.z-p.z)<2.4)||sim.t-t0>240;}; if(!p.bagIn.dead&&p.bagIn.ready){p.act(5);yield .8;p.bagIn.taken=1;p.act(0).carry(4).note('Picked up the suitcase');if(sim.meter)sim.meter('bag',sim.t-t0,p);} else {p.note('Suitcase did not turn up. Reported it at the desk');p.mood-=40;if(sim.meter)sim.meter('lost',1,p);yield 6;} p.bagIn=null; }
    const gr=!how&&p.fl&&p.fl.greet&&p.fl.greet.shift();
    if(gr&&gr.ok){ yield* walk(p,[...low(p,gr.x),grd(gr.x+.8,gr.z+.7)]); p.look(gr.x,gr.z).act(4).note('Met by '+gr.name); gr.say('Hugging '+p.name).act(4); p.mood=Math.min(100,p.mood+20); yield 3; p.act(0);gr.act(0); p.bay=gr.bay;gr.meet=p; yield* onward(p,'car'); return; }
    if(!how&&chance(.4)){ const s=nearSpot(p,LOW); if(s){ p.say(pick(['Waiting for the rest of the group','Calling home','Looking up the way to town','Putting a coat on'])); yield* walk(p,toSpot(p,s)); yield* standAt(p,s,grd); const t1=sim.t+rr(20,60); while(sim.t<t1){p.act(pick([0,3,0,5]));yield rr(4,9);} p.act(0); s.n--; } }
    yield* onward(p,how||pick(ONW)); }
  const ONW=[]; for(const [k,n] of [['taxi',15],['app',24],['shuttle',9],['lift',5],['car',6],['hire',5],['train',21],['bus',7],['metro',13],['coast',8],['P3',4],['P4',2],['hotel',3]])for(let i=0;i<n;i++)ONW.push(k);
  sim.onward=(p,how)=>onward(p,how);
  function* onward(p,how){ if(sim.wayOf&&p.bay===undefined)how=sim.wayOf(how); if(how==='taxi'&&sim.taxiQ&&sim.taxiQ.a.length+(sim.taxiQ.coming||0)>38+rr(0,14)){how=pick(['train','metro','app']);p.note('Taxi line too long, taking the '+how);} if(how==='car'&&p.bay===undefined&&chance(.5))how='garage'; const lk=/^(metro|coast|P3|P4|hotel)$/.test(how); if(how==='train'||how==='car'||how==='garage'||how==='hire'||lk){ const ux=L.upX[p.x<H?0:1]; p.say(how==='train'?'Going to the train':how==='hire'?'Going to pick up a hire car':lk?'Going to the Harbour Link':'Walking to the car park'); yield* walk(p,[...low(p,ux),grd(ux+.6,-185.2)]); yield* walk(p,[hall(ux+.6,-197.2)],.8); yield* walk(p,[hall(H+rr(-3,3),-201.5-rr(0,2))]); if(!sim.walkSig){p.say('Waiting to cross').face(0);yield ()=>sim.walkSig;yield rr(0,1);} yield* walk(p,[up(H+rr(1,2.4),-134),up(H+rr(1,2.4),-162)]);
      if(how==='train'){ const st=ri(2),x0=LS.railStair[st],y=LS.rail.plat.y; yield* walk(p,[up(H+rr(1,2.4),-262),up(H+(st?3:-3),-274)]); yield* walk(p,[[x0,y,-276,3]],.8); const k=ri(2),px=H+(st?1:-1)*pick([4,11,18,26,33,40])+rr(-.4,.4); yield* walk(p,[[px,y,-276+(k?-1:1)*rr(2,3.4),3]]); p.say('Waiting for the train to town').face(k?0:PI); const T=sim.rail[k]; for(let w=0;w<6;w++){ yield ()=>T.doors>.8; yield rr(0,3); if(T.doors<.9||p.dead)continue; yield* walk(p,[[p.x,y,LS.rail.tracks[k]+rr(-.8,.8),8]]);if(Math.abs(T.x-H)>.5){yield* walk(p,[[p.x,y,-276+(k?-1:1)*2.4,3]]);continue;} p.ride={o:T,ox:p.x-T.x,oz:p.z-T.z};p.note('Took the train to town');yield ()=>Math.abs(T.x-H)>700||!T.on; break; } }
      else if(lk)yield* sim.linkOff(p,how); else if(how!=='car')yield* sim.sideOff(p,how); else { yield* walk(p,[up(H+2.4,LS.lotStair.z),[LS.lotStair.top,F1,LS.lotStair.z+.6,4]]); yield* walk(p,[out(LS.lotStair.foot,LS.lotStair.z+.6)],.8); yield* sim.driveOff(p); } return; }
    const d=how==='bus'?H-62:how==='taxi'?H+62:p.x<H?H-24:H+24; if(how==='app'){sim.book(p);p.say('Checking where the car is');} yield* walk(p,[...low(p,d),grd(d+rr(-1,1),-202),out(d+rr(-1,1),-133)]); yield* sim.pickup(p,how); }
  function* arrive(p,fl,seat){ const g=fl.gate; p.v*=1; const o=fl.plane;
    if(o.hero&&seat){ const F=L.cab.floor,k=(x,z)=>[x,F,z,6]; p.act(0); p.jump(rr(-.1,.1),F,p.z-.35,6); yield* walk(p,[k(0,-12.76),k(-1.6,-12.76)],1.15); }
    const q=A.jetPoint(g,sim.gates[g].jet,1); p.jump(q.x,q.y,q.z,5); yield* jetWalk(p,g,1,0); const gx=L.gx(g); p.note('Landed from '+fl.city+', gate '+L.gateName(g)); S.arr++; yield* walk(p,[con(gx-13.5,-37.4),con(gx-8.2+rr(-.5,.5),-39.5),con(gx-8.2+rr(-.6,.6),-50)]);
    if(p.conn){ const f2=p.conn; p.fl=f2;p.kind='dep';p.to=f2.city;const k=f2.seats.pop()||[L.cab.rows-1,ri(6)];p.row=k[0];p.col=k[1];p.seatNo=p.row+'ABCDEF'[p.col];p.grp=1;f2.pax.push(p);p.note('Connecting to '+f2.no+' to '+f2.city+', gate '+L.gateName(f2.gate)); yield* airside(p,f2); return; }
    if(p.need.toilet>.6){yield* visit(p,best(p,'toilet',H));} else if(p.need.drink>.68&&chance(.4))yield* visit(p,best(p,'drink',H),true);
    if(p.z<-58.3)yield* walk(p,[con(p.x,-57)]); yield* leave(p); }
  sim.newArr=(fl,k,conn)=>{ const q=A.jetPoint(fl.gate,1,1); const p=new Person(0,q.x,q.y,q.z,5); if(!p.ok)return null; ident(p); p.kind='arr';p.fl=fl;p.from=fl.city;p.to='Puffin Bay';p.row=k[0];p.col=k[1];p.seatNo=p.row+'ABCDEF'[p.col];p.cls=p.row<=5?'Front Row':'Standard';p.need.toilet=rr(.2,1); if(conn)p.conn=conn; p.carry(chance(.45)?1:0).carry(chance(.5)?2:0); return p; };
  sim.arrive=arrive;

  /* ---------------------------------------------------------------- staff */
  const staff=(role,x,z,y,lvl,job,title)=>{const p=new Person(role,x,y,z,lvl);if(!p.ok)return p;p.name=pick(FIRST)+' '+pick(LAST);p.title=title;p.kind='staff';p.doing=title;if(job){p.g=job(p);}else p.g=(function*(){while(1)yield 30;})();return p;};
  sim.staff=staff;
  desks.forEach(d=>{d.agent=staff(3,d.x,-177.9,F1,1,function*(p){p.face(0);while(1){p.say(d.q.a.length?'Checking in passengers':'Tidying the desk');yield 4;}},'Check-in agent, '+sim.AIRLINES[d.air].name);});
  docs.forEach(d=>staff(4,d.x+.9,-122.3,F1,1,function*(p){p.face(PI/2);while(1){p.act(d.q.a.length?3:0);yield .6;}},'Document check officer'));
  L.lanes.forEach((g,k)=>{ staff(4,g.x+2.9,-108.5,F1,1,function*(p){p.face(PI/2);while(1){p.act(3);yield rr(3,9);p.act(0);yield 1;}},'X-ray operator, lane '+(k+1)); staff(4,g.x-2.1,-105.4,F1,1,function*(p){p.face(0);while(1){p.act(lanes[k].alarm?5:0);yield .8;}},'Security officer, lane '+(k+1)); });
  units.forEach(u=>{ if(u.kind==='toilet')return; const role=7; const t=L.unitPlan(u).till; if(!t)return; const sz=u.kind==='kids'?-61.2:t.z-1.9,eat=u.kind==='food'||u.kind==='bar'||u.kind==='coffee'; if(u.kind==='food')staff(11,t.x-1.3,sz,F1,1,function*(p){while(1){p.say('Cooking').face(0).act(5);yield rr(4,9);yield* walk(p,[con(t.x-1.3+rr(-.5,.6),sz)],.6);}},'Cook, '+u.name); staff(eat&&u.kind!=='food'?7:role,t.x,sz,F1,1,function*(p){p.face(PI);while(1){p.face(PI).act(u.q.a.length?3:0);yield rr(2,5);if(eat&&chance(.35)){yield* walk(p,[con(t.x+rr(-.3,1.3),sz)]);p.face(0).act(5);yield 2;yield* walk(p,[con(t.x,sz)]);}}},'Assistant, '+u.name); });
  for(let k=0;k<17;k++){const fk=k<9?0:1+(k&3); staff(6,fk?fk*L.VB+rr(-80,80):rr(-90,480),-54,F1,1,function*(p){ while(1){ p.act(0).say('Pushing a cleaning cart'); const g=fk?14+(fk-1)*4+ri(4):ri(14),x=L.gx(g)+rr(-14,14); yield* walk(p,[con(p.x,-53.9),con(x,-53.9),con(x,-50.2)],.8); for(let i=0;i<4;i++){p.act(5).say('Mopping near gate '+L.gateName(g));yield rr(2,4);yield* walk(p,[con(x+rr(-4,4),-50.2+rr(-.3,.3))],.5);} } },'Cleaner');}
  for(let k=0;k<8;k++) staff(9,k<4?rr(-60,420):(k-3)*L.VB+rr(-70,70),-54,F1,1,function*(p){ while(1){ const x=k<4?rr(-95,490):(k-3)*L.VB+rr(-85,85); p.say('On patrol'); yield* walk(p,spine(p,x),.75); p.face(rr(0,6)); yield rr(5,14);} },'Airport police');
  for(let k=0;k<3;k++) staff(8,H-30+k*30,-198,F1,1,function*(p){while(1){p.act(0).face(0).say('Helping travellers find the way');yield rr(6,20);p.act(3);yield 3;}},'Information guide');
  for(const [x,z,y] of [[H-39,-73.6,PI],[H+45,-73.6,PI]]) staff(4,x,z,0,0,function*(p){while(1){p.face(PI).act(3);yield 5;p.act(0);yield 2;}},'Hold-baggage screener');
  function claimStaff(){ const at=(role,t,x,z,yaw,says)=>staff(role,H+x,z,0,0,function*(p){while(1){p.face(yaw).act(chance(.5)?3:0);if(says)p.say(pick(says));yield rr(4,11);}},t);
    at(3,'Baggage services',70.5,-84.5,0,['Looking for a green suitcase','Typing a report with two fingers','Phoning a hotel about a bag']);at(5,'Oversize baggage',-66.4,-85.5,0,['Weighing a surfboard','Signing for a cello']);at(7,'Barista, Carousel Coffee',89,-87.9,0,['Making a flat white','Steaming milk']);
    for(const s of [-1,1])at(4,'Customs officer',s*21,-143.4,PI,['Watching the green channel','Asking about a cheese']);
    rounds(5,'Trolley attendant',[[-20,-101.6,7,5,PI],[-20,-96,0],[20,-96,0],[20,-101.6,7,5,PI],[20,-96,0],[60,-96,0],[60,-101.6,6,5,PI],[60,-96,0],[-20,-96,0]],['Pushing trolleys back','Counting trolleys'],.9,0);
    for(const s of [-1,1])rounds(8,'Watching the bag machine',[[s*4,-85.1,26,3,PI],[s*9,-85.1,30,0,PI],[s*6.4,-86.8,0]],['Looking through the telescope','Following one suitcase with a finger'],.8,0); }
  /* people who look after the halls, and children who run through them */
  const rounds=(role,title,pts,says,v=1.1,lv=1,kid)=>{ const n=ri(pts.length),mk=lv?hall:grd,p=staff(role,H+pts[n][0],pts[n][1],lv?F1:0,lv,null,title); if(!p.ok)return; if(kid)P.look[p.i]=(P.look[p.i]&~31)>>>0; else if((P.look[p.i]&31)===0)P.look[p.i]=(P.look[p.i]|5)>>>0; p.v=v; p.g=(function*(){let k=n;while(1){k=(k+1)%pts.length;const q=pts[k];p.act(0).say(says[k%says.length]);yield* walk(p,[mk(H+q[0]+rr(-.2,.2),q[1]+rr(-.2,.2))]);if(q[2]){if(q[4]!==undefined)p.face(q[4]);p.act(q[3]||0);yield q[2]*rr(.6,1.4);}}})(); return p; };
  for(const s of [-1,1]){ rounds(5,'Hall gardener',[[s*11,-148,9,5,s*PI/2],[s*11.4,-164,8,5,s*PI/2],[s*15.6,-157,7,5,-s*PI/2],[s*14,-170,0]],['Watering the ferns','Trimming the ivy round the falls','Checking the pond filter']); rounds(5,'Hall gardener',[[s*46,-163,9,5,-s*PI/2],[s*46,-150,8,5,-s*PI/2],[s*50,-141,0],[s*50,-170,0]],['Raking the gravel','Talking to the trees']); rounds(5,'Gardener, globe plaza',[[s*22.4,-90,8,5,-s*PI/2],[s*22.4,-82,8,5,-s*PI/2]],['Trimming the grasses','Watering the beds']); rounds(6,'Cleaner',[[s*46,-140,3,5],[s*14,-140,3,5],[s*13.6,-172,3,5],[s*48,-173,3,5],[s*50,-156,0]],['Sweeping the garden hall'],.8); rounds(6,'Cleaner',[[s*18,-188,3,5],[s*27.5,-170,3,5],[s*27.5,-140,3,5],[s*14.4,-140,0],[s*14.4,-170,3,5]],['Sweeping the arrivals hall'],.8,0); }
  claimStaff();
  for(let k=0;k<9;k++) rounds(8,'Child at Little Harbour',[[-66+k%3*2,-152+k%2,2,k&1?6:0],[-58-k%4,-146,1],[-84+k%5*1.4,-141.5,2,4],[-88,-160+k%4,1],[-72+k%3,-163,2,k%3?4:0],[-57,-158,1]],['Playing at Little Harbour'],2.3+k%3*.3,1,1);
  for(let k=0;k<4;k++) rounds(8,'Parent',[[-56.2,-160+k*4.4,30,k&1?3:0,PI/2],[-57,-159+k*4.2,20,3,PI/2]],['Watching the children play'],1.2);
  for(const [x,z,t] of L.halls.cafe) staff(7,H+x,z,F1,1,function*(p){while(1){p.face(p.yw=x<0?-PI/2:PI/2).act(3);yield rr(3,8);p.face(-p.yw).act(5);yield 3;}},t);
  staff(8,H+L.halls.piano[0],L.halls.piano[1],F1,1,function*(p){p.jump(H+L.halls.piano[0],F1,L.halls.piano[1],1,L.halls.piano[2]);while(1){p.act(2).say('Playing something slow and lovely');yield 40;}},'Pianist');
  sim.stop4=0;
  sim.airside=airside;sim.doorX=doorX0;sim.X=X;sim.visit=visit;sim.bagOut=bagOut;sim.tramRide=tram;sim.gateSeats=gateSeats;sim.kiosks=kiosks;sim.ident=ident;
  sim.lawn=lawn;
  const reset=()=>{ for(const s of SPOTS)s.n=0; for(const s of LOW)s.n=0; ebs.fill(null); };
  return {reset,viaBridge,depart,leave,arrive,ident,staff,gateSeats,walkTo:walk,jetWalk,con,hall,grd,out,up,security,spine,travel};
};
}
