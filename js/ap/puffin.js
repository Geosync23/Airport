/* A puffin with waddle, hop, flutter and a snack-carrying beak. Same interface as AL.buildTraveller, so the game can drive either.
   Also small shared builders for the game modes: AL.bits.mesh(fn) collects coloured primitives into one mesh. */
AL.MODES={};
{
const T=THREE,PI=Math.PI,M=AL.M,{clamp,lerp,smooth}=AL; let mat=null;
const material=()=>{ if(mat)return mat; mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.6}); mat.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ float fz=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*.30+vec3(.10,.095,.085)*fz; }'); }; mat.customProgramCacheKey=()=>'bits'; return mat; };
const geo=fn=>{ const l=[]; fn((g,c,m)=>{ if(g.index)g=g.toNonIndexed(); if(m)g.applyMatrix4(m); const n=g.attributes.position.count,q=new Float32Array(n*3),k=new T.Color(c); for(let i=0;i<n;i++)q.set([k.r,k.g,k.b],i*3); g.setAttribute('color',new T.BufferAttribute(q,3)); l.push(g); }); let n=0; for(const g of l)n+=g.attributes.position.count; const o=new T.BufferGeometry(); for(const k of ['position','normal','color']){const a=new Float32Array(n*3);let q=0;for(const g of l){a.set(g.attributes[k].array,q);q+=g.attributes[k].array.length;}o.setAttribute(k,new T.BufferAttribute(a,3));} return o; };
const mesh=fn=>{ const m=new T.Mesh(typeof fn==='function'?geo(fn):fn,material()); m.castShadow=true; m.receiveShadow=true; return m; };
const sph=(x,y,z,a,b,c,rx=0,ry=0,rz=0)=>[new T.SphereGeometry(1,16,12),M(x,y,z,rx,ry,rz,a,b,c)];
const box=(w,h,d,r=.01)=>AL.rbox(w,h,d,r,2), cyl=(r,h,n=14,r2=r)=>new T.CylinderGeometry(r2,r,h,n);
/* snacks: centred, about 12 cm */
const SN=[
 a=>{a(box(.09,.09,.05,.008),0xd9382b,M(0,.045,0));for(let i=0;i<7;i++)a(box(.013,.09,.013,.003),0xf6cf4f,M(-.036+i*.012,.1+(i%3)*.012,(i%2)*.014-.007,0,0,(i-3)*.07));},
 a=>{const g=new T.TorusGeometry(.055,.028,9,18);a(g,0xd69a55,M(0,.03,0,PI/2));a(new T.TorusGeometry(.055,.0245,8,18),0xe78fa8,M(0,.037,0,PI/2));for(let i=0;i<9;i++)a(box(.012,.005,.005,.002),[0xf6cf4f,0x4aa3d8,0xfbf6ea][i%3],M(Math.cos(i*.7)*.055,.062,Math.sin(i*.7)*.055,0,i));},
 a=>{a(cyl(.075,.05,18),0xe8b04b,M(0,.075,0,PI/2,0,0,1,1,1));a(box(.12,.03,.045,.012),0x6fae4a,M(0,.115,0));a(box(.1,.03,.036,.012),0xd9482b,M(0,.128,0));},
 a=>{a(box(.13,.022,.1,.01),0xe7c07a,M(0,.013,0));a(box(.135,.016,.105,.007),0x6fae4a,M(0,.033,0));a(box(.125,.016,.095,.007),0xf6cf4f,M(0,.047,0,0,.12));a(box(.13,.024,.1,.01),0xdcb068,M(0,.067,0));},
 a=>{a(...[sph(0,.05,0,.03,.05,.075)[0],0xf28a5b,sph(0,.05,0,.026,.046,.085)[1]]);a(new T.ConeGeometry(.045,.06,4),0xf28a5b,M(0,.05,.105,-PI/2));a(sph(0,0,0,1,1,1)[0],0x17110f,M(.02,.062,-.055,0,0,0,.008,.008,.008));}];
let snG=null; const snack=k=>{ if(!snG)snG=SN.map(geo); const m=mesh(snG[k%5]); return m; };
let PG=null; const parts=()=>PG||(PG={
 body:geo(a=>{const s=(c,...q)=>{const e=sph(...q);a(e[0],c,e[1]);}; s(0x1c2126,0,.19,.012,.098,.135,.105); s(0xfbf8ef,0,.178,-.02,.086,.12,.092); s(0x1c2126,0,.285,.004,.066,.045,.064); a(new T.ConeGeometry(.05,.1,8),0x1c2126,M(0,.115,.115,2.0,0,0,1,1,.45));}),
 head:geo(a=>{const s=(c,...q)=>{const e=sph(...q);a(e[0],c,e[1]);}; s(0x1c2126,0,.052,.004,.074,.076,.076); for(const k of [1,-1]){s(0xf6f3ea,k*.033,.045,-.02,.05,.052,.052); s(0x17110f,k*.062,.063,-.052,.0095,.0115,.0095); s(0xffffff,k*.067,.067,-.058,.003,.003,.003); s(0xe0562c,k*.0605,.063,-.050,.0125,.0145,.0075);} }),
 beak:geo(a=>{const tri=(z0,z1,h0,h1,w,c)=>{const g=new T.CylinderGeometry(h1,h0,z1-z0,16,1);a(g,c,M(0,.036,-z0-(z1-z0)/2,-PI/2,0,0,w,1,1));}; tri(.066,.076,.047,.046,.44,0xf6cf4f); tri(.076,.092,.044,.041,.46,0x3f5a78); tri(.092,.1,.043,.038,.47,0xf6cf4f); tri(.1,.142,.040,.010,.46,0xff6a1f);}),
 wing:geo(a=>{a(sph(0,0,0,1,1,1)[0],0x20262b,M(0,-.06,.006,.12,0,0,.013,.082,.046));a(sph(0,0,0,1,1,1)[0],0x2d343a,M(.003,-.075,.016,.18,0,0,.012,.06,.032));}),
 foot:geo(a=>{a(cyl(.0085,.075,8),0xff7a1f,M(0,.037,0));for(const t of [-.45,0,.45])a(box(.016,.009,.062,.004),0xff7a1f,M(Math.sin(t)*-.026,.006,-.03,0,t));a(cyl(.038,.006,10),0xff8f3a,M(0,.004,-.026,0,0,0,.9,1,.9));}),
 tag:geo(a=>{a(box(.052,.075,.004,.002),0xffffff);a(box(.053,.02,.005,.002),0xf2742b,M(0,.018,0));a(cyl(.0012,.05,5),0x8a8a8a,M(0,.06,0));}) });
/* s: {v, turn, pose:'idle'|'freeze'|'peck'|'cheer', lookY} */
AL.buildPuffin=(o={})=>{ const G=parts(),group=new T.Group(),bod=new T.Group(),mk=(g,p,x,y,z)=>{const m=mesh(g);m.position.set(x,y,z);m.frustumCulled=false;p.add(m);return m;}; group.add(bod); const k=o.size||1.45; group.scale.setScalar(k);
 mk(G.body,bod,0,0,0); const neck=new T.Group();neck.position.set(0,.292,-.002);bod.add(neck); const head=mk(G.head,neck,0,0,0),beak=mk(G.beak,neck,0,0,0),wR=mk(G.wing,bod,.098,.255,.01),wL=mk(G.wing,bod,-.098,.255,.01),fR=mk(G.foot,group,.045,0,0),fL=mk(G.foot,group,-.045,0,0),tag=mk(G.tag,bod,.1,.2,-.05); tag.visible=false;tag.rotation.y=1.2;
 const hold=new T.Group();hold.position.set(0,.03,-.13);neck.add(hold); const nul=()=>{const g=new T.Object3D();g.visible=false;return g;}; let ph=0,t=Math.random()*9,steps=0,fl=0,v=0,air=0,pk=0,nod=0,ls=0;
 const api={group,bag:nul(),tag:nul(),phone:nul(),pass:nul(),cup:nul(),gift:nul(),tilt:nul(),pack:nul(),packOn:false,look:{name:'You',pack:0},cur:{},hold,priceTag:tag,hop:0,flap:0,onStep:null,B:{},
  carry(list){ hold.clear(); list.forEach((q,i)=>{const m=snack(q);m.scale.setScalar(.62);m.position.set((i-(list.length-1)/2)*.055,-.03+(i%2)*.018,i%2*-.012);m.rotation.y=i*1.3;hold.add(m);}); },
  update(dt,s){ dt=Math.min(dt,.06); t+=dt; const e=q=>1-Math.exp(-dt*q),fz=s.pose==='freeze'; v+=(s.v-v)*e(12); const w=fz?0:smooth(.05,.5,v),run=smooth(2.6,3.6,v); ph+=v*dt/(.30+.12*v); const a=ph*PI*2,kk=Math.floor(ph*2); if(kk!==ls){ls=kk;if(w>.5&&run<.6){steps++;api.onStep&&api.onStep(0);}}
   api.hop=Math.max(0,api.hop-dt*2.6); const h=Math.sin(api.hop*PI)*.13; air+=(run*.055+(run>.3?Math.abs(Math.sin(a*.5))*.05:0)-air)*e(10); const sn=Math.sin(a);
   bod.position.y=air+h+Math.abs(sn)*.012*w*(1-run); bod.rotation.set(-run*.5-w*.05,sn*.13*w*(1-run),sn*.17*w*(1-run)+(fz?0:Math.sin(t*.9)*.012),'YXZ');
   const ft=(f,q)=>{const p=Math.sin(q);f.position.set(f===fR?.045:-.045,Math.max(0,Math.cos(q))*.035*w*(1-run)+air+h,lerp(-p*.06*w,.07,run));f.rotation.x=lerp(Math.max(0,Math.cos(q))*.5*w,1.1,run);}; ft(fR,a);ft(fL,a+PI);
   fl+=((run>.3||api.hop>0||s.pose==='cheer'||api.flap>0?1:0)-fl)*e(12); api.flap=Math.max(0,api.flap-dt); const fw=fl*(1.15+Math.sin(t*34)*.62)+(fz?0:.06*w)+.07; wR.rotation.z=fw;wL.rotation.z=-fw;
   if(s.pose==='peck')pk=1; pk=Math.max(0,pk-dt*2.4); nod+=((s.pose==='cheer'?.35:0)-nod)*e(8); head.rotation.y=beak.rotation.y=0; neck.rotation.set(run*.42+w*.05*Math.sin(a*2)-Math.sin(pk*PI)*1.05+nod,fz?0:(s.lookY||0)*.8+(w<.2?Math.sin(t*.7)*.35*(Math.sin(t*.31)>0?1:0):0),fz?0:-sn*.12*w*(1-run),'YXZ'); tag.visible=fz; tag.rotation.z=Math.sin(t*2)*.05; },
  get steps(){return steps;} };
 return api; };
AL.bits={mesh,geo,box,cyl,sph,snack,SNACK:['chips','a doughnut','a taco','a sandwich','a prawn'],
 /* a puddle with a caution sign */
 spill:()=>{const g=new T.Group();const m=new T.Mesh(new T.CircleGeometry(1,26),new T.MeshStandardMaterial({color:0x9c5a2c,roughness:.08,metalness:.1,transparent:true,opacity:.82,depthWrite:false}));const p=m.geometry.attributes.position;for(let i=1;i<p.count;i++){const a=i*TAU/25,r=.72+.2*Math.sin(a*3+1)+.1*Math.sin(a*5);p.setXY(i,Math.cos(a)*r,Math.sin(a)*r);}m.rotation.x=-PI/2;m.position.y=.022;m.renderOrder=23;g.add(m);const c=mesh(a=>{a(cyl(.045,.12,14,.038),0xfbf6ea,M(.25,.045,.1,PI/2,0,.7));a(cyl(.047,.012,14),0x39302b,M(.21,.045,.16,PI/2,0,.7));});g.add(c);g.stain=m;return g;},
 beacon:()=>{const g=new T.Group();const l=new T.Mesh(new T.CylinderGeometry(.5,.12,1.5,20,1,true),new T.MeshBasicMaterial({color:0xff3b20,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false}));l.position.y=.85;g.add(l);const b=mesh(a=>{a(cyl(.11,.05,14),0x2b2d31);a(new T.SphereGeometry(.09,14,10,0,TAU,0,PI/2),0xff4a2c,M(0,.025,0));});g.add(b);g.light=l;return g;},
 scooter:()=>{const g=mesh(a=>{a(box(.17,.045,.74,.02),0x2f9e8f,M(0,.115,0));a(box(.13,.008,.5,.003),0x20262a,M(0,.141,.03));for(const z of [-.42,.4])a(cyl(.075,.04,18),0x1d1f22,M(0,.075,z,0,0,PI/2));for(const z of [-.42,.4])a(cyl(.035,.045,12),0xf2742b,M(0,.075,z,0,0,PI/2));a(cyl(.019,.92,10),0xc3ccd0,M(0,.56,-.37,.13));a(cyl(.016,.46,10),0x20262a,M(0,1.01,-.31,0,0,PI/2));for(const s of [1,-1])a(cyl(.021,.11,10),0xf2742b,M(s*.19,1.01,-.31,0,0,PI/2));a(box(.13,.1,.05,.015),0xfbf6ea,M(0,.86,-.36));});return g;},
 /* the arch in the wall */
 hole:()=>{const g=new T.Group();const sh=(r,z,c,b)=>{const s=new T.Shape();s.moveTo(-r,0);s.lineTo(-r,r*.55);s.absarc(0,r*.55,r,PI,0,true);s.lineTo(r,0);s.lineTo(-r,0);const m=new T.Mesh(new T.ShapeGeometry(s,20),b?new T.MeshBasicMaterial({color:c}):material());if(!b){const n=m.geometry.attributes.position.count,k=new T.Color(c),q=new Float32Array(n*3);for(let i=0;i<n;i++)q.set([k.r,k.g,k.b],i*3);m.geometry.setAttribute('color',new T.BufferAttribute(q,3));}m.position.z=z;g.add(m);};sh(.36,.004,0xf2742b);sh(.29,.012,0x140d08,1);g.add(mesh(a=>{a(box(.62,.028,.34,.012),0xb9833f,M(0,.012,.17));a(box(.3,.1,.02,.008),0xfbf6ea,M(0,.66,.02));for(const x of [-.07,0,.07])a(new T.SphereGeometry(1,8,6),0x2d6a4f,M(x,.66,.032,0,0,0,.016,.024,.006));}));return g;}};
const TAU=PI*2;
}
