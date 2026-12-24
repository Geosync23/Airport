/* Fourteen glass jet bridges. AL.W.jets(ctx) -> [{set(v 0..1)}]. Positions come from AL.jetPose (jetpath.js), so people walking AL.jetPoint stay on the floor. */
AL.W.jets=ctx=>{
const T=THREE,M=AL.M,W=AL.W,L=AL.L,{Batch,cell,txt,cells}=W, TEAL=0xbfe3e6, FR=0xf1f4f4, DK=0x39464f, OR=0xf2742b, NV=0x1b2a49;
const group=new T.Group(); group.name='jetbridges'; ctx.group.add(group);
for(let i=0;i<L.NG;i++) cell('gate'+i,128,128,(c,w,h)=>{ c.fillStyle='#f7b718'; c.fillRect(0,0,w,h); c.fillStyle='#15181b'; c.font='800 92px Helvetica,Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(L.gateName(i),w/2,h*.55,w*.9); });

/* ---- fixed part: corridor over the service road, rotunda, column */
const st=new Batch();
for(let i=0;i<L.NG;i++){ const fm=L.fm(L.frOf(i).k); st.at(M(fm.x,0,fm.z,0,fm.r),()=>{ const j=L.jet(i), x=j.door[0], z0=-36.1, z1=j.rot[2]-1.35, y0=j.door[1], y1=j.rot[1]; const yy=z=>y0+(y1-y0)*(z+36)/(j.rot[2]+36), w=2.5, h=2.55, a=[x,yy(z0),z0], b=[x,yy(z1),z1], up=(p,d,dx=0)=>[p[0]+dx,p[1]+d,p[2]];
  st.beam('solid',DK,w+.16,.2,up(a,-.11),up(b,-.11)); st.beam('gloss',0x8e9aa0,w-.1,.02,up(a,-.005),up(b,-.005));  st.beam('gloss',OR,.1,.022,up(a,-.004,-.9),up(b,-.004,-.9)); st.beam('gloss',OR,.1,.022,up(a,-.004,.9),up(b,-.004,.9));
  for(const s of [-1,1]){ st.beam('metal',FR,.1,.12,up(a,.06,s*w/2),up(b,.06,s*w/2)); st.beam('metal',FR,.1,.14,up(a,h,s*w/2),up(b,h,s*w/2)); st.beam('metal',0xc4cdd0,.05,.06,up(a,1.0,s*w/2),up(b,1.0,s*w/2)); st.beam('glow',0xffe9c4,.05,.04,up(a,h-.1,s*(w/2-.12)),up(b,h-.1,s*(w/2-.12)));
    st.beam('glass',TEAL,.03,h-.12,up(a,h/2+.03,s*w/2),up(b,h/2+.03,s*w/2)); }
  st.beam('glass',TEAL,w,.03,up(a,h+.05),up(b,h+.05));
  for(let k=0;k<=5;k++){ const z=z0+(z1-z0)*k/5,y=yy(z); for(const s of [-1,1]) st.box('metal',FR,.09,h,.07,x+s*w/2,y+h/2,z); st.box('metal',FR,w,.08,.07,x,y+h+.02,z); }
  // rotunda
  const [rx,ry,rz]=j.rot; st.cyl('solid',DK,1.72,.22,rx,ry-.12,rz,0,0,20); st.cyl('gloss',0x9aa5aa,1.62,.03,rx,ry-.012,rz,0,0,20); st.cyl('metal',FR,1.75,.16,rx,ry+2.62,rz,0,0,20); st.cyl('metal',OR,1.78,.07,rx,ry+2.52,rz,0,0,20); st.add('glow',new T.TorusGeometry(1.2,.035,4,24),0xffe9c4,M(rx,ry+2.5,rz,Math.PI/2));
  const o=new T.CylinderGeometry(1.68,1.68,2.45,20,1,true,Math.PI*.0+.62*Math.PI+.0,Math.PI*.36); // west side
  st.add('glass',o,TEAL,M(rx,ry+1.25,rz,0,Math.PI*.7-.62*Math.PI+Math.PI*.36,0)); 
  st.add('glass',new T.CylinderGeometry(1.68,1.68,2.45,10,1,true,0,Math.PI*.36),TEAL,M(rx,ry+1.25,rz,0,Math.PI*.42,0));
  for(const q of [1.32,1.66,2.0,2.36, -1.3,-1.7,-2.05,-2.3]) st.cyl('metal',FR,.045,2.5,rx+1.68*Math.sin(q),ry+1.25,rz+1.68*Math.cos(q),0,0,6);
  st.cyl('metal',0xdfe5e6,.42,ry-.2,rx,(ry-.2)/2,rz,0,0,16); st.cyl('solid',0xf2c21c,.5,1,rx,.5,rz,0,0,16); st.cyl('solid',0x22262a,.505,.22,rx,.62,rz,0,0,16); st.cyl('solid',0x9b9a94,1.1,.16,rx,.08,rz,0,0,16);
  for(const s of [-1,1]) st.box('metal',0xdfe5e6,.24,ry-.1,.3,x+s*.95,(ry-.1)/2+.05,-36.5);
  // gate number cube on the rotunda roof
  st.cyl('metal',DK,.08,.7,rx,ry+2.95,rz,0,0,8); st.box('solid',0x15181b,1.5,1.5,1.5,rx,ry+3.95,rz); for(let k=0;k<4;k++) st.sign('gate'+i,1.38,1.38,rx+.76*Math.sin(k*Math.PI/2),ry+3.95,rz+.76*Math.cos(k*Math.PI/2),k*Math.PI/2);
  // docking guidance display on the terminal wall
  const gx=L.gx(i); st.box('solid',0x15191c,1.7,2.3,.3,gx,6.2,-35.75); st.sign('gate'+i,1,1,gx,6.75,-35.58); st.box('glow',0xffb62e,.12,.8,.02,gx,5.7,-35.59); st.box('glow',0x4cff7a,.7,.08,.02,gx,5.2,-35.59);
}); }
st.build(null,group,{chunk:210,x0:-115,name:'jetfix'});

/* ---- moving part, instanced: 3 telescoping sections, cab, posts, bogie, stairs */
const N=L.NG, mk=(b,n)=>{ const out=[],g={}; for(const e of b.list){ const k=e.key==='glass'?'g':'s'; (g[k]||=new Batch()).list.push(e); } for(const k in g){ const m=new T.InstancedMesh(g[k].geometry(),k==='g'?W.mats.instG:W.mats.inst2,n); m.frustumCulled=false; m.castShadow=k==='s'; m.receiveShadow=k==='s'; if(k==='g') m.renderOrder=26; m.instanceMatrix.setUsage(T.DynamicDrawUsage); group.add(m); out.push(m); } return out; };
const tun=k=>{ const w=2.42-k*.17,h=2.5-k*.1,b=new Batch(); // unit length along +z, scaled to fit
  b.box('solid',DK,w+.1,.16,1,0,-.1,.5); b.box('gloss',0x9aa5aa,w-.06,.02,1,0,-.01-.004*k,.5); b.box('metal',0xc3ccd0,.5,.1,1,0,h+.14,.5);
  for(const s of [-1,1]){ b.box('metal',FR,.09,.12,1,s*w/2,.06,.5); b.box('metal',k===1?OR:FR,.09,.13,1,s*w/2,h,.5); b.box('metal',0xc4cdd0,.04,.05,1,s*w/2,1,.5); b.box('glow',0xffe9c4,.05,.04,1,s*(w/2-.12),h-.1,.5); b.box('glass',TEAL,.02,h-.1,1,s*w/2,h/2+.03,.5); for(const q of [.012,.25,.5,.75,.988]) b.box('metal',FR,.075,h,q<.02||q>.98?.03:.014,s*w/2,h/2,q); }
  b.box('glass',TEAL,w,.02,1,0,h+.05,.5); for(const q of [.012,.5,.988]) b.box('metal',FR,w,.08,q===.5?.016:.03,0,h+.03,q); return b; };
const secs=[0,1,2].map(k=>mk(tun(k),N));
const cab=mk((()=>{ const b=new Batch(),h=2.55, x0=-1.45,x1=.95,z0=-1.95,z1=1.15; // aircraft side +x
  const fl=new T.Shape([[x0,z1],[x1,z1],[x1,z0],[.0,z0],[x0,-.45]].map(p=>new T.Vector2(p[0],-p[1]))); const slab=t=>{ const g=new T.ExtrudeGeometry(fl,{depth:t,bevelEnabled:false}); g.rotateX(-Math.PI/2); return g; };
  b.add('solid',slab(.2),DK,M(0,-.215,0)); b.add('gloss',slab(.02),0x9aa5aa,M(0,-.022,0)); b.add('metal',slab(.14),FR,M(0,h,0)); b.box('metal',OR,x1-x0+.06,.09,.05,(x0+x1)/2,h-.02,z1+.02); b.box('solid',NV,1.1,.45,.9,-.3,h+.36,.2); b.cyl('glow',0xffa21c,.09,.2,.6,h+.24,.8,0,0,10);
  b.box('solid',DK,.75,.1,2.3,1.28,-.08,-.35); b.box('solid',0xf2c21c,.08,.03,2.0,1.62,-.03,-.2);
  const wall=(ax,az,bx,bz)=>{ const l=Math.hypot(bx-ax,bz-az),r=Math.atan2(-(bz-az),bx-ax),cx=(ax+bx)/2,cz=(az+bz)/2; b.at(M(cx,0,cz,0,r),()=>{ b.box('glass',TEAL,l,h-.1,.02,0,h/2,0); b.box('metal',FR,l,.12,.08,0,.06,0); b.box('metal',FR,l,.05,.05,0,1,0); for(const s of [-1,1]) b.box('metal',FR,.08,h,.08,s*(l/2-.02),h/2,0); if(l>1.8) b.box('metal',FR,.06,h,.06,0,h/2,0); }); };
  wall(x0,z1,x1,z1); wall(x0,-.1,x0,z1); wall(.3,z0,x1,z0); b.box('glow',0xffe9c4,1.6,.04,.12,-.1,h-.05,.5);
  b.box('solid',0x2a3136,.35,1.1,.5,.7,.55,.85); b.box('glow',0x4cc7e8,.25,.18,.02,.66,1.15,.6,-.5);          // operator's desk
  // bellows that follow the fuselage
  const per=[],hw=1.42,top=2.6; for(let i=0;i<=6;i++) per.push([-hw,top*i/6-.05]); for(let i=1;i<=8;i++) per.push([-hw+2*hw*i/8,top-.05]); for(let i=1;i<=6;i++) per.push([hw,top*(1-i/6)-.05]);
  const K=11,p=[],id=[],n=per.length; for(let k=0;k<=K;k++){ const o=(k%2?0:.12),t=k/K; for(const [x,y] of per){ const wz=-12.76-.4+x,wy=3.46+y,q=AL.sec(wz+AL.S0),r=(wy-AL.CY-q.c)/q.h,skin=-q.w*Math.sqrt(Math.max(.05,1-r*r)),end=(skin-.05)+3.55-.95; const nz=Math.abs(x)>1.4?Math.sign(x)*o:0,ny=y>2.5?o:0; p.push(.95+t*end,y+ny,-.4+x+nz); } }
  for(let k=0;k<K;k++) for(let i=0;i<n-1;i++){ const a=k*n+i,c=a+n; id.push(a,a+1,c,a+1,c+1,c, a,c,a+1,a+1,c,c+1); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setIndex(id); const f=g.toNonIndexed(); f.computeVertexNormals(); f.deleteAttribute('uv'); b.add('inner',f,0x46535d); return b; })(),N);
const posts=mk((()=>{ const b=new Batch(); for(const s of [-1,1]){ b.box('metal',0xdfe5e6,.26,1,.3,s*1.38,.5,0); b.box('solid',0xf2c21c,.3,.22,.34,s*1.38,.62,0); } return b; })(),N);
const bogie=mk((()=>{ const b=new Batch(); b.box('solid',0x4a565e,3.1,.3,.5,0,.72,0); b.box('solid',0xf2c21c,1.9,.42,.8,0,.62,0); for(const s of [-1,1]) for(const q of [.3,.78]) b.wheel(s*q,.45,0,.45,.3,0xe2e8e9); return b; })(),N);
const beamT=mk((()=>{ const b=new Batch(); b.box('metal',0xdfe5e6,3.05,.26,.36,0,-.3,0); return b; })(),N);
const stair=mk((()=>{ const b=new Batch(),H=3.46,n=16; b.box('metal',0xaab2b5,1,.07,1,-1.98,H-.06,.5); for(let i=0;i<n;i++) b.box('metal',i%2?0xaab2b5:0x9aa4a8,.3,.05,.9,-2.6-i*.28,H-.06-(i+1)*H/(n+1),.5); for(const s of [0,1]){ b.beam('metal',0xf2c21c,.06,.16,[-2.48,H-.14,s*.94+.03],[-2.6-n*.28,.05,s*.94+.03]); b.beam('metal',FR,.05,.05,[-2.48,H+.95,s*.94+.03],[-2.6-n*.28,1.1,s*.94+.03]); for(let i=0;i<=4;i++){ const t=i/4; b.bar('metal',FR,.022,[-2.48-t*4.6,H-.1-t*(H-.2),s*.94+.03],[-2.48-t*4.6,H+.95-t*(H-.15),s*.94+.03],5); } } return b; })(),N);

const m=new T.Matrix4(),m2=new T.Matrix4(),fms=L.FR.map(f=>{ const q=L.fm(f.k); return M(q.x,0,q.z,0,q.r); }),mw=new T.Matrix4(),put=(ms,i,x)=>{ x=mw.multiplyMatrices(fms[L.frOf(i).k],x); for(const q of ms){ q.setMatrixAt(i,x); q.instanceMatrix.needsUpdate=true; } }, e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),pv=new T.Vector3(),sv=new T.Vector3();
return Array.from({length:N},(_,i)=>{ let cur=-1; const o={v:0,set(v){ v=v<0?0:v>1?1:v; o.v=v; if(Math.abs(v-cur)<1e-5) return; cur=v; const p=AL.jetPose(i,v), a=1.45, b=p.len-1.05, r=Math.atan2(p.cab[0]-p.rot[0],p.cab[2]-p.rot[2]), sl=(p.cab[1]-p.rot[1])/p.len, at=s=>pv.set(p.rot[0]+Math.sin(r)*s,p.rot[1]+sl*s,p.rot[2]+Math.cos(r)*s);
    e.set(-Math.atan(sl),r,0); q.setFromEuler(e); const cs=Math.cos(Math.atan(sl)); for(let k=0;k<3;k++){ const s0=a+(b-a)*k/3-(k?.12:0),s1=a+(b-a)*(k+1)/3; put(secs[k],i,m.compose(at(s0),q,sv.set(1,1,(s1-s0)/cs))); }
    put(cab,i,m.makeTranslation(...p.cab)); put(stair,i,m.compose(pv.set(...p.cab),q.identity(),sv.set(1,p.cab[1]/3.46,1)));
    e.set(0,r,0); q.setFromEuler(e); at(p.len-1.9); const y=pv.y; put(beamT,i,m.compose(pv,q,sv.set(1,1,1))); pv.y=.7; put(posts,i,m.compose(pv,q,sv.set(1,y+.9-.7,1))); pv.y=0; put(bogie,i,m.compose(pv,q,sv.set(1,1,1))); } }; o.set(i===L.HERO?1:0); return o; });
};
