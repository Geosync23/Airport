/* World-building kit shared by airport.js, terminal.js and the w_*.js files (all inside AL.W).
   One uber material draws almost every static thing: per-vertex colour, roughness, metalness, room light, glow and the sign atlas,
   so that a whole chunk of building is a single draw call. */
{
const T=THREE, M=AL.M, TAU=Math.PI*2, W=AL.W={};
const lin=W.lin=hex=>new T.Color(hex);
W.TAU=TAU;
/* ---------------------------------------------------------------- shared uniforms (update sets them from S.night and the view mode) */
const U=W.U={uFlood:{value:new T.Color(0,0,0)},uRoom:{value:new T.Color(0,0,0)},uGlow:{value:.62},uSign:{value:.12},uAtlas:{value:null},uTime:{value:0},uNight:{value:0}};

/* ---------------------------------------------------------------- sign atlas with a simple shelf packer */
const AT=2048, AV=2688, cv=document.createElement('canvas'); cv.width=AT; cv.height=AV; const cx=cv.getContext('2d');
const atlas=W.atlas=new T.CanvasTexture(cv); atlas.colorSpace=T.SRGBColorSpace; atlas.anisotropy=8; U.uAtlas.value=atlas;
const cells=W.cells={}; let sx=0,sy=0,sh=0;
W.cell=(name,w,h,draw)=>{ if(cells[name]) return cells[name]; if(sx+w>AT){ sx=0; sy+=sh; sh=0; } if(sy+h>AV) console.warn('sign atlas full at',name);
  cx.save(); cx.beginPath(); cx.rect(sx,sy,w,h); cx.clip(); cx.translate(sx,sy); draw(cx,w,h); cx.restore();
  const r=[(sx+1.5)/AT,1-(sy+h-1.5)/AV,(sx+w-1.5)/AT,1-(sy+1.5)/AV]; r.ar=w/h; sx+=w; sh=Math.max(sh,h); atlas.needsUpdate=true; return cells[name]=r; };
W.txt=(bg,fg,text,o={})=>(c,w,h)=>{ if(bg){c.fillStyle=bg; c.fillRect(0,0,w,h);} if(o.border){c.strokeStyle=o.border;c.lineWidth=h*.06;c.strokeRect(h*.05,h*.05,w-h*.1,h-h*.1);}
  c.fillStyle=fg; c.textAlign=o.al||'center'; c.textBaseline='middle'; c.font=`${o.w||700} ${h*(o.s||.7)}px ${o.f||'Helvetica,Arial,sans-serif'}`; c.fillText(text,o.al==='left'?h*.3:w/2,h*.54,w*.92); };

/* ---------------------------------------------------------------- materials */
const HEADV='#include <common>\nattribute vec4 aC; attribute vec4 aM; attribute vec2 aU; varying vec3 vC; varying vec4 vM; varying vec2 vAU;';
W.uber=(o={})=>{ const m=new T.MeshStandardMaterial({roughness:1,metalness:1,...o});
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uFlood:U.uFlood,uRoom:U.uRoom,uGlow:U.uGlow,uSign:U.uSign,uAtlas:U.uAtlas});
    s.vertexShader=s.vertexShader.replace('#include <common>',HEADV).replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC.rgb*aC.rgb; vM=aM; vAU=aU;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vAU; uniform vec3 uFlood,uRoom; uniform float uGlow,uSign; uniform sampler2D uAtlas;')
      .replace('#include <map_fragment>','vec4 sgn=texture2D(uAtlas,vAU); bool isS=vM.w>.25&&vM.w<.75; if(isS&&sgn.a<.5) discard; diffuseColor.rgb*=isS?vC*sgn.rgb:vC;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*vM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vM.y;')
      .replace('#include <emissivemap_fragment>','if(vM.w>.75){ totalEmissiveRadiance+=diffuseColor.rgb*uGlow; diffuseColor.rgb*=.15; } else totalEmissiveRadiance+=diffuseColor.rgb*(isS?vec3(uSign):mix(uFlood,uRoom,vM.z));'); };
  m.customProgramCacheKey=()=>'uber'; return m; };
W.glassMat=(o={})=>{ const m=new T.MeshStandardMaterial({roughness:.05,metalness:.4,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide,...o});
  m.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC; varying vec3 vC;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC.rgb*aC.rgb;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC;').replace('#include <map_fragment>','diffuseColor.rgb*=vC;'); };
  m.customProgramCacheKey=()=>'glassA'; return m; };
const mats=W.mats={all:W.uber(),glass:W.glassMat(),inst:W.uber(),inst2:W.uber(),instG:W.glassMat({opacity:.24})};   // inst: instanced with colours, inst2: instanced without
/*               rough metal room glow */
const KEY=W.KEY={solid:[.72,0,0,0],metal:[.36,.55,0,0],inner:[.8,0,1,0],imetal:[.34,.5,1,0],gloss:[.3,0,1,0],fine:[.35,0,1,0],glow:[1,0,0,1],sign:[.5,0,1,.5],glass:[0,0,0,0]};

/* ---------------------------------------------------------------- geometry collector */
const BOX=W.BOX=new T.BoxGeometry(1,1,1), cylCache={};
const CYL=W.CYL=(n=12,top=1)=>cylCache[n+'_'+top]||(cylCache[n+'_'+top]=new T.CylinderGeometry(top,1,1,n));
const SPH=W.SPH=new T.SphereGeometry(1,12,8);
/* box without its bottom for things standing on something: 10 triangles */
const BOX5=W.BOX5=(()=>{ const g=BOX.clone(), id=Array.from(g.index.array); g.setIndex(id.filter((_,i)=>!(i>=18&&i<24))); return g; })();
const colCache=new Map(), col=c=>{ if(c.isColor) return c; let r=colCache.get(c); if(!r) colCache.set(c,r=lin(c)); return r; };
const V=new T.Vector3(), N3=new T.Matrix3();
class Batch{
  constructor(){ this.list=[]; this.m=new T.Matrix4(); this.id=true; }
  add(key,geo,color=0xffffff,m=null){ const mat=this.id?(m?m.clone():new T.Matrix4()):m?this.m.clone().multiply(m):this.m.clone(); this.list.push({key,geo,mat,c:col(color)}); return this; }
  at(m,fn){ const o=this.m,i=this.id; this.m=o.clone().multiply(m); this.id=false; fn(this); this.m=o; this.id=i; return this; }
  box(key,c,w,h,d,x,y,z,rx=0,ry=0,rz=0){ return this.add(key,BOX,c,M(x,y,z,rx,ry,rz,w,h,d)); }
  /* box standing on y (no underside) */
  std(key,c,w,h,d,x,y,z,ry=0){ return this.add(key,BOX5,c,M(x,y+h/2,z,0,ry,0,w,h,d)); }
  rbox(key,c,w,h,d,x,y,z,r=.05,ry=0){ return this.add(key,AL.rbox(w,h,d,r,1),c,M(x,y,z,0,ry,0)); }
  cyl(key,c,r,h,x,y,z,rx=0,rz=0,n=12,top=1){ return this.add(key,CYL(n,top),c,M(x,y,z,rx,0,rz,r,h,r)); }
  bar(key,c,r,a,b,n=6){ const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),L=d.length(); const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    return this.add(key,CYL(n),c,new T.Matrix4().compose(A.add(B).multiplyScalar(.5),q,new T.Vector3(r,L,r))); }
  /* square-section beam between two points: w across, h up */
  beam(key,c,w,h,a,b){ const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B); const m=new T.Matrix4().lookAt(A,B,new T.Vector3(0,1,0)); m.scale(new T.Vector3(w,h,L)); m.setPosition(A.add(B).multiplyScalar(.5)); return this.add(key,BOX,c,m); }
  wheel(x,y,z,r,w,hub=0x9aa3a8){ this.cyl('solid',0x17181a,r,w,x,y,z,0,Math.PI/2,18); this.cyl('metal',hub,r*.56,w+.02,x,y,z,0,Math.PI/2,12); return this.cyl('solid',0x3a3d40,r*.2,w+.06,x,y,z,0,Math.PI/2,8); }
  sign(cell,w,h,x,y,z,ry=0,rx=0){ if(typeof cell==='string') cell=cells[cell]; const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv,[u0,v0,u1,v1]=cell; for(let i=0;i<4;i++) uv.setXY(i,u0+(u1-u0)*uv.getX(i),v0+(v1-v0)*uv.getY(i)); return this.add('sign',g,0xffffff,M(x,y,z,rx,ry,0)); }
  /* flat quad facing up */
  quad(key,c,x0,z0,x1,z1,y){ return this.add(key,PLN,c,M((x0+x1)/2,y,(z0+z1)/2,-Math.PI/2,0,0,Math.abs(x1-x0),Math.abs(z1-z0),1)); }
  /* one mesh per chunk of x (opt.chunk metres) and per material (everything / glass) */
  build(_,parent,opt={}){
    const sets={};
    for(const e of this.list){ let k=e.key==='glass'?'glass':'all'; if(opt.chunk){ if(!e.geo.boundingSphere) e.geo.computeBoundingSphere(); V.copy(e.geo.boundingSphere.center).applyMatrix4(e.mat); k+='|'+Math.floor((V.x-(opt.x0||0))/opt.chunk); } (sets[k]||=[]).push(e); }
    const out={list:[]};
    for(const k in sets){ const g=pack(sets[k]), gl=k.startsWith('glass'), mesh=new T.Mesh(g,gl?(opt.glass||mats.glass):(opt.mat||mats.all));
      mesh.castShadow=opt.shadow!==false&&!gl; mesh.receiveShadow=!gl; if(gl) mesh.renderOrder=opt.glassOrder??25; mesh.name=(opt.name||'')+k; if(parent) parent.add(mesh); out.list.push(mesh); out[gl?'glass':'solid']=mesh; }
    if(AL.solid) AL.solid(this.list); this.list=[]; return out;
  }
  geometry(){ return pack(this.list); }
}
const PLN=new T.PlaneGeometry(1,1);
const pack=list=>{
  let n=0,ni=0; for(const e of list){ const c=e.geo.attributes.position.count; n+=c; ni+=e.geo.index?e.geo.index.count:c; }
  const p=new Float32Array(n*3),q=new Int8Array(n*4),c=new Uint8Array(n*4),mt=new Uint8Array(n*4),u=new Uint16Array(n*2),id=n>65535?new Uint32Array(ni):new Uint16Array(ni); let o=0,oi=0;
  for(const {geo,mat,c:cl,key} of list){ const P=geo.attributes.position,Nn=geo.attributes.normal,Uv=geo.attributes.uv,C=geo.attributes.color,I=geo.index,cnt=P.count,flip=mat.determinant()<0,K=KEY[key],e=mat.elements; N3.getNormalMatrix(mat);
    const r=cl.r,g=cl.g,b=cl.b,sg=key==='sign', cr=Math.round(255*Math.sqrt(Math.min(1,r))),cg=Math.round(255*Math.sqrt(Math.min(1,g))),cb=Math.round(255*Math.sqrt(Math.min(1,b)));
    for(let i=0;i<cnt;i++){ const j=o+i,x=P.getX(i),y=P.getY(i),z=P.getZ(i); p[j*3]=e[0]*x+e[4]*y+e[8]*z+e[12]; p[j*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13]; p[j*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
      V.set(Nn.getX(i),Nn.getY(i),Nn.getZ(i)).applyMatrix3(N3).normalize(); q[j*4]=V.x*127; q[j*4+1]=V.y*127; q[j*4+2]=V.z*127;
      if(C){ c[j*4]=255*Math.sqrt(Math.min(1,r*C.getX(i))); c[j*4+1]=255*Math.sqrt(Math.min(1,g*C.getY(i))); c[j*4+2]=255*Math.sqrt(Math.min(1,b*C.getZ(i))); } else { c[j*4]=cr; c[j*4+1]=cg; c[j*4+2]=cb; } c[j*4+3]=255;
      mt[j*4]=K[0]*255; mt[j*4+1]=K[1]*255; mt[j*4+2]=K[2]*255; mt[j*4+3]=K[3]*255; if(sg){ u[j*2]=Uv.getX(i)*65535; u[j*2+1]=Uv.getY(i)*65535; } }
    const m=I?I.count:cnt; for(let i=0;i<m;i++){ const k=flip?i-(i%3)+(2-i%3):i; id[oi+i]=o+(I?I.getX(k):k); } o+=cnt; oi+=m; }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(p,3)); g.setAttribute('normal',new T.BufferAttribute(q,4,true)); g.setAttribute('aC',new T.BufferAttribute(c,4,true)); g.setAttribute('aM',new T.BufferAttribute(mt,4,true)); g.setAttribute('aU',new T.BufferAttribute(u,2,true)); g.setIndex(new T.BufferAttribute(id,1)); g.computeBoundingSphere(); return g;
};
W.Batch=Batch;
/* side profile [[z,y],...] extruded to width w, centred on x=0 */
W.prof=(pts,w,bev=.04)=>{ const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))); const g=new T.ExtrudeGeometry(s,{depth:w-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:1,bevelOffset:-bev}); g.rotateY(-Math.PI/2); g.translate(w/2-bev,0,0); return g; };
W.instanced=(parent,geo,mat,list,colors,shadow=false)=>{ const m=new T.InstancedMesh(geo,mat,list.length); list.forEach((x,i)=>{ m.setMatrixAt(i,x); if(colors) m.setColorAt(i,col(colors[i])); }); m.castShadow=shadow; m.receiveShadow=true; m.computeBoundingSphere(); parent.add(m); return m; };

/* Flat ground polygons, y=0, uv = world metres / tile */
W.Flat=class{
  constructor(tile=1){ this.p=[]; this.c=[]; this.u=[]; this.tile=tile; }
  tri(a,b,c,col,uv){ if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0){ [b,c]=[c,b]; if(uv) uv=[uv[0],uv[2],uv[1]]; }
    [a,b,c].forEach((q,i)=>{ this.p.push(q[0],0,q[1]); this.c.push(col.r,col.g,col.b); if(uv) this.u.push(...uv[i]); else this.u.push(q[0]/this.tile,-q[1]/this.tile); }); }
  quad(a,b,c,d,col,uv){ this.tri(a,b,c,col,uv&&[uv[0],uv[1],uv[2]]); this.tri(a,c,d,col,uv&&[uv[0],uv[2],uv[3]]); }
  rect(x0,z0,x1,z1,col){ this.quad([x0,z0],[x1,z0],[x1,z1],[x0,z1],col); }
  poly(pts,col){ const V=pts.map(p=>new T.Vector2(p[0],p[1])); for(const f of T.ShapeUtils.triangulateShape(V,[])) this.tri(pts[f[0]],pts[f[1]],pts[f[2]],col); }
  /* stroke a polyline; dash=[on,off] metres; off = sideways offset */
  line(pts,w,col,dash=null,off=0){ const n=pts.length,nr=[]; for(let i=0;i<n;i++){ const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1; nr.push([-(b[1]-a[1])/L,(b[0]-a[0])/L]); }
    const at=(i,t,o)=>{ const j=Math.min(n-1,i+1); return [AL.lerp(pts[i][0]+nr[i][0]*o,pts[j][0]+nr[j][0]*o,t),AL.lerp(pts[i][1]+nr[i][1]*o,pts[j][1]+nr[j][1]*o,t)]; }; let s=0;
    for(let i=0;i<n-1;i++){ const L=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]); if(L<1e-6) continue; const seg=(t0,t1)=>this.quad(at(i,t0,off-w/2),at(i,t0,off+w/2),at(i,t1,off+w/2),at(i,t1,off-w/2),col);
      if(!dash) seg(0,1); else { const P=dash[0]+dash[1]; for(let k=Math.floor(s/P);k*P<s+L;k++){ const t0=Math.max(0,(k*P-s)/L),t1=Math.min(1,(k*P+dash[0]-s)/L); if(t1>t0) seg(t0,t1); } } s+=L; } }
  build(mat,parent,order){ const g=new T.BufferGeometry(),n=this.p.length/3,nn=new Int8Array(n*4),c=new Uint16Array(this.c.length); for(let i=0;i<n;i++) nn[i*4+1]=127; for(let i=0;i<c.length;i++) c[i]=Math.min(1,this.c[i])*65535;
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.BufferAttribute(nn,4,true)); g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2)); g.setAttribute('color',new T.BufferAttribute(c,3,true));
    const m=new T.Mesh(g,mat); m.receiveShadow=true; m.renderOrder=order; parent.add(m); this.p=this.c=this.u=null; return m; }
};
W.arc=(cx,cz,r,a0,a1,n=16)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [cx+r*Math.cos(a),cz+r*Math.sin(a)];});
/* alpha blended, but drawn inside the opaque pass so the ground order holds */
W.DECAL={depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};

/* ---------------------------------------------------------------- moving belts: ribbons along polylines. slot = index into W.beltOff (metres travelled)
   kind 0 rubber belt, 1 carousel slats, 2 escalator steps, 3 roller bed */
W.beltOff=new Float32Array(48); let slots=0; W.beltSlot=()=>slots++;
W.Belts=class{ constructor(){ this.p=[]; this.b=[]; this.id=[]; }
  ribbon(pts,w,slot,kind=0,closed=false){ const n=pts.length; let s=0; const base=this.p.length/3;
    for(let i=0;i<n;i++){ const a=closed&&i===0?pts[n-2]:pts[Math.max(0,i-1)],b=closed&&i===n-1?pts[1]:pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L; if(i) s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]);
      let k=1; if(i>0&&i<n-1){ const d1=[pts[i][0]-pts[i-1][0],pts[i][2]-pts[i-1][2]],l1=Math.hypot(...d1)||1; k=1/Math.max(.5,Math.abs((-d1[1]/l1)*nx+(d1[0]/l1)*nz)); }
      for(const q of [-1,1]){ this.p.push(pts[i][0]+nx*q*w/2*k,pts[i][1],pts[i][2]+nz*q*w/2*k); this.b.push(s,q*w/2,slot,kind); } }
    for(let i=0;i<n-1;i++){ const a=base+i*2; this.id.push(a,a+1,a+2,a+1,a+3,a+2); } return s; }
  build(parent){ const g=new T.BufferGeometry(),nn=new Float32Array(this.p.length); for(let i=1;i<nn.length;i+=3) nn[i]=1; g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.BufferAttribute(nn,3)); g.setAttribute('aB',new T.Float32BufferAttribute(this.b,4)); g.setIndex(this.id);
    const m=new T.Mesh(g,W.beltMat()); m.receiveShadow=true; parent.add(m); return m; }
};
let bm=null; W.beltMat=()=>{ if(bm) return bm; bm=new T.MeshStandardMaterial({roughness:.6}); bm.onBeforeCompile=s=>{ s.uniforms.uOff={value:W.beltOff}; s.uniforms.uRoom=U.uRoom;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aB; uniform float uOff[48]; varying vec4 vB; varying float vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aB; vO=uOff[int(aB.z+.5)];');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vB; varying float vO; uniform vec3 uRoom;').replace('#include <map_fragment>',`{ float s=vB.x-vO, w=vB.y; int k=int(vB.w+.5); vec3 c; float fw=fwidth(vB.x)+1e-4;
    if(k==0){ c=vec3(.028,.03,.034); float f=fract(s/1.2), e=fw/1.2+.02; c=mix(c,vec3(.13,.14,.15),(1.-smoothstep(0.,e,abs(f-.5)-.012))*min(1.,.05/max(fw,.02))); }
    else if(k==1){ float f=fract(s/.55+abs(w)*.32); c=mix(vec3(.035,.037,.042),vec3(.12,.125,.135),smoothstep(0.,.16,f)*(1.-.6*f)); c=mix(c,vec3(.5),(1.-smoothstep(0.,.03,abs(f-.06)))*.4*step(fw,.12)); }
    else if(k==2){ float f=fract(s/.4); c=vec3(.3,.31,.33)*(.35+.65*smoothstep(0.,.5,f)); c*=.8+.2*step(.5,fract(w*22.))*step(fw,.03); if(f>.86||abs(w)>.44) c=mix(c,vec3(.85,.55,.03),.85*step(fw,.2)); }
    else { float f=fract(vB.x/.14); c=mix(vec3(.05),vec3(.55,.57,.6),smoothstep(0.,.35,f)*(1.-smoothstep(.55,1.,f))); c=mix(c,vec3(.3),smoothstep(.05,.14,fw)); }
    diffuseColor.rgb=c; }`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uRoom;'); }; bm.customProgramCacheKey=()=>'belt'; return bm; };
}
