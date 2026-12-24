/* Land side: roads, elevated kerb with ramps, car park, glazed sky bridge, commuter railway and station. AL.W.land.{pave,paint,trees,build} are called by airport.js */
{
const T=THREE,M=AL.M,W=AL.W,L=AL.L.LAND,H=L.H,F1=L.F1,PI=Math.PI,P=W.props,FR=0xf1f4f4,DK=0x39464f,OR=0xf2742b,NV=0x1b2a49,CR=0xf4efe4,TL=0x3f8f93,GL=0xbfe3e6,WD=0xb98553;
const rowZ=r=>-176-r*20, RL=L.rail, PL=RL.plat, D=L.carPath.dep, AR=L.carPath.arr;
const flat2=a=>a.map(p=>[p[0],p[2]]);
W.land={
pave({asph,conc,marks,C}){
  const r=C.road, Wt=C.white;
  asph.rect(L.road.x0,L.road.z0,L.road.x1,L.road.z1,r); asph.line([[-1500,-120],[-1200,-148],[L.road.x0,-155.5]],11,r); asph.line([[L.road.x1,-155.5],[1400,-160],[1700,-163]],11,r);
  for(const s of [-1,1]){ asph.line([[H+s*225,-153],[H+s*215,-153],[H+s*200,-146],[H+s*190,-140],[H+s*184,-140]],7,r); asph.line([[H+s*165,-157.5],[H+s*160,-157.5],[H+s*128,-150],[H+s*112,-141.5],[H+s*106,-141.5]],7,r); asph.rect(H+s*137-3.6,-172,H+s*137+3.6,-157,r); asph.poly([[H+s*133.4,-162],[H+s*140.6,-162],[H+s*152,-157]],r); }
  asph.rect(H-112,-144.4,H+112,-135.2,r); asph.rect(H-141.5,-251,H+141.5,-163.5,C.asph2);
  conc.rect(H-112,-135.2,H+112,-132,C.walk); conc.rect(H-112,-147,H+112,-144.4,C.walk);
  for(let k=0;k<4;k++) conc.rect(H-12.6,rowZ(k)-5.4,H+12.6,rowZ(k)+5.4,C.walk); conc.rect(PL.x0-10,PL.z0-14,PL.x1+10,PL.z1+16,C.conc2);
  // markings
  marks.line([[L.road.x0,-155.3],[L.road.x1,-155.3]],.14,Wt,[3,4.5]); for(const z of [-149.7,-161.3]) marks.line([[L.road.x0,z],[L.road.x1,z]],.14,Wt);
  marks.line([[H-108,-139.3],[H+108,-139.3]],.13,Wt,[2,2]); for(const s of [-1,1]) marks.line([[H+s*224,-149.7],[H+s*214,-149.7]],.14,Wt);
  for(const p of L.rowsP) marks.line([[p.x-1.5,p.z-2.7],[p.x-1.5,p.z+2.7]],.1,Wt); for(let k=0;k<4;k++) for(const s of [-1,1]) marks.line([[H+s*14,rowZ(k)],[H+s*128,rowZ(k)]],.1,Wt);
  for(let k=0;k<5;k++) for(const s of [-1,1]) for(let i=0;i<9;i++) marks.rect(H-3.6+i*.9,-166.5-k*20-2.4,H-3.1+i*.9,-166.5-k*20+2.4,Wt);     // foot crossings of the aisles
  for(let i=0;i<9;i++) for(const d of [H-62,H+62]) marks.rect(d-3.6+i*.9,-144,d-3.1+i*.9,-135.6,Wt);
},
paint(put,C){ const Wt=C.white,Y=C.yel; for(let k=0;k<4;k++) put('TAXI',L.taxiRank.x+k*7,-137,4,1.5,PI/2,Y); put('BUS',L.busStop.x,-137,4.6,2,PI/2,Y); for(const x of [-300,-120]){ put('DEP',x,-153,2.6,9,PI/2,Wt); put('ARR',x,-157.5,2.6,8,PI/2,Wt); }
  for(let k=0;k<5;k++) for(const s of [-60,60]) put('up',H+s,-166.5-k*20,2,3.4,k%2?-PI/2:PI/2,Wt); put('P',H-137,-161,3,3,0,Wt); put('SLOW',H-40,-141.5,2.4,5,PI/2,Wt); },
trees(put,rr){  for(let i=0;i<46;i++) put(H-150+i*6.6+rr(-2,2),-256.5+rr(-1.5,1.5),.55,false); for(let k=0;k<4;k++) for(const s of [-1,1]) for(const q of [-3,3]) put(H+s*9.4,rowZ(k)+q,.45,false); for(let i=0;i<40;i++){ const x=-400+i*30; if(Math.abs(x-H)>250) put(x,-168-rr(0,8),.7,false); if(Math.abs(x-H)>240) put(x+9,-142-rr(0,6),.7); } for(let i=0;i<90;i++) put(rr(-700,1100),-rr(294,304),.9); },
build({group,stat,lamp,flatMat,lit}){
  const g=W.layerUp||(W.layerUp=new T.Group()); group.add(g); const b=stat,u=new W.Batch(),B=new W.Belts(),B0=new W.Belts(), fl=new P.Floor(F1,true);
  P.ads(); const c=(k,w,h,bg,fg,t,s=.6)=>W.cell(k,w,h,W.txt(bg,fg,t,{s}));
  c('sDep',384,48,'#ffc93d','#15202a','Departures  ↗'); c('sArr',384,48,'#1b2a49','#fff','Arrivals  •  Taxis  •  Buses',.52); c('sPark',256,48,'#2c66b8','#fff','P  Car park'); c('sTaxi',160,48,'#ffc93d','#15202a','TAXI'); c('sBus',160,48,'#2c66b8','#fff','BUS'); c('sStn',512,48,'#1b2a49','#fff','Puffin Bay Airport Station',.62); c('sTerm',384,48,'#ffc93d','#15202a','Terminal  •  All flights',.58); c('sTrk1',256,48,'#1b2a49','#fff','Track 1   City'); c('sTrk2',256,48,'#1b2a49','#fff','Track 2   Coast',.58); c('sTrain',384,48,'#1b2a49','#fff','Trains   ↑',.62); c('sPay',160,48,'#2f7d4f','#fff','PAY HERE'); for(let k=0;k<4;k++) c('row'+k,64,64,'#2c66b8','#fff','ABCD'[k],.8);
  const sgn=(b,k,w,x,y,z,ry=0,k2=null)=>{ const ce=W.cells[k],h=w/ce.ar; b.at(M(x,y,z,0,ry,0),()=>{ b.box('solid',0x20282e,w+.14,h+.14,.14,0,0,0); b.sign(ce,w,h,0,0,.076); if(k2) b.sign(W.cells[k2],w,h,0,0,-.076,PI); }); };

  /* ---------------- elevated departures kerb */
  const K=L.kerb,x0=K.x0,x1=K.x1; fl.rect(x0,-146,x1,-135.4,6,0x64686b); fl.rect(x0,-135.4,x1,-132,9,0xc9bfae); u.box('solid',0xd2cfc6,x1-x0,.34,14,H,F1-.19,-139); for(const z of [-146.05]) for(const [a,e] of [[x0,H-3.6],[H+3.6,x1]]){ u.box('solid',CR,e-a,.75,.24,(a+e)/2,F1+.2,z); u.box('metal',FR,e-a,.07,.09,(a+e)/2,F1+1.05,z); for(let x=a;x<=e;x+=4) u.box('metal',FR,.06,.5,.06,x,F1+.8,z); } u.box('metal',OR,x1-x0,.1,.26,H,F1-.12,-146.06);
  for(const s of [-1,1]){ const a=[H+s*110,F1-.01,-140],e=[H+s*190,.01,-140]; u.beam('solid',0x64686b,7.6,.34,[a[0],F1-.17,-140],[e[0],-.15,-140]); for(const q of [-3.9,3.9]){ u.beam('solid',CR,.24,.75,[a[0],F1+.2,-140+q],[e[0],.2,-140+q]); u.beam('metal',FR,.09,.07,[a[0],F1+1.0,-140+q],[e[0],1.0,-140+q]); } u.beam('solid',0xf2f3ef,.13,.02,[a[0],F1+.012,-143.2],[e[0],.03,-143.2]); u.beam('solid',0xf2f3ef,.13,.02,[a[0],F1+.012,-136.8],[e[0],.03,-136.8]);
    for(let i=0;i<4;i++){ const x=H+s*(118+i*13),h=F1-.35-F1*(8+i*13)/80; if(i<1) continue; b.std('solid',0xc9c5ba,.8,h,5.6,x,0,-140); } b.box('solid',CR,.24,F1,3.4,H+s*110.1,F1/2,-144.3); }
  for(let x=x0+6;x<x1;x+=16) for(const z of [-145.4,-133.2]){ b.cyl('solid',0xdedbd2,.42,F1-.36,x,(F1-.36)/2,z,0,0,14); b.cyl('solid',0xf2c21c,.45,.8,x,.4,z,0,0,14); } for(let x=x0+4;x<x1;x+=12){ u.box('glow',0xffe9c4,3,.05,.3,x,F1-.38,-141.5); lamp(x,F1-.6,-141.5,0xffdca8,3,8); lamp(x,F1-.6,-134,0xffdca8,2.4,8); }
  // markings on the deck
  const mk=new W.Flat(7),Wt=W.lin(0xf2f3ef),Ye=W.lin(0xf6c019); for(let k=0;k<=16;k++){ const x=L.kerbSlot(0).x-6.6+k*13.2; mk.line([[x,-138.2],[x,-135.5]],.13,Wt); } mk.line([[x0,-138.2],[x1,-138.2]],.13,Wt,[2,2]); mk.line([[x0,-145.4],[x1,-145.4]],.13,Wt); mk.line([[x0,-142],[x1,-142]],.13,Wt,[3,4]); for(let i=0;i<8;i++) mk.rect(H-3.4+i*.95,-145.2,H-2.9+i*.95,-135.6,Wt); mk.line([[H-7,-145.2],[H-7,-138.4]],.35,Wt); for(const s of [-1,1]) for(let i=0;i<5;i++) mk.rect(H+s*(90)+i*.6,-140.6,H+s*90+i*.6+.3,-139.4,Ye);
  const mm=mk.build(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),g,1); mm.position.y=F1+.006;
  for(let x=x0+10;x<x1;x+=20){ if(Math.abs(x-H)<9) continue; u.std('metal',DK,.09,3.2,.09,x,F1,-134.9); u.box('glow',0xffe9c4,.5,.08,.2,x,F1+3.2,-134.9); lamp(x,F1+3.1,-134.9,0xffd9a0,4,8); for(let q=-2;q<=2;q+=1) u.cyl('metal',0x59656c,.07,.8,x+q*2+1,F1+.4,-135.2,0,0,8); } for(const s of [-1,1]) for(let i=0;i<3;i++) P.planter(u,H+s*(40+i*17),F1,-134.3,3,.7,i,CR);
  sgn(u,'sDep',8,H-104,F1+4.6,-140,-PI/2); u.std('metal',DK,.2,5.2,.2,H-104,F1,-145.6); u.box('metal',DK,.16,.16,8,H-104,F1+5.2,-142); 
  // gantry over the approach
  { const x=-120; for(const z of [-163,-148]) b.std('metal',0x8b9396,.3,7,.3,x,0,z); b.box('metal',0x8b9396,.3,.4,15,x,7,-155.5); sgn(b,'sDep',5.4,x-.2,6,-152,-PI/2); sgn(b,'sArr',5.4,x-.2,6,-158.6,-PI/2); const z2=H-165; for(const z of [-163.4]) b.std('metal',0x8b9396,.2,4.4,.2,z2,0,z); sgn(b,'sPark',4.4,z2,4.2,-163.4,-PI/2); }

  /* ---------------- arrivals road under the viaduct */
  { const z=-133.7; for(let k=0;k<2;k++){ const x=L.busStop.x-4+k*8; b.box('metal',FR,5,.12,1.7,x,2.7,z); b.box('glass',GL,4.8,1.9,.03,x,1.45,z+.75); for(const s of [-1,1]){ b.std('metal',DK,.09,2.7,.09,x+s*2.4,0,z+.7); b.box('glass',GL,.03,1.9,1.2,x+s*2.4,1.45,z+.1); } b.box('solid',WD,3.6,.08,.4,x,.48,z+.45); for(const s of [-1,1]) b.std('metal',DK,.07,.45,.35,x+s*1.5,0,z+.45); b.box('glow',0xffe9c4,4.4,.04,.1,x,2.62,z); } for(const [k,x] of [['sBus',L.busStop.x-9.5],['sTaxi',L.taxiRank.x-6]]){ b.std('metal',DK,.12,3.2,.12,x,0,-134.8); sgn(b,k,1.8,x,3.1,-134.8,0,k); }
    for(let k=0;k<8;k++){ const x=L.taxiRank.x-3+k*2; b.cyl('metal',0xcfd6d9,.035,1,x,.5,-134.6,0,0,6); if(k<7) b.box('solid',NV,2,.06,.02,x+1,.95,-134.6); } for(const s of [-1,1]) for(let k=0;k<2;k++) b.box('solid',WD,2.4,.1,.5,H+s*(6+k*4),.45,-133), b.box('metal',DK,2,.42,.3,H+s*(6+k*4),.21,-133); }

  /* ---------------- car park */
  for(let k=0;k<4;k++) for(const s of [-1,1]){ for(let i=0;i<4;i++){ const x=H+s*(24+i*32); b.cyl('metal',0x59656c,.09,7,x,3.5,rowZ(k),0,0,6); b.box('solid',0x3a4247,.3,.1,2.6,x,7,rowZ(k)); b.box('glow',0xfff0d2,.26,.04,.6,x,6.94,rowZ(k)-1); b.box('glow',0xfff0d2,.26,.04,.6,x,6.94,rowZ(k)+1); lamp(x,6.8,rowZ(k),0xffd9a0,6,8); if(i%2===0) b.sign('row'+k,.8,.8,x+.12*0,3.2,rowZ(k)+.12); } }
  for(const s of [-1,1]){ const x=H+s*137; b.rbox('solid',CR,1.5,2.5,2.2,x-3.2*-s*1.45,1.25,-168,.08); b.box('metal',0x2f4350,1.52,.9,1.6,x-3.2*-s*1.45,1.6,-168); b.box('solid',OR,1.8,.2,2.5,x+3.2*s*1.45,2.6,-168); b.std('solid',0xf2c21c,.35,1.05,.35,x-s*3.2,0,-168); b.beam('solid',0xf4f4f0,.09,.12,[x-s*3.2,1,-168],[x-s*1.9,5.4,-168]); for(let i=0;i<3;i++) b.beam('solid',0xc92a22,.1,.13,[x-s*(3.0-i*.36),1.7+i*1.25,-168],[x-s*(2.85-i*.36),2.2+i*1.25,-168]); }
  sgn(b,'sPark',5,H-137,4.6,-163.8,PI,'sPark'); for(const q of [-2.8,2.8]) b.std('metal',DK,.14,4.3,.14,H-137+q,0,-163.8); 
  for(let x=H-141;x<=H+141;x+=3) if(Math.abs(Math.abs(x-H)-137)>4.5||1) b.box('metal',0x9aa5aa,.08,.9,.08,x,.45,-250.6); b.box('metal',0xc3ccd0,282,.25,.06,H,.75,-250.6);
  b.std('solid',0x2f7d4f,.8,1.8,.6,H+9.5,0,-212.5); sgn(b,'sPay',1.4,H+9.5,2.1,-212.5,0,'sPay');

  /* ---------------- glazed sky bridge */
  { const zA=-146.2,zB=-277.6,h=2.9,xs=3.5; fl.rect(H-xs,zB,H+xs,zA,3,0xb08a5e); u.box('solid',0xd2cfc6,2*xs+.2,.3,zA-zB,H,F1-.17,(zA+zB)/2); for(const s of [-1,1]) u.box('metal',OR,.08,.14,zA-zB,H+s*(xs+.12),F1-.05,(zA+zB)/2);
    const gaps={1:[[-170.4,-163.6],[-188.3,-184.7],[-210.9,-207.1],[-277.2,-272.6]],[-1]:[[-170.4,-163.6],[-188.3,-184.7],[-277.2,-272.6]]}; for(const s of [-1,1]){ let z=zA; for(const [a,e] of [...gaps[s],[zB,zB]]){ const z2=Math.max(a,e),l=z-z2; if(l>.2){ u.box('glass',GL,.03,h,l,H+s*xs,F1+h/2,(z+z2)/2); u.box('metal',FR,.1,.12,l,H+s*xs,F1+.06,(z+z2)/2); u.box('metal',0xc3ccd0,.06,.06,l,H+s*(xs-.08),F1+1.05,(z+z2)/2); const n=Math.max(1,Math.round(l/3.2)); for(let i=0;i<=n;i++) u.box('metal',FR,.1,h,.1,H+s*xs,F1+h/2,z-l*i/n); } z=Math.min(a,e); } u.box('metal',FR,.14,.16,zA-zB,H+s*xs,F1+h,(zA+zB)/2); u.box('glow',0xffe9c4,.08,.05,zA-zB-1,H+s*(xs-.25),F1+h-.12,(zA+zB)/2); }
    u.box('glass',GL,2*xs,h-.1,.03,H,F1+h/2,zB);
    // curved glass roof
    const n=8,arcP=i=>{const a=PI*(.12+.76*i/n);return [H-Math.cos(a)*xs/Math.cos(PI*.12),F1+h+(Math.sin(a)-Math.sin(PI*.12))*1.5];}; for(let i=0;i<n;i++){ const p=arcP(i),q=arcP(i+1),l=Math.hypot(q[0]-p[0],q[1]-p[1]); u.add('glass',W.BOX,GL,M((p[0]+q[0])/2,(p[1]+q[1])/2,(zA+zB)/2,0,0,Math.atan2(q[1]-p[1],q[0]-p[0]),l,.03,zA-zB)); } for(let z=zA;z>=zB;z-=6.57) for(let i=0;i<n;i++){ const p=arcP(i),q=arcP(i+1); u.bar('metal',FR,.05,[...p,z],[...q,z],5); }
    for(const z of [-148,-163.6,-176,-196,-216,-236,-253,-264]) for(const s of [-1,1]){ b.cyl('solid',0xdedbd2,.34,F1-.3,H+s*2.6,(F1-.3)/2,z,0,0,12); if(s>0) b.box('solid',0xd2cfc6,6.6,.4,.8,H,F1-.5,z); }
    // moving walkways, one each way, leaving the middle and the sides free
    const s1=W.beltSlot(); W.walkSlot=s1; 
    for(let z=-160;z>-262;z-=22) if(Math.abs(z+209)>6&&Math.abs(z+167)>8) { P.plant(u,H-2.9,F1,z,1.3,(z&1)); if(Math.abs(z+182)>6) P.bench(u,H-2.9,F1,z-4,1.8,PI/2); u.sign('ad'+(Math.abs(z/22|0)%4),2.6,1.3,H-xs+.12,F1+1.6,z-9,PI/2); }
    sgn(u,'sTerm',3.4,H,F1+2.6,-206,PI,'sTrain'); sgn(u,'sTrain',3.4,H,F1+2.6,-160,0,'sTerm'); sgn(u,'sTerm',3.4,H,F1+2.6,-262,PI,'sTrain');
    const ls=L.lotStair; P.esc(u,B,[ls.foot,0,ls.z],[ls.top+.3,F1,ls.z],[[.62,-1],[-.62,1]],.98); u.beam('metal',FR,3.4,.12,[ls.foot+1.6,2.9,ls.z],[ls.top+.3,F1+2.9,ls.z]); for(const s of [-1,1]){ b.std('metal',DK,.12,2.9,.12,ls.foot+1.3,0,ls.z+s*1.6); u.beam('glass',GL,.03,1.8,[ls.foot+1.3,1.95,ls.z+s*1.65],[ls.top+.3,F1+1.95,ls.z+s*1.65]); } sgn(b,'sTerm',3.2,ls.foot+1.7,2.6,ls.z,PI/2);
    // lift tower
    b.box('glass',GL,2.4,7.4,2.4,H-4.9,3.7,-209); for(const a of [-1,1]) for(const e of [-1,1]) b.std('metal',FR,.14,7.5,.14,H-4.9+a*1.2,0,-209+e*1.2); b.box('metal',OR,2.6,.2,2.6,H-4.9,7.5,-209); b.box('solid',NV,1.9,2.2,1.9,H-4.9,1.4,-209); }

  /* ---------------- railway */
  { const len=RL.x1-RL.x0,mid=(RL.x0+RL.x1)/2, tr=new W.Flat(1); const tex=AL.canvas(256,256,(c,w,h)=>{ c.fillStyle='#8f877a'; c.fillRect(0,0,w,h); const r=AL.rng(6); for(let i=0;i<9000;i++){ const v=90+r()*110|0; c.fillStyle=`rgb(${v},${v*.95|0},${v*.87|0})`; c.fillRect(r()*w,r()*h,2+r()*2,2+r()*2); } for(let i=0;i<8;i++){ c.fillStyle='#b5b0a5'; c.fillRect(i*32+8,64,13,128); c.fillStyle='#6f6a61'; c.fillRect(i*32+21,66,2,128); for(const y of [92,162]){ c.fillStyle='#4a4640'; c.fillRect(i*32+9,y-5,11,10); } } },{repeat:[1,1]});
    for(const z of RL.tracks) tr.quad([RL.x0,z-2.7],[RL.x1,z-2.7],[RL.x1,z+2.7],[RL.x0,z+2.7],W.lin(0xffffff),[[0,0],[len/5.2,0],[len/5.2,1],[0,1]]); tr.build(lit(flatMat({map:tex})),group,13.7);
    for(const z of RL.tracks) for(const s of [-1,1]){ b.box('metal',0xa7a29a,len,.16,.075,mid,.08,z+s*.7175); }
    for(const [z,s] of [[RL.tracks[0],1],[RL.tracks[1],-1]]){ for(let x=RL.x0+30;x<RL.x1;x+=54){ if(Math.abs(x-H)<9) x+=14; b.cyl('metal',0x8b9396,.14,7.4,x,3.7,z+s*3.4,0,0,7,.7); b.bar('metal',0x8b9396,.05,[x,6.9,z+s*3.4],[x,6.3,z-s*.2],5); b.bar('metal',0x8b9396,.05,[x,5.4,z+s*3.4],[x,6.3,z-s*.2],5); b.cyl('solid',0x8a4a2e,.09,.3,x,6.3,z+s*2.6,PI/2,0,6); }
      for(const [a,e] of [[RL.x0,H-3.8],[H+3.8,RL.x1]]){ b.box('metal',0x4a4038,e-a,.03,.03,(a+e)/2,5.35,z); b.box('metal',0x4a4038,e-a,.03,.03,(a+e)/2,6.3,z); } for(const q of [-1,1]) for(const y of [5.35,6.3]) u.cyl('solid',0x8a4a2e,.08,.35,H+q*3.65,y,z,0,PI/2,7); }
    // portals and mounds at both ends
    const sp=new T.SphereGeometry(1,36,14); for(const [x,s] of [[RL.x0,-1],[RL.x1,1]]){ b.add('solid',sp,0x75904a,M(x+s*92,-3,-276,0,0,0,100,25,52)); b.add('solid',sp,0x6b8643,M(x+s*150,-4,-262,0,0,0,120,30,74)); b.box('solid',0xb7ada0,3,10,36,x+s*1.4,5,-276); b.box('solid',0x9d9386,3.5,1,37,x+s*1.4,10.2,-276); for(const z of RL.tracks){ b.box('solid',0x0b0c0e,.3,6.4,5.4,x-s*.12,3.2,z); b.add('solid',new T.CylinderGeometry(2.7,2.7,.3,20,1,false,0,PI),0x0b0c0e,M(x-s*.12,6.4,z,0,0,PI/2)); b.add('solid',new T.TorusGeometry(2.9,.35,6,18,PI),0xd6cdbd,M(x-s*.2,6.4,z,0,PI/2)); for(const q of [-1,1]) b.box('solid',0xd6cdbd,.6,6.4,.7,x-s*.2,3.2,z+q*2.95); } lamp(x-s*6,2.4,RL.tracks[0]+3.6,s<0?0x3aff7a:0xff3a2a,2.4,1); }
    // signals
    for(const x of [PL.x0-22,PL.x1+22]) for(const z of [RL.tracks[0]+3.2,RL.tracks[1]-3.2]){ b.cyl('metal',0x59656c,.07,4,x,2,z,0,0,6); b.box('solid',0x14191c,.4,1.1,.3,x,4.2,z); b.box('glow',0x3aff7a,.42,.2,.2,x,3.95,z); lamp(x-.3,3.95,z,0x3aff7a,2,1); } }

  /* ---------------- station */
  { const y=PL.y,cx=(PL.x0+PL.x1)/2,w=PL.x1-PL.x0,zm=(PL.z0+PL.z1)/2,d=PL.z1-PL.z0; const pf=new P.Floor(y,true); pf.rect(PL.x0,PL.z0,PL.x1,PL.z0+.55,9,0xe8e4da); pf.rect(PL.x0,PL.z1-.55,PL.x1,PL.z1,9,0xe8e4da); pf.rect(PL.x0,PL.z0+.55,PL.x1,PL.z0+1.0,6,0xf2c21c); pf.rect(PL.x0,PL.z1-1.0,PL.x1,PL.z1-.55,6,0xf2c21c); pf.rect(PL.x0,PL.z0+1,PL.x1,PL.z1-1,9,0xb7ab97); pf.build(P.floorMat({roughness:.8}),group);
    b.box('solid',0xa49d90,w,y-.04,d-.3,cx,(y-.04)/2,zm); b.box('solid',0xd8d2c5,w,.18,d,cx,y-.1,zm);
    for(const [a,e] of [[PL.x0+2,H-17.5],[H+17.5,PL.x1-2]]){ const m=(a+e)/2,l=e-a; for(const s of [-1,1]){ b.add('solid',W.BOX,0xf0f3f2,M(m,y+4.35,zm+s*2.35,-s*.16,0,0,l,.16,4.9)); b.add('solid',W.BOX,0xc48a55,M(m,y+4.25,zm+s*2.35,-s*.16,0,0,l-.2,.06,4.7)); b.box('metal',OR,l+.05,.22,.08,m,y+4.74,zm+s*4.78); } for(let x=a+3;x<e;x+=7.6){ b.cyl('metal',NV,.17,3.95,x,y+2,zm,0,0,12); for(const s of [-1,1]) b.bar('metal',NV,.07,[x,y+2.9,zm],[x,y+4.3,zm+s*2.6],6); b.box('glow',0xffe9c4,3,.05,.14,x+3.6,y+3.95,zm+1.6); b.box('glow',0xffe9c4,3,.05,.14,x+3.6,y+3.95,zm-1.6); lamp(x+3.6,y+3.8,zm,0xffd9a0,4,8); }
      for(let x=a+5;x<e-3;x+=9.5){ P.bench(b,x,y,zm+.55,2.2,PI); P.bench(b,x,y,zm-.55,2.2,0); } P.bin(b,a+9.8,y,zm); P.plant(b,e-1,y,zm,2,1); P.vending(b,m+1,y,zm+.4,PI,0x2f6f8f); P.vending(b,m+2.1,y,zm+.4,PI,0xe2543d); sgn(b,'sStn',5.4,m,y+3.2,zm+2.4,0,'sStn'); sgn(b,'sStn',5.4,m,y+3.2,zm-2.4,0,'sStn'); sgn(b,'sTrk1',2.4,a+5,y+3.2,zm+3.2,0,'sTrk1'); sgn(b,'sTrk2',2.4,a+5,y+3.2,zm-3.2,0,'sTrk2'); for(const q of [-2.4,2.4]) for(const s of [-1,1]) b.bar('metal',DK,.02,[m+s*2.4,y+3.4,zm+q],[m+s*2.4,y+4.3,zm+q],4); }
    for(const [i,s] of [[0,-1],[1,1]]){ P.esc(u,B,[L.railStair[i],y,-276],[H+s*3.6,F1,-274.9],[[.62,-1],[-.62,1]],.98); sgn(b,'sTerm',3,L.railStair[i]+s*1.6,y+2.75,-276,s*PI/2); b.std('metal',DK,.1,2.6,.1,L.railStair[i]+s*1.6,y,-274.4); b.std('metal',DK,.1,2.6,.1,L.railStair[i]+s*1.6,y,-277.6); }
    // clock
    b.cyl('metal',NV,.08,3.4,H+22,y+1.7,zm,0,0,8); b.cyl('metal',NV,.55,.24,H+22,y+3.7,zm,PI/2,0,20); for(const s of [-1,1]){ b.cyl('glow',0xfff8e8,.48,.02,H+22,y+3.7,zm+s*.125,PI/2,0,20); b.box('solid',NV,.05,.34,.02,H+22,y+3.85,zm+s*.14); b.box('solid',NV,.24,.05,.02,H+22.1,y+3.7,zm+s*.14); }
    for(const s of [-1,1]) for(const x of [PL.x0,PL.x1]){ const q=x<H?-1:1; for(let i=0;i<4;i++) b.std('solid',0xb7ab97,.35,y*(1-(i+1)/5),1.4,x+q*(.2+i*.35),0,zm); } }

  u.build(null,g,{chunk:140,x0:-60,name:'up'}); B.build(g); const m=fl.build(P.floorMat({roughness:.6}),g); m.renderOrder=0;
} };
}
