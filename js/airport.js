/* Puffin Bay airport: land, sea, pavement, runways, tower, hangars, scenery, lights, pushback tug.
   Everything is procedural. AL.buildAirport() -> {group, update(dt,S), jetway, tug}. Needs ap/layout.js, ap/jetpath.js, ap/w_core.js,
   and (all optional, called here when present) ap/w_land.js, ap/terminal.js, ap/w_jets.js.

   Ground surfaces are all exactly coplanar at y=0 and never z-fight: they are painted in a fixed order
   (renderOrder 10..19, after all other opaque objects, depth-tested but not depth-written) and a final
   invisible plane then writes the ground depth. */
{
const T = THREE, M = AL.M, TAU = Math.PI*2;
const lin = hex => new T.Color(hex);
/* ------------------------------------------------------------------ noise */
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return AL.lerp(AL.lerp(hash(i,j),hash(i+1,j),u),AL.lerp(hash(i,j+1),hash(i+1,j+1),u),v);};
const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+7,z*2.1)*.28+noise(x*4.3,z*4.3+3)*.17;

/* ------------------------------------------------------------------ world layout */
const CX=700, R=8500, MAP=17200;                       // centre and radius of the land disc
const coast=x=>AL.lerp(980,-1700,AL.smooth(2750,5000,x))+130*Math.sin(x/640)+60*Math.sin(x/233+1)+22*Math.sin(x/71);
const ISLES=[[-1500,3900,620,95],[1700,5000,900,150],[5200,1500,520,80],[3300,2500,240,42],[-4300,2900,700,110]];
/* height of the hills; 0 over the airfield, the flight path and the sea */
const height=(x,z)=>{
  let h=0;
  const dx=Math.max(-700-x,0,x-2500), dz=z<0?Math.max(0,-z-322):Math.max(0,z-800), d=Math.hypot(dx,dz);
  const land=AL.smooth(120,1100,coast(x)-z), path=AL.smooth(350,1500,Math.abs(z-AL.L.rwL.z)-Math.max(0,-x-3500)*.0);
  h+=AL.smooth(900,4800,d)*land*path*(40+330*Math.pow(fbm(x/1500+4,z/1500+9),1.5)+45*fbm(x/420,z/420));
  for(const [ix,iz,r,hh] of ISLES){ const q=Math.hypot(x-ix,z-iz)/r*(1.1-.35*noise(x/260,z/260)); if(q<1) h=Math.max(h,hh*(1-q*q)*(1-q*q)*(.7+.6*noise(x/170,z/170))); }
  return h;
};

AL.buildAirport = () => {
const W=AL.W, L=AL.L, {Batch,Flat,prof,arc,DECAL,CYL,SPH,BOX,cells,cell,txt}=W, mats=W.mats;
const group=new T.Group(); group.name='airport';
const rnd=AL.rng(77), rr=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)];

/* ------------------------------------------------------------------ signs */
{
  const R={s:.8,border:'#fff'}, Y={s:.8,border:'#ffd21a'};
  cell('hL',256,96,txt('#b3141b','#fff','09L-27R',{...R,s:.62})); cell('hR',256,96,txt('#b3141b','#fff','09R-27L',{...R,s:.62}));
  cell('locA',96,96,txt('#111','#ffd21a','A',Y)); cell('locL',96,96,txt('#111','#ffd21a','L',Y)); cell('loc1',96,96,txt('#111','#ffd21a','A1',{...Y,s:.6})); cell('loc9',96,96,txt('#111','#ffd21a','A9',{...Y,s:.6}));
  cell('dirA1',224,96,txt('#ffd21a','#111','← A1',{s:.7})); cell('dirRamp',288,96,txt('#ffd21a','#111','APRON ↑',{s:.6})); cell('dirA9',224,96,txt('#ffd21a','#111','A9 →',{s:.7})); cell('dirA',192,96,txt('#ffd21a','#111','A ↑',{s:.7}));
  cell('hang1',512,96,txt('#22516b','#eaf3f6','PUFFIN TECHNIK',{s:.58})); cell('hang2',512,96,txt('#dfe4e6','#b63a2c','BAY AERO SERVICES',{s:.5}));
  cell('cargo',512,96,txt('#1b2a49','#ffb14a','PUFFIN BAY CARGO',{s:.56})); cell('kitchen',512,96,txt('#f7f7f4','#c0452f','GULL & FORK KITCHENS',{s:.5}));
  cell('fuelf',384,96,txt('#0c8a5b','#fff','BAYFUEL  JET A-1',{s:.5})); cell('fire',512,96,txt('#a81e1e','#fff','AIRPORT FIRE & RESCUE',{s:.45}));
  cell('ops',256,64,txt('#ffffff','#1d2730','PBY OPERATIONS',{s:.45})); cell('slow',160,64,txt('#ffffff','#b3141b','20',{border:'#b3141b'}));
}
const puffin=W.puffin=(c,x,y,s)=>{ c.save(); c.translate(x,y); c.scale(s,s);     // little logo
  c.fillStyle='#14202b'; c.beginPath(); c.ellipse(0,8,26,34,.12,0,TAU); c.fill(); c.beginPath(); c.arc(4,-26,19,0,TAU); c.fill();
  c.fillStyle='#fff'; c.beginPath(); c.ellipse(9,12,18,26,.12,0,TAU); c.fill(); c.beginPath(); c.ellipse(11,-26,11,12,0,0,TAU); c.fill();
  c.fillStyle='#f36a21'; c.beginPath(); c.moveTo(19,-36); c.quadraticCurveTo(44,-32,42,-20); c.lineTo(20,-15); c.fill();
  c.fillStyle='#ffc83d'; c.fillRect(24,-34,4,18); c.fillStyle='#14202b'; c.beginPath(); c.arc(12,-29,3.2,0,TAU); c.fill();
  c.fillStyle='#f36a21'; c.fillRect(-6,40,9,6); c.fillRect(8,40,9,6); c.restore(); };
cell('name',1024,176,(c,w,h)=>{ c.clearRect(0,0,w,h); puffin(c,70,88,1.7); c.fillStyle='#fff'; c.font='800 150px "Helvetica Neue",Helvetica,Arial,sans-serif'; c.textBaseline='middle'; c.fillText('PUFFIN BAY',150,94,860); });

/* ------------------------------------------------------------------ materials */
/* `lit` adds a share of the surface colour as self light: floodlit ground at night */
const uFlood=W.U.uFlood, uRoom=W.U.uRoom;
const lit=(m,u=uFlood)=>{ m.onBeforeCompile=s=>{ s.uniforms.uSelf=u; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSelf;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uSelf;'); }; return m; };
const speck=(c,w,h,n,dark,light,a)=>{ const r=AL.rng(n); for(let i=0;i<n;i++){ c.fillStyle=`rgba(${r()<.5?dark:light},${a*r()})`; const s=1+r()*2; c.fillRect(r()*w,r()*h,s,s);} };
const asphaltTex=AL.canvas(512,512,(c,w,h)=>{ c.fillStyle='#c9c9c9'; c.fillRect(0,0,w,h); speck(c,w,h,26000,'70,70,72','255,255,255',.42);
  const r=AL.rng(5); for(let i=0;i<14;i++){ c.strokeStyle='rgba(60,60,64,.28)'; c.lineWidth=1.2; c.beginPath(); let x=r()*w,y=r()*h; c.moveTo(x,y); for(let k=0;k<9;k++){x+=(r()-.5)*70;y+=(r()-.5)*70;c.lineTo(x,y);} c.stroke(); } },{repeat:[1,1]});
const concreteTex=AL.canvas(1024,1024,(c,w,h)=>{ const r=AL.rng(9), n=4, q=w/n;
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const v=196+r()*26|0; c.fillStyle=`rgb(${v},${v-1},${v-6})`; c.fillRect(i*q,j*q,q,q);
    for(let k=0;k<5;k++){ const x=(i+r())*q,y=(j+r())*q,s=30+r()*90,g=c.createRadialGradient(x,y,0,x,y,s); g.addColorStop(0,`rgba(${r()<.6?'120,116,108':'240,240,236'},.12)`); g.addColorStop(1,'rgba(128,128,120,0)'); c.fillStyle=g; c.fillRect(i*q,j*q,q,q);} }
  speck(c,w,h,30000,'110,108,104','245,245,240',.16);
  for(let i=0;i<=n;i++){ c.fillStyle='rgba(84,81,75,.6)'; c.fillRect(i*q-1.5,0,3,h); c.fillRect(0,i*q-1.5,w,3); c.fillStyle='rgba(255,255,255,.2)'; c.fillRect(i*q+2,0,2,h); c.fillRect(0,i*q+2,w,2); }
},{repeat:[1,1]});
const wearTex=AL.canvas(512,512,(c,w,h)=>{ c.fillStyle='#f2f2f2'; c.fillRect(0,0,w,h); const r=AL.rng(3); for(let i=0;i<5200;i++){ const v=60+r()*120|0; c.fillStyle=`rgba(${v},${v},${v},${.5*r()})`; const s=1+r()*3; c.fillRect(r()*w,r()*h,s,s*(1+r()*2)); } },{data:true,repeat:[1,1]});
const flatMat=(o)=>new T.MeshStandardMaterial({vertexColors:true,roughness:.93,depthWrite:false,...o});

/* ------------------------------------------------------------------ land: macro map + near detail */
const woods=[], fieldsRnd=AL.rng(21);
const macro=AL.canvas(2048,2048,(c,W)=>{
  const k=W/MAP, X=x=>(x-CX+MAP/2)*k, Z=z=>(z+MAP/2)*k, r=fieldsRnd;
  c.fillStyle='#6f8a45'; c.fillRect(0,0,W,W);
  const greens=['#7c9a4a','#6b8a3f','#8aa552','#93a559','#a9a763','#c0ae6b','#5f7f3c','#84994d','#78934a','#b3b06a'];
  for(let gx=-9000;gx<10200;gx+=420) for(let gz=-9000;gz<9000;gz+=330){       // patchwork of fields
    const x=gx+noise(gx,gz)*160, z=gz+noise(gz,gx)*140; if(z>coast(x)-20) continue;
    c.save(); c.translate(X(x),Z(z)); c.rotate((noise(gx/1900,gz/1900)-.5)*1.1); c.fillStyle=greens[r()*greens.length|0]; c.globalAlpha=.85;
    const w=(400+r()*110)*k,h=(300+r()*90)*k; c.fillRect(-w/2,-h/2,w,h);
    c.globalAlpha=.16; c.fillStyle='#3e5426'; if(r()<.6) for(let i=0;i<w;i+=4) c.fillRect(-w/2+i,-h/2,1.6,h);
    c.globalAlpha=.8; c.strokeStyle='#4a6630'; c.lineWidth=1.8; c.strokeRect(-w/2,-h/2,w,h); c.restore(); }
  for(let i=0;i<230;i++){ const x=CX+(r()-.5)*15000, z=-8000+r()*13000; if(z>coast(x)-120||(x>-1500&&x<2900&&z>-632&&z<860)) continue;
    const s=60+r()*170; woods.push([x,z,s]); for(let j=0;j<9;j++){ c.fillStyle=pick(['#46632f','#3f5b2b','#4e6c35']); c.beginPath(); c.arc(X(x+(r()-.5)*s*1.5),Z(z+(r()-.5)*s*1.5),s*.55*k,0,TAU); c.fill(); } }
  c.save(); c.shadowColor='#718c46'; c.shadowBlur=26; c.fillStyle='#718c46'; c.fillRect(X(-1500),Z(-492),4400*k,1342*k); c.restore();   // airfield grass
  for(let i=0;i<54;i++){ c.fillStyle=i%2?'rgba(255,255,200,.05)':'rgba(30,60,10,.07)'; c.fillRect(X(-1500),Z(90+i*13),4400*k,13*k); }
  const path=(pts,w,col)=>{ c.strokeStyle=col; c.lineWidth=w*k; c.lineJoin='round'; c.lineCap='round'; c.beginPath(); pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1]))); c.stroke(); };
  path([[-420,-227],[-900,-224],[-1300,-130],[-1900,140],[-2600,120],[-4200,-400],[-7000,-650]],14,'#8d8d88'); path([[820,-227],[1900,-235],[2500,-330],[2900,-700],[3300,-1250]],14,'#8d8d88'); path([[-300,-542],[-160,-900],[-60,-1700],[300,-2600],[100,-4200],[500,-8000]],14,'#8d8d88');
  path([[-7000,-700],[-4000,-820],[-1800,-640],[-160,-900],[1500,-800],[3000,-1100],[3600,-1500],[4200,-2600]],12,'#8d8d88');
  const cp=(o)=>Array.from({length:160},(_,i)=>{const x=-8400+i*115;return [x,coast(x)+o];});
  const below=(o,col,a=1)=>{ c.globalAlpha=a; c.fillStyle=col; c.beginPath(); c.moveTo(0,W); cp(o).forEach(p=>c.lineTo(X(p[0]),Z(p[1]))); c.lineTo(W,W); c.closePath(); c.fill(); c.globalAlpha=1; };
  below(-55,'#9fa766',.7); below(-34,'#dccb9c'); below(0,'#cdb988');
  path(cp(-120).slice(30,104),9,'#93928c');
  for(const [x,z,s] of ISLES){ c.fillStyle='#b9ab86'; c.beginPath(); c.arc(X(x),Z(z),s*1.2*k,0,TAU); c.fill(); c.fillStyle='#6f8648'; c.beginPath(); c.arc(X(x),Z(z),s*.8*k,0,TAU); c.fill(); }
});
macro.wrapS=macro.wrapT=T.ClampToEdgeWrapping;
const grassTex=AL.canvas(512,512,(c,w,h)=>{ c.fillStyle='#bcbcbc'; c.fillRect(0,0,w,h); const r=AL.rng(8);
  for(let i=0;i<90;i++){ const x=r()*w,y=r()*h,s=20+r()*70; for(const ox of [-w,0,w]) for(const oy of [-h,0,h]){ const g=c.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,s); const l=r()<.5; g.addColorStop(0,l?'rgba(235,235,210,.22)':'rgba(110,110,100,.22)'); g.addColorStop(1,'rgba(180,180,170,0)'); c.fillStyle=g; c.fillRect(0,0,w,h);} }
  for(let i=0;i<24000;i++){ const v=r()<.5?90+r()*50:215+r()*40; c.strokeStyle=`rgba(${v},${v},${v*.86},.35)`; c.lineWidth=1; const x=r()*w,y=r()*h; c.beginPath(); c.moveTo(x,y); c.lineTo(x+(r()-.5)*5,y-2-r()*5); c.stroke(); } },{data:true,repeat:[1,1]});
const landMat=o=>{ const m=new T.MeshStandardMaterial({map:macro,roughness:1,...o});
  m.onBeforeCompile=s=>{ s.uniforms.uDet={value:grassTex};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW; uniform sampler2D uDet;')
      .replace('#include <map_fragment>','#include <map_fragment>\nfloat dA=texture2D(uDet,vW.xz/7.3).r, dB=texture2D(uDet,vW.zx/61.).r, dC=texture2D(uDet,vW.xz/390.).r;\ndiffuseColor.rgb*=(.45+.75*dA)*(.5+.68*dB)*(.6+.55*dC);'); };
  return m; };
{
  const g=new T.CircleGeometry(R,64); g.rotateX(-Math.PI/2); g.translate(CX,0,0);
  const uv=g.attributes.uv,p=g.attributes.position; for(let i=0;i<p.count;i++) uv.setXY(i,(p.getX(i)-CX)/MAP+.5,.5-p.getZ(i)/MAP);
  const land=new T.Mesh(g,landMat({depthWrite:false})); land.renderOrder=10; land.receiveShadow=true; group.add(land);
  const depth=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false})); depth.position.y=-.03; depth.renderOrder=19; group.add(depth);
  // hills and islands, sharing the same map
  const n=124, st=MAP/n, pos=[],uvs=[],idx=[],hs=[];
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ const x=CX-MAP/2+i*st, z=-MAP/2+j*st, h=height(x,z)*AL.smooth(R,R-900,Math.hypot(x-CX,z)); hs.push(h); pos.push(x,h-1.5,z); uvs.push((x-CX)/MAP+.5,.5-z/MAP); }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1; if(Math.max(hs[a],hs[b],hs[c],hs[d])>1.6) idx.push(a,c,b,b,c,d); }
  const hg=new T.BufferGeometry(); hg.setAttribute('position',new T.Float32BufferAttribute(pos,3)); hg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2)); hg.setIndex(idx); hg.computeVertexNormals();
  group.add(new T.Mesh(hg,landMat({})));
}
/* sea: ripple normals drift slowly */
const rippleTex=AL.canvas(256,256,(c,w,h)=>{ const im=c.createImageData(w,h), H=(x,y)=>{let v=0;for(const [a,b,p,q] of [[3,2,0,1],[-5,4,1.3,.7],[7,-3,2,.5],[-2,9,.4,.45],[11,6,2.2,.28],[-9,-12,1,.25]]) v+=q*Math.sin((a*x/w+b*y/h)*TAU+p); return v;};
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const dx=H(x+1,y)-H(x-1,y), dy=H(x,y+1)-H(x,y-1), i=(y*w+x)*4; im.data[i]=128-dx*170; im.data[i+1]=128+dy*170; im.data[i+2]=235; im.data[i+3]=255; } c.putImageData(im,0,0); },{data:true,repeat:[1,1]});
{
  const mk=(off,color,o,order)=>{ const s=new Flat(46), pts=[]; for(let i=0;i<=200;i++){ const x=CX-R+i*2*R/200, e=Math.sqrt(Math.max(0,R*R-(x-CX)**2)), z=Math.max(-e,Math.min(e,coast(x)+off)); pts.push([x,z,e]); }
    for(let i=0;i<200;i++) s.quad([pts[i][0],pts[i][1]],[pts[i+1][0],pts[i+1][1]],[pts[i+1][0],pts[i+1][2]],[pts[i][0],pts[i][2]],lin(0xffffff));
    s.build(flatMat({color,roughness:.28,envMapIntensity:.55,normalMap:rippleTex,normalScale:new T.Vector2(.5,.5),...o}),group,order); };
  mk(0,0x4fa7a6,{},11); mk(26,0x2f8795,{...DECAL,opacity:.75},11.2); mk(80,0x1c5f7c,{...DECAL,opacity:.8},11.4);
}

/* ------------------------------------------------------------------ pavement */
const C={asph:lin(0x76746f),asph2:lin(0x6a6966),shoulder:lin(0x8b8a80),conc:lin(0xb9b7b0),conc2:lin(0xa9a8a3),road:lin(0x5f5f5f),walk:lin(0xb8b2a4),white:lin(0xf2f3ef),yel:lin(0xf6c019),red:lin(0xc92a22),black:lin(0x1c1d20),blue:lin(0x2c66b8),grav:lin(0x9b9283)};
const shoulder=new Flat(9), asph=new Flat(11), conc=new Flat(30), marks=new Flat(7);
const corner=(F,x,z,sx,sz,r,col)=>{ const pts=[[x,z]]; for(let i=0;i<=12;i++){ const a=i/12*Math.PI/2; pts.push([x+sx*r*(1-Math.sin(a)),z+sz*r*(1-Math.cos(a))]); } F.poly(pts,col); };
const RW=[L.rwL,L.rwR], TA=L.twyA, DX=L.conn.dep, AX=L.conn.arr, AP=L.apron;
const curveR=arc(830,L.rwR.z-70,70,Math.PI/2,0,22);                 // rapid exit from 09R on to x=900
// shoulders
const LZ=L.lanesZ, RN=L.rwL.z, RS=L.rwR.z, LN=LZ[0]-12, LSO=LZ[3]+12;
const FP=(k,x,z)=>{ const f=L.FR[k]; return [f.ox+f.s*x,f.oz+f.s*z]; };            // frame-local point -> world
for(const r of RW) shoulder.rect(r.x0-8,r.z-30,r.x1+8,r.z+30,C.shoulder);
shoulder.rect(DX-18,57,960,LZ[1]+18,C.shoulder); shoulder.rect(DX-18,LZ[2]-18,960,LZ[3]+18,C.shoulder); shoulder.rect(DX-18,110,DX+18,RN-25,C.shoulder); shoulder.rect(AX-18,110,AX+18,RS-70,C.shoulder); shoulder.line([[790,RS],...curveR],36,C.shoulder);
for(const s of [-1,1]){ corner(shoulder,DX+s*18,RN-30,s,-1,34,C.shoulder); corner(shoulder,AX+s*18,RN-30,s,-1,34,C.shoulder); corner(shoulder,AX+s*18,RN+30,s,1,34,C.shoulder); for(const X of [DX,AX]){ corner(shoulder,X+s*18,LZ[1]+18,s,1,34,C.shoulder); corner(shoulder,X+s*18,LZ[2]-18,s,-1,34,C.shoulder); corner(shoulder,X+s*18,LZ[3]+18,s,1,34,C.shoulder); } }
// runways, taxiways, connectors
for(const r of RW) asph.rect(r.x0,r.z-22.5,r.x1,r.z+22.5,C.asph2);
for(const z of LZ){ asph.rect(z===118||z===443?TA.x0:DX-12,z-12,AP.x0,z+12,C.asph); asph.rect(AP.x1,z-12,z===118||z===443?TA.x1:AX+12,z+12,C.asph); }
asph.rect(AP.x0,52,AP.x1,141,C.asph); asph.rect(AP.x0,377,AP.x1,AP.z1,C.asph);
asph.rect(DX-12,63,DX+12,RN-22,C.asph); asph.rect(AX-12,63,AX+12,RS-70,C.asph); asph.line([[790,RS],...curveR],24,C.asph);
for(const s of [-1,1]){ corner(asph,DX+s*12,RN-22.5,s,-1,34,C.asph); corner(asph,AX+s*12,RN-22.5,s,-1,34,C.asph); corner(asph,AX+s*12,RN+22.5,s,1,34,C.asph); for(const X of [DX,AX]){ corner(asph,X+s*12,LZ[1]+12,s,1,30,C.asph); corner(asph,X+s*12,LZ[2]-12,s,-1,30,C.asph); corner(asph,X+s*12,LZ[3]+12,s,1,30,C.asph); } }
// aprons: concrete stands, asphalt taxilanes
conc.rect(AP.x0,AP.z0,AP.x1,52,C.conc); conc.rect(AP.x0,141,AP.x1,377,C.conc);
for(const I of L.ISL){ asph.rect(I.x0-24,I.z0-8.6,I.x1+24,I.z1+8.6,C.road); }
// service road along the terminal, depot road in the east, fire station forecourt
asph.rect(-262,-36.6,860,AP.z0,C.road); asph.rect(540,-128,557,-36,C.road); asph.rect(-262,AP.z0,-190,63,C.asph); asph.rect(-190,14,AP.x0,28,C.road);
conc.rect(557,-128,860,-36,C.conc2); conc.rect(AP.x1,AP.z0,860,63,C.conc2); conc.rect(-300,-88,-114,-36,C.conc2);
if(W.land) W.land.pave({asph,conc,marks,C});
const pave=o=>flatMat({map:asphaltTex,...o});
shoulder.build(pave(),group,12); asph.build(lit(pave()),group,13); conc.build(lit(flatMat({map:concreteTex,roughness:.88})),group,13.5);

/* stains and rubber: soft dark decals */
const blobTex=AL.canvas(256,128,(c,w,h)=>{ c.fillStyle='#000'; c.fillRect(0,0,w,h); const r=AL.rng(4);
  let g=c.createRadialGradient(64,64,2,64,64,62); g.addColorStop(0,'#fff'); g.addColorStop(.5,'#888'); g.addColorStop(1,'#000'); c.fillStyle=g; c.fillRect(0,0,128,128);
  for(let i=0;i<120;i++){ const a=r()*TAU,d=r()*60; c.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},.12)`; c.beginPath(); c.arc(64+Math.cos(a)*d*.8,64+Math.sin(a)*d*.8,2+r()*6,0,TAU); c.fill(); }
  for(let y=0;y<h;y++){ const v=Math.pow(Math.sin(Math.PI*y/h),1.4)*(150+r()*105)|0; g=c.createLinearGradient(132,0,252,0); g.addColorStop(0,'#000'); g.addColorStop(.3,`rgb(${v},${v},${v})`); g.addColorStop(.7,`rgb(${v},${v},${v})`); g.addColorStop(1,'#000'); c.fillStyle=g; c.fillRect(130,y,124,1);} },{data:true});
const stains=new Flat(1), stainAtW=(x,z,w,d,ry,col)=>{ const co=Math.cos(ry)/2,si=Math.sin(ry)/2; stains.quad([x-co*w-si*d,z+si*w-co*d],[x+co*w-si*d,z-si*w-co*d],[x+co*w+si*d,z-si*w+co*d],[x-co*w+si*d,z+si*w+co*d],col,[[.01,.99],[.49,.99],[.49,.01],[.01,.01]]); };
const streak=(x,z,L,w,col)=>stains.quad([x-L/2,z-w/2],[x+L/2,z-w/2],[x+L/2,z+w/2],[x-L/2,z+w/2],col,[[.52,.99],[.985,.99],[.985,.01],[.52,.01]]);
const oil=lin(0x2a2823), rub=lin(0x17181a);
for(let g=0;g<L.NG;g++){ const gf=L.frOf(g).k,sx=L.gl(g),stainAt=(x,z,...a)=>{ const p=FP(gf,x,z); stainAtW(p[0],p[1],...a); }; for(let i=0;i<9;i++) stainAt(sx+rr(-7,7),rr(-14,10),rr(.8,3.4),rr(.8,3),rr(0,3),oil); for(const x of [-3.8,3.8,0]) stainAt(sx+x,x?1:-12,2.4,5,0,oil); for(const x of [-5.7,5.7]) stainAt(sx+x,-3,3,7,0,oil); }
for(let i=0;i<260;i++) stainAtW(rr(-160,555),i<110?rr(-25,48):i%2?rr(145,218):rr(300,374),rr(1,6),rr(1,6),rr(0,3),oil);
for(let i=0;i<120;i++) streak(-90+Math.pow(rnd(),1.3)*620,RS+(rnd()<.5?-1:1)*rr(2.2,5.4),rr(50,170),rr(.7,1.6),rub);
for(let i=0;i<30;i++) streak(-190+Math.pow(rnd(),1.3)*820,RN+(rnd()<.5?-1:1)*rr(2.2,5.4),rr(50,170),rr(.7,1.6),rub);
for(const s of [-3.6,3.6]) streak(240,RS+s,620,5,rub);
for(let i=0;i<38;i++) for(const z of LZ) streak(-190+i*29,z+(i%2?-3.8:3.8)+rr(-.6,.6),rr(30,60),1.2,rub);
stains.build(flatMat({alphaMap:blobTex,opacity:.5,roughness:.75,...DECAL}),group,14);

/* ------------------------------------------------------------------ painted markings */
const Y=C.yel,Wt=C.white;
{
  const cl=(p)=>{ marks.line(p,.62,C.black); marks.line(p,.17,Y); };
  for(const z of LZ){ cl([[DX+30,z],[AX-30,z]]); cl(arc(DX+30,z+30,30,-Math.PI/2,-Math.PI,16)); cl(arc(AX-30,z+30,30,-Math.PI/2,0,16)); }
  for(const off of [11,10.6]) for(const [z,s] of [[LZ[0],-1],[LZ[1],1],[LZ[2],-1],[LZ[3],1]]) for(const [a,b] of [[DX+46,AP.x0],[AP.x1,AX-46]]) marks.line([[a,z+s*off],[b,z+s*off]],.16,Y);
  for(const off of [16.4,16.8]) marks.line([[AP.x0,LZ[3]+off],[AP.x1,LZ[3]+off]],.16,Y);
  const hold=(x,z,s)=>{ for(const [dz,dash] of [[0,0],[.6,0],[1.2,1],[1.8,1]]) marks.line([[x-11.5,z+s*dz],[x+11.5,z+s*dz]],.3,Y,dash?[.9,.9]:null); };
  cl([[DX,105],[DX,RN-38]]); cl([[DX,RN-40],...arc(DX+38,RN-38,38,Math.PI,Math.PI/2,20)]); hold(DX,RN-84,1);
  cl([[AX,105],[AX,RS-70]]); cl([[760,RS+.9],[830,RS+.9],...arc(830,RS-70,70,Math.PI/2,0,22)]); hold(AX,RN-84,1); hold(AX,RN+62,-1); hold(AX,RS-66,1);
  for(const s of [-1,1]) for(const off of [11,10.6]){ marks.line([[DX+s*off,162],[DX+s*off,356]],.16,Y); marks.line([[AX+s*off,162],[AX+s*off,356]],.16,Y); marks.line([[AX+s*off,RN+68],[AX+s*off,RS-84]],.16,Y); }
  const marksW=marks; for(let g=0;g<L.NG;g++){ const sx=L.gl(g),k=L.frOf(g).k,marks={line:(p,...a)=>marksW.line(p.map(q=>FP(k,q[0],q[1])),...a)},cl=(p)=>{ marks.line(p,.62,C.black); marks.line(p,.17,Y); }; // stand lead-in lines
    marks.line([[sx,-13.6],[sx,88]],.6,C.black); marks.line([[sx,-13.6],[sx,88]],.18,Y); cl(arc(sx+30,88,30,Math.PI,Math.PI/2,16)); cl(arc(sx-30,45,30,0,Math.PI/2,16));
    marks.line([[sx-3,-13.6],[sx+3,-13.6]],.4,Y); marks.line([[sx-1.5,-10.6],[sx+1.5,-10.6]],.18,Y);
    const b=[[sx-19.6,-22],[sx+19.6,-22],[sx+19.6,22],[sx-19.6,22]];                                             // clearance box
    marks.line([[sx-4,-22],b[0],b[3],[sx-3,22]],.16,C.red); marks.line([[sx+4,-22],b[1],b[2],[sx+3,22]],.16,C.red);
    for(let i=0;i<7;i++) marks.line([[sx-19.4+i*1.15,-21.8],[sx-19.4+i*1.15+2.4,-18]],.14,C.red); marks.line([[sx-19.6,-18],[sx-10,-18]],.14,C.red);
    for(const z of [-16,-4,8]) marks.line([[sx+20.3,z],[sx+23.7,z],[sx+23.7,z+10],[sx+20.3,z+10],[sx+20.3,z]],.14,Wt);     // equipment boxes between the stands
    marks.line([[sx+20.6,-15.6],[sx+23.4,-6.4]],.1,Wt); marks.line([[sx+23.4,-15.6],[sx+20.6,-6.4]],.1,Wt);
  }
  for(const [z,s] of [[51.6,1],[141.4,-1],[376.6,1]]){ marks.line([[AP.x0,z],[AP.x1,z]],.3,C.red); marks.line([[AP.x0,z+s*.6],[AP.x1,z+s*.6]],.12,Wt); }
  for(const I of L.ISL){ const a=I.x0-23,b=I.x1+23; for(const [z,d] of [[I.z0-8.1,0],[I.z0-.5,0],[I.z0-4.2,1],[I.z1+.5,0],[I.z1+8.1,0],[I.z1+4.2,1]]) marks.line([[a,z],[b,z]],d?.14:.16,Wt,d?[2.4,2.4]:null); }
  // service road
  for(const z of [-27.9,-35.5]) marks.line([[-190,z],[858,z]],.16,Wt); marks.line([[-190,-31.8],[858,-31.8]],.14,Wt,[2.4,2.4]);
  for(let g=0;g<L.NG;g++) for(let i=0;i<4;i++) { const x=L.gl(g)+15.25+i*.95,k=L.frOf(g).k; marks.line([FP(k,x,-35.2),FP(k,x,-28.1)],.5,Wt); }
  marks.line([[548.5,-126],[548.5,-38]],.14,Wt,[2.4,2.4]);
  // GSE depot west of the stands
  for(let i=0;i<=8;i++) for(const z of [-20,-4]) marks.line([[-160+i*4,z],[-160+i*4,z+9]],.12,Wt); marks.line([[-160,-20],[-128,-20]],.12,Wt);
  // runways
  for(const r of RW){ const z=r.z; marks.line([[r.x0+92,z],[r.x1-90,z]],.45,Wt,[30,20]); for(const s of [-1,1]) marks.line([[r.x0,z+s*21.6],[r.x1,z+s*21.6]],.9,Wt);
    for(const x of [r.x0+1,r.x1-1]) marks.line([[x,z-22],[x,z+22]],1.2,Wt);
    for(const [x0,d] of [[r.x0,1],[r.x1,-1]]){ for(let i=0;i<12;i++){ const q=(i<6?-1:1)*(1.5+(i%6)*3.6+.9); marks.rect(x0+d*6,z+q-.9,x0+d*36,z+q+.9,Wt); }
      for(const s of [-1,1]){ marks.rect(x0+d*400,z+s*9,x0+d*450,z+s*17,Wt); for(const [dist,n] of [[150,3],[300,3],[600,2],[750,1]]) for(let i=0;i<n;i++) marks.rect(x0+d*dist,z+s*(9+i*3.3),x0+d*(dist+22.5),z+s*(10.8+i*3.3),Wt); } } }
  for(const x of [640,700]) marks.line([[x,62],[x,8]],.17,Y); marks.line([[-240,14],[-240,60]],.17,Y);
  for(let i=0;i<14;i++) marks.line([[-258+i*2.6,13],[-255.6+i*2.6,18]],.2,Y);
}
/* pools of light under the floodlight masts */
const mastX=[]; for(let g=0;g<L.NA;g+=2) mastX.push(L.gl(g)+22); mastX.push(-128); const mastI=[]; for(const f of L.FR) if(f.k) for(const x of [-88,0,88]) mastI.push([f.k,x]);
const pools=new Flat(1), poolAt=(x,z,w,d)=>pools.quad([x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],lin(0xffffff),[[.01,.99],[.49,.99],[.49,.01],[.01,.01]]);
for(const x of mastX) poolAt(x,-6,86,62); for(const [k,x] of mastI){ const p=FP(k,x,-6); poolAt(p[0],p[1],92,62); } for(const [x,z] of [[640,34],[720,34],[800,34],[-228,34],[600,-80]]) poolAt(x,z,72,56); for(const x of [-80,-40,0,40,80]) for(let r=0;r<4;r++) poolAt(L.H+x,-248-r*20,34,24);
const poolTex=AL.canvas(256,128,(c,w,h)=>{ c.fillStyle='#000'; c.fillRect(0,0,w,h); const g=c.createRadialGradient(64,64,0,64,64,62); for(let i=0;i<=10;i++){ const v=Math.pow(Math.cos(i/10*Math.PI/2),2)*255|0; g.addColorStop(i/10,`rgb(${v},${v},${v})`);} c.fillStyle=g; c.fillRect(0,0,128,128); });
const poolMat=new T.MeshBasicMaterial({map:poolTex,vertexColors:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
pools.build(poolMat,group,17);
marks.build(flatMat({alphaMap:wearTex,roughness:.7,...DECAL}),group,15);

/* painted characters */
{
  const gl={}, tex=AL.canvas(1024,1024,(c,w,h)=>{ c.fillStyle='#000'; c.fillRect(0,0,w,h); c.fillStyle='#fff'; c.textBaseline='middle'; c.textAlign='center';
    const put=(k,s,x,y,cw,ch,f)=>{ gl[k]=[x/w,1-y/h,(x+cw)/w,1-(y+ch)/h]; c.save(); c.translate(x+cw/2,y+ch/2); c.font=f; const m=c.measureText(s).width; c.scale(Math.min((cw*.92)/m,1.5),1.32); c.fillText(s,0,ch*.03); c.restore(); };
    ['09','27','L','R'].forEach((s,i)=>put(s,s,i*256,0,256,256,'800 230px Arial')); for(let g=0;g<L.NG;g++) put('g'+g,L.gateName(g),(g%16)*64,256+(g>15?64:0),64,64,'800 50px Arial');
    put('NP','NO PARKING',0,512,512,64,'800 58px Arial'); put('A320','A320',512,512,256,64,'800 58px Arial'); put('A1','A1',768,512,128,64,'800 58px Arial'); put('A9','A9',896,512,128,64,'800 58px Arial'); put('RWY','RWY AHEAD',0,576,512,96,'800 86px Arial'); put('SLOW','SLOW',512,576,256,96,'800 86px Arial');
    put('TAXI','TAXI',0,672,256,96,'800 86px Arial'); put('BUS','BUS',256,672,256,96,'800 86px Arial'); put('DROP','DROP-OFF',512,672,512,96,'800 86px Arial'); put('ARR','ARRIVALS',0,768,512,96,'800 86px Arial'); put('DEP','DEPARTURES',512,768,512,96,'800 86px Arial'); put('P','P',0,864,128,128,'800 116px Arial'); put('ST','← STAND',128,864,384,96,'800 80px Arial'); put('up','↑',512,864,128,128,'800 116px Arial'); },{data:true});
  const F=new Flat(1), put=(k,x,z,w,h,ry,col)=>{ // ry: direction in which the top of the text points, 0 = north
    const [u0,v0,u1,v1]=gl[k], ux=Math.cos(ry),uz=Math.sin(ry), q=(a,b)=>[x+a*w/2*ux+b*h/2*uz, z+a*w/2*uz-b*h/2*ux];
    F.quad(q(-1,1),q(1,1),q(1,-1),q(-1,-1),col,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]); };
  for(const [r,a,b] of [[L.rwL,'L','R'],[L.rwR,'R','L']]){ put('09',r.x0+50,r.z,12,16,Math.PI/2,Wt); put(a,r.x0+72,r.z,7,14,Math.PI/2,Wt); put('27',r.x1-50,r.z,12,16,-Math.PI/2,Wt); put(b,r.x1-72,r.z,7,14,-Math.PI/2,Wt); }
  for(let g=0;g<L.NG;g++){ const x=L.gl(g),f=L.frOf(g),r=f.s<0?Math.PI:0,q=(k,X,z,w,h,c)=>{ const p=FP(f.k,X,z); put(k,p[0],p[1],w,h,r,c); }; q('g'+g,x+2.6,-16.4,2.8,2.8,Y); q('g'+g,x+4,42,5,5,Y); q('A320',x-2.4,-13.1,2.4,.7,Y); q('NP',x-15,-17,5.5,1.1,C.red); }
  put('RWY',DX,RN-96,10,5,Math.PI,Wt); put('A1',DX-5,RN-104,3,3,Math.PI,Y); put('RWY',AX,RN+74,10,5,0,Wt); put('A9',AX-5,RN+86,3,3,0,Y);
  for(const x of [-40,140,320,470]){ put('SLOW',x,-29.8,4.5,1.6,Math.PI/2,Wt); put('SLOW',x+60,-33.7,4.5,1.6,-Math.PI/2,Wt); }
  if(W.land) W.land.paint(put,C);
  F.build(flatMat({alphaMap:tex,roughness:.7,...DECAL}),group,16);
}

/* ------------------------------------------------------------------ lights: one points cloud for every glow */
const glow={p:[],c:[],s:[],k:[]};
/* size in metres; kind 0 lamp by night factor, 1 steady all day, 2 rabbit flasher (phase), 3..6 PAPI, 7 beacon rotating, 8 night only */
const lamp=W.lamp=(x,y,z,col,size,kind=0,phase=0)=>{ const c=lin(col); glow.p.push(x,y,z); glow.c.push(c.r,c.g,c.b); glow.s.push(size); glow.k.push(kind,phase); return glow.s.length-1; };
const fixtures=[];   // small edge-light housings: [x,z,colour]
const edge=(x,z,col,size,day=1)=>{ fixtures.push([x,z,col]); lamp(x,.42,z,col,size,day); };
const stat=new Batch();
for(let x=DX+50;x<=AX-40;x+=30){ if(x<AP.x0||x>AP.x1){ edge(x,LZ[0]-13.4,0x2f6bff,1.5,0); edge(x,LZ[1]+13.4,0x2f6bff,1.5,0); edge(x,LZ[2]-13.4,0x2f6bff,1.5,0); } edge(x,LZ[3]+(x>AP.x0&&x<AP.x1?18.4:13.4),0x2f6bff,1.5,0); }
for(const [cx,a,b] of [[DX,168,350],[DX,RN-95,RN-34],[AX,168,350],[AX,RN-95,RN-34],[AX,RN+34,RS-80]]) for(const s of [-1,1]) for(let z=a;z<=b;z+=17) edge(cx+s*13.4,z,0x2f6bff,1.5,0);
for(const p of arc(830,RS-70,83.6,Math.PI/2-.15,0,8)) edge(p[0],p[1],0x2f6bff,1.5,0);
for(const r of RW){ const z=r.z; for(let x=r.x0+60;x<r.x1;x+=60) for(const s of [-1,1]) edge(x,z+s*24,x>r.x1-600?0xffc56a:0xfff1d0,2.6);
  for(let i=0;i<15;i++){ const q=z-22+i*3.15; edge(r.x0-2,q,0x38ff7a,2.4); edge(r.x1+2,q,0xff3226,2.4); }
  for(let x=-110;x<640;x+=30) for(const s of [-1,1]) for(let i=0;i<3;i++) lamp(x,.08,z+s*(9+i*1.5),0xfff1d8,1.1,0);
  for(let x=-230;x<2280;x+=30) lamp(x,.08,z,x>2000?0xff4a34:0xfff4e0,1.0,0);
  // approach lights on frangible masts
  for(let x=-290;x>=(r===L.rwR?-900:-600);x-=30){ const cross=(x===-560||x===-410||x===-710), n=cross?9:2, h=.5+(-290-x)*.004;
    for(let i=-n;i<=n;i++){ const q=z+i*(cross?1.6:.9); lamp(x,h+.15,q,0xfff3dc,2.3,1); if(i%2===0||cross) stat.cyl('metal',0xd98a2b,.035,h,x,h/2,q,0,0,4); }
    stat.box('metal',0xd98a2b,.07,.07,n*2*(cross?1.6:.9)+.3,x,h,z); lamp(x-.4,h+.3,z,0xffffff,7,2,(x+900)/610); }
  // PAPI, left of the runway
  for(let i=0;i<4;i++){ const q=z-37-i*7; stat.rbox('solid',0xe8792b,1.3,.55,1.1,60,.62,q,.08); stat.box('solid',0x20262a,.06,.24,.8,59.33,.66,q); for(const a of [-.4,.4]) for(const b of [-.35,.35]) stat.cyl('metal',0x8b9094,.03,.4,60+a,.2,q+b,0,0,5); lamp(59.2,.7,q,0xffffff,4,3+i); } }
for(let x=DX+30;x<AX;x+=30) for(const z of LZ) lamp(x,.08,z,0x35ff8a,.9,0); for(let z=90;z<RN-40;z+=15) lamp(DX,.08,z,0x35ff8a,.9,0); for(let z=95;z<RS-70;z+=15) lamp(AX,.08,z,0x35ff8a,.9,0);
for(const [x,z] of [[DX,RN-84.6],[AX,RN-84.6],[AX,RN+62.6]]) for(let i=-5;i<=5;i++) lamp(x+i*2.2,.12,z,0xff2a1c,1.1,0);

/* ------------------------------------------------------------------ control tower */
{
  const b=stat; b.at(M(-120,0,-78),()=>{
    b.box('solid',0xcdccc5,16,5,12,0,2.5,0); b.box('solid',0xefece4,16.5,.5,12.5,0,5.2,0); for(let i=-3;i<=3;i++) b.box('metal',0x2f4350,1.6,1.6,.1,i*2.1,2.7,6.04);
    const shaft=new T.CylinderGeometry(2.5,3.6,27,8,1); b.add('solid',shaft,0xe6e3da,M(0,13.5,0,0,Math.PI/8));
    for(let i=0;i<8;i++){ const a=i*TAU/8; b.bar('solid',0xc4c0b4,.22,[3.65*Math.cos(a),0,3.65*Math.sin(a)],[2.6*Math.cos(a),27,2.6*Math.sin(a)],6); }
    for(let y=7;y<26;y+=3.4) b.box('metal',0x2f4350,.9,1.6,.2,0,y,3.32-y*.036);
    const ring=(r0,r1,h,y,c,k='solid',n=16)=>b.add(k,new T.CylinderGeometry(r1,r0,h,n),c,M(0,y+h/2,0));
    ring(2.6,4.7,2.4,26.2,0xd4d1c7); ring(4.7,4.7,2.4,28.6,0xe9e6de); ring(5.5,5.5,.3,31,0xb4b7b6);
    for(let i=0;i<16;i++){ const a=(i+.5)*TAU/16; b.box('metal',0x2f4350,1.3,1.2,.1,4.68*Math.sin(a),29.8,4.68*Math.cos(a),0,a); }
    for(let i=0;i<32;i++){ const a=i*TAU/32, a2=a+TAU/32; b.cyl('metal',0xdfe3e3,.03,1,5.35*Math.cos(a),31.8,5.35*Math.sin(a),0,0,4); for(const y of [31.7,32.3]) b.bar('metal',0xdfe3e3,.025,[5.35*Math.cos(a),y,5.35*Math.sin(a)],[5.35*Math.cos(a2),y,5.35*Math.sin(a2)],4); }
    ring(3.9,3.9,1,31.3,0xdad7ce); b.add('glass',new T.CylinderGeometry(4.9,3.95,3,16,1,true),0x5f94a0,M(0,33.8,0));
    for(let i=0;i<16;i++){ const a=i*TAU/16; b.bar('metal',0xe8ebea,.06,[3.96*Math.sin(a),32.3,3.96*Math.cos(a)],[4.9*Math.sin(a),35.3,4.9*Math.cos(a)],5); }
    ring(3.2,3.2,.2,31.3,0x6a5a48); for(let i=0;i<8;i++){ const a=i*TAU/8; b.box('solid',0x4a5a62,2,.62,.7,3.1*Math.sin(a),31.8,3.1*Math.cos(a),0,a); b.box('solid',0xcfa873,2.1,.05,.85,3.08*Math.sin(a),32.13,3.08*Math.cos(a),0,a); for(const q of [-.45,.45]){ const sx=3.2*Math.sin(a)+q*Math.cos(a),sz=3.2*Math.cos(a)-q*Math.sin(a); b.box('solid',0x20282c,.62,.36,.05,sx+.03*Math.sin(a),32.36,sz+.03*Math.cos(a),0,a); b.box('glow',0x2c7f96,.56,.3,.02,sx,32.36,sz,0,a); } }
    ring(5.5,5.3,.5,35.3,0xeceae3); ring(4.6,1.2,.8,35.8,0xc9ccca); ring(1.2,1.2,.9,36.6,0xd9281e,'solid',12);
    b.cyl('metal',0xc8ced0,.07,6,1.6,39,0,0,0,6); b.cyl('metal',0xc8ced0,.05,4,-1.6,38,.8,0,0,6); b.cyl('metal',0xc8ced0,.05,4.6,-.6,38.3,-1.8,0,0,6); b.add('metal',SPH,0xf2f2ee,M(-2.6,36.9,-1.6,0,0,0,.8,.8,.8));
  });
}
lamp(-120,38,-78,0xffffff,16,7); lamp(-118.4,42.2,-78,0xff2a1c,3,1);
lamp(-120,38,-78,0xffffff,16,7); lamp(-118.4,42.2,-78,0xff2a1c,3,1);

/* ------------------------------------------------------------------ hangars, cargo, fire station, fuel farm, kitchens */
{
  const b=stat;
  const hangar=(x,z,w,d,h,col,sign,open)=>b.at(M(x,0,z),()=>{ const n=14, p=[],arcY=t=>h+4.5*Math.sin(Math.PI*t);
    b.box('solid',col,.4,h,d,-w/2,h/2,0); b.box('solid',col,.4,h,d,w/2,h/2,0); b.box('solid',col,w,h,.4,0,h/2,-d/2);
    for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n,x0=-w/2+w*t0,x1=-w/2+w*t1,y0=arcY(t0),y1=arcY(t1),L=Math.hypot(x1-x0,y1-y0); b.box('metal',i%2?0xcdd5d8:0xc2cbcf,L+.05,.3,d+1.6,(x0+x1)/2,(y0+y1)/2,0,0,0,Math.atan2(y1-y0,x1-x0)); 
      for(const s of [1,-1]) b.box('solid',s>0?0xe3e7e7:col,x1-x0,(y0+y1)/2-h+.3,.3,(x0+x1)/2,(h+(y0+y1)/2)/2,s*(d/2-.1)); }
    b.box('solid',0xa7adb0,w,1.2,.7,0,h-.3,d/2+.1); b.sign(cells[sign],w*.42,w*.42*96/512,0,h+2,d/2+.12);
    const nd=6, dw=w/nd; for(let i=0;i<nd;i++){ let dx=-w/2+dw*(i+.5), zz=d/2-.2-(i%2)*.35; if(open&&(i===2||i===3)) { dx+= i===2?-dw*1.0:dw*1.0; zz-=.7; } b.box('solid',0xd7dcdc,dw+.05,h-.9,.18,dx,(h-.9)/2,zz); for(let k=1;k<5;k++) b.box('solid',0xb7bfc1,.08,h-1,.24,dx-dw/2+k*dw/5,(h-.9)/2,zz); b.box('metal',0x3a5463,dw*.8,1.2,.22,dx,h*.72,zz); }
    for(let k=0;k<8;k++) for(const s of [-1,1]) b.box('solid',0xb9c1c3,.25,h,.25,s*(w/2+.15),h/2,-d/2+d*k/7);
    b.box('solid',0x6a6d70,w,.05,d,0,.03,0); if(open){ for(let i=-2;i<=2;i++) b.box('glow',0xfff0d2,.5,.1,d*.7,i*w/6,h-.4,0); b.box('solid',0xe9ecec,2,6,.3,0,5.4,-d/4); b.add('solid',CYL(16),0xf4f5f3,M(0,3.6,-1,Math.PI/2,0,0,1.9,16,1.9)); b.add('solid',SPH,0xf4f5f3,M(0,3.6,7,0,0,0,1.9,1.9,4)); b.box('solid',0xd89a1d,5,2.6,1.6,6,1.3,3); }
  });
  hangar(640,-12,48,40,14,0x9db0b8,'hang1',true); hangar(700,-12,48,40,14,0xc7cbc8,'hang2',false);
  // cargo terminal: truck docks north, open freight doors south
  { const x=796,z=-10,w=118,d=34,h=9; b.box('solid',0xdfe3e2,w,h,.4,x,h/2,z-d/2); for(const s of [-1,1]) b.box('solid',0xdfe3e2,.4,h,d,x+s*w/2,h/2,z); b.box('solid',0x1b2a49,w+.4,1.6,d+.6,x,h+.5,z); b.box('metal',0xc9d1d4,w-2,.3,d-2,x,h+1.35,z); b.box('solid',0x75797c,w,.05,d,x,.03,z); b.sign(cells.cargo,34,6.4*.99,x,h-1.9+6.6,z+d/2-6); b.box('solid',0x1b2a49,35,7,.2,x,h+4.7,z+d/2-6.2);
    for(let i=0;i<12;i++){ const cx=x-w/2+5+i*9.8, open=[2,3,7,10].includes(i); b.box('solid',0xdfe3e2,2.6,h,.4,cx+4.9,h/2,z+d/2); b.box('solid',0xdfe3e2,7.4,h-5.6,.4,cx,5.6+(h-5.6)/2,z+d/2); if(!open){ b.box('solid',0xb8c3c7,7.2,5.6,.15,cx,2.8,z+d/2-.1); for(let k=0;k<8;k++) b.box('solid',0x9caab0,7.2,.06,.2,cx,.4+k*.7,z+d/2-.08); } else { b.box('glow',0xffe2b4,5,.1,18,cx,h-.8,z); for(let k=0;k<7;k++) b.std('solid',pick([0xc9a06a,0xd9b98a,0x4c7a9e,0xb9bfc3,0xd98a3a]),rr(1.2,2.4),rr(.8,2.4),rr(1.2,2.2),cx+rr(-2.6,2.6),.05,z+rr(-8,13)); }
      b.box('solid',0xf0b820,.25,5.6,.45,cx-3.75,2.8,z+d/2+.05); b.box('solid',0xf0b820,.25,5.6,.45,cx+3.75,2.8,z+d/2+.05); }
    for(let i=0;i<9;i++){ const cx=x-50+i*12.4; b.box('solid',0x3a4247,3.6,4,.3,cx,2.6,z-d/2-.2); if(i%3!==1){ b.at(M(cx,0,z-d/2-8,0,0),()=>{ b.rbox('solid',pick([0xf4f4f0,0x2f6f8f,0xd9762b]),2.6,2.9,11,0,2.6,1.2,.08); b.rbox('solid',pick([0xf4f4f0,0xb03a2c,0x2d4d6b]),2.5,2.6,2.4,0,1.9,-6.2,.2); b.box('solid',0x14202a,2.3,.9,.1,0,2.5,-7.4); for(const s of [-1,1]) for(const q of [-6,2.5,3.9,5.3]) b.wheel(s*1.05,.5,q,.5,.3); }); } }
    // freight dollies with containers on the forecourt
    for(let i=0;i<10;i++){ const cx=x-48+i*4.2,cz=z+d/2+9+(i%2)*.4; b.box('metal',0x6b7478,3.4,.2,2.6,cx,.5,cz); for(const s of [-1,1]) for(const q of [-1,1]) b.cyl('solid',0x1b1c1e,.22,.14,cx+s*1.2,.22,cz+q*1.1,Math.PI/2,0,8); if(i%4!==3){ b.add('metal',prof([[-1.2,0],[1.2,0],[1.2,1.1],[.75,1.6],[-1.2,1.6]],3,.03),0xc7ced1,M(cx,.62,cz)); b.box('solid',pick([0x1f6f8b,0xe2543d,0x1b2a49]),2.4,.4,.04,cx,1.5,cz+1.22); } } }
  // fire station with three appliances' bays
  b.box('solid',0xc9b7a2,46,7,16,-235,3.5,2); b.box('solid',0xa81e1e,46.6,.9,16.6,-235,7.1,2); b.box('solid',0xc9b7a2,6,14,6,-261,7,-1); b.box('solid',0xa81e1e,6.6,.6,6.6,-261,14.1,-1); b.sign(cells.fire,17,3.2,-232,5.55,10.1);
  for(let i=0;i<5;i++){ const x=-251+i*8; const open=i===1||i===2; b.box('solid',open?0x202428:0xe9e4da,5.6,4.4,.12,x,2.2,10.02); if(!open) for(let k=0;k<6;k++) b.box('solid',0xc4beb2,5.6,.06,.16,x,.6+k*.7,10.06); b.box('solid',0x7b1a1a,.2,4.6,.3,x-2.95,2.3,10.05); b.box('solid',0x7b1a1a,.2,4.6,.3,x+2.95,2.3,10.05); }
  // fuel farm, east of the fuel depot
  for(const [x,z,r,h] of [[582,-50,7,10],[600,-50,7,10],[582,-70,7,10],[600,-70,7,10],[616,-52,3,5]]){ b.cyl('solid',0xf0f1ee,r,h,x,h/2,z,0,0,28); b.cyl('metal',0xc9cfd1,r,.9,x,h+.45,z,0,0,28,.15); b.cyl('solid',0x0c8a5b,r+.03,.7,x,h*.8,z,0,0,28); if(r>4) for(let k=0;k<16;k++){ const a=k/16*4.2,a2=(k+1)/16*4.2; b.box('metal',0x9aa3a6,1,.06,.8,x+(r+.4)*Math.cos(a),.4+k*h/16,z+(r+.4)*Math.sin(a),0,-a); b.bar('metal',0xd8b32a,.03,[x+(r+.85)*Math.cos(a),1.4+k*h/16,z+(r+.85)*Math.sin(a)],[x+(r+.85)*Math.cos(a2),1.4+(k+1)*h/16,z+(r+.85)*Math.sin(a2)],4);} }
  for(const z of [-39,-81]) b.box('solid',0xb7b3a8,52,1,.3,597,.5,z); for(const x of [571,623]) b.box('solid',0xb7b3a8,.3,1,42,x,.5,-60);
  for(let i=0;i<4;i++) b.bar('metal',0x9fa8ab,.14,[562,.6,-58.5-i*.6],[612,.6,-58.5-i*.6],6);
  b.box('solid',0x0c8a5b,8,.4,20,562,4.8,-60); b.sign(cells.fuelf,10,2.5,557.9,6.2,-60,-Math.PI/2); b.box('solid',0x0c8a5b,.2,2.7,10.4,558.05,6.2,-60); for(const s of [-1,1]) for(const q of [-9,0,9]) b.cyl('metal',0xdfe3e3,.14,4.7,562+s*3,2.35,-60+q,0,0,8); for(const q of [-5,5]) b.rbox('solid',0xeceeea,1.2,1.9,1.4,561,.95,-60+q,.06);
  // flight kitchens, docks towards the depot road
  b.box('solid',0xf0ece2,44,7.5,30,586,3.75,-108); b.box('solid',0xc0452f,44.6,.7,30.6,586,7.6,-108); b.sign(cells.kitchen,20,3.75,563.9,9.8,-108,-Math.PI/2); b.box('solid',0xf7f7f4,.3,4,20.4,564.1,9.8,-108); for(let i=0;i<5;i++){ b.box('solid',0x39434a,.3,3.8,3.4,563.95,2.6,-119+i*5.5); b.box('solid',0x1d2125,.8,.5,3.6,563.7,.9,-119+i*5.5); } for(let i=0;i<4;i++) b.cyl('metal',0xc9d1d4,1,1.6,574+i*8,8.7,-112,0,0,14);
  for(let i=0;i<12;i++) b.box('metal',0x2f4350,2.4,1.4,.1,568+i*3.3,4.6,-92.95);
  // GSE yard: cones, chocks, containers, spare tow bars, ground power carts under a canopy
  b.box('solid',0x1b2a49,36,.3,11,-144,4.6,-15.6); for(const x of [-161,-150,-138,-127]) for(const z of [-20.6,-10.6]) b.cyl('metal',0xdfe3e3,.12,4.5,x,2.25,z,0,0,8);
  for(let i=0;i<5;i++) b.at(M(-158+i*4,0,1,0,.1*(i%2)),()=>{ b.box('metal',0x6b7478,2.2,.14,3,0,.45,0); b.std('solid',i%2?0x2f6f8f:0xd9762b,2.1,1.1,2.8,0,.55,0); for(const s of [-1,1]) for(const q of [-1,1]) b.wheel(s*.9,.22,q,.22,.14); });
  for(let i=0;i<7;i++) cone(b,-134+i*1.1,3+(i%2)*.7);
}
function cone(b,x,z){ b.box('solid',0x22262a,.42,.05,.42,x,.03,z); b.cyl('solid',0xf0601c,.16,.62,x,.36,z,0,0,10,.18); b.cyl('solid',0xf6f6f2,.118,.13,x,.42,z,0,0,10,.76); }

/* ------------------------------------------------------------------ masts, signs, fences, scenery */
{
  const b=stat;
  for(let g=0;g<L.NG;g++) for(const [dx,z] of [[21,20],[23,20],[21,-17],[23,-17]]) { const p=FP(L.frOf(g).k,L.gl(g)+dx,z); cone(b,p[0],p[1]); }
  const mast=(x,z,h=20,s=1)=>{ b.cyl('metal',0xb9c1c4,.22,h,x,h/2,z,0,0,10,.5); b.cyl('solid',0xf2c21c,.34,1.1,x,.55,z,0,0,10); b.box('metal',0x6b7478,4.6,.14,.14,x,h,z);
    for(let i=-2;i<=2;i++){ b.box('solid',0x3a4247,.72,.5,.3,x+i*.95,h+.35,z+s*.1,s*.7); b.box('glow',0xfff4dc,.62,.4,.04,x+i*.95,h+.22,z+s*.27,s*.7); lamp(x+i*.95,h+.2,z+s*.45,0xfff0d2,3.6,8); } };
  for(const x of mastX) if(x!==198) mast(x,-35.3); for(const [k,x] of mastI) b.at(M(FP(k,0,0)[0],0,FP(k,0,0)[1],0,L.FR[k].s<0?Math.PI:0),()=>{ b.cyl('metal',0xb9c1c4,.22,20,x,10,-37.2,0,0,10,.5); b.box('metal',0x6b7478,4.6,.14,.14,x,20,-37.2); for(let i=-2;i<=2;i++){ b.box('solid',0x3a4247,.72,.5,.3,x+i*.95,20.35,-37.1,.7); b.box('glow',0xfff4dc,.62,.4,.04,x+i*.95,20.22,-36.93,.7); const p=FP(k,x+i*.95,-36.7); lamp(p[0],20.2,p[1],0xfff0d2,3.6,8); } }); for(const x of [612,670,731,858]) mast(x,-30,20,1); mast(-190,40,18,-1); mast(-190,-30,18,1);
  const tsign=(x,z,ry,list)=>b.at(M(x,0,z,0,ry),()=>{ let w=list.reduce((a,l)=>a+l[1],0), q=-w/2; b.rbox('solid',0x24282b,w+.2,1.15,.32,0,.9,0,.04); for(const s of [-1,1]) b.cyl('metal',0x8b9396,.05,.4,s*w*.35,.2,0,0,0,6); for(const [k,l] of list){ b.sign(cells[k],l,1,q+l/2,.9,.165); q+=l; } });
  for(const s of [-1,1]) tsign(DX+s*16,RN-90,Math.PI,s>0?[['hL',2.7],['loc1',1]]:[['loc1',1],['hL',2.7]]);
  for(const s of [-1,1]){ tsign(AX+s*16,RN-90,Math.PI,[['loc9',1],['hL',2.7]]); tsign(AX+s*16,RN+68,0,[['loc9',1],['hL',2.7]]); tsign(AX+s*16,RS-58,Math.PI,[['loc9',1],['hR',2.7]]); }
  tsign(DX+18,60,-Math.PI/2,[['dirA1',2.3],['locL',1]]); tsign(-160,139,Math.PI/2,[['locA',1],['dirRamp',3]]); tsign(AX-60,139,Math.PI/2,[['locA',1],['dirA9',2.3]]); tsign(AX+22,136,-Math.PI/2,[['dirA',2]]); tsign(812,RS-26,-Math.PI/2,[['dirA9',2.3]]); tsign(700,RS-26,-Math.PI/2,[['dirA9',2.3]]);
  const RADZ=330,WS0=RN-60,WS1=(RN+RS)/2; // windsocks, segmented circle, aerials, hut
  for(const z of [WS0,WS1]) b.cyl('metal',0xe9ecea,.09,7,140,3.5,z,0,0,8); for(let i=0;i<20;i++){ const a=i*TAU/20; b.box('solid',0xf4f4f0,1.6,.12,.5,140+7*Math.cos(a),.06,WS0+7*Math.sin(a),0,-a+Math.PI/2); }
  for(const [z,s] of [[RN,RN-66],[RS,RS+70]]){ b.cyl('metal',0xd9531e,.18,14,90,7,s,0,0,6); for(const y of [5,9,13]) b.box('metal',0xf4f4f0,.3,.5,3,89.8,y,s); b.rbox('solid',0xf0efe9,3,2.6,2.4,95,1.3,s,.05); for(let i=-7;i<=7;i++){ b.bar('metal',0xd9531e,.05,[2420,0,z+i*2.6],[2420,2.4,z+i*2.6],5); b.box('metal',0xd9531e,2.6,.08,.08,2420,2.4,z+i*2.6); } b.box('metal',0xd9531e,.1,.1,38,2420,2.2,z); }
  // radar on a trestle in the middle of the field
  b.box('solid',0xe9e6de,6,3,5,1300,1.5,RADZ); for(const s of [-1,1]) for(const q of [-1,1]) b.bar('metal',0xc8372d,.12,[1300+s*2,3,RADZ+q*2],[1300+s,12,RADZ+q],6); b.box('metal',0xf4f4f0,3,.3,3,1300,12,RADZ); b.box('metal',0xd9531e,7,2.4,.3,1300,14,RADZ,-.2,.6);
  // perimeter fence between the airfield and the land side
  const fence=(a,c,z)=>{ for(let x=a;x<=c;x+=4) b.cyl('metal',0x8f989b,.04,2.4,x,1.2,z,0,0,4); for(const y of [.6,1.3,2,2.35]) b.box('metal',0x8f989b,c-a,.025,.025,(a+c)/2,y,z); };
  fence(-420,-128,-90); fence(-112,L.H-101,-90); fence(L.H+101,540,-90); fence(557,860,-131);
  // lighthouse on the headland, with keeper's cottage
  const lx=-650,lz=coast(-650)-46; b.cyl('solid',0xf6f5ef,3.4,24,lx,12,lz,0,0,18,.62); for(const y of [6,14]) b.cyl('solid',0xc8372d,3.4-(y/24)*1.3+.03,3.6,lx,y,lz,0,0,18,.94); b.cyl('metal',0x2b3338,2.9,.4,lx,24.2,lz,0,0,18); b.cyl('glow',0xffe6a0,1.4,2.6,lx,25.7,lz,0,0,12); b.cyl('solid',0xc8372d,1.8,1.6,lx,27.8,lz,0,0,14,.05); b.box('solid',0xf6f5ef,9,4,6,lx+10,2,lz-3); b.add('solid',prof([[-3.4,4],[0,6.6],[3.4,4]],9.6,0),0x9c4a35,M(lx+10,0,lz-3));
  lamp(lx,25.8,lz,0xfff0c0,26,7,.4);
}

/* town */
const mesh=(b)=>{ const g=b.geometry(); return {solid:{geometry:g}}; };
const instanced=(geo,mat,list,colors,shadow=false)=>W.instanced(group,geo,mat,list,colors,shadow);
if(W.land) W.land.build({group,stat,lamp,instanced,rnd,rr,pick,lit,flatMat});
{
  // houses of Puffin Bay town, along the shore and up the road
  const hb=prof([[-4,0],[-4,4.4],[0,7.6],[4,4.4],[4,0]],9,0), roof=new Batch(); roof.box('solid',0xffffff,9.8,.25,5.9,0,5.95,-2.2,-.675); roof.box('solid',0xffffff,9.8,.25,5.9,0,5.95,2.2,.675); roof.box('solid',0xd8c8b4,.9,2,.9,2.6,7.4,1.2);
  const win=new Batch(); for(const s of [-1,1]) for(let i=-1;i<=1;i++) for(const y of [1.6]) win.box('solid',0x2a3b46,1.3,1.4,.1,i*2.8,y,s*4.02);
  const hl=[],hc=[],rc=[]; for(let i=0;i<190;i++){ let x,z; if(i<120){ x=rr(-300,1900); z=coast(x)-rr(70,230); if(z<RS+75) continue; } else { x=rr(-420,150)+(i%3)*60; z=-rr(632,1500); if(Math.abs(x+90)<24) continue; } const h=height(x,z); hl.push(M(x,h,z,0,rr(-.5,.5)+(rnd()<.4?Math.PI/2:0),0,1,rr(.9,1.35),1)); hc.push(pick([0xf4efe2,0xe8c9a0,0xd98a6b,0x9fc0c4,0xf1dc8f,0xe9e9e4,0xb9d0b0])); rc.push(pick([0x9c4a35,0x7f3d2e,0x55606a,0xa85c3e])); }
  instanced(hb,new T.MeshStandardMaterial({roughness:.85}),hl,hc); instanced(mesh(roof).solid.geometry,mats.inst,hl,rc); instanced(mesh(win).solid.geometry,mats.inst2,hl);
}

/* trees */
{
  const flat=g=>{ const n=g.index?g.toNonIndexed():g; n.computeVertexNormals(); return n; };
  const blob=(d,seed)=>{ const g=new T.IcosahedronGeometry(1,d), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.86+.3*hash(Math.round(x*50)+seed,Math.round(y*50)+Math.round(z*70)); p.setXYZ(i,x*k,y*k,z*k); } g.computeVertexNormals(); return g; };
  let b=new Batch(); b.cyl('solid',0x6b4f38,.32,2.6,0,1.3,0,0,0,5,.7); b.add('solid',blob(1,1),0xffffff,M(0,4.9,0,0,0,0,2.6,2.9,2.6)); b.add('solid',blob(0,5),0xdddddd,M(1.3,3.6,.8,0,1,0,1.7,1.6,1.7)); const g1=mesh(b).solid.geometry;
  b=new Batch(); b.cyl('solid',0x5b4432,.26,1.6,0,.8,0,0,0,5); [[2.3,3.6,1.1,0xd8d8d8],[1.8,3.2,3.2,0xececec],[1.2,2.9,5.2,0xffffff]].forEach(([r,h,y,c])=>b.add('solid',flat(new T.ConeGeometry(r,h,7)),c,M(0,y+h/2,0,0,y,0))); const g2=mesh(b).solid.geometry;
  const A=[],Ac=[],B=[],Bc=[], put=(x,z,s=1,con=null,own=0)=>{ if(z>coast(x)-50) return; if(!own&&W.land&&W.land.clear&&W.land.clear.some(q=>x>q[0]-3&&x<q[2]+3&&z>q[1]-3&&z<q[3]+3)) return; const y=height(x,z)-(height(x,z)>1?1.7:0), k=s*rr(.8,1.45), m=M(x,y,z,0,rr(0,6),0,k,k*rr(.9,1.2),k); if(con===null?rnd()<.45:con){ B.push(m); Bc.push(pick([0x3f6238,0x375a35,0x4a6c3c,0x2f5233])); } else { A.push(m); Ac.push(pick([0x5f8a3a,0x6f9641,0x547d36,0x7f9c45,0x4e7434])); } };
  if(W.land) W.land.trees(put,rr);
  for(let i=0;i<150;i++) put(rr(-420,900),-rr(372,500),1.1); for(let i=0;i<60;i++) put(rr(-460,-300),rr(-205,20),1); for(let i=0;i<40;i++) put(rr(870,990),rr(-205,40),1); 
  for(const [x,z,s] of woods){ const near=Math.hypot(x-500,z)<4200, n=near?7:3; for(let i=0;i<n;i++) put(x+rr(-s,s)*.8,z+rr(-s,s)*.8,near?1.7:3.4,noise(x/900,z/900)>.5); }
  for(let i=0;i<90;i++){ const x=rr(-1500,2700); put(x,rr(RS+60,RS+190),1.2); }
  for(let x=-1700;x<3000;x+=22) if(rnd()<.5) put(x+rr(-6,6),-532+rr(-8,8),1.2);
  instanced(g1,mats.inst,A,Ac); instanced(g2,mats.inst,B,Bc);
}
/* light housings */
{ const b=new Batch(); b.cyl('solid',0xf0b820,.09,.3,0,.15,0,0,0,6); b.add('solid',SPH.clone(),0xffffff,M(0,.36,0,0,0,0,.11,.13,.11)); const g=new T.CylinderGeometry(.1,.12,.42,6); g.translate(0,.21,0); const hs=fixtures.map(f=>M(f[0],0,f[1])); const m=instanced(g,new T.MeshStandardMaterial({roughness:.4}),hs,fixtures.map(f=>f[2])); m.receiveShadow=false; }


stat.build(mats,group,{chunk:460,x0:-300,name:'st'});

const play=n=>{ const a=AL.audio; if(a&&a.play) try{a.play(n);}catch(e){} };
const gse=new T.Group(); gse.name='gse'; group.add(gse); group.userData.gse=gse;       // kept for old callers; the simulation draws ground equipment now

/* ------------------------------------------------------------------ jet bridges and terminal */
const ctx=W.ctx={group,lamp,lit,flatMat,C,rnd:AL.rng(5)};
let term=null; const jets=W.jets?W.jets(ctx):Array.from({length:L.NG},()=>({set(){}}));
const jetway={set:v=>jets[L.HERO].set(v),ext:1};
if(AL.buildTerminal) term=AL.buildTerminal(ctx,jets); else AL.world={setLayers(){},jets,update(){},setBoard(){},boards:[]};

const bird=new T.Group();
{ const b=new Batch(); b.add('solid',SPH,0x14202b,M(0,.2,0,.15,0,0,.1,.14,.11)); b.add('solid',SPH,0xf6f6f2,M(0,.19,-.03,.15,0,0,.085,.125,.095)); b.add('solid',SPH,0x14202b,M(0,.37,0,0,0,0,.07,.075,.075)); for(const s of [-1,1]){ b.add('solid',SPH,0xf6f6f2,M(s*.035,.37,-.022,0,0,0,.042,.05,.05)); b.add('solid',SPH,0x101214,M(s*.071,.385,-.045,0,0,0,.009,.011,.011)); b.add('solid',SPH,0x14202b,M(s*.1,.21,.01,.2,0,s*.15,.022,.1,.07)); b.box('solid',0xf36a21,.05,.012,.08,s*.04,.012,-.03); b.cyl('solid',0xf36a21,.01,.09,s*.04,.05,0,0,0,5); } b.add('solid',new T.ConeGeometry(.05,.12,8),0xf36a21,M(0,.355,-.115,-Math.PI/2,0,0,.55,1,1)); b.add('solid',new T.CylinderGeometry(.036,.045,.02,8),0xffc83d,M(0,.355,-.082,-Math.PI/2,0,0,.6,1,1.05)); b.box('solid',0x14202b,.07,.02,.09,0,.13,.12,-.4);
  const m=b.build(mats,bird); bird.position.set(-9.2,0,-6.2); bird.rotation.y=-2.3; bird.hop=0; group.add(bird); AL.tap(m.solid,'A puffin',()=>{ bird.hop=1; play('click'); }); }
/* ------------------------------------------------------------------ pushback tug. local origin: towbar head, tractor towards -z */
const tug={group:new T.Group()};
{
  const g=tug.group; group.add(g); g.position.set(0,0,-12.64); const b=new Batch();
  const body=0xf2c21c, z0=-4.95, z1=-10.2;                                            // rear bumper .. front bumper
  b.add('solid',prof([[z0,.42],[z0,1.12],[z0-1.15,1.28],[z0-3.1,1.28],[z0-3.2,1.18],[z1,1.1],[z1,.42]],2.5,.07),body);
  b.box('solid',0x2a2e31,2.36,.3,5.0,0,.42,(z0+z1)/2); for(const z of [z0+.04,z1-.04]){ b.rbox('solid',0x1d2023,2.56,.34,.16,0,.6,z,.05); for(let i=-4;i<=4;i++) b.box('solid',i%2?0xf2c21c:0x1d2023,.2,.18,.02,i*.26,.96,z+(z>-7?.06:-.02),0,0,.0); }
  // cab, 6 m ahead of the nose wheel and further
  b.add('solid',prof([[-6.35,1.2],[-6.45,1.62],[-7.95,1.62],[-8.15,1.2]],2.3,.05),body);
  b.add('glass',prof([[-6.45,1.62],[-6.62,2.36],[-7.72,2.36],[-7.95,1.62]],2.2,.0),0x86aab6); for(const s of [-1,1]) for(const [a,c] of [[[-6.45,1.6],[-6.62,2.38]],[[-7.95,1.6],[-7.72,2.38]],[[-7.15,1.6],[-7.15,2.38]]]) b.bar('solid',0x22262a,.045,[s*1.1,a[1],a[0]],[s*1.08,c[1],c[0]],6);
  b.rbox('solid',body,2.36,.12,1.5,0,2.43,-7.17,.05); b.box('solid',0x24292d,.5,.12,.5,-.5,1.5,-7.0); b.box('solid',0x24292d,.5,.55,.1,-.5,1.8,-6.75); b.box('solid',0x24292d,.5,.12,.5,.5,1.5,-7); b.box('solid',0x24292d,.5,.55,.1,.5,1.8,-6.75); b.cyl('solid',0x15171a,.2,.03,-.5,1.92,-7.45,.7,0,14); b.box('solid',0x1f2427,2,.25,.25,0,1.62,-7.72); b.box('glow',0x59c6e8,.24,.14,.02,.2,1.8,-7.6,.4);
  // engine deck: louvres, exhaust, extinguisher, steps, lights
  for(let i=0;i<9;i++) b.box('solid',0x2a2e31,1.5,.02,.07,0,1.245-.008*i,-8.5-i*.15); b.cyl('metal',0x8b9396,.055,.9,1.02,1.6,-8.5,0,0,8); b.cyl('solid',0xc92a22,.08,.42,-1.05,1.45,-8.6,0,0,10); b.rbox('solid',0x3a4247,1.8,.08,1,0,1.31,-5.65,.02);
  for(const s of [-1,1]){ b.box('metal',0x9aa3a6,.12,.05,.5,s*1.27,.75,-7.1); b.box('metal',0x9aa3a6,.12,.05,.5,s*1.27,1.08,-7.1); b.box('glow',0xfff2d0,.3,.17,.04,s*.9,.86,z1-.075); b.box('glow',0xb01c12,.22,.12,.04,s*.98,1.02,z0+.02); b.bar('metal',0xb9c1c4,.02,[s*1.18,1.28,-6.2],[s*1.18,1.62,-6.2],5); b.box('solid',0x22262a,.06,.3,.22,s*1.32,1.95,-7.85); b.bar('metal',0x22262a,.015,[s*1.12,2,-7.8],[s*1.32,2,-7.85],4); b.sign(cells.ops,1.4,.34,s*1.262,.95,-8.95,s*Math.PI/2); }
  b.box('metal',0x4a5257,.3,.3,.35,0,.5,z0+.12);                                      // rear hitch
  for(const s of [-1,1]) b.wheel(s*1.02,.5,-6.15,.5,.42,0xe9ecea);
  b.build(mats,g);
  const wb=new Batch(); wb.wheel(0,0,0,.5,.42,0xe9ecea); for(let i=0;i<8;i++){ const a=i*TAU/8; for(const q of [-.225,.225]) wb.cyl('metal',0x4a5257,.022,.03,q,.17*Math.cos(a),.17*Math.sin(a),0,Math.PI/2,5); } const wg=[]; for(const s of [-1,1]){ const w=new T.Group(); w.position.set(s*1.02,.5,-9.2); wb.build(mats,w); g.add(w); wg.push(w); }
  const bar=new T.Group(), bb=new Batch(); bb.bar('metal',0xf2c21c,.075,[0,.36,-.55],[0,.5,-4.72],10); for(let i=0;i<4;i++) bb.bar('solid',0xc92a22,.078,[0,.39+i*.03,-1.3-i*.8],[0,.4+i*.03,-1.7-i*.8],10);
  for(const s of [-1,1]){ bb.bar('metal',0xb9c1c4,.045,[0,.36,-.62],[s*.17,.36,-.2],8); bb.bar('metal',0xb9c1c4,.045,[s*.17,.36,-.2],[s*.17,.36,.03],8); bb.box('metal',0x4a5257,.07,.18,.1,s*.17,.36,.02); bb.wheel(s*.32,.17,-2.7,.17,.1); } bb.bar('metal',0x4a5257,.03,[-.32,.17,-2.7],[.32,.17,-2.7],6); bb.bar('metal',0x4a5257,.03,[0,.17,-2.7],[0,.42,-2.6],6); bb.add('metal',new T.TorusGeometry(.1,.03,6,14),0x4a5257,M(0,.5,-4.8,Math.PI/2)); bb.box('metal',0x4a5257,.2,.16,.3,0,.36,-.62);
  bb.build(mats,bar); g.add(bar);
  tug.setSteer=a=>wg.forEach(w=>w.rotation.y=AL.clamp(a,-.8,.8)); tug.setBar=v=>{bar.visible=!!v;};
  AL.tap(g.children[0],'Pushback tug',()=>play('click'));
}
tug.setSteer(0); tug.setBar(true);
const socks=[L.rwL.z-60,(L.rwL.z+L.rwR.z)/2].map(zz=>{ const sock=new T.Group(); const g=new T.CylinderGeometry(.18,.5,3.6,14,10,true); g.rotateZ(-Math.PI/2+Math.PI); g.translate(1.8,0,0); const p=g.attributes.position,c=[]; for(let i=0;i<p.count;i++){ const k=Math.floor((p.getX(i)+.001)/.721)%2, q=lin(k?0xf6f6f2:0xf0601c); c.push(q.r,q.g,q.b);} g.setAttribute('color',new T.Float32BufferAttribute(c,3)); const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9})); m.userData.p0=p.array.slice(); sock.add(m); sock.position.set(140,6.8,zz); sock.m=m; m.castShadow=true; group.add(sock); return sock; });
/* ------------------------------------------------------------------ glow points */
const uni={uN:{value:0},uT:{value:0},uH:{value:800},uPapi:{value:new T.Vector4(1,1,0,0)},uDir:{value:1}};
{
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(glow.p,3)); g.setAttribute('aC',new T.Float32BufferAttribute(glow.c,3)); g.setAttribute('aS',new T.Float32BufferAttribute(glow.s,1)); g.setAttribute('aK',new T.Float32BufferAttribute(glow.k,2));
  const m=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float uN,uT,uH,uDir; uniform vec4 uPapi; attribute vec3 aC; attribute float aS; attribute vec2 aK; varying vec3 vC; varying float vCore;
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float a=mix(.2,1.,uN), s=aS; vec3 c=aC; int k=int(aK.x+.5);
      if(k==0) a=mix(.1,.95,uN);
      if(k==2){ float p=fract(uT*1.6-aK.y); a*=smoothstep(.12,0.,p)*1.5; }
      if(k>=3&&k<=6){ float w=k==3?uPapi.x:k==4?uPapi.y:k==5?uPapi.z:uPapi.w; c=mix(vec3(1.,.08,.04),vec3(1.,.96,.9),w); a=mix(.75,1.,uN)*uDir; }
      if(k==7){ float p=cos(uT*2.1+aK.y*6.28); a*=pow(max(p,0.),14.); if(aK.y==0.&&sin(uT*1.05)<0.) c=vec3(.2,1.,.45); }
      if(k==8) a=uN*uN;
      float d=max(-mv.z,.1), px=aS*projectionMatrix[1][1]*uH*.5/d; float mn=k==0?1.6:2.6; a*=clamp(px/mn,.25,1.); vC=c*a; gl_PointSize=clamp(px,mn,uH*.35); if(a<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader:`varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float f=pow(max(0.,1.-d),2.6)*.75+smoothstep(.2,.05,d)*.9; gl_FragColor=vec4(vC*f,1.); 
      #include <colorspace_fragment>
    }`});
  const pts=new T.Points(g,m); pts.frustumCulled=false; pts.renderOrder=30; const v=new T.Vector2(), cp=new T.Vector3();
  pts.onBeforeRender=(r,s,cam)=>{ r.getDrawingBufferSize(v); uni.uH.value=v.y; cam.getWorldPosition(cp); const a=Math.atan2(cp.y-.7,Math.max(1,Math.hypot(60-cp.x,(cp.z>(L.rwL.z+L.rwR.z)/2-37?L.rwR.z-37:L.rwL.z-37)-cp.z)))*180/Math.PI, f=t=>AL.smooth(t-.05,t+.05,a); uni.uDir.value=AL.smooth(55,10,cp.x); uni.uPapi.value.set(f(2.5),f(2.83),f(3.17),f(3.5)); };
  group.add(pts);
}
/* ------------------------------------------------------------------ update */
let time=0;
const update=(dt,S)=>{
  time+=dt; const n=S?S.night||0:0, open=W.openMode?1:0, U=W.U; uni.uN.value=n; uni.uT.value=time; U.uTime.value=time; U.uNight.value=n;
  U.uGlow.value=AL.lerp(.62,1.7,n); U.uFlood.value.setRGB(.085*n,.075*n,.058*n); const k=open?AL.lerp(.10,.78,n):AL.lerp(.34,.95,n); U.uRoom.value.setRGB(k,k*AL.lerp(.86,.8,n),k*AL.lerp(.68,.52,n)); poolMat.color.setRGB(.17*n*n,.145*n*n,.105*n*n); poolMat.visible=n>.02;
  U.uSign.value=AL.lerp(.14,.85,n);
  rippleTex.offset.set(time*.012,time*.007);
  for(const sock of socks){ const m=sock.m,p=m.geometry.attributes.position,q=m.userData.p0; if(sock===socks[0]){ for(let i=0;i<p.count;i++){ const x=q[i*3]; p.setY(i,q[i*3+1]-x*x*.045+Math.sin(time*5-x*2.4)*.05*x); p.setZ(i,q[i*3+2]+Math.sin(time*3.7-x*1.9)*.06*x); } p.needsUpdate=true; } sock.rotation.y=Math.PI+.25+Math.sin(time*.35)*.16; }
  if(bird.hop>0){ bird.hop=Math.max(0,bird.hop-dt*.9); const k=1-bird.hop; bird.position.y=Math.abs(Math.sin(k*Math.PI*3))*.28*bird.hop; bird.rotation.y+=dt*3*bird.hop; bird.rotation.z=Math.sin(k*40)*.12*bird.hop; } else { bird.rotation.y=-2.3+Math.sin(time*.7)*.35*(Math.sin(time*.23)>0?1:.2); bird.rotation.z=0; }
};
update(0,AL.S);
return {group,update,jetway,tug,world:AL.world};
};
}
