/* Airport simulation, part 5: the kerbs on the ground. Eight shuttle lines at the island in the middle of the road, and the pickup centre where app rides collect people in rows A to E.
   Called by sim.js with its road helpers in c. Adds sim.shutWait (departing passengers who come by shuttle), sim.shut (one entry per line), sim.stalls; wraps sim.pickup for 'app' and 'shuttle'. Positions: L.curb. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, L=A.L.LAND, PI=Math.PI, H=L.H;
A.simCurb=(X,W,c)=>{
  const {sim,rr,ri,pick,chance,walk,drive,run}=X,{road,roomAt,holdCar,carType,mkCar,rmCar,AX}=c, C=L.curb, gr=(x,z)=>[x,0,z,3];
  const cross=x=>C.low.reduce((a,b)=>Math.abs(H+b-x)<Math.abs(H+a-x)?b:a);
  /* ================================================================ shuttles */
  const wait=sim.shutWait=[]; const LN=sim.shut=C.shut.filter(s=>s.i!==L.rental.tstop).map(s=>({...s,v:null,q:0}));   // stop 4 belongs to the car rental shuttles, see simrent.js
  const fromIsl=function*(p){ const d=cross(p.x),j=rr(-1.3,1.3),door=d<-50?-62:d<0?-24:24; yield* walk(p,[gr(p.x+rr(-.5,.5),C.islZ+rr(-.6,.8)),gr(H+d+j,C.islZ)]); yield rr(0,1); yield* walk(p,[gr(H+d+j,-134.2),gr(H+door+j*.6,-133.2)]); yield* sim.ways.fromLow(p); };
  LN.forEach((s,k)=>run((function*(){ yield k*7+rr(0,6); let first=1; while(1){ yield ()=>first||roomAt(AX,-153); const x=H+s.x,v=mkCar('shuttle',first?x-26:AX,-153); first=0; v.tint=s.c; v.name=s.n;
      yield* drive(v,[...(v.x<H-200?[[x-18,0,-153]]:[]),[x-11,0,-153],[x-4,0,C.busZ],[x,0,C.busZ]],{v:12,r:5,hold:holdCar}); v.yaw=-PI/2; s.v=v; yield .8; v.open=1;
      for(let n=0;n<11&&wait.length;n++){ const f=wait.shift(),p=sim.newPax(f,x-2.4+(n%2)*1.1,0,-148.4,3); if(p)sim.startPax(p,f,'shuttle, '+s.n,fromIsl); yield .55; }
      const t0=sim.t; yield ()=>sim.t-t0>11&&!s.q||sim.t-t0>24; v.open=0; s.v=null; yield 1; yield* drive(v,[[x+9,0,-153],[H+110,0,-153],[H+170,0,-154.4],[1180,0,-154.4]],{v:13,r:5,hold:holdCar,thru:1}); rmCar(v); yield rr(14,34); } })(),-1));
  function* shuttle(p){ const s=pick(LN),x=H+s.x+rr(-3,3),d=cross(p.x),j=rr(-1.3,1.3); p.say('Off to the '+s.n+' shuttle, stop '+(s.i+1)); yield* walk(p,[gr(p.x,-134.4),gr(H+d+j,-134.4)]); yield rr(0,1); yield* walk(p,[gr(H+d+j,C.islZ),gr(x,C.islZ+rr(-.5,1.1))]); p.face(0).say('Waiting for the '+s.n+' shuttle'); s.q++; yield ()=>s.v&&s.v.open; yield rr(0,2.5); if(s.v){ yield* walk(p,[gr(H+s.x-2.4+rr(-.3,.3),-148.7)]); } s.q--;S.shut++; p.note('Took the shuttle to '+s.n); }
  /* ================================================================ app rides: a booked car, a row and a stall */
  const ST=sim.stalls=C.rows.flatMap((r,ri_)=>C.stalls.map((x,i)=>({r,ri:ri_,i,x:H+x,n:r.k+(i+1),by:null})));
  function* ride(s,o){ yield ()=>roomAt(AX,-157.5); const v=mkCar(chance(.12)?'van2':carType('car'),AX,-157.5),za=C.rideZ[s.r.ai]; s.by=v; o.v=v; v.app=s.n;
    yield* drive(v,[[H-150,0,-157.5],[H-137,0,-163],[H-137,0,za],[s.x-11,0,za],[s.x-3.4,0,s.r.z],[s.x,0,s.r.z]],{v:12,r:4,hold:holdCar}); v.yaw=-PI/2; v.open=1; o.there=1; const t0=sim.t; yield ()=>o.inn>=o.n||sim.t-t0>130; yield 2.4; v.open=0; s.by=null; o.gone=1;
    yield* drive(v,[[s.x+8,0,za],[H+135.2,0,za],...L.carPath.rideOut],{v:11,r:4,hold:holdCar,thru:1}); rmCar(v); }
  let last=null;
  /* ordered on the phone while still in the hall, so the car is often there first */
  sim.book=p=>{ let o=last&&sim.t-last.t<9&&last.n<3&&chance(.5)&&(last.x<H)===(p.x<H)?last:null; if(!o){ const f=ST.filter(s=>!s.by&&(s.x<H)===(p.x<H)); if(!f.length)return null; const s=pick(f); s.by=1; o=last={t:sim.t,x:p.x,s,n:0,inn:0,there:0,gone:0,v:null}; run(ride(s,o),-1); } o.n++; p.app=o; p.note('App ride booked, pickup '+o.s.n); return o; };
  const S=sim.stats; S.app=S.shut=S.appLost=0;
  function* app(p){ const o=p.app||sim.book(p); if(!o)return false; const s=o.s,d=p.x<H?-27:27,j=rr(-1.4,1.4),iz=s.r.isl+rr(-.4,.4); p.say('Walking to pickup row '+s.r.k+', stall '+(s.i+1));
    yield* walk(p,[gr(H+d+j,-134.4)]); yield rr(0,.8); yield* walk(p,[gr(H+d+j,C.islZ)]); yield rr(0,1); yield* walk(p,[gr(H+d+j,-164.4),gr(H+d+j,iz),gr(s.x-1+rr(-1.6,1.6),iz)]);
    p.face(s.r.z>s.r.isl?PI:0).act(3).say('Waiting for the car at '+s.n); yield ()=>o.there||o.gone; p.act(0); if(o.gone){S.appLost++;p.note('The car left without them');return true;} yield* walk(p,[gr(s.x+rr(-.5,.8),s.r.z+(s.r.isl>s.r.z?1.1:-1.1))],1.2); o.inn++;S.app++; p.note('Picked up at '+s.n); return true; }
  const old=sim.pickup; sim.pickup=function*(p,how){ if(how==='shuttle'){yield* shuttle(p);return;} if(how==='app'){ if(yield* app(p))return; how='lift'; } yield* old(p,how); };
};
}
