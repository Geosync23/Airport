/* The kerbs, drawn. Upstairs: planted median and a second drop-off road. Ground: the shuttle island and the pickup centre with app-ride rows A to E, upper parking decks at both ends of the car park.
   Runs after w_link.js and wraps the hooks of W.land. Land-side coordinates, positions in L.curb. People: free ways are the crossings (L.zebras) and the middle of every island. */
{
const T=THREE,M=AL.M,W=AL.W,L=AL.L.LAND,H=L.H,F1=L.F1,PI=Math.PI,TAU=PI*2,P=W.props,C=L.curb;
const FR=0xf1f4f4,DK=0x39464f,OR=0xf2742b,NV=0x1b2a49,CR=0xf4efe4,TL=0x3f8f93,GL=0xbfe3e6,WD=0xb98553,WD2=0x8a5f3c,YE=0xffc93d,SOIL=0x4a3728,WARM=0xffe2b0;
const GR=[0x5f9a48,0x3f7a3c,0x79ad52,0x4b8640,0x8fb85a],X=q=>H+q,old={...W.land};
const gx=(x,w=3.6)=>[-27,27].every(q=>Math.abs(x-q)>w)&&Math.abs(x+62)>w; // clear of the ground crossings
W.land.pave=k=>{ old.pave(k); const {asph,conc,marks,C:K}=k,Wt=K.white,Y=K.yel||Wt;
  for(const [z1,z0] of C.rideIsl) conc.rect(H-128,z1,H+128,z0,K.walk); conc.rect(H-128,-166.6,H+128,-162.6,K.walk);
  const zeb=(x,z0,z1,w=2.2)=>{ for(let z=z0+.5;z<z1-.3;z+=1.0) marks.rect(x-w,z,x+w,z+.5,Wt); };
  for(const x of C.low) zeb(X(x),-144.2,-135.4); for(const x of [-27,27]){ zeb(X(x),-161.6,-149.4); for(const z of C.rideZ) zeb(X(x),z-3.5,z+3.5); }
  for(const s of C.shut){ marks.line([[X(s.x)-4.6,-149.3],[X(s.x)-4.6,-152],[X(s.x)+4.6,-152],[X(s.x)+4.6,-149.3]],.12,Wt); }
  C.rows.forEach((r,q)=>{ const s=r.z>r.isl?1:-1,a=r.z-s*1.15,e=r.z+s*1.05; for(const x of C.stalls) for(const d of [-3,3]) marks.line([[X(x)+d,a],[X(x)+d,e]],.11,Wt); });
  for(const z of C.rideZ) for(let x=-124;x<124;x+=1) if(((x+124)%7)===0&&gx(x,4)) marks.line([[X(x),z-.0],[X(x)+3,z]],.1,Wt); };
W.land.paint=(put,K)=>{ old.paint(put,K); for(const z of C.rideZ) for(const x of [-128,-14,14]) put('up',X(x),z,2,3.4,PI/2,K.white); for(const s of C.shut) put('BUS',X(s.x),C.busZ,3.4,1.6,PI/2,K.yel); };
W.land.trees=(put,rr)=>{ old.trees(put,rr); for(const s of [-1,1]) for(let i=0;i<9;i++) put(X(s*(9+i*13.4)),-201.6+(i%2)*2,.6,i%3===0); };
W.land.clear.push([H-130,-205,H+130,-162]);
W.land.build=k=>{ old.build(k); const {group,lamp}=k,g=W.layerUp,b=new W.Batch(),u=new W.Batch();
  const cl=(k,w,h,bg,fg,t,s=.6)=>W.cell(k,w,h,W.txt(bg,fg,t,{s})),hex=c=>'#'+c.toString(16).padStart(6,'0');
  cl('cApp',384,48,'#6b3fa0','#fff','App rides   A – E',.6); cl('cShut',384,48,'#2c66b8','#fff','Airport shuttles',.6); cl('cDrop',384,48,'#ffc93d','#15202a','Drop-off  •  Outer road',.56); cl('cBag',256,48,'#1b2a49','#fff','Kerbside bag drop',.56); C.shut.forEach(s=>cl('cs'+s.i,256,48,hex(s.c),'#fff',(s.i+1)+'   '+s.n,.56));
  C.rows.forEach((r,i)=>cl('cr'+i,96,96,hex(C.col[i]),'#fff',r.k,.8)); for(let i=1;i<=20;i++) cl('cn'+i,64,48,'#15202a','#fff',String(i),.72);
  const sgn=(q,k,w,x,y,z,ry=0,two=true)=>{ const c=W.cells[k],h=w/c.ar; q.at(M(x,y,z,0,ry,0),()=>{ q.box('solid',0x20282e,w+.12,h+.12,.12,0,0,0); q.sign(c,w,h,0,0,.066); if(two)q.sign(c,w,h,0,0,-.066,PI); }); };
  const tree=(q,x,y,z,h,i,kd='solid')=>{ q.cyl(kd,0x7a5a3c,.09,h*.6,x,y+h*.3,z,0,0,7,.7); for(let n=0;n<7;n++){ const a=n*2.4+i,r=n?h*.17:0; q.add(kd,P.leaf,GR[(n+i)%5],M(x+Math.cos(a)*r,y+h*(.66+.07*(n%4)),z+Math.sin(a)*r,0,a,.2,h*.19,h*.15,h*.19)); } };
  const bed=(q,x0,x1,y,z,w,i0,kd='solid')=>{ q.std(kd,CR,x1-x0,.45,w,(x0+x1)/2,y,z); q.box(kd,SOIL,x1-x0-.2,.03,w-.2,(x0+x1)/2,y+.45,z); const n=Math.max(2,Math.round((x1-x0)*1.5)); for(let i=0;i<n;i++) q.add(kd,P.leaf,(i+i0)%5===1?[0xf6d04a,0xe78fa8,0xf2742b][(i+i0)%3]:GR[(i+i0)%5],M(x0+.4+(x1-x0-.8)*i/(n-1),y+.62,z+((i*7)%5/5-.4)*(w-.5),0,i,0,.42,.34,.4)); };
  const bench=(q,x,y,z,l,ry)=>P.bench(q,x,y,z,l,ry);
  /* a light roof on Y-shaped posts: timber ribs under white, solar glass on every other bay */
  const roof=(q,x0,x1,y,z,w,h,col)=>{ const n=Math.max(1,Math.round((x1-x0)/6)),d=(x1-x0)/n; for(let i=0;i<=n;i++){ const x=x0+d*i; if(i<n){ const m=x+d/2; q.add(i%2?'glass':'solid',W.BOX,i%2?GL:0xf6f6f2,M(m,y+h+.16,z+w/4,-.1,0,0,d-.08,.08,w/2)); q.add(i%2?'glass':'solid',W.BOX,i%2?GL:0xf6f6f2,M(m,y+h+.16,z-w/4,.1,0,0,d-.08,.08,w/2)); if(i%2) for(let s=-1;s<2;s+=2) q.add('metal',W.BOX,0x26364f,M(m,y+h+.2,z+s*w/4,-s*.1,0,0,d-1.2,.03,w/2-.4)); q.box('glow',WARM,d-1.4,.04,.1,m,y+h-.02,z); } q.beam('solid',WD,.12,.2,[x,y+h+.02,z-w/2],[x,y+h+.1,z]); q.beam('solid',WD,.12,.2,[x,y+h+.1,z],[x,y+h+.02,z+w/2]); if(i%2===0||n===1){ q.cyl('metal',FR,.09,h-.8,x,y+(h-.8)/2,z,0,0,10); for(const s of [-1,1]) q.bar('metal',FR,.055,[x,y+h-.85,z],[x,y+h,z+s*w*.36],6); q.cyl('solid',col,.13,.9,x,y+.45,z,0,0,12); } } for(const s of [-1,1]) q.box('solid',col,x1-x0+.3,.16,.1,(x0+x1)/2,y+h+.04,z+s*(w/2+.02)); };

  /* ================================================================ upstairs: median and outer road */
  { const [ma,mb]=C.med,[oa,ob]=C.out,x0=L.kerb.x0,x1=L.kerb.x1,mz=(ma+mb)/2,fl=new P.Floor(F1,true); /* the road leaves the median out: two floors at one height would flicker */ fl.rect(x0,oa,x1,ma,6,0x5c6165); fl.rect(x0,ma,X(C.x0),-146,6,0x5c6165); fl.rect(X(C.x1),ma,x1,-146,6,0x5c6165); fl.rect(X(C.x0),ma,X(C.x1),mb,9,0xc9bfae); const m=fl.build(P.floorMat({roughness:.6}),g); if(m)m.renderOrder=0;
    u.box('solid',0xd2cfc6,x1-x0,.34,14.6,H,F1-.19,-153.3); for(const s of [-1,1]){ u.box('solid',CR,.24,.75,14.4,X(s*110),F1+.2,-153.4); u.box('metal',FR,.09,.07,14.4,X(s*110),F1+1.05,-153.4); }
    for(let x=x0+6;x<x1;x+=16){ b.cyl('solid',0xdedbd2,.42,F1-.36,x,(F1-.36)/2,-160.9,0,0,14); b.cyl('solid',0xf2c21c,.45,.8,x,.4,-160.9,0,0,14); u.box('glow',WARM,3,.05,.3,x+6,F1-.38,-155); }
    // kerb edge, crossings, bays
    const mk=new W.Flat(7),Wt=W.lin(0xf2f3ef),Ye=W.lin(0xf6c019); for(const z of [ma+.12,mb-.12]) mk.line([[X(C.x0),z],[X(C.x1),z]],.2,Ye); mk.line([[X(-88),-152.5],[X(88),-152.5]],.13,Wt,[2,2]); mk.line([[X(-104),-156.7],[X(104),-156.7]],.13,Wt,[3,4]); mk.line([[x0,-160],[x1,-160]],.13,Wt); for(const x of C.outX) for(const d of [-6.2,6.2]) mk.line([[X(x)+d,-152.5],[X(x)+d,-149.8]],.13,Wt);
    for(const x of C.up){ const w=x?2.4:3.4; for(const [z0,z1] of [[-160.2,-149.8],...(x?[[-145.4,-135.6]]:[])]) for(let q=-w;q<w;q+=.95) mk.rect(X(x)+q,z0,X(x)+q+.5,z1,Wt); if(!x) mk.line([[X(-7),-160],[X(-7),-150]],.35,Wt); }
    const mm=mk.build(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),g,1); mm.position.y=F1+.014;
    // what stands on the median: shelters, beds with trees, bag drop desks
    const cut=[[-91,-57],[-48.6,-4.6],[4.6,48.6],[57,91]]; cut.forEach(([a,e],j)=>{ let x=a+.6,i=0; while(x<e-3){ const l=i%2?Math.min(9.5,e-x):Math.min(5.4,e-x); if(l<2.4)break; if(i%2){ roof(u,X(x+.6),X(x+l-.6),F1,mz,3.3,2.7,[TL,OR][j%2]); bench(u,X(x+l/2),F1,mz-.45,2.4,0); bench(u,X(x+l/2),F1,mz+.45,2.4,PI); } else { bed(u,X(x),X(x+l-.4),F1,mz,1.5,i+j*3); tree(u,X(x+l/2-.2),F1+.4,mz,3.6,i+j*2); } x+=l; i++; } });
    for(const x of [-52.8+4.2,52.8-4.2,-4.4,4.4]) for(const s of [-1,1]) u.std('metal',DK,.1,1,.1,X(x),F1,mz+s*1.2);
    for(const x of [-70,-30,30,70]){ u.at(M(X(x),F1,-133.2),()=>{ P.counter(u,0,0,0,3,0,NV); u.box('solid',0x20282e,3.2,.62,.12,0,2.3,.2); u.sign('cBag',3,3*48/256,0,2.3,.13,PI); for(const s of [-1.4,1.4]) u.std('metal',DK,.07,2.1,.07,s,0,.2); }); }
    for(const x of [-100,-90]) {} { u.std('metal',DK,.2,4.6,.2,X(-101),F1,-146.4); u.box('metal',DK,.16,.16,9,X(-101),F1+4.6,-150.8); sgn(u,'cDrop',6,X(-101),F1+4.1,-153,-PI/2,false); } u.box('solid',0xf2c21c,.6,.7,2,X(C.x0+.6),F1+.35,mz); u.box('solid',0xf2c21c,.6,.7,2,X(C.x1-.6),F1+.35,mz);
    for(let x=-84;x<=84;x+=24){ u.std('metal',DK,.09,4.2,.09,X(x),F1,mz+1.5); u.box('glow',WARM,.4,.08,2.4,X(x),F1+4.2,mz); lamp(X(x),F1+4,mz,0xffd9a0,5,8); } }

  /* ================================================================ ground: shuttle island */
  { const [a,e]=C.isl,z=(a+e)/2; for(const s of [-1,1]) b.box('solid',0xf2c21c,212,.05,.16,H,.03,s<0?a+.12:e-.12);
    C.shut.forEach((s,i)=>{ const x=X(s.x),w=4.6; b.box('solid',0xf6f6f2,w*2,.1,2.2,x,2.72,-146.2); b.box('solid',s.c,w*2+.1,.3,.1,x,2.66,-147.34); b.box('glow',WARM,w*2-1,.04,.12,x,2.65,-146.2); for(const q of [-1,1]){ b.std('metal',DK,.1,2.7,.1,x+q*(w-.2),0,-145.3); b.std('metal',DK,.1,2.7,.1,x+q*(w-.2),0,-147.1); b.box('glass',GL,.03,1.7,1.5,x+q*(w-.2),1.35,-146.1); } b.box('glass',GL,w*2-.6,1.7,.03,x,1.35,-145.25); for(const q of [-2.2,2.2]) bench(b,x+q,0,-145.8,2.6,0); sgn(b,'cs'+i,4.6,x,3.12,-147.4,0); b.std('solid',s.c,.5,2.5,.16,x+w+.6,0,-148.2); b.sign('cn'+(i+1),.42,.32,x+w+.6,2.15,-148.29,PI); b.sign('cn'+(i+1),.42,.32,x+w+.6,2.15,-148.11); });
    for(const [p,q] of [[-104,-100],[-72.6,-66.5],[-57.4,-54],[-22,-6],[6,22],[45,46.8],[58,60.4],[86.5,104]]) if(q-p>3){ bed(b,X(p),X(q),0,z-.3,1.5,p|0); tree(b,X((p+q)/2),.4,z-.3,2.9,p|0); } sgn(b,'cShut',5,X(-20),3.1,-148.6,0); for(const q of [-22,-18]) b.std('metal',DK,.1,2.8,.1,X(q),0,-148.6); sgn(b,'cApp',5,X(33),3.1,-148.6,0); for(const q of [31,35]) b.std('metal',DK,.1,2.8,.1,X(q),0,-148.6); }

  /* ================================================================ pickup centre */
  for(const s of [-1,1]) for(let i=0;i<5;i++){ const p=34+i*18.4; bed(b,X(s>0?p:-p-15),X(s>0?p+15:-p),0,-165.2,1.3,i*3); for(const q of [3,11]) tree(b,X(s*(p+q)),.4,-165.2,3.2,i+q); }
  C.rideIsl.forEach(([z1,z0],i)=>{ const zm=i===2?-198:(z0+z1)/2; for(const s of [-1,1]){ for(let j=0;j<3;j++){ const a=33.5+j*29.6,e=a+26; const rw=C.rows.filter(r=>r.isl<z0&&r.isl>z1); roof(b,X(s>0?a:-e),X(s>0?e:-a),0,zm,i===2?3:3.6,2.95,C.col[C.rows.indexOf(rw[(j+i)%rw.length])]); for(let q=0;q<4;q++){ const x=X(s*(a+4+q*6.1)); if(q%2) bench(b,x,0,zm,2.6,q%4===1?0:PI); else { b.std('solid',CR,2.8,.5,1.0,x,0,zm); for(let n=0;n<5;n++) b.add('solid',P.leaf,GR[(n+q)%5],M(x-1+n*.5,.62,zm+(n%2?.2:-.2),0,n,0,.4,.36,.38)); } } lamp(X(s*(a+13)),2.8,zm,0xffdca8,5,8); } } });
  C.rows.forEach((r,i)=>{ const f=r.z>r.isl?1:-1,z=r.z-f*1.55; for(const s of [-1,1]) for(const q of [31.6,77,119.6]){ const x=X(s*q),zz=r.isl+f*.9; b.std('solid',C.col[i],1.0,3.9,.24,x,0,zz); for(const t of [-1,1]) b.sign('cr'+i,.86,.86,x,3.3,zz+t*.125,t>0?0:PI); b.box('glow',WARM,1.04,.05,.28,x,3.92,zz); }
    C.stalls.forEach((x,n)=>{ b.std('metal',DK,.07,1.15,.07,X(x)-2.7,0,z); b.box('solid',C.col[i],.6,.5,.07,X(x)-2.7,1.35,z); for(const t of [-1,1]) b.sign('cn'+(n+1),.5,.375,X(x)-2.7,1.35,z+t*.042,t>0?0:PI); b.box('solid',0xf2c21c,5.6,.04,.14,X(x),.03,r.z-f*1.22); }); });
  // the little square in the middle, around the feet of the train station: trees, kiosk, phones to charge
  for(const [z1,z0] of C.rideIsl.slice(0,2)){ const zm=(z0+z1)/2; for(const s of [-1,1]) bed(b,X(s*17-3.4),X(s*17+3.4),0,zm,1.4,zm|0); bench(b,X(-8),0,zm,2.6,0); bench(b,X(8),0,zm,2.6,PI); }
  for(const s of [-1,1]){ b.at(M(X(s*20),0,-200.4),()=>{ b.cyl('solid',s<0?0x6b3fa0:0x2f8f93,1.9,1.05,0,.52,0,0,0,20); b.cyl('solid',CR,2.05,.08,0,1.08,0,0,0,20); b.cyl('metal',DK,.1,2.7,0,1.35,0,0,0,8); for(let i=0;i<12;i++){ const t=i/12*TAU; b.add('solid',new T.CylinderGeometry(.5,3,.5,1,1,true,t,TAU/12),i%2?0xfbf6ea:(s<0?0x6b3fa0:0xf2742b),M(0,2.95,0)); } }); sgn(b,s<0?'cApp':'cShut',3,X(s*20),2.5,-198.4,0); }
  sgn(b,'cApp',6,X(-137),5.6,-165.6,0); sgn(b,'cApp',5,X(-27),3.4,-164.6,0); sgn(b,'cApp',5,X(27),3.4,-164.6,0); for(const x of [-27,27]) for(const q of [-2.6,2.6]) b.std('metal',DK,.1,3.2,.1,X(x+q),0,-164.6);

  /* ================================================================ upper decks at both ends of the car park. the cars on them are real ones (LS.bays) */
  { const K=L.deckP,p=K.x0,q=K.x1,y=K.y,za=K.ais[0],mk=new W.Flat(7),Wt=W.lin(0xf2f3ef),st=K.stair; for(const s of [-1,1]){ const xm=X(s*(p+q)/2),w=q-p; b.box('solid',0x9aa0a2,w,.3,K.z0-K.z1,xm,y-.15,(K.z0+K.z1)/2); for(const z of [K.z0,K.z1]){ b.box('solid',CR,w,.9,.2,xm,y+.4,z); b.box('metal',OR,w,.1,.24,xm,y+.9,z); } b.box('solid',CR,.2,.9,K.z0-K.z1,X(s*q),y+.4,(K.z0+K.z1)/2);
      for(const [z0,z1] of [[K.z0,st.z+1],[st.z-1,za+3],[za-3,K.z1]]) b.box('solid',CR,.2,.9,z0-z1,X(s*p),y+.4,(z0+z1)/2);
      for(let x=p+2;x<=q;x+=13.5) for(const z of [-221.6,-210,-230,-242.2]) b.cyl('solid',0xdedbd2,.28,y-.3,X(s*x),(y-.3)/2,z,0,0,10);
      for(const r of K.rows) for(let n=0;n<=r.n;n++){ const x=X(s*(r.x-1.5+n*3)); mk.line([[x,r.z-2.5],[x,r.z+2.5]],.1,Wt); }
      for(const z of K.ais) for(let x=p+6;x<K.turn-3;x+=6) mk.line([[X(s*x),z],[X(s*(x+2.6)),z]],.1,Wt); for(let n=0;n<6;n++) mk.rect(X(s*K.foot)-1.1,-228.6-n*.95+.0,X(s*K.foot)+1.1,-228.1-n*.95,Wt);
      b.beam('solid',0x9aa0a2,5.9,.28,[X(s*(p-.1)),y-.15,za],[X(s*(p-20)),-.1,za]); b.beam('solid',0xf2f3ef,.1,.02,[X(s*(p-.4)),y-.045,za],[X(s*(p-19)),.062,za]); for(const t of [-2.95,2.95]) b.beam('solid',CR,.18,.7,[X(s*(p-.1)),y+.3,za+t],[X(s*(p-20)),.3,za+t]);
      { const n=14,d=(st.top-st.foot)/n; for(let i=0;i<n;i++) b.box('solid',i%2?0xcfcabd:0xdedbd2,d+.12,.16,1.8,X(s*(st.top-(i+.5)*d)),y-.08-i*y/n,st.z); for(const t of [-1,1]){ b.beam('solid',DK,.1,.26,[X(s*st.top),y-.3,st.z+t*.92],[X(s*st.foot),.1,st.z+t*.92]); b.beam('metal',OR,.07,.07,[X(s*st.top),y+.95,st.z+t*.92],[X(s*st.foot),1.05,st.z+t*.92]); for(let i=0;i<=4;i++) b.std('metal',DK,.06,1,.06,X(s*(st.top-i*(st.top-st.foot)/4)),y-i*y/4,st.z+t*.92); } }
      for(const x of [p+14,p+42]) for(const z of [-229.2]) { b.cyl('metal',0x59656c,.08,4.4,X(s*x),y+2.2,z,0,0,6); for(const t of [-1,1]) b.box('glow',0xfff0d2,.3,.05,1.4,X(s*x),y+4.4,z+t*1.1); lamp(X(s*x),y+4.2,z,0xffd9a0,6,8); } }
    const mm=mk.build(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),group,1); mm.position.y=y+.014; }
  b.build(null,group,{chunk:90,x0:60,name:'curb'}); u.build(null,g,{chunk:140,x0:-60,name:'curbU'});
};
}
