/* Airport simulation, part 5: the working edges of the airfield. Aircraft care hangar, equipment yard, fire training, flying club (west);
   freighter, parcel shed, container yard, snow team, spotters' hill (east). Called by sim.js after simLand with the same arguments.
   L.ed holds every position that the models in w_edges.js share with this file. Nothing here leaves its own ground. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, L=A.L, PI=Math.PI;
const ed=L.ed={
  loop:[[-276,-82],[-682,-82],[-682,318],[-276,318]],                                   // west perimeter road, closed
  mx:{x0:-444,x1:-360,z0:-46,z1:14,b:[-423,-381],pz:-17,up:.42},                        // hangar with two bays; the aircraft in the first is on jacks
  store:{x:-318,z:52}, gse:{x0:-352,z0:-72,x1:-284,z1:14},
  fire:{x:-600,z:22,r:22,tx:-642,tz:-20},
  ga:{x0:-560,x1:-310,z0:176,z1:250,lane:[204,214],row:[[186,PI],[230,0]],xs:Array.from({length:9},(_,i)=>-540+i*14),skip:[2,6,12,15],club:[-604,196,-584,220]},
  frt:{x:822,z:30,k:1.12}, yard:{x0:860,z0:-128,x1:1002,z1:48},
  shed:{x0:872,x1:944,z0:-46,z1:-8,cx:908,cz:-27,hx:28,hz:6,y:1.02},
  stack:{x0:930,n:10,rows:[-118.5,-115.9,-113.3,-110.7,-90.3,-87.7,-85.1,-82.5],lane:-101},
  snow:{x0:884,x1:948,z0:14,z1:36,dx:977,dz:22,r:13}, road:{x:1014,z0:-116,z1:312},
  hill:{x:1066,z:100,r:24,h:5}, vor:{x:745,z:262} };
/* parcel sorter: metres along the loop -> place */
ed.belt=(s,o)=>{ const q=ed.shed,r=q.hz,l=q.hx-r,P=4*l+2*PI*r; s=((s%P)+P)%P; let x,z,h; if(s<2*l){x=-l+s;z=-r;h=-PI/2;} else if((s-=2*l)<PI*r){const a=-PI/2+s/r;x=l+r*Math.cos(a);z=r*Math.sin(a);h=PI-a;} else if((s-=PI*r)<2*l){x=l-s;z=r;h=PI/2;} else {s-=2*l;const a=PI/2+s/r;x=-l+r*Math.cos(a);z=r*Math.sin(a);h=PI-a;} o.x=q.cx+x;o.z=q.cz+z;o.h=h; return o; };
ed.beltLen=4*(ed.shed.hx-ed.shed.hz)+2*PI*ed.shed.hz;

A.simEdges=(X,W,c)=>{
  const {sim,P,rr,ri,pick,chance,Person,walk,mkVeh,drive,run,DT}=X, {road,roomAt,holdCar,carType,mkCar,rmCar,AX}=c;
  const E=sim.edge={fork:[],plane:[],stack:[],stand:[]};
  /* own vehicles that movers.js does not know: kept switched off for it, drawn by w_edges.js. ld: what they carry */
  const own=(set,type,x,z,yaw,ld=0)=>{ const v=mkVeh(type,x,0,z,yaw); v.on=0; v.ld=ld; v.lift=0; E[set].push(v); return v; };
  const still=(type,x,z,yaw,o={})=>{ const v=mkVeh(type,x,0,z,yaw,o); E.stand.push(v); return v; };
  const g=(x,z,y=0)=>[x,y,z,3];
  /* a person who goes round a list of [x,z,wait,act,face,words,y] */
  const loop=(role,title,pts,sp,o={})=>{ const n=o.at===undefined?ri(pts.length):o.at,p=new Person(role,pts[n][0],pts[n][6]||0,pts[n][1],3); if(!p.ok)return p; W.ident(p); p.kind='staff';p.need=null;p.title=title;p.v=sp||1.5;p.say(title); p.g=(function*(){ let k=n,first=1; while(1){ const q=pts[k],j=o.j===undefined?.25:o.j; if(!first)yield* walk(p,[g(q[0]+rr(-j,j),q[1]+rr(-j,j),q[6]||0)]); first=0; if(q[2]){ if(q[4]!==undefined)p.face(q[4]); p.act(q[3]||0); if(q[5])p.say(q[5]); yield q[2]*rr(.6,1.4); p.act(0).say(title); } k=(k+1)%pts.length; } })(); return p; };
  /* somebody who stays put */
  const stay=(role,title,x,z,y,yaw,acts,words)=>{ const p=new Person(role,x,y,z,3); if(!p.ok)return p; W.ident(p); p.kind='staff';p.need=null;p.title=title; p.face(yaw); P.pyaw[p.i]=yaw; p.g=(function*(){ yield rr(0,4); while(1){ p.act(pick(acts)).say(pick(words)); yield rr(4,14); } })(); return p; };

  /* ================================================================ aircraft that never leave: hidden from traffic control by mode 'stand' */
  const plane=(id,livery,reg,x,y,z,yaw,o={})=>{ const p={id,on:1,hero:false,x,y,z,yaw,pitch:0,roll:0,px:x,py:y,pz:z,pyaw:yaw,ppitch:0,proll:0,livery,reg,gear:1,flap:0,spoiler:0,rev:0,n1:0,beacon:0,strobe:0,landing:0,taxi:0,nav:0,doors:{L1:0,CF:0,CA:0,R1:0,R4:0},steer:0,v:0,mode:'stand',cabin:[],crew:[],edge:1,fl:null,...o}; sim.planes.push(p); return p; };
  const mx=ed.mx, bx=mx.b[0], jk=plane(-1,1,'N418MZ',bx,mx.up,mx.pz,0,{flap:1,spoiler:1,doors:{L1:1,CF:1,CA:1,R1:0,R4:1}}); plane(-2,4,'N207KR',ed.store.x,0,ed.store.z,PI); /* nose to the south: a tug can pull it straight out */
  /* gear swing test: up, a pause, down again */
  run((function*(){ while(1){ yield rr(26,40); jk.beacon=1; yield 3; while(jk.gear>0){jk.gear=Math.max(0,jk.gear-DT/7);yield 0;} yield 6; while(jk.gear<1){jk.gear=Math.min(1,jk.gear+DT/7);yield 0;} jk.beacon=0; } })(),-1);

  /* ================================================================ aircraft care hangar */
  const z0=mx.pz, by=mx.b[1];
  for(let k=0;k<4;k++){ const s=k&1?1:-1,x=bx+s*6.9,z=z0-7+(k>>1)*2.4; loop(10,'Engine fitter',[[x,z,14,5,s>0?PI/2:-PI/2,'Checking the engine'],[bx+s*13.6,z0-13+k*.8,5,5,0,'Choosing a spanner'],[x,z+1,9,3,s>0?PI/2:-PI/2,'Reading the manual']],1.3,{at:k%3}); }
  for(let k=0;k<3;k++) stay(10,'Airframe mechanic',bx+[-2.6,2.7,-5.2][k],z0+[13.2,17,19][k],6.28,[-PI/2,PI/2,-PI/2][k],[5,5,3,0],['Inspecting the tail','Greasing the elevator hinge','Writing it all down']);
  stay(10,'Lead mechanic',bx-3.9,z0-12.6,3.3,-PI/2,[3,0],['Signing off the job cards','Counting down the gear test']);
  for(let k=0;k<5;k++) loop(10,'Sheet metal worker',[[by+(k&1?6.6:-6.6),z0-9+k*4.6,16,5,k&1?PI/2:-PI/2,'Fitting a new panel'],[by+(k&1?12.5:-12.5),z0+3+k,6,5,PI,'Finding the right rivets'],[by+(k&1?6.8:-6.8),z0-6+k*4.2,9,5,k&1?PI/2:-PI/2,'Drilling, very carefully']],1.3,{at:k%3});
  for(let k=0;k<3;k++) loop(10,'Stores clerk',[[mx.x0+4.5,-34+k*3,8,5,PI/2,'Fetching a part'],[mx.x0+6,-38.2,.1,0],[-404.8-k*1.2,-39,7,5,0,'At the workbench'],[-404.4,9.5+k,3,0],[mx.x0+5,10,2,0]],1.7);
  for(let k=0;k<2;k++) loop(5,'Apron crew',[[ed.store.x+6+k,30,10,3,0,'Checking the engine covers'],[ed.store.x-8-k,46,8,5,PI/2,'Checking the chocks'],[-352,24+k*3,6,0]],1.6);
  /* equipment yard */
  for(let k=0;k<4;k++) loop(5,'Equipment crew',[[-344+k*13,-50.6,12,5,0,'Charging a power unit'],[[-346,-334.5,-321,-304][k],-24.6,9,5,PI,'Checking the tyres'],[-297+k,-37+k*.6,5,3,0,'Ticking off the list'],[-303.5,-37,.1,0]],1.6,{at:k%3});

  /* ================================================================ fire training ground: hose drill, over and over */
  const f=ed.fire; for(const [s,a] of [[-1,.42],[1,.42]]) for(let k=0;k<2;k++) stay(12,'Fire crew, hose drill',f.x+s*(16+k*1.6),f.z+(13.5+k*1.5),0,s*.87,[5],['Holding the hose steady','Aiming for the middle of the target']);
  stay(12,'Training officer',f.x+3,f.z+18.5,0,0,[3,6,0],['Timing the drill','Waving the next crew forward']); for(let k=0;k<3;k++) stay(12,'Trainee firefighter',f.x-3-k*1.3,f.z+20+(k&1)*.6,0,0,[0,0,3],['Waiting for a turn','Watching how it is done']);
  loop(12,'Trainee firefighter',[[f.tx+6,f.tz+9,8,5,0,'Rolling a hose'],[f.tx+9,f.tz+2,6,0,PI/2],[f.x-13,f.z-24,6,5,PI,'Checking the pump']],2.1); stay(12,'Trainee firefighter',f.tx+.6,f.tz+3.2,9.72,PI,[6,0],['Waving from the training tower']);

  /* ================================================================ flying club */
  const G=ed.ga,spots=G.row.flatMap(([z,y])=>G.xs.map(x=>[x,z,y])).filter((_,i)=>!G.skip.includes(i));
  for(let k=0;k<6;k++){ const q=spots[k*2+1],s=q[2]?-1:1; loop(k&1?1:8,'Private pilot',[[q[0]+1.6,q[1]-3.1*s,7,5,PI/2,'Checking the propeller'],[q[0]+6.3,q[1]+.6*s,6,3,PI/2,'Looking along the wing'],[q[0]+1.7,q[1]+5*s,6,5,PI/2,'Moving the rudder by hand'],[q[0]+6.3,q[1]+.4*s,1,0],[q[0]+1.75,q[1]-.5*s,9,5,PI/2,'Dipping the fuel tank']],1.4,{j:.12}); }
  [[-579.4,201.6],[-579.4,208],[-579.4,214.4]].forEach(([x,z],k)=>{ for(const s of [-1,1]) if(k!==1||s>0) stay(8,'Flying club member',x+s*.86,z,.36,s*PI/2,[8,2,8],['Telling the story of a perfect landing','Having a slice of cake','Watching the circuit']); });
  loop(7,'Club steward',[[-582.8,205,6,5,PI/2,'Bringing out the tea'],[-577.6,203.4,4,5,PI/2,'Clearing a table'],[-577.8,212.4,4,5,PI/2,'Taking an order']].map(q=>[...q,.36]),1.3);
  loop(10,'Club mechanic',[[-498,257.5,16,5,PI,'Cleaning a spark plug'],[-486,256.5,8,3,PI,'Phoning about a part'],[-470,257.5,12,5,PI,'Pumping up a tyre']],1.4);
  /* one club aircraft taxies round, stops at the pump and does its engine checks */
  { const v=own('plane','club',-470,G.lane[0],-PI/2); v.prop=1; run((function*(){ while(1){ yield* drive(v,[[-392,0,204]],{v:4.6,r:0}); yield rr(6,14); yield* drive(v,[[-330,0,204],[-330,0,148],[-318,0,148],[-318,0,160]],{v:4.6,r:5.6}); yield rr(8,16); yield* drive(v,[[-318,0,214],[-545,0,214],[-545,0,204],[-470,0,204]],{v:4.6,r:4.8}); yield rr(2,8); } })(),-1); }

  /* ================================================================ patrols on the perimeter roads */
  { const [a,b,q,d]=ed.loop, i=1.8, v=mkVeh('police',-420,0,a[1]+i,PI/2); run((function*(){ while(1){ yield* drive(v,[[b[0]+i,0,b[1]+i],[q[0]+i,0,150]],{v:9,r:10}); yield rr(6,18); yield* drive(v,[[q[0]+i,0,q[1]-i],[d[0]-i,0,d[1]-i],[d[0]-i,0,144]],{v:9,r:10}); yield rr(2,5); yield* drive(v,[[a[0]-i,0,a[1]+i],[-420,0,a[1]+i]],{v:9,r:10}); yield rr(6,20); } })(),-1);
    const R=ed.road,w=mkVeh('van',R.x+i,0,-40,0); run((function*(){ yield 8; while(1){ yield* drive(w,[[R.x+i,0,R.z0],[R.x-i,0,R.z0],[R.x-i,0,60]],{v:9,r:1.7}); yield rr(6,16); yield* drive(w,[[R.x-i,0,R.z1-6],[R.x-4.4,0,R.z1],[R.x,0,R.z1+4.6],[R.x+4.4,0,R.z1],[R.x+i,0,R.z1-6],[R.x+i,0,-40]],{v:8,r:3}); yield rr(8,20); } })(),-1); }

  /* ================================================================ freighter, parcel shed and container yard */
  const F=ed.frt,K=F.k,S=ed.shed;
  still('fire',f.x-30,f.z+27,-PI/2-.5); still('fuel',F.x-12.9,F.z-1.2,0,{a:0}); still('gpu',F.x+7.4,F.z-15.5,.4,{a:0}); still('loader',F.x+8.6,F.z+6.1,PI/2,{a:1,ready:1,run:1}); still('pushtug',-338,-34,PI); still('loader',-331,-34,PI); still('loader',-325,-34,PI); still('water',-297,6,PI/2);
  stay(5,'Loadmaster',F.x-10.4,F.z-17.6,0,-PI/2,[3,0,6],['Checking the load plan','Waving the next container up']);
  for(let k=0;k<3;k++) stay(5,'Cargo crew',F.x-6.4-k*2.2,F.z-10.46*K+(k&1?2.7:-2.7)*1.25,0,k&1?0:PI,[5,0,5],['Steering the loader','Locking a container down']);
  for(let k=0;k<2;k++) loop(5,'Cargo crew',[[F.x+12.6,F.z+8.4,12,5,PI/2,'Loading loose parcels'],[F.x+13.2,F.z+3.8,7,5,PI/2,'Turning a box the right way up'],[F.x+18.6,F.z-9,4,3]],1.6,{at:k});
  for(let k=0;k<4;k++) loop(5,'Cargo crew',[[782+k*4.5,12.5,9,5,0,'Netting a pallet'],[784+k*4,20.6,7,5,PI,'Reading the labels'],[790-k*3,13,4,3]],1.6,{at:k%3});
  for(let k=0;k<11;k++){ const n=k<6,x=S.cx-20+(n?k*8:(k-6)*10); stay(5,'Parcel sorter',x+1.6,S.cz+(n?-1:1)*(S.hz+1.45),0,n?PI:0,[5,5,5,3],['Sorting parcels','Scanning a label','Looking for the one marked fragile']); }
  stay(3,'Shift lead',S.cx,S.cz,0,PI/2,[3,0],['Watching the numbers']);
  const fork=(pts,x,z,load)=>{ const v=own('fork','fork',x,z,0,load); run((function*(){ yield rr(0,6); while(1) for(const q of pts){ yield* drive(v,q.p,{v:q.v||3.4,r:q.r===undefined?2:q.r,rev:q.rev}); v.rev=0; if(q.w){ for(let t=0;t<q.w;t+=DT){ v.lift=Math.min(1,v.lift+DT*.8); yield 0; } if(q.ld!==undefined)v.ld=q.ld; while(v.lift>.12){v.lift=Math.max(.12,v.lift-DT*.8);yield 0;} } } })(),-1); };
  fork([{p:[[808.4,0,12]],w:2,ld:1},{p:[[808.4,0,16.5]],rev:1,v:2,r:0},{p:[[804,0,14.6],[800,0,20],[800,0,27.4]],w:2.4,ld:0},{p:[[800,0,20]],rev:1,v:2,r:0},{p:[[803,0,15.6],[808.4,0,15],[808.4,0,12]]}],808.4,14,0);
  fork([{p:[[868,0,-1.6],[894,0,-1.6],[898,0,-7.4]],w:2.4,ld:2},{p:[[896.4,0,-1.8]],rev:1,v:1.8,r:0},{p:[[888,0,1.4],[868,0,2.4],[861,0,8],[861,0,20]],w:2.4,ld:0},{p:[[864.4,0,11]],rev:1,v:2,r:0},{p:[[868,0,3]]}],868,0,0);
  fork([{p:[[952,0,-20],[946.4,0,-27]],w:2.4,ld:3},{p:[[952,0,-24]],rev:1,v:1.8,r:0},{p:[[956,0,-40],[956,0,-58],[912,0,-58],[906.5,0,-61.6]],w:2.4,ld:0},{p:[[912,0,-57]],rev:1,v:2,r:0},{p:[[940,0,-54],[953,0,-50],[953,0,-30]]}],953,-40,0);
  /* the reach stacker: along its lane between the two blocks, picks up, sets down */
  { const q=ed.stack,v=own('stack','stack',952,q.lane,-PI/2,1); run((function*(){ const up=function*(t,k){ while(v.lift<t){v.lift=Math.min(t,v.lift+DT*k);yield 0;} },dn=function*(){ while(v.lift>0){v.lift=Math.max(0,v.lift-DT*.25);yield 0;} }; v.lift=.3;
    while(1){ yield* drive(v,[[976,0,q.lane]],{v:3.6,r:0}); yield* dn(); yield 1.5; v.ld=0; yield* up(.6,.2); yield* drive(v,[[948,0,q.lane]],{v:3,rev:1,r:0}); v.rev=0; yield rr(5,10); yield* drive(v,[[976,0,q.lane]],{v:3,r:0}); yield* dn(); yield 1.5; v.ld=1; yield* up(1,.2); yield rr(2,4); yield* drive(v,[[948,0,q.lane]],{v:2.6,rev:1,r:0}); v.rev=0; yield rr(4,9); } })(),-1); }
  for(let k=0;k<2;k++) loop(5,'Yard checker',[[923.5,-119+k*4,8,3,-PI/2,'Checking container numbers'],[923.5,-89+k*4,8,3,-PI/2,'Checking a seal'],[904,-70+k*2,6,0]],1.6,{at:k});
  /* snow team, waiting for snow */
  for(let k=0;k<4;k++) loop(10,'Snow team',[[ed.snow.x0+13.2+k*15.4,38.4,14,5,PI*0,'Polishing the plough'],[ed.snow.x0+7.6+k*15.4,38.8,.1,0],[ed.snow.x0+7.6+k*15.4,24,9,5,-PI/2,'Checking the chains'],[ed.snow.x0+7.6+k*15.4,41,6,k&1?3:0,PI,'Looking at the forecast. Sunny again']],1.5,{at:k%3,j:.1});

  /* ================================================================ spotters' hill */
  const h=ed.hill; for(let k=0;k<13;k++){ const a=PI*(.62+.076*k),r=4.6-(k%3)*.9,x=h.x+r*Math.cos(a),z=h.z+r*Math.sin(a); stay(8,'Plane spotter',x,z,h.h,Math.atan2(-(890-x),-(110-z))+rr(-.2,.2),[3,3,0,k%4===0?6:3],['Taking photos of the tails','Writing down a registration','Waiting for something rare','Listening to the tower on the radio']); }
  for(const s of [-.55,.55]) stay(8,'Plane spotter',h.x+1.4+s,h.z+8.6,3.93,.9,[2,8],['Sharing a flask of tea','Resting between arrivals']);
  stay(7,'Ice cream seller',h.x-13.4,63.7,.55,PI,[5,0],['Scooping pistachio','One cone or two?']); for(let k=0;k<4;k++) stay(8,'Plane spotter',h.x-13.4+k*1.05,65.9+k*.12,0,k?PI/2:0,[0,3,0],['Queueing for ice cream']);
  for(let k=0;k<3;k++) loop(8,'Family on a day out',[[1090+k,56,3,0],[1076,72+k,6,3,0,'Looking at the map'],[1052+k*8,79,10,k&1?6:4,.9,'Waving at the pilots'],[1078,68,4,0]],1.5);

  /* cars that come to the hill or the club, stay a while and go home */
  const visit=(every,n,go)=>run((function*(){ yield rr(4,every); while(1){ if(E.cars<n)run(go(),-1); yield every*rr(.7,1.4); } })(),-1); E.cars=0;
  const bay=Array(6).fill(0), join=v=>{let w=0; return ()=>(w+=DT)>14||!road.some(q=>q!==v&&q.on&&Math.abs(q.z+153)<2&&q.x>v.x-26&&q.x<v.x+13);};
  visit(38,3,function*(){ const k=bay.indexOf(0); if(k<0)return; bay[k]=1;E.cars++; yield ()=>roomAt(AX,-153); const v=mkCar(carType('car'),AX,-153),x=1099.5+k*3.6; yield* drive(v,[[198,0,-153],[258,0,-154.4],[1050,0,-154.4],[1078,0,-152],[1086.4,0,-144],[1086.4,0,38],[x,0,38],[x,0,46.4]],{v:14,r:5,hold:holdCar}); const i=road.indexOf(v); if(i>=0)road.splice(i,1); v.yaw=PI; yield rr(40,90); yield* drive(v,[[x,0,38.6]],{v:2.4,rev:1,r:0}); v.rev=0; yield* drive(v,[[x-4,0,35.4],[1089.8,0,30],[1089.8,0,-145]],{v:9,r:3}); road.push(v); yield join(v); bay[k]=0; yield* drive(v,[[1091,0,-149.4],[1099,0,-153],[1180,0,-154.4]],{v:11,r:4,hold:holdCar,thru:1}); rmCar(v); E.cars--; });
};
}
