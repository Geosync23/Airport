/* The playable traveller: one skinned toy figure with real bones, a walk cycle with planted feet, two-bone arm and leg reach,
   a rolling suitcase that trails behind, and small props. AL.buildTraveller(look) -> {group, bag, update(dt,s), ...}. Faces -z, 1.70 m. */
AL.TRAVELLERS=[
  {name:'Wren',skin:0xe0a273,hair:0x3a2418,style:'bun',jacket:0xf2742b,trim:0xfbf0dc,trouser:0x2f4a73,shoe:0xf4efe4,pack:0x2f8f8a,shirt:0xfbf0dc,bag:0xf0b033},
  {name:'Milo',skin:0x8f5836,hair:0x17110f,style:'curls',jacket:0x2f8f8a,trim:0xf6cf4f,trouser:0x31353c,shoe:0xd9482b,pack:0xf2a03d,shirt:0xf4f1e8,bag:0xd4483a},
  {name:'Ada',skin:0xf8cfae,hair:0xb4532a,style:'bob',jacket:0x3560b0,trim:0xf4f1e8,trouser:0xb59d76,shoe:0x7a4a2c,pack:0xc9588f,shirt:0xf6cf4f,bag:0x2e8f88},
  {name:'Teo',skin:0xc98654,hair:0x2b1b14,style:'quiff',jacket:0x6b4fa0,trim:0x9fd0c0,trouser:0x24262b,shoe:0xf0efe9,pack:0xe8543f,shirt:0xe9ece6,bag:0x3b80c8}];
AL.buildTraveller=look=>{
const T=THREE,M=AL.M,PI=Math.PI,TAU=PI*2,{lerp,clamp,smooth}=AL,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
/* ---------------------------------------------------------------- bones: name, parent, joint position in the standing pose */
const J=[['hips',-1,0,.80,0],['spine',0,0,.92,0],['chest',1,0,1.06,0],['neck',2,0,1.255,0],['head',3,0,1.30,0],
 ['uaR',2,.198,1.185,0],['faR',5,.198,.935,0],['haR',6,.198,.705,0],['uaL',2,-.198,1.185,0],['faL',8,-.198,.935,0],['haL',9,-.198,.705,0],
 ['thR',0,.088,.79,0],['shR',11,.088,.435,0],['ftR',12,.088,.08,0],['thL',0,-.088,.79,0],['shL',14,-.088,.435,0],['ftL',15,-.088,.08,0]];
const B={},I={}; const bones=J.map(([n,p,x,y,z],i)=>{const b=new T.Bone();b.name=n;const q=p<0?[0,0,0,0,0]:J[p];b.position.set(x-(p<0?0:q[2]),y-(p<0?0:q[3]),z-(p<0?0:q[4]));B[n]=b;I[n]=i;return b;}); J.forEach(([,p],i)=>{if(p>=0)bones[p].add(bones[i]);});
const UA=.25,FA=.262,TH=.355,SH=.355;                                  // limb lengths (forearm measured to the palm)
/* ---------------------------------------------------------------- geometry with weights */
const pos=[],nor=[],col=[],si=[],sw=[],idx=[]; const lin=h=>new T.Color(h);
const push=(g,color,wf)=>{ const o=pos.length/3,P=g.attributes.position,N=g.attributes.normal,c=lin(color); for(let i=0;i<P.count;i++){ const x=P.getX(i),y=P.getY(i),z=P.getZ(i); pos.push(x,y,z);nor.push(N.getX(i),N.getY(i),N.getZ(i)); const k=typeof color==='function'?1:1; col.push(c.r*k,c.g*k,c.b*k); const w=wf(x,y,z); si.push(I[w[0]],I[w[1]||w[0]],0,0); const f=w[2]===undefined?1:w[2]; sw.push(f,1-f,0,0); } const id=g.index; if(id)for(let i=0;i<id.count;i++)idx.push(o+id.getX(i)); else for(let i=0;i<P.count;i++)idx.push(o+i); };
/* rings: [y, rx, rz, cx, cz] top or bottom first; closed skin with smooth normals */
const loft=(rings,n,color,wf,o={})=>{ const p=[],id=[],m=rings.length; for(const [y,rx,rz,cx=0,cz=0] of rings)for(let i=0;i<n;i++){const a=i/n*TAU,s=Math.sin(a),c=Math.cos(a),e=o.sq?1/Math.pow(Math.abs(s)**o.sq+Math.abs(c)**o.sq,1/o.sq):1;p.push(cx+rx*s*e,y,cz+rz*c*e);} for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;id.push(a,b,c,b,d,c);} const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id); if(rings[0][0]<rings[m-1][0]===false){for(let i=0;i<id.length;i+=3){const t=id[i];id[i]=id[i+1];id[i+1]=t;}g.setIndex(id);} if(o.m)g.applyMatrix4(o.m); g.computeVertexNormals(); push(g,color,wf); };
const ell=(x,y,z,a,b,c,color,bone,n=14,k=9,m)=>{const g=new T.SphereGeometry(1,n,k);g.applyMatrix4(m?m.clone().multiply(M(0,0,0,0,0,0,a,b,c)):M(x,y,z,0,0,0,a,b,c));push(g,color,()=>[bone]);};
const put=(g,color,bone,m)=>{if(m)g.applyMatrix4(m);push(g,color,()=>[bone]);};
const tube=(pts,r,color,bone,seg=10,n=6,wf)=>push(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),seg,r,n),color,wf||(()=>[bone]));
const mix2=(a,b,y,y0,y1)=>{const t=smooth(y0,y1,y);return [b,a,t];};       // a below y0 .. b above y1
const dark=(c,k)=>{const q=lin(c).multiplyScalar(k);return q;};
const L=look;
/* torso: shirt, jacket with hem, collar and zip */
const torso=(x,y)=>y<1.0?mix2('hips','spine',y,.8,.96):mix2('spine','chest',y,.98,1.12);
loft([[.69,.02,.02],[.70,.125,.105],[.74,.158,.128],[.80,.166,.134],[.87,.16,.13],[.92,.13,.1]],20,L.trouser,torso);
loft([[.775,.176,.142],[.78,.187,.152],[.80,.192,.157],[.83,.188,.153],[.845,.181,.147],[.86,.186,.151],[.93,.183,.146],[1.02,.186,.144],[1.10,.194,.143],[1.17,.185,.133],[1.215,.150,.115],[1.245,.105,.095],[1.255,.08,.08]],24,L.jacket,torso);
loft([[.774,.172,.138],[.777,.19,.155],[.808,.194,.159],[.812,.18,.146]],24,dark(L.jacket,.62),torso);
tube([[0,.80,-.158],[0,.88,-.1525],[0,.98,-.1465],[0,1.08,-.1455],[0,1.16,-.139],[0,1.215,-.119]],.0065,L.trim,'chest',16,5,torso);
for(const s of [1,-1]) tube([[s*.075,.865,-.1405],[s*.105,.90,-.128],[s*.12,.94,-.117]],.006,dark(L.jacket,.55),'spine',8,5,torso);
loft([[1.215,.098,.09],[1.245,.112,.104],[1.285,.108,.1],[1.29,.094,.087],[1.25,.085,.08]],20,L.jacket,()=>['chest'],{m:M(0,0,.006)});
loft([[1.20,.075,.07],[1.262,.082,.078],[1.268,.07,.066]],16,L.shirt,()=>['neck','chest',.5]);
loft([[1.21,.06,.058],[1.27,.058,.056],[1.33,.06,.058]],14,L.skin,(x,y)=>mix2('chest','head',y,1.22,1.31));
/* hood lying on the back */
loft([[-.075,.085,.03],[-.05,.128,.058],[0,.14,.07],[.04,.125,.06],[.062,.09,.038],[.05,.07,.02]],18,L.jacket,()=>['chest'],{m:M(0,1.235,.098,-.5)});
/* arms */
for(const s of [1,-1]){ const x=s*.198,R=s>0?'R':'L',u='ua'+R,f='fa'+R,h='ha'+R,w=(a,y)=>y>.98?[u]:y>.89?mix2(f,u,y,.89,.98):y>.735?[f]:mix2(h,f,y,.69,.735);
  loft([[1.234,.012,.015,x-s*.055],[1.231,.036,.04,x-s*.046],[1.216,.054,.058,x-s*.026],[1.19,.064,.066,x-s*.01],[1.15,.067,.068,x],[1.06,.06,.06,x],[.98,.055,.056,x],[.935,.053,.055,x],[.89,.053,.054,x],[.82,.05,.05,x],[.768,.045,.046,x]],14,L.jacket,w);
  loft([[.775,.046,.047,x],[.768,.05,.051,x],[.74,.05,.051,x],[.733,.04,.041,x]],14,dark(L.jacket,.62),w); loft([[.95,.0565,.0575,x],[.935,.0572,.0582,x],[.918,.0565,.0575,x]],14,L.trim,w);
  ell(x,.692,-.004,.036,.05,.043,L.skin,h,12,8); ell(x,.655,-.012,.031,.036,.036,L.skin,h,10,7); ell(0,0,0,.0145,.034,.0165,L.skin,h,8,6,M(x-s*.016,.688,-.043,.35,0,s*.2)); }
/* legs and trainers */
for(const s of [1,-1]){ const x=s*.088,R=s>0?'R':'L',a='th'+R,k='sh'+R,ft='ft'+R,w=(q,y)=>y>.50?mix2(a,'hips',y,.70,.82).length&&(y>.72?['hips',a,smooth(.72,.84,y)*.5]:[a]):y>.38?mix2(k,a,y,.38,.50):[k];
  loft([[.80,.075,.095,x*.95],[.76,.088,.105,x*.97],[.68,.086,.095,x],[.56,.077,.082,x],[.47,.069,.074,x],[.43,.066,.071,x],[.36,.064,.07,x],[.24,.06,.064,x],[.14,.0595,.063,x],[.118,.061,.065,x]],16,L.trouser,w);
  loft([[.135,.063,.067,x],[.128,.067,.071,x],[.10,.066,.07,x],[.096,.055,.058,x]],16,dark(L.trouser,.72),()=>[k]);
  loft([[.12,.045,.048,x],[.06,.043,.046,x]],12,L.trim,()=>[ft,k,.6]);
  loft([[.012,.044,.115],[.014,.053,.128],[.034,.054,.129],[.036,.047,.12]],20,0xf7f4ec,()=>[ft],{m:M(x,0,-.045),sq:2.6});
  loft([[.034,.05,.123],[.05,.0515,.121],[.072,.047,.108,0,.006],[.094,.041,.082,0,.022],[.112,.038,.058,0,.036],[.118,.034,.05,0,.038]],20,L.shoe,()=>[ft],{m:M(x,0,-.045),sq:2.3});
  loft([[.038,.0525,.036],[.058,.05,.034],[.066,.04,.026]],14,dark(L.shoe,.78),()=>[ft],{m:M(x,0,-.137)}); for(let i=0;i<3;i++)tube([[x-.026,.088-i*.008,-.052-i*.022],[x,.1-i*.009,-.056-i*.022],[x+.026,.088-i*.008,-.052-i*.022]],.0042,0xffffff,ft,6,4); }
/* head */
const HC=1.472; loft([[1.272,.012,.012,0,-.01],[1.279,.075,.075,0,-.012],[1.30,.122,.124,0,-.008],[1.34,.160,.163,0,-.003],[1.39,.181,.183],[1.45,.188,.19],[1.52,.185,.19],[1.58,.168,.176],[1.63,.132,.142],[1.662,.08,.088],[1.673,.012,.014]],26,L.skin,()=>['head']);
ell(0,1.445,-.193,.021,.018,.02,dark(L.skin,.93),'head',10,7); for(const s of [1,-1]){ ell(s*.187,1.452,.012,.02,.036,.028,dark(L.skin,.95),'head',8,7); ell(0,0,0,.028,.017,.003,lin(L.skin).lerp(lin(0xe8543f),.42),'head',10,6,M(s*.108,1.418,-.1535,0,s*-.62,0)); }
/* hair: a shell whose lower edge runs from the fringe to the nape, plus the shape of the style */
const hc=L.hair,hd=dark(hc,.82),shell=(fr,bk,pw,r=1.075,puffy=0)=>{ const n=28,m=9,p=[],id=[]; for(let i=0;i<n;i++)for(let j=0;j<=m;j++){const a=i/n*TAU,f=.5-.5*Math.cos(a),t=lerp(fr,bk,Math.pow(f,pw))*j/m,e=j===m?r-.05:r+puffy*Math.sin(t)+.012*Math.sin(a*7+j)*(j/m);p.push(Math.sin(t)*Math.sin(a)*.187*e,HC+.202*Math.cos(t)*e+.004,-Math.sin(t)*Math.cos(a)*.19*e);} for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,c=((i+1)%n)*(m+1)+j;id.push(a,c,a+1,a+1,c,c+1);} const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);g.computeVertexNormals(); const q=g.attributes.normal; if(q.getY(0)<0){for(let i=0;i<id.length;i+=3){const t=id[i];id[i]=id[i+1];id[i+1]=t;}g.setIndex(id);g.computeVertexNormals();} push(g,hc,()=>['head']); };
if(L.style==='bun'){ shell(1.02,2.05,.62); ell(0,1.70,.105,.085,.08,.082,hc,'head'); tube([[-.05,1.655,.12],[0,1.645,.165],[.05,1.655,.12]],.013,L.jacket,'head'); for(const s of [1,-1])ell(0,0,0,.075,.03,.03,hc,'head',10,7,M(s*.085,1.615,-.128,.35,0,s*-.75)); }
else if(L.style==='curls'){ shell(1.0,1.95,.6,1.07,.05); for(let i=0;i<34;i++){const a=i*2.399,t=.12+Math.sqrt(i/34)*1.45,f=.5-.5*Math.cos(a);if(t>lerp(1.0,1.9,f))continue;const q=1.17;ell(Math.sin(t)*Math.sin(a)*.187*q,HC+.202*Math.cos(t)*q,-Math.sin(t)*Math.cos(a)*.19*q,.058,.052,.058,i%3?hc:hd,'head',9,7);} }
else if(L.style==='bob'){ shell(1.08,2.45,.42,1.09,.03); for(const s of [1,-1])ell(s*.165,1.375,.03,.045,.115,.105,hc,'head',12,9); for(let i=0;i<5;i++)ell(0,0,0,.05,.028,.026,i%2?hd:hc,'head',10,7,M(-.1+i*.05,1.60-Math.abs(i-2)*.008,-.158+Math.abs(i-2)*.012,.3,0,.25)); }
else { shell(1.0,1.98,.58); for(let i=0;i<6;i++)ell(0,0,0,.05,.062,.044,i%2?hd:hc,'head',10,8,M(-.095+i*.038,1.665+Math.sin(i*1.1)*.012,-.115,-.75,0,-.25)); }
/* backpack, on the chest bone; drawn separately so that it can come off */
const main=new T.BufferGeometry(); const fin=(g)=>{ g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(idx.slice()); for(const a of [pos,nor,col,si,sw,idx])a.length=0; return g; };
fin(main); const uLift={value:.34};
const lift=m=>{ m.onBeforeCompile=s=>{ s.uniforms.uLift=uLift; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uLift;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ float fz=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*uLift+vec3(.10,.095,.085)*fz; }'); }; m.customProgramCacheKey=()=>'trav'; return m; };
const skinM=lift(new T.MeshStandardMaterial({vertexColors:true,roughness:.72})),flatM=lift(new T.MeshStandardMaterial({vertexColors:true,roughness:.5}));
const group=new T.Group(); group.name='traveller'; group.add(bones[0]); group.updateMatrixWorld(true); const skel=new T.Skeleton(bones);
const mesh=(g,m)=>{const q=new T.SkinnedMesh(g,m);q.bind(skel,new T.Matrix4());q.castShadow=q.receiveShadow=true;q.frustumCulled=false;group.add(q);return q;}; const body=mesh(main,skinM);
{ const pk=L.pack,c=()=>['chest']; const rb=(w,h,d,r,x,y,z,cl,rx=0)=>push(AL.rbox(w,h,d,r,3).applyMatrix4(M(x,y,z,rx)),cl,c); rb(.27,.36,.14,.055,0,1.035,.205,pk); rb(.21,.15,.06,.028,0,.955,.29,dark(pk,.84)); rb(.225,.05,.075,.02,0,1.165,.262,dark(pk,.9),-.35); tube([[-.09,1.02,.322],[0,1.025,.323],[.09,1.02,.322]],.0045,0xffe7b0,'chest',8,5); for(const s of [1,-1]){ tube([[s*.095,1.205,.14],[s*.1,1.262,.05],[s*.108,1.225,-.085],[s*.12,1.12,-.143],[s*.138,1.0,-.128],[s*.168,.92,-.03],[s*.12,.90,.13]],.0155,dark(pk,.7),'chest',22,7); rb(.03,.13,.06,.014,s*.145,.955,.2,dark(pk,.8)); } tube([[-.03,1.215,.2],[0,1.25,.2],[.03,1.215,.2]],.009,dark(pk,.6),'chest'); ell(.09,.90,.312,.022,.026,.014,0xf2742b,'chest',8,6); }
const pack=mesh(fin(new T.BufferGeometry()),skinM);
/* small rigid parts: props share this collector */
const rigid=fn=>{ const l=[]; const add=(g,c,m)=>{ if(g.index)g=g.toNonIndexed(); if(m)g.applyMatrix4(m); const n=g.attributes.position.count,q=new Float32Array(n*3),k=lin(c); for(let i=0;i<n;i++)q.set([k.r,k.g,k.b],i*3); g.setAttribute('color',new T.BufferAttribute(q,3)); if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2)); l.push(g); }; fn(add); let n=0; for(const g of l)n+=g.attributes.position.count; const o=new T.BufferGeometry(); for(const [k,z] of [['position',3],['normal',3],['color',3]]){const a=new Float32Array(n*z);let q=0;for(const g of l){a.set(g.attributes[k].array,q);q+=g.attributes[k].array.length;}o.setAttribute(k,new T.BufferAttribute(a,z));} const m=new T.Mesh(o,flatM);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;return m; };
const cyl=(r,h,n=14,r2=r)=>new T.CylinderGeometry(r2,r,h,n),box=(w,h,d,r=.01)=>AL.rbox(w,h,d,r,2);
/* face: eyes that blink and look, brows, mouth */
const face=new T.Group();B.head.add(face); const hy=y=>y-1.30;
const eyes=rigid(a=>{for(const s of [1,-1]){a(new T.SphereGeometry(1,14,10),0x17110f,M(s*.068,0,-.1755,0,s*-.36,0,.0205,.0285,.0125));a(new T.SphereGeometry(1,8,6),0xffffff,M(s*.068+.006,.0105,-.1885,0,0,0,.0062,.0068,.004));}});eyes.position.y=hy(1.478);face.add(eyes); eyes.castShadow=false;
const brows=rigid(a=>{for(const s of [1,-1])a(new T.CapsuleGeometry(.0062,.034,4,8),dark(hc,.8),M(s*.07,0,-.1765,0,s*-.36,PI/2-s*.10));});brows.position.y=hy(1.532);face.add(brows);brows.castShadow=false;
const arc=(r,w,k)=>new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:7},(_,i)=>{const t=(i/6-.5)*2;return V(t*w,-(1-t*t)*r,-.1835+Math.abs(t)*.009);})),12,k,6); const mouth=rigid(a=>a(arc(.0165,.036,.0048),0x8e3f3a)),mouthO=rigid(a=>a(new T.SphereGeometry(1,10,8),0x7a2d2c,M(0,0,-.181,0,0,0,.017,.02,.008))); for(const m of [mouth,mouthO]){m.position.y=hy(1.392);face.add(m);m.castShadow=false;} mouthO.visible=false;
/* props */
const hand=(R,m,x,y,z,rx=0,ry=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);B[R].add(m);m.visible=false;return m;};
const phone=hand('haL',rigid(a=>{a(box(.074,.148,.011,.005),0x20262a);}),.012,-.045,-.052,-.12,0,0); const scr=new T.Mesh(new T.PlaneGeometry(.066,.136),new T.MeshBasicMaterial({color:0x9fe3ea}));scr.position.z=.0062;phone.add(scr);
const pass=hand('haR',rigid(a=>{a(box(.085,.17,.003,.001),0xfbf6ea);a(box(.086,.035,.004,.001),0xf2742b,M(0,.066,0));a(box(.05,.022,.004,.001),0x1b2a49,M(0,-.055,0));}),0,-.055,-.05,.2);
const cup=hand('haR',rigid(a=>{a(cyl(.031,.105,16,.04),0xfbf6ea);a(cyl(.0365,.05,16,.0395),0xf2742b,M(0,.002,0));a(cyl(.042,.012,16,.041),0x39302b,M(0,.057,0));}),0,-.02,-.062);
const gift=rigid(a=>{a(box(.2,.24,.1,.012),0xf2742b,M(0,-.26,0));a(box(.204,.05,.104,.006),0xfbf6ea,M(0,-.25,0));for(const s of [1,-1])a(new T.TorusGeometry(.055,.004,5,14,PI),0xfbf6ea,M(0,-.14,s*.03));a(new T.SphereGeometry(1,12,9),0x1c2126,M(-.03,-.115,0,0,0,0,.045,.055,.04));a(new T.SphereGeometry(1,10,8),0xffffff,M(-.03,-.112,-.018,0,0,0,.033,.036,.03));a(new T.ConeGeometry(.018,.05,8),0xff7a1f,M(-.03,-.118,-.062,-PI/2));});gift.visible=false;group.add(gift);
/* suitcase: origin on the floor between the back wheels, handle at y=.99 */
const bag=new T.Group();bag.name='suitcase';const tilt=new T.Group();bag.add(tilt);
{ const c=L.bag,d=dark(c,.8); tilt.add(rigid(a=>{ a(box(.38,.54,.235,.06),c,M(0,.345,-.0)); for(const x of [-.13,-.065,0,.065,.13])a(box(.03,.47,.248,.012),d,M(x,.345,0)); a(box(.386,.012,.24,.004),0x2b2d31,M(0,.345,0)); for(const x of [-.13,.13])for(const z of [-.075,.075]){a(cyl(.034,.024,14),0x1d1f22,M(x,.034,z,0,0,PI/2));a(box(.03,.05,.05,.01),0x2b2d31,M(x,.07,z));} for(const x of [-.085,.085])a(cyl(.0075,.40,8),0xb8c0c5,M(x,.79,.07)); a(box(.205,.03,.034,.012),0x2b2d31,M(0,.99,.07)); a(box(.12,.018,.03,.008),0x2b2d31,M(0,.63,0)); a(new T.CircleGeometry(.05,18),0xfbf6ea,M(.09,.45,.1255)); a(new T.CircleGeometry(.03,14),0x1c2126,M(.09,.452,.1262)); a(new T.ConeGeometry(.012,.03,6),0xff7a1f,M(.115,.45,.128,0,0,-PI/2)); a(new T.CircleGeometry(.035,6),0xf6cf4f,M(-.1,.27,.1255)); })); }
const tag=rigid(a=>{a(box(.05,.2,.003,.001),0xffffff,M(0,-.1,0));a(box(.051,.04,.004,.001),0xf2742b,M(0,-.03,0));});tag.position.set(.05,.99,.09);tag.visible=false;tilt.add(tag);
/* ---------------------------------------------------------------- poses: arm angles are [forward, out, twist, elbow] */
const POSE={ idle:{R:[.03,.09,0,.22],L:[.03,.09,0,.22],sp:.0,hx:0}, phone:{R:[.52,.02,.55,1.55],L:[.62,.0,.42,1.72],sp:-.05,hx:-.42}, call:{R:[.03,.09,0,.22],L:[.85,.35,.2,2.35],sp:0,hx:-.02},
  up:{R:[2.55,.55,0,.45],L:[2.55,.55,0,.45],sp:.03,hx:.05}, press:{R:[.95,-.02,.3,.75],L:[.12,.1,0,.4],sp:-.08,hx:-.18}, lift:{R:[1.05,.05,.1,.65],L:[1.05,.05,.1,.65],sp:-.1,hx:0},
  sit:{R:[.42,.04,.25,1.0],L:[.42,.04,.25,1.0],sp:.03,hx:0}, drink:{R:[1.02,.05,.55,2.0],L:[.05,.1,0,.25],sp:.05,hx:.16}, hold:{R:[.35,.05,.3,1.45],L:[.03,.09,0,.22],sp:0,hx:-.03}, wave:{R:[2.5,.45,0,.5],L:[.03,.1,0,.25],sp:.02,hx:.08}, pole:{R:[.03,.09,0,.22],L:[1.55,.35,.1,.8],sp:.02,hx:0}, cheer:{R:[2.7,.3,0,.3],L:[2.7,.3,0,.3],sp:.08,hx:.15},
  carry:{R:[.62,-.02,.22,1.0],L:[.62,-.02,.22,1.0],sp:.04,hx:-.12}, hug:{R:[1.25,.1,.75,.75],L:[1.4,.1,.75,.65],sp:-.12,hx:.05}, hands:{R:[.75,-.06,.9,1.5],L:[.75,-.06,.9,1.5],sp:-.05,hx:-.2}, slump:{R:[.5,.02,.3,1.1],L:[.5,.02,.3,1.1],sp:-.22,hx:-.42}, clutch:{R:[.55,.1,.85,1.75],L:[.55,.1,.85,1.75],sp:-.12,hx:-.05}, clap:{R:[.95,.0,.6,1.25],L:[.95,.0,.6,1.25],sp:.02,hx:.06}, bow:{R:[.75,.3,.2,.85],L:[1.3,.35,.2,1.6],sp:-.06,hx:-.2}, side:{R:[.03,.09,0,.22],L:[.35,.42,0,.35],sp:0,hx:-.1} };
const TWO={carry:1,hug:1,hands:1,slump:1,clutch:1,clap:1,bow:1};
const cur={aR:[.03,.09,0,.22],aL:[.03,.09,0,.22],sp:0,hx:0,hy:0,sit:0,w:0,run:0,lean:0,roll:0,ikR:0,ikL:0,v:0,crouch:0};
let ph=0,time=Math.random()*9,blink=2,blk=0,steps=0,lastStep=0; const q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),eu=new T.Euler(0,0,0,'XZY'),v0=V(),v1=V(),v2=V(),m0=new T.Matrix4(),DN=V(0,-1,0);
/* leg: ankle at (forward f, height y above floor), hip at height hy */
const leg=(R,f,y,pitch,hipY,s,out)=>{ const d0=hipY-y,D=clamp(Math.hypot(f,d0),.12,TH+SH-.002),a=Math.atan2(f,d0),al=Math.acos(clamp((TH*TH+D*D-SH*SH)/(2*TH*D),-1,1)),k=PI-Math.acos(clamp((TH*TH+SH*SH-D*D)/(2*TH*SH),-1,1)); return [a+al,-k,pitch-(a+al-k),out]; };
const armIK=(R,target,sd,wgt,poleT)=>{ const u=B['ua'+R],f=B['fa'+R]; m0.copy(u.parent.matrixWorld).invert(); v0.copy(target).applyMatrix4(m0).sub(u.position); const D=clamp(v0.length(),.08,UA+FA-.004); v0.normalize(); const e=PI-Math.acos(clamp((UA*UA+FA*FA-D*D)/(2*UA*FA),-1,1)); v1.set(0,-UA-FA*Math.cos(e),-FA*Math.sin(e)).normalize(); q1.setFromUnitVectors(v1,v0); q2.setFromAxisAngle(v0,poleT); q1.premultiply(q2); u.quaternion.slerp(q1,wgt); f.quaternion.slerp(q2.setFromEuler(eu.set(e,0,0)),wgt); };
const api={group,bag,B,look:L,phone,pass,cup,gift,pack,tag,scr,tilt,cur,packOn:true,onStep:null,
/* s: {v speed m/s, turn rad/s, pose, sit 0..1, seatY, lookY, lookX, reachR, reachL (world points), lit 0..1, smile, talk} */
update(dt,s){ dt=Math.min(dt,.06); time+=dt; const e=k=>1-Math.exp(-dt*k),v=cur.v+=(s.v-cur.v)*e(12),P=POSE[s.pose]||POSE.idle;
  cur.w+=((v>.12&&!s.sit?smooth(.05,.7,v):0)-cur.w)*e(10); const w=cur.w,r=cur.run+=(smooth(2.5,3.3,v)-cur.run)*e(7); cur.sit+=((s.sit||0)-cur.sit)*e(5.5); const st=cur.sit; cur.lean+=(clamp(s.turn||0,-3,3)*-.045*Math.min(v,4)/2-cur.lean)*e(6); cur.crouch+=((s.crouch||0)-cur.crouch)*e(8);
  const Ls=.72+.41*v; ph=(ph+v*dt/Ls)%1; const sf=lerp(.62,.37,r),x0=Ls*sf/2*Math.min(1,w*1.15);
  const foot=u=>{ u=((u%1)+1)%1; if(u<sf){const t=u/sf;return [lerp(x0,-x0,t),.08+lerp(.0,.055+.03*r,smooth(.72,1,t))*w,(t<.18?lerp(.32,0,t/.18)*(1-r*.6):t>.62?-lerp(0,.75,(t-.62)/.38):0)*w];} const t=(u-sf)/(1-sf),b=smooth(0,1,t); return [lerp(-x0,x0,b)+Math.sin(t*PI)*.02,.08+(Math.sin(PI*Math.min(1,t*1.12+.0))*lerp(.075,.21,r)+.05*(1-t)*(1-t))*w,lerp(-.75,.32*(1-r*.6),smooth(.1,.9,t))*w]; };
  const a=foot(ph),b=foot(ph+.5); { const k=Math.floor(ph*2); if(k!==lastStep){lastStep=k;if(w>.4){steps++;api.onStep&&api.onStep(r);}} }
  const c2=Math.cos(ph*2*TAU),s1=Math.sin(ph*TAU),br=Math.sin(time*1.9),sway=Math.sin(time*.55); const drop=.012+w*lerp(.022,.062,r)+w*lerp(.014,.042,r)*(r>.5?-c2:c2)+cur.crouch*.24; const hipS=.80-drop,seat=(s.seatY||.46)+.085,hipY=lerp(hipS,seat,st);
  B.hips.position.set(sway*.008*(1-w)*(1-st),hipY,st*.02); B.hips.rotation.set(-.03*w-.11*r*w-cur.crouch*.25,Math.sin(ph*TAU+.4)*.11*w,cur.lean*.7+Math.cos(ph*TAU)*.03*w+sway*.012*(1-w)*(1-st),'YXZ');
  const jn=hipY-.01,hp=B.hips.rotation.x; for(const [R,q,sd] of [['R',a,1],['L',b,-1]]){ const f=lerp(sd*.012,q[0],w),l=leg(R,f,lerp(.08,q[1],w),lerp(0,q[2],w),jn,sd); const tS=1.5+Math.asin(clamp((.44-(s.seatY||.46))/.35,-.4,.4))*.6; B['th'+R].rotation.set(lerp(l[0]-hp,tS,st),0,sd*lerp(.02,.05,st)); B['sh'+R].rotation.x=lerp(l[1],-tS+.02,st); B['ft'+R].rotation.x=lerp(l[2],0,st); }
  /* spine and head */
  cur.sp+=(P.sp-cur.sp)*e(8); cur.hx+=((s.lookX===undefined?0:s.lookX)+P.hx-cur.hx)*e(7); cur.hy+=(clamp(s.lookY||0,-1.05,1.05)-cur.hy)*e(6);
  const cy=-Math.sin(ph*TAU+.4)*lerp(.15,.2,r)*w; B.spine.rotation.set(cur.sp*.5-.02*w-.07*r*w-cur.crouch*.25+br*.006,cy*.5+cur.hy*.12,-cur.lean*.2-sway*.012*(1-w)); B.chest.rotation.set(cur.sp*.5-.03*r*w+br*.008,cy*.6+cur.hy*.18,-cur.lean*.25); const back=-(B.hips.rotation.x+B.spine.rotation.x+B.chest.rotation.x);
  B.neck.rotation.set(back*.35+cur.hx*.35,cur.hy*.28,0); B.head.rotation.set(back*.5+cur.hx*.65+w*.012*c2,cur.hy*.44-cy*.55,-cur.lean*.3+sway*.018*(1-w),'YXZ');
  /* arms */
  const free=s.pose==='idle'||!s.pose; for(const [R,sd,n] of [['R',1,'aR'],['L',-1,'aL']]){ const t=P[R],c=cur[n],q=e(9); for(let i=0;i<4;i++){let g=t[i];if(st>.4&&free)g=POSE.sit[R][i];c[i]+=(g-c[i])*q;} const pose=R==='R'&&(s.pose==='drink'||s.pose==='hold'||s.pose==='press')||R==='L'&&(s.pose==='phone'||s.pose==='call'||s.pose==='pole')||s.pose==='phone'||s.pose==='up'||s.pose==='lift'||TWO[s.pose]||R==='L'&&s.pose==='side',sw=pose?0:w,sn=-s1*sd; let x=c[0]+sn*lerp(.48,.75,r)*sw,z=c[1]+.04*r*sw+.012*br,el=c[3]+sw*(lerp(.18,1.2,r)+Math.max(0,sn)*lerp(.22,.3,r)); if(s.pose==='wave'&&R==='R'){z+=Math.sin(time*8)*.32;} if(s.pose==='press'&&R==='R'){x+=Math.sin(time*7)*.05;el+=Math.sin(time*7)*.08;} if(s.pose==='bow'&&R==='R'){z+=Math.sin(time*3.1)*.22;el+=Math.sin(time*3.1)*.3;} if(s.pose==='clap')z+=Math.sin(time*11)*.13; if(s.pose==='phone'&&R==='R')el+=Math.max(0,Math.sin(time*6.3))*.07; eu.set(x,sd*c[2],sd*z,'XZY'); B['ua'+R].quaternion.setFromEuler(eu); B['fa'+R].rotation.set(el,0,0); B['ha'+R].rotation.set(s.pose==='phone'&&R==='L'?.25:.06,0,0); }
  group.updateMatrixWorld(true); cur.ikR+=((s.reachR?1:0)-cur.ikR)*e(9);cur.ikL+=((s.reachL?1:0)-cur.ikL)*e(9); if(s.reachR)v2.copy(s.reachR); if(cur.ikR>.01){(api._r||(api._r=V())); if(s.reachR)api._r.copy(s.reachR); armIK('R',api._r,1,cur.ikR,s.poleR||0);} if(cur.ikL>.01){(api._l||(api._l=V()));if(s.reachL)api._l.copy(s.reachL);armIK('L',api._l,-1,cur.ikL,s.poleL||0);} if(cur.ikR>.01||cur.ikL>.01)group.updateMatrixWorld(true);
  /* gift bag hangs straight down from the left hand */
  if(gift.visible){ v0.setFromMatrixPosition(B.haL.matrixWorld); group.worldToLocal(v0); gift.position.set(v0.x,v0.y-.03,v0.z); gift.rotation.set(s1*.16*w,PI/2,0); }
  /* face */
  blink-=dt; if(blink<0){blink=1.6+Math.random()*3.6;blk=.16;} blk=Math.max(0,blk-dt); const shut=s.pose==='sleep'?1:blk>0?Math.sin(blk/.16*PI):0; eyes.scale.y=1-.93*shut; eyes.position.x=clamp(s.lookY||0,-1,1)*-.006; brows.position.y=hy(1.532)+(s.wow?.014:0)+(s.pose==='phone'?-.004:0); const tk=s.talk&&Math.sin(time*13)>-.1; mouthO.visible=!!(s.wow||tk); mouth.visible=!mouthO.visible; mouthO.scale.setScalar(tk?.72:1);
  pack.visible=api.packOn; uLift.value+=((s.lift===undefined?.34:s.lift)-uLift.value)*e(4); },
get steps(){return steps;}, get phase(){return ph;} };
return api; };
