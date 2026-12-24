/* Airport simulation, part 5: the village north of the railway. L.vil holds every position that both the simulation and the models (w_village.js) need.
   A.simVillage(X,W,c) is called by sim.js right after A.simLand. Everything stays on the village's own road. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, L=A.L.LAND, PI=Math.PI, TAU=PI*2;
/* ---------------------------------------------------------------- positions */
const V=L.vil={x0:-852,x1:1108,rr:12.5,lane:2.05,zebra:12};       // Kittiwake Lane: roundabouts at x0 and x1 (radius of the driving line), keep right
V.rz=x=>-386+10*Math.sin(x/190+.6);                              // centre line of the lane
V.hill={x:-180,z:-331,A:64,B:34,H:8.6};
V.hy=(x,z)=>{ const h=V.hill,q=(Math.hypot((x-h.x)/h.A,(z-h.z)/h.B)-.42)/.58; if(q<=0)return h.H; if(q>=1)return 0; return h.H*(1-q*q*(3-2*q)); };
/* footpath up the hill: a turn and a bit, from the lay-by to the top */
V.path=Array.from({length:19},(_,i)=>{ const t=i/18,a=PI*(-.40-1.05*t),q=1.03-.66*t; const x=V.hill.x+Math.cos(a)*V.hill.A*q,z=V.hill.z+Math.sin(a)*V.hill.B*q; return [x,V.hy(x,z)+.06,z]; });
/* car parks along the lane. s 1 south, -1 north. ent and ex: drives, ais: z of the aisle, z: middle of the stalls */
const row=(a,e,skip)=>{const o=[];for(let x=a;x<=e;x+=3)if(!skip||!skip(x))o.push(x);return o;};
V.lots={
  hill:{s:1,ent:-228,ex:-132,ais:-380,z:-373.7,xs:row(-217,-148)}, museum:{s:1,ent:-498,ex:-380,ais:-381,z:-374.7,xs:row(-487,-391)},
  pitch:{s:-1,ent:-552,ex:-632,ais:-413,z:-419.3,xs:row(-624,-561)}, garden:{s:-1,ent:-395,ex:-495,ais:-413,z:-419.3,xs:row(-487,-404)},
  motel:{s:-1,ent:-165,ex:-255,ais:-413,z:-419.3,xs:row(-247,-174)}, diner:{s:-1,ent:-66,ex:-126,ais:-409,z:-415.3,xs:row(-118,-75)},
  kart:{s:-1,ent:735,ex:600,ais:-409.5,z:-415.8,xs:row(609,726,x=>Math.abs(x-664)<7)}, ride:{s:-1,ent:548,ex:378,ais:-409,z:-415.3,xs:row(386,540,x=>Math.abs(x-463)<11)} };
/* Hop & Park: [x,z,yaw,taken] for every stall, nose north for yaw 0 */
V.ride=(()=>{ const o=[]; let s=7; const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;}; for(const [z,y] of [[-415.3,0],[-420.7,PI],[-433.3,0],[-438.7,PI],[-451.3,0],[-456.7,PI],[-469.3,0],[-474.7,PI],[-487.3,0],[-492.7,PI],[-505.3,0]])for(let x=386;x<=540;x+=3){ if(z>-425&&Math.abs(x-463)<11||z<-425&&Math.abs((x-386)%39-18)<1.6)continue; o.push([x,z,y,rnd()<(z>-460?.82:.6)?1:0]); } return o; })();
V.pitch={x:-592,z:-466,hx:36,hz:23};
V.pond={x:-44,z:-334,a:23,b:14}; V.lake={x:862,z:-333,a:50,b:21};
V.mill={x:-742,z:-338};
V.camp={x:410,z:-335};
/* the tug racing track: closed curve */
V.kart=(()=>{ const p=[[606,-440],[655,-433],[716,-435],[735,-450],[728,-468],[704,-470],[688,-456],[668,-458],[662,-474],[680,-488],[672,-502],[636,-505],[604,-498],[596,-470]],o=[],n=p.length; for(let i=0;i<n;i++){ const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n]; for(let k=0;k<7;k++){ const t=k/7,u=t*t,w=u*t,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*w); o.push([f(0),f(1)]); } } return o; })();
/* Fledgling Close: a street of houses, a U open to the lane. h: [x,z,yaw of the front (0 = south)] */
V.close={w:160,e:320,z:-468}; V.houses=(()=>{ const o=[]; for(let i=0;i<8;i++)o.push([170+i*20,-487,0]); for(let i=0;i<6;i++)o.push([190+i*20,-450,PI]); for(let i=0;i<6;i++)o.push([190+i*20,-416,0]); for(const z of [-420,-444])o.push([141,z,PI/2],[339,z,-PI/2]); return o; })();

A.simVillage=(X,W)=>{
  const {sim,P,rr,ri,pick,chance,Person,walk,mkVeh,rmVeh,drive,run,hooks,angd,DT}=X, g=(x,z)=>[x,0,z,3], hg=(x,z)=>[x,V.hy(x,z),z,3];
  const vil=sim.vil={cars:[],ball:{x:V.pitch.x,y:.12,z:V.pitch.z,px:V.pitch.x,py:.12,pz:V.pitch.z,vx:0,vy:0,vz:0},score:[0,0],zeb:0,n:0,van:null}, cars=vil.cars;
  const MAX=158;
  /* one villager. kid: a child. keeps count so that the village never grows beyond its share */
  const who=(role,x,y,z,title,kid)=>{ if(vil.n>=MAX)return null; const p=new Person(role,x,y,z,3); if(!p.ok)return null; vil.n++; p.onGone=()=>{vil.n--;}; if(kid)P.look[p.i]=(P.look[p.i]&~31)>>>0; else if((P.look[p.i]&31)===0)P.look[p.i]=(P.look[p.i]|(role===0||role===8?7:0))>>>0; W.ident(p); p.kind='staff'; p.need=null; p.title=title; p.from=p.to='Puffin Bay village'; return p; };
  /* somebody who stays put: does one thing, now and then another */
  const stay=(role,x,z,yaw,act,title,says,o={})=>{ const p=who(role,x,o.y||0,z,title,o.kid); if(!p)return p; if(o.name)p.name=o.name; if(o.bag)p.carry(o.bag); p.face(yaw).act(act).say(says); p.jump(x,o.y||0,z,3,yaw); p.g=(function*(){ while(1){ yield rr(9,30); if(act!==2&&act!==8&&act!==7){ p.act(o.alt===undefined?0:o.alt); yield rr(3,8); p.act(act); } p.face(yaw+rr(-.22,.22)); } })(); return p; };
  /* somebody on a round: [x,z,seconds there,act there,yaw there] */
  const tour=(role,title,says,pts,o={})=>{ const n=o.at===undefined?ri(pts.length):o.at%pts.length,q=pts[n],p=who(role,q[0],0,q[1],title,o.kid); if(!p)return p; if(o.v)p.v=o.v; if(o.bag)p.carry(o.bag); p.say(says); p.g=(function*(){ let k=n; while(1){ const c=pts[k]; if(c[2]){ if(c[4]!==undefined)p.face(c[4]); p.act(c[3]||0); yield c[2]*rr(.6,1.4); p.act(0); } k=(k+1)%pts.length; const e=o.j===undefined?.5:o.j; yield* walk(p,[g(pts[k][0]+rr(-e,e),pts[k][1]+rr(-e,e))]); } })(); return p; };

  /* ================================================================ driving: a loop of two lanes joined by a roundabout at each end */
  const lz=(x,d)=>V.rz(x)+d*V.lane;                                 // d 1: eastbound, -1: westbound
  const hold=v=>{ let gap=99; const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw); for(let i=0;i<cars.length;i++){ const q=cars[i]; if(q===v||q.dead)continue; const dx=q.x-v.x,dz=q.z-v.z,f=dx*fx+dz*fz; if(f>0&&f<18&&Math.abs(dx*fz-dz*fx)<1.5&&!(v.id<q.id&&dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw)>1)){ const d=f-6.6,w=Math.max(0,(d-1)*.8)+(q.v||0)*(d>1?1:.6); if(w<gap)gap=w; } }
    if(vil.zeb>0&&Math.abs(v.z-V.rz(v.x))<4){ const d=(V.zebra-v.x)*(fx>0?1:-1); if(d>4.5&&d<30)gap=Math.min(gap,Math.max(0,(d-6.5)*.6)); }
    if(gap<1){ v.jam=(v.jam||0)+DT; if(v.jam>9)return 3; } else v.jam=0; return gap<90?Math.max(0,gap):undefined; };
  const lane=(xa,xb)=>{ const d=xb>xa?1:-1,o=[]; for(let x=xa+d*22;(xb-x)*d>12;x+=d*24)o.push([x,0,lz(x,d)]); o.push([xb,0,lz(xb,d)]); return o; };
  const roundE=()=>{ const o=[],c=V.x1,z=V.rz(c); for(let i=0;i<=8;i++){const a=PI*.62-PI*1.24*i/8;o.push([c+V.rr*Math.cos(a),0,z+V.rr*Math.sin(a)]);} return o; }, roundW=()=>{ const o=[],c=V.x0,z=V.rz(c); for(let i=0;i<=8;i++){const a=-PI*.38-PI*1.24*i/8;o.push([c+V.rr*Math.cos(a),0,z+V.rr*Math.sin(a)]);} return o; };
  const clear=(x,d,b=24,a=10)=>{ for(let i=0;i<cars.length;i++){ const q=cars[i]; if(Math.abs(q.z-lz(x,d))<2.2){ const f=(q.x-x)*d; if(f>-b&&f<a)return false; } } return true; };
  const dirOf=v=>v.dir;
  /* along the lane until x, turning at the ends when needed */
  function* goTo(v,x,d,thru){ const sp=v.sp; while(1){ if(v.dir===d&&(x-v.x)*d>14)break; const end=v.dir>0?V.x1-22:V.x0+22; if((end-v.x)*v.dir>4)yield* drive(v,lane(v.x,end),{v:sp,r:6,hold,thru:1}); yield* drive(v,v.dir>0?roundE():roundW(),{v:7.5,r:2,hold,thru:1}); v.dir=-v.dir; } yield* drive(v,lane(v.x,x),{v:sp,r:6,hold,thru}); }
  const spawn=(type,x,d)=>{ const v=mkVeh(type,x,0,lz(x,d),d>0?-PI/2:PI/2); v.dir=d; v.sp=rr(9.5,12.5); cars.push(v); return v; };
  const pull=(o,q,v)=>{ const k=cars.indexOf(v); if(k>=0)cars.splice(k,1); };
  for(const n in V.lots){ const o=V.lots[n]; o.by=o.xs.map(()=>null); }
  /* into a car park, and out again: always the near side of the road */
  function* parkAt(v,o){ const f=[]; o.by.forEach((q,i)=>{if(!q&&!o.taken?.[i])f.push(i);}); if(!f.length)return -1; const i=pick(f); o.by[i]=v; const x=o.xs[i]; yield* goTo(v,o.ent-o.s*15,o.s,1); yield* drive(v,[[o.ent-o.s*7,0,lz(o.ent-o.s*7,o.s)],[o.ent,0,V.rz(o.ent)+o.s*7.5],[o.ent,0,o.ais],...(Math.abs(x-o.ent)>5?[[x,0,o.ais]]:[]),[x,0,o.z]],{v:7,r:4,hold}); v.yaw=o.s>0?PI:0; pull(o,i,v); return i; }
  function* leave(v,o,i){ cars.push(v); const x=o.xs[i]; yield* drive(v,[[x,0,o.ais]],{v:2.4,rev:1,r:0}); v.rev=0; o.by[i]=null; const ez=V.rz(o.ex)+o.s*9; yield* drive(v,[[x+o.s*2,0,o.ais],[o.ex-o.s*.2,0,o.ais],[o.ex,0,ez]],{v:6,r:3.6,hold}); let w=0; yield ()=>(w+=DT)>25||clear(o.ex+o.s*5,o.s); v.dir=o.s; yield* drive(v,[[o.ex,0,ez-o.s*2],[o.ex+o.s*8,0,lz(o.ex+o.s*8,o.s)],[o.ex+o.s*16,0,lz(o.ex+o.s*16,o.s)]],{v:7,r:5,hold,thru:1}); }
  /* what visitors do at each place: title, words, and a walk from the car to somewhere to stand */
  const S1={hill:()=>{ const x=V.hill.x+rr(-20,20); return ['Plane spotter','Watching the landings',[...V.path.map(q=>[q[0],q[1],q[2],3]),hg(x,-319+rr(-2,1))],PI,3]; },
    museum:()=>['Museum visitor','Looking at the old planes',[g(-441,-366),g(rr(-448,-434),-350),g(rr(-452,-398),rr(-350,-344))],rr(-1,1),3], pitch:()=>['Football parent','Cheering from the touchline',[g(rr(-606,-574),-430),g(rr(-622,-562),-440.6)],0,0],
    garden:()=>['Gardener','Choosing seedlings',[g(-446,-427.5),g(rr(-503,-476),rr(-452,-432))],0,5], motel:()=>['Motel guest','Checking in',[g(-176,-430),g(-172,-437)],0,0], diner:()=>['Hungry traveller','Off for pancakes',[g(-96,-425),g(-96,-436.5)],0,0], kart:()=>['Racing fan','Watching the tug race',[g(664,-419),g(rr(646,684),-425.4)],0,3] };
  const VIS=['hill','hill','museum','diner','garden','pitch','motel','kart'];
  const tourist=(x,d,first)=>run((function*(){ const v=spawn(chance(.2)?'van2':chance(.06)?'taxi':'car',x,d); let k=first; while(1){ if(chance(.72)||k){ const n=k||pick(VIS),o=V.lots[n]; k=0; const i=yield* parkAt(v,o); if(i<0){ yield* goTo(v,rr(-600,900),v.dir,1); continue; }
        const bx=o.xs[i],m=1+ri(3); let out=0; for(let j=0;j<m;j++){ const kid=j===2,q=S1[n](),p=who(0,bx+1.35,0,o.z+(j-1)*.8,q[0],kid); if(!p)break; out++; p.v=kid?1.5:1.6; p.onGone=()=>{vil.n--;out--;}; const back=g(bx+1.35,o.ais+(o.s>0?1.2:-1.2)); p.g=(function*(){ yield j*.7; p.say(q[1]); const way=[g(bx+1.35,o.z+o.s*3.4),...q[2]]; yield* walk(p,way); if(n==='motel'||n==='diner'){ p.act(3).say(n==='motel'?'Checking in':'Reading the menu'); yield rr(3,7); P.lvl[p.i]=7; yield rr(40,90); P.lvl[p.i]=3; p.act(0).say(n==='motel'?'Nicely rested':'Full of pancakes'); } else { p.act(q[4]); p.face(q[3]); if(n==='hill')gaze.push(p); yield rr(35,100); if(n==='hill')gaze.splice(gaze.indexOf(p),1); p.act(0); } p.say('Back to the car'); yield* walk(p,way.slice().reverse()); yield* walk(p,[g(bx+1.35,o.z)]); })(); yield .5; }
        const t0=sim.t; yield ()=>out===0||sim.t-t0>320; yield rr(2,8); yield* leave(v,o,i); }
      else { const e=v.dir>0?V.x1-60:V.x0+60; if(chance(.3)&&(v.dir<0&&v.x>V.close.e+40)){ // home to Fledgling Close
          const C=V.close; yield* goTo(v,C.e+15,-1,1); yield* drive(v,[[C.e+7,0,lz(C.e+7,-1)],[C.e+1.6,0,V.rz(C.e)-9],[C.e+1.6,0,C.z-1.6],[rr(215,290),0,C.z-1.6]],{v:6.5,r:5,hold}); yield rr(3,9); yield* drive(v,[[C.w-1.6,0,C.z-1.6],[C.w-1.6,0,V.rz(C.w)-9]],{v:6.5,r:5,hold}); let w=0; yield ()=>(w+=DT)>25||clear(C.w-5,-1); yield* drive(v,[[C.w-1.6,0,V.rz(C.w)-7],[C.w-9,0,lz(C.w-9,-1)],[C.w-18,0,lz(C.w-18,-1)]],{v:7,r:4,hold,thru:1}); }
        else yield* goTo(v,Math.abs(e-v.x)>40?v.x+(e-v.x)*rr(.4,1):e,v.dir,1); yield 0; } } })(),-1);
  const gaze=[];
  const FIRST=['museum',0,'hill',0,'diner',0,0,'pitch',0,'garden',0,'kart',0,'hill']; for(let k=0;k<14;k++)tourist(-790+k*138,k&1?-1:1,FIRST[k]);

  /* ---- Hop & Park: three shuttle vans, guests with suitcases ---- */
  { const o=V.lots.ride,bx=463,bz=-409,wait=[]; vil.wait=wait;
    for(let k=0;k<3;k++)run((function*(){ const v=mkVeh('van2',bx+(k?300*k:0),0,k?lz(bx+300*k,-1):bz-2.2,PI/2); v.dir=-1;v.sp=11.5;v.look=(v.look&~(15<<5))>>>0; cars.push(v); v.shuttle=1; let first=k===0;
      while(1){ if(!first){ yield* goTo(v,o.ent+15,-1,1); yield* drive(v,[[o.ent+7,0,lz(o.ent+7,-1)],[o.ent,0,V.rz(o.ent)-7.5],[o.ent,0,o.ais-1.2],[bx+16,0,o.ais-1.2]],{v:7,r:4,hold}); yield ()=>!vil.van; yield* drive(v,[[bx+6,0,bz-2.2],[bx,0,bz-2.2]],{v:4,r:3,hold}); } first=false; vil.van=v; v.yaw=PI/2; yield 1;
        for(let j=0;j<2+ri(3);j++){ const p=who(0,v.x-1+j*.7,0,-413.4,'Back from a holiday'); if(!p)break; p.carry(2|(chance(.3)?1:0)); let f=pick(V.ride); while(!f[3]||f[1]>-425)f=pick(V.ride); p.g=(function*(){ p.say('Trying to remember where the car is'); const ax=f[0]>bx?553.5:372.5; const az=f[1]+(f[2]?-5.2:5.2); yield* walk(p,[g(bx+(f[0]>bx?8:-8),-416.8),g(bx+(f[0]>bx?8:-8),-426.4),g(ax,-426.4),g(ax,az),g(f[0]+1.4,az),g(f[0]+1.4,f[1]+(f[2]?-3:3))]); p.act(5).say('Loading the boot'); yield rr(5,9); })(); yield .8; }
        yield rr(9,16); while(wait.length){ const p=wait.shift(); if(p.ok)p.van=v; yield .7; } yield 4; vil.van=null; yield* drive(v,[[o.ex+.2,0,o.ais-1.2],[o.ex,0,V.rz(o.ex)-9]],{v:6,r:4,hold}); let w=0; yield ()=>(w+=DT)>25||clear(o.ex-5,-1); v.dir=-1; yield* drive(v,[[o.ex,0,V.rz(o.ex)-7],[o.ex-8,0,lz(o.ex-8,-1)],[o.ex-16,0,lz(o.ex-16,-1)]],{v:7,r:5,hold,thru:1}); } })(),-1);
    run((function*(){ yield 2; let n=0; while(1){ if(wait.length<9){ const x=n<6?bx+rr(-6,6):rr(395,530),z=n<6?-416.4:rr(-427,-425),p=who(0,x,0,z,'Holidaymaker'); n++; if(p){ p.carry(2|(chance(.4)?8:0)|(chance(.3)?1:0)); p.van=0; p.g=(function*(){ p.say('Waiting for the shuttle to the terminal'); yield* walk(p,[...(p.z<-420?[g(x>bx?bx+8:bx-8,-425.6),g(x>bx?bx+8:bx-8,-417)]:[]),g(bx+rr(-6,6),-416.2+rr(-.5,.4))]); p.face(PI).act(chance(.5)?3:0); wait.push(p); yield ()=>p.van; const v=p.van; p.act(0).say('Off to the terminal'); yield* walk(p,[g(v.x+rr(-1.5,1.5),-413),g(v.x,-412.2)],1.3); })(); } } yield n<6?.2:rr(9,20); } })(),-1); }
  /* a village bus and a school trip coach go round and round */
  run((function*(){ const v=spawn('bus',-300,1); v.sp=9.5; while(1){ yield* goTo(v,V.zebra-14,-1,0); v.open=1; yield 9; v.open=0; yield* goTo(v,200,1,1); } })(),-1);

  /* ---- tug racing: five retired baggage tugs ---- */
  { const n=V.kart.length,tugs=[],S=[0]; for(let i=1;i<=n;i++)S.push(S[i-1]+Math.hypot(V.kart[i%n][0]-V.kart[i-1][0],V.kart[i%n][1]-V.kart[i-1][1])); const LT=S[n]; vil.tugs=tugs;
    for(let k=0;k<5;k++){ const v=mkVeh('bagtug',V.kart[0][0],0,V.kart[0][1],0); v.trail=[]; v.s=LT*k/5.5+4; v.k=0; v.off=rr(-1.5,1.5); v.base=rr(8.2,9.4); v.v=6; tugs.push(v); }
    hooks.push(()=>{ for(let j=0;j<5;j++){ const v=tugs[j]; let gap=99; for(let i=0;i<5;i++)if(i!==j){ let d=tugs[i].s-v.s; if(d<0)d+=LT; if(d<gap&&Math.abs(tugs[i].off-v.off)<1.4)gap=d; } while(S[v.k+1]<v.s)v.k++; const i=v.k,a=V.kart[i],b=V.kart[(i+1)%n],e=V.kart[(i+3)%n],f=(v.s-S[i])/(S[i+1]-S[i]),h=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1])),h2=Math.atan2(-(e[0]-b[0]),-(e[1]-b[1])); if(gap<7)v.off+=(v.off>0?-1:1)*.9*DT;
      const w=Math.min(v.base+Math.sin(sim.t*.11+j*2)*.9-Math.min(4,Math.abs(angd(h,h2))*4.5),gap<4?gap*2:99); v.brake=w<v.v-.3?1:0; v.v+=Math.max(-4*DT,Math.min(2.4*DT,w-v.v)); v.s+=v.v*DT; const nx=Math.cos(h),nz=-Math.sin(h); v.x=a[0]+(b[0]-a[0])*f+nx*v.off; v.z=a[1]+(b[1]-a[1])*f+nz*v.off; v.yaw+=angd(v.yaw,h)*.35; if(v.s>=LT){v.s-=LT;v.k=0;} } }); }

  /* ================================================================ football: ground crew against bus drivers, seven a side */
  { const Q=V.pitch,B=vil.ball,pl=[],HOME=[[-.95,0],[-.55,-.5],[-.55,.5],[-.2,0],[.1,-.6],[.1,.6],[.42,0]]; let cool=0,party=0,last=null,win=0;
    for(let t=0;t<2;t++)HOME.forEach((h,k)=>{ const s=t?-1:1,p=who(t?10:5,Q.x+h[0]*Q.hx*s,0,Q.z+h[1]*Q.hz,t?'Bus drivers United, number '+(k+1):'Ramp Rovers, number '+(k+1)); if(!p)return; p.g=(function*(){while(1)yield 60;})(); p.hx=h[0]*s; p.hz=h[1]; p.tm=t; p.gk=k===0; p.sp=rr(4,5.2); p.vv=0; pl.push(p); }); const ref=who(4,Q.x+4,0,Q.z+5,'Referee'); if(ref){ref.g=(function*(){while(1)yield 60;})();ref.sp=3.6;ref.vv=0;}
    const step=(p,x,z,sp)=>{ const i=p.i,dx=x-P.x[i],dz=z-P.z[i],l=Math.sqrt(dx*dx+dz*dz); const w=l<.35?0:Math.min(sp,l*1.6); p.vv+=Math.max(-.8,Math.min(.6,w-p.vv)); if(p.vv>.15&&l>.05){ const k=Math.min(1,p.vv*DT/l); P.x[i]+=dx*k;P.z[i]+=dz*k; P.yaw[i]+=angd(P.yaw[i],Math.atan2(-dx,-dz))*.35; P.act[i]=1; P.spd[i]=p.vv; } else { P.act[i]=0;P.spd[i]=0; P.yaw[i]+=angd(P.yaw[i],Math.atan2(-(B.x-P.x[i]),-(B.z-P.z[i])))*.2; } };
    const kick=(x,z,v,up)=>{ const dx=x-B.x,dz=z-B.z,l=Math.sqrt(dx*dx+dz*dz)||1; B.vx=dx/l*v; B.vz=dz/l*v; B.vy=up; };
    hooks.push(()=>{ B.px=B.x;B.py=B.y;B.pz=B.z; cool-=DT;
      if(party>0){ party-=DT; for(let i=0;i<pl.length;i++){ const p=pl[i]; if(p.tm===win&&!p.gk&&party>2){ step(p,last.x+Math.cos(i*1.1)*2.2,last.z+Math.sin(i*1.1)*2.2,4.6); if(p.vv<1&&p!==last)P.act[p.i]=4; } else step(p,Q.x+p.hx*Q.hx*.9,Q.z+p.hz*Q.hz*.8,3); } if(party<=2&&party+DT>2){ B.x=Q.x;B.z=Q.z;B.y=.12;B.vx=B.vy=B.vz=0; B.px=B.x;B.py=B.y;B.pz=B.z; } return; }
      B.x+=B.vx*DT;B.z+=B.vz*DT;B.y+=B.vy*DT; if(B.y>.12)B.vy-=9.8*DT; else { B.y=.12; B.vy=B.vy<-1.2?-B.vy*.45:0; } const fr=B.y>.2?.995:.955; B.vx*=fr;B.vz*=fr;
      const ex=Math.abs(B.x-Q.x),ez=B.z-Q.z; if(ex>Q.hx){ if(Math.abs(ez)<3.6&&B.y<2.4){ win=B.x>Q.x?0:1; vil.score[win]++; party=8; B.vx*=.1;B.vz*=.1; B.x=Q.x+Math.sign(B.x-Q.x)*(Q.hx+1.2); if(!last)last=pl[0]; for(const p of pl)p.say(p.tm===win?'Goal!':'Unlucky. Heads up!'); for(const p of fans)p.cheer=5; return; } B.x=Q.x+Math.sign(B.x-Q.x)*(Q.hx-.4);B.vx*=-.35;B.vz*=.5; } if(Math.abs(ez)>Q.hz){ B.z=Q.z+Math.sign(ez)*(Q.hz-.3);B.vz*=-.35;B.vx*=.6; }
      let n0=null,n1=null,d0=1e9,d1=1e9; for(let i=0;i<pl.length;i++){ const p=pl[i],dx=P.x[p.i]-B.x-B.vx*.3,dz=P.z[p.i]-B.z-B.vz*.3,d=dx*dx+dz*dz; if(p.tm){if(d<d1&&!(p.gk&&d>60)){d1=d;n1=p;}}else if(d<d0&&!(p.gk&&d>60)){d0=d;n0=p;} }
      for(let i=0;i<pl.length;i++){ const p=pl[i],s=p.tm?-1:1; if(p===n0||p===n1)step(p,B.x+B.vx*.25,B.z+B.vz*.25,p.sp+.7); else if(p.gk)step(p,Q.x-s*(Q.hx-1.6),Q.z+Math.max(-3,Math.min(3,(B.z-Q.z)*.35)),4); else step(p,Q.x+p.hx*Q.hx*.8+(B.x-Q.x)*.45,Q.z+p.hz*Q.hz*.8+(B.z-Q.z)*.28,p.sp*.8);
        const dx=P.x[p.i]-B.x,dz=P.z[p.i]-B.z; if(cool<0&&B.y<1.7&&dx*dx+dz*dz<1){ last=p; const gx=Q.x+s*Q.hx,far=Math.abs(gx-B.x); cool=.7; if(far<17&&Math.abs(B.z-Q.z)<15||p.gk&&0)kick(gx+s*2,Q.z+rr(-5.4,5.4),rr(14,18),rr(.6,3.4)); else if(p.gk||chance(.42)){ const m=pl[p.tm*7+3+ri(4)]; if(m&&m!==p)kick(P.x[m.i]+s*3,P.z[m.i],p.gk?17:rr(9,14),p.gk?6:rr(0,3)); } else { kick(B.x+s*4,B.z+rr(-2.4,2.4)-(B.z-Q.z)*.08,rr(5.5,7),0); cool=.45; } } }
      if(ref)step(ref,B.x*.75+Q.x*.25+3,B.z*.75+Q.z*.25+5,ref.sp);
      for(let i=0;i<fans.length;i++){ const f=fans[i]; if(f.cheer>0){f.cheer-=DT; P.act[f.i]=f.cheer>0?4:f.base;} } }); }
  const fans=[]; for(let k=0;k<6;k++){ const p=stay(k%3===2?0:8,V.pitch.x-17+k*6.6+rr(-1,1),-440.8,0,k%2?0:3,'Football supporter','Watching the match',{kid:k===2,bag:k%2?8:0}); if(p){p.base=k%2?0:3;fans.push(p);} } for(let k=0;k<4;k++)fans.push(stay(8,V.pitch.x-6+k*3.4,-493.9,PI,2,'Substitute','Waiting for a turn on the pitch')||{});
  for(let i=fans.length;i--;){ if(!fans[i]||fans[i].i===undefined)fans.splice(i,1); else if(fans[i].base===undefined)fans[i].base=2; }

  /* ================================================================ Spotters' Hill: everybody turns to the aeroplane that is flying */
  { const T=V.hill,spot=(x,z,act,says,o)=>{ const p=stay(0,x,z,PI,act,'Plane spotter',says,{y:V.hy(x,z)+(o&&o.up||0),...o}); if(p){ p.fix=act===2; gaze.push(p); if(!p.fix)p.g=(function*(){while(1)yield 60;})(); } return p; };
    for(const x of [-7,0,7])spot(T.x+x,T.z+13.3,3,'Reading a tail number through the telescope',{up:.3}); for(let k=0;k<4;k++)spot(T.x-19+k*2.3,T.z+11.9,2,'Writing registrations in a notebook'); for(let k=0;k<5;k++)spot(T.x+12+k*2.6+rr(-.5,.5),T.z+12.6+rr(-.8,.6),k%2?3:0,k%2?'Photographing the landings':'Listening to the tower on a scanner'); spot(T.x-3.2,T.z+13.2,0,'Can we see a big one now?',{kid:1,up:.3}); spot(T.x+3.4,T.z+13.2,3,'Counting engines',{kid:1,up:.3});
    const kx=T.x-37,kz=T.z+7,kid=stay(0,kx,kz,PI*.75,4,'Kite flyer','Flying a kite',{kid:1,y:V.hy(kx,kz),alt:4}); if(kid)V.kiteAt=[kx,V.hy(kx,kz)+1.5,kz]; stay(8,kx+1.6,kz+.7,PI*.8,0,'Proud parent','Holding the spare string',{y:V.hy(kx+1.6,kz+.7)});
    let best=null; hooks.push(()=>{ if(sim.tick%3)return; if(sim.tick%30===0){ best=null; let bd=1e12; for(let i=0;i<sim.planes.length;i++){ const q=sim.planes[i]; if(!q.on||q.mode==='stand'||q.v<16||q.y>420)continue; const d=(q.x-T.x)*(q.x-T.x)+(q.z-T.z)*(q.z-T.z); if(d<bd){bd=d;best=q;} } } for(let i=0;i<gaze.length;i++){ const p=gaze[i]; if(p.path||!p.ok)continue; const w=best?Math.atan2(-(best.x-P.x[p.i]),-(best.z-P.z[p.i])):PI+Math.sin(p.id)*.5,y=p.fix?PI+Math.max(-.7,Math.min(.7,angd(PI,w))):w; P.yaw[p.i]+=angd(P.yaw[p.i],y)*.16; if(!p.fix)P.act[p.i]=best||p.id%3===0?3:0; } });
    for(let k=0;k<2;k++){ const p=who(8,-140,0,-368,'Hill walker'); if(!p)break; p.g=(function*(){ yield k*40; while(1){ p.say('Climbing the hill for the view'); yield* walk(p,V.path.map(q=>[q[0],q[1],q[2],3])); yield* walk(p,[hg(T.x+rr(-15,15),T.z+4)]); p.face(PI).act(3); yield rr(20,50); p.act(0).say('Down for an ice cream'); yield* walk(p,V.path.map(q=>[q[0],q[1],q[2],3]).reverse()); yield* walk(p,[g(-124.5+k,-370)]); yield rr(8,16); } })(); }
    // the ice cream van
    stay(7,-122,-372.36,PI,5,'Ice cream seller','One scoop or two?',{y:.5}); for(let k=0;k<5;k++)stay(k%2?0:8,-121.6+k*1.05,-371.2+k*.35,k?PI/2-.3:0,k===0?3:0,k%2?'Hoping for sprinkles':'Ice cream queue','Next in line for a cone',{kid:k%2===1}); }

  /* ================================================================ museum, flight school, garden centre, allotments, farm */
  for(let k=0;k<6;k++)tour(k%3===2?0:8,'Museum visitor',['Reading the sign about the flying boat','Admiring the old airliner','Asking how the biplane flew'][k%3],[[-449+k*2,-352,14,3,0],[-426+k,-346,18,3,PI],[-399+k,-348,14,3,0],[-384,-353,6],[-462+k,-349,12,3,PI/2]],{at:k,kid:k===5,v:1.4});
  tour(5,'Museum volunteer','Polishing the old airliner',[[-441,-329.5,40,5,0],[-431,-333,30,5,-PI/2],[-396,-324,40,5,0]],{v:1.3}); stay(7,-468,-344.4,PI,3,'Guide','Telling the story of the first mail flight');
  for(let k=0;k<3;k++)stay(8,-467.4+k*1.3-1,-341.9+(k&1)*.7,0,k===1?3:0,'School trip','On a school trip',{kid:1});
  tour(8,'Flight instructor','Checking the trainer before a lesson',[[-301,-346.4,25,3,PI],[-295,-350.5,25,5,PI/2],[-318,-331,15]],{v:1.4}); tour(0,'Student pilot','First lesson today',[[-296,-346.4,30,5,PI],[-279,-343,25,3,PI/2],[-320,-330.6,12,3]],{v:1.5}); stay(8,-321,-330,PI,2,'Student pilot','Learning the phonetic alphabet'); stay(8,-319.4,-330,PI,2,'Student pilot','Drawing a course on a chart');
  for(let k=0;k<6;k++)tour(k===0?6:8,k===0?'Nursery gardener':'Garden centre customer',k===0?'Watering the seedlings':'Choosing something for the window box',[[-500+k*3,-436-k*2.4,14,5,0],[-484+k,-452,12,3,0],[-446+k*.8,-428,6],[-408+k*2,-440-k*2,16,5,PI],[-396,-452,10,3,0]],{at:k*2,bag:k%3===1?32:0,v:1.4});
  for(let k=0;k<5;k++){ const x=-650+k*24,z=k%2?-322:-346; tour(8,'Allotment holder',['Digging for potatoes','Tying up the beans','Weeding the carrots','Watering the pumpkins','Admiring the biggest marrow'][k],[[x+3.2,z+5.4,30,5,0],[x-3,z+5.4,26,5,0],[x+6.8,z-3,12,0]],{at:k,v:1.2,j:.2}); }
  tour(5,'Farmer','Counting the sheep again',[[-716,-404,20,3,0],[-770,-403,16,0,0],[-757,-352,12]],{v:1.5}); 

  /* ================================================================ motel and diner */
  for(let k=0;k<4;k++)stay(8,-217+k*4.1,-459.1,PI,7,'Motel guest','Dozing by the pool'); stay(8,-219.4,-474,-PI/2,0,'Motel guest','Testing the water with one toe'); for(let k=0;k<2;k++)tour(0,'Young guest','Running round the pool, which is not allowed',[[-221,-475.6],[-193,-475.6],[-193,-461.2],[-221,-461.2]],{kid:1,v:2.5,at:k*2,j:.25}); tour(3,'Motel manager','Checking the towels',[[-172,-440,20,0,PI],[-196,-459,8],[-230,-484.8,12,0,0]],{v:1.5});
  for(let k=0;k<4;k++)stay(k===3?0:8,-108+(k>>1)*5.4+(k&1?.86:-.86),-433.1,k&1?PI/2:-PI/2,8,'Diner guest',['A tall stack with syrup','Coffee and pie','One more milkshake','Chips before the flight'][k],{kid:k===3}); tour(7,'Diner server','More coffee?',[[-105,-434.5,8,3,0],[-95.5,-435.8,5],[-82,-434.5,7,3,0]],{v:1.8,bag:8}); stay(8,-79.5,-432.7,2.2,0,'Motorcyclist','Talking about the coast road',{bag:8}); stay(8,-78.2,-433.5,-1.2,0,'Motorcyclist','It is quicker by the harbour',{bag:8});

  /* ================================================================ the village: shops, green, crossing */
  const SHOP=[-27.5,-18.5,-9.5,-.5,8.5,17.5]; for(let k=0;k<7;k++)tour(8,'Shopping in the village',['A loaf and a newspaper','Posting a parcel','Looking in the windows','Buying stamps'][k%4],[[SHOP[k%6],-414.6,14,k%2?3:0,0],[SHOP[(k*5+2)%6],-414.4,10,3,0],[SHOP[(k+3)%6],-408.5,5,0]],{at:k,bag:k%2?32:0,v:1.4});
  for(let k=0;k<4;k++)stay(8,-15+(k>>1)*6.2+(k&1?.86:-.86),-409.6,k&1?PI/2:-PI/2,2,'At the cafe','Coffee in the sun'); for(let k=0;k<4;k++)stay(8,38.6+(k>>1)*6+(k&1?.86:-.86),-409.6,k&1?PI/2:-PI/2,k%3===0?8:2,'At The Windsock','Lunch outside the pub'); stay(3,-3,-388.6,PI,3,'Waiting for the village bus','The seven is usually on time');
  /* over the zebra crossing to the green and back: cars stop */
  for(let k=0;k<5;k++){ const kid=k>2,p=who(8,V.zebra+rr(-1,1),0,-368,kid?'Off to the playground':'Out for a walk',kid); if(!p)break; const zx=V.zebra,rz=V.rz(zx); p.v=kid?1.8:1.5; const over=function*(to){ const a=rz+(to<0?5.6:-5.6),e=rz+(to<0?-5.6:5.6),x=zx+rr(-1.2,1.2); yield* walk(p,[g(x,a)]); p.say('Waiting at the crossing'); vil.zeb++; yield .8; yield ()=>!cars.some(q=>Math.abs(q.z-rz)<5&&(Math.abs(q.x-zx)<4.4||Math.abs(q.x-zx)<17&&q.v>2.2&&(q.x-zx)*q.dir<0)); p.say(kid?'Only stepping on the white bits':'Crossing the lane'); yield* walk(p,[g(x,e)],1.15); vil.zeb--; };
    p.g=(function*(){ yield k*11; while(1){ p.say(kid?'Off to the swings':'Round the duck pond'); if(kid){ yield* walk(p,[g(14,-350),g(rr(40,60),-343)]); for(let q=0;q<5;q++){ yield* walk(p,[g(rr(38,66),rr(-346,-325))],1.5); yield rr(1,4); } yield* walk(p,[g(14,-350)]); } else { yield* walk(p,[g(12,-352),g(-14,-346),g(-17,-330)]); p.look(V.pond.x,V.pond.z).act(5).say('Feeding the ducks'); yield rr(14,30); p.act(0); yield* walk(p,[g(-14,-346),g(12,-352)]); } yield* over(-1); p.say('To the shops'); yield* walk(p,[g(rr(-24,20),-411)]); p.act(kid?0:3); yield rr(10,26); p.act(0); yield* over(1); } })(); }
  for(let k=0;k<5;k++)tour(0,'Playing',['You are it!','Again, again!','The floor is lava'][k%3],[[40+k*3,-344,1],[62-k*2,-329,2],[47,-326-k,1],[66,-342+k,1],[54,-336,2]],{kid:1,at:k,v:2.6,j:2}); stay(8,38.4,-347.9,0,2,'Parent','Five more minutes, then home'); stay(8,40,-347.9,0,7,'Grandparent','Resting eyes for a moment');
  for(let k=0;k<3;k++)stay(k?8:3,8+(k-1)*1.6,-338.6+(k===1?-1:0),0,k===1?5:3,'Village band','Practising the slow bit',{y:.75}); stay(8,2,-347.4,PI,2,'Listening to the band','They are nearly in tune'); stay(8,14.5,-347.4,PI,2,'Listening to the band','Requesting something faster');
  /* Fledgling Close */
  for(let k=0;k<4;k++){ const x=190+k*32; tour(8,'Neighbour',['Mowing the lawn','Washing the car','Trimming the hedge','Chatting over the fence'][k],[[x+4,-477.6,30,5,0],[x-3,-477.8,22,k===3?0:5,0]],{v:1.1,at:0}); }
  for(let k=0;k<3;k++)tour(0,'Playing in the close','Racing to the lamp post',[[200+k*4,-471.8],[286-k*5,-472,2],[262,-464.4,1],[212,-464.6]],{kid:1,v:2.9,at:k});
  /* joggers on the footpath beside the lane */
  for(let k=0;k<5;k++){ const s=k&1?-1:1,a=[-800,-560,-90,330,560][k],e=[-560,-250,300,760,1060][k],p=who(8,a+rr(0,120),0,V.rz(a)+s*6.6,'Out for a run'); if(!p)break; p.v=2.9+k*.13; const pts=[]; for(let x=a;x<=e;x+=20)pts.push([x,0,V.rz(x)+s*6.6,3]); const back=pts.slice().reverse(); p.jump(a,0,V.rz(a)+s*6.6,3); p.g=(function*(){ yield k*3; while(1){ p.say('Trying to beat the train'); yield* walk(p,pts); p.say('Getting breath back'); yield rr(4,9); yield* walk(p,back); yield rr(2,6); } })(); }

  /* ================================================================ Camp Contrail, the lake, tug racing */
  const cx=V.camp.x,cz=V.camp.z; for(let k=0;k<6;k++){ const a=k/6*TAU+.3; stay(k%3===1?0:8,cx+Math.cos(a)*3.3,cz+Math.sin(a)*3.3,Math.atan2(Math.cos(a),Math.sin(a)),k%2?8:2,'Camper',['Toasting a marshmallow','Telling the one about the go-around','Waiting for the kettle'][k%3],{kid:k===4}); }
  tour(8,'Camper','Putting up a tent, mostly',[[374,-346.4,40,5,0],[377.5,-343,30,5,PI/2]],{v:1.1,j:.2}); tour(0,'Camper','Fetching water',[[352,-345,10,5,0],[438,-326,6],[446,-348,5]],{v:1.7,kid:1}); stay(8,466,-308.4,PI,3,'Plane spotter','Ticking off the early freighter');
  for(let k=0;k<4;k++){ const q=[[820,-344.4,PI*.85],[862,-350.8,PI],[903,-342.5,-PI*.8],[866,-350.8,PI]][k]; stay(8,q[0],q[1],q[2],2,'Angler',['Nothing yet','It was this big','Shhh','A nibble, maybe'][k],{y:k%2?.35:0}); }
  for(let k=0;k<4;k++)stay(k===3?5:0,652+k*6.4,-426.2,0,k===3?3:k%2?3:0,k===3?'Race marshal':'Racing fan',k===3?'Counting laps':'Number four is catching up',{kid:k===1}); tour(5,'Mechanic','Changing a tug tyre',[[697,-424.6,30,5,PI/2],[690,-425.6,14,3,0]],{v:1.4,j:.2});
  tour(7,'Orchard keeper','Stacking the honesty box',[[868,-411.6,30,5,PI],[850,-424,20,5,0],[884,-436,20,5,0]],{v:1.3});
};
}
