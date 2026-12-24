/* Concourses B and C on the apron, the air train that leads to them, and the bag-tunnel sheds. Called by terminal.js with its own kit of parts.
   isl[j]={b1,b0,bR} are the batches of island j. Everything is drawn in frame-local coordinates through inFrame(k,batch,fn) and lands in the right place. */
AL.buildIslands=k=>{
const T=THREE,M=AL.M,L=AL.L,P=AL.W.props,{F0,F1,H}=L,TAU=Math.PI*2,PI=Math.PI,{b1,b0,bR,B1,isl,inFrame,sgn,board,mull,seg,shell,wavy,FR,GL,CR,OR,NV,TL,WD,DK,roof}=k;
const wallB=0xd7d8d3, HUEI=[0x2f8f93,0xe06a2c];
L.ISL.forEach((I,j)=>{ const {b1:b,b0:g,bR:r}=isl[j], hue=j?0x3b5a92:0xd9a233;
  /* ---------------- both long sides, in their own frames */
  for(const fr of [I.frN,I.frS]) inFrame(fr,b,()=>{ const X=fr*L.VB,x0=X-96,x1=X+96,north=fr===I.frN;
    let x=x0; const f=L.FR[fr]; for(let i=0;i<=f.n;i++){ const d=i<f.n?L.gateDoor(f.g0+i).x:x1+1.3; mull(b,x,d-1.3,F1,3.3,-36.05); x=d+1.3; }
    b.box('solid',CR,192.4,.42,.3,X,4.14,-35.9); b.box('metal',OR,192.4,.07,.32,X,4.33,-35.9);
    for(const [e,s] of [[x0,1],[x1,-1]]){ b.box('solid',CR,.3,.42,30,e,4.14,-51); const dr=s===(j===0?-f.s:f.s); if(dr){ b.box('glass',GL,.03,3.3,13.2,e,F1+1.65,-59.4); b.box('glass',GL,.03,3.3,14.2,e,F1+1.65,-43.1); b.box('gloss',0x12868a,.2,.3,2.9,e,F1+3.0,-51.5); for(const z of [-66,-62.5,-59.2,-56,-52.8,-50.2,-46.8,-43.2,-39.6,-36]) b.box('metal',FR,.12,3.3,.1,e,F1+1.65,z); sgn(b,'wToA',3.0,e+s*4.4,F1+2.9,-51.5,s*PI/2,'wAirX',2.6); } else { b.box('glass',GL,.03,3.3,30,e,F1+1.65,-51); for(let z=-66;z<=-36;z+=3.33) b.box('metal',FR,.12,3.3,.1,e,F1+1.65,z); } b.box('metal',FR,.16,.1,30,e,F1+3.3,-51);
      P.plant(b,e+s*1.2,F1,dr?-48.2:-52,2.6,1); P.planter(b,e+s*3.4,F1,-59.5,4.2,1.1,fr+s+3); P.bench(b,e+s*3.4,F1,-60.7,2.4,0); P.bench(b,e+s*3.4,F1,-64.4,2.4,PI); P.arm(b,e+s*1.3,F1,-62.4,s*PI/2*-1,TL); P.arm(b,e+s*5.6,F1,-62.4,s*PI/2,OR); P.table(b,e+s*3.4,F1,-62.5,.5,WD,.42); }
    // the middle of the promenade
    for(const q of [-79,-57,-35,35,57,79]){ const n=Math.round((q+79)/22); if(n%3===0) P.planter(b,X+q,F1,-52.4,3.4,1,n+fr); else if(n%3===1){ P.bench(b,X+q-1.2,F1,-52.4,2.2,0); P.bench(b,X+q+1.2,F1,-52.4,2.2,PI); P.bin(b,X+q+3.4,F1,-52.4); } else { b.std('imetal',DK,.12,3.5,.12,X+q,F1,-52.4); board(b,'dep','f1',2.4,1.2,X+q,F1+2.75,-52.4); sgn(b,'wI'+j+(north?'N':'S'),2.4,X+q,F1+1.9,-52.4,PI,true); } }
    // garden: this side's half of it. the path |x|<3 stays free
    for(const s of [-1,1]){ const c=X+s*9; b.rbox('inner',CR,9.2,.5,7.2,c,F1+.25,-62.1,.12); b.box('inner',0x4a3728,8.7,.03,6.7,c,F1+.51,-62.1); b.rbox('inner',WD,9.5,.07,.42,c,F1+.53,-58.5,.03); b.rbox('inner',WD,.42,.07,7.2,c-s*4.5,F1+.53,-62.1,.03);
      const y=F1+.5; for(let i=0;i<34;i++){ const u=((i*37+fr*13)%100)/100-.5,v=((i*61+fr*7+(s>0?31:0))%100)/100-.5,q=.35+.3*((i*17%10)/10); b.add('inner',P.leaf,[0x5f9a48,0x3f7a3c,0x79ad52,0x4b8640,0x8fb85a][i%5],M(c+u*8.2,y+q*.45,-62.1+v*6.2,0,i,0,q,q*.8,q)); if(i%3===0) for(let n=0;n<4;n++) b.box('inner',[0xf2742b,0xf6d04a,0xe78fa8,0xf4f1ea,0x9a7fd0][(i/3+n)%5|0],.1,.1,.1,c+u*8.2+Math.cos(n*1.6)*q*.7,y+q*1.0,-62.1+v*6.2+Math.sin(n*1.6)*q*.7,n,n,0); }
      // trees that reach for the glass
      for(const [u,v,h] of [[-1.9*s,-1.2,7.4],[1.7*s,1.5,5.6]]){ b.cyl('inner',0x7a5a3c,.17,h*.72,c+u,y+h*.36,-62.1+v,0,0,8,.55); for(let i=0;i<9;i++){ const a=i*2.4,q=i?h*(.13+.03*(i%3)):0; b.add('inner',P.leaf,[0x5f9a48,0x4b8640,0x72a850,0x3f7a3c][i%4],M(c+u+Math.cos(a)*q,y+h*(.72+.075*(i%4)),-62.1+v+Math.sin(a)*q,0,a,.2,h*.15,h*.12,h*.15)); } }
      b.cyl('inner',CR,.05,.05,c,y+.2,-62.1); }
    if(north){ // a stone puffin watches the path from its pond
      b.cyl('gloss',0x9fd9dd,1.55,.05,X-9,F1+.56,-64.6,0,0,24); b.add('inner',new T.TorusGeometry(1.6,.13,6,26),0xcfc8b8,M(X-9,F1+.56,-64.6,PI/2)); b.cyl('inner',0x9aa0a0,.5,.5,X-9,F1+.75,-64.6,0,0,12,.8); b.add('inner',new T.SphereGeometry(1,16,12),0xaeb4b2,M(X-9,F1+1.6,-64.6,.12,0,0,.42,.66,.46)); b.add('inner',new T.SphereGeometry(1,14,10),0xaeb4b2,M(X-9,F1+2.42,-64.55,0,0,0,.31,.33,.31)); b.add('inner',new T.ConeGeometry(.16,.42,8),0xc9b48a,M(X-9,F1+2.4,-64.15,PI/2,0,0,.6,1,1.2)); for(const s of [-1,1]) b.add('glow',new T.TorusGeometry(.75+.3*s,.012,4,24),0xbfe9ee,M(X-9,F1+.6,-64.6,PI/2)); }
    for(const s of [-1,1]) sgn(b,north?'wToS':'wToN',2.6,X+s*3.9,F1+2.85,-57.9,0,true,2.3);
    // timber walls where the garden meets the shops
    for(const s of [-1,1]) b.std('inner',0xcdb48c,.14,3.4,8,X+s*15,F1,-62);
    /* ground floor: back of house in eight rooms */
    inFrame(fr,g,()=>{ k.rooms(g,fr,x0,x1,north); });
    /* roof */
    const RY=x=>roof(x-X+22), m=()=>r.m.clone(); const cz=[[-35.7,-.25],[-39,.12],[-44,.42],[-50.6,.6]],core=[[-56.6,.6],[-60,.82],[-66,1]];
    inFrame(fr,r,()=>{ const mm=r.m.clone(); seg(r,x0-3,x1+3,RY,[cz],mm);
      seg(r,x0-3,X-15,RY,[core],mm,3); seg(r,X+15,x1+3,RY,[core],mm,3);
      for(const [a,e] of [[x0-3,X-49],[X-49,X],[X,X+49],[X+49,x1+3]]) r.add('glass',shell(a,e,[[-50.6,.55],[-53.6,.95],[-56.6,.55]],RY,12,false),GL);
      for(let x=x0-3;x<=x1+3;x+=5.5) for(const s of [-1,1]) r.beam('metal',FR,.1,.16,[x,RY(x)+.55,-53.6+s*3],[x,RY(x)+.95,-53.6]);
      // glass vault over the garden
      const vz=(q)=>[-56.6-9.4*q,17.2+3.6*Math.sin(q*PI/2)-1.9*(1-q)]; const vp=[0,.2,.45,.7,1].map(q=>{ const [z,y]=vz(q); return [z,y-14.5]; }); r.add('glass',shell(X-15,X+15,vp,()=>14.5,1,false),GL);
      for(let i=0;i<=6;i++) for(let q=0;q<4;q++){ const a=vp[q],e=vp[q+1]; r.beam('metal',FR,i%6?.09:.2,.2,[X-15+i*5,14.5+a[1],a[0]],[X-15+i*5,14.5+e[1],e[0]]); } for(const p of vp) r.box('metal',FR,30,.12,.12,X,14.5+p[1],p[0]);
      for(const s of [-1,1]){ const sh=new T.Shape([[-56.6,14.6],...vp.map(p=>[p[0],14.5+p[1]]),[-66,15]].map(p=>new T.Vector2(-p[0],p[1]))),gg=new T.ShapeGeometry(sh); gg.rotateY(PI/2); r.add('glass',gg.toNonIndexed(),GL,M(X+s*15,0,0)); }
      // upper glass
      const gaps=[[x0,X],[X,x1]]; for(const [a,e] of gaps) r.add('glass',wavy(a,e,-36.05,F1+3.3,RY,-.6,40),GL);
      let i=0; for(let x=x0;x<=x1+.1;x+=2.74,i++){ const y=RY(x)-.55; r.box('metal',FR,i%4?.08:.22,y-F1-3.3,i%4?.12:.34,x,(y+F1+3.3)/2,-36.05); } for(const y of [F1+5.6,F1+7.9]) r.box('metal',FR,192,.07,.1,X,y,-36.05);
      for(const e of [x0,x1]) r.box('glass',GL,.03,6.6,30,e,F1+6.6,-51);
      for(const q of [-88,-44,0,44,88]) for(const d of [0]){ const x=X+q+d,y=RY(x); r.cyl('inner',CR,.34,6.2,x,F1+3.1,-49.9,0,0,14,.8); for(const [dx,dz] of [[-5,-4],[5,-4],[-5,6],[5,6],[0,-6]]) r.bar('inner',CR,.13,[x,F1+6,-49.9],[x+dx,RY(x+dx)-.1,-49.9+dz],6); }
      for(let x=x0+8;x<x1;x+=11) for(const z of [-40,-46]){ r.bar('imetal',DK,.015,[x,F1+6.6,z],[x,RY(x)-.1,z],4); r.cyl('glow',0xffe3b0,.5,.12,x,F1+6.5,z,0,0,14); r.cyl('imetal',hue,.55,.2,x,F1+6.66,z,0,0,14,.6); }
      // plant and the big letter on the roof
      for(const q of [-70,-34,34,70]){ r.rbox('solid',0xc9d0d2,5,1.5,3,X+q,16.2,-60.5,.08); for(const s of [-1.3,1.3]) r.cyl('metal',0x8b9396,.85,.3,X+q+s,17.05,-60.5,0,0,14); }
      { const y=18.6; r.box('solid',NV,7.4,7.4,.5,X-24,y,-39.5); r.sign('con'+I.name,6.8,6.8,X-24,y,-39.22); r.sign('con'+I.name,6.8,6.8,X-24,y,-39.78,PI); for(const s of [-2.4,2.4]) r.bar('metal',0x6b7478,.08,[X-24+s,14.4,-39.5],[X-24+s,y-2,-39.5],5); }
    });
    for(let x=x0+8;x<x1;x+=22){ const q=L.world(x,-40); k.lamp(q.x,F1+6.5,q.z,0xffdca8,3.5,8); }
  });
});

/* ================================================================ the air train: beam, legs, arch, three stations */
{ const A=L.air,X=A.x,y=A.yA,Q=[0,1].map(()=>({})), WH=0xe9e8e1, TA=0x12868a, YE=0xffc93d, bs=isl[0].b0, bt=k.b1, br=k.bR, C=A.C;
  // the two beams: a slim box girder with a coloured edge and a power rail, 4 m pieces
  for(const N of A.lines){ const S=N.at(1e9,Q[0])&&N.sI+20, n=Math.ceil(S/4); for(let i=0;i<n;i++){ const p=N.at(i*S/n,Q[0]),q=N.at((i+1)*S/n,Q[1]),b=q.z<-34?bt:isl[N.j].b0,P0=o=>[p.x,p.y+o,p.z],P1=o=>[q.x,q.y+o,q.z]; b.beam('solid',WH,.95,1.1,P0(-1.55),P1(-1.55)); b.beam('solid',TA,1.0,.14,P0(-1.2),P1(-1.2)); b.beam('metal',0x8b9396,.5,.1,P0(-.98),P1(-.98)); }
    for(const v of [.2,S-.2]){ const q=N.at(v,Q[0]),b=v<1?bt:isl[N.j].b0; b.box('solid',YE,1.8,1.3,.5,q.x,q.y-.5,q.z); b.box('glow',0xff5a3c,.5,.14,.54,q.x,q.y-.1,q.z); } }
  // legs that carry both tracks. feet painted for the tug drivers
  const foot=(b,x,z,r=1)=>{ b.cyl('solid',YE,.78*r,1.1,x,.55,z,0,0,14); b.cyl('solid',0x22262a,.8*r,.26,x,.55,z,0,0,14); };
  A.legs.forEach(([z,w],i)=>{ const big=i>0,X=C(z),o=A.O(z),t=A.yA-(z>146?.05:0)-2.1; for(const s of [-1,1]){ bs.bar('solid',WH,big?.62:.5,[X+s*w,0,z],[X+s*(w+.1),t-4.6,z],14); bs.bar('solid',WH,big?.62:.5,[X+s*(w+.1),t-4.8,z],[X+s*(o-.3),t,z],14); foot(bs,X+s*w,z,big?1:.75); } bs.box('solid',WH,o*2+1.6,big?.9:.7,big?1.5:1.1,X,t-.2,z); });
  for(const N of A.lines) for(const z of A.piers){ const b=isl[N.j].b0,x=N.X(z),t=N.Y(z)-2.1; b.cyl('solid',WH,.55,t,x,t/2,z,0,0,14); b.cyl('solid',WH,1.0,1.2,x,t-.5,z,Math.PI,0,14,.5); foot(b,x,z,.95); }
  // one slim arch holds up the 112 m between the legs, so the taxi lanes stay clear
  { const z0=A.z0,z1=A.z1,n=28,yy=u=>13.6+20*4*u*(1-u),zz=u=>z0+(z1-z0)*u,pt=(u,d=0)=>[C(zz(u)),yy(u)+d,zz(u)]; for(let i=0;i<n;i++){ const a=i/n,e=(i+1)/n; bs.beam('solid',0xf6f5f0,1.0,.85,pt(a),pt(e)); bs.beam('solid',OR,1.04,.12,pt(a,-.3),pt(e,-.3)); }
    for(let i=1;i<14;i++){ const u=i/14,z=zz(u),X=C(z),t=A.yA-1.5; bs.box('solid',WH,19.6,.5,.6,X,t-.35,z); for(const s of [-1,1]) bs.bar('metal',0xdfe4e4,.07,[X+s*.2,yy(u)-.3,z],[X+s*7.9,t-.1,z],5); if(i%2) bs.box('glow',0xfff0d2,.3,.05,.3,X,t-.32,z); }
    for(const u of [.34,.5,.66]){ const q=pt(u,.6); bs.cyl('glow',0xff3b2a,.16,.35,...q,0,0,8); k.lamp(q[0],q[1]+.2,q[2],0xff3b2a,2.6,1); } }
  /* a row of glass platform gates along z at x. sd: which way the platform lies */
  const gates=(b,x,yy,zc,sd)=>{ for(let i=0;i<10;i++){ const z=zc-18+i*4,len=2.4; b.box('glass',GL,.04,1.25,len,x,yy+.65,z); b.box('imetal',FR,.1,.07,len,x,yy+1.28,z); for(const q of [-1,1]) b.box('imetal',FR,.12,1.35,.09,x,yy+.67,z+q*len/2); b.box('glow',0x6fe0a0,.13,.05,.12,x,yy+1.33,z+len/2); } b.box('gloss',YE,.14,.024,38,x+sd*.42,yy+.002,zc); };
  /* ---- the main station: top floor of the terminal, right above the way out of security */
  { const b=bt,o=L.over[0],HW=o.hw,PW=7.55,zc=A.zA,za=-73,zb=-27,w0=-70.6,w1=-55.1,ym=(za+zb)/2,yf=12.75;
    P.esc(b,B1,[X,F1,o.z0],[X,y,o.z1],[[-2.25,1],[-.75,1],[.75,-1],[2.25,-1]],1.1);
    // structural floor, open over the escalators; the platform stands on it between the two tracks
    const slab=(x0,x1,z0,z1)=>b.box('solid',CR,x1-x0,.35,z1-z0,(x0+x1)/2,yf,(z0+z1)/2); slab(X-HW,X-3.3,za,w1); slab(X+3.3,X+HW,za,w1); slab(X-HW,X+HW,w1,zb); slab(X-3.3,X+3.3,za,w0);
    const plat=(x0,x1,z0,z1)=>{ b.box('solid',CR,x1-x0,.4,z1-z0,(x0+x1)/2,y-.21,(z0+z1)/2); b.box('inner',0xd9d0bd,x1-x0,.02,z1-z0,(x0+x1)/2,y,(z0+z1)/2); }; for(const s of [-1,1]){ const u=X+s*3.2,v=X+s*PW; plat(Math.min(u,v),Math.max(u,v),-70.4,w1); } plat(X-PW,X+PW,w1,-29.4);
    for(const s of [-1,1]){ b.box('solid',TA,.1,.3,41,X+s*PW,y-.2,-49.9); b.box('solid',CR,.14,1.9,41,X+s*(PW-.25),14.1,-49.9); b.box('solid',CR,.12,2.6,w1-w0,X+s*3.26,14.0,(w0+w1)/2); b.box('metal',OR,.14,.1,w1-w0,X+s*3.26,12.75,(w0+w1)/2); gates(b,X+s*(PW-.05),y,zc,-s); b.box('gloss',TA,.7,.024,38,X+s*5.6,y,zc);
      b.box('glass',GL,.03,1.05,w1-w0-.3,X+s*3.25,y+.55,(w0+w1)/2); b.box('imetal',FR,.08,.07,w1-w0-.3,X+s*3.25,y+1.1,(w0+w1)/2); for(let z=w0;z<w1;z+=2.2) b.box('imetal',FR,.05,1.05,.05,X+s*3.25,y+.54,z);
      b.box('glass',GL,PW-3.2,1.05,.03,X+s*(PW+3.2)/2,y+.55,-70.3); b.box('imetal',FR,PW-3.2,.07,.08,X+s*(PW+3.2)/2,y+1.1,-70.3); }
    for(const s of [-1,1]) b.box('solid',CR,PW-3.1,2.0,.14,X+s*(PW+3.2)/2,14.05,-70.35); b.box('solid',CR,PW*2-.4,2.0,.14,X,14.05,-29.45); for(const s of [-1,1]) b.box('solid',CR,HW-PW+.2,2.0,.14,X+s*(HW+PW)/2,11.9+1.7,za+.1);
    b.box('glass',GL,6.5,1.05,.03,X,y+.55,w0); b.box('imetal',FR,6.5,.07,.08,X,y+1.1,w0); b.box('glass',GL,PW*2,1.15,.03,X,y+.6,-29.5); b.box('imetal',FR,PW*2,.07,.08,X,y+1.2,-29.5);
    for(let z=-70;z<-28;z+=7) for(const s of [-1,1]) b.box('glow',0xffe9c4,3.4,.04,.35,X+s*7.2,yf-.19,z); for(let z=-52;z<-36;z+=5) b.box('glow',0xffe9c4,4,.04,.35,X,yf-.19,z);
    // on the platform
    for(const z of [-47.5,-41,-34.5]) for(const s of [-1,1]){ P.bench(b,X+s*.5,y,z,2.2,s*PI/2); } for(const z of [-44.2,-37.7]){ P.planter(b,X,y,z,2.2,1.1,z&3); } for(const s of [-1,1]){ P.plant(b,X+s*2.6,y,-30.4,2.4,1); P.plant(b,X+s*5.6,y,-69.6,1.8,0); P.bin(b,X+s*2.4,y,-46); sgn(b,s<0?'wToB':'wToC',3.0,X+s*5.3,y+2.7,-57,PI,true,2.45); sgn(b,s<0?'wToB':'wToC',3.0,X+s*5.3,y+2.7,-39,PI,true,2.45); }
    board(b,'dep','f1',2.6,1.3,X,y+2.7,-50.6,PI); b.std('imetal',DK,.14,2.1,.14,X,y,-50.5);
    // where one comes out of security
    sgn(b,'wAir',5.2,X,F1+3.25,-71.9,PI,'wExit',2.9);
    // legs of the south end lean on the terminal; no columns in the tug lane
    for(const s of [-1,1]) for(const q of [3.3,9]) { b.beam('solid',WH,.45,.55,[X+s*q,y-7.4,-36.2],[X+s*q,yf-.2,-28.6]); } b.box('solid',WH,HW*2,.5,.8,X,yf-.3,-28.2);
    // the hall: white ribs and glass, a clean arch out of the roof
    const N=16,yb=13,rise=11.6,pr=[]; for(let i=0;i<=N;i++){ const a=PI*i/N,c=Math.cos(a),n=Math.sin(a); pr.push([-Math.sign(c)*Math.pow(Math.abs(c),.8)*HW,yb+rise*Math.pow(n,.86)]); } const fl=z=>z>-31?1+.06*(z+31)/4:1, V=(i,z,g=1)=>[X+pr[i][0]*g*fl(z),yb+(pr[i][1]-yb)*g*fl(z),z];
    const strip=(i0,i1,key,col,z0,z1)=>{ const p=[],id=[],n=i1-i0; for(const z of [z0,z1]) for(let i=i0;i<=i1;i++) p.push(...V(i,z)); for(let i=0;i<n;i++) id.push(i,i+n+1,i+1,i+1,i+n+1,i+n+2); if(key==='solid') id.push(...id.slice().reverse()); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setIndex(id); g.computeVertexNormals(); br.add(key,g,col); };
    const zs=[za,-68,-63,-58,-53,-48,-43,-38,-33.5,zb]; for(let i=0;i<zs.length-1;i++) strip(0,N,'glass',GL,zs[i],zs[i+1]); strip(6,10,'solid',0xf0f3f2,za,-64);
    zs.forEach((z,q)=>{ const end=q===0||q===zs.length-1; for(let i=0;i<N;i++){ br.beam(end?'solid':'metal',0xf6f5f0,end?.9:.22,end?.7:.42,V(i,z),V(i+1,z)); if(end) br.beam('metal',OR,.94,.14,V(i,z,1.03),V(i+1,z,1.03)); } if(!end) for(const s of [-1,1]) br.box('glow',0xffe9c4,.16,.1,3,X+s*5.2,yb+rise*.93-.55,z+1.5); });
    for(const i of [2,4,6,8,10,12,14]) for(let q=0;q<zs.length-1;q++) br.beam('metal',FR,.1,.14,V(i,zs[q]),V(i,zs[q+1])); for(const s of [-1,1]) br.box('metal',OR,.3,.4,zb-za,X+s*HW,yb+1.5,ym);
    // north gable closed with glass, south gable open for the trains, with the station's name above them
    { const g=new T.ShapeGeometry(new T.Shape(pr.map(p=>new T.Vector2(p[0],p[1])))); br.add('glass',g.toNonIndexed(),GL,M(X,0,za)); for(let i=2;i<N-1;i+=2) br.bar('metal',FR,.06,[X+pr[i][0],yb,za],[X+pr[i][0],pr[i][1],za],5); }
    { const h=20.0,sh=pr.filter(p=>p[1]>h).map(p=>[p[0]*1.05,p[1]*1.0+.4]),g=new T.ShapeGeometry(new T.Shape([[sh[0][0]-.7,h],...sh,[-sh[0][0]+.7,h]].map(p=>new T.Vector2(p[0],p[1])))); br.add('glass',g.toNonIndexed(),GL,M(X,0,zb)); br.box('solid',0xf6f5f0,19.4,.35,.5,X,h,zb); br.box('metal',OR,19.4,.1,.54,X,h-.2,zb); for(let x=-6;x<=6;x+=3) br.box('metal',FR,.1,3.6,.1,X+x,h+1.8,zb); br.box('solid',NV,12.4,1.75,.24,X,h+1.35,zb+.4); br.sign('stIsl',11.4,1.42,X,h+1.35,zb+.54); }
  }
  /* ---- stations at the ends of B and C: lobby on the promenade's level, platform upstairs */
  for(const N of A.lines){ const b=isl[N.j].b1,r=isl[N.j].bR,g=isl[N.j].b0,d=-N.e,E=N.end,x=v=>E+d*v,zc=259,F2=A.yI,mid=(a,e)=>E+d*(a+e)/2, nm=N.name;
    // lobby floor on columns
    b.box('solid',CR,7.2,.42,33,mid(.1,7.3),4.14,zc); b.box('metal',OR,7.24,.08,33.04,mid(.1,7.3),4.33,zc); b.box('inner',0xd9d0bd,7.1,.02,32.9,mid(.1,7.3),F1,zc);
    for(const z of [-15,-5,5,15]) for(const v of [6.4]) { g.cyl('solid',WH,.38,F1-.2,x(v),(F1-.2)/2,zc+z,0,0,14); b.cyl('inner',WH,.28,F2-F1-.3,x(v),(F1+F2-.3)/2,zc+z,0,0,12); } for(const z of [-13,13]){ g.cyl('solid',WH,.5,F2-2.1,x(9),(F2-2.1)/2,zc+z,0,0,14); g.cyl('solid',WH,.95,1.2,x(9),F2-2.6,zc+z,PI,0,14,.5); foot(g,x(9),zc+z,.9); }
    // glass round the lobby
    b.box('glass',GL,.03,F2-F1-.3,33,x(7.25),(F1+F2-.3)/2,zc); for(let z=-16.5;z<=16.5;z+=3) b.box('metal',FR,.12,F2-F1-.3,.1,x(7.25),(F1+F2-.3)/2,zc+z); for(const s of [-1,1]){ b.box('glass',GL,7.1,F2-F1-.3,.03,mid(.1,7.2),(F1+F2-.3)/2,zc+s*16.5); for(const v of [.2,2.6,4.9]) b.box('metal',FR,.1,F2-F1-.3,.12,x(v),(F1+F2-.3)/2,zc+s*16.5); }
    // escalators, one bank to each side of the concourse, and a landing between them
    for(const s of [-1,1]) P.esc(b,B1,[N.esc,F1,zc+s*12.7],[N.esc,F2,zc+s*2],[[.6*s,1],[-.6*s,-1]],.92);
    b.box('solid',CR,3.4,.3,4.0,mid(.1,3.5),F2-.16,zc); b.box('inner',0xd9d0bd,3.4,.02,4.0,mid(.1,3.5),F2,zc); for(const s of [-1,1]) for(const q of [[.1,.62],[2.9,3.5]]){ b.box('glass',GL,q[1]-q[0],1,.03,mid(q[0],q[1]),F2+.55,zc+s*1.95); }
    // platform
    b.box('solid',CR,4.1,.3,39,mid(3.45,7.55),F2-.16,zc); b.box('solid',TA,4.14,.12,39.04,mid(3.45,7.55),F2-.1,zc); b.box('inner',0xd9d0bd,4.0,.02,38.9,mid(3.45,7.55),F2,zc); b.box('gloss',TA,.5,.024,38,x(6.1),F2,zc); gates(b,x(7.5),F2,zc,-d);
    for(const s of [-1,1]){ b.box('glass',GL,.03,1,17.4,x(3.5),F2+.55,zc+s*10.75); b.box('imetal',FR,.07,.06,17.4,x(3.5),F2+1.08,zc+s*10.75); for(let z=2.2;z<=19.4;z+=2.9) b.box('imetal',FR,.05,1.05,.05,x(3.5),F2+.54,zc+s*z); b.box('glass',GL,4,1.1,.03,mid(3.5,7.5),F2+.6,zc+s*19.4); P.plant(b,x(4.2),F2,zc+s*18.6,1.6,1); for(const z of [6.5,13]) P.bench(b,x(4.05),F2,zc+s*z,1.8,d*PI/2); }
    sgn(b,'wToA',3.0,mid(3.5,7.5),F2+2.4,zc-9,0,true); sgn(b,'wToA',3.0,mid(3.5,7.5),F2+2.4,zc+9,0,true); sgn(b,'wI'+N.j+'N',2.3,mid(.2,3.3),F2+2.4,zc-2.2,0,true); sgn(b,'wI'+N.j+'S',2.3,mid(.2,3.3),F2+2.4,zc+2.2,0,true);
    for(const s of [-1,1]){ P.planter(b,x(5.4),F1,zc+s*3.2,2.4,1.1,s+3); P.plant(b,x(6.3),F1,zc+s*8.5,2.4,1); P.bench(b,x(6.4),F1,zc+s*11,1.8,d*PI/2); } board(b,'dep','f1',2.2,1.1,x(6.9),F1+2.6,zc,-d*PI/2);
    // canopy: a wing of glass and timber over platform and track
    for(let z=-18;z<=18;z+=6){ r.cyl('metal',WH,.13,3.2,x(3.75),F2+1.6,zc+z,0,0,10); r.beam('metal',FR,.12,.22,[x(.1),F2+3.05,zc+z],[x(10.9),F2+3.5,zc+z]); if(z<18) r.box('glow',0xffe9c4,1.6,.05,.12,x(5.6),F2+3.1,zc+z+3); } { const q=Math.atan2(.45,10.8)*d; r.at(M(mid(.1,10.9),F2+3.4,zc,0,0,q),()=>{ r.box('glass',GL,10.9,.05,40,0,0,0); r.box('solid',TA,.24,.3,40.2,d*5.5,0,0); }); }
    r.box('solid',NV,.24,1.3,10,x(11.05),F2+3.5,zc); r.sign('con'+nm,1.2,1.2,x(11.19),F2+3.5,zc-4.2,d*PI/2); r.sign('stIsl',7.4,.92,x(11.19),F2+3.5,zc+.5,d*PI/2);
    k.lamp(x(5),F2+2.9,zc-8,0xffdca8,3,7); k.lamp(x(5),F2+2.9,zc+8,0xffdca8,3,7); }
  for(const z of [-62,-50,-36]) for(const s of [-1,1]) k.lamp(X+s*5,y+3.4,z,0xffdca8,1.7,9);
}

/* ================================================================ bag tunnel sheds */
L.portal.forEach((p,i)=>{ const f=i, b=b0; inFrame(f,b,()=>b.at(M(p.x,0,p.z),()=>{ b.box('solid',0xcfcec6,12,.4,7.6,0,4.3,0); b.box('metal',OR,12.1,.16,7.7,0,4.05,0); for(const s of [-1,1]) b.std('solid',0xcfcec6,12,4.1,.35,0,0,s*3.65); b.std('solid',0xcfcec6,.35,4.1,7.3,-5.85,0,0);
  b.quad('gloss',0x0c0e10,-5.7,-3.45,2.2,3.45,.05); b.box('solid',0x0c0e10,.05,3.9,7,-5.6,2,0); for(let q=0;q<5;q++) b.box('glow',0xffc46a,.06,.1,.5,-5+q*2,3.7,(q%2?3.4:-3.4)); for(const s of [-1,1]) for(let q=0;q<6;q++) b.box('solid',q%2?0x22262a:0xf2c21c,.45,.6,.5,5.95,.3+q*.6,s*3.62);
  b.at(M(6.1,4.55,0,0,PI/2),()=>{ b.box('solid',NV,6,1.1,.2,0,.3,0); b.sign('wTun',5.6,.7,0,.3,.115); }); })); });
};
