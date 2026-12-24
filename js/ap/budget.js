/* What may be left out of a frame. AL.buildBudget({ap,world,movers,people,ck}) -> step(cam, inCabin, shadowRadius), called just before the scene is drawn.
   Nothing here changes `visible` (other files own that): a part is skipped by clearing its `layers` mask, so picture, shadow and taps leave it out together.
   - trees and parked cars: one long instanced list each -> squares of ground that can be skipped when out of view, and a plain shape far away
   - inside of the terminal: no shadows while the roof is on and the viewer is outside; not drawn from inside an aircraft that is far from it
   - vehicles, trains and the flight deck: shadows only when the viewer is close enough to see them */
AL.buildBudget=({ap,world,movers,ck})=>{
const T=THREE,W=AL.W,M=AL.M,PI=Math.PI, cells=[], inner=[], c0=new T.Vector3(), c1=new T.Color();
/* ---------------------------------------------------------------- instanced lists cut into squares */
const split=(m,lo,size,far,tint)=>{ const by=new Map(),mx=new T.Matrix4(),col=m.instanceColor,par=m.parent;
  for(let i=0;i<m.count;i++){ const e=m.instanceMatrix.array,k=Math.floor(e[i*16+12]/size)+'|'+Math.floor(e[i*16+14]/size); (by.get(k)||by.set(k,[]).get(k)).push(i); }
  for(const l of by.values()){ const mk=g=>{ const q=new T.InstancedMesh(g,m.material,l.length); l.forEach((i,j)=>{ m.getMatrixAt(i,mx);q.setMatrixAt(j,mx); if(col){m.getColorAt(i,c1);q.setColorAt(j,c1);} }); q.name=m.name; q.receiveShadow=m.receiveShadow; q.renderOrder=m.renderOrder; q.matrixAutoUpdate=false; q.computeBoundingSphere(); par.add(q); return q; };
    const a=mk(m.geometry),b=mk(lo); a.castShadow=m.castShadow; b.castShadow=false; if(b.boundingSphere.radius<a.boundingSphere.radius)b.boundingSphere.copy(a.boundingSphere); cells.push({a,b,s:a.boundingSphere,far}); }
  par.remove(m); m.dispose(); };
const cone=(r,h)=>{ const g=new T.ConeGeometry(r,h,5,1,true).toNonIndexed(); g.computeVertexNormals(); return g; };
const plain={ leaf:()=>{ const b=new W.Batch(); b.cyl('solid',0x6b4f38,.32,2.6,0,1.3,0,0,0,3); b.add('solid',new T.IcosahedronGeometry(1,0),0xf4f4f4,M(.25,4.6,.15,0,0,0,2.75,2.95,2.7)); return b.geometry(); },
  fir:()=>{ const b=new W.Batch(); b.add('solid',cone(2.2,4.6),0xe2e2e2,M(0,3.3,0)); b.add('solid',cone(1.45,3.7),0xf8f8f8,M(0,6.25,0,0,.6,0)); return b.geometry(); },
  car:()=>{ const b=new W.Batch(); b.box('solid',0xffffff,1.78,.68,4.3,0,.56,0); b.box('solid',0x59626a,1.45,.56,2.1,0,1.19,.3); return b.geometry(); } };
const long=ap.children.filter(m=>m.isInstancedMesh&&m.name===''&&m.count>400&&m.geometry.index&&m.geometry.attributes.aC), tris=m=>m.geometry.index.count/3;
{ /* the two kinds of tree: tall shapes that reach about 7.8 (leaf) and 8.1 (fir) above the ground */
  for(const m of long){ m.geometry.computeBoundingBox(); const h=m.geometry.boundingBox.max.y; if(h<7||h>9)continue; const leaf=tris(m)>100; split(m,plain[leaf?'leaf':'fir'](),260,leaf?300:260); }
  const cars=[]; ap.traverse(o=>{ if(o.isInstancedMesh&&/^cars /.test(o.name))cars.push(o); }); const g=cars.length&&plain.car(); for(const m of cars)split(m,g,110,150); }
/* ---------------------------------------------------------------- terminal parts */
const G=world.groups||(AL.world&&AL.world.groups); if(G)for(const k of['f0','f1','f2'])G[k]&&G[k].traverse(o=>{ if(!o.isMesh)return; const g=o.geometry; if(!g.boundingSphere)g.computeBoundingSphere(); inner.push({o,cast:o.castShadow,wide:o.isInstancedMesh||!o.frustumCulled||g.boundingSphere.radius>400,p:null}); });
const casts=(g,f)=>{ const l=[]; if(g)g.traverse(o=>{ if(o.isMesh&&o.castShadow&&(!f||f(o)))l.push(o); }); let on=true; return v=>{ if(v===on)return; on=v; for(const o of l)o.castShadow=v; }; };
const sVeh=movers.children.filter(o=>o.name==='vehicles'||o.name==='trains').map(o=>casts(o)), sCk=casts(ck), at=new T.Vector3();
/* from the cabin: shadows of bridges, buildings and other aircraft fall outside the little square that is lit */
const own=new Set(inner.map(q=>q.o)), sOut=casts(ap,o=>!own.has(o)), sPl=casts(movers.children.find(o=>o.name==='planes'));
let cab0=null,sh0=null;
return { cells, inner, step(cam,inn,want){ const e=cam.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14],z=Math.tan(cam.fov*PI/360)/.414;
  for(const q of cells){ const d=Math.hypot(q.s.center.x-cx,q.s.center.y-cy,q.s.center.z-cz)-q.s.radius, f=d*z>q.far; if(f===q.f)continue; q.f=f; q.a.layers.mask=f?0:1; q.b.layers.mask=f?1:0; }
  /* shadows inside the terminal: only with the roof lifted or when standing in it */
  const L=AL.layers,roof=!L||L.mode==='roof', cast=!inn&&(!roof||cy<16); if(cast!==sh0){ sh0=cast; for(const q of inner)q.o.castShadow=q.cast&&cast; }
  /* from a cabin seat: rooms further off than this are only glass and roof */
  if(inn||cab0){ cab0=inn; for(const q of inner){ if(q.wide)continue; if(!q.p)q.p=q.o.geometry.boundingSphere.center.clone().applyMatrix4(q.o.matrixWorld); const h=inn&&Math.hypot(q.p.x-cx,q.p.y-cy,q.p.z-cz)-q.o.geometry.boundingSphere.radius>110; q.o.layers.mask=h?0:1; } }
  for(const f of sVeh)f(!inn&&want<290); sOut(!inn);sPl(!inn);
  if(ck)sCk(want<30&&(!inn||ck.worldToLocal(at.set(cx,cy,cz)).z<AL.rowS(1)-AL.S0-2.5)); /* in the cabin the flight deck is behind a door */ } };
};
