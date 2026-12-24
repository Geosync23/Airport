/* Terminal building of Puffin Bay: concourse, 14 holdrooms, 27 units, tram stations, head house, baggage claim, baggage hall, back of house.
   AL.buildTerminal(ctx, jets) is called by AL.buildAirport and creates AL.world:
     setLayers('roof'|'open'|'ground'), jets[14].set(v), update(dt, sim), setBoard('dep'|'arr'|'bag', canvas) -> texture (set .needsUpdate after redrawing; canvas 2:1), boards {dep,arr,bag:{tex,mat}} */
AL.buildTerminal=(ctx,jets)=>{
const T=THREE,M=AL.M,W=AL.W,L=AL.L,P=W.props,{Batch,cell,cells,txt,lamp}=W, H=L.H, F1=L.F1, F2=L.F2, TAU=Math.PI*2, PI=Math.PI;
const FR=0xf1f4f4,DK=0x39464f,OR=0xf2742b,NV=0x1b2a49,WD=0xb98553,WD2=0x8a5f3c,CR=0xf4efe4,TL=0x3f8f93,GL=0xbfe3e6,MU=0xe0a63a;
const rnd=AL.rng(41),rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)],lin=W.lin;
const root=new T.Group(); root.name='terminal'; ctx.group.add(root);
const G={}; for(const k of ['roof','f1','f2','f0']){ G[k]=new T.Group(); G[k].name=k; root.add(G[k]); } const up=W.layerUp||(W.layerUp=new T.Group()); if(!up.parent) ctx.group.add(up);
const bR=new Batch(),b1=new Batch(),b2=new Batch(),b0=new Batch(), B1=new W.Belts(),B2=new W.Belts(),B0=new W.Belts();
const con=L.con,hh=L.hh;
/* islands B and C have their own batches. inFrame(k,batch,fn): whatever fn draws in frame-local (virtual) coordinates lands in the world */
const isl=[0,1].map(()=>({b1:new Batch(),b0:new Batch(),bR:new Batch()})), BX=g=>g<L.NA?b1:isl[g<22?0:1].b1; let CF=null;
const inFrame=(k,b,fn)=>{ if(!k) return fn(b); const f=L.fm(k),m=M(f.x,0,f.z,0,f.r),o=CF; CF=m; b.at(m,()=>fn(b)); CF=o; };
const hex=c=>'#'+c.toString(16).padStart(6,'0');

/* ---------------------------------------------------------------- textured panels that share one live texture */
class Panels{ constructor(){ this.p=[]; this.u=[]; this.n=[]; }
  add(w,h,x,y,z,ry=0,rx=0,uv=[0,0,1,1]){ const g=new T.PlaneGeometry(w,h).applyMatrix4(CF?CF.clone().multiply(M(x,y,z,rx,ry,0)):M(x,y,z,rx,ry,0)).toNonIndexed(),a=g.attributes; for(let i=0;i<6;i++){ this.p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i)); this.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i)); this.u.push(uv[0]+(uv[2]-uv[0])*a.uv.getX(i),uv[1]+(uv[3]-uv[1])*a.uv.getY(i)); } }
  build(mat,parent){ if(!this.p.length) return null; const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2)); const m=new T.Mesh(g,mat); parent.add(m); return m; } }
const boards={}; for(const k of ['dep','arr','bag']){ const tex=AL.canvas(512,256,(c,w,h)=>{ c.fillStyle='#0f1a22'; c.fillRect(0,0,w,h); c.fillStyle='#ffc93d'; c.font='700 34px Helvetica,Arial'; c.fillText({dep:'DEPARTURES',arr:'ARRIVALS',bag:'BAGGAGE CLAIM'}[k],24,50); c.fillStyle='#2b3b47'; for(let i=0;i<6;i++) c.fillRect(24,74+i*28,464,20); }); boards[k]={tex,mat:new T.MeshBasicMaterial({map:tex}),f1:new Panels(),f0:new Panels(),f2:new Panels()}; }
/* two-sided display in a frame */
const board=(b,kind,layer,w,h,x,y,z,ry=0,two=true)=>{ b.at(M(x,y,z,0,ry,0),()=>{ b.box('gloss',0x14191c,w+.16,h+.16,.14,0,0,0); b.box('imetal',0x59656c,w+.2,.05,.2,0,h/2+.09,0); }); const s=Math.sin(ry),c=Math.cos(ry); boards[kind][layer].add(w,h,x+s*.08,y,z+c*.08,ry); if(two) boards[kind][layer].add(w,h,x-s*.08,y,z-c*.08,ry+PI); };
/* gate, desk, lane and carousel displays: one atlas canvas */
const SC=document.createElement('canvas'); SC.width=2048; SC.height=1024; const sc=SC.getContext('2d'); sc.fillStyle='#0f1a22'; sc.fillRect(0,0,2048,1024); const scT=new T.CanvasTexture(SC); scT.colorSpace=T.SRGBColorSpace; scT.anisotropy=4; const scM=new T.MeshBasicMaterial({map:scT});
const S1=new Panels(),S0=new Panels(), rect={}; const R=(k,x,y,w,h)=>rect[k]=[x,y,w,h]; for(let i=0;i<L.NG;i++) R('g'+i,(i%8)*256,Math.floor(i/8)*128,256,128); for(let i=0;i<24;i++) R('d'+i,(i%8)*128,512+Math.floor(i/8)*64,128,64); for(let i=0;i<L.lanes.length;i++) R('l'+i,i*128,704,128,64); for(let i=0;i<5;i++) R('c'+i,i*192,768,192,96); R('kiosk',0,864,128,96); R('xray',128,864,128,96);
const uvOf=k=>{ const [x,y,w,h]=rect[k]; return [(x+1)/2048,1-(y+h-1)/1024,(x+w-1)/2048,1-(y+1)/1024]; };
const screen=(b,Sx,k,w,h,x,y,z,ry=0,rx=0,back=true)=>{ if(back) b.at(M(x,y,z,rx,ry,0),()=>b.box('gloss',0x14191c,w+.08,h+.08,.06,0,0,-.035)); Sx.add(w,h,x,y,z,ry,rx,uvOf(k)); };

/* ---------------------------------------------------------------- signs */
{ const nice=(bg,fg,t,o={})=>txt(bg,fg,t,o), Y='#ffc93d',K='#15202a';
  cell('wGatesW',384,48,nice(Y,K,'←  Gates A1 – A7',{s:.6})); cell('wGatesE',384,48,nice(Y,K,'Gates A8 – A14  →',{s:.6})); cell('wTram',384,48,nice(NVs(),'#fff','Tram   ↑   to all gates',{s:.56})); cell('wExit',384,48,nice('#2f7d4f','#fff','Exit & Baggage claim  ↓',{s:.56})); cell('wBag',384,48,nice(Y,K,'Baggage claim',{s:.62})); cell('wSec',384,48,nice(Y,K,'All gates  •  Security',{s:.6})); cell('wChk',384,48,nice(NVs(),'#fff','Check-in & bag drop',{s:.58})); cell('wOut',384,48,nice(Y,K,'Way out  •  Taxis  •  Buses',{s:.56})); cell('wTrain',384,48,nice(NVs(),'#fff','↑  Trains & car park',{s:.58})); cell('wOne',384,48,nice('#b3261e','#fff','No entry  •  One way',{s:.58}));
  cell('wCust',384,48,nice('#2f7d4f','#fff','Nothing to declare',{s:.6})); cell('wInfo',192,48,nice('#2c66b8','#fff','i  Information',{s:.58})); cell('stW',256,48,nice(NVs(),'#fff','West station',{s:.6})); cell('stC',256,48,nice(NVs(),'#fff','Central station',{s:.6})); cell('stE',256,48,nice(NVs(),'#fff','East station',{s:.6}));
  for(const [j,n] of [[0,'B'],[1,'C']]){ cell('wI'+j+'N',384,48,nice(Y,K,'Gates '+n+'1 – '+n+'4',{s:.6})); cell('wI'+j+'S',384,48,nice(Y,K,'Gates '+n+'5 – '+n+'8',{s:.6})); cell('wTo'+n,384,48,nice(Y,K,'Air train to gates '+n+'1 – '+n+'8',{s:.54})); cell('con'+n,192,192,(c,w,h)=>{ c.fillStyle='#1b2a49'; c.fillRect(0,0,w,h); c.fillStyle='#ffc93d'; c.font='800 170px Helvetica,Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(n,w/2,h*.54); c.textAlign='left'; }); }
  cell('wToA',384,48,nice(Y,K,'Air train to gates A  •  Exit',{s:.54})); cell('wAir',384,48,nice(Y,K,'↑  Air train to gates B and C',{s:.54})); cell('wAirX',384,48,nice(NVs(),'#fff','Air train  •  A  •  B  •  C',{s:.54})); cell('stIsl',384,48,nice(NVs(),'#fff','Air train station',{s:.6})); cell('wToN',384,48,nice(Y,K,'Garden  •  Gates 1 – 4',{s:.56})); cell('wToS',384,48,nice(Y,K,'Garden  •  Gates 5 – 8',{s:.56})); cell('wOver',384,48,nice(NVs(),'#fff','Mind the step',{s:.56})); cell('wTun',384,48,nice(NVs(),'#ffc93d','BAG TUNNEL  •  KEEP CLEAR',{s:.56}));
  cell('men',64,64,nice('#2c66b8','#fff','M',{s:.8})); cell('wom',64,64,nice('#c0486a','#fff','W',{s:.8})); cell('stop0',64,64,nice('#b3261e','#fff','—',{s:.9}));
  for(let i=1;i<=5;i++) cell('car'+i,96,96,nice(Y,K,String(i),{s:.8})); 
  const menu=(k,bg,a)=>cell(k,256,96,(c,w,h)=>{ c.fillStyle=bg; c.fillRect(0,0,w,h); c.font='600 15px Helvetica,Arial'; a.forEach((t,i)=>{ c.fillStyle=i%2?'#f4efe4':'#ffd98a'; c.fillText(t,10+(i%2)*124,24+Math.floor(i/2)*24,110); }); });
  menu('mfood','#2b2420',['Big bowl 11','Small 8','Veggie 9','Kids 6','Extra egg 1','Iced tea 3','Pudding 4','Water 2']); menu('mcoffee','#33261d',['Flat white 4','Oat latte 5','Espresso 3','Cocoa 4','Iced tea 3','Muffin 3','Toastie 6','Cookie 2']); menu('mbar','#241a33',['Ginger ale 4','Lager 6','Tomato 4','Olives 3','Nuts 3','Spritz 9','Cider 6','Tonic 3']);
  for(const [k,n,c] of [['room0','Crew break room','#2c66b8'],['room1','Airline operations','#1b2a49'],['room2','Lockers & uniforms','#5b7f95'],['room3','Staff canteen','#c8322b'],['room4','Lost property','#8c6d3f'],['room5','IT & control room','#3558c4'],['room6','First aid','#2f7d4f'],['room7','Workshop','#e0a63a'],['room8','GSE garage','#59656c'],['room9','Cabin supplies','#33a5c8']]) cell(k,320,48,nice(c,'#fff',n,{s:.58}));
  for(const [k,t,c] of [['r1','Gannet Car Hire','#2f7d4f'],['r2','Zip & Roll Rentals','#d9482b'],['r3','Lost bags','#1b2a49'],['r4','Currency','#8c6d3f'],['r5','Petal Post Flowers','#c0486a'],['r6','Hotel shuttles','#3558c4']]) cell(k,256,48,nice(c,'#fff',t,{s:.58}));
  P.ads(); cell('nameN',1024,176,(c,w,h)=>{ c.clearRect(0,0,w,h); W.puffin&&W.puffin(c,70,88,1.7); c.fillStyle='#1b2a49'; c.font='800 150px "Helvetica Neue",Helvetica,Arial,sans-serif'; c.textBaseline='middle'; c.fillText('PUFFIN BAY',150,94,860); });
}
function NVs(){ return '#1b2a49'; }
/* hanging or standing sign with a dark case; ry faces */
const sgn=(b,k,w,x,y,z,ry=0,two=false,posts=0)=>{ const c=cells[k],h=w/c.ar; b.at(M(x,y,z,0,ry,0),()=>{ b.box('gloss',0x20282e,w+.1,h+.1,.1,0,0,0); b.sign(c,w,h,0,0,.056); if(two) b.sign(two===true?c:cells[two],w,h,0,0,-.056,PI); if(posts) for(const s of [-1,1]) b.std('imetal',DK,.07,posts,.07,s*(w/2-.08),-posts-h/2,0); }); };

/* ================================================================ FLOORS */
const holes1=[]; for(const x of L.upX) holes1.push([x-1.35,-197,x+1.35,-186.6]); for(const x of L.exitX) holes1.push([x-.75,-83.6,x+.75,-72.6]); for(const s of [-1,1]) holes1.push([H+s*56-.75,-170.4,H+s*56+.75,-164.4]); const FZ=L.gh.z,FR0=L.gh.falls, fallHole=[H-FR0,FZ-FR0,H+FR0,FZ+FR0];
/* a round hole in a floor of rectangles: the corners of the square that was left out */
const ringFill=(F,kind,color)=>{ const c=W.lin(color),q=[c.r,c.g,c.b].map(v=>Math.round(255*Math.sqrt(v))),n=48,sq=a=>{const s=Math.sin(a),k=Math.cos(a),m=Math.max(Math.abs(s),Math.abs(k));return [H+FR0*s/m,FZ+FR0*k/m];},ci=a=>[H+(FR0-.02)*Math.sin(a),FZ+(FR0-.02)*Math.cos(a)]; for(let i=0;i<n;i++){ const a=i/n*TAU,e=(i+1)/n*TAU,P0=sq(a),P1=sq(e),Q0=ci(a),Q1=ci(e); for(const t of [[Q0,P0,P1],[Q0,P1,Q1]]) for(const v of F.up?t:[t[0],t[2],t[1]]){ F.p.push(v[0],F.y,v[1]); F.c.push(...q,kind); } } };
{ const f=new P.Floor(F1,true), c=new P.Floor(4.02,false);
  f.rect(con.x0,-49.2,con.x1,con.z1,2); f.rect(con.x0,-58,con.x1,-49.2,1);
  f.rect(con.x0,-70,con.x1,-58,0,0xd6cfbf);
  for(const I of L.ISL){ const z=I.zm; f.rect(I.x0,z-30,I.x1,z-16.8,2); f.rect(I.x0,z-16.8,I.x1,z-8,1); f.rect(I.x0,z-8,I.x1,z+8,0,0xd6cfbf); f.rect(I.x0,z+8,I.x1,z+16.8,1); f.rect(I.x0,z+16.8,I.x1,z+30,2); c.rect(I.x0,z-30,I.x1,z+30,6,0xbfc4c4); }
  f.rect(hh.x0,-204,hh.x1,-123.6,10,0xc4b597,[...holes1,fallHole]); ringFill(f,10,0xc4b597); f.rect(hh.x0,-123.6,hh.x1,-70,11,0xa9bcbd,holes1); f.build(P.floorMat(),G.f1);
  c.rect(con.x0,-70,con.x1,-36,6,0xbfc4c4); c.rect(hh.x0,-204,hh.x1,-70,6,0xd9d6cd,[...holes1,fallHole]); ringFill(c,6,0xd9d6cd); c.build(P.floorMat({roughness:.9}),G.f1);
  const g=new P.Floor(0,true); g.rect(hh.x0,-204,hh.x1,-82,12,0xc4b597); g.rect(hh.x0,-82,hh.x1,-36.2,13,0x8b979b); for(const I of L.ISL){ const z=I.zm; g.rect(I.x0,z-29.8,I.x1,z-15,6,0x9a9c98); g.rect(I.x0,z-15,I.x1,z-11,6,0x7f9aa0); g.rect(I.x0,z-11,I.x1,z+11,5,0xc9cfcb); g.rect(I.x0,z+11,I.x1,z+15,6,0x7f9aa0); g.rect(I.x0,z+15,I.x1,z+29.8,6,0x9a9c98); } for(const [a,b] of [[con.x0,hh.x0],[hh.x1,con.x1]]){ g.rect(a,-70,b,-55,5,0xc9cfcb); g.rect(a,-55,b,-51,6,0x7f9aa0); g.rect(a,-51,b,-36.2,6,0x9a9c98); }
  const m=g.build(P.floorMat({depthWrite:false}),G.f0); m.renderOrder=18; m.frustumCulled=false; const cp=new T.Vector3(); m.onBeforeRender=(r,s,cam)=>{ if(!G.deep) return; cam.getWorldPosition(cp); if(shops&&shops.update){ const n=performance.now(); shops.update(Math.min(.1,(n-(shops.t0||n))/1000),cp,AL.sim); shops.t0=n; } const inX=cp.x>con.x0-10&&cp.x<con.x1+10, far=Math.hypot(Math.max(con.x0-cp.x,0,cp.x-con.x1),cp.y,Math.max(-204-cp.z,0,cp.z+36)); G.fine.visible=far<(AL.world.mode==='roof'?70:170); isl.forEach((o,j)=>{ if(o.g0) o.g0.visible=AL.world.mode==='ground'||(cp.y<9&&Math.hypot(Math.max(Math.abs(cp.x-L.ISL[j].ox)-96,0),Math.max(Math.abs(cp.z-259)-30,0))<150); }); G.deep.visible=AL.world.mode==='ground'||!(far>230||(inX&&cp.y>7.5&&cp.z<-31&&cp.z>-203)); }; }
// slab edge and structure
b1.box('solid',CR,con.x1-con.x0+.4,.42,.3,(con.x0+con.x1)/2,4.14,-35.9); b1.box('metal',OR,con.x1-con.x0+.4,.07,.32,(con.x0+con.x1)/2,4.33,-35.9); for(const x of [con.x0,con.x1]) b1.box('solid',CR,.3,.42,34,x,4.14,-53);
for(const [a,b] of [[con.x0,hh.x0],[hh.x1,con.x1]]) b1.box('solid',CR,b-a,.42,.3,(a+b)/2,4.14,-70); for(const x of [hh.x0,hh.x1]) b1.box('solid',CR,.3,.42,134,x,4.14,-137); b1.box('solid',CR,200,.42,.3,H,4.14,-204);
for(let x=-104;x<510;x+=20) for(const z of [-44,-62]) b1.box('glow',0xfff0d2,6,.04,.4,x,4.0,z); for(let x=108;x<298;x+=15) for(const z of [-88,-104,-122,-138,-178,-194]) b1.box('glow',0xfff0d2,.5,.04,6,x,4.0,z);

/* ================================================================ CONCOURSE */
/* south curtain wall, low part; gates have their door */
const mull=(b,x0,x1,y0,h,z,step=2.75)=>{ const n=Math.max(1,Math.round((x1-x0)/step)); for(let i=0;i<=n;i++) b.box('metal',FR,i%4?.08:.2,h,i%4?.12:.28,x0+(x1-x0)*i/n,y0+h/2,z); b.box('metal',FR,x1-x0,.1,.16,(x0+x1)/2,y0+h,z); b.box('metal',FR,x1-x0,.12,.18,(x0+x1)/2,y0+.06,z); b.box('glass',GL,x1-x0,h,.03,(x0+x1)/2,y0+h/2,z); };
{ let x=con.x0; for(let g=0;g<=L.NA;g++){ const d=g<L.NA?L.gateDoor(g).x:con.x1+1.3; mull(b1,x,d-1.3,F1,3.3,-36.05); x=d+1.3; } }
for(const [x,s] of [[con.x0,1],[con.x1,-1]]){ b1.box('glass',GL,.03,3.3,34,x,F1+1.65,-53); for(let z=-70;z<=-36;z+=3.4) b1.box('metal',FR,.12,3.3,.1,x,F1+1.65,z); b1.box('metal',FR,.16,.1,34,x,F1+3.3,-53); P.plant(b1,x+s*1.2,F1,-52,2.6,1); P.plant(b1,x+s*1.2,F1,-55,2.2,0); }
const HUE=[0x2f8f93,0xe06a2c,0x3b5a92,0xd9a233];
const HW=L.over[0].hw, inHall=(x,m=0)=>Math.abs(x-H)<HW+m;   // the air train hall takes the place of the roof here
for(let g=0;g<L.NG;g++) inFrame(L.frOf(g).k,BX(g),b=>{ const gx=L.gx(g),hc=HUE[g%4],dr=L.gateDoor(g);
  // seats
  L.holdZ.forEach((z,r)=>{ const yaw=r%2?PI:0; L.seatX.forEach((o,k)=>P.gateSeat(b,gx+o,F1,z,yaw,(k+r*5)%11===4?OR:hc,k!==8&&k!==17)); P.beam(b,gx-15.7,gx-9.3,F1,z); P.beam(b,gx-7.0,gx-.65,F1,z); });
  for(const zc of [-47.7,-42.7]) for(const [a,e] of [[-15.6,-9.4],[-6.95,-.7]]){ b.std('inner',WD,e-a,.62,.24,gx+(a+e)/2,F1,zc); b.box('gloss',CR,e-a+.06,.04,.32,gx+(a+e)/2,F1+.64,zc); for(let x=a+.7;x<e;x+=1.6){ b.box('glow',0x7fe0ea,.1,.05,.1,gx+x,F1+.69,zc); b.std('gloss',0x20262a,.18,.09,.12,gx+x+.2,F1+.66,zc); } b.std('inner',CR,.6,.2,.26,gx+(a+e)/2,F1+.66,zc); for(let i=-1;i<2;i++) b.add('inner',P.leaf,[0x5f9a48,0x3f7a3c,0x79ad52][i+1],M(gx+(a+e)/2+i*.2,F1+1.0,zc,0,i,0,.17,.24,.15)); }
  // podium, scanner posts, screen wall
  const d=L.gateDesk(g); b.at(M(d.x,F1,d.z),()=>{ b.rbox('inner',CR,2.7,1.08,.62,0,.54,0,.06); b.box('gloss',hc,2.72,.2,.64,0,.86,0); b.box('gloss',NV,2.86,.05,.76,0,1.1,0); b.box('glow',0xffd9a0,2.5,.03,.02,0,.7,-.32); for(const s of [-.65,.65]) P.till(b,s,1.12,.1,PI); b.sign('gate'+g,.5,.5,0,.42,-.325,PI); });
  for(const s of [-.62,.62]){ b.rbox('gloss',FR,.24,1.02,.5,gx+10+s,F1+.51,-38.9,.05); b.box('glow',0x54e07a,.16,.03,.3,gx+10+s,F1+1.035,-38.95); } 
  b.box('inner',WD,6.4,2.9,.14,gx+7.4,F1+1.45,-36.42); b.box('inner',hc,.5,2.9,.16,gx+4.5,F1+1.45,-36.43); screen(b,S1,'g'+g,3,1.5,gx+6.6,F1+1.95,-36.55,PI); b.sign('gate'+g,1.3,1.3,gx+9.4,F1+1.95,-36.5,PI);
  for(const [x,z] of [[9.1,-41],[9.1,-43],[9.1,-45],[9.1,-47],[10.9,-41],[10.9,-43],[10.9,-45],[10.9,-47]]) P.post(b,gx+x,F1,z); for(const x of [9.1,10.9]) P.belt(b,gx+x,-41,gx+x,-47,F1,hc);
  // door to the bridge
  b.at(M(dr.x,F1,-36.05),()=>{ for(const s of [-1,1]) b.box('gloss',OR,.18,2.7,.5,s*1.3,1.35,0); b.box('gloss',OR,2.78,.35,.5,0,2.85,0); b.sign('gate'+g,.34,.34,0,2.86,-.26,PI); b.sign('gate'+g,.34,.34,0,2.86,.26); for(const s of [-1,1]) b.box('glass',GL,.9,2.6,.03,s*1.75,1.3,-.5,0,s*1.3); });
  // flag sign at the promenade
  b.std('imetal',DK,.09,3.55,.09,gx-.15,F1,-49.0); b.rbox('gloss',0x20282e,2.5,1.05,.2,gx-1.45,F1+3.0,-49.0,.05); for(const [z,ry] of [[-.11,PI],[.11,0]]){ b.sign('gate'+g,.92,.92,gx-1.45+(ry?.72:-.72),F1+3.0,-49.0+z,ry); S1.add(1.45,.725,gx-1.45+(ry?-.46:.46),F1+3.0,-49.0+z,ry,0,uvOf('g'+g)); }
  // open end of the holdroom: a different idea at every gate
  { const x=gx+19.5, last=g===L.NA-1, k=g%5; b.at(M(x,F1,-44),()=>{
    if(k===0){ b.std('inner',WD,6.4,1.02,.7,0,0,-.6); b.box('gloss',CR,6.6,.06,1.3,0,1.05,-.6); for(let i=0;i<7;i++) for(const s of [-1,1]){ b.cyl('gloss',hc,.19,.06,-2.8+i*.93,.72,-.6+s*1.05,0,0,10); b.cyl('imetal',DK,.03,.7,-2.8+i*.93,.35,-.6+s*1.05,0,0,5); b.cyl('imetal',DK,.18,.02,-2.8+i*.93,.02,-.6+s*1.05,0,0,8); } for(let i=0;i<4;i++){ b.cyl('imetal',0xc9d1d4,.02,.4,-2.4+i*1.6,1.28,-.6,0,0,5); b.cyl('glow',0xffe0a8,.13,.14,-2.4+i*1.6,1.5,-.6,0,0,10,.5); } P.planter(b,0,0,3,5,.9,g); }
    else if(k===1){ b.quad('inner',0x3fa7a0,-4,-4,4,3.4,.008); b.quad('inner',0xf6d04a,-3.2,-3.2,3.2,2.6,.012); b.add('gloss',AL.rbox(1.3,1.2,4.6,.5,2),CR,M(0,1.1,0)); b.box('gloss',NV,4.8,.14,1.1,0,1,.2); b.box('gloss',OR,1.8,.12,.6,0,1.35,2.1); b.box('gloss',OR,.14,1.1,.9,0,1.9,2.0,-.35); for(const s of [-1,1]){ b.cyl('gloss',OR,.24,.7,s*1.5,.78,0,PI/2,0,10); b.box('gloss',0x20303c,.02,.24,1.8,s*.655,1.3,-.4); } for(let i=0;i<5;i++) b.std('inner',HUE[i%4],.7,.42,.7,-3+i*1.45,.01,-2.9,i*.4); b.add('gloss',new T.BoxGeometry(.9,.06,2.6),0xe0483a,M(-3,.75,.8,.55)); b.std('gloss',HUE[2],.9,1.4,.7,-3,0,-.6); }
    else if(k===2){ const r=[0xf4efe4,WD]; for(let i=0;i<14;i++){ const a=i/14*TAU; b.box('inner',r[i%2],1.05,.45,.5,2.35*Math.sin(a),.225,2.35*Math.cos(a)*.95-.3,0,a); } b.cyl('inner',CR,1.75,.6,0,.3,-.3,0,0,20); b.cyl('inner',0x4a3728,1.65,.02,0,.61,-.3,0,0,20); P.plant(b,0,.25,-.3,3.6,1); for(let i=0;i<9;i++){ const a=i*2.4,q=.7+.7*((i*37%10)/10); b.add('inner',P.leaf,[0x5f9a48,0x3f7a3c,0x79ad52][i%3],M(q*Math.cos(a),.75,-.3+q*Math.sin(a),0,i,0,.36,.34,.36)); } }
    else if(k===3){ for(let i=0;i<3;i++) P.vending(b,-2.2+i*1.1,0,3.6,0,[0xe2543d,0x2f6f8f,0x2d6a4f][i]); for(const s of [-1,1]) for(let i=0;i<3;i++) P.arm(b,-2.4+i*2.1,0,-1+s*1.25,s>0?0:PI,i%2?hc:CR); for(let i=0;i<3;i++) P.table(b,-1.4+i*2.1-.0,0,-1,.36,WD,.42); P.plant(b,3.9,0,3.2,2,0); }
    else { b.cyl('inner',CR,2.3,.35,0,.17,-.2,0,0,24); b.cyl('glow',0x9fe7ef,2.32,.05,0,.33,-.2,0,0,24); for(let i=0;i<13;i++){ const a=i/13*TAU*1.4,y=.8+i*.2,q=1.5-i*.08; b.at(M(q*Math.cos(a),y,-.2+q*Math.sin(a),0,-a,.25),()=>{ b.box('gloss',[OR,CR,TL,MU][i%4],.12,.09,.55); b.box('gloss',[OR,CR,TL,MU][i%4],.95,.02,.17); }); b.bar('imetal',0xaab4b8,.012,[q*Math.cos(a),.35,-.2+q*Math.sin(a)],[q*Math.cos(a),y,-.2+q*Math.sin(a)],4); } } });
    P.bin(b,gx+13,F1,-39.7+.0); if(!last) P.plant(b,gx+26.6,F1,-39.6,2.1,g%2); if(k!==3) P.vending(b,gx+15.2,F1,-36.8,0,[0xe2543d,0x2f6f8f,0x2d6a4f][g%3]); P.fountain(b,gx+17.4,F1,-36.6,PI); b.sign('ad'+g%4,3.6,1.8,gx+21.5,F1+1.7,-36.42,PI); b.box('gloss',DK,3.8,2,.08,gx+21.5,F1+1.7,-36.36); }
  P.plant(b,gx+3.2,F1,-37.4,1.7,(g+1)%2);
});
/* promenade: planters, benches, totems in the strip z -53..-50, away from the tram escalators and platforms */
const tramZone=x=>L.tram.stops.some(s=>x>s-17&&x<s+29);
for(let x=con.x0+6;x<con.x1-4;x+=11){ if(tramZone(x)) continue; const k=Math.round((x-con.x0)/11)%4; if(k===0) P.planter(b1,x,F1,-51.6,3.4,1,Math.round(x)); else if(k===1){ P.bench(b1,x-1.2,F1,-51.6,2.2,0); P.bench(b1,x+1.2,F1,-51.6,2.2,PI); } else if(k===2){ P.plant(b1,x,F1,-51.6,2.6,1); P.plant(b1,x+1.1,F1,-51.4,1.3,0); P.bin(b1,x-1.6,F1,-51.6); } else { b1.std('imetal',DK,.12,3.5,.12,x,F1,-51.6); board(b1,'dep','f1',2.4,1.2,x,F1+2.75,-51.6); sgn(b1,x<H?'wGatesE':'wGatesW',2.4,x,F1+1.9,-51.6,PI,x<H?'wGatesW':'wGatesE'); } }

/* ================================================================ SHOPS AND SERVICES */
const PAL={books:[0xb03a2c,0x2f6f8f,0xe0a63a,0x2d6a4f,0xf4efe4,0x4a2f5e,0xd98a6b],shop:[0xf2742b,0x33a5c8,0xf6d04a,0xe2543d,0x79ad52,0xf4efe4,0xc0486a]};
const shops=AL.buildShops(); G.f1.add(shops.f1); if(shops.roof) G.roof.add(shops.roof);   // shops.js
/* what a walking player bumps into inside the shops of concourse A (never drawn) */
{ const b=new W.Batch(),y=F1; for(const u of L.units){ if(u.fr) continue; const l=u.x-u.w/2,r=u.x+u.w/2,k=u.kind,d=shops.doors[u.id]||[u.x-1,u.x+1],p=L.unitPlan(u); for(const x of [l+.06,r-.06]) b.std('inner',0,.14,3,8,x,y,-62); b.std('inner',0,u.w,3,.2,u.x,y,-66); if(d[0]-l>.2) b.std('glass',0,d[0]-l,3,.14,(l+d[0])/2,y,-58.05); if(r-d[1]>.2) b.std('glass',0,r-d[1],3,.14,(r+d[1])/2,y,-58.05);
    if(k==='food'||k==='coffee'||k==='bar') b.std('inner',0,3.8,1.1,.7,r-2.2,y,-63.55); else if(k==='toilet'){ b.std('inner',0,u.w,3,1.7,u.x,y,-65.15); for(const q of p.sinks) b.std('inner',0,.9,.9,.5,q[0],y,-59.4); } else if(p.till&&k!=='lounge'&&k!=='kids'){ b.std('inner',0,2.3,1.1,.6,r-1.45,y,-64.6); b.std('inner',0,.45,2,6,l+.25,y,-61.5); b.std('inner',0,u.w-3,2,.5,l+(u.w-3)/2,y,-65.7); if(p.gondola) b.std('inner',0,p.gondola.w,1.3,2.8,p.gondola.x,y,-61.3); }
    for(const [x,z] of p.tables) b.std('inner',0,.6,.75,.6,x,y,z); }
  for(const n of L.nooks){ if(n.fr) continue; if(n.w<2){ b.std('inner',0,n.w,3,8,n.x,y,-62); continue; } b.std('inner',0,n.w,3,5.1,n.x,y,-63.45); for(const s of [-1,1]) b.std('inner',0,.12,3,2.9,n.x+s*(n.w/2-.05),y,-59.45); if(n.t==='art') b.std('inner',0,1.8,1,1.8,n.x,y,-59.45); if(n.t==='vending'||n.t==='cash') b.std('inner',0,4.1,2,.85,n.x-.2,y,-60.45); if(n.t==='plant') b.std('inner',0,n.w-.5,.6,1.1,n.x,y,-60.25); }
  if(AL.solid) AL.solid(b.list); }
{ const b=b1; for(const s of [-1,1]) for(let i=0;i<20;i++){ const x=s<0?con.x0+6+i*10.2:hh.x1+6+i*10.2; if(x>con.x1-3||(x>hh.x0-3&&x<hh.x1+3)) continue; if(i%3===0) for(let q=0;q<4;q++) b.std('inner',q%2?0xc9a06a:0xb98553,.7,.5+.2*(q%3),.6,x+q*.8,F1,-69.2+.1*(q%2)); else if(i%3===1) for(let q=0;q<3;q++) b.std('imetal',0x8fa3ad,.9,1.7,.6,x+q*1.1,F1,-69.3); } }   // service corridor behind the shops
for(const [e,xw,x2] of [[0,143.4,150.6],[1,245.4,252.6]]){ const x=(xw+x2)/2; sgn(b1,'wExit',3.6,x,F1+3.05,-58.1,0,'wOne'); for(const q of [xw+.1,x2-.1]) b1.std('inner',0xe6dcc8,.2,3,11.8,q,F1,-64); b1.std('imetal',DK,.1,2.9,.1,xw+.4,F1,-58.1); b1.std('imetal',DK,.1,2.9,.1,x2-.4,F1,-58.1); b1.sign('ad'+e,4.4,2.2,xw+.22,F1+1.6,-63.5,PI/2); b1.sign('ad'+(e+2),4.4,2.2,x2-.22,F1+1.6,-63.5,-PI/2); }
/* central plaza between the duty free shops */
{ const y=F1; for(const s of [-1,1]){ P.planter(b1,H+s*25,y,-66,6,1.6,3+s); P.plant(b1,H+s*28.6,y,-62,3.2,1); P.bench(b1,H+s*25,y,-64.4,2.4,0); P.bench(b1,H+s*25,y,-67.6,2.4,PI); } board(b1,'dep','f1',5,2.5,H-24,y+3.0,-69.4,0,false); board(b1,'dep','f1',5,2.5,H+24,y+3.0,-69.4,0,false); b1.std('inner',WD,5.6,4.6,.12,H-24,y,-69.55); b1.std('inner',WD,5.6,4.6,.12,H+24,y,-69.55); sgn(b1,'wGatesW',3.6,H-9,y+3.2,-69.6,0,'wOne',2.95); sgn(b1,'wGatesE',3.6,H+9,y+3.2,-69.6,0,'wOne',2.95);
  // information desk
  const ix=H-15.5; b1.at(M(ix,y,-65.5),()=>{ for(let i=0;i<12;i++){ if(i===0) continue; const a=i/12*TAU; b1.std('inner',i%2?NV:0x24375c,1.0,1.02,.4,1.75*Math.sin(a),0,-1.75*Math.cos(a),-a); } b1.add('gloss',new T.RingGeometry(1.45,2.1,28),CR,M(0,1.05,0,-PI/2)); b1.std('imetal',DK,.14,3.2,.14,0,0,0); }); sgn(b1,'wInfo',1.9,ix,y+3.0,-65.4,0,true); }

/* ================================================================ TRAM */
{ const t=L.tram,b=b2; b.box('gloss',CR,t.x1-t.x0+16,.75,1.0,(t.x0+t.x1)/2,F2-1.0,t.z); b.box('gloss',OR,t.x1-t.x0+16,.09,1.03,(t.x0+t.x1)/2,F2-.72,t.z); for(const s of [-1,1]) b.box('imetal',0x8b9396,t.x1-t.x0+16,.12,.12,(t.x0+t.x1)/2,F2-.57,t.z+s*.38); b.box('glow',0xffe9c4,t.x1-t.x0+16,.04,.3,(t.x0+t.x1)/2,F2-1.39,t.z);
  for(let x=t.x0-2;x<=t.x1+4;x+=22){ b.cyl('gloss',CR,.3,F2-1.4-F1,x,(F2-1.4+F1)/2,t.z,0,0,14); b.cyl('gloss',CR,.75,.5,x,F2-1.6,t.z,PI,0,14,.4); b.cyl('gloss',OR,.33,.12,x,F1+.3,t.z,0,0,14); }
  for(const x of [t.x0-8,t.x1+8]){ b.box('gloss',NV,.8,1.2,1.6,x,F2-.7,t.z); b.box('glow',0xff5a3c,.05,.12,.6,x+(x<0?.42:-.42),F2-.3,t.z); }
  t.stops.forEach((s,k)=>{ const z0=-53.85,z1=-50.55,zm=(z0+z1)/2,x0=s-15,x1=s+15.4; b.box('gloss',CR,x1-x0,.3,z1-z0,(x0+x1)/2,F2-.16,zm); b.box('inner',0xd9d0bd,x1-x0,.02,z1-z0-.04,(x0+x1)/2,F2,zm); b.box('gloss',0xf2c21c,30,.024,.14,s,F2+.002,z0+.42); b.box('gloss',TL,30,.024,.5,s,F2,z0+1.6); b.box('glow',0xffe9c4,x1-x0-1,.03,.25,(x0+x1)/2,F2-.33,zm);
    for(const x of [s-13,s-4.5,s+4.5,s+13]) b.cyl('gloss',CR,.22,F2-.3-F1,x,(F2-.3+F1)/2,-50.85,0,0,12);
    // platform screen doors: openings at the tram's doors, half height so that one can look in
    for(let i=0;i<10;i++){ const x=s-13.5+i*3; b.box('glass',GL,1.5,1.25,.04,x,F2+.65,z0+.1); b.box('imetal',FR,1.5,.07,.1,x,F2+1.28,z0+.1); for(const q of [-1,1]) b.box('imetal',FR,.09,1.35,.12,x+q*.75,F2+.67,z0+.1); b.box('glow',0x6fe0a0,.12,.05,.13,x+.75,F2+1.33,z0+.1); }
    // south balustrade, west end
    b.box('glass',GL,30,1.0,.03,s,F2+.55,z1-.06); b.box('imetal',FR,30,.06,.07,s,F2+1.08,z1-.06); for(let x=s-15;x<=s+15;x+=3) b.box('imetal',FR,.05,1.05,.05,x,F2+.54,z1-.06); b.box('glass',GL,.03,1,z1-z0-.6,x0+.05,F2+.55,zm+.2); b.box('imetal',FR,.07,.06,z1-z0-.6,x0+.05,F2+1.08,zm+.2);
    for(const q of [-8,0,8]) P.bench(b,s+q,F2,z1-.55,1.8,0); for(const q of [-11.5,11.2]) P.plant(b,s+q,F2,z1-.5,1.2,0);
    const nm=['stW','stC','stE'][k]; for(const q of [-6,6]) sgn(b,nm,2.6,s+q,F2+2.3,zm,PI,true,2.0); board(b,'dep','f2',1.7,.85,s,F2+2.15,z1-.3,PI); b.std('imetal',DK,.08,1.75,.08,s,F2,z1-.26);
    const st=L.tramStair(k); P.esc(b,B2,[st.x,F1,st.z],[st.topX,F2,st.z],[[.6,-1],[-.6,1]],.92,{}); sgn(b,'wTram',2.8,st.x+1.3,F1+2.75,st.z,PI/2,true); b.std('imetal',DK,.1,2.6,.1,st.x+1.3,F1,st.z-1.6); });
}

/* ================================================================ HEAD HOUSE F1 */
{ const b=b1,y=F1,z0=hh.z0;
  // north front with doors, sides
  { let x=hh.x0; for(const d of [...L.doors1,hh.x1+2.2]){ mull(b,x,d-2.2,y,3.3,z0,2.6); x=d+2.2; } for(const d of L.doors1){ for(const s of [-1,1]){ b.box('gloss',OR,.2,2.9,.4,d+s*2.2,y+1.45,z0); b.box('glass',GL,1.2,2.6,.03,d+s*1.55,y+1.35,z0-.12); b.box('imetal',FR,.06,2.6,.06,d+s*.95,y+1.35,z0-.12); } b.box('gloss',OR,4.6,.4,.42,d,y+3.05,z0); sgn(b,d===H?'wTrain':'wChk',2.9,d,y+3.05,z0+.24,0); sgn(b,d===H?'wTrain':'wChk',2.9,d,y+3.05,z0-.24,PI); } }
  for(const x of [hh.x0,hh.x1]){ b.box('glass',GL,.03,3.3,134,x,y+1.65,-137); for(let z=-204;z<=-70;z+=3.1) b.box('metal',FR,.14,3.3,.09,x,y+1.65,z); b.box('metal',FR,.18,.1,134,x,y+3.3,-137); }
  // wall towards the concourse behind the shops, and between land side and air side
  for(const s of [-1,1]){ b.std('inner',0xefe6d5,45,3.1,.18,H+s*77.5,y,-70.6); b.std('inner',0xefe6d5,58.6,3.1,.18,H+s*70.7,y,-116); b.box('inner',TL,58.6,.25,.2,H+s*70.7,y+3,-116); b.box('glass',GL,.04,2.3,17,H+s*41.4,y+1.2,-107.5); for(let z=-116;z<=-99;z+=3.4) b.std('imetal',FR,.08,2.4,.08,H+s*41.4,y,z); b.box('imetal',FR,.1,.06,17,H+s*41.4,y+2.38,-107.5); 
    b.sign('ad'+(s>0?1:2),8,4*.7,H+s*60,y+1.6,-116.1,PI); b.sign('ad'+(s>0?3:0),8,4*.7,H+s*80,y+1.6,-116.1,PI); b.std('inner',0xefe6d5,58.6,3.1,.18,H+s*70.7,y,-99); }
  // check-in: islands of four desks per airline colour
  const air=i=>{ const d=AL.sim&&AL.sim.desks&&AL.sim.desks[i]; return d&&d.air!==undefined?d.air:(i%6===1?1:i%6===3?2:i%6===5?3:i<8?0:4+(i%2)); }, AC=[0xf2742b,0x1f9a94,0x4a2f8e,0xf0b62c,0x2f5d42,0x3558c4];
  for(const s of [-1,1]){ const xc=H+s*78.6; b.std('inner',CR,40,2.9,.16,xc,y,-175.55); b.box('inner',NV,40,.5,.2,xc,y+2.75,-175.56); sgn(b,'wChk',4.4,xc,y+2.75,-175.72,PI); b.box('glow',0xffe2ae,39,.05,.05,xc,y+2.42,-175.68);
    b.std('imetal',0xaab4b8,38,.52,1.06,xc,y,-176.4); for(const q of [-.55,.55]) b.box('imetal',FR,38,.12,.06,xc,y+.68,-176.4+q); }
  B1.ribbon(L.belts.colW,.98,SL('colW')); B1.ribbon(L.belts.colE,.98,SL('colE'));
  for(const d of L.desks){ const c=AC[air(d.id)],x=d.x; b.rbox('inner',CR,1.45,1.06,.62,x-.45,y+.53,-179,.05); b.box('gloss',c,1.47,.22,.64,x-.45,y+.8,-179); b.box('gloss',0x2b3640,1.55,.05,.72,x-.45,y+1.08,-179); P.till(b,x-.6,y+1.1,-178.9,PI); b.std('gloss',0x2b3640,.3,.14,.24,x-.1,y+1.1,-178.95);
    b.std('imetal',0x8b9396,.86,.4,1.5,x+1.1,y,-179.5); b.box('glow',0xff6a4a,.02,.1,.24,x+.6,y+.8,-179.6); b.std('imetal',DK,.06,.75,.06,x+.62,y,-179.6); for(const q of [-.44,.44]) b.box('imetal',FR,.05,.18,2.4,x+1.1+q,y+.5,-178.9);
    B1.ribbon([[x+1.1,y+.42,-180.2],[x+1.1,y+.45,-178.4],[x+1.1,y+.655,-177.7],[x+1.1,y+.655,-176.95]],.8,SL('scale')); 
    b.box('inner',c,1.9,.12,.05,x-.2,y+1.5,-175.68); screen(b,S1,'d'+d.id,1.7,.85,x-.1,y+1.98,-175.72,PI); }
  for(const s of [-1,1]) for(let k=0;k<3;k++){ const x=H+s*(65+k*11.6); for(const q of [-1,1]){ P.post(b,x+q*2.2+1.6,y,-185.8); } }
  // kiosks
  L.kiosks.forEach(k=>b.at(M(k.x,y,k.z,0,k.yaw),()=>{ b.std('gloss',CR,.62,1.0,.36,0,0,0); b.box('gloss',OR,.64,.12,.38,0,.55,0); b.box('gloss',0x20262a,.56,.42,.05,0,1.25,.02,.3); b.std('gloss',CR,.16,.22,.12,0,1.0,.05); })); L.kiosks.forEach(k=>{ const s=k.yaw?1:-1; S1.add(.48,.34,k.x,y+1.26,k.z+s*.02,k.yaw?0:PI,-.3,uvOf('kiosk')); });
  // serpentine: belts between the rows, a gap at alternating ends
  { const q=L.secQ,rows=7,p=1.6; for(let r=-1;r<rows;r++){ const z=q.z1-.8-1.6*r; let a=q.x0-1,e=q.x1+1; if(r===-1) e=q.x1-1.1; else if(r===rows-1) a=q.x0+1.1; else if(r%2===0) a=q.x0+1.1; else e=q.x1-1.1; if(r===-1) a=q.x0-1; const n=Math.round((e-a)/2.6); for(let i=0;i<=n;i++) P.post(b,a+(e-a)*i/n,y,z); P.belt(b,a,z,e,z,y,r%2?NV:TL); } for(const x of [q.x0-1,q.x1+1]){ const n=7; for(let i=0;i<=n;i++){ const z=q.z1+.8-1.6*i; if(i<n) P.belt(b,x,z,x,z-1.6,y,NV); } } }
  // document check
  for(const d of L.docs){ b.rbox('inner',NV,.8,1.1,.55,d.x+.1,y+.55,d.z-.1,.05); b.box('gloss',OR,.84,.06,.6,d.x+.1,y+1.12,d.z-.1); b.box('glow',0x7fe0ea,.24,.16,.02,d.x-.1,y+1.28,d.z-.1,-.3,-PI/2); b.std('imetal',DK,.05,2.2,.05,d.x+.45,y,d.z+.1); }
  sgn(b,'wSec',6,H,y+3.15,-123.4,PI,'wOne',2.75);
  // security lanes
  L.lanes.forEach((l,k)=>{ const x=l.x+1.5,c=k===L.lanes.length-1?OR:TL; for(const [a,e] of [[-115.6,-109.6],[-105.9,-99.7]]){ B1.ribbon([[x,y+.8,a],[x,y+.8,e]],.82,SL('roll'),3); for(const s of [-1,1]) b.box('imetal',FR,.08,.16,e-a,x+s*.46,y+.78,(a+e)/2); b.std('inner',0xdde3e4,.7,.7,e-a-.6,x,y,(a+e)/2); b.box('gloss',c,.72,.1,e-a-.6,x,y+.6,(a+e)/2); }
    for(let i=0;i<4;i++) b.box('gloss',0x8fa3ad,.52,.12,.62,x+.02,y+.87,-115+i*1.55); for(let i=0;i<3;i++) b.box('gloss',0x8fa3ad,.52,.12,.62,x-.02,y+.87,-104.7+i*1.7); for(let i=0;i<6;i++) b.box('gloss',0x8fa3ad,.5,.05,.6,x+.95,y+.3+i*.06,-114.6);
    b.rbox('inner',0xf4f6f5,1.35,1.75,3.6,x,y+.95,-107.75,.12); b.box('gloss',NV,1.38,.35,3.4,x,y+1.35,-107.75); b.box('gloss',0x101416,.8,.55,3.75,x,y+1.0,-107.75); b.cyl('glow',0x54e07a,.05,.16,x+.5,y+1.9,-106.3,0,0,8); 
    b.std('inner',CR,.5,.95,1.2,x+1.7,y,-107.6); screen(b,S1,'xray',.7,.5,x+1.62,y+1.35,-107.6,PI/2); P.chair(b,x+2.5,y,-107.6,PI/2,NV);
    const bx=l.x-1; for(const s of [-1,1]){ b.add('glass',new T.CylinderGeometry(.92,.92,2.1,10,1,true,s>0?PI*.22:PI*1.22,PI*.56),GL,M(bx,y+1.1,-107.5)); for(const q of [.22,.78]) b.cyl('imetal',FR,.05,2.2,bx+.92*Math.sin(PI*(q+(s>0?0:1))),y+1.1,-107.5+.92*Math.cos(PI*(q+(s>0?0:1))),0,0,6); } b.cyl('gloss',c,1.0,.14,bx,y+2.25,-107.5,0,0,18); b.cyl('gloss',0xb9c4c8,.95,.02,bx,y+.012,-107.5,0,0,18); b.box('glow',0x7fe0ea,.1,.03,.5,bx,y+2.17,-107.5);
    b.std('imetal',DK,.08,2.7,.08,x+.75,y,-115.9); screen(b,S1,'l'+k,1.3,.65,x+.05,y+2.45,-115.95,PI); P.bench(b,l.x-3.3,y,-101.6,2,PI/2); if(k<7) for(const [a,e] of [[-115,-100]]){ b.box('glass',GL,.03,1.2,e-a,l.x+4.7,y+.7,(a+e)/2); b.box('imetal',FR,.07,.06,e-a,l.x+4.7,y+1.32,(a+e)/2); for(let z=a;z<=e;z+=3) b.std('imetal',FR,.06,1.3,.06,l.x+4.7,y,z); } });
  // glass rails round the floor openings
  const rail=(x0,z0,x1,z1)=>{ const l=Math.hypot(x1-x0,z1-z0); b.beam('glass',GL,.03,.95,[x0,y+.52,z0],[x1,y+.52,z1]); b.beam('imetal',FR,.07,.06,[x0,y+1.03,z0],[x1,y+1.03,z1]); };
  for(const x of L.upX){ rail(x-1.45,-197,x-1.45,-186.5); rail(x+1.45,-197,x+1.45,-186.5); rail(x-1.45,-186.5,x+1.45,-186.5); sgn(b,'wOut',3.4,x,y+2.7,-197.6,PI,'wBag',2.5); }
  for(const x of L.exitX){ rail(x-.85,-83.7,x-.85,-72.6); rail(x+.85,-83.7,x+.85,-72.6); rail(x-.85,-83.7,x+.85,-83.7); sgn(b,'wBag',2.8,x,y+2.7,-72.0,0,'wOne',2.5); }
  // departures hall furniture
  for(const [px,pz] of [[-5.2,0],[5.2,0]]) b.std('imetal',DK,.2,6.6,.2,H+px,y,-187.6+pz); board(b,'dep','f1',10,5,H,y+5.0,-187.6); b.box('gloss',NV,10.3,.6,.3,H,y+7.85,-187.6);
  for(const s of [-1,1]){ P.planter(b,H+s*12,y,-202.4,8,1.1,2+s,CR); P.planter(b,H+s*43-s*.5,y,-202.4,7,1.1,5+s,CR); for(let i=0;i<4;i++) P.bench(b,H+s*(70+i*5),y,-201.6,2.4,0); P.plant(b,H+s*96,y,-201.5,3,1); P.plant(b,H+s*50.6,y,-191,2.4,1); board(b,'dep','f1',3,1.5,H+s*50,y+2.7,-200.6,PI); b.std('imetal',DK,.1,1.95,.1,H+s*50,y,-200.6); P.bin(b,H+s*18.6,y,-202.4);
    // trolley park
    for(let i=0;i<7;i++){ const x=H+s*(55.8)+0,z=-202.6+0; b.box('imetal',0xc9d1d4,.6,.05,.7,x+i*.34-1,y+.22,z); b.box('imetal',0xc9d1d4,.6,.6,.04,x+i*.34-1,y+.6,z+.3); b.box('gloss',OR,.62,.06,.06,x+i*.34-1,y+1,z+.36); }
    // land-side café and service desks
    const cx=H+s*88; P.counter(b,cx,y,-193.6,5,0,0x7a4a2e); b.std('inner',WD2,5,2.2,.5,cx,y,-191.7); b.sign('mcoffee',2.4,.9,cx,y+1.7,-191.98,PI); P.till(b,cx-1,y+1.03,-193.6,PI); for(let i=0;i<3;i++){ P.table(b,cx-4+i*3.2,y,-197); for(const q of [-1,1]) P.chair(b,cx-4+i*3.2+q*.62,y,-197,q>0?PI/2:-PI/2,[OR,TL,CR][i]); } }
  // offices behind check-in
  for(const s of [-1,1]) for(let i=0;i<6;i++){ const x=H+s*(47+i*9.4)+s*4; if(i) b.std('inner',0xefe6d5,.12,2.6,16.4,x-s*4.7,y,-107.6); if(i<5) for(const z of [-112,-106,-101]){ b.std('inner',WD,1.9,.74,.8,x,y,z); b.box('gloss',0x20262a,.6,.36,.04,x-.3,y+1.0,z); b.box('glow',0x74c8dd,.54,.3,.01,x-.3,y+1.0,z+.025); P.chair(b,x,y,z+.9,0,[OR,TL,NV][i%3]); } P.plant(b,x+1.6,y,-114.8,1.5,i%2); P.shelf(b,x-1.5,y,-115.5,2.2,0,[0x3b5a92,0xd9a233,0xe06a2c,0xf4efe4],rnd,{h:1.8,levels:4,lit:false}); }
}
/* belt slots: the simulation says which run; default on */
function SL(k){ const s=SL.m||(SL.m={}); if(!(k in s)) s[k]=W.beltSlot(); return s[k]; }

/* ================================================================ ESCALATORS F0-F1 */
for(const x of L.upX) P.esc(b0,B0,[x,0,-186],[x,F1,-197],[[.62,-1],[-.62,1]],.98);                                    // sideways axis is mirrored for a run towards -z
for(const x of L.exitX) P.esc(b0,B0,[x,0,-84],[x,F1,-72.5],[[0,-1]],1.1);

/* ================================================================ BAGGAGE CLAIM F0 */
{ const b=b0,y=0,z0=-204;
  { let x=hh.x0; for(const d of [...L.doors0,hh.x1+2.2]){ mull(b,x,d-2.2,0,3.3,z0,2.6); x=d+2.2; } for(const d of L.doors0){ for(const s of [-1,1]){ b.box('gloss',TL,.2,2.9,.4,d+s*2.2,1.45,z0); b.box('glass',GL,1.2,2.6,.03,d+s*1.55,1.35,z0-.12); } b.box('gloss',TL,4.6,.4,.42,d,3.05,z0); sgn(b,'wOut',3.0,d,3.05,z0+.24,0); sgn(b,'wBag',3.0,d,3.05,z0-.24,PI); } }
  for(const x of [hh.x0,hh.x1]) b.std('inner',0xefe6d5,.2,3.2,168,x,0,-120);
  // wall to the baggage hall with openings for the escalators and the check-in belts
  { const cut=[[H-57,H-55],[H-52.2,H-49.8],[H+49.8,H+52.2],[H+55,H+57]]; let x=hh.x0; for(const [a,e] of [...cut,[hh.x1,hh.x1]]){ if(a-x>.1){ b.std('inner',0xf1e9da,a-x,3,.2,(a+x)/2,0,-82); b.box('inner',TL,a-x,.3,.24,(a+x)/2,2.85,-82); } x=e; } for(const s of [-1,1]) for(const q of [-1.2,1.2]) { b.box('glass',GL,.03,2.5,11.2,H+s*51+q,1.35,-76.6); b.box('gloss',TL,.12,.12,11.4,H+s*51+q,.06,-76.6); b.box('gloss',TL,.12,.1,11.4,H+s*51+q,2.65,-76.6); for(let k=0;k<=4;k++) b.std('gloss',TL,.1,2.7,.1,H+s*51+q,0,-82.2+k*2.8); } }
  const stad=(hx,r,h)=>{ const l=hx, s=new T.Shape(); s.absarc(l,0,r,-PI/2,PI/2,false); s.absarc(-l,0,r,PI/2,PI*1.5,false); const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:14}); g.rotateX(-PI/2); return g; };
  L.car.forEach((c,i)=>{ const l=c.hx-c.hz; b.add('imetal',stad(l,c.hz+.62,.42),0xb4bfc3,M(c.x,0,c.z)); b.add('gloss',stad(l,c.hz+.64,.06),NV,M(c.x,.42,c.z)); b.add('gloss',stad(l,c.hz-.58,.82),0xdfe5e6,M(c.x,0,c.z)); b.add('gloss',stad(l,c.hz-.62,.04),OR,M(c.x,.82,c.z));
    const pts=[]; for(let k=0;k<=72;k++){ const q=L.carAt(c,L.carLen*k/72); pts.push([q.x,.6,q.z]); } B0.ribbon(pts,1.12,SL('car'+i),1,true);
    b.std('imetal',DK,.3,2.9,.3,c.x-4.6,.86,c.z); for(const [ry,q] of [[PI,-1],[0,1]]){ b.sign('car'+(i+1),1.3,1.3,c.x-4.6,3.0,c.z+q*.17,ry); } b.box('gloss',0x20282e,1.5,1.5,.3,c.x-4.6,3.0,c.z); b.std('imetal',DK,.2,1.5,.2,c.x+2.2,.86,c.z); screen(b,S0,'c'+i,3.0,1.5,c.x+2.2,2.9,c.z-.08,PI); screen(b,S0,'c'+i,3.0,1.5,c.x+2.2,2.9,c.z+.08,0); P.planter(b,c.x-1.4,.86,c.z,3,.9,i);
    // trolleys
    for(let k=0;k<6;k++){ const x=c.x+11.8,z=-128.6+k*.34; b.box('imetal',0xc9d1d4,.6,.05,.7,x,.22,z); b.box('imetal',0xc9d1d4,.6,.6,.04,x,.6,z+.3); b.box('gloss',OR,.62,.06,.06,x,1,z+.36); } });
  // customs arch line, meeters' rail, seats, service desks along the sides
  for(const d of L.doors0){ sgn(b,'wCust',3.4,d,2.95,-142,0,'wOne',2.7); }
  for(const s of [-1,1]){ for(let i=0;i<4;i++){ const x=H+s*(33+i*2.7); if(i<2) continue; } for(let r=0;r<2;r++) for(let i=0;i<8;i++) P.gateSeat(b,H+s*(72+i*.72),0,-190-r*1.6,r?PI:0,i%5===2?OR:TL); P.beam(b,H+s*75-3.2,H+s*75+2.6,0,-190); P.beam(b,H+s*75-3.2,H+s*75+2.6,0,-191.6); P.plant(b,H+s*82,0,-190.8,2.4,1); P.plant(b,H+s*69.6,0,-202.6,2.2,1); P.plant(b,H+s*30.6,0,-202.6,2.2,0); P.planter(b,H+s*12,0,-202.6,9,1,s+4); board(b,'arr','f0',4,2,H+s*12,2.9,-146,0); for(const q of [-1.8,1.8]) b.std('imetal',DK,.12,1.9,.12,H+s*12+q,0,-146); board(b,'bag','f0',3.4,1.7,H+s*20,2.5,-85.2,PI); b.std('imetal',DK,.14,1.7,.14,H+s*20,0,-85.2); }
  const desk=(x,z,ry,k,c)=>b.at(M(x,0,z,0,ry),()=>{ P.counter(b,0,0,0,4.6,0,c); P.till(b,-1,1.03,0,PI); P.till(b,1,1.03,0,PI); b.std('inner',CR,5,2.9,.14,0,0,2.0); b.sign(k,3.8,3.8/cells[k].ar,0,2.4,1.92,PI); P.shelf(b,1.6,0,1.7,1.5,PI,PAL.shop,rnd,{h:1.7,levels:4,lit:false}); });
  desk(hh.x0+4,-184,-PI/2,'r1',0x2f7d4f); desk(hh.x0+4,-190,-PI/2,'r2',0xd9482b); desk(hh.x0+4,-196,-PI/2,'r6',0x3558c4); desk(hh.x1-4,-184,PI/2,'r3',NV); desk(hh.x1-4,-190,PI/2,'r4',0x8c6d3f); desk(hh.x1-4,-196,PI/2,'r5',0xc0486a);
  for(let i=0;i<22;i++){ const x=hh.x1-6.4+(i%4)*.5,z=-198.4+Math.floor(i/4)*.8; b.cyl('gloss',0x59707a,.14,.34,x,.17,z,0,0,8); for(let k=0;k<3;k++) b.add('inner',P.leaf,[0xf2a6c0,0xf6d04a,0xe2543d,0xf4f1ea][(i+k)%4],M(x+.07*Math.cos(k*2.1),.5,z+.07*Math.sin(k*2.1),0,k,0,.09,.12,.09)); }
  b.at(M(H,0,-180),()=>{ for(let i=0;i<12;i++){ if(i===6) continue; const a=i/12*TAU; b.std('inner',i%2?NV:0x24375c,1.0,1.02,.4,1.75*Math.sin(a),0,-1.75*Math.cos(a),-a); } b.add('gloss',new T.RingGeometry(1.45,2.1,28),CR,M(0,1.05,0,-PI/2)); b.std('imetal',DK,.14,2.8,.14,0,0,0); sgn(b,'wInfo',1.9,0,2.75,0,0,true); });
  for(let x=108;x<=288;x+=20) if(Math.abs(Math.abs(x-H)-50)>2&&Math.abs(Math.abs(x-H)-10)>1) for(const z of [-110,-134,-146,-168,-182,-198]) b.cyl('inner',CR,.34,4,x,2,z,0,0,14);
}

/* ================================================================ BAGGAGE HALL F0 */
const by=.95;
{ const b=b0;
  // south wall: open bays every 5 m, solid ends
  for(const [a,e] of [[hh.x0,115.5],[280.5,hh.x1]]) b.std('solid',0xd7d8d3,e-a,3.4,.3,(a+e)/2,0,-36.1); for(let x=115.5;x<=280.6;x+=5){ b.std('solid',0xd7d8d3,.4,3.4,.4,x,0,-36.15); b.std('solid',0xf2c21c,.44,1.1,.44,x,0,-36.13); b.std('solid',0x22262a,.45,.25,.45,x,.45,-36.125); } b.box('solid',0xd7d8d3,165.4,.5,.3,H,3.75,-36.1);
  L.bagDoors.forEach((x,i)=>{ b.box('metal',0x9aa5aa,4.5,.42,.42,x,3.3,-36.45); b.box('solid',0x15181b,1,.62,.05,x,3.74,-35.92); b.sign('gate'+Math.min(L.NG-1,Math.round((x-L.chute(0).x)/4.6)),.56,.56,x,3.74,-35.88); }); for(const n of L.inb){ b.box('solid',TL,4.4,.5,.06,n.x,3.74,-35.92); b.sign('car'+(n.id+1),.46,.46,n.x,3.74,-35.88); }
  const conv=(pts,w,slot,o={})=>{ B0.ribbon(pts,w,slot,o.kind||0); for(let i=0;i<pts.length-1;i++){ const p=pts[i],q=pts[i+1],dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l; b.beam('imetal',0x59656c,w*.92,.16,[p[0],p[1]-.12,p[2]],[q[0],q[1]-.12,q[2]]); for(const s of [-1,1]){ const k=s*(w/2+.05); b.beam('imetal',o.c||0xc9d1d4,.07,.26,[p[0]+nx*k,p[1]+.0,p[2]+nz*k],[q[0]+nx*k,q[1]+.0,q[2]+nz*k]); }
      const n=Math.max(1,Math.round(l/3.2)); for(let k=0;k<n;k++){ const t=(k+.5)/n,X=p[0]+dx*t,Z=p[2]+dz*t,Y=p[1]+(q[1]-p[1])*t; if(o.skip&&o.skip(X,Z)) continue; if(Y>2.4){ for(const s of [-1,1]) b.box('imetal',0x8b9396,.05,4.0-Y,.05,X+nx*s*(w/2+.1),(4.0+Y)/2,Z+nz*s*(w/2+.1)); } else for(const s of [-1,1]) b.std('imetal',0x6a757b,.08,Y-.1,.08,X+nx*s*w*.42,0,Z+nz*s*w*.42); } } };
  for(const e of ['W','E']){ const s=e==='W'?-1:1, d=L.belts['drop'+e]; B1.ribbon([d[0],d[1],[d[1][0],4.4,-170.2]],1,SL('drop'+e)); for(const q of [-.55,.55]){ b1.beam('imetal',FR,.06,.3,[H+s*56+q,5.02,-176.9],[H+s*56+q,5.02,-173]); b1.beam('imetal',FR,.06,.3,[H+s*56+q,5.02,-173],[H+s*56+q,4.45,-170.2]); } b1.std('imetal',0xaab4b8,1.0,.55,3.4,H+s*56,F1,-174.6); b1.box('imetal',DK,1.4,1.1,2.2,H+s*56,F1+1.05,-171.6);
    conv([[d[1][0],4.38,-170.1],[d[2][0],3.3,-165],[d[3][0],3.3,-84],[d[4][0],by,-77]],1,SL('drop'+e)); conv(L.belts['eds'+e],1,SL('eds'+e),{skip:(x)=>Math.abs(x-(H+s*42))<3}); conv([[H+s*36,by,-77],[H+s*36,by,-74.2],[H+s*42,by,-73.4]],.8,SL('eds'+e),{kind:3});
    // scanner
    const x=H+s*42; b.rbox('inner',0xf4f6f5,5.4,1.9,2.1,x,1.15,-77,.14); b.box('gloss',NV,5.0,.5,2.14,x,1.5,-77); b.box('gloss',0x101416,5.6,.75,1.1,x,1.3,-77); b.box('glow',0xffd23c,.5,.06,.5,x,2.14,-77); b.box('gloss',0xf2c21c,.9,.7,.02,x+1.6,.7,-75.94); 
    // level-3 search table and operators' desk
    b.std('imetal',0xc9d1d4,3,.9,1.1,x,0,-72.4); b.quad('gloss',0x56616a,x-1.4,-72.9,x+1.4,-71.9,.905); b.std('inner',CR,3.2,.75,.8,x+s*6.4,0,-73); for(let i=-1;i<2;i++){ b.box('gloss',0x20262a,.8,.5,.05,x+s*6.4+i*.9,1.12,-73.1); S0.add(.72,.42,x+s*6.4+i*.9,1.12,-73.06,0,0,uvOf('xray')); } for(const i of [-.6,.6]) P.chair(b,x+s*6.4+i,0,-72.0,0,NV); for(const q of [-3.4,3.4]) b.std('gloss',0xf2c21c,.08,1,.08,x+q,0,-75.6); }
  for(const n of L.inb){ const p=n.pts.map(q=>[...q]); p[0][2]=-37; conv(p,1,SL('inb'+n.id)); }
  // sorter
  { const pts=[]; for(let k=0;k<=160;k++){ const q=L.loopAt(L.loopLen*k/160); pts.push([q.x,.88,q.z]); } B0.ribbon(pts,1.16,SL('loop'),0,true); const n=pts.length; for(let i=0;i<n-1;i++){ const p=pts[i],q=pts[i+1],dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l; for(const s of [-.66,.66]) b.beam('imetal',s>0?0xf2742b:0xdfe5e6,.08,.3,[p[0]+nx*s,.72,p[2]+nz*s],[q[0]+nx*s,.72,q[2]+nz*s]); if(i%2===0) for(const s of [-.5,.5]) b.std('imetal',0x59656c,.09,.6,.09,p[0]+nx*s,0,p[2]+nz*s); } }
  // chutes and make-up tables
  for(let i=0;i<L.NG;i++){ const c=L.chute(i); b.beam('imetal',0xd3dadc,1.7,.06,[c.x,.9,-54.9],[c.x,.66,-51.2]); b.box('imetal',0xd3dadc,1.7,.06,1.7,c.x,.65,-50.4); for(const s of [-1,1]){ b.beam('gloss',[0x2f8f93,0xe06a2c][i%2],.07,.4,[c.x+s*.88,1.02,-54.9],[c.x+s*.88,.78,-51.2]); b.box('gloss',[0x2f8f93,0xe06a2c][i%2],.07,.34,1.7,c.x+s*.88,.77,-50.4); for(const z of [-54,-51,-49.8]) b.std('imetal',0x59656c,.07,.66,.07,c.x+s*.7,0,z); } b.box('imetal',DK,1.8,.18,.08,c.x,.74,-49.55);
    b.std('imetal',DK,.08,2.5,.08,c.x-1.05,0,-49.6); b.box('gloss',0x20282e,.9,.9,.1,c.x-1.05,2.55,-49.6); b.sign('gate'+i,.8,.8,c.x-1.05,2.55,-49.54); b.sign('gate'+i,.8,.8,c.x-1.05,2.55,-49.66,PI); }
  for(let x=H-60;x<=H+60;x+=10) b.std('solid',0xf2c21c,.3,.5,.3,x,0,-49.2);
  // early bag store: three levels, a stacker crane on a rail
  { const e=L.ebs; for(let k=0;k<=3;k++) b.box('imetal',0x3b5a92,40.4,.09,1.4,H,k<3?.3+k*.95:3.0,e.z); for(let x=e.x0-.2;x<=e.x1+.3;x+=2) for(const q of [-.66,.66]) b.std('imetal',OR,.08,3.05,.08,x,0,e.z+q); b.box('imetal',0x59656c,40,.08,.14,H,.04,-77.9); b.std('gloss',0xf2c21c,.5,3.2,.5,H+7,0,-77.9); b.box('gloss',0xf2c21c,1.4,.12,1,H+7,1.2,-77.9); b.box('imetal',0x59656c,40,.08,.14,H,3.25,-77.9); conv([[H-19,by,-68.6],[H+22,by,-68.6]],.9,SL('loop')); }
  for(const [x,z] of [[H-88,-66],[H-88,-58],[H+88,-66],[H+88,-58]]){ b.std('inner',0x59707a,2.4,2.1,1,x,0,z); b.box('glow',0x54e07a,.1,.1,.02,x-.6,1.7,z+.51); b.box('glow',0xffb62e,.1,.1,.02,x-.3,1.7,z+.51); b.std('gloss',0xf2c21c,5,.03,4,x,0,z-.0); }
  for(const s of [-1,1]) for(let i=0;i<4;i++) b.at(M(H+s*(92-(i%2)*4),0,-43-i*3.2),()=>{ b.box('imetal',0x6b7478,2.2,.14,3,0,.45,0); b.box('imetal',0xc9d1d4,2.2,1.1,.06,0,1.05,-1.45); for(const p of [-1,1]) for(const q of [-1,1]) b.cyl('gloss',0x17181a,.22,.14,p*.9,.22,q,0,PI/2,10); });
  for(let x=H-90;x<=H+90;x+=30) for(const z of [-70.6]) b.cyl('inner',CR,.3,4,x+(Math.abs(Math.abs(x-H)-30)<4?4:0),2,z,0,0,12);
}

/* ================================================================ BACK OF HOUSE F0 */
let rooms=null; { let b=b0; const wall=(x0,z0,x1,z1,c=0xe8e0cf,h=2.9)=>{ const l=Math.hypot(x1-x0,z1-z0); b.std('inner',c,Math.abs(x1-x0)||.14,h,Math.abs(z1-z0)||.14,(x0+x1)/2,0,(z0+z1)/2); };
  const N=[0,1,3,2,5,4,6,9], S=[8,7,9,8,7,8,9,7]; let id=0;
  for(const [X0,X1] of [[con.x0,hh.x0],[hh.x1,con.x1]]){ wall(X0,-70,X1,-70,0xd7d8d3,3.4); wall(X0===con.x0?X0:X1,-70,X0===con.x0?X0:X1,-36,0xd7d8d3,3.4); const n=8,w=(X1-X0)/n;
    for(let i=0;i<n;i++){ const a=X0+i*w,e=a+w,m=(a+e)/2; if(i){ wall(a,-70,a,-55); wall(a,-51,a,-36.2); }
      for(const [zz,s] of [[-55,1],[-51,-1]]){ wall(a,zz,m-1.2,zz); wall(m+1.2,zz,e,zz); }
      const kN=N[(i+id*3)%8], kS=S[(i+id*3)%8]; sgn(b,'room'+kN,3.2,m,2.72,-54.9,0,true); sgn(b,'room'+kS,3.2,m,2.72,-51.1,PI,true);
      room(kN,m,-62.5,w,15,0); // north row
      room(kS,m,-43.6,w,14.6,1);
      front(kS,m,w); }
    id++; }
  function front(kS,m,w){
      // south front
      const gar=kS===8||kS===7; if(gar){ for(const q of [-1,1]){ b.std('solid',0xd7d8d3,w/2-9.2,3.4,.3,m+q*(w/4+4.6),0,-36.1); } b.std('solid',0xd7d8d3,.8,3.4,.3,m,0,-36.1); for(const q of [-1,1]){ b.box('metal',0x9aa5aa,8.6,.5,.4,m+q*4.8,3.2,-36.35); for(const r of [-4.4,4.4]) b.std('solid',0xf2c21c,.25,2.95,.4,m+q*4.8+r,0,-36.05); } }
      else { b.std('solid',0xd7d8d3,w,3.4,.3,m,0,-36.1); for(let k=-3;k<=3;k++){ if(k===0){ b.box('solid',0x3b5566,1.1,2.1,.1,m,1.05,-35.94); continue; } b.box('metal',0x2f4350,2.2,1.2,.1,m+k*3.4,2.1,-35.95); } }
      b.box('solid',0xd7d8d3,w,.6,.3,m,3.72,-36.1); }
  rooms=(bb,fr,x0,x1,north)=>{ b=bb; const n=8,w=(x1-x0)/n; for(const x of [x0,x1]) wall(x,-66,x,-36,0xd7d8d3,3.4); if(north) wall(x0,-66,x1,-66,0xd7d8d3,3.4);
    for(let i=0;i<n;i++){ const a=x0+i*w,e=a+w,m=(a+e)/2,kN=[0,2,1,4,9,3,2,6][(i+fr*3)%8],kS=[8,7,9,8,7,8,9,8][(i+fr)%8]; if(i){ wall(a,-66,a,-55); wall(a,-51,a,-36.2); } for(const zz of [-55,-51]){ wall(a,zz,m-1.2,zz); wall(m+1.2,zz,e,zz); } sgn(b,'room'+kN,3.2,m,2.72,-54.9,0,true); sgn(b,'room'+kS,3.2,m,2.72,-51.1,PI,true); room(kN,m,-60.4,w,11,0); room(kS,m,-43.6,w,14.6,1); front(kS,m,w); } b=b0; };
  function room(k,x,z,w,d,south){ const f=south?1:-1; // back of the room is at z+f*d/2... north rooms have their back in the north
    const bz=z+f*(d/2-.8);
    if(k===0){ for(let i=0;i<3;i++){ P.table(b,x-8+i*3.6,0,z-1.5,.5); for(const s of [-1,1]) P.chair(b,x-8+i*3.6+s*.72,0,z-1.5,s>0?PI/2:-PI/2,[OR,TL,MU][i]); } for(let i=0;i<4;i++) P.arm(b,x+4+i*1.1,0,z+2.5,0,TL); P.arm(b,x+3,0,z-.2,-PI/2,OR); b.box('gloss',0x14191c,2,1.1,.06,x+5.6,1.7,z-4.9); b.box('glow',0x4f9fc8,1.8,.95,.02,x+5.6,1.7,z-4.86); b.std('inner',WD,2.2,1.1,.5,x+5.6,0,z-4.9); b.std('inner',WD2,5,.92,.65,x-7,0,bz); b.rbox('imetal',0xb03a2c,.7,.45,.4,x-8,1.15,bz,.06); b.std('gloss',CR,.8,1.9,.7,x-3.6,0,bz); P.vending(b,x+.5,0,bz,PI,0x2f6f8f); P.plant(b,x+11,0,bz,2,1); }
    else if(k===1||k===5){ for(let r=0;r<2;r++) for(let i=0;i<6;i++){ const xx=x-8+i*3.1,zz=z-2.5+r*4; b.std('inner',CR,2.6,.74,.9,xx,0,zz); for(const s of [-.6,.6]){ b.box('gloss',0x20262a,1.1,.55,.05,xx+s,1.12,zz-.2); b.box('glow',[0x5fc3e0,0x79d08a,0xf2b64a][(i+r)%3],1,.46,.01,xx+s,1.12,zz-.17); } P.chair(b,xx,0,zz+.95,0,k===1?NV:0x59656c); } for(let i=0;i<5;i++){ b.box('gloss',0x14191c,3.4,1.7,.08,x-7.2+i*3.6,1.75,z-d/2+.4); b.box('glow',[0x2f7fa8,0x3aa36f,0x2f7fa8,0xc98a2e,0x2f7fa8][i],3.2,1.5,.02,x-7.2+i*3.6,1.75,z-d/2+.45); } P.plant(b,x+11.5,0,z,1.8,0); }
    else if(k===2){ for(let r=0;r<3;r++){ for(let i=0;i<20;i++) b.std('imetal',i%5===2?OR:0x7f9fb0,.6,1.9,.5,x-7+i*.64,0,z-4.5+r*4); P.bench(b,x-3,0,z-3+r*4,2.6,0); P.bench(b,x+2,0,z-3+r*4,2.6,0); } for(let i=0;i<12;i++) b.std('inner',[NV,OR,TL][i%3],.12,1.1,.5,x+8+i*.22,.7,z-4); b.box('imetal',0xaab4b8,3,.05,.05,x+9.3,1.85,z-4); }
    else if(k===3){ for(let r=0;r<2;r++) for(let i=0;i<4;i++){ const xx=x-8+i*4,zz=z-1+r*3.6; b.std('inner',WD,2.8,.06,.9,xx,.72,zz); for(const s of [-1,1]) b.std('imetal',DK,.08,.72,.7,xx+s*1.1,0,zz); for(const q of [-1,1]) for(const s of [-.9,0,.9]) P.chair(b,xx+s,0,zz+q*.85,q>0?0:PI,[0xe2543d,CR][(i+r)%2]); } P.counter(b,x-2,0,z-4.6,12,PI,0xc8322b); for(let i=0;i<8;i++) b.std('gloss',[0xd9a441,0x79ad52,0xe2543d,0xf4f1ea][i%4],.9,.08,.4,x-7+i*1.4,1.05,z-4.6); b.std('imetal',0xc9d1d4,10,1.8,.7,x-2,0,z-d/2+.6); }
    else if(k===4){ for(let r=0;r<3;r++) P.shelf(b,x-1,0,z-4.6+r*3.6,16,0,[0x8a3d2a,0x3b5a92,0x59656c,0xd9a233,0x2d6a4f,0x1b2a49],rnd,{h:2.1,levels:4,lit:false}); P.counter(b,x+9.4,0,z+4,3,PI,0x8c6d3f); for(let i=0;i<9;i++) b.rbox('gloss',[0xe2543d,0x3b5a92,0x59656c,0x2d6a4f][i%4],.45,.7,.28,x+8+(i%5)*.7,.36,z-4+Math.floor(i/5)*.8,.06); }
    else if(k===6){ for(let i=0;i<3;i++){ b.std('inner',0xffffff,.95,.55,2,x-7+i*4,0,z-3); b.box('inner',0x9fd0c4,.93,.1,1.4,x-7+i*4,.6,z-2.7); b.box('inner',0xffffff,.6,.12,.35,x-7+i*4,.62,z-3.75); b.std('inner',0xbfe0d6,.06,1.8,3,x-5+i*4,0,z-3.4); } b.box('gloss',0xffffff,1.6,1.6,.06,x+7,1.7,z-d/2+.35); b.box('gloss',0x2f9d5a,1.1,.34,.08,x+7,1.7,z-d/2+.36); b.box('gloss',0x2f9d5a,.34,1.1,.08,x+7,1.7,z-d/2+.36); P.counter(b,x+7,0,z+2,3.4,PI,0x2f7d4f); P.shelf(b,x+7,0,z-5.4,4,0,[0xffffff,0x9fd0c4,0xe2543d],rnd,{h:1.5}); }
    else if(k===7){ for(let i=0;i<2;i++){ const q=x+(i?4.8:-4.8); b.std('gloss',0xf2c21c,.24,2.2,.24,q-1.6,0,z); b.std('gloss',0xf2c21c,.24,2.2,.24,q+1.6,0,z); b.at(M(q,.9,z,0,PI/2*0),()=>{ b.rbox('gloss',i?0x2f6f8f:0xf4f4f0,1.6,.8,3.2,0,.5,0,.08); b.box('gloss',0x14202a,1.5,.5,1.1,0,1.1,-.6); for(const p of [-1,1]) for(const r of [-1,1]) b.cyl('gloss',0x17181a,.32,.24,p*.75,.1,r*1.05,0,PI/2,12); }); } b.std('inner',WD,9,.85,.8,x-3,0,z-6.4); for(let i=0;i<14;i++) b.box('imetal',[0xaab4b8,0xc8322b,0xf2c21c][i%3],.06+.05*(i%3),.4,.03,x-6.8+i*.55,1.8,z-7.0); b.box('inner',0x3f6f78,9,1.3,.05,x-3,1.75,z-7.05); for(let i=0;i<5;i++) for(let j=0;j<=i%3;j++) b.cyl('gloss',0x17181a,.5,.28,x+6+i*1.1,.15+j*.29,z-6,0,0,14); b.std('gloss',0xc8322b,.8,1.1,.5,x+3,0,z-5.6); }
    else if(k===8){ for(let i=0;i<2;i++){ const q=x+(i?6.6:-2.8); b.at(M(q-2,0,z+.5,0,i?.0:PI*0),()=>{ b.rbox('gloss',0xf4f4f0,2,.5,3.4,0,.65,0,.08); b.rbox('gloss',OR,1.9,.5,1.1,0,1.05,-1.1,.08); b.std('gloss',0x20262a,.5,.6,.5,-.4,.9,.4); for(const p of [-1,1]) for(const r of [-1,1]) b.cyl('gloss',0x17181a,.36,.28,p*.85,.36,r*1.1,0,PI/2,12); }); } for(let i=0;i<6;i++) b.cyl('imetal',[0xc8322b,0x3b5a92,0x2d6a4f][i%3],.3,.9,x+9+(i%3)*.7,.45,z-6+Math.floor(i/3)*.7,0,0,12); P.shelf(b,x-6,0,z-6.6,6,0,[0xf2c21c,0x59656c,0xe06a2c,0x3b5a92],rnd,{h:2,lit:false}); for(let i=0;i<3;i++) b.std('gloss',0xf2c21c,.12,.9,.12,x-10+i*1.2,0,z+5); }
    else { for(let r=0;r<3;r++) P.shelf(b,x-1,0,z-4.8+r*3.8,18,0,[0x33a5c8,0xf4f1ea,0xd9b98a,0xe06a2c,0x9fb4bd],rnd,{h:2.2,levels:4,lit:false,c:0x8fa3ad}); for(let i=0;i<8;i++) b.std('inner',0xc9a06a,.9,.6+.3*(i%3),.8,x+9.4+(i%3)*1.0,0,z-3+Math.floor(i/3)*1.3); } }
}

/* ================================================================ ROOF */
{ const roofY=x=>14.45+.75*Math.cos((x)*TAU/44), hY=x=>12.55+.6*Math.cos((x-H)*TAU/50);
  const shell=(x0,x1,prof,fy,nx,under)=>{ const p=[],id=[],n=prof.length; for(let i=0;i<=nx;i++){ const x=x0+(x1-x0)*i/nx; for(const [z,h] of prof) p.push(x,fy(x)+h,z); } for(let i=0;i<nx;i++) for(let j=0;j<n-1;j++){ const a=i*n+j,c=a+n; under?id.push(a,a+1,c,a+1,c+1,c):id.push(a,c,a+1,a+1,c,c+1); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const sof=[]; const seg=(bR,x0,x1,fy,parts,mat=null,cut=Math.max(1,Math.round((x1-x0)/52)))=>{ for(let q=0;q<cut;q++){ const a=x0+(x1-x0)*q/cut,e=x0+(x1-x0)*(q+1)/cut,nx=Math.max(3,Math.ceil((e-a)/4.4)); for(const pr of parts){ bR.add('solid',shell(a,e,pr,fy,nx,false),0xf0f3f2); { const g=shell(a,e,pr.map(([z,h])=>[z,h-.42]),fy,nx,true); if(mat) g.applyMatrix4(mat); sof.push(g); } for(const ed of [pr[0],pr[pr.length-1]]){ const f=[[ed[0],ed[1]-.42],[ed[0],ed[1]]]; const s=ed===pr[0]; const g=shell(a,e,f.map(([z,h],i)=>[z+(i?0:.0001),h]),fy,nx,!s); bR.add('metal',g,OR); } } } };
  const cz=[[-35.7,-.25],[-39,.12],[-44,.42],[-50.6,.6]], cz2=[[-56.6,.6],[-62,.45],[-68,.1],[-72.6,-.35]]; seg(bR,con.x0-3,H-HW,roofY,[cz,cz2]); seg(bR,H+HW,con.x1+3,roofY,[cz,cz2]);
  for(const [u,v] of [[con.x0-3,H-HW],[H+HW,con.x1+3]]) for(let q=0;q<3;q++){ const a=u+(v-u)*q/3,e=u+(v-u)*(q+1)/3; bR.add('glass',shell(a,e,[[-50.6,.55],[-53.6,.95],[-56.6,.55]],roofY,20,false),GL); }
  for(let x=con.x0-3;x<=con.x1+3;x+=5.5) if(!inHall(x)) for(const s of [-1,1]) bR.beam('metal',FR,.1,.16,[x,roofY(x)+.55,-53.6+s*3],[x,roofY(x)+.95,-53.6]);
  seg(bR,hh.x0-3,hh.x1+3,hY,[[[-73,.1],[-80,.35],[-88,.4]],[[-92,.4],[-101,.5],[-110,.4]],[[-114,.4],[-126,.55],[-140,.4]],[[-173,.4],[-186,.45],[-198,.25],[-204,.05],[-210,-.35]]]);
  for(const [a,e] of [[-88,-92],[-110,-114]]) for(let q=0;q<2;q++) bR.add('glass',shell(hh.x0-3+q*103,hh.x0+100+q*103,[[e,.4],[(a+e)/2,.65],[a,.4]].reverse(),hY,24,false),GL);
  // the long glass vault over the garden hall
  { const vz=[-140,-144,-149,-156.5,-164,-169,-173],vh=[.4,1.5,2.35,2.75,2.35,1.5,.4]; for(let q=0;q<4;q++) bR.add('glass',shell(hh.x0-3+q*51.5,hh.x0-3+(q+1)*51.5,vz.map((z,i)=>[z,vh[i]]).reverse(),hY,16,false),GL); for(let x=hh.x0-3;x<=hh.x1+3.1;x+=5.15) for(let i=0;i<vz.length-1;i++) bR.beam('metal',FR,.12,.2,[x,hY(x)+vh[i],vz[i]],[x,hY(x)+vh[i+1],vz[i+1]]); for(const i of [1,3,5]) for(let x=hh.x0-3;x<hh.x1+3;x+=5.15) bR.beam('metal',FR,.08,.08,[x,hY(x)+vh[i],vz[i]],[x+5.15,hY(x+5.15)+vh[i],vz[i]]); }
  // upper glass and walls
  const wavy=(x0,x1,z,y0,fy,off,nx)=>{ const p=[],id=[]; for(let i=0;i<=nx;i++){ const x=x0+(x1-x0)*i/nx; p.push(x,y0,z,x,fy(x)+off,z); } for(let i=0;i<nx;i++){ const a=i*2; id.push(a,a+2,a+1,a+1,a+2,a+3); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setIndex(id); g.computeVertexNormals(); return g; };
  { for(const [u,v] of [[con.x0,H-HW],[H+HW,con.x1]]) for(let q=0;q<2;q++) bR.add('glass',wavy(u+(v-u)*q/2,u+(v-u)*(q+1)/2,-36.05,F1+3.3,roofY,-.6,50),GL); bR.box('glass',GL,HW*2,12.7-F1-3.3,.03,H,(12.7+F1+3.3)/2,-36.05); } let i=0; for(let x=con.x0;x<=con.x1+.1;x+=2.75,i++){ const y=inHall(x)?12.7:roofY(x)-.55; bR.box('metal',FR,i%4?.08:.22,y-F1-3.3,i%4?.12:.34,x,(y+F1+3.3)/2,-36.05); } for(const y of [F1+5.6,F1+7.9]) bR.box('metal',FR,con.x1-con.x0,.07,.1,H,y,-36.05);
  for(const x of [con.x0,con.x1]) bR.box('glass',GL,.03,6.2,34,x,F1+6.4,-53); 
  for(const [a,e] of [[con.x0,hh.x0],[hh.x1,con.x1]]){ bR.box('solid',CR,e-a,6.6,.3,(a+e)/2,F1+6.3,-70.1); for(let x=a+6;x<e-3;x+=12) bR.box('metal',0x2f4350,7,1.4,.34,x,F1+7,-70.12); }
  bR.box('glass',GL,200,1.6,.04,H,13.6,-71.4); for(let x=hh.x0;x<=hh.x1;x+=5) bR.box('metal',FR,.1,1.6,.1,x,13.6,-71.4);
  for(let q=0;q<2;q++) bR.add('glass',wavy(hh.x0+q*100,hh.x0+100+q*100,-204,F1+3.3,hY,-.35,40),GL); i=0; for(let x=hh.x0;x<=hh.x1+.1;x+=2.5,i++){ const y=hY(x)-.35; bR.box('metal',FR,i%4?.08:.22,y-F1-3.3,i%4?.12:.34,x,(y+F1+3.3)/2,-204); } bR.box('metal',FR,200,.08,.1,H,F1+5.6,-204);
  for(const x of [hh.x0,hh.x1]){ bR.box('solid',CR,.3,4.9,134,x,F1+5.7,-137); for(let z=-198;z<-74;z+=9) bR.box('metal',0x2f4350,.34,1.6,5.5,x,F1+6.4,z); }
  // columns that branch into the roof, pendants
  for(let g=0;g<=L.NA;g++) for(const d of (g-3)*44+22===H?[-6.5,6.5]:[0]){ const x=(g-3)*44+22+d; if(x<con.x0||x>con.x1) continue; if(d){ b1.cyl('inner',CR,.36,12.8-F1,x,(12.8+F1)/2,-49.9,0,0,14); continue; } bR.cyl('inner',CR,.34,6.2,x,F1+3.1,-49.9,0,0,14,.8); for(const [dx,dz] of [[-5,-4],[5,-4],[-5,6],[5,6],[0,-6]]) bR.bar('inner',CR,.13,[x,F1+6,-49.9],[x+dx,roofY(x+dx)-.1,-49.9+dz],6); }
  for(let x=con.x0+8;x<con.x1;x+=11) for(const z of [-40,-46]){ if(inHall(x,1)) continue; bR.bar('imetal',DK,.015,[x,F1+6.6,z],[x,roofY(x)-.1,z],4); bR.cyl('glow',0xffe3b0,.5,.12,x,F1+6.5,z,0,0,14); bR.cyl('imetal',OR,.55,.2,x,F1+6.66,z,0,0,14,.6); }
  for(let x=hh.x0+10;x<hh.x1;x+=20) for(const z of [-100,-124,-139.6,-173.4,-195]){ const y=hY(x); bR.cyl('inner',CR,.36,y-F1-1.6,x,(y-1.6+F1)/2,z,0,0,14); for(const [dx,dz] of [[-4,-4],[4,-4],[-4,4],[4,4]]) bR.bar('inner',CR,.13,[x,y-1.8,z],[x+dx,hY(x+dx),z+dz],6); }
  for(let x=hh.x0+5;x<hh.x1;x+=10) for(const z of [-84,-108,-130,-178,-200]) bR.box('glow',0xffe9c4,.4,.05,5,x,hY(x)-.1,z);
  // name on the roof
  { const y=17.6,NX=H-HW-30; bR.sign('name',40,6.875,NX,y,-40); bR.box('solid',NV,42,7.2,.3,NX,y,-40.17); for(let x=-20;x<=20;x+=5){ bR.bar('metal',0x6b7478,.07,[NX+x,14.4,-40.2],[NX+x,y+2.6,-40.2],5); bR.bar('metal',0x6b7478,.06,[NX+x,14.4,-44],[NX+x,y+1,-40.2],5); } for(const q of [-2.6,2.6]) bR.box('metal',0x6b7478,41,.1,.1,NX,y+q,-40.2);
    bR.box('solid',NV,34,5.4,.3,H,14.9,-206); bR.sign('name',30,5.16,H,14.9,-206.2,PI); for(let x=-14;x<=14;x+=7) bR.bar('metal',0x6b7478,.08,[H+x,12.4,-203],[H+x,16.6,-205.8],5); }
  // plant on the roof of the head house
  for(let k=0;k<7;k++){ const x=hh.x0+18+k*27; bR.rbox('solid',0xc9d0d2,6,1.6,3.4,x,hY(x)+1.2,-128,.08); for(const s of [-1.5,1.5]) bR.cyl('metal',0x8b9396,1,.3,x+s,hY(x)+2.1,-128,0,0,14); }


  if(AL.buildIslands) AL.buildIslands({b1,b0,bR,B1,isl,inFrame,sgn,board,mull,seg,shell,wavy,rooms,lamp,FR,GL,CR,OR,NV,TL,WD,DK,roof:roofY});
  // timber soffit: one mesh with the plank pattern
  { let n=0; const gs=sof.map(g=>g.toNonIndexed()); for(const g of gs) n+=g.attributes.position.count; const p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Uint8Array(n*4); let o=0; for(const g of gs){ p.set(g.attributes.position.array,o*3); q.set(g.attributes.normal.array,o*3); o+=g.attributes.position.count; } const col=lin(0xb87a45); for(let i=0;i<n;i++){ c[i*4]=255*Math.sqrt(col.r); c[i*4+1]=255*Math.sqrt(col.g); c[i*4+2]=255*Math.sqrt(col.b); c[i*4+3]=14; } const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(p,3)); g.setAttribute('normal',new T.BufferAttribute(q,3)); g.setAttribute('aC',new T.BufferAttribute(c,4,true)); G.roof.add(new T.Mesh(g,P.floorMat())); }
}

G.deep=new T.Group(); G.f0.add(G.deep);
AL.buildHalls({b1,b0,B1,B0,sgn,screen,board,G,root,M,ctx});   // w_hall.js: garden hall, plaza, arrivals
/* ================================================================ BUILD */
   // the inside of the ground floor: skipped when nobody could see it
{ const v=new T.Vector3(),bF=new Batch(),keep=[]; for(const e of b0.list){ if(!e.geo.boundingSphere) e.geo.computeBoundingSphere(); v.copy(e.geo.boundingSphere.center).applyMatrix4(e.mat); (v.z>-36.9||v.z<-203.4?bF.list:keep).push(e); } b0.list=keep; bF.build(null,G.f0,{chunk:210,x0:-118,name:'f0f'}); }
G.fine=new T.Group(); G.f1.add(G.fine); { const bG=new Batch(); bG.list=b1.list.filter(e=>e.key==='fine'); b1.list=b1.list.filter(e=>e.key!=='fine'); bG.build(null,G.fine,{chunk:156,x0:-118,name:'goods',shadow:false}); }   // shelf goods, dropped from far away
isl.forEach((o,j)=>{ const x0=L.ISL[j].x0-20; o.b1.build(null,G.f1,{chunk:78,x0,name:'i1'+j}); o.bR.build(null,G.roof,{chunk:120,x0,name:'iR'+j,glassOrder:27}); const wall=new Batch(),deep=[]; for(const e of o.b0.list){ (e.key==='solid'||e.key==='metal'?wall.list:deep).push(e); } wall.build(null,G.f0,{chunk:240,x0,name:'i0w'+j}); o.b0.list=deep; o.g0=new T.Group(); G.f0.add(o.g0); o.b0.build(null,o.g0,{chunk:240,x0,name:'i0'+j,shadow:false}); });
b1.build(null,G.f1,{chunk:78,x0:-118,name:'f1'}); b0.build(null,G.deep,{chunk:104,x0:-118,name:'f0'}); b2.build(null,G.f2,{chunk:210,x0:-118,name:'f2'}); bR.build(null,G.roof,{chunk:158,x0:-118,name:'rf',glassOrder:27});
B1.build(G.f1); B2.build(G.f2); B0.build(G.deep); const s1=S1.build(scM,G.f1),s0=S0.build(scM,G.deep);
for(const k in boards){ boards[k].f1.build(boards[k].mat,G.f1); boards[k].f0.build(boards[k].mat,G.deep); boards[k].f2.build(boards[k].mat,G.f2); }
/* sorter trays */
const trays=(()=>{ const n=Math.floor(L.loopLen/1.55),b=new Batch(); b.box('gloss',0x2b3a45,1.12,.05,1.3,0,.95,0); b.box('gloss',0xf2c21c,1.14,.08,.06,0,.98,.64); b.box('gloss',0xf2c21c,1.14,.08,.06,0,.98,-.64); const m=new T.InstancedMesh(b.geometry(),W.mats.inst2,n); m.frustumCulled=false; m.receiveShadow=true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); G.deep.add(m); m.userData.p=L.loopLen/n; return m; })();
const tm=new T.Matrix4(),e16=tm.elements; const placeTrays=o=>{ const n=trays.count,p=trays.userData.p; for(let i=0;i<n;i++){ const q=L.loopAt(o+i*p),c=Math.cos(q.yaw),s=Math.sin(q.yaw); tm.set(c,0,s,q.x, 0,1,0,0, -s,0,c,q.z, 0,0,0,1); trays.setMatrixAt(i,tm); } trays.instanceMatrix.needsUpdate=true; }; placeTrays(0);

// lamps seen from afar at night
for(let x=con.x0+8;x<con.x1;x+=22) lamp(x,F1+6.5,-40,0xffdca8,3.5,8); for(let x=hh.x0+10;x<hh.x1;x+=20) lamp(x,F1+6,-206.5,0xffdca8,3,8);

/* ---------------------------------------------------------------- live displays */
const AIRC=['#f2742b','#1f9a94','#4a2f8e','#e0a312','#2f5d42','#3558c4']; const hm=m=>{ m=((Math.round(m)%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
const last={}; const draw=(k,sig,fn)=>{ if(last[k]===sig) return false; last[k]=sig; const [x,y,w,h]=rect[k]; sc.save(); sc.beginPath(); sc.rect(x,y,w,h); sc.clip(); sc.translate(x,y); sc.textBaseline='middle'; sc.textAlign='left'; fn(sc,w,h); sc.restore(); return true; };
const fnt=(s,w=700)=>`${w} ${s}px Helvetica,Arial,sans-serif`; let turn=0;
const screens=sim=>{ let ch=false; const G2=sim&&sim.gates,fl=sim&&sim.flights;
  for(let i=0;i<L.NG;i++){ const g=G2&&G2[i],f0=g&&(g.flight||(g.next&&g.next.dep)),f=typeof f0==='object'?f0:null, st=f?String(f.status||g.status||''):''; const sig=f?[f.no,f.city,st,f.est||f.sched].join():'-'; ch=draw('g'+i,sig,(c,w,h)=>{ const col=f?AIRC[f.airline||0]:'#1b2a49'; c.fillStyle='#0f1a22'; c.fillRect(0,0,w,h); c.fillStyle=col; c.fillRect(0,0,w,34); c.fillStyle='#fff'; c.font=fnt(20); c.fillText(f?f.no:'Gate '+L.gateName(i),10,18); if(f){ c.textAlign='right'; c.fillText(hm(f.est||f.sched||0),w-10,18); c.textAlign='left'; c.font=fnt(30,800); c.fillText(String(f.city||''),10,64,w-20); c.font=fnt(20); c.fillStyle=/oard|call/i.test(st)?'#7ee08a':/elay|late/i.test(st)?'#ff9a3c':'#ffc93d'; c.fillText(st,10,102,w-20); } else { c.fillStyle='#9fb4bd'; c.font=fnt(22,500); c.fillText('Welcome',10,76); } })||ch; }
  for(let i=0;i<24;i++){ const d=sim&&sim.desks&&sim.desks[i],a=d&&d.air!==undefined?d.air:(i%6===1?1:i%6===3?2:i%6===5?3:i<8?0:4+(i%2)),al=sim&&sim.AIRLINES&&sim.AIRLINES[a],nm=al?al.name:'Check-in'; ch=draw('d'+i,nm+a,(c,w,h)=>{ c.fillStyle=AIRC[a]; c.fillRect(0,0,w,h); c.fillStyle='#fff'; c.font=fnt(17,800); c.fillText(nm,8,20,w-16); c.font=fnt(13,500); c.fillText('Bag drop',8,42); c.font=fnt(20,800); c.textAlign='right'; c.fillText(String(i+1),w-8,44); })||ch; }
  for(let i=0;i<L.lanes.length;i++){ const l=sim&&sim.lanes&&sim.lanes[i],o=!l||l.open,al=l&&l.alarm; ch=draw('l'+i,o+'|'+al,(c,w,h)=>{ c.fillStyle=al?'#d9281e':o?'#1f8f4e':'#59656c'; c.fillRect(0,0,w,h); c.fillStyle='#fff'; c.font=fnt(32,800); c.fillText(String(i+1),10,33); c.font=fnt(17); c.fillText(al?'Check':o?(i===L.lanes.length-1?'Crew':'Open'):'Closed',42,33); })||ch; }
  for(let i=0;i<5;i++){ let f=fl&&fl.find(q=>q.mine&&q.dir==='A'&&q.car===i&&q.tOn!==undefined)||null; if(fl&&!f) for(let k=fl.length-1;k>=0;k--){ const q=fl[k]; if(q.dir==='A'&&q.car===i||q.carousel===i&&q.dir==='A'){ f=q; if(sim.carOn&&sim.carOn[i]) break; } } ch=draw('c'+i,f?f.no+f.city:'-',(c,w,h)=>{ c.fillStyle='#0f1a22'; c.fillRect(0,0,w,h); c.fillStyle='#ffc93d'; c.fillRect(0,0,46,h); c.fillStyle='#15202a'; c.font=fnt(44,800); c.fillText(String(i+1),11,50); c.fillStyle='#fff'; c.font=fnt(24,800); c.fillText(f?f.no:'Baggage',56,32,w-64); c.font=fnt(18,500); c.fillStyle='#9fd0da'; c.fillText(f?'from '+f.city:'claim',56,64,w-64); })||ch; }
  ch=draw('kiosk','k',(c,w,h)=>{ c.fillStyle='#1b6f86'; c.fillRect(0,0,w,h); c.fillStyle='#fff'; c.font=fnt(18,800); c.fillText('Check in',10,24); c.fillStyle='#ffc93d'; for(let i=0;i<3;i++) c.fillRect(10,42+i*17,w-20,11); })||ch; ch=draw('xray','x',(c,w,h)=>{ c.fillStyle='#e9f3ee'; c.fillRect(0,0,w,h); for(const [x,y,a,b,q] of [[14,24,46,50,'#e08a3a'],[24,34,14,20,'#2f7fc8'],[72,30,42,44,'#6fae4a'],[80,40,12,24,'#1b4f8e'],[98,52,10,10,'#d9482b']]){ c.globalAlpha=.75; c.fillStyle=q; c.fillRect(x,y,a,b); } c.globalAlpha=1; })||ch; if(ch) scT.needsUpdate=true; };
screens(null);

/* ---------------------------------------------------------------- AL.world */
const SPD={colW:1.6,colE:1.6,dropW:1.7,dropE:1.7,edsW:1.1,edsE:1.1,loop:2.4,scale:.8,roll:0}; let loopO=0,acc=0,tAcc=0;
const world=AL.world={ jets, shops, boards, groups:G, mode:'roof',
  setLayers(mode){ world.mode=mode; const roof=mode==='roof',gr=mode==='ground'; W.openMode=!roof; G.roof.visible=roof; G.f1.visible=!gr; G.f2.visible=!gr; up.visible=!gr; G.f0.visible=true; if(W.layerOutRoof) W.layerOutRoof.visible=roof; },
  setBoard(kind,canvas){ const b=boards[kind]; if(!b) return null; if(b.tex.image===canvas) return b.tex; const t=new T.CanvasTexture(canvas); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; b.tex.dispose(); b.tex=t; b.mat.map=t; b.mat.needsUpdate=true; return t; },
  touchBoard(kind){ if(boards[kind]) boards[kind].tex.needsUpdate=true; },
  update(dt,sim){ if(!(dt>0)) dt=0; const on=sim&&sim.beltOn,cOn=sim&&sim.carOn, m=SL.m, off=W.beltOff; for(const k in m){ let v; if(k.startsWith('car')){ const i=+k[3]; v=cOn?(cOn[i]?.85:0):.85; } else if(k.startsWith('inb')) v=on&&on[k]===0?0:1.6; else v=on&&on[k]===0?0:SPD[k]; off[m[k]]=(off[m[k]]+dt*v)%1320; }
    const es=P.escSlots; off[es[0]]=(off[es[0]]+dt*.65)%1320; off[es[1]]=((off[es[1]]-dt*.65)%1320+1320)%1320;
    if(world.mode==='ground'){ loopO=(loopO+dt*(on&&on.loop===0?0:2.4))%L.loopLen; placeTrays(loopO); }
    acc+=dt; tAcc+=1; if(tAcc>=20){ tAcc=0; screens(sim); } } };
W.openMode=false; world.setLayers((AL.layers&&AL.layers.mode)||'roof');
return {group:root,groups:G,world};
};
