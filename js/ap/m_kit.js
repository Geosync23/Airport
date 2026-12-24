/* Movers kit: geometry collector, primitives and shader plumbing shared by people.js, m_vehicles.js, m_planes.js, m_trains.js.
   Every geometry carries: position, normal, color (linear), uv (x<0 = untextured), aX (part, emissive kind, tint 0..255, variant), aR (rough, metal), aPv (pivot). */
{
const T=THREE, M=AL.M, TAU=Math.PI*2, K=AL.MK={};
K.U={uNight:{value:0},uTime:{value:0},uInDay:{value:.34},uInNight:{value:.66}};      // shared by every movers material
const BOX=new T.BoxGeometry(1,1,1), cyc={}, sph={};
K.CYL=(n=10,top=1,open=false)=>cyc[n+'_'+top+open]||(cyc[n+'_'+top+open]=new T.CylinderGeometry(top,1,1,n,1,open));
K.SPH=(a=10,b=7)=>sph[a+'_'+b]||(sph[a+'_'+b]=new T.SphereGeometry(1,a,b));
/* box with one bevel, smooth shaded across the bevel: 44 triangles */
const cb=new Map();
K.cbox=(w,h,d,r=.04)=>{ const key=[w,h,d,r].join(); if(cb.has(key)) return cb.get(key); r=Math.min(r,w/2.02,h/2.02,d/2.02);
  const H=[w/2,h/2,d/2],p=[],n=[],id=[],at={}; const V=(ax,s,a,b)=>{ const u=(ax+1)%3,v=(ax+2)%3,q=[0,0,0],m=[0,0,0]; q[ax]=s*H[ax]; q[u]=a*(H[u]-r); q[v]=b*(H[v]-r); m[ax]=s; at[[ax,s,a,b]]=p.length/3; p.push(...q); n.push(...m); };
  for(let ax=0;ax<3;ax++)for(const s of[-1,1])for(const a of[-1,1])for(const b of[-1,1])V(ax,s,a,b);
  const tri=(a,b,c)=>{ const A=new T.Vector3(...p.slice(a*3,a*3+3)),B=new T.Vector3(...p.slice(b*3,b*3+3)),C=new T.Vector3(...p.slice(c*3,c*3+3)); const nn=B.clone().sub(A).cross(C.clone().sub(A)), m=A.add(B).add(C); nn.dot(m)>0?id.push(a,b,c):id.push(a,c,b); };
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
  for(let ax=0;ax<3;ax++)for(const s of[-1,1])quad(at[[ax,s,-1,-1]],at[[ax,s,1,-1]],at[[ax,s,1,1]],at[[ax,s,-1,1]]);
  for(let ax=0;ax<3;ax++){ const u=(ax+1)%3; for(const s of[-1,1])for(const t of[-1,1]) quad(at[[ax,s,t,-1]],at[[ax,s,t,1]],at[[u,t,1,s]],at[[u,t,-1,s]]); }
  for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])tri(at[[0,x,y,z]],at[[1,y,z,x]],at[[2,z,x,y]]);
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(n,3)); g.setIndex(id); cb.set(key,g); return g; };
/* make a closed indexed surface face outwards, then shade it */
K.outward=(g,cr=.7)=>{ const P=g.attributes.position,I=g.index,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3(); for(let i=0;i<P.count;i++) m.add(a.fromBufferAttribute(P,i)); m.divideScalar(P.count); let v=0; for(let i=0;i<I.count;i+=3){ a.fromBufferAttribute(P,I.getX(i)).sub(m);b.fromBufferAttribute(P,I.getX(i+1)).sub(m);c.fromBufferAttribute(P,I.getX(i+2)).sub(m); v+=a.dot(b.cross(c)); } if(v<0){ const q=I.array; for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t;} } g.deleteAttribute('normal'); return K.smooth(g,cr); };
/* average normals of coincident vertices whose faces meet at less than `crease` radians */
K.smooth=(g,crease=.8)=>{ if(g.index) g=g.toNonIndexed(); g.computeVertexNormals(); const P=g.attributes.position.array,N=g.attributes.normal.array,n=P.length/3,map=new Map(),out=new Float32Array(N.length),c=Math.cos(crease); for(let i=0;i<n;i++){ const k=Math.round(P[i*3]*1e3)+'_'+Math.round(P[i*3+1]*1e3)+'_'+Math.round(P[i*3+2]*1e3); let l=map.get(k); if(!l) map.set(k,l=[]); l.push(i); }
  for(const l of map.values()) for(const i of l){ let x=0,y=0,z=0; for(const j of l) if(N[i*3]*N[j*3]+N[i*3+1]*N[j*3+1]+N[i*3+2]*N[j*3+2]>c){ x+=N[j*3];y+=N[j*3+1];z+=N[j*3+2]; } const q=Math.hypot(x,y,z)||1; out[i*3]=x/q;out[i*3+1]=y/q;out[i*3+2]=z/q; } N.set(out); return g; };
/* round the corners of a closed outline */
K.round=(pts,r,n=3)=>{ const o=[],m=pts.length; for(let i=0;i<m;i++){ const a=pts[(i+m-1)%m],b=pts[i],c=pts[(i+1)%m],q=typeof r==='function'?r(b,i):r; if(!q){o.push(b);continue;} const l1=Math.hypot(a[0]-b[0],a[1]-b[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),k=Math.min(q,l1*.45,l2*.45); const A=[b[0]+(a[0]-b[0])/l1*k,b[1]+(a[1]-b[1])/l1*k],C=[b[0]+(c[0]-b[0])/l2*k,b[1]+(c[1]-b[1])/l2*k]; for(let j=0;j<=n;j++){ const t=j/n,u=1-t; o.push([u*u*A[0]+2*u*t*b[0]+t*t*C[0],u*u*A[1]+2*u*t*b[1]+t*t*C[1]]); } } return o; };
/* side profile [[z,y],...] extruded to width w, centred on x=0 */
K.prof=(pts,w,bev=.04)=>{ const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));
  const g=new T.ExtrudeGeometry(s,{depth:w-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:1,bevelOffset:-bev}); g.translate(0,0,-(w-2*bev)/2); g.rotateY(-Math.PI/2); g.deleteAttribute('uv'); return bev>0?K.smooth(g,.85):g; };
/* closed rings of equal length -> skin */
K.loft=(secs,cap=true)=>{ const n=secs[0].length,p=[],id=[]; secs.forEach(s=>s.forEach(q=>p.push(...q)));
  for(let i=0;i<secs.length-1;i++) for(let j=0;j<n;j++){ const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n; id.push(a,b,c,b,d,c); }
  if(cap) for(const [o,f] of [[0,1],[(secs.length-1)*n,0]]){ const o2=p.length/3; for(let j=0;j<n;j++) p.push(...p.slice((o+j)*3,(o+j)*3+3)); for(let j=1;j<n-1;j++) f?id.push(o2,o2+j+1,o2+j):id.push(o2,o2+j,o2+j+1); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setIndex(id); g.computeVertexNormals(); return g; };

K.Bag=class{
  constructor(){ this.l=[]; this.m=new T.Matrix4(); this.s={part:0,em:0,tint:0,vr:0,rough:.62,metal:0,pv:null,slot:0}; }
  set(o,fn){ const k=this.s; this.s={...k,...o}; fn(this); this.s=k; return this; }
  at(m,fn){ const o=this.m; this.m=o.clone().multiply(m); fn(this); this.m=o; return this; }
  add(geo,color=0xffffff,m=null){ const mat=this.m.clone(); if(m)mat.multiply(m); const s={...this.s}; if(s.pv){ s.pv=new T.Vector3(...s.pv).applyMatrix4(this.m).toArray(); } this.l.push({geo,mat,c:new T.Color(color),s}); return this; }
  box(c,w,h,d,x,y,z,rx=0,ry=0,rz=0){ return this.add(BOX,c,M(x,y,z,rx,ry,rz,w,h,d)); }
  rbox(c,w,h,d,x,y,z,r=.05,ry=0,rx=0,rz=0){ return this.add(K.cbox(w,h,d,r),c,M(x,y,z,rx,ry,rz)); }
  cyl(c,r,h,x,y,z,rx=0,rz=0,n=10,top=1){ return this.add(K.CYL(n,top),c,M(x,y,z,rx,0,rz,r,h,r)); }
  sph(c,x,y,z,a,b=a,d=a,n=10,k=7){ return this.add(K.SPH(n,k),c,M(x,y,z,0,0,0,a,b,d)); }
  bar(c,r,a,b,n=5){ const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),L=d.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()); return this.add(K.CYL(n),c,new T.Matrix4().compose(A.add(B).multiplyScalar(.5),q,new T.Vector3(r,L,r))); }
  tube(c,r,pts,seg=16,n=5){ return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg,r,n),c); }
  prof(c,pts,w,bev=.04,x=0){ return this.add(K.prof(pts,w,bev),c,M(x,0,0)); }
  /* flat polygon panel on a side: pts [[z,y]...] at x, facing sign(s) */
  side(c,pts,x,s){ const g=new T.ShapeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])))); g.rotateY(-Math.PI/2); if(s>0){ const i=g.index.array; for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t;} const n=g.attributes.normal; for(let k=0;k<n.count;k++)n.setXYZ(k,1,0,0); } g.deleteAttribute('uv'); return this.add(g,c,M(x,0,0)); }
  sign(cell,base,w,h,x,y,z,ry=0,rx=0){ const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv,[u0,v0,u1,v1]=cell; for(let i=0;i<4;i++)uv.setXY(i,u0+(u1-u0)*uv.getX(i),v0+(v1-v0)*uv.getY(i)); g.userData.uv=1; return this.add(g,base,M(x,y,z,rx,ry,0)); }
  tris(){ let n=0; for(const e of this.l) n+=(e.geo.index?e.geo.index.count:e.geo.attributes.position.count)/3; return n; }
  build(){ let nv=0,ni=0; for(const e of this.l){ nv+=e.geo.attributes.position.count; ni+=e.geo.index?e.geo.index.count:e.geo.attributes.position.count; }
    const p=new Float32Array(nv*3),q=new Float32Array(nv*3),c=new Float32Array(nv*3),u=new Float32Array(nv*2),x=new Uint8Array(nv*4),r=new Uint8Array(nv*4),pv=new Float32Array(nv*3),id=nv>65535?new Uint32Array(ni):new Uint16Array(ni); const v=new T.Vector3(),nm=new T.Matrix3(); let o=0,k=0;
    for(const {geo,mat,c:col,s} of this.l){ if(!geo.attributes.normal) geo.computeVertexNormals(); const P=geo.attributes.position,N=geo.attributes.normal,U=geo.userData.uv?geo.attributes.uv:null,I=geo.index,n=P.count,C=geo.attributes.color; nm.getNormalMatrix(mat); const flip=mat.determinant()<0,cn=I?I.count:n;
      for(let i=0;i<cn;i+=3){ const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,d=I?I.getX(i+2):i+2; id[k++]=o+a; id[k++]=o+(flip?d:b); id[k++]=o+(flip?b:d); }
      for(let i=0;i<n;i++,o++){ v.fromBufferAttribute(P,i).applyMatrix4(mat).toArray(p,o*3); v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize().toArray(q,o*3); c[o*3]=col.r*(C?C.getX(i):1); c[o*3+1]=col.g*(C?C.getY(i):1); c[o*3+2]=col.b*(C?C.getZ(i):1); if(U){u[o*2]=U.getX(i);u[o*2+1]=U.getY(i);}else u[o*2]=-1;
        x[o*4]=s.part;x[o*4+1]=s.em;x[o*4+2]=Math.round(s.tint*255);x[o*4+3]=s.vr; r[o*4]=s.rough*255;r[o*4+1]=s.metal*255;r[o*4+2]=s.slot; if(s.pv){pv[o*3]=s.pv[0];pv[o*3+1]=s.pv[1];pv[o*3+2]=s.pv[2];} } }
    const g=new T.InstancedBufferGeometry(); const A=(n,a,k,z)=>g.setAttribute(n,new T.BufferAttribute(a,k,z)); A('position',p,3);A('normal',q,3);A('color',c,3);A('uv',u,2);A('aX',x,4);A('aR',r,4);A('aPv',pv,3); g.setIndex(new T.BufferAttribute(id,1)); g.instanceCount=0; g.boundingSphere=new T.Sphere(new T.Vector3(),1e6); return g; }
};

/* the same model for far away: parts smaller than `size` metres are left out and bevelled boxes become plain ones */
K.simple=(bag,size)=>{ const o=new K.Bag(),bx=new T.Box3(),v=new T.Vector3(),c=new T.Vector3(),bev=new Set(cb.values()); for(const e of bag.l){ const g=e.geo; if(!g.boundingBox)g.computeBoundingBox(); bx.copy(g.boundingBox).applyMatrix4(e.mat).getSize(v); if(v.length()<size)continue; if(!bev.has(g)){o.l.push(e);continue;} g.boundingBox.getSize(v);g.boundingBox.getCenter(c); o.l.push({...e,geo:BOX,mat:e.mat.clone().multiply(M(c.x,c.y,c.z,0,0,0,v.x,v.y,v.z))}); } return o; };

/* Material whose vertex stage is supplied by the caller.
   head: declarations; xf: code that edits `vec3 P, vec3 N` and sets vCol, vEm (vec3 multiplier), vRM (rough,metal), vLift, vUv2/vLay */
K.mat=(name,head,xf,o={})=>{
  const vh=`#include <common>\nuniform float uNight,uTime,uInDay,uInNight; attribute vec4 aX,aR; attribute vec3 aPv,color; varying vec3 vCol,vEmi; varying vec2 vRM,vTuv; varying float vLay;
  vec3 rX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);} vec3 rY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);} vec3 rZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
  float lift(float inside){return inside>0.5?mix(uInDay,uInNight,uNight):uNight*.10;}\n`+head;
  const body=`vec3 P=position,N=normal; float vEm=0.,vLift=0.; vec3 cT=vec3(1.); vCol=color; vRM=aR.xy/255.; vTuv=uv; vLay=0.;\n${xf}\n vEmi=vCol*(vLift*mix(vec3(1.),vec3(1.06,.88,.66),uNight)+vEm);`;
  const std={roughness:1,metalness:1,...o.std}, m=new T.MeshStandardMaterial(std); if(o.tex) m.userData.tex=o.tex;
  const U=s=>{Object.assign(s.uniforms,K.U,o.uniforms||{});};
  const vs=(s)=>{ s.vertexShader=s.vertexShader.replace('#include <common>',vh); };
  m.onBeforeCompile=s=>{ U(s); vs(s);
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',body+'\n#include <uv_vertex>').replace('#include <beginnormal_vertex>','vec3 objectNormal=N;').replace('#include <begin_vertex>','vec3 transformed=P;');
    const arr=o.array, tx=o.uniforms&&o.uniforms.uTex?(arr?'uniform mediump sampler2DArray uTex;':'uniform sampler2D uTex;'):'';
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vCol,vEmi; varying vec2 vRM,vTuv; varying float vLay; ${tx}`)
     .replace('#include <color_fragment>',`vec3 em=vEmi; diffuseColor.rgb=vCol; ${tx?`if(vTuv.x>=0.){ vec4 q=texture(uTex,${arr?'vec3(vTuv,floor(vLay+.5))':'vTuv'}); q.rgb/=max(q.a,.02); vec3 c2=mix(vCol,min(q.rgb,vec3(1.)),q.a); em*=c2/max(vCol,vec3(.02)); diffuseColor.rgb=c2; }`:''}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y;')
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=em;'+(o.frag||'')); };
  m.customProgramCacheKey=()=>'mk_'+name;
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}); d.onBeforeCompile=s=>{ U(s); vs(s); s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',body).replace('#include <begin_vertex>','vec3 transformed=P;'); }; d.customProgramCacheKey=()=>'mkd_'+name;
  m.userData.depth=d; return m; };

/* instanced attributes: pool of Float32 arrays shared by a mesh */
K.inst=(geo,cap,spec)=>{ const o={cap,n:0,geo}; for(const [n,k] of spec){ const a=new T.InstancedBufferAttribute(new Float32Array(cap*k),k); a.setUsage(T.DynamicDrawUsage); geo.setAttribute(n,a); o[n]=a.array; (o.list||(o.list=[])).push(a); }
  o.commit=()=>{ geo.instanceCount=o.n; if(o.mesh) o.mesh.visible=o.n>0; if(!o.n) return; for(const a of o.list){ (a.rg||(a.rg={start:0,count:0})).count=o.n*a.itemSize; a.updateRanges[0]=a.rg; a.updateRanges.length=1; a.needsUpdate=true; } }; return o; };
K.mesh=(inst,mat,shadow)=>{ const m=new T.Mesh(inst.geo,mat); m.frustumCulled=false; m.receiveShadow=true; m.castShadow=!!shadow; if(mat.userData.depth) m.customDepthMaterial=mat.userData.depth; inst.mesh=m; m.matrixAutoUpdate=false; return m; };
/* a mesh that exists only in the shadow map */
K.shadowOnly=(inst,mat)=>{ const m=K.mesh(inst,mat,true); m.onBeforeShadow=()=>{inst.geo.instanceCount=inst.n;}; m.onBeforeRender=()=>{inst.geo.instanceCount=0;}; m.renderOrder=-1; return m; };

/* flat things on the ground, one draw call. rgb is added, a darkens (premultiplied). shape 0 blob, 1 head-light cone, 2 ring, 3 soft rectangle */
K.decals=(cap,order=21)=>{ const g=new T.InstancedBufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3)); g.setIndex([0,2,1,0,3,2]); g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
  const o=K.inst(g,cap,[['iA',4],['iB',4],['iC',4]]);   // iA x y z yaw | iB halfwidth halflength shape - | iC rgba
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,
    vertexShader:'attribute vec4 iA,iB,iC; varying vec2 q; varying vec4 c; varying float k; void main(){ q=position.xz; c=iC; k=iB.z; vec3 p=vec3(position.x*iB.x,0.,position.z*iB.y); float a=cos(iA.w),s=sin(iA.w); p=vec3(p.x*a+p.z*s,0.,-p.x*s+p.z*a)+iA.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:'varying vec2 q; varying vec4 c; varying float k; void main(){ float r=length(q),v; if(k<.5) v=pow(clamp(1.-r,0.,1.),1.2); else if(k<1.5){ float t=(1.-q.y)*.5; float w=.25+.75*t; v=smoothstep(1.,.0,abs(q.x)/w)*smoothstep(0.,.12,t)*pow(1.-t,1.3); } else if(k<2.5) v=smoothstep(.74,.8,r)*smoothstep(1.,.94,r); else v=smoothstep(1.,.72,abs(q.x))*smoothstep(1.,.86,abs(q.y)); if(v<.004) discard; gl_FragColor=c*v; }'});
  const me=new T.Mesh(g,m); me.frustumCulled=false; me.renderOrder=order; me.matrixAutoUpdate=false; o.mesh=me;
  o.put=(x,y,z,yaw,w,l,k,r,gg,b,a)=>{ if(o.n>=cap) return; const i=o.n++*4,A=o.iA,B=o.iB,C=o.iC; A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=yaw;B[i]=w;B[i+1]=l;B[i+2]=k;C[i]=r;C[i+1]=gg;C[i+2]=b;C[i+3]=a; }; return o; };
/* camera facing glows and puffs, one draw call */
K.glows=(cap,order=30)=>{ const g=new T.InstancedBufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
  const o=K.inst(g,cap,[['iA',4],['iC',4]]);            // x y z size | rgb added, a cover
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:'attribute vec4 iA,iC; varying vec2 q; varying vec4 c; void main(){ q=position.xy; c=iC; vec4 v=viewMatrix*vec4(iA.xyz,1.); float s=iC.a>0.?iA.w:max(iA.w,-v.z*.0022); v.xy+=position.xy*s; v.z+=s*.5; gl_Position=projectionMatrix*v; }',
    fragmentShader:'varying vec2 q; varying vec4 c; void main(){ float r=length(q); if(r>1.) discard; float v=c.a>0.?pow(1.-r*r,1.5):pow(1.-r,2.)*.55+smoothstep(.34,.12,r); gl_FragColor=c*v; }'});
  const me=new T.Mesh(g,m); me.frustumCulled=false; me.renderOrder=order; me.matrixAutoUpdate=false; o.mesh=me;
  o.put=(x,y,z,s,r,gg,b,a=0)=>{ if(o.n>=cap) return; const i=o.n++*4,A=o.iA,C=o.iC; A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=s;C[i]=r;C[i+1]=gg;C[i+2]=b;C[i+3]=a; }; return o; };

/* camera helper: frustum planes + position, refreshed once per frame. modules get the camera from AL.app.cam or AL.mvCam */
const fr=new T.Frustum(), pm=new T.Matrix4(); K.pl=new Float32Array(24); K.cx=K.cy=K.cz=0; K.hasCam=false; K.k=1;
K.begin=()=>{ const cam=AL.mvCam||(AL.app&&AL.app.cam); K.hasCam=!!cam; K.U.uNight.value=AL.S.night||0; if(!cam) return; cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); fr.setFromProjectionMatrix(pm); for(let i=0;i<6;i++){ const p=fr.planes[i]; K.pl[i*4]=p.normal.x;K.pl[i*4+1]=p.normal.y;K.pl[i*4+2]=p.normal.z;K.pl[i*4+3]=p.constant; } const e=cam.matrixWorld.elements; K.cx=e[12];K.cy=e[13];K.cz=e[14]; K.k=Math.tan(cam.fov*Math.PI/360)/.414/(cam.zoom||1); };
K.vis=(x,y,z,r)=>{ if(!K.hasCam) return true; const p=K.pl; for(let i=0;i<24;i+=4) if(p[i]*x+p[i+1]*y+p[i+2]*z+p[i+3]<-r) return false; return true; };
/* is a level drawn in the current view? */
K.showLvl=(l,y)=>{ if(l===7||l===9) return false; const L=AL.layers, md=L?L.mode:'roof'; if(md==='ground') return !(l===1||l===2||l===4||l===5||(l===8&&y>5)); return !(l===0&&K.cy>(md==='open'?8:22)); };
K.wrap=a=>{ a%=TAU; return a>Math.PI?a-TAU:a<-Math.PI?a+TAU:a; };
}
