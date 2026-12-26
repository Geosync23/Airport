/* The way in and out: gateway, tree-lined approach, garages, car rental, long stay, petrol, waiting lot, business park, cargo sheds, hotel, taxi yard, motorway bridges.
   Wraps the hooks of w_land.js (pave, paint, trees, build). Numbers used by the simulation live in layout.js (L.garage, L.rental, L.link). */
{
const T=THREE,M=AL.M,W=AL.W,L=AL.L.LAND,H=L.H,F1=L.F1,PI=Math.PI,TAU=PI*2,P=W.props,G=L.garage,RT=L.gar2,LK=L.link;
const FR=0xf1f4f4,DK=0x39464f,OR=0xf2742b,NV=0x1b2a49,CR=0xf4efe4,TL=0x3f8f93,GL=0xbfe3e6,WD=0xb98553,YE=0xffc93d,CN=0xd3d0c7;
const r0=AL.rng(41),rr=(a,b)=>a+(b-a)*r0(),pick=a=>a[Math.floor(r0()*a.length)],ch=p=>r0()<p;
const old={...W.land};
/* places: x0,z0,x1,z1 */
const A={solar:[-262,-252,-92,-172],biz:[-430,-252,-282,-172],long:[696,-252,884,-172],hotel:[574,-256,660,-170],ready:[466,-252,562,-172],taxi:[404,-142,526,-96],wait:[-232,-143,-146,-97],fuel:[-330,-143,-246,-97],cargo:[-590,-143,-350,-94],gate:[-650,-262,-452,-166]};
const PAINT=[0xf2f3f0,0xc9ced1,0x3a4046,0xb3262a,0x2456a8,0x2f8f8a,0xf0a83c,0x7a94a8,0x5f7f55,0xe07a5f,0x8a6fb0,0x20304f];
const BR=[['Gull Cars',0x2c7fb8],['Pebble Rent',0x4f9a55],['Hop Hire',0xe0563f],['Dune Drive',0xe0a52c]];
/* rows of stalls: every lot is a list of [x,z,yaw]; stalls 3 x 5.4, along x */
const rows=(x0,x1,zs)=>{ const o=[]; for(const [z,y] of zs) for(let x=x0+1.5;x<x1-1;x+=3) o.push([x,z,y]); return o; };
const mod=(z0,n)=>{ const o=[]; for(let i=0;i<n;i++){ const z=z0+i*17.6; o.push([z+2.7,PI],[z+14.9,0]); } return o; };
const LOT={solar:rows(-256,-98,mod(-250,4)),long:rows(702,878,mod(-250,4)),ready:rows(470,558,mod(-250,4)),wait:rows(-226,-152,[[-123.5,PI],[-118,PI],[-101.5,0]]),biz:rows(-424,-290,[[-178.5,0]])};
W.land.clear=[...Object.values(A),[G.x0-22,-256,G.x1+3,-164],[RT.x0-3,-256,RT.x1+4,-164],[-470,-168,-430,-140]];

W.land.pave=k=>{ old.pave(k); const {asph,conc,marks,C}=k,Wt=C.white,a2=C.asph2,r=C.road;
  const lot=(q,m=3)=>{ asph.rect(q[0],q[1],q[2],q[3],a2); }; for(const n of ['solar','long','ready','taxi','wait','fuel','cargo']) lot(A[n]); asph.rect(A.biz[0],-186,A.biz[2],-172,a2); asph.rect(A.hotel[0],-190,A.hotel[2],-170,a2);
  asph.rect(G.x0-1,G.z0-1,G.x1+1,G.z1+1,a2); asph.rect(RT.x0-1,RT.z0-1,RT.x1+1,RT.z1+1,a2);
  // drives between the road and each place
  const N=(x,z=-172,w=7)=>{ asph.rect(x-w/2,z-.5,x+w/2,-161,r); asph.poly([[x-w/2-5,-161.5],[x+w/2+5,-161.5],[x+w/2,-166],[x-w/2,-166]],r); }, S=(x,z,w=7)=>{ asph.rect(x-w/2,-149.5,x+w/2,z+.5,r); asph.poly([[x-w/2,-146],[x+w/2,-146],[x+w/2+5,-149.5],[x-w/2-5,-149.5]],r); };
  for(const x of [G.ent,G.exit]) N(x,G.z1); for(const x of [RT.ent,RT.exit]) N(x,RT.z1); for(const x of [-240,-112,-412,-300,482,546,578,652,718,864]) N(x); for(const x of [-222,-156,-322,-254,-560,-372,414,516]) S(x,-143);
  // stall lines
  for(const n in LOT) for(const [x,z] of LOT[n]) marks.line([[x-1.5,z-2.7],[x-1.5,z+2.7]],.1,Wt);
  for(let i=0;i<=5;i++) marks.line([[414,-139+i*7.6],[518,-139+i*7.6]],.12,W.lin(0xf6c019));
  // plaza of the gateway, footpaths along the road
  conc.rect(-586,-206,-506,-168,C.walk); for(const [a,e] of [[-900,-60],[336,1180]]) for(const z of [-164.4,-146.8]) conc.rect(a,z-.9,e,z+.9,C.walk);
  conc.rect(A.hotel[0]+4,-240,A.hotel[2]-4,-190,C.walk); conc.rect(A.biz[0]+4,-244,A.biz[2]-4,-186,C.walk);
};
W.land.paint=(put,C)=>{ old.paint(put,C); const w=C.white; for(const x of [-840,-700,-460]){ put('ARR',x,-157.5,2.6,8,PI/2,w); put('DEP',x,-153,2.6,9,PI/2,w); } put('P',G.ent,-168,3,3,0,w); put('P',RT.ent,-168,3,3,0,w); };
W.land.trees=(put0,r2)=>{ const put=(x,z,s,c,o)=>{ if(x>-945&&x<-648&&z>-262&&z<-166||z<-264&&z>-289||x>L.rental.x0-6&&x<L.rental.x1+4&&z>-266&&z<-161||x>42&&x<902&&z<-252.5&&z>-265||Math.abs(x-L.road.x0+14)<17||Math.abs(x-L.road.x1-14)<17) return; put0(x,z,s,c,o); }; old.trees(put,r2);
  // avenue along the road, both sides
  const busy=(x,z)=>[G.ent,G.exit,RT.ent,RT.exit,-240,-112,-412,-300,482,546,578,652,718,864].some(q=>z<-155&&Math.abs(q-x)<8)||[-222,-156,-322,-254,-560,-372,414,516].some(q=>z>-155&&Math.abs(q-x)<8);
  for(let x=-884;x<1170;x+=13){ if(x>-66&&x<336) continue; for(const z of [-143]){ if(busy(x,z)||(z>-150&&x>296&&x<400)||(z<-160&&x>-590&&x<-500)) continue; const inlot=z>-150&&Object.values(A).some(q=>q[3]>-100&&x>q[0]-2&&x<q[2]+2); put(x,inlot?-145.2:z,inlot?.42:.78,false,1); } }
  // belts of trees that hide the edges
  for(let i=0;i<170;i++){ const x=r2(-890,-640),z=-r2(180,330); if(z<-292||x<-830&&z>-186||x>-645) put(x,z,1.1,null,1); } for(let i=0;i<60;i++) put(r2(-900,-610),-r2(90,135),1,null,1); for(let i=0;i<110;i++) put(r2(900,1180),-r2(178,300),1.1,null,1); for(let i=0;i<60;i++) put(r2(900,1180),-r2(80,138),1,null,1);
  for(let x=-640;x<860;x+=9) if(x<-75||x>345) put(x+r2(-2,2),-258.5+r2(-1.5,1.5),.62,null,1);
  for(const n of ['solar','long','ready']){ const q=A[n]; for(let x=q[0]+6;x<q[2];x+=24) if(n!=='solar') for(let i=1;i<4;i++) put(x,-250+i*17.6,.42,false,1); } for(let i=0;i<9;i++) put(-640+i*7+r2(-2,2),-236+r2(-12,12),1,null,1); for(let i=0;i<12;i++) put(-500+r2(0,40),-r2(186,250),1,null,1);
  for(let i=0;i<8;i++) put(A.hotel[0]+3+i*10.6,-250,.7,i%2===0,1); for(let i=0;i<10;i++) put(A.biz[0]+8+i*14,-247,.75,null,1);
};

W.land.build=k=>{ old.build(k); const {group,lamp,instanced}=k,b=new W.Batch(),ins={solar:[],long:[],misc:[],g:[],rt:[],taxi:[]};
  const c=(k,w,h,bg,fg,t,s=.6)=>W.cell(k,w,h,W.txt(bg,fg,t,{s}));
  c('gP2',192,96,'#2c66b8','#fff','P2',.8); c('gRent',512,64,'#1b2a49','#ffc93d','Car rental centre',.66); c('gLong',384,48,'#2c66b8','#fff','P3  Long stay'); c('gLongE',384,48,'#2c66b8','#fff','P4  Long stay'); c('gGar',384,48,'#2c66b8','#fff','P2  Garage'); c('gHotel',512,72,'#5b2b45','#ffe9c4','The Nest Hotel',.7); c('gFuel',256,64,'#c9372b','#fff','splash',.8); c('gWait',384,48,'#1b2a49','#fff','Waiting area  •  60 min free',.52); c('gTaxi',256,48,'#ffc93d','#15202a','Taxi yard'); c('gBiz',512,64,'#2f7d4f','#fff','Puffin Bay Business Park',.6); c('gCargo',512,64,'#1b2a49','#fff','Harbour Freight',.66); c('gBye',512,64,'#1b2a49','#ffc93d','Safe travels. Come back soon!',.58); c('gWel',512,64,'#1b2a49','#ffc93d','Welcome to Puffin Bay',.66); c('gFull',192,48,'#0d1013','#7dffb0','212 free',.7); c('gRates',128,192,'#ffffff','#15202a','',.1); BR.forEach(([n,q],i)=>c('gB'+i,384,64,'#'+q.toString(16).padStart(6,'0'),'#fff',n,.68)); c('gRet',384,48,'#ffc93d','#15202a','↑  Car rental return',.54); c('gP1',192,96,'#2f7d4f','#fff','P1',.8); c('gGar1',384,48,'#2f7d4f','#fff','P1  Garage'); c('gEco',384,48,'#2c66b8','#fff','P5  Economy'); c('gBan',64,128,'#1b8c8a','#ffc93d','P',.5);
  const sgn=(k,w,x,y,z,ry=0,k2=null)=>{ const ce=W.cells[k],h=w/ce.ar; b.at(M(x,y,z,0,ry,0),()=>{ b.box('solid',0x20282e,w+.16,h+.16,.16,0,0,0); b.sign(ce,w,h,0,0,.086); if(k2) b.sign(W.cells[k2],w,h,0,0,-.086,PI); }); };
  const post=(k,w,x,z,ry,y=3.6)=>{ sgn(k,w,x,y,z,ry,k); const s=Math.sin(ry),q=Math.cos(ry); for(const e of [-1,1]) b.std('metal',DK,.13,y,.13,x+q*e*w*.36,0,z-s*e*w*.36); };
  const car=(set,x,y,z,yaw,col)=>set.push([M(x,y,z,0,yaw+(ch(.08)?.04:0),0,1,rr(.94,1.12),rr(.92,1.05)),col===undefined?pick(PAINT):col]);
  const light=(x,z,h=7,two=1)=>{ b.cyl('metal',0x59656c,.09,h,x,h/2,z,0,0,6); b.box('solid',0x3a4247,.3,.1,2.6,x,h,z); b.box('glow',0xfff0d2,.26,.04,2.2,x,h-.06,z); lamp(x,h-.2,z,0xffd9a0,6,8); };
  const flower=(x,z,w,d,n=0)=>{ b.box('solid',0x4a3728,w,.3,d,x,.1,z); const cs=[0xf2742b,0xf6d04a,0xe78fa8,0xf4f1ea,0x9a7fd0,0xd8453a]; const nx=Math.max(1,Math.round(w/1.1)),nz=Math.max(1,Math.round(d/1.1)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) b.add('solid',P.leaf,cs[(Math.floor(i/3)+j+n)%6],M(x-w/2+(i+.5)*w/nx,.36,z-d/2+(j+.5)*d/nz,0,i+j,0,.58,.3,.58)); };

  /* ================ garage P2: five decks, spiral ramp, glazed stair tower at the footbridge */
  const YL=[0,F1,F1+3.2,F1+6.4,F1+9.6];
  { const {x0,x1,z0,z1}=G,w=x1-x0,d=z1-z0,xm=(x0+x1)/2,zm=(z0+z1)/2,top=YL[4];
    for(let l=1;l<5;l++){ const y=YL[l]; b.box('solid',CN,w,.4,d,xm,y-.21,zm); for(const [X,Z,a,e] of [[xm,z1,w,.24],[xm,z0,w,.24],[x0,zm,.24,d],[x1,zm,.24,d]]){ if(X===x1&&l===1){ for(const [u,v] of [[z0,LK.z-1.8],[LK.z+1.8,z1]]) b.box('solid',CR,.24,1.15,v-u,X,y+.36,(u+v)/2); continue; } b.box('solid',CR,a,1.15,e,X,y+.36,Z); b.box('metal',l===4?OR:TL,a+.04,.12,e+.04,X,y+.96,Z); } for(let x=x0+13;x<x1;x+=26) for(let q=0;q<4;q++) b.box('glow',0xfff0d2,.3,.05,8,x,y-.46,z0+9+q*18); }
    for(let x=x0;x<=x1+.1;x+=13) for(const z of [z0,z0+18,zm,z1-18,z1]) b.box('solid',CN,.55,top,.55,x+(x===x0?.4:x>x1-1?-.4:0),top/2,z+(z===z0?.4:z===z1?-.4:0));
    // coloured fins on the road side, thinning out towards the middle, in the shape of a wave
    const fin=[TL,0x1b8c8a,0x8fd0d6,YE,OR,0x2c66b8]; for(let i=0,x=x0+1;x<x1;x+=1.3,i++){ if(Math.abs(x-G.ent)<5&&0) continue; const h=3.4+3*(1+Math.sin(i*.17)),y=5.4+1.9*(1+Math.sin(i*.11+1)); b.box('solid',fin[(i*5+Math.floor(i/7))%6],.12,h,.55,x,Math.min(y+h/2,top+1.4-h/2+1),z1+.45); }
    for(let i=0,z=z0+1;z<z1;z+=1.6,i++) b.box('solid',fin[(i*3)%6],.55,4+2*Math.sin(i*.3),.12,x0-.45,9,z);
    // cars: whole roof, and the outer rows of the decks below
    const zs=mod(z0+.8,4); for(let l=0;l<5;l++) for(const [x,z,y] of rows(x0+2,x1-2,zs)){ const edge=z<z0+5||z>z1-5||x<x0+7||x>x1-7; if(l<4&&!edge) continue; if(l===0&&z>z1-9&&(Math.abs(x-G.ent)<6||Math.abs(x-G.exit)<6)) continue; if(l===1&&x>x1-10&&Math.abs(z-LK.z)<9) continue; if(ch(l===4?.58:.78)) car(ins.g,x,YL[l],z,y); }
    for(let x=x0+14;x<x1;x+=25) for(const z of [zm-9,zm+9]){ b.cyl('metal',0x59656c,.08,4,x,top+2,z,0,0,6); b.box('glow',0xfff0d2,2,.06,.26,x,top+4,z); lamp(x,top+3.9,z,0xffd9a0,5,8); }
    // spiral ramp
    const cx=x0-9.6,cz=zm,R=6.2,n=72; b.cyl('solid',CR,2.6,top+3,cx,(top+3)/2,cz,0,0,20); for(let i=0;i<n;i++){ const a=i/n*TAU*3,e=(i+1)/n*TAU*3,y=.1+top*i/n,y2=.1+top*(i+1)/n,pt=(a,R,y)=>[cx+Math.cos(a)*R,y,cz+Math.sin(a)*R]; b.beam('solid',0x6b7074,5.2,.3,pt(a-.02,R,y-.14),pt(e+.02,R,y2-.14)); b.beam('solid',CR,.22,1.0,pt(a-.02,R+2.7,y+.35),pt(e+.02,R+2.7,y2+.35)); if(i%6===0) b.std('solid',CN,.5,Math.max(.1,y-.2),.5,cx+Math.cos(a)*(R+2.2),0,cz+Math.sin(a)*(R+2.2)); } b.cyl('solid',OR,2.75,.5,cx,top+2.6,cz,0,0,20); for(const l of [1,2,3,4]) b.box('solid',CN,6,.36,5.4,x0-3,YL[l]-.2,cz);
    // stair and lift tower beside the footbridge
    const tx=x1-2.6,tz=LK.z-6.2; b.box('glass',GL,5,top+4.4,5.4,tx,(top+4.4)/2,tz); b.box('solid',NV,2.2,top+3.4,2.2,tx-.8,(top+3.4)/2,tz-.8); for(const q of [-1,1]) for(const s of [-1,1]) b.std('metal',FR,.18,top+4.5,.18,tx+q*2.5,0,tz+s*2.7); b.box('solid',OR,5.5,.3,5.9,tx,top+4.6,tz); for(let l=1;l<5;l++) b.beam('metal',0xaab4b8,1.2,.12,[tx+1.6,YL[l-1],tz+2],[tx+1.6,YL[l],tz-1.6]);
    sgn('gP2',7,xm+20,top+3.6,z1+.2,0,'gP2'); for(const s of [-2,2]) b.std('metal',DK,.2,2.4,.2,xm+20+s,top,z1); sgn('gP2',7,x0-.6,top+3.6,zm+22,-PI/2,'gP2'); sgn('gGar',5,G.ent,3.35,z1+.62); sgn('gFull',1.6,G.ent+4.2,2.4,z1+.62); b.box('solid',0xf2c21c,7,.18,.2,G.ent,2.7,z1+.6);
    for(const x of [G.ent,G.exit]) for(const s of [-1,1]){ b.std('solid',YE,.35,1.05,.35,x+s*3.2,0,-171); if(s<0) b.beam('solid',0xf4f4f0,.1,.12,[x-3.2,1,-171],[x-1.8,4.6,-171]); } }
  /* footbridges over the car park */
  for(const [xa,xb] of [[G.x1,H-3.5],[H+3.5,RT.x0]]){ const l=xb-xa,xm=(xa+xb)/2,z=LK.z,h=2.8; b.box('solid',CN,l,.34,3.7,xm,F1-.18,z); b.box('solid',0xb08a5e,l,.02,3.4,xm,F1+.005,z); b.box('metal',OR,l,.14,3.76,xm,F1-.06,z); for(const s of [-1,1]){ b.box('glass',GL,l,h-.3,.03,xm,F1+h/2,z+s*1.75); b.box('metal',FR,l,.12,.12,xm,F1+h,z+s*1.75); b.box('metal',0xc3ccd0,l,.06,.06,xm,F1+1.05,z+s*1.7); } b.box('solid',0xf0f3f2,l,.14,4.3,xm,F1+h+.16,z); b.box('glow',0xffe9c4,l-1,.04,.16,xm,F1+h+.06,z);
    const n=Math.round(l/3.4); for(let i=0;i<=n;i++) for(const s of [-1,1]) b.box('metal',FR,.1,h,.1,xa+l*i/n,F1+h/2,z+s*1.75); const m=Math.floor(l/24); for(let i=0;i<=m;i++){ const x=xa+6+i*(l-12)/m; for(const s of [-1,1]) b.std('solid',CN,.4,F1-.5,.4,x,0,z+s*4.75); b.box('solid',CN,.5,.4,9.9,x,F1-.55,z); lamp(x,F1+h-.2,z,0xffdca8,2.6,8); } }

  /* ================ garage P1: three decks, the top one under solar roofs, stair tower at the footbridge */
  { const {x0,x1,z0,z1}=RT,w=x1-x0,d=z1-z0,xm=(x0+x1)/2,zm=(z0+z1)/2,Y1=[0,F1,F1+3.3],top=Y1[2],fc=[0x2f7d4f,0x5b9a55,0x8fc07a,YE,0xe0a63a];
    for(let l=1;l<3;l++){ const y=Y1[l]; b.box('solid',CN,w,.4,d,xm,y-.21,zm); for(const [X,Z,a,e] of [[xm,z1,w,.24],[xm,z0,w,.24],[x1,zm,.24,d]]){ b.box('solid',CR,a,1.15,e,X,y+.36,Z); b.box('metal',l>1?0x5b9a55:TL,a+.04,.12,e+.04,X,y+.96,Z); } for(const [u,v] of l>1?[[z0,z1]]:[[z0,LK.z-1.8],[LK.z+1.8,z1]]){ b.box('solid',CR,.24,1.15,v-u,x0,y+.36,(u+v)/2); b.box('metal',TL,.28,.12,v-u,x0,y+.96,(u+v)/2); } for(let x=x0+13;x<x1;x+=26) for(let q=0;q<4;q++) b.box('glow',0xfff0d2,.3,.05,8,x,y-.46,z0+9+q*18); }
    for(let x=x0;x<=x1+.1;x+=13) for(const z of [z0+.4,z0+18,zm,z1-18,z1-.4]) b.box('solid',CN,.55,top-.3,.55,x+(x===x0?.4:x>x1-1?-.4:0),(top-.3)/2,z);
    for(let i=0,x=x0+1;x<x1;x+=1.3,i++) b.box('solid',fc[(i*3+Math.floor(i/5))%5],.12,2.6+1.6*(1+Math.sin(i*.21)),.5,x,5.6+Math.sin(i*.13),z1+.42);
    for(let l=0;l<3;l++) for(const [x,z,y] of rows(x0+2,x1-2,mod(z0+.8,4))){ const edge=z<z0+5||z>z1-5||x<x0+7||x>x1-7; if(l<2&&!edge) continue; if(!l&&z>z1-9&&(Math.abs(x-RT.ent)<6||Math.abs(x-RT.exit)<6)) continue; if(l===1&&x<x0+10&&Math.abs(z-LK.z)<9) continue; if(ch(l===2?.62:.76)) car(ins.rt,x,Y1[l],z,y); }
    for(let i=0;i<4;i++){ const z=z0+.8+i*17.6+8.8,z2=z+(i<3?8.8:0); if(i>2) continue; for(let q=0;q<4;q++){ const x=x0+15+q*25; b.at(M(x,top+3.6,z2,-.08,0,0),()=>{ b.box('solid',0x1d3557,23,.12,10.6,0,0,0); for(let e=-4;e<=4;e++) b.box('metal',0x9fb6c8,.05,.03,10.6,e*2.5,.07,0); for(const e of [-3.5,0,3.5]) b.box('metal',0x9fb6c8,23,.03,.05,0,.07,e); }); for(const e of [-9,9]) b.std('metal',FR,.22,3.5,.22,x+e,top,z2); b.box('glow',0xfff0d2,3,.05,.2,x,top+3.3,z2); lamp(x,top+3.1,z2,0xffd9a0,4,8); } }
    const tx=x0+2.6,tz=LK.z-6.2; b.box('glass',GL,5,top+4.4,5.4,tx,(top+4.4)/2,tz); b.box('solid',0x2f7d4f,2.2,top+3.4,2.2,tx+.8,(top+3.4)/2,tz-.8); for(const q of [-1,1]) for(const s of [-1,1]) b.std('metal',FR,.18,top+4.5,.18,tx+q*2.5,0,tz+s*2.7); b.box('solid',0x5b9a55,5.5,.3,5.9,tx,top+4.6,tz); for(let l=1;l<3;l++) b.beam('metal',0xaab4b8,1.2,.12,[tx-1.6,Y1[l-1],tz+2],[tx-1.6,Y1[l],tz-1.6]);
    sgn('gP1',7,xm+20,top+3.2,z1+.2,0,'gP1'); for(const s of [-2,2]) b.std('metal',DK,.2,2,.2,xm+20+s,top,z1); sgn('gGar1',5,RT.ent,3.35,z1+.62); b.box('solid',0xf2c21c,7,.18,.2,RT.ent,2.7,z1+.6);
    for(const x of [RT.ent,RT.exit]) for(const s of [-1,1]){ b.std('solid',YE,.35,1.05,.35,x+s*3.2,0,-171); if(s<0) b.beam('solid',0xf4f4f0,.1,.12,[x-3.2,1,-171],[x-1.8,4.6,-171]); }
    LOT.ready.forEach(([x,z,y])=>{ if(ch(.6)) car(ins.rt,x,0,z,y); }); post('gEco',6,A.ready[0]+4,-167.6,-PI/2,4); for(const x of [490,514,538]) for(const z of [-241.2,-206,-188.6]) light(x,z); }

  /* ================ P3 long stay with solar roofs, P4 long stay with trees */
  for(const n of ['solar','long']) for(const [x,z,y] of LOT[n]) if(Math.abs(z+182.3)>.1&&ch(n==='solar'?.74:.68)) car(ins[n],x,0,z,y);
  for(let i=1;i<4;i++){ const z=-250+i*17.6; for(let x=-256;x<-100;x+=26){ const l=25; b.at(M(x+l/2,4.1,z,-.09,0,0),()=>{ b.box('solid',0x1d3557,l,.12,11.4,0,0,0); for(let q=-5;q<=5;q++) b.box('metal',0x9fb6c8,.05,.03,11.4,q*2.3,.07,0); for(const q of [-3.8,0,3.8]) b.box('metal',0x9fb6c8,l,.03,.05,0,.07,q); }); for(const q of [2.5,l-2.5]){ b.std('metal',FR,.24,3.9,.24,x+q,0,z); b.beam('metal',FR,.16,.2,[x+q,3.2,z],[x+q,4.2,z-4.5]); b.beam('metal',FR,.16,.2,[x+q,3.2,z],[x+q,3.9,z+4.5]); } b.box('glow',0xfff0d2,3,.05,.2,x+l/2,3.86,z); lamp(x+l/2,3.7,z,0xffd9a0,4,8); } }
  for(let i=1;i<4;i++) for(const x of [730,778,826,868]) light(x-3,-250+i*17.6);
  post('gLong',6,-248,-167.5,-PI/2,4); post('gLongE',6,710,-167.5,-PI/2,4); post('gGar',5.4,G.ent-14,-166.2,-PI/2,4); post('gGar1',5.4,RT.ent-14,-166.4,-PI/2,4); post('gRet',6,968,-166.4,-PI/2,4.4);
  for(const [x,z] of [[790,-168]]){ b.box('glass',GL,5,2.1,.04,x,1.25,z-.8); b.box('solid',TL,5.6,.14,2.2,x,2.5,z); for(const s of [-1,1]) b.std('metal',DK,.1,2.5,.1,x+s*2.4,0,z-.7); b.box('solid',WD,3.6,.08,.4,x,.5,z-.5); }

  /* ================ hotel */
  { const x=615,z=-216,n=9,fh=3.3,w=62,d=15; b.box('solid',0xf1e6d2,w,n*fh+1.2,d,x,(n*fh+1.2)/2+4.2,z); b.box('solid',0x5b2b45,w+.8,.7,d+.8,x,n*fh+5.6,z); b.box('glass',GL,w+6,3.8,d+9,x,2,z+2); b.box('solid',CR,w+7,.5,d+10,x,4.1,z+2); for(let i=-5;i<=5;i++) b.std('solid',WD,.35,3.9,.35,x+i*6,0,z+d/2+6.6);
    for(let f=0;f<n;f++) for(let i=0;i<15;i++) for(const s of [-1,1]){ const X=x-w/2+2.6+i*4.05,Y=5.9+f*fh,Z=z+s*(d/2+.03); b.box(ch(.4)?'glow':'solid',ch(.4)?0x9b8a62:0x2f4350,2.5,1.9,.08,X,Y+.4,Z); if((i+f)%2===0||1) b.box('solid',s>0?[TL,0xe9a05a,0x5b2b45][(i+f*2)%3]:0xd9c9ae,2.9,.75,.9,X,Y-.8,Z+s*.42); }
    for(const s of [-1,1]) for(let f=0;f<n;f++) b.box('solid',0x2f4350,.08,1.9,3,x+s*(w/2+.03),6.3+f*fh,z); sgn('gHotel',26,x,n*fh+8.2,z,0,'gHotel'); for(const s of [-10,0,10]) b.std('metal',DK,.24,3,.24,x+s,n*fh+5.4,z); lamp(x,n*fh+7,z+3,0xffd9a0,8,3);
    b.box('solid',0x5b2b45,16,.4,9,x,3.9,-196); for(const s of [-1,1]) for(const q of [-1,1]) b.std('solid',WD,.4,3.8,.4,x+s*7,0,-196+q*3.8); b.box('glow',0xffe9c4,12,.05,5,x,3.68,-196); lamp(x,3.4,-196,0xffdca8,6,8); // roof terrace of the pool behind
    b.box('solid',0xe8e0cf,30,.5,14,x+4,.25,-236); b.box('gloss',0x46b7cf,24,.1,8,x+4,.5,-236); for(let i=0;i<7;i++){ b.box('solid',0xffffff,.8,.25,2,x-8+i*4,.68,-242.2); if(i%2) b.cyl('solid',[OR,YE,TL][i%3],1.3,.5,x-8+i*4,2.7,-242.4,0,0,10,.05); if(i%2) b.cyl('metal',FR,.04,2.6,x-8+i*4,1.3,-242.4,0,0,5); }
    flower(x-22,-183.5,18,2.4,1); flower(x+22,-183.5,18,2.4,3); for(let i=0;i<8;i++) car(ins.misc,A.hotel[0]+5+i*3+(i>3?46:0),0,-175.4,0); }

  /* ================ petrol station */
  { const x=-288,z=-124; b.box('solid',0xffffff,34,.9,15,x,5.4,z); b.box('solid',0xc9372b,34.2,.45,15.2,x,5.4,z); for(const s of [-1,1]) for(const q of [-1,1]) b.std('solid',FR,.5,5,.5,x+s*11,0,z+q*4.4); b.box('glow',0xfff6e0,28,.05,9,x,4.92,z); lamp(x-8,4.6,z,0xfff0d2,9,8); lamp(x+8,4.6,z,0xfff0d2,9,8);
    for(const s of [-11,-3.6,3.6,11]){ b.box('solid',CN,1.6,.18,6,x+s,.09,z); for(const q of [-1.4,1.4]){ b.rbox('solid',0xffffff,.8,1.7,.55,x+s,1,z+q,.06); b.box('solid',0xc9372b,.84,.35,.6,x+s,1.75,z+q); b.box('solid',0x14191c,.5,.3,.6,x+s,1.35,z+q); } } b.sign('gFuel',6,1.5,x,5.4,z-7.7,PI); b.sign('gFuel',6,1.5,x,5.4,z+7.7); sgn('gFuel',4.4,-318,7.4,-141,-PI/2,'gFuel'); b.std('solid',FR,.5,7,.5,-318,0,-141); b.box('solid',0x14191c,.3,3,3,-318,4.6,-141); for(let i=0;i<3;i++) b.box('glow',0xffd27a,.34,.4,1.6,-318,5.4-i*.9,-140.8);
    b.box('solid',0xf4efe4,26,3.6,9,x,1.8,-103); b.box('glass',GL,20,2.4,.08,x,1.6,-107.6); b.box('solid',0xc9372b,26.4,.6,9.4,x,3.8,-103); b.box('glow',0xffe9c4,18,.1,.2,x,3,-107.7); for(const [q,y] of [[-10,PI/2*0],[4,0],[-2,PI]]) car(ins.misc,x+q+2.4,0,z+(y?1:-1)*1.5,y); b.box('solid',0x2f8f8a,6,3.6,12,-258,1.8,-105); b.box('solid',0x0d1013,4.4,2.9,.2,-258,1.5,-111.1); }
  /* ================ waiting lot with a food truck and a flight board */
  LOT.wait.forEach(([x,z,y])=>{ if(z>-120&&ch(.3)&&!(x<-160&&x>-180)) car(ins.misc,x,0,z,y); }); post('gWait',7,-222+9,-144.6,-PI/2,4); { const x=-168,z=-111; b.rbox('solid',0xe9806e,6.4,2.5,2.4,x,1.75,z,.12); b.box('solid',0x3a2a20,3.4,1.1,.1,x-.4,2,z-1.22); b.box('solid',YE,3.8,.1,1.3,x-.4,2.75,z-1.8,.2); for(const s of [-2,2]) b.cyl('solid',0x17181a,.45,2.3,x+s,.45,z,PI/2,0,12); lamp(x,2.6,z-1.6,0xffd9a0,4,7); for(let i=0;i<3;i++) P.table(b,x-5+i*3.6,0,z-5,.6,WD); } for(const x of [-208,-182]) light(x,-120.8);
  /* ================ taxi yard */
  for(let r=0;r<5;r++) for(let i=0;i<17;i++) if(ch(r<2?.9:.6)) ins.taxi.push([M(417+i*6,0,-135.2+r*7.6,0,-PI/2,0),0xf4b71e]); post('gTaxi',4,408,-144.4,-PI/2,3.6); b.box('solid',0xf4efe4,9,3,5,512,1.5,-100); b.box('solid',YE,9.6,.35,5.8,512,3.1,-100); b.box('glass',GL,6,1.5,.06,512,1.7,-102.55); for(const x of [440,490]) light(x,-119.8);

  /* ================ business park and freight sheds */
  [[-404,0x6f9fb0,4],[-356,0xc98a5a,6],[-310,0x7f9c6a,3]].forEach(([x,q,n],i)=>{ const w=30,d=26,z=-212; b.box('solid',CR,w,n*3.5+.8,d,x,(n*3.5+.8)/2,z); for(let f=0;f<n;f++){ b.box('glass',0x7fb0bd,w+.1,2,d+.1,x,1.9+f*3.5,z); b.box('solid',0x3a5560,w-.2,2,d-.2,x,1.9+f*3.5,z); for(let k=0;k<=8;k++) for(const s of [-1,1]) b.box('solid',q,.35,2.1,.3,x-w/2+k*w/8,1.9+f*3.5,z+s*(d/2+.06)); } b.box('solid',q,w+.8,.5,d+.8,x,n*3.5+.9,z); b.box('solid',q,7,3,3,x,1.5,z+d/2+1.2); b.rbox('solid',0xc9d0d2,6,1.5,4,x+4,n*3.5+1.9,z,.1); flower(x-9,-192,8,2,i); flower(x+9,-192,8,2,i+2); });
  LOT.biz.forEach(([x,z,y])=>{ if(ch(.6)) car(ins.misc,x,0,z,y); }); post('gBiz',9,-420,-168,-PI/2,4);
  for(const [x,q] of [[-560,0x7d96a6],[-490,0xb9674a],[-420,0x7f9c6a]]){ const w=60,d=26,z=-110; b.box('solid',0xe6e2d8,w,8,d,x+4,4,z); b.box('solid',q,w+.4,2,d+.4,x+4,7.4,z); b.add('solid',W.prof([[-d/2-.4,0],[0,2.6],[d/2+.4,0]],w+.6,0),0xc4ccd0,M(x+4,8.4,z,0,PI/2,0)); for(let i=0;i<7;i++){ const X=x-20+i*8; b.box('solid',0x39464f,4.4,4,.3,X,2.5,z-d/2-.05); b.box('solid',YE,.3,.8,.6,X-2.6,.4,z-d/2-.3); b.box('solid',YE,.3,.8,.6,X+2.6,.4,z-d/2-.3); if(ch(.6)){ b.box('solid',pick([0xf4f4f0,OR,TL,NV,0xc9372b]),2.6,2.8,9.5,X,2.6,z-d/2-5.4); b.box('solid',pick([0xf4f4f0,0xc9372b,0x2c66b8]),2.5,2.6,2.4,X,1.8,z-d/2-11.6); b.box('solid',0x141d26,2.3,.9,.1,X,2.4,z-d/2-12.8); for(const q of [-2.5,-3.6,-11]) b.cyl('solid',0x17181a,.5,2.5,X,.5,z-d/2+q-.6,0,PI/2,10); } } } sgn('gCargo',18,-486,8.2,-123.4,PI);

  /* ================ gateway */
  { const gx=-546,gz=-188; // stone wall with the name, flower mound, a big puffin and a plane on a mast
    b.at(M(gx,0,gz,0,-.62,0),()=>{ b.box('solid',0xb9b0a0,46,1.2,3,0,.6,0); b.box('solid',NV,43,7.4,.5,0,5,0); b.sign('name',40,6.875,0,5,.27); b.sign('name',40,6.875,0,5,-.27,PI); for(let i=-2;i<=2;i++) b.box('glow',0xffe9c4,3,.15,.3,i*9,1.3,1.2); flower(0,4.2,44,4.4,0); flower(0,-4,44,3,2); for(let i=0;i<5;i++) lamp(gx-16+i*8,1.6,gz+4,0xffe0b0,5,4); });
    const px=gx+34,pz=gz+3; b.cyl('solid',0x6b8643,8,1.6,px,.5,pz,0,0,24,.7); b.at(M(px,1.2,pz,0,PI/2+.35,0,1.25,1.25,1.25),()=>{ const s=new T.SphereGeometry(1,20,14),e=(q,x,y,z,a,h,d,rx=0,rz=0)=>b.add('gloss',s,q,M(x,y,z,rx,0,rz,a,h,d)); e(0x15181c,0,3.4,0,2,3,1.8); e(0xffffff,0,3.2,.62,1.62,2.5,1.4); e(0x15181c,0,6.9,0,1.55,1.55,1.5); for(const q of [-1,1]){ e(0xffffff,q*.72,7,.72,.82,.92,.7); e(0x15181c,q*.86,7.2,1.36,.2,.24,.12); e(0x15181c,q*1.95,3.6,-.1,.42,2,1.1,0,q*.2); e(OR,q*.8,.35,.7,.75,.25,1.1); } b.add('gloss',new T.ConeGeometry(.75,1.9,14),OR,M(0,6.7,2.1,PI/2,0,0,.6,1,1.15)); b.box('gloss',YE,.94,1.1,.22,0,6.72,1.45); });
    b.cyl('metal',FR,.5,13,-486,6.5,-128,0,0,12,.6); b.at(M(-486,14.2,-128,.12,PI/2+.5,.22),()=>{ b.cyl('gloss',0xfafaf6,1.1,11,0,0,0,PI/2,0,16,.55); b.add('gloss',new T.SphereGeometry(1.1,16,12),OR,M(0,0,5.5,0,0,0,1,1,1.3)); b.box('gloss',TL,15,.22,2.1,0,.9,1.6); b.box('gloss',TL,5,.18,1.3,0,.4,-5); b.box('gloss',OR,.2,2.2,1.6,0,1.3,-5); b.box('gloss',0x15181c,.2,4.4,.3,0,0,7); b.box('gloss',0x20303a,1.5,.8,1.8,0,1.05,2.4); for(const s of [-1,1]) b.cyl('gloss',0x17181a,.5,.3,s*1.3,-1.6,2,0,PI/2,12); });
    for(let i=0;i<7;i++){ const x=-584+i*7; b.cyl('metal',0xe9ecea,.09,11,x,5.5,-178,0,0,8,.6); b.box('solid',[0xc9372b,TL,YE,0x2c66b8,OR,0xffffff,0x2f7d4f][i],3,1.8,.06,x+1.55,9.8,-178,0,.15); }
    b.add('gloss',W.CYL(40),0x7fc4cf,M(-618,.1,-204,0,0,0,24,.12,13)); b.add('solid',new T.TorusGeometry(1,.05,6,40),0xcfc8b8,M(-618,.14,-204,PI/2,0,0,24,13,6)); for(let i=0;i<3;i++) b.add('glow',new T.CylinderGeometry(.12,.5,5+i%2*2,8,1,true),0xd8f2f6,M(-626+i*8,2.7,-204)); }
  // lamp posts with banners down the avenue
  for(let x=-870;x<1170;x+=44){ if(x>-66&&x<340) continue; for(const s of [1]){ const z=-145.6; b.cyl('metal',DK,.11,8.4,x,4.2,z,0,0,7,.7); b.box('metal',DK,.12,.12,3.4,x,8.3,z-s*1.5); b.box('glow',0xfff0d2,.34,.08,1.2,x,8.2,z-s*2.8); lamp(x,8,z-s*2.8,0xffd9a0,6,8); if((x/44|0)%2===0) b.box('solid',s<0?TL:OR,.05,2,.8,x,6,z-s*.55); } if(x%88===10||x%88===-78) flower(x+22,-167,12,2.2,x&3); }
  for(const [x,l] of [[-690,[['gWel',9]]],[-400,[['sDep',5],['sArr',5]]],[-190,[['gGar',4.6],['sTerm',4.6]]]]){ for(const z of [-164,-147]) b.std('metal',0x8b9396,.34,8,.34,x,0,z); b.box('metal',0x8b9396,.34,.45,17.4,x,8,-155.5); l.forEach(([k,w],i)=>sgn(k,w,x-.3,7,l.length>1?(i?-158.8:-152.2)+(k==='gGar'?-6.6:k==='sTerm'?6.6:0):-155.5,-PI/2)); } { const x=900; for(const z of [-164,-147]) b.std('metal',0x8b9396,.34,8,.34,x,0,z); b.box('metal',0x8b9396,.34,.45,17.4,x,8,-155.5); sgn('gBye',10,x-.3,7,-155.5,-PI/2); }
  // motorway bridges close off the view of the road at both ends. the north side runs on over the railway
  for(const [X,s] of [[L.road.x0-14,-1],[L.road.x1+14,1]]){ const yd=8.9,zS=-155.5; const deck=(z0,z1)=>{ b.box('solid',CN,20,1.1,z1-z0,X,yd-.65,(z0+z1)/2); b.box('solid',0x64686b,18.6,.06,z1-z0,X,yd-.08,(z0+z1)/2); for(const q of [-1,1]) b.box('solid',CR,.4,1.1,z1-z0,X+q*10,yd+.3,(z0+z1)/2); b.box('solid',0xf2f3ef,.18,.02,z1-z0,X,yd-.03,(z0+z1)/2); };
    deck(-306,-94); for(const z of [-143.6,-168.4,-252,-262.4,-291]) b.box('solid',CN,17,yd-1.2,1.3,X,(yd-1.2)/2,z);
    const bank=(z0,y0,z1,y1)=>b.beam('solid',0x7d9a4e,y0>1?26:26,.8,[X,y0-1.1,z0],[X,y1-1.1,z1]); b.box('solid',0x7d9a4e,24,yd-1.3,82,X,(yd-1.3)/2,-211); b.box('solid',0x7d9a4e,24,yd-1.3,48,X,(yd-1.3)/2,-119); for(const [z0,q] of [[-94,1],[-306,-1]]){ b.beam('solid',0x64686b,18.6,.3,[X,yd-.2,z0],[X,-.1,z0+q*110]); for(let i=0;i<8;i++) b.box('solid',0x7d9a4e,24-i*.4,(yd-.7)*(1-(i+1)/8),110/8,X,(yd-.7)*(1-(i+1)/8)/2,z0+q*(i+.5)*110/8); }
    for(let i=0;i<9;i++) car(ins.misc,X+(i%2?4.6:-4.6),yd-.04,-300+i*23,i%2?0:PI); for(const z of [-280,-230,-180,-130]) { b.cyl('metal',0x59656c,.1,8,X,yd+4,z,0,0,6); b.box('glow',0xfff0d2,4,.07,.3,X,yd+8,z); lamp(X,yd+7.8,z,0xffd9a0,6,8); } }

  b.build(null,group,{chunk:330,x0:-920,name:'gate'});
  /* parked cars: one small model, drawn in groups so that far ones can be skipped */
  const g=new W.Batch(); g.box('solid',0xffffff,1.78,.6,4.3,0,.62,0); { const c=new T.CylinderGeometry(.74,1.0,.56,4,1,true); c.rotateY(PI/4); g.add('solid',c,0x222c34,M(0,1.19,.3,0,0,0,1.1,1,1.95)); } g.box('solid',0xffffff,1.36,.08,2.1,0,1.47,.3); for(const q of [-1.35,1.35]) g.box('solid',0x14161a,1.82,.5,.6,0,.3,q); g.box('solid',0xfff4d8,1.4,.12,.04,0,.72,-2.16); g.box('solid',0xa01c18,1.5,.12,.04,0,.76,2.16);
  const geo=g.geometry(); let n=0; for(const q in ins) if(ins[q].length){ n+=ins[q].length; instanced(geo,W.mats.inst2||W.mats.inst,ins[q].map(e=>e[0]),ins[q].map(e=>e[1])).name='cars '+q; } W.land.cars=n;
};
}
