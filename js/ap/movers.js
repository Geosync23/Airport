/* Everything that moves and is not a person: bags, vehicles, aircraft, trains, their lights and shadows.
   AL.buildMovers() -> {group, update(dt,sim), pick(raycaster) -> {kind:'veh'|'plane'|'bag'|'train', index, dist}|null, stats}
   Load order: m_kit.js, m_vehicles.js, m_planes.js, m_trains.js, movers.js */
AL.buildMovers=()=>{
const T=THREE,K=AL.MK,M=AL.M,PI=Math.PI,TAU=PI*2, group=new T.Group(); group.name='movers';
const fx={dec:K.decals(1100,21),glow:K.glows(1500,30)}; group.add(fx.dec.mesh,fx.glow.mesh);
const veh=AL.buildVehicles(); group.add(veh.group);
const planes=AL.buildPlanes?AL.buildPlanes():null; if(planes) group.add(planes.group);
const trains=AL.buildTrains?AL.buildTrains():null; if(trains) group.add(trains.group);
/* ------------------------------------------------ bags. type 0-2 hard case S M L, 3 duffel, 4 box, 5 golf. lying flat, handle end to -z */
const DIM=[[.40,.22,.56],[.46,.27,.68],[.54,.32,.80],[.36,.34,.72],[.46,.36,.56],[.34,.34,1.24]], HANDLE=.06;
const bagGeo=(()=>{ const b=new K.Bag(), DK=0x1a1c1f, V=(vr,fn)=>b.set({vr,tint:1},fn);
  V(1,()=>{ b.rbox(0xffffff,1,1,1,0,.5,0,.16); for(const x of[-.3,-.1,.1,.3]) b.box(0xe2e2e2,.07,1.05,.9,x,.5,0); b.box(DK,1.012,.05,1.012,0,.5,0); }); b.set({vr:1,rough:.5},()=>{ b.box(DK,.34,.16,.07,0,.52,-.53); for(const s of[1,-1]) for(const y of[.12,.88]) b.cyl(DK,.075,.09,s*.36,y,.53,0,PI/2,6); });
  V(2,()=>{ b.add(K.CYL(10),0xffffff,M(0,.5,0,PI/2,0,0,.5,.8,.5)); for(const s of[1,-1]) b.add(K.SPH(10,5),0xe6e6e6,M(0,.5,s*.4,0,0,0,.49,.49,.12)); }); b.set({vr:2,rough:.8},()=>{ for(const s of[1,-1]) b.add(new T.TorusGeometry(.51,.03,3,12),DK,M(0,.5,s*.2)); b.tube(DK,.028,[[-.12,.98,-.2],[0,1.22,-.1],[0,1.22,.1],[-.12,.98,.2]],6,4); });
  b.set({vr:3,rough:.9},()=>{ b.rbox(0xc79a62,1,1,1,0,.5,0,.03); b.box(0xe8d9b0,.16,1.006,1.006,0,.5,0); b.box(0xf4f4ee,.3,.012,.22,.26,1.003,.2); });
  V(4,()=>{ b.add(K.CYL(8,.72),0xffffff,M(0,.5,.04,PI/2,0,0,.42,.92,.42)); b.add(K.SPH(8,5),0xe2e2e2,M(0,.5,-.42,0,0,0,.44,.44,.1)); b.rbox(0xdadada,.4,.3,.4,0,.9,.1,.08); }); b.set({vr:4},()=>{ for(const z of[-.3,.32]) b.add(new T.TorusGeometry(.4,.04,3,10),DK,M(0,.5,z)); });
  b.set({vr:9,rough:.7},()=>{ b.box(0xfbfbf6,.09,.012,.2,.3,1.02,-.36); b.box(0xf2742b,.09,.014,.045,.3,1.02,-.27); }); return b.build(); })();
const bagFar=(()=>{ const b=new K.Bag(); b.set({tint:1},()=>b.rbox(0xffffff,1,1,1,0,.5,0,.15)); return b.build(); })();
const bagMat=K.mat('bag','attribute vec4 iP,iC,iS;',`int vr=int(aX.w+.5),t=int(iS.w+.5); bool on=vr==0||vr==9||(vr==1&&t<3)||(vr==2&&t==3)||(vr==3&&t==4)||(vr==4&&t==5); vCol=color*mix(vec3(1.),iC.rgb,aX.z/255.); P*=iS.xyz; N=normalize(N/iS.xyz); P=rY(P,iP.w)+iP.xyz; N=rY(N,iP.w); if(!on) P=vec3(0.,-1e3,0.); vLift=lift(iC.w);`);
const spec=[['iP',4],['iC',4],['iS',4]], bN=K.inst(bagGeo,110,spec), bF=K.inst(bagFar,2600,spec); bN.tris=bagGeo.index.count/3; bF.tris=bagFar.index.count/3; group.add(K.mesh(bN,bagMat,true),K.mesh(bF,bagMat,false));
const BC=[0x2b3550,0xc8392f,0xe9a52e,0x2f8f88,0x6d4b9a,0x2f3236,0xb8c0c5,0xe48aa4,0x4d9a56,0x3b80c8,0xf2742b,0x7a5234].map(c=>new T.Color(c));
const stats={bags:0,veh:0,planes:0,trains:0,tris:0,ms:0};
let bd=26;
const bags=(sim)=>{ const B=sim.B; bN.n=bF.n=0; if(!B) return; const al=sim.alpha===undefined?1:sim.alpha,n=Math.min(B.cap||B.on.length,B.on.length), n2=(bd/K.k)**2,f2=(330/K.k)**2; let want=0;
  for(let i=0;i<n;i++){ if(!B.on[i]) continue; const l=B.lvl[i]; if(!K.showLvl(l,B.y[i])) continue; const x=B.px[i]+(B.x[i]-B.px[i])*al,y=B.py[i]+(B.y[i]-B.py[i])*al,z=B.pz[i]+(B.z[i]-B.pz[i])*al, d2=(x-K.cx)**2+(y-K.cy)**2+(z-K.cz)**2; if(d2>f2||!K.vis(x,y,z,.8)) continue;
    let o=bF; if(d2<n2){ want++; if(bN.n<110) o=bN; } if(o.n>=o.cap) continue; const k=o.n++*4,lk=B.look[i]>>>0,t=lk%6,c=BC[(lk>>>4)%12],D=DIM[t],P=o.iP,C=o.iC,S=o.iS; P[k]=x;P[k+1]=y;P[k+2]=z;P[k+3]=B.yaw[i]; if(t===4){C[k]=.55;C[k+1]=.32;C[k+2]=.13;}else{C[k]=c.r;C[k+1]=c.g;C[k+2]=c.b;} C[k+3]=l===3||l===4?0:1; S[k]=D[0];S[k+1]=D[1];S[k+2]=D[2];S[k+3]=t; }
  bd=want>110?bd*.9:Math.min(26,bd*1.04); bN.commit(); bF.commit(); stats.bags=bN.n+bF.n; };
/* ------------------------------------------------ frame */
let own=0;
let wasCut=false;
const update=(dt,sim)=>{ const t0=performance.now(); if(!!AL.moversCut!==wasCut){ wasCut=!!AL.moversCut; group.visible=!wasCut; } if(wasCut) return; K.begin(); own+=dt; if(!AL.peopleTime) K.U.uTime.value=own%3600; fx.dec.n=fx.glow.n=0;
  bags(sim); if(sim.veh) veh.update(dt,sim,fx); if(planes&&sim.planes) planes.update(dt,sim,fx); if(trains&&sim.trains) trains.update(dt,sim,fx); fx.dec.commit(); fx.glow.commit();
  stats.veh=veh.stats.n; stats.planes=planes?planes.stats.n:0; stats.trains=trains?trains.stats.n:0; stats.tris=bN.n*bN.tris+bF.n*bF.tris+veh.stats.tris+(planes?planes.stats.tris:0)+(trains?trains.stats.tris:0)+(fx.dec.n+fx.glow.n)*2; stats.ms=stats.ms*.9+(performance.now()-t0)*.1; };
/* ------------------------------------------------ picking: ray against oriented boxes */
const o=new T.Vector3(),d=new T.Vector3();
const box=(R,x,y,z,yaw,hx,h0,h1,hz)=>{ const c=Math.cos(yaw),s=Math.sin(yaw); o.set(R.origin.x-x,R.origin.y-y,R.origin.z-z); d.copy(R.direction); const lx=o.x*c-o.z*s,lz=o.x*s+o.z*c,dx=d.x*c-d.z*s,dz=d.x*s+d.z*c; let t0=0,t1=1e9; for(const [p,q,a,b] of[[lx,dx,-hx,hx],[o.y,d.y,h0,h1],[lz,dz,-hz,hz]]){ if(Math.abs(q)<1e-9){ if(p<a||p>b) return -1; continue; } let u=(a-p)/q,v=(b-p)/q; if(u>v){const w=u;u=v;v=w;} if(u>t0)t0=u; if(v<t1)t1=v; if(t0>t1) return -1; } return t0; };
const HT={bus:3.1,coach:3.6,fire:3.4,fuel:2.9,catering:3.3,water:2.5,lav:2.5,pushtug:2.5,bagtug:2,bagcart:2.1,van:2.2,cleanvan:2.2,van2:2.2,loader:1.8,gpu:1.8};
const pick=rc=>{ const sim=AL.sim,R=rc.ray; if(!sim||AL.moversCut) return null; let best=1e9,hit=null; const al=sim.alpha===undefined?1:sim.alpha,L=(a,b)=>a+(b-a)*al, take=(t,kind,index)=>{ if(t>=0&&t<best){best=t;hit={kind,index,dist:t};} };
  (sim.veh||[]).forEach((v,i)=>{ if(!v.on||!K.showLvl(v.lvl,v.y)) return; const ln=veh.len(v); take(box(R,L(v.px,v.x),L(v.py,v.y),L(v.pz,v.z),v.yaw,ln>3?1.35:1.05,0,(HT[v.type]||1.6)+(v.type==='catering'?v.a*2.3:0),ln+.1),'veh',i); });
  (sim.planes||[]).forEach((p,i)=>{ if(!p.on) return; const x=L(p.px,p.x),y=L(p.py,p.y),z=L(p.pz,p.z); for(const q of[box(R,x,y,z,p.yaw,2.1,1.7,6.1,18.5),box(R,x-Math.sin(p.yaw)*-14.5,y,z+Math.cos(p.yaw)*14.5,p.yaw,.6,5,11.8,4.4),box(R,x,y,z,p.yaw,15,1.4,3.9,4.2)]) take(q,'plane',i); });
  (sim.trains||[]).forEach((t,i)=>{ if(!t.on||(t.line==='tram'&&!K.showLvl(2,t.y))) return; take(box(R,L(t.px,t.x),t.line!=='tram'&&t.y<.5?0:t.y,t.z-(t.dz||0),t.line==='air'||t.line==='link'?t.yaw+PI/2:0,t.len/2,0,t.y<.5?4.3:3,1.5),'train',i); });
  const B=sim.B; if(B) for(let i=0;i<B.on.length;i++){ if(!B.on[i]||!K.showLvl(B.lvl[i],B.y[i])) continue; const x=L(B.px[i],B.x[i]),y=L(B.py[i],B.y[i])+.15,z=L(B.pz[i],B.z[i]), t=(x-R.origin.x)*R.direction.x+(y-R.origin.y)*R.direction.y+(z-R.origin.z)*R.direction.z; if(t<0||t>=best+.5||t>220) continue; const ax=R.origin.x+R.direction.x*t-x,ay=R.origin.y+R.direction.y*t-y,az=R.origin.z+R.direction.z*t-z,r=.36+t*.003; if(ax*ax+ay*ay+az*az<r*r) take(Math.max(0,t-.4),'bag',i); }
  return hit; };
return {group,update,pick,stats,veh,planes,trains,fx,bagMeshes:{bN,bF}};
};
