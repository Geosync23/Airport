/* Cockpit interior: lining, glareshield and FCU, main panel with live displays, pedestal, overhead, seats.
   AL.buildCockpit() -> {group, update(dt,S), eyes:{capt,fo,jump}, setSD(page)}
   Everything is built in a child group whose local z equals the station s, so positions read (x, y, s). */
{
const T=THREE, M=AL.M, TAU=Math.PI*2, FL=AL.FLOOR, CY=AL.CY;

/* ---------------------------------------------------------------- coloured geometry collector */
const BOX=new T.BoxGeometry(1,1,1), SPH=new T.SphereGeometry(1,16,10), cc={};
const CYL=(n=12,top=1)=>cc[n+'_'+top]||(cc[n+'_'+top]=new T.CylinderGeometry(top,1,1,n));
/* knurled knob, axis +z, radius 1, length 1, standing on z=0 */
const KNOB=(()=>{ const n=20,s=new T.Shape(); for(let i=0;i<n*2;i++){ const a=i*Math.PI/n,r=i%2?1:.9; i?s.lineTo(r*Math.cos(a),r*Math.sin(a)):s.moveTo(r*Math.cos(a),r*Math.sin(a)); } const g=new T.ExtrudeGeometry(s,{depth:.86,bevelEnabled:true,bevelSize:.12,bevelThickness:.14,bevelOffset:-.12,bevelSegments:1}); return g; })();
class Bag {
  constructor(){ this.sets={}; this.m=new T.Matrix4(); }
  add(key,geo,color=0xffffff,m=null){ const mat=this.m.clone(); if(m) mat.multiply(m); (this.sets[key]||=[]).push([geo,mat,new T.Color(color)]); return this; }
  at(m,fn){ const o=this.m; this.m=o.clone().multiply(m); fn(this); this.m=o; return this; }
  box(k,c,w,h,d,x,y,z,rx=0,ry=0,rz=0){ return this.add(k,BOX,c,M(x,y,z,rx,ry,rz,w,h,d)); }
  rbox(k,c,w,h,d,x,y,z,r=.01,rx=0,ry=0,rz=0,seg=1){ return this.add(k,AL.rbox(w,h,d,r,seg),c,M(x,y,z,rx,ry,rz)); }
  cyl(k,c,r,h,x,y,z,rx=0,rz=0,n=12,top=1){ return this.add(k,CYL(n,top),c,M(x,y,z,rx,0,rz,r,h,r)); }
  bar(k,c,r,a,b,n=8){ const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),L=d.length(); return this.add(k,CYL(n),c,new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(r,L,r))); }
  knob(x,y,z,r=.009,l=.014,c=0x1d2022,rot=.4){ this.add('panel',KNOB,c,M(x,y,z,0,0,rot,r,r,l)); return this.box('panel',0xe8ecec,r*.16,r*.85,.0008,x-Math.sin(rot)*r*.42,y+Math.cos(rot)*r*.42,z+l*1.0+.0006,0,0,rot); }
  screw(x,y,z,r=.0035){ this.cyl('metal',0x9ba3a6,r,.0016,x,y,z+.0006,Math.PI/2,0,8); return this.box('panel',0x2a2e30,r*1.5,r*.3,.0006,x,y,z+.0016,0,0,.6); }
  /* guarded toggle switch, axis +z */
  toggle(x,y,z,up=1,c=0xc9ced0){ this.cyl('metal',0x8d9598,.0055,.005,x,y,z+.0025,Math.PI/2,0,8); return this.bar('metal',c,.0024,[x,y,z],[x,y+up*.010,z+.019],7).add('metal',SPH,c,M(x,y+up*.0105,z+.02,0,0,0,.0036,.0036,.0036)); }
  geo(list){
    let n=0; for(const [g] of list) n+=g.index?g.index.count:g.attributes.position.count;
    const p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2),c=new Float32Array(n*3),v=new T.Vector3(),nm=new T.Matrix3(); let o=0;
    for(const [g,mat,col] of list){ const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,I=g.index,cnt=I?I.count:P.count,fl=mat.determinant()<0; nm.getNormalMatrix(mat);
      for(let k=0;k<cnt;k++){ const kk=fl?k-k%3+2-k%3:k,i=I?I.getX(kk):kk; v.fromBufferAttribute(P,i).applyMatrix4(mat).toArray(p,o*3); v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize().toArray(q,o*3); if(U){u[o*2]=U.getX(i);u[o*2+1]=U.getY(i);} c[o*3]=col.r;c[o*3+1]=col.g;c[o*3+2]=col.b;o++; } }
    const r=new T.BufferGeometry(); r.setAttribute('position',new T.BufferAttribute(p,3)); r.setAttribute('normal',new T.BufferAttribute(q,3)); r.setAttribute('uv',new T.BufferAttribute(u,2)); r.setAttribute('color',new T.BufferAttribute(c,3)); return r;
  }
  build(mats,parent){ const out=[]; for(const k in this.sets){ const m=new T.Mesh(this.geo(this.sets[k]),mats[k]); m.castShadow=k!=='glow'&&k!=='skinlit'; m.receiveShadow=true; parent.add(m); out.push(m); } return out; }
}

/* ---------------------------------------------------------------- light inside the flight deck
   daylight from the windscreen and side windows, a dome light, and panel floodlights at night,
   all worked out in the cockpit's own space so no real lights are needed */
const LU={uInv:{value:new T.Matrix4()},uDay:{value:new T.Color(1,1,1)},uDome:{value:new T.Color()},uFld:{value:new T.Color()}};
const inside=m=>{ m.envMapIntensity=.22;
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,LU);
    sh.vertexShader='uniform mat4 uInv; varying vec3 vCP,vCN;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{mat4 q=uInv*modelMatrix; vCP=(q*vec4(transformed,1.)).xyz; vCN=mat3(q)*objectNormal;}');
    sh.fragmentShader='uniform vec3 uDay,uDome,uFld; varying vec3 vCP,vCN;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    { vec3 n=normalize(vCN); if(!gl_FrontFacing) n=-n; float l=0.;
      vec3 a=vec3(-.5,4.95,2.35)-vCP,b=vec3(.5,4.95,2.35)-vCP; l+=(max(dot(n,normalize(a)),0.)*.75+.25)/(.55+dot(a,a)*.9)+(max(dot(n,normalize(b)),0.)*.75+.25)/(.55+dot(b,b)*.9);
      a=vec3(-1.4,4.75,3.2)-vCP; b=vec3(1.4,4.75,3.2)-vCP; l+=.8*(max(dot(n,normalize(a)),0.)*.8+.2)/(.5+dot(a,a)*1.2)+.8*(max(dot(n,normalize(b)),0.)*.8+.2)/(.5+dot(b,b)*1.2);
      float low=smoothstep(3.35,4.25,vCP.y); l*=mix(.3,1.,low);
      a=vec3(0.,5.3,3.9)-vCP; float d=(max(dot(n,normalize(a)),0.)*.8+.2)/(.5+dot(a,a)*.7);
      a=vec3(vCP.x*.8,4.46,2.66)-vCP; float f=(max(dot(n,normalize(a)),0.)*.8+.2)/(.12+dot(a,a)*5.);
      totalEmissiveRadiance+=diffuseColor.rgb*(uDay*l*.6+uDome*d+uFld*f); }`)
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=.22;'); };
  return m; };
const cm=(c,r=.7,m=0,x={})=>inside(AL.mat(c,r,m,x));

/* ---------------------------------------------------------------- panel textures, drawn in metres from the centre, y up */
const panelTex=(w,h,res,draw)=>AL.canvas(Math.round(w*res),Math.round(h*res),(c,W,H)=>{
  const X=x=>W/2+x*res,Y=y=>H/2-y*res;
  const q={c,X,Y,res,
    fill(col,x,y,ww,hh,r=0){ c.fillStyle=col; c.beginPath(); c.roundRect(X(x-ww/2),Y(y+hh/2),ww*res,hh*res,r*res); c.fill(); },
    line(col,x,y,ww,hh,lw=.001,r=.004){ c.strokeStyle=col; c.lineWidth=lw*res; c.beginPath(); c.roundRect(X(x-ww/2),Y(y+hh/2),ww*res,hh*res,r*res); c.stroke(); },
    seg(col,pts,lw=.001){ c.strokeStyle=col; c.lineWidth=lw*res; c.beginPath(); pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))); c.stroke(); },
    txt(s,x,y,sz=.0075,col='#e9eeee',al='center'){ c.fillStyle=col; c.font=`600 ${sz*res}px "Arial Narrow",Arial,sans-serif`; c.textAlign=al; c.textBaseline='middle'; c.fillText(s,X(x),Y(y)); },
    /* titled module with an engraved edge */
    mod(t,x,y,ww,hh,col='#667c88'){ q.fill('rgba(0,0,0,.35)',x+.0012,y-.0014,ww,hh,.004); q.fill(col,x,y,ww-.002,hh-.002,.004); q.line('rgba(255,255,255,.16)',x,y,ww-.004,hh-.004,.0008); if(t){ q.txt(t,x,y+hh/2-.0085,.0078); const tw=c.measureText(t).width/res/2+.005; for(const s of [-1,1]) if(ww/2-tw>.014) q.seg('#e9eeee',[[x+s*tw,y+hh/2-.0085],[x+s*(ww/2-.007),y+hh/2-.0085],[x+s*(ww/2-.007),y+hh/2-.0125]],.0007); } },
    grain(n=6000,a=.05){ for(let i=0;i<n;i++){ c.fillStyle=i%2?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a})`; c.fillRect(Math.random()*W,Math.random()*H,1.6,1.6);} } };
  draw(q); });

AL.buildCockpit=()=>{
const group=new T.Group(); group.name='cockpit'; const root=new T.Group(); root.position.z=-AL.S0; group.add(root);
const mats={ panel:cm(0xffffff,.62,0,{vertexColors:true}), soft:cm(0xffffff,.95,0,{vertexColors:true}), metal:cm(0xffffff,.32,.7,{vertexColors:true}),
  glow:(()=>{const m=new T.MeshBasicMaterial({vertexColors:true}); AL.acMats.push(m); return m;})() };
mats.metal.envMapIntensity=.55;
const PAN=0x5f7480, PAN2=0x6b818d, DK=0x202528, TRIM=0xb7b2a4, TRIM2=0x9d998d, SEAT=0x3f5468;
const add=(g,m,p=root)=>{ const x=new T.Mesh(g,m); x.receiveShadow=true; p.add(x); return x; };
const taps=new T.MeshBasicMaterial({visible:false});
/* invisible touch volume in front of something */
const touch=(parent,m,w,h,d,label,fn)=>{ const x=new T.Mesh(BOX,taps); x.applyMatrix4(m); x.scale.set(w,h,d); parent.add(x); return AL.tap(x,label,fn); };
const play=n=>{ if(AL.play) AL.play(n); else if(AL.audio&&AL.audio.play) AL.audio.play(n); };
const S0=AL.S;

/* ---------------------------------------------------------------- shell helpers */
const xIn=(y,s,inset=.09)=>{ const q=AL.sec(s),r=(y-CY-q.c)/Math.max(.01,q.h-inset); return Math.max(0,q.w-inset)*Math.sqrt(Math.max(0,1-r*r)); };
const sIn=(x,y,inset=.09)=>{ let a=.4,b=4; for(let i=0;i<26;i++){ const m=(a+b)/2,q=AL.sec(m),u=x/Math.max(.01,q.w-inset),v=(y-CY-q.c)/Math.max(.01,q.h-inset); if(u*u+v*v>1) a=m; else b=m; } return b; };
const Pt=(s,th,ins)=>{ const v=AL.P(s,th,ins); return [v.x,v.y,s]; };

/* ---------------------------------------------------------------- lining with window openings */
{
  // rounded loop: subdivided edges, corners cut with a small curve; grow in metres
  const loop=(poly,side,grow)=>{ const w=1.6,pts=poly.map(([s,t])=>new T.Vector2(s,t*w)), c=pts.reduce((a,p)=>a.add(p),new T.Vector2()).multiplyScalar(.25), n=pts.length;
    let area=0; pts.forEach((p,i)=>{const q=pts[(i+1)%n]; area+=p.x*q.y-q.x*p.y;}); const sg=area>0?1:-1;
    const off=pts.map((p,i)=>{ const a=pts[(i+n-1)%n],b=pts[(i+1)%n],d1=p.clone().sub(a).normalize(),d2=b.clone().sub(p).normalize(),n1=new T.Vector2(d1.y,-d1.x).multiplyScalar(sg),n2=new T.Vector2(d2.y,-d2.x).multiplyScalar(sg),h=n1.clone().add(n2); return p.clone().addScaledVector(h,grow/Math.max(.35,h.lengthSq()/2)/1); });
    const out=[],R=.03+grow*.5; off.forEach((p,i)=>{ const a=off[(i+n-1)%n],b=off[(i+1)%n],pa=p.clone().add(a.clone().sub(p).setLength(R)),pb=p.clone().add(b.clone().sub(p).setLength(R));
      for(let k=0;k<=4;k++){ const t=k/4; out.push(pa.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(p,2*t*(1-t)).addScaledVector(pb,t*t)); }
      const na=b.clone().add(p.clone().sub(b).setLength(R)); for(let k=1;k<9;k++) out.push(pb.clone().lerp(na,k/9)); });
    return out.map(p=>[p.x,side*p.y/w]); };
  const s0=1.5,s1=4.2,tm=2.4, W=2048,H=2048, U=s=>(s-s0)/(s1-s0), Vv=t=>(t+tm)/(2*tm);
  const alpha=AL.canvas(W,H,c=>{ c.fillStyle='#fff'; c.fillRect(0,0,W,H); c.fillStyle='#000'; for(const side of [-1,1]) for(const w of AL.cockpitWindows){ c.beginPath(); loop(w,side,.022).forEach((p,i)=>c[i?'lineTo':'moveTo'](U(p[0])*W,(1-Vv(p[1]))*H)); c.fill(); } },{data:true});
  const map=AL.canvas(1024,1024,(c,w,h)=>{ c.fillStyle='#b9b4a6'; c.fillRect(0,0,w,h); const X=s=>U(s)*w,Y=t=>(1-Vv(t))*h; for(let i=0;i<9000;i++){ c.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.05)'; c.fillRect(Math.random()*w,Math.random()*h,2,2); }
    c.strokeStyle='rgba(40,40,36,.5)'; c.lineWidth=2; for(const s of [3.86,3.02]) { c.beginPath(); c.moveTo(X(s),0); c.lineTo(X(s),h); c.stroke(); } for(const t of [.62,-.62,1.86,-1.86]){ c.beginPath(); c.moveTo(X(3.02),Y(t)); c.lineTo(w,Y(t)); c.stroke(); }
    c.fillStyle='#7c786c'; for(const s of [3.06,3.82,3.9,4.14]) for(let t=-2.2;t<2.3;t+=.2){ c.beginPath(); c.arc(X(s),Y(t),2.2,0,TAU); c.fill(); }
    // the area ahead of the panel is dark, to keep reflections out of the windscreen
    const g=c.createLinearGradient(X(2.3),0,X(2.62),0); g.addColorStop(0,'rgba(38,42,44,.96)'); g.addColorStop(1,'rgba(38,42,44,0)'); c.fillStyle=g; c.fillRect(0,0,X(2.62),h); });
  const g=new T.PlaneGeometry(1,1,44,84),p=g.attributes.position,uv=g.attributes.uv; for(let i=0;i<p.count;i++){ const s=AL.lerp(s0,s1,p.getX(i)+.5),t=AL.lerp(-tm,tm,p.getY(i)+.5); p.setXYZ(i,...Pt(s,t,.09)); uv.setXY(i,U(s),Vv(t)); }
  g.computeVertexNormals(); const lin=add(g,cm(0xffffff,.88,0,{map,alphaMap:alpha,alphaTest:.5,side:T.DoubleSide})); lin.name='lining'; lin.castShadow=false;
  // reveals between skin and lining, with a rubber seal and an inner bezel
  const rv=[]; const strip=(A,B,flip)=>{ const v=[],n=A.length; for(let i=0;i<n;i++){ const j=(i+1)%n; const q=[A[i],A[j],B[i],B[j]]; for(const k of flip?[0,2,1,1,2,3]:[0,1,2,1,3,2]) v.push(...q[k]); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(v,3)); g.computeVertexNormals(); return g; };
  const b=new Bag(); const two=cm(0xffffff,.8,0,{vertexColors:true,side:T.DoubleSide});
  for(const side of [-1,1]) for(const w of AL.cockpitWindows){ const L=(gr,ins)=>loop(w,side,gr).map(([s,t])=>Pt(s,t,ins)); const a=L(-.002,.012),c=L(.004,.03),d=L(.016,.086),e=L(.028,.096),f=L(.04,.086);
    b.add('two',strip(a,c),0x1b1e20); b.add('two',strip(c,d),0x8f8b80); b.add('two',strip(d,e),0x55585a); b.add('two',strip(e,f),0x55585a); }
  b.build({two},root).forEach(m=>m.castShadow=false);
}

/* ---------------------------------------------------------------- floor, consoles, rear wall */
const st=new Bag();
{
  const g=new T.PlaneGeometry(1,1,12,14),p=g.attributes.position; for(let i=0;i<p.count;i++){ const s=AL.lerp(1.75,4.2,p.getY(i)+.5); p.setXYZ(i,p.getX(i)*2*xIn(FL,s,.09),FL+.004,s); } const fuv=g.attributes.uv; for(let i=0;i<p.count;i++) fuv.setXY(i,p.getX(i)*3,p.getZ(i)*3); g.computeVertexNormals();
  const carpet=AL.canvas(256,256,(c,w,h)=>{ c.fillStyle='#4a5055'; c.fillRect(0,0,w,h); for(let i=0;i<14000;i++){ const v=50+Math.random()*60|0; c.fillStyle=`rgba(${v},${v+5},${v+10},.5)`; c.fillRect(Math.random()*w,Math.random()*h,2,2);} },{repeat:[1,1]});
  add(g,cm(0xffffff,.97,0,{map:carpet,side:T.DoubleSide}));
  for(const k of [-1,1]){ // side consoles: top follows the skin
    const top=4.0, xi=.87, n=16,A=[]; for(let i=0;i<=n;i++){ const s=AL.lerp(2.42,4.17,i/n), x0=xi-(s<2.75?(2.75-s)*.0:0); A.push([x0,Math.max(x0+.02,xIn(top,s,.085)),s]); }
    const v=[]; const q=(a,b,c,d)=>{ k>0?v.push(...a,...b,...c,...b,...d,...c):v.push(...a,...c,...b,...b,...c,...d); };
    for(let i=0;i<n;i++){ const [a0,a1,s]=A[i],[b0,b1,t]=A[i+1]; q([k*a0,top,s],[k*b0,top,t],[k*a1,top,s],[k*b1,top,t]); q([k*(a0+.03),FL,s],[k*(b0+.03),FL,t],[k*a0,top-.03,s],[k*b0,top-.03,t]); q([k*a0,top-.03,s],[k*b0,top-.03,t],[k*a0,top,s],[k*b0,top,t]); }
    const cg=new T.BufferGeometry(); cg.setAttribute('position',new T.Float32BufferAttribute(v,3)); cg.computeVertexNormals(); st.add('panel',cg,0x74868f); 
    st.box('panel',0x74868f,.6,.56,.02,k*1.15,3.72,2.43); 
    st.rbox('panel',DK,.03,.05,1.7,k*.868,top-.005,3.32,.012);                       // edge trim
    // oxygen mask box, document stowage, ashtray-like cup holder, handset
    st.rbox('panel',0x8a979d,.2,.035,.26,k*1.2,top+.015,3.62,.008); st.rbox('panel',0xc92a22,.09,.006,.03,k*1.2,top+.036,3.52,.002); st.rbox('panel',DK,.17,.008,.17,k*1.2,top+.034,3.66,.003); for(let i=0;i<5;i++) st.box('panel',0x5b666b,.15,.004,.006,k*1.2,top+.04,3.6+i*.03);
    st.rbox('panel',DK,.34,.03,.3,k*1.32,top+.01,3.2,.01); for(let i=0;i<4;i++) st.box('soft',[0x9c2f2a,0x2e567c,0xe9e6da,0x3d6a4c][i],.3,.012+i*.002,.026,k*1.32,top+.032,3.1+i*.055,.9);
    st.cyl('panel',DK,.047,.05,k*1.0,top+.0,3.36,0,0,24); st.add('metal',new T.TorusGeometry(.047,.006,8,28),0x9ba3a6,M(k*1.0,top+.026,3.36,Math.PI/2)); 
    st.cyl('soft',0xf3f1ea,.036,.1,k*1.0,top+.055,3.36,0,0,20,1.12); st.cyl('soft',0x3b2417,.036,.002,k*1.0,top+.1055,3.36,0,0,20); st.cyl('soft',0x2f7f6f,.0385,.04,k*1.0,top+.05,3.36,0,0,20,1.05);   // paper cup
    // sidestick base and tiller base
    st.rbox('panel',0x4a5a63,.17,.03,.24,k*.985,top+.012,2.97,.012); for(const a of [-1,1]) for(const c of [-1,1]) st.cyl('metal',0x9ba3a6,.005,.004,k*.985+a*.07,top+.028,2.97+c*.105,0,0,8);
    st.rbox('panel',0x4a5a63,.14,.028,.15,k*1.0,top+.012,2.71,.01); st.box('panel',0xe9eeee,.06,.001,.004,k*1.0,top+.027,2.79);
    // lower lockers
    for(let i=0;i<3;i++){ st.rbox('panel',0x82939b,.012,.34,.42,k*.888,3.68,2.98+i*.45,.004,0,0,k*-.055); st.rbox('metal',0x9ba3a6,.014,.02,.07,k*.872,3.8,2.98+i*.45,.004); }
    // side ledge lamp / air gasper under the window
    st.cyl('panel',DK,.022,.03,k*(xIn(4.3,3.3,.09)-.01),4.3,3.3,0,Math.PI/2,16); st.cyl('metal',0x9ba3a6,.014,.036,k*(xIn(4.3,3.3,.09)-.012),4.3,3.3,0,Math.PI/2,12);
    // sliding window handle
    st.rbox('metal',0xb9c0c2,.025,.16,.03,k*(xIn(4.38,3.2,.09)-.03),4.36,3.2,.01); st.rbox('panel',0xc92a22,.03,.045,.034,k*(xIn(4.38,3.2,.09)-.032),4.41,3.2,.01);
  }
  // rear wall with the doorway (centre), follows the section
  const s=4.2, dw=.33, dt=FL+1.86, sh=new T.Shape(), pts=[]; for(let i=0;i<=40;i++){ const y=AL.lerp(FL,CY+AL.sec(s).top-.09,i/40); pts.push([xIn(y,s,.085),y]); }
  sh.moveTo(-pts[0][0],pts[0][1]); pts.forEach(q=>sh.lineTo(-q[0],q[1])); pts.slice().reverse().forEach(q=>sh.lineTo(q[0],q[1])); sh.lineTo(dw,FL); sh.lineTo(dw,dt); sh.lineTo(-dw,dt); sh.lineTo(-dw,FL);
  const wg=new T.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:false}); st.add('panel',wg,0xa9a699,M(0,0,s-.0)); 
  for(const k of [-1,1]) st.rbox('panel',0x7f8587,.05,1.88,.06,k*(dw+.02),FL+.93,s+.01,.012); st.rbox('panel',0x7f8587,.76,.05,.06,0,dt+.02,s+.01,.012); st.rbox('metal',0x8d9598,.66,.008,.06,0,FL+.006,s+.01,.003);
  // observer's folding seat, port side
  st.at(M(-.8,0,4.0),b=>{ b.rbox('panel',0x4a5a63,.46,.95,.06,0,4.36,.15,.02); b.rbox('soft',SEAT,.4,.55,.09,0,4.33,.09,.035,0,0,0,2); b.rbox('soft',SEAT,.3,.17,.08,0,4.76,.09,.03,0,0,0,2); b.rbox('soft',SEAT,.42,.1,.36,0,3.86,-.06,.04,0,0,0,2); b.rbox('panel',0x4a5a63,.44,.03,.38,0,3.8,-.05,.01); for(const k of [-1,1]){ b.bar('metal',0x9ba3a6,.012,[k*.19,3.8,-.2],[k*.19,FL,.05]); b.box('soft',0x15181a,.035,.62,.004,k*.09,4.35,.04,0,0,k*-.08); } b.rbox('metal',0xb9c0c2,.06,.06,.02,0,4.08,.03,.01); });
  // starboard aft: wardrobe, extinguisher, crash axe, torch
  st.rbox('panel',0x9c998d,.78,1.1,.03,.9,4.02,4.17,.008); st.box('panel',0x6d6b62,.004,1.06,.034,.9,4.02,4.166); for(const k of [-1,1]) st.rbox('metal',0x9ba3a6,.02,.09,.02,.9+k*.05,4.05,4.145,.006);
  st.cyl('panel',0xc92a22,.055,.3,-.45,FL+.36,4.1,0,0,18); st.cyl('metal',0x2a2e30,.03,.06,-.45,FL+.54,4.1,0,0,10); st.box('metal',0x9ba3a6,.13,.02,.12,-.45,FL+.4,4.12); st.bar('soft',0x1b1d1f,.01,[-.43,FL+.53,4.08],[-.39,FL+.3,4.07]);
  st.bar('panel',0xc92a22,.013,[.47,4.86,4.16],[.47,5.16,4.16]); st.box('metal',0xb9c0c2,.11,.05,.014,.49,5.17,4.16);
}

/* ---------------------------------------------------------------- glareshield */
const lipS=x=>2.47+.09*AL.smooth(.6,1.15,Math.abs(x)), lipY=x=>4.558-.095*Math.pow(Math.abs(x)/1.05,2.2);
{
  const n=48,HW=1.16,rows=[]; for(let i=0;i<=n;i++){ const x=-HW+2*HW*i/n,y=lipY(x),sa=lipS(x),t=AL.smooth(.62,.7,Math.abs(x)),dep=AL.lerp(.112,.05,t); let sf=Math.max(sIn(x,y,.075),1.9); sf=Math.min(sf,sa-.12);
    rows.push([[x,y-.02,sf],[x,y,sf+.04],[x,y+.004,(sf+sa)/2],[x,y,sa-.03],[x,y-.006,sa-.01],[x,y-.02,sa],[x,y-dep,sa],[x,y-dep-.008,sa-.012],[x,y-dep-.004,sa-.2]]); }
  const v=[]; for(let i=0;i<n;i++) for(let j=0;j<rows[0].length-1;j++){ const a=rows[i][j],b=rows[i+1][j],c=rows[i][j+1],d=rows[i+1][j+1]; v.push(...a,...c,...b,...b,...c,...d); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(v,3)); const g2=AL.crease?AL.crease(g,40):(g.computeVertexNormals(),g); st.add('soft',g2,0x23282a);
  for(let i=0;i<=30;i++) st.box('soft',0x15181a,.025,.004,.006,-.75+i*.05,4.549-.095*Math.pow(Math.abs(-.75+i*.05)/1.05,2.2)+.011,2.16);          // demist slots
  st.box('soft',0x2f3538,.34,.012,.006,-.5,4.553,2.31); st.box('soft',0x2f3538,.34,.012,.006,.5,4.553,2.31);
}

/* ---------------------------------------------------------------- korry pushbutton lights: one shared canvas, cells redrawn when a state changes */
const K={list:[],W:1024,H:1024,cw:64,ch:42}; K.cv=document.createElement('canvas'); K.cv.width=K.W; K.cv.height=K.H; K.ctx=K.cv.getContext('2d'); K.ctx.fillStyle='#0c0e0f'; K.ctx.fillRect(0,0,K.W,K.H);
K.tex=new T.CanvasTexture(K.cv); K.tex.colorSpace=T.SRGBColorSpace; K.tex.anisotropy=8;
const kFaces=[], AMB='#ffab2e',WH='#f3f6f4',GR='#3df07a',BL='#4cc8ff',RD='#ff3b2a';
/* AL.CK: the cockpit as a working machine, for games. While CK.on is set the batteries, external power, APU, generators, inertial reference and pumps decide what lights up.
   CK.btn[name] = pushbutton state (name, then name#2 ... in building order), CK.tap[name] = mesh to press, CK.scr = screens, CK.pressed(name) is told about every press. */
const CK=AL.CK={on:0,btn:{},tap:{},scr:{},ext:0,extAvail:1,apuM:0,ir:[1,1,1],irSel:[1,1,1],up:9,power:2,S:null,irRate:1/26,
  reg(o,n,k){ let q=n,i=1; while(CK[o][q])q=n+'#'+(++i); CK[o][q]=k; return q; },
  off(n){ return !!(CK.btn[n]&&CK.btn[n].on); },
  /* everything dark, as after a night on the stand */
  cold(S,extra=[]){ CK.on=1;CK.ext=0;CK.extAvail=1;CK.apuM=0;CK.ir=[0,0,0];CK.irSel=[0,0,0];CK.up=0;CK.power=0;S.apu=S.apuBleed=0;S.nav=S.beacon=S.strobe=S.landing=S.taxi=0;S.seatbelt=0; for(const n of ['BAT 1','BAT 2','L TK 1','L TK 2','CTR 1','CTR 2','R TK 1','R TK 2',...extra])if(CK.btn[n])CK.btn[n].on=true; for(const q of CK.K.list)q.sig=null; },
  /* back to a normal, powered cockpit */
  normal(){ CK.on=0;CK.power=2;CK.up=9;CK.ir=[1,1,1];CK.irSel=[1,1,1]; for(const q of CK.K.list){q.on=!!q.o.on;q.sig=null;} CK.pressed=null;CK.mc=null; },
  step(dt,S){ if(!CK.on)return; const bat=!CK.off('BAT 1')||!CK.off('BAT 2'); if(CK.apuM&&bat&&CK.apuS)S.apu=Math.min(1,S.apu+dt/11);else if(!CK.apuM){S.apu=Math.max(0,S.apu-dt/5);CK.apuS=0;} const gen=S.apu>.95||S.n2[0]>50||S.n2[1]>50; if(gen&&CK.ext&&CK.drop)CK.ext=0; const pw=CK.ext||gen?2:bat?1:0; if(pw!==CK.power){if(pw===2)CK.up=0;CK.power=pw;for(const q of CK.K.list)q.sig=null;} if(pw===2)CK.up+=dt; if(pw<2)S.apuBleed=0; for(let i=0;i<3;i++)CK.ir[i]=CK.irSel[i]&&pw?Math.min(1,CK.ir[i]+dt*CK.irRate):0; } };
CK.K=K;
/* o: {t:(S,on)=>[text,colour]|null, b:same, on, tap, w, h} ; frame = matrix of the panel plane */
const korry=(bag,frame,parent,x,y,z,o={})=>{
  const w=o.w||.0205,h=o.h||.0185,i=K.list.length,col=i%16,row=Math.floor(i/16);
  bag.rbox('panel',0x15181a,w+.005,h+.005,.008,x,y,z+.003,.0018); bag.box('panel',0x0c0e0f,w,h,.002,x,y,z+.0075);
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv; for(let k=0;k<4;k++) uv.setXY(k,(col+.03+.94*uv.getX(k))*K.cw/K.W,1-(row+1-.03-.94*uv.getY(k))*K.ch/K.H);
  kFaces.push([g,frame.clone().multiply(M(x,y,z+.0088))]);
  const st={o,on:!!o.on,sig:null,col,row}; K.list.push(st);
  const nm=CK.reg('btn',o.label||'Pushbutton',st); CK.reg('tap',nm,touch(parent,frame.clone().multiply(M(x,y,z+.008)),w+.004,h+.004,.016,o.label||'Pushbutton',()=>{ play('click'); if(o.tap) o.tap(S0,st); else st.on=!st.on; if(CK.pressed)CK.pressed(nm,st); }));
  return st; };
K.draw=S=>{ let ch=false; const dk=CK.on&&!CK.power; for(const k of K.list){ const a=!dk&&k.o.t?k.o.t(S,k.on):null,b=!dk&&k.o.b?k.o.b(S,k.on):null,sig=(a||'')+'|'+(b||''); if(sig===k.sig) continue; k.sig=sig; ch=true;
    const c=K.ctx,x=k.col*K.cw,y=k.row*K.ch; c.fillStyle='#0e1112'; c.fillRect(x,y,K.cw,K.ch); c.textAlign='center'; c.textBaseline='middle'; c.strokeStyle='#23282b'; c.lineWidth=1; c.strokeRect(x+2,y+2,K.cw-4,K.ch-4);
    [[a,.29],[b,.73]].forEach(([q,f])=>{ if(!q) { c.fillStyle='#1a1e20'; c.fillRect(x+9,y+K.ch*f-1,K.cw-18,2); return; } c.fillStyle=q[1]; c.font=`700 ${q[0].length>5?13:16}px Arial`; c.fillText(q[0],x+K.cw/2,y+K.ch*f+1,K.cw-8); if(q[2]){ c.strokeStyle=q[1]; c.strokeRect(x+5,y+K.ch*f-9,K.cw-10,18); } }); }
  if(ch) K.tex.needsUpdate=true; };
const lit=(txt,col,f)=>S=>f(S)?[txt,col]:null, offB=(S,on)=>on?['OFF',WH]:null, onB=(S,on)=>on?['ON',BL]:null;

/* ---------------------------------------------------------------- display canvases */
const screen=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; t.generateMipmaps=true; const m=new T.MeshBasicMaterial({map:t,toneMapped:false}); AL.acMats.push(m); return {c:c.getContext('2d'),t,m,w,h}; };
const D={pfd:screen(512,512),nd:screen(512,512),ew:screen(512,512),sd:screen(512,512),mcdu:screen(320,256),fcu:screen(1024,96),isis:screen(192,192),clk:screen(160,96),baro:screen(128,48)};

/* ---------------------------------------------------------------- main instrument panel */
const PY=4.103, mainF=M(0,PY,2.408,-.14), main=new T.Group(); main.applyMatrix4(mainF); root.add(main);
const mp=new Bag(); const I=new T.Matrix4();
const gearLever=new T.Group(); const gearLts=[];
{
  const pw=2.6,ph=.62, tex=panelTex(pw,ph,800,q=>{ q.fill('#5f7480',0,0,pw,ph); q.grain(20000,.045);
    for(const k of [-1,1]){ q.mod('',k*.683,.15,.5,.265,'#5b707c'); q.mod('LOUDSPEAKER',k*.955,-.035,.13,.09); q.mod('PFD',k*.80,-.035,.11,.09); q.mod('ND',k*.625,-.035,.16,.09); q.mod('CONSOLE / FLOOR',k*.47,-.035,.1,.09);
      q.mod('',k*.68,-.15,.5,.1,'#566a75'); q.txt('PULL TABLE OUT',k*.68,-.112,.007); 
      for(const [x,r] of [[.955,1],[.80,1],[.66,1],[.59,1],[.47,1]]) for(let i=0;i<=8;i++){ const a=(-135+i*33.75)*Math.PI/180; q.seg('#dfe6e6',[[k*x+Math.sin(a)*.0165,-.042+Math.cos(a)*.0165],[k*x+Math.sin(a)*.0195,-.042+Math.cos(a)*.0195]],.0009); } }
    q.mod('',0,.047,.255,.475,'#566a75'); q.txt('E/WD',-.09,.2905,.0068); q.txt('SD',-.09,-.196,.0068);
    q.mod('STANDBY',-.28,.19,.17,.165); q.mod('CHRONO',-.28,.05,.17,.1); q.mod('RUD / BRK FAN',-.28,-.06,.17,.09); q.mod('A/SKID & N/W STRG',-.28,-.165,.17,.1);
    q.mod('LDG GEAR',.28,.225,.2,.1); q.mod('AUTO / BRK',.28,.135,.2,.066); q.mod('',.28,.0,.2,.19); q.mod('ACCU PRESS',.28,-.16,.2,.11);
    q.txt('UP',.345,.066,.0095); q.txt('DOWN',.348,-.064,.0095); q.seg('#e9eeee',[[.345,.055],[.345,-.05]],.0009); q.seg('#e9eeee',[[.34,-.043],[.345,-.053],[.35,-.043]],.001);
    q.txt('ON',-.316,-.142,.007); q.txt('OFF',-.316,-.19,.007); q.txt('MAX 220 KT',.225,.05,.0062); q.txt('EXT 250',.225,.035,.0062); });
  // trapezoid that stays inside the skin
  const g=new T.PlaneGeometry(1,1,24,8),p=g.attributes.position,uv=g.attributes.uv; for(let i=0;i<p.count;i++){ const y=p.getY(i)*ph, hw=Math.min(1.3,xIn(PY+y,2.408-y*.14,.07)), x=p.getX(i)*2*hw; p.setXYZ(i,x,y,0); uv.setXY(i,x/pw+.5,y/ph+.5); } g.computeVertexNormals();
  const pmMat=cm(0xffffff,.66,0,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:0}); add(g,pmMat,main); mats.panelTex=[pmMat];
  mp.box('panel',DK,2.1,.4,.03,0,-.02,-.02);
  const du=(x,y,s,d,label,fn)=>{ const f=s/2+.014; for(const [w,h,a,b] of [[2*f,.016,0,f-.006],[2*f,.016,0,-f+.006],[.016,2*f,f-.006,0],[.016,2*f,-f+.006,0]]) mp.rbox('panel',0x33383b,w,h,.02,x+a,y+b,.008,.005); mp.box('panel',0x050607,s,s,.004,x,y,.001);
    for(const a of [-1,1]) for(const b of [-1,1]) mp.screw(x+a*(f-.006),y+b*(f-.006),.018,.003);
    const m=add(new T.PlaneGeometry(s,s),d.m,main); m.position.set(x,y,.0045); AL.tap(m,label,fn||(()=>play('click'))); if(x<=0)CK.scr[d===D.pfd?'pfd':d===D.nd?'nd':d===D.ew?'ew':'sd']=m; return m; };
  for(const k of [-1,1]){ du(k*.80,.15,.207,D.pfd,'Primary flight display'); du(k*.565,.15,.207,D.nd,'Navigation display: change range',()=>{ ndR=(ndR+1)%5; play('click'); });
    for(const [x,c] of [[.955,0],[.80,.3],[.66,-.4],[.59,.6],[.47,.9]]) mp.knob(k*x,-.042,.001,.0115,.017,0x23272a,c);
    for(let i=0;i<6;i++) mp.cyl('panel',0x15181a,.003,.002,k*1.02+(i%3-1)*.011,.16+(i<3?.006:-.006),.001,Math.PI/2,0,6); mp.rbox('panel',0x54666f,.11,.15,.01,k*1.035,.15,.0,.004); for(let i=0;i<6;i++) for(let j=0;j<5;j++) mp.cyl('panel',0x15181a,.0032,.002,k*1.035+(j-2)*.016,.1+i*.02,.006,Math.PI/2,0,6);
    for(const x of [.44,.93,1.1]) for(const y of [.29,-.09,-.2]) mp.screw(k*x,y,.0005); }
  du(0,.165,.207,D.ew,'Engine and warning display'); du(0,-.072,.207,D.sd,'System display: change page',()=>{ sdSel=(sdSel+1)%(SDP.length+1); play('click'); });
  // standby instrument, clock, triple gauge
  const small=(x,y,w,h,d)=>{ mp.rbox('panel',0x24282a,w+.018,h+.018,.02,x,y,.006,.005); const m=add(new T.PlaneGeometry(w,h),d.m,main); m.position.set(x,y,.0165); for(const a of [-1,1]) for(const b of [-1,1]) mp.screw(x+a*(w/2+.005),y+b*(h/2+.005),.0165,.002); return m; };
  AL.tap(small(-.28,.185,.105,.105,D.isis),'Standby flight display',()=>play('click')); small(-.28,.044,.085,.051,D.clk); for(const [x,c] of [[-.345,0],[-.215,.5]]) mp.knob(x,.03,.001,.0075,.012,0x23272a,c); mp.knob(-.335,.118,.001,.0075,.013,0x23272a,.2);
  // gear lever with wheel-shaped handle
  mp.box('panel',0x101214,.018,.12,.004,.28,-.0,.001); const gb=new Bag(); gb.bar('metal',0xb9c0c2,.0045,[0,0,0],[0,0,.052]); gb.cyl('panel',0xe9ecea,.017,.013,0,0,.062,0,Math.PI/2,22); gb.cyl('panel',0x5b666b,.009,.0145,0,0,.062,0,Math.PI/2,14); gb.build(mats,gearLever); gearLever.position.set(.28,-.05,.002); main.add(gearLever);
  touch(gearLever,M(0,0,.055),.05,.045,.05,'Landing gear lever',()=>{ if(S0.ra>50){ S0.gearLever=S0.gearLever?0:1; } play('gear'); });
  for(const x of [-1,0,1]) korry(mp,mainF,root,.28+x*.052,.212,.001,{w:.032,h:.026,label:'Gear indicator',t:S=>S.gear>.02&&S.gear<.98?['UNLK',RD]:null,b:S=>S.gear>.98?['▽ ▽',GR]:null,tap(){}});
  ['LO','MED','MAX'].forEach((t,i)=>{ korry(mp,mainF,root,.225+i*.052,.124,.001,{w:.03,h:.022,label:'Autobrake '+t,on:i===2,t:null,b:(S,on)=>on?['ON',BL]:null}); });
  korry(mp,mainF,root,-.315,-.066,.001,{label:'Brake fan',w:.03,h:.024,t:()=>null,b:onB}); korry(mp,mainF,root,-.25,-.066,.001,{label:'Terrain on ND',w:.03,h:.024,b:onB}); mp.toggle(-.28,-.17,.001,1);
  // brake accumulator gauge
  for(const x of [-.05,0,.05]){ mp.cyl('panel',0x15181a,.021,.01,.28+x,-.168,.004,Math.PI/2,0,24); mp.add('metal',new T.TorusGeometry(.021,.0022,6,24),0x9ba3a6,M(.28+x,-.168,.009)); mp.box('panel',0xe9eeee,.0016,.017,.001,.28+x+.004,-.163,.0098,0,0,-.6); for(let i=0;i<7;i++){ const a=-2+i*.66; mp.box('panel',i>4?0x3df07a:0xe9eeee,.0014,.005,.0006,.28+x+Math.sin(a)*.0165,-.168+Math.cos(a)*.0165,.0096,0,0,-a); } }
}
/* pull-out tables */
const trays=[]; for(const k of [-1,1]){ const g=new T.Group(),b=new Bag(); b.rbox('panel',0x83949c,.44,.014,.3,0,0,-.13,.006); b.rbox('panel',0x6b7c85,.44,.02,.02,0,0,.02,.006); b.rbox('panel',DK,.12,.012,.012,0,-.0,.032,.004); b.rbox('panel',0x5f7480,.36,.004,.02,0,.009,-.0,.002); b.box('soft',0xf3f1ea,.15,.002,.21,.04,.009,-.13,0,.06); for(let i=0;i<9;i++) b.box('soft',0x8d9598,.11,.0006,.003,.04,.0104,-.21+i*.018,0,.06); const ms=b.build(mats,g); g.position.set(k*.68,PY-.172,2.44); root.add(g); const s={g,v:0,t:0}; trays.push(s); ms.forEach(m=>AL.tap(m,'Folding table',()=>{ s.t=s.t?0:1; play('tray'); })); }

/* ---------------------------------------------------------------- FCU, EFIS and warning lights on the glareshield */
const fcuF=M(0,4.503,2.474,-.1);
{
  const tex=panelTex(1.6,.11,1100,q=>{ q.fill('#23282a',0,0,1.6,.11); const z='#667c88'; q.mod('',0,0,.53,.102,z); q.txt('SPD',-.215,.041,.0072); q.txt('HDG',-.1,.041,.0072); q.txt('ALT',.085,.041,.0072); q.txt('V/S',.205,.041,.0072); q.txt('100    1000',.085,-.044,.0056); q.txt('UP',.24,-.012,.006); q.txt('DN',.24,-.04,.006);
    for(const k of [-1,1]){ q.mod('',k*.40,0,.25,.102,z); const n=k*.40; q.txt('QNH',n-.085,.041,.0065); ['CSTR','WPT','VORD','NDB','ARPT'].forEach((t,i)=>q.txt(t,n-.022+i*.0265,.041,.0052)); q.txt('inHg  hPa',n-.085,-.041,.0052); q.txt('ROSE  NAV  ARC',n+.012,-.0455,.005); q.txt('10 20 40 80',n+.078,-.0455,.005);
      q.mod('',k*.61,0,.15,.075,z); } });
  const g=new T.PlaneGeometry(1.36,.104); const u=g.attributes.uv; for(let i=0;i<4;i++) u.setXY(i,(g.attributes.position.getX(i))/1.6+.5,g.attributes.position.getY(i)/.11+.5); const m=cm(0xffffff,.6,0,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:0}); mats.panelTex.push(m); const f=add(g,m); f.applyMatrix4(fcuF.clone().multiply(M(0,0,.012)));
  const b=new Bag(); b.at(fcuF,()=>{ b.rbox('panel',0x3c474d,.54,.108,.022,0,0,0,.006); for(const k of [-1,1]){ b.rbox('panel',0x3c474d,.262,.108,.022,k*.402,0,0,.006); b.rbox('panel',0x3c474d,.15,.085,.022,k*.608,0,0,.006); }
    b.rbox('panel',0x0b0d0e,.5,.027,.006,0,.022,.013,.003); for(const [x,r] of [[-.215,.3],[-.1,-.5],[.085,.8],[.205,0]]){ b.cyl('metal',0x8d9598,.0165,.004,x,-.021,.014,Math.PI/2,0,28); b.knob(x,-.021,.014,.0135,.024,0x1a1d1f,r); }
    for(const k of [-1,1]){ const n=k*.40; b.rbox('panel',0x0b0d0e,.052,.022,.006,n-.085,.02,.013,.002); b.knob(n-.085,-.018,.013,.0125,.02,0x1a1d1f,.2); b.knob(n+.012,-.02,.013,.0115,.02,0x1a1d1f,-.6); b.knob(n+.078,-.02,.013,.0115,.02,0x1a1d1f,.5); for(const x of [-.255,.255]) b.screw(x*k,.045,.0125); } });
  const Fk=(x,y,o)=>korry(bk,fcuF,root,x,y,.0125,o); const bk=new Bag(), flying=S=>S.ra>100; b.at(fcuF,()=>{ bk.sets=b.sets; bk.m=b.m;
    Fk(-.045,-.022,{label:'LOC',t:()=>['LOC','#cfd6d6'],b:(S,on)=>on?['——',GR]:null}); Fk(-.018,.0+-.004,{label:'Autopilot 1',on:0,t:()=>['AP1','#cfd6d6'],b:(S,on)=>on||(flying(S)&&S.phase!=='flare'&&S.phase!=='rotate')?['——',GR]:null}); Fk(.012,-.004,{label:'Autopilot 2',t:()=>['AP2','#cfd6d6'],b:(S,on)=>on?['——',GR]:null});
    Fk(-.003,-.032,{label:'Autothrust',w:.024,t:()=>['A/THR','#cfd6d6'],b:S=>S.thr[0]>.3?['——',GR]:null}); Fk(.145,-.022,{label:'Expedite',t:()=>['EXPED','#cfd6d6'],b:(S,on)=>on?['——',GR]:null}); Fk(.245,.02,{w:.018,h:.016,label:'Approach',t:()=>['APPR','#cfd6d6'],b:S=>/approach|flare/.test(S.phase)?['——',GR]:null});
    for(const k of [-1,1]){ const n=k*.40; for(let i=0;i<5;i++) Fk(n-.022+i*.0265,.0255,{w:.0165,h:.013,label:'Navigation display option',b:(S,on)=>on?['——',GR]:null}); Fk(n-.045,-.004,{w:.018,h:.015,label:'Flight director',on:1,t:()=>['FD','#cfd6d6'],b:(S,on)=>on?['——',GR]:null}); Fk(n-.045,-.028,{w:.018,h:.015,label:'Landing system',t:()=>['LS','#cfd6d6'],b:(S,on)=>on?['——',GR]:null});
      Fk(k*.58,.0,{w:.036,h:.036,label:'Master warning',t:S=>S.phase==='fire'?['MASTER',RD]:null,b:S=>K.test?['WARN',RD]:null,tap(){K.test=0;}}); Fk(k*.633,.0,{w:.036,h:.036,label:'Master caution',t:S=>null,b:S=>K.test?['CAUT',AMB]:null,tap(){K.test=0;}}); } });
  b.build(mats,root);
  const fw=add(new T.PlaneGeometry(.49,.023),D.fcu.m); fw.applyMatrix4(fcuF.clone().multiply(M(0,.022,.0165))); for(const k of [-1,1]){ const q=add(new T.PlaneGeometry(.047,.0176),D.baro.m); q.applyMatrix4(fcuF.clone().multiply(M(k*.4-.085,.02,.0165))); }
  for(const [x,l] of [[-.215,'Speed selector'],[-.1,'Heading selector'],[.085,'Altitude selector'],[.205,'Vertical speed selector']]) touch(root,fcuF.clone().multiply(M(x,-.02,.03)),.034,.034,.03,l,()=>{ bump[l[0]]=(bump[l[0]]||0)+1; play('click'); });
}
const bump={}; let ndR=1, sdSel=0; const SDP=['ENG','DOOR','WHEEL','F/CTL','ELEC','CRUISE'];

/* ---------------------------------------------------------------- pedestal */
const kBag=new Bag();
const pedY=s=>AL.lerp(3.995,3.93,(s-2.5)/1.1), pedF=M(0,3.963,3.09,-Math.PI/2+.059);     // local x right, y forward, z up
const ped=new T.Group(); ped.applyMatrix4(pedF); root.add(ped); const pv=s=>3.09-s;       // local y for a station
const levers={};
{
  const pw=.47,ph=1.12, tex=panelTex(pw,ph,1100,q=>{ q.fill('#5f7480',0,0,pw,ph); q.grain(9000,.045);
    for(const k of [-1,1]){ q.mod('RMP '+(k<0?1:2),k*.17,pv(2.86),.115,.105); q.mod('AUDIO',k*.17,pv(3.0),.115,.15); q.mod(k<0?'WX RADAR':'ATC / TCAS',k*.17,pv(3.155),.115,.13);
      for(let i=0;i<6;i++) q.txt(['VHF1','VHF2','VHF3','HF1','INT','CAB'][i],k*.17+(i%3-1)*.034,pv(3.0)+(i<3?.045:-.005),.0055); }
    q.mod('ECAM',0,pv(2.86),.2,.1); q.mod('',0,pv(3.04),.2,.24,'#566a75'); q.mod('ENG',0,pv(3.225),.2,.11);
    q.txt('MASTER 1',-.062,pv(3.262),.0062); q.txt('MASTER 2',.062,pv(3.262),.0062); q.txt('MODE',0,pv(3.19),.0062); q.txt('CRANK',-.026,pv(3.205),.0054); q.txt('NORM',0,pv(3.2),.0054); q.txt('IGN START',.03,pv(3.205),.0054); q.txt('ON',-.085,pv(3.215),.0062); q.txt('OFF',-.085,pv(3.245),.0062); q.txt('ON',.085,pv(3.215),.0062); q.txt('OFF',.085,pv(3.245),.0062);
    q.mod('SPEED BRAKE',-.15,pv(3.38),.15,.24); q.mod('FLAPS',.15,pv(3.38),.15,.24); q.mod('RUD TRIM',0,pv(3.335),.13,.12); q.mod('PARKING BRK',0,pv(3.46),.13,.11); q.mod('COCKPIT DOOR',-.15,pv(3.575),.15,.11); q.mod('PRINTER',.08,pv(3.575),.28,.11);
    ['RET','','1/2','','FULL'].forEach((t,i)=>{ if(t) q.txt(t,-.098,pv(3.31+i*.035),.0066); q.seg('#e9eeee',[[-.118,pv(3.31+i*.035)],[-.11,pv(3.31+i*.035)]],.0009); }); ['0','1','2','3','FULL'].forEach((t,i)=>{ q.txt(t,.206,pv(3.31+i*.035),.0085); q.seg('#e9eeee',[[.182,pv(3.31+i*.035)],[.192,pv(3.31+i*.035)]],.0009); });
    q.txt('ON',.036,pv(3.44),.0065); q.txt('OFF',-.036,pv(3.44),.0065); });
  const m=cm(0xffffff,.66,0,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:0}); mats.panelTex.push(m); add(new T.PlaneGeometry(pw,ph),m,ped).position.z=.001;
  const b=new Bag(); // body
  st.box('panel',0x52646e,.46,.46,1.1,0,3.705,3.09,.059); st.rbox('panel',0x3c474d,.485,.02,1.13,0,3.953,3.09,.008,.059);
  for(const k of [-1,1]) st.box('panel',0x435059,.004,.3,.9,k*.237,3.68,3.12);
  // MCDUs, tilted towards the pilots
  for(const k of [-1,1]) b.at(M(k*.122,pv(2.645),.012,.42),()=>{ b.rbox('panel',0x4b5b64,.205,.262,.05,0,0,-.012,.008); b.rbox('panel',0x1b1f21,.142,.112,.006,0,.062,.0135,.003); for(const s of [-1,1]) for(let i=0;i<6;i++) b.rbox('panel',0x23272a,.013,.009,.006,s*.084,.1-i*.0165,.015,.002);
      for(let r=0;r<2;r++) for(let i=0;i<6;i++) b.rbox('panel',0x23272a,.021,.011,.005,-.075+i*.0265,-.013-r*.0155,.015,.002); for(let r=0;r<5;r++) for(let i=0;i<5;i++) b.rbox('panel',0x23272a,.0125,.0105,.005,.0-.0+i*.0185,-.05-r*.0148,.015,.002); for(let r=0;r<4;r++) for(let i=0;i<3;i++) b.cyl('panel',0x23272a,.006,.005,-.08+i*.021,-.063-r*.0162,.0155,Math.PI/2,0,12);
      for(const a of [-1,1]) for(const c of [-1,1]) b.screw(a*.095,c*.122,.0135,.003); });
  for(const k of [-1,1]){ const f=pedF.clone().multiply(M(k*.122,pv(2.645),.012,.42)); const s=add(new T.PlaneGeometry(.132,.104),D.mcdu.m); s.applyMatrix4(f.clone().multiply(M(0,.062,.0172))); AL.tap(s,'Flight management computer',()=>play('click')); }
  // ECAM control panel, radios, audio panels
  ['ENG','BLEED','PRESS','ELEC','HYD','FUEL','APU','COND','DOOR','WHEEL','F/CTL','ALL'].forEach((t,i)=>korry(b,pedF,root,-.07+(i%6)*.028,pv(2.852)-Math.floor(i/6)*.0245,.001,{w:.022,h:.016,label:'ECAM page '+t,t:()=>[t,'#cfd6d6'],b:()=>SDP[sdSel-1]===t?['——',GR]:null,tap(){ const j=SDP.indexOf(t); sdSel=j<0?0:j+1; }}));
  for(const k of [-1,1]){ const x=k*.17; for(const q of [-1,1]) b.rbox('panel',0x0b0d0e,.044,.018,.005,x+q*.025,pv(2.835),.002,.002); b.knob(x+.034,pv(2.885),.001,.011,.018,0x23272a,.3); b.knob(x+.034,pv(2.885),.018,.007,.012,0x3a4044,.9); for(let i=0;i<5;i++) korry(b,pedF,root,x-.044+(i%3)*.021,pv(2.873)-Math.floor(i/3)*.019,.001,{w:.015,h:.012,label:'Radio select',on:i===0,b:(S,on)=>on?['——',GR]:null});
    for(let i=0;i<6;i++){ b.knob(x+(i%3-1)*.034,pv(3.0)+(i<3?.028:-.022),.001,.0085,.013,0x23272a,i*.7-1.5); } for(let i=0;i<4;i++) korry(b,pedF,root,x-.039+i*.026,pv(3.058),.001,{w:.019,h:.012,label:'Transmit select',b:(S,on)=>on?['——',GR]:null});
    b.knob(x-.03,pv(3.145),.001,.011,.016,0x23272a,-.5); b.knob(x+.03,pv(3.145),.001,.011,.016,0x23272a,.8); b.toggle(x,pv(3.19),.001,k); b.toggle(x+.03,pv(3.19),.001,-k); }
  // thrust quadrant with trim wheels
  for(const k of [-1,1]){ b.box('panel',0x0c0e0f,.017,.17,.003,k*.024,pv(3.03),.001); b.box('panel',0x0c0e0f,.02,.2,.004,k*.079,pv(3.04),.001); }
  b.rbox('panel',0x3c474d,.1,.19,.012,0,pv(3.03),.004,.004);
  const q2=panelTex(.1,.19,1600,q=>{ q.fill('#46555e',0,0,.1,.19); for(const k of [-1,1]){ q.fill('#0b0d0e',k*.024,0,.012,.18,.003); [['TO GA',.075],['FLX MCT',.045],['CL',.012],['0',-.036],['R FULL',-.078]].forEach(([t,y])=>{ q.txt(t,0,y,.0062); q.seg('#e9eeee',[[k*.036,y],[k*.044,y]],.0009); }); } }); const qm=cm(0xffffff,.6,0,{map:q2,emissiveMap:q2,emissive:0xffffff,emissiveIntensity:0}); mats.panelTex.push(qm); add(new T.PlaneGeometry(.098,.186),qm,ped).position.set(0,pv(3.03),.0105);
  // printer, door panel, rudder trim
  b.rbox('panel',0x4a5a63,.2,.075,.012,.09,pv(3.58),.004,.004); b.box('panel',0x0c0e0f,.15,.008,.004,.09,pv(3.565),.01); b.box('soft',0xf3f1ea,.13,.03,.001,.09,pv(3.545),.018,.7); korry(b,pedF,root,-.17,pv(3.58),.001,{label:'Cockpit door lock',t:()=>null,b:S=>door.t?['OPEN',AMB]:null,tap(){ door.t=door.t?0:1; }}); b.toggle(-.125,pv(3.58),.001,1); b.knob(0,pv(3.345),.001,.014,.02,0x23272a,0); b.rbox('panel',0x0b0d0e,.05,.016,.005,0,pv(3.305),.002,.002);
  for(const k of [-1,1]) for(const s of [2.79,3.09,3.25,3.52,3.62]) b.screw(k*.226,pv(s),.001,.003);
  b.build(mats,ped);
  // gaiters for flap and speedbrake levers
  for(const x of [-.15,.15]) { const g=new Bag(); g.box('panel',0x0c0e0f,.014,.165,.003,x,pv(3.38),.001); g.build(mats,ped); }
  const lev=(name,x,s,fn,label,tap)=>{ const g=new T.Group(); g.position.set(x,pv(s),-.12); ped.add(g); const q=new Bag(); fn(q); q.build(mats,g).forEach(m=>AL.tap(m,label,tap)); levers[name]=g; return g; };
  const thrTap=()=>play('click'); for(const k of [-1,1]) lev('t'+(k<0?0:1),k*.024,3.03,q=>{ q.box('metal',0xaab1b3,.008,.022,.15,0,0,.13); q.rbox('panel',0xd8dbd8,.03,.03,.034,k*.003,0,.222,.009,0,0,0,2); q.rbox('panel',0xd8dbd8,.036,.022,.02,k*.003,.0,.24,.008,0,0,0,2); q.box('panel',0x3a4044,.012,.012,.03,0,.026,.2,.3); q.cyl('panel',0xc92a22,.004,.004,k*.019,0,.224,0,Math.PI/2,10); },'Thrust lever '+(k<0?1:2),thrTap);
  for(const k of [-1,1]) lev('w'+k,k*.079,3.04,q=>{ q.cyl('panel',0x23272a,.155,.013,0,0,0,0,Math.PI/2,48); for(let i=0;i<48;i++){ const a=i*TAU/48; q.box('panel',i%8?0x3a4044:0xe9eeee,.0136,i%8?.004:.008,.003,0,Math.sin(a)*.1545,Math.cos(a)*.1545,-a); } },'Pitch trim wheel',()=>{ trim+=.6; play('click'); });
  lev('flap',.15,3.38,q=>{ q.box('metal',0xaab1b3,.008,.018,.1,0,0,.12); q.rbox('panel',0xe4e7e4,.052,.02,.022,0,0,.182,.007,0,0,0,2); q.rbox('panel',0xe4e7e4,.02,.016,.03,0,0,.168,.005); },'Flap lever',()=>{ S0.flapLever=(S0.flapLever+1)%5; play('latch'); });
  lev('spd',-.15,3.38,q=>{ q.box('metal',0xaab1b3,.008,.018,.1,0,0,.12); q.rbox('panel',0xe4e7e4,.04,.018,.024,0,0,.178,.006,0,0,0,2); q.rbox('panel',0x3a4044,.014,.02,.02,0,0,.19,.004); },'Speed brake lever: arm',()=>{ if(S0.spoiler<.05) S0.spoilerArmed=S0.spoilerArmed?0:1; play('latch'); });
  const pk=lev('park',0,3.465,q=>{ q.cyl('panel',0x23272a,.02,.014,0,0,.128,Math.PI/2,0,24); q.rbox('panel',0xe4e7e4,.012,.046,.016,0,0,.142,.005); },'Parking brake',()=>{ S0.parkBrake=S0.parkBrake?0:1; play('latch'); });
  for(const k of [-1,1]){ const i=k<0?0:1; const g=new T.Group(); g.position.set(k*.062,pv(3.23),.002); ped.add(g); const q=new Bag(); q.bar('metal',0xb9c0c2,.0038,[0,0,0],[0,0,.024]); q.rbox('metal',0xd8dbd8,.013,.009,.014,0,0,.028,.003); q.build(mats,g).forEach(m=>AL.tap(m,'Engine master switch '+(i+1),()=>{ if(CK.master){CK.master(i);play('latch');return;} S0.engMaster[i]=S0.engMaster[i]?0:1; play('latch'); }));CK.tap['master '+(i+1)]=g; levers['m'+i]=g; const gu=new Bag(); for(const s of [-1,1]) gu.box('panel',0xc9423a,.003,.034,.022,k*.062+s*.014,pv(3.23),.011); gu.build(mats,ped);
    korry(kBag,pedF,root,k*.062,pv(3.283),.001,{w:.026,h:.014,label:'Engine '+(i+1)+' status',t:()=>K.test?['FIRE',RD]:null,b:()=>null,tap(){}}); }
  { const g=new T.Group(); g.position.set(0,pv(3.232),.001); ped.add(g); const q=new Bag(); q.knob(0,0,0,.0145,.02,0x23272a,0); q.rbox('panel',0x3a4044,.007,.03,.01,0,0,.022,.002); q.build(mats,g).forEach(m=>AL.tap(m,'Engine mode selector',()=>{ S0.engMode=S0.engMode?0:1; play('click'); if(CK.pressed)CK.pressed('mode'); })); levers.mode=g; CK.tap.mode=g; }
}
let trim=0;

/* ---------------------------------------------------------------- overhead panel */
const ovL=1.0, ovA=Math.atan2(.95,.345), ovF=M(0,5.285,3.41,ovA);   // local x right, y aft and up, z towards the pilots
{
  const W=.86, b=new Bag(), lb=[]; const mods=[], text=[]; const mod=(t,x,y,w,h)=>mods.push([t,x,y,w,h]);
  const irK=[]; levers.ir=irK;
  const KB=(x,y,label,o={})=>{ text.push([label,x,y+.0165]); korry(b,ovF,root,x,y,.001,{label,...o}); };
  const row=(names,x,y,dx,f=()=>({}))=>names.forEach((n,i)=>KB(x+i*dx,y,n,f(n,i)));
  const fault=(S,on)=>on?['FAULT',AMB]:null, gen=i=>({t:S=>S.n2[i]<50?['FAULT',AMB]:null,b:offB}), pk=i=>({t:S=>null,b:offB}), pump=i=>({t:null,b:offB});
  // centre column, bottom (front) to top (aft)
  mod('EXT LT',-.125,-.445,.25,.085); mod('APU',.045,-.445,.08,.085); mod('SIGNS',.19,-.445,.2,.085);
  mod('ANTI ICE',-.09,-.352,.32,.085); mod('CABIN PRESS',.18,-.352,.21,.085);
  mod('AIR COND',0,-.235,.5,.135); mod('ELEC',0,-.08,.5,.16); mod('FUEL',0,.055,.5,.095); mod('HYD',0,.15,.5,.08); mod('FIRE',0,.26,.5,.125); mod('RESET / ADIRS SWITCHING',0,.405,.5,.14);
  // side columns
  mod('WIPER',-.34,-.445,.16,.085); mod('CALLS',-.34,-.352,.16,.085); mod('OXYGEN',-.34,-.265,.16,.075); mod('RCDR',-.34,-.18,.16,.08); mod('GPWS',-.34,-.095,.16,.075); mod('EMER ELEC PWR',-.34,.0,.16,.1); mod('EVAC',-.34,.1,.16,.085); mod('FLT CTL',-.34,.19,.16,.08); mod('ADIRS',-.34,.35,.16,.225);
  mod('WIPER',.34,-.445,.16,.085); mod('INT LT',.34,-.35,.16,.09); mod('CARGO HEAT',.34,-.255,.16,.085); mod('CARGO SMOKE',.34,-.16,.16,.09); mod('VENTILATION',.34,-.06,.16,.09); mod('ENG MAN START',.34,.035,.16,.085); mod('FLT CTL',.34,.13,.16,.09); mod('VOICE RCDR',.34,.225,.16,.085); mod('AUDIO 3 / RMP 3',.34,.365,.16,.18);
  const sw=(x,y,label,key,fn)=>{ text.push([label,x,y+.023]); const g=new T.Group(); g.position.set(x,y,.001); const q=new Bag(); q.toggle(0,0,0,1,0xe4e7e4); q.build(mats,g); ov.add(g); lb.push([g,key]); CK.reg('tap','sw '+label,touch(ov,M(x,y,.012),.022,.036,.024,label+' lights',()=>{ fn(S0); play('click'); if(CK.pressed)CK.pressed('sw '+label); })); };
  const ov=new T.Group(); ov.applyMatrix4(ovF); root.add(ov);
  sw(-.225,-.452,'STROBE',S=>S.strobe,S=>S.strobe=S.strobe?0:1); sw(-.185,-.452,'BEACON',S=>S.beacon,S=>S.beacon=S.beacon?0:1); sw(-.145,-.452,'NAV',S=>S.nav,S=>S.nav=S.nav?0:1); sw(-.095,-.452,'LAND',S=>S.landing,S=>S.landing=S.landing?0:1); sw(-.055,-.452,'TAXI',S=>S.taxi,S=>S.taxi=S.taxi?0:1); sw(-.025,-.452,'RWY',S=>S.taxi,S=>S.taxi=S.taxi?0:1);
  KB(.027,-.452,'MASTER',{t:null,b:S=>(CK.on?CK.apuM:S.apu>.02)?['ON',BL]:null,tap(S){if(CK.on)CK.apuM=CK.apuM?0:1;else S.apu=S.apu>.02?0:1;}}); KB(.063,-.452,'START',{t:S=>S.apu>.95?['AVAIL',GR]:null,b:S=>(CK.on?CK.apuS&&S.apu<.95:S.apu>.02&&S.apu<.95)?['ON',BL]:null,tap(){if(CK.on&&CK.apuM&&CK.power)CK.apuS=1;}});
  sw(.115,-.452,'SEATBELT',S=>S.seatbelt,S=>{S.seatbelt=S.seatbelt?0:1; play('chime');}); sw(.155,-.452,'NO SMKG',()=>1,()=>{}); sw(.195,-.452,'EMER EXIT',()=>1,()=>{}); sw(.255,-.452,'CABIN',S=>S.cabin,S=>S.cabin=((S.cabin|0)+1)%3);
  row(['WING','ENG 1','ENG 2'],-.2,-.36,.045,()=>({b:onB})); row(['PROBE','L WSHLD','R WSHLD'],-.04,-.36,.04,()=>({b:onB})); KB(.27,-.36,'DITCHING',{b:onB}); KB(.232,-.36,'MODE SEL',{t:fault}); 
  row(['PACK 1','ENG1 BLEED','APU BLEED','ENG2 BLEED','PACK 2'],-.17,-.258,.085,(n,i)=>i===2?{t:null,b:S=>S.apuBleed>.05?['ON',BL]:null,tap(S){if(CK.on&&S.apu<.95)return;S.apuBleed=S.apuBleed>.05?0:1;}}:pk(i)); KB(.0,-.292,'RAM AIR',{b:onB}); KB(-.225,-.292,'HOT AIR',pump());
  row(['BAT 1','BAT 2','AC ESS','BUS TIE','GALY & CAB'],-.17,-.035,.085,()=>({b:offB})); row(['IDG 1','GEN 1','APU GEN','GEN 2','IDG 2'],-.17,-.083,.085,(n,i)=>i===1?gen(0):i===3?gen(1):{b:offB}); row(['COMMERC','EXT PWR'],-.09,-.128,.09,(n,i)=>i?{t:S=>CK.on?(CK.extAvail&&!CK.ext?['AVAIL',GR]:null):S.phase==='gate'&&S.apu<.9?['AVAIL',GR]:null,b:S=>CK.on&&CK.ext?['ON',BL]:null,tap(){if(CK.on&&CK.extAvail)CK.ext=CK.ext?0:1;}}:{b:offB});
  row(['L TK 1','L TK 2','CTR 1','MODE','CTR 2','R TK 1','R TK 2'],-.195,.043,.065,pump); row(['ENG 1','RAT','ELEC B','PTU','ELEC Y','ENG 2'],-.2,.137,.08,(n,i)=>i===0||i===5?{t:S=>S.n2[i?1:0]<50?['FAULT',AMB]:null,b:offB}:{b:i===4?onB:offB});
  row(['ON ALTN','ON BYP','DMC'],-.18,.39,.08,()=>({b:onB})); row(['ATT HDG','AIR DATA','ECAM/ND'],.05,.39,.075,()=>({b:onB}));
  // left column
  KB(-.29,-.36,'EMER',{b:onB}); row(['MECH','FWD','AFT'],-.4,-.36,.036,()=>({b:onB})); row(['MASK MAN','CREW SUP'],-.37,-.275,.055,()=>({b:offB})); row(['GND CTL','CVR TEST'],-.37,-.188,.055,()=>({b:onB})); row(['TERR','SYS','G/S','FLAP'],-.398,-.103,.0385,()=>({b:offB})); KB(-.37,-.01,'RAT & EMER',{t:fault}); KB(-.31,-.01,'GEN 1 LINE',{b:offB}); KB(-.38,.09,'COMMAND',{b:(S,on)=>on?['EVAC',RD]:null}); KB(-.32,.09,'HORN OFF',{}); row(['ELAC 1','SEC 1','FAC 1'],-.39,.18,.05,()=>({b:offB}));
  row(['IR 1','IR 3','IR 2'],-.39,.4,.05,(n,i)=>({t:fault,b:S=>CK.on?(CK.irSel[i]&&CK.ir[i]<1?['ALIGN',WH]:null):S.phase==='gate'&&S.elapsed<4?['ALIGN',WH]:null})); row(['ADR 1','ADR 3','ADR 2'],-.39,.285,.05,()=>({b:offB}));
  // right column
  row(['AFT ISOL','HOT AIR'],.31,-.265,.06,()=>({b:offB})); row(['DISCH 1','TEST','DISCH 2'],.29,-.172,.05,()=>({t:null,b:null})); row(['BLOWER','EXTRACT','CAB FANS'],.29,-.07,.05,()=>({b:offB})); row(['ENG 1','ENG 2'],.31,.027,.06,()=>({b:onB})); row(['ELAC 2','SEC 2','SEC 3','FAC 2'],.283,.118,.0385,()=>({b:offB})); row(['ERASE','TEST'],.31,.215,.06);
  const tex=panelTex(W,ovL,1150,q=>{ q.fill('#4e616c',0,0,W,ovL); q.grain(20000,.04); for(const a of mods) q.mod(...a);
    for(const [t,x,y] of text) q.txt(t,x,y,.0068,'#f4f8f8');
    // mimic flow lines
    const G='#7fe0a0'; q.seg('#cfe6e6',[[-.17,-.27],[-.17,-.3],[.17,-.3],[.17,-.27]],.0012); q.seg(G,[[-.085,-.068],[-.085,-.05],[.085,-.05],[.085,-.068]],.0012); q.seg(G,[[0,-.1],[0,-.05]],.0012); q.seg('#cfe6e6',[[-.2,.122],[-.2,.118],[-.04,.118]],.0012); q.seg('#cfe6e6',[[.2,.122],[.2,.118],[.04,.118]],.0012);
    for(const [x,y] of [[-.375,-.455],[.31,-.455],[.31,-.362],[.37,-.362],[-.15,-.208],[0,-.208],[.15,-.208],[.11,-.36],[.16,-.36],[-.39,.342],[-.34,.342],[-.29,.342],[-.165,.445],[-.05,.445],[.1,.445],[.2,.445],[.3,.42],[.35,.42],[.4,.42],[.3,.36],[.35,.36],[.4,.36]]) for(let i=0;i<=6;i++){ const a=(-120+i*40)*Math.PI/180; q.seg('#e9eeee',[[x+Math.sin(a)*.0155,y+Math.cos(a)*.0155],[x+Math.sin(a)*.0185,y+Math.cos(a)*.0185]],.0009); }
    q.txt('FAST  SLOW  OFF',-.375,-.4305,.0052); q.txt('FAST  SLOW  OFF',.31,-.4305,.0052); q.txt('DOME',.31,-.3375,.0055); q.txt('OVHD INTEG',.37,-.3375,.0055); q.txt('COCKPIT',-.15,-.187,.0055); q.txt('FWD CABIN',0,-.187,.0055); q.txt('AFT CABIN',.15,-.187,.0055); q.txt('LDG ELEV',.11,-.336,.0055); q.txt('V/S CTL',.16,-.336,.0055); q.txt('NAV  ATT  OFF',-.34,.367,.0055);
    ['ENG 1','APU','ENG 2'].forEach((t,i)=>{ q.txt(t,-.16+i*.16,.299,.0078); q.fill('#8d1f18',-.16+i*.16,.255,.062,.056,.004); }); q.txt('AGENT 1  AGENT 2',0,.212,.0052); });
  const m=cm(0xffffff,.66,0,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:0}); mats.panelTex.push(m); add(new T.PlaneGeometry(W,ovL),m,ov).position.z=.0008;
  b.rbox('panel',0x42515a,W+.03,ovL+.03,.05,0,0,-.026,.012); for(const k of [-1,1]) b.rbox('soft',0x2c3235,.022,ovL+.03,.06,k*(W/2+.012),0,-.02,.01);
  for(const [x,y] of [[-.375,-.455],[.31,-.455],[.31,-.362],[.37,-.362],[-.15,-.208],[0,-.208],[.15,-.208],[.11,-.36],[.16,-.36],[-.165,.445],[-.05,.445],[.1,.445],[.2,.445],[.3,.42],[.35,.42],[.4,.42],[.3,.36],[.35,.36],[.4,.36]]) b.knob(x,y,.001,.0115,.016,0x23272a,(x*37+y*11)%1.6-.8);
  [-.39,-.34,-.29].forEach((x,i)=>{ const g=new T.Group(); g.position.set(x,.342,.001); const q=new Bag(); q.knob(0,0,0,.0115,.016,0x23272a,0); q.rbox('panel',0xe4e7e4,.0035,.02,.004,0,0,.0175,.001); q.build(mats,g); ov.add(g); irK.push(g); const n='IR knob '+(i+1); CK.reg('tap',n,touch(ov,M(x,.342,.012),.03,.03,.024,'Inertial reference '+(i+1),()=>{ CK.irSel[i]=CK.irSel[i]?0:1; play('latch'); if(CK.pressed)CK.pressed(n); })); });
  // fire handles: guarded red pushbuttons with discharge buttons and test switches
  [-.16,0,.16].forEach((x,i)=>{ korry(b,ovF,root,x,.255,.004,{w:.044,h:.036,label:'Fire pushbutton '+['engine 1','APU','engine 2'][i],t:()=>K.test?['FIRE',RD]:['PUSH','#8b3a34'],b:()=>K.test?['————',RD]:null}); for(const s of [-1,1]) b.box('panel',0xc92a22,.004,.05,.022,x+s*.03,.255,.011); b.box('panel',0xc92a22,.064,.004,.022,x,.282,.011);
    for(const s of [-1,1]) korry(b,ovF,root,x+s*.048,.24,.001,{w:.02,h:.016,label:'Fire agent',t:()=>K.test?['SQUIB',WH]:null,b:(S,on)=>on?['DISCH',AMB]:null}); korry(b,ovF,root,x+.048,.272,.001,{w:.018,h:.015,label:'Fire test',t:()=>['TEST','#cfd6d6'],tap(){ K.test=K.test?0:1; if(K.test) play('chime'); }}); });
  // ADIRS display and keypad, battery volts, landing elevation scale
  b.rbox('panel',0x0b0d0e,.09,.018,.006,-.345,.437,.003,.002); b.box('glow',0x2fae5c,.06,.006,.001,-.352,.437,.0065); for(let i=0;i<2;i++){ b.rbox('panel',0x0b0d0e,.036,.014,.005,-.22+i*.05,-.055,.003,.002); b.box('glow',0x3fbf6c,.02,.006,.001,-.22+i*.05,-.055,.006); }
  for(const x of [-.42,-.255,.255,.42]) for(const y of [-.49,-.3,-.12,.08,.24,.49]) b.screw(x,y,.001,.0032);
  // standby compass hangs at the front edge; reading lights
  b.build(mats,ov); levers.sw=lb;
  st.rbox('panel',0x2c3235,.9,.05,.05,0,5.12,2.93,.02); st.rbox('panel',DK,.075,.07,.07,0,5.075,2.9,.02,0,0,0,2); st.box('panel',0x0b0d0e,.052,.034,.002,0,5.072,2.936); for(let i=0;i<9;i++) st.box('glow',0xc9c39a,.0014,i%2?.006:.011,.001,-.02+i*.005,5.076,2.9375); st.box('glow',0xff9a2e,.0012,.022,.001,0,5.072,2.938);
  for(const k of [-1,1]){ st.cyl('panel',DK,.026,.04,k*.36,5.45,3.98,.4,0,16); st.cyl('glow',0xfff1cf,.02,.003,k*.36,5.43,3.973,.4,0,16); }
  // circuit breaker panel behind
  const cbF=M(0,5.515,4.045,1.2); const cb=new Bag(); cb.at(cbF,()=>{ cb.rbox('panel',0x55666f,.8,.27,.03,0,0,-.016,.006); for(let r=0;r<8;r++) for(let i=0;i<30;i++){ if((i*7+r*5)%17===0) continue; const x=-.38+i*.0262,y=-.115+r*.0325; cb.cyl('metal',0x8d9598,.0062,.003,x,y,.001,Math.PI/2,0,8); cb.cyl('panel',(i+r*3)%29===0?0x2f8f5a:(i*3+r)%23===0?0xd9a51d:0x101214,.0042,.011,x,y,.006,Math.PI/2,0,8); cb.box('panel',0xe9eeee,.011,.0022,.0004,x,y+.0115,.0006); } for(let i=1;i<4;i++) cb.box('panel',0x2c3235,.76,.0014,.001,0,-.131+i*.065,.0005); });
  cb.build(mats,root);
}

/* ---------------------------------------------------------------- moving parts: sticks, tillers, pedals, visors, door */
const sticks=[],pedals=[];
for(const k of [-1,1]){
  const g=new T.Group(); g.position.set(k*.985,4.028,2.97); root.add(g); const b=new Bag(); 
  b.cyl('soft',0x1b1e20,.046,.05,0,.022,0,0,0,20,.45); for(let i=0;i<4;i++) b.add('soft',new T.TorusGeometry(.043-i*.007,.004,6,20),0x24282a,M(0,.008+i*.012,0,Math.PI/2));
  const pr=[[.0,.04],[.014,.04],[.016,.055],[.0195,.075],[.0205,.1],[.019,.125],[.021,.142],[.026,.155],[.0265,.17],[.02,.183],[0,.187]].map(p=>new T.Vector2(...p)); b.add('panel',new T.LatheGeometry(pr,22),0x2a2e31,M(0,0,.0,-.14,0,0,1,1,1.12));
  for(let i=0;i<4;i++) b.rbox('panel',0x212527,.034,.012,.016,0,.082+i*.0165,-.03-i*.002,.005); b.cyl('panel',0xc92a22,.0065,.006,k*-.006,.186,-.026,-.1,0,14); b.rbox('panel',0x3a4044,.012,.026,.012,0,.15,-.05,.004,-.2);
  b.build(mats,g).forEach(m=>AL.tap(m,'Sidestick',()=>play('click'))); sticks.push(g);
  const t=new T.Group(); t.position.set(k*1.0,4.028,2.71); root.add(t); const q=new Bag(); q.cyl('panel',0x23272a,.012,.05,0,.022,0,0,0,12); q.cyl('panel',0x2f3538,.045,.014,0,.05,0,0,0,30); q.cyl('panel',0x23272a,.01,.034,0,.07,-.03,0,0,12); q.box('panel',0xe9eeee,.004,.001,.03,0,.0578,.022); q.build(mats,t).forEach(m=>AL.tap(m,'Nose wheel steering tiller',()=>play('click'))); levers['till'+k]=t;
  // pedals
  for(const j of [-1,1]){ const p=new T.Group(); p.position.set(k*.53+j*.1,FL+.34,2.2); root.add(p); const b=new Bag(); b.bar('metal',0x9ba3a6,.012,[0,0,0],[0,-.22,.02]); b.rbox('metal',0x7a8387,.09,.13,.014,0,-.26,.02,.006,-.35); for(let i=0;i<5;i++) b.box('soft',0x1b1e20,.078,.008,.004,0,-.215-i*.022,.0115+i*.0078,-.35); b.rbox('metal',0x5b666b,.09,.012,.07,0,-.325,.065,.004); b.build(mats,p); pedals.push([p,j]); }
  st.rbox('panel',0x3a4044,.34,.04,.06,k*.53,FL+.36,2.18,.01); st.rbox('panel',0x4a5a63,.42,.012,.36,k*.53,FL+.02,2.52,.004,.05);
}
// sun visors fold down on a rail above the front windows
const visors=[]; { const vm=AL.mat(0x2a3a30,.15,0,{transparent:true,opacity:.62,side:T.DoubleSide}); for(const k of [-1,1]){ const g=new T.Group(); g.position.set(k*.53,5.095,2.84); g.rotation.order='YXZ'; g.rotation.y=k*-.12; root.add(g); const b=new Bag(); b.bar('metal',0x9ba3a6,.005,[-.19,0,0],[.19,0,0]); for(const s of [-1,1]) b.bar('metal',0x9ba3a6,.0035,[s*.15,0,0],[s*.15,-.03,0]); b.build(mats,g); const p=add(AL.rbox(.36,.17,.004,.0015,1),vm,g); p.position.y=-.11; const s={g,v:0,t:0}; visors.push(s); const f=()=>{s.t=s.t?0:1;play('click');}; AL.tap(p,'Sun visor',f); } }
const door={v:0,t:0,g:new T.Group()};
{ const g=door.g; g.position.set(.325,FL+.008,4.215); root.add(g); const b=new Bag(); b.rbox('panel',0xb3afa2,.645,1.84,.035,-.325,.925,0,.008); b.rbox('panel',0x9d998d,.5,.7,.008,-.325,1.3,-.019,.004); b.rbox('panel',0x9d998d,.5,.62,.008,-.325,.5,-.019,.004); b.rbox('panel',0xc9c5b7,.5,.7,.008,-.325,1.3,.019,.004); b.rbox('panel',0xc9c5b7,.5,.62,.008,-.325,.5,.019,.004);
  b.cyl('metal',0x4a5257,.012,.05,-.325,1.55,0,Math.PI/2,0,14); for(const s of [-1,1]){ b.rbox('metal',0xb9c0c2,.03,.16,.01,-.6,.95,s*.022,.004); b.rbox('metal',0xd8dbd8,.1,.018,.014,-.565,.98,s*.036,.005); } for(const y of [.25,.95,1.6]) b.cyl('metal',0x9ba3a6,.012,.1,0,y,-.012,0,0,10); b.rbox('panel',0xc92a22,.12,.05,.004,-.325,1.72,-.02,.002);
  b.build(mats,g).forEach(m=>AL.tap(m,'Cockpit door',()=>{ door.t=door.t?0:1; play('door'); })); }

/* ---------------------------------------------------------------- pilot seats, headsets */
{
  const wool=AL.canvas(256,256,(c,w,h)=>{ c.fillStyle='#c4b9a4'; c.fillRect(0,0,w,h); for(let i=0;i<9000;i++){ const v=Math.random(); c.strokeStyle=v<.5?'rgba(140,126,106,.2)':'rgba(240,232,214,.25)'; c.lineWidth=1.6; const x=Math.random()*w,y=Math.random()*h; c.beginPath(); c.arc(x,y,2+Math.random()*3,Math.random()*6,Math.random()*6+2); c.stroke(); } },{repeat:[3,3]});
  mats.wool=cm(0xffffff,1,0,{map:wool,bumpMap:wool,bumpScale:3});
  for(const k of [-1,1]) st.at(M(k*.53,0,3.12),b=>{
    const y=3.93; // cushion
    b.rbox('panel',0x4a5a63,.44,.06,.44,0,y-.09,.02,.02); b.rbox('soft',SEAT,.47,.1,.47,0,y-.03,.0,.045,-.05,0,0,3); b.rbox('wool',0xffffff,.4,.06,.42,0,y+.02,.0,.028,-.05,0,0,2); for(const s of [-1,1]) b.rbox('soft',SEAT,.075,.09,.42,s*.2,y+.012,.01,.035,-.05,0,0,2);
    b.at(M(0,y,.25,.16),()=>{ b.rbox('panel',0x4a5a63,.42,.72,.03,0,.4,.085,.014); b.rbox('soft',SEAT,.46,.72,.09,0,.38,.03,.042,0,0,0,3); b.rbox('wool',0xffffff,.33,.62,.05,0,.38,-.02,.024,0,0,0,2); for(const s of [-1,1]) b.rbox('soft',SEAT,.085,.6,.1,s*.195,.36,-.005,.04,0,0,0,2);
      b.rbox('soft',SEAT,.29,.19,.08,0,.85,.02,.036,0,0,0,3); b.rbox('wool',0xffffff,.24,.15,.04,0,.85,-.024,.018,0,0,0,2); for(const s of [-1,1]) b.bar('metal',0xb9c0c2,.008,[s*.07,.7,.05],[s*.07,.86,.05]);
      for(const s of [-1,1]) b.rbox('soft',0x23282b,.042,.6,.006,s*.085,.42,-.05,.002,0,0,s*.05); b.rbox('panel',0x33383b,.26,.12,.05,0,.28,.12,.01); b.rbox('soft',0x39424a,.3,.22,.02,0,.52,.108,.01); });
    b.rbox('metal',0xc9423a,.06,.06,.024,0,y+.14,.11,.012,.2); for(const s of [-1,1]) b.rbox('soft',0x23282b,.16,.04,.006,s*.12,y+.1,.13,.002,.2,0,s*.35);
    // armrests: the outboard one is the sidestick rest
    for(const s of [-1,1]){ const o=s===k; b.rbox('soft',0x24303a,o?.075:.06,.05,o?.3:.28,s*.262,y+(o?.13:.2),o?.06:.12,.022,o?.06:0,0,0,2); b.bar('metal',0x8d9598,.011,[s*.255,y+(o?.12:.19),.2],[s*.235,y+.02,.29]); }
    b.box('panel',0x3c474d,.2,.32,.24,0,FL+.22,.05); b.rbox('panel',0x3c474d,.34,.04,.4,0,FL+.05,.05,.01); for(const s of [-1,1]){ b.box('metal',0x9ba3a6,.035,.02,.95,s*.15,FL+.015,.12); for(let i=0;i<12;i++) b.box('panel',0x15181a,.012,.002,.02,s*.15,FL+.026,-.3+i*.075); b.bar('metal',0xc9423a,.007,[s*.2,y-.07,-.2],[s*.2,y-.07,-.27]); }
  });
  // headsets hang on the side frames by each pilot
  for(const k of [-1,1]) st.at(M(k*(xIn(4.72,3.92,.09)-.06),4.72,3.93,0,k*.4,k*-.25),b=>{ b.add('panel',new T.TorusGeometry(.075,.007,8,24,Math.PI),0x23272a,M(0,0,0)); b.rbox('soft',0x1b1e20,.05,.016,.02,0,.076,0,.006); for(const s of [-1,1]){ b.cyl('soft',0x1b1e20,.034,.022,s*.068,-.012,0,0,Math.PI/2,20); b.cyl('panel',0x3c474d,.03,.018,s*.086,-.012,0,0,Math.PI/2,20); } b.bar('panel',0x23272a,.003,[-.085,-.02,0],[-.05,-.09,-.06]); b.add('soft',SPH,0x101214,M(-.05,-.09,-.06,0,0,0,.012,.01,.01)); b.add('soft',new T.TubeGeometry(new T.CatmullRomCurve3([[.08,-.04,0],[.07,-.16,.02],[.03,-.28,.0],[.05,-.42,.03]].map(p=>new T.Vector3(...p))),16,.004,5),0x15181a); });
}
st.build(mats,root); mp.build(mats,main); kBag.build(mats,ped);
{ const fm=new T.MeshBasicMaterial({map:K.tex,toneMapped:false}); AL.acMats.push(fm); const m=add(AL.merge(kFaces),fm); m.name='korry'; }

/* ================================================================ display drawing */
const F=(c,px,b=600)=>{ c.font=`${b} ${px}px "DejaVu Sans Mono",Menlo,Consolas,monospace`; }, G_='#23e85f',C_='#35d5ff',Y_='#ffe02e',A_='#ff9a1c',W_='#f4f7f6',M_='#ff5cf0';
const tx=(c,s,x,y,px,col=W_,al='left')=>{ F(c,px); c.fillStyle=col; c.textAlign=al; c.textBaseline='middle'; c.fillText(s,x,y); };
const ln=(c,col,w,...p)=>{ c.strokeStyle=col; c.lineWidth=w; c.beginPath(); p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke(); };
const pad=(n,k)=>String(Math.round(n)).padStart(k,'0'), hd=h=>((h%360)+360)%360;
const airborne=S=>S.ra>5;

const pfd=(S)=>{ const {c}=D.pfd; c.fillStyle='#04060a'; c.fillRect(0,0,512,512); const cx=222,cy=258,R=128,ppd=6.4;
  // attitude
  c.save(); c.beginPath(); c.moveTo(cx-R,cy-R*.72); c.quadraticCurveTo(cx,cy-R*1.28,cx+R,cy-R*.72); c.lineTo(cx+R,cy+R*.72); c.quadraticCurveTo(cx,cy+R*1.28,cx-R,cy+R*.72); c.closePath(); c.clip();
  c.translate(cx,cy); c.rotate(-S.roll*Math.PI/180); c.translate(0,S.pitch*ppd); c.fillStyle='#1c8fe0'; c.fillRect(-400,-700,800,700); c.fillStyle='#8a5426'; c.fillRect(-400,0,800,700); ln(c,W_,3,[-400,0],[400,0]);
  for(let p=-30;p<=30;p+=2.5){ if(!p) continue; const w=p%10===0?44:p%5===0?22:11; ln(c,W_,2.4,[-w,-p*ppd],[w,-p*ppd]); if(p%10===0){ tx(c,Math.abs(p)+'',-w-8,-p*ppd,17,W_,'right'); tx(c,Math.abs(p)+'',w+8,-p*ppd,17,W_,'left'); } }
  c.restore();
  // bank scale
  c.save(); c.translate(cx,cy); for(const a of [-45,-30,-20,-10,10,20,30,45]){ const r=a*Math.PI/180; ln(c,W_,2.4,[Math.sin(r)*(R+8),-Math.cos(r)*(R+8)],[Math.sin(r)*(R+(a%30?16:22)),-Math.cos(r)*(R+(a%30?16:22))]); } c.fillStyle=Y_; c.beginPath(); c.moveTo(0,-R-6); c.lineTo(-10,-R-22); c.lineTo(10,-R-22); c.fill(); c.rotate(-S.roll*Math.PI/180); ln(c,Y_,3,[0,-R-3],[-9,-R+12],[9,-R+12],[0,-R-3]); c.restore();
  // flight director and aeroplane symbol
  if(S.engMaster[0]||airborne(S)){ const fdp=/roll|rotate|climb/.test(S.phase)?15:S.phase==='approach'?3.5:S.pitch,gd=S.guide,o=gd?-gd.y*70:AL.clamp((S.pitch-fdp)*ppd,-90,90),ox=gd?gd.x*60:-AL.clamp(S.roll*2,-50,50); ln(c,G_,4,[cx-62,cy+o],[cx+62,cy+o]); ln(c,G_,4,[cx+ox,cy-62],[cx+ox,cy+62]); }
  for(const s of [-1,1]){ ln(c,'#000',10,[cx+s*92,cy],[cx+s*44,cy],[cx+s*44,cy+14]); ln(c,Y_,5,[cx+s*92,cy],[cx+s*44,cy],[cx+s*44,cy+14]); } c.fillStyle='#000'; c.fillRect(cx-6,cy-6,12,12); c.strokeStyle=Y_; c.lineWidth=3; c.strokeRect(cx-5,cy-5,10,10);
  if(S.ra<2500&&airborne(S)) tx(c,String(S.ra<50?Math.round(S.ra):Math.round(S.ra/10)*10),cx,cy+R*.86,26,S.ra<400?A_:G_,'center');
  // speed tape
  c.save(); c.beginPath(); c.rect(16,cy-140,64,280); c.clip(); c.fillStyle='#3b4450'; c.fillRect(16,cy-140,58,280); const v=Math.max(30,S.ias),pk=3.3; for(let q=30;q<460;q+=10){ const y=cy-(q-v)*pk; if(y<cy-150||y>cy+150) continue; ln(c,W_,2.4,[62,y],[74,y]); if(q%20===0) tx(c,pad(q,3),56,y,19,W_,'right'); } 
  const vls=S.flapLever>2?125:S.flapLever?140:195; if(airborne(S)){ const y=cy-(vls-v)*pk; ln(c,A_,5,[78,y],[78,cy+300]); c.fillStyle='#e02818'; for(let i=0;i<14;i++) c.fillRect(74,cy-(vls-14-v)*pk+i*14,7,7); } c.restore();
  ln(c,W_,2.4,[74,cy-140],[74,cy+140]); c.fillStyle=Y_; c.beginPath(); c.moveTo(74,cy); c.lineTo(92,cy-9); c.lineTo(92,cy+9); c.fill(); ln(c,Y_,4,[16,cy],[34,cy]);
  { const tgt=/approach|flare|landed/.test(S.phase)?137:/climb|clean/.test(S.phase)?250:152,y=AL.clamp(cy-(tgt-v)*pk,cy-150,cy+150); ln(c,/climb|clean/.test(S.phase)?M_:C_,3,[76,y],[94,y-10],[94,y+10],[76,y]); if(y<=cy-150) tx(c,tgt+'',62,cy-154,19,C_,'center'); }
  if(!airborne(S)&&S.engMaster[0]){ const y=cy-(141-v)*pk; if(y>cy-140) { tx(c,'1',90,y,20,C_); } }
  // altitude tape
  c.save(); c.beginPath(); c.rect(372,cy-140,82,280); c.clip(); c.fillStyle='#3b4450'; c.fillRect(372,cy-140,60,280); const al=S.alt,pa=.28; for(let q=Math.floor((al-600)/100)*100;q<al+600;q+=100){ const y=cy-(q-al)*pa; ln(c,W_,2.4,[422,y],[432,y]); if(q%500===0) tx(c,pad(Math.abs(q)/100,3),416,y,18,W_,'right'); } if(S.ra<560){ c.fillStyle='#d92a1c'; c.fillRect(434,cy+S.ra*pa,9,300); } c.restore(); ln(c,W_,2.4,[432,cy-140],[432,cy+140]);
  c.fillStyle='#04060a'; c.fillRect(366,cy-20,84,40); ln(c,Y_,2.6,[366,cy-20],[428,cy-20],[428,cy-28],[456,cy-28],[456,cy+28],[428,cy+28],[428,cy+20],[366,cy+20]); tx(c,String(Math.floor(Math.max(0,al)/100)),426,cy,27,G_,'right'); const r20=Math.max(0,al)%100; for(let i=-1;i<=1;i++){ const b=Math.round(r20/20)+i, yy=cy-(b*20-r20)*1.0; if(Math.abs(yy-cy)<24) tx(c,pad(((b*20)%100+100)%100,2),454,yy,18,G_,'right'); }
  tx(c,/approach|flare|landed/.test(S.phase)?'3000':'5000',444,cy-156,22,C_,'right'); tx(c,'QNH',378,cy+160,19); tx(c,'1013',420,cy+160,19,C_);
  // vertical speed
  c.fillStyle='#3b4450'; c.beginPath(); c.moveTo(468,cy-120); c.lineTo(486,cy-120); c.lineTo(504,cy-60); c.lineTo(504,cy+60); c.lineTo(486,cy+120); c.lineTo(468,cy+120); c.fill(); const vy=z=>-Math.sign(z)*(Math.min(1000,Math.abs(z))*.06+Math.max(0,Math.min(2000,Math.abs(z))-1000)*.03+Math.max(0,Math.min(6000,Math.abs(z))-2000)*.006); for(const z of [-6000,-2000,-1000,-500,500,1000,2000,6000]){ ln(c,W_,2.4,[472,cy+vy(z)],[481,cy+vy(z)]); } ln(c,G_,4,[512,cy+vy(S.vs)*.4],[474,cy+vy(S.vs)]); if(Math.abs(S.vs)>200) tx(c,pad(Math.abs(S.vs)/100,2),492,cy+vy(S.vs)+(S.vs>0?-14:14),17,G_,'center');
  // heading tape
  c.save(); c.beginPath(); c.rect(cx-116,434,232,40); c.clip(); c.fillStyle='#3b4450'; c.fillRect(cx-116,434,232,40); const h=S.hdg; for(let q=Math.floor((h-30)/5)*5;q<h+30;q+=5){ const x=cx+(q-h)*5.6; ln(c,W_,2.4,[x,434],[x,q%10?441:447]); if(q%10===0) tx(c,String(hd(q)/10),x,460,q%30?16:21,W_,'center'); } c.restore(); ln(c,W_,2.4,[cx-116,474],[cx-116,434],[cx+116,434],[cx+116,474]); ln(c,Y_,5,[cx,424],[cx,446]);
  // ILS deviation on approach
  if(/approach|flare/.test(S.phase)){ for(const i of [-2,-1,1,2]){ c.strokeStyle=W_; c.lineWidth=2; c.beginPath(); c.arc(cx+i*36,412,4,0,TAU); c.stroke(); c.beginPath(); c.arc(360,cy+i*36,4,0,TAU); c.stroke(); } const lx=S.guide?AL.clamp(S.guide.ez*1.2,-78,78):0,gy=S.guide?AL.clamp(-S.guide.ey*2.4,-78,78):0; ln(c,M_,3,[cx+lx-11,412],[cx+lx,406],[cx+lx+11,412],[cx+lx,418],[cx+lx-11,412]); ln(c,M_,3,[354,cy+gy],[360,cy+gy-11],[366,cy+gy],[360,cy+gy+11],[354,cy+gy]); tx(c,'IPBY  109.5',18,470,17,M_); }
  // FMA
  const ph=S.phase, t=S.thr[0]; for(const x of [104,206,308,410]) ln(c,'#8d9598',2,[x,8],[x,78]);
  const col=(x,a,b,d)=>{ if(a) tx(c,a[0],x,18,17,a[1],'center'); if(b) tx(c,b[0],x,42,17,b[1],'center'); if(d) tx(c,d[0],x,66,16,d[1],'center'); };
  col(54,t>.9?['MAN TOGA',W_]:t>.6?['MAN FLX',W_]:t>.3?['THR CLB',G_]:airborne(S)?['SPEED',G_]:null, t>.6&&t<=.9?['+52',C_]:null); col(155,/roll|rotate/.test(ph)?['SRS',G_]:/climb|clean/.test(ph)?['CLB',G_]:/approach/.test(ph)?['G/S',G_]:/flare/.test(ph)?['FLARE',G_]:null, ph==='gate'||ph==='taxi'||ph==='lineup'?['CLB',C_]:null); col(257,/roll|rotate/.test(ph)?['RWY',G_]:/climb|clean/.test(ph)?['NAV',G_]:/approach/.test(ph)?['LOC',G_]:/flare|landed/.test(ph)?['ROLL OUT',G_]:null,/taxi|lineup|roll/.test(ph)&&ph!=='landed'?['NAV',C_]:null); if(/approach|flare/.test(ph)) col(359,['CAT 3',W_],['DUAL',W_]); if(airborne(S)) col(462,['AP1',W_],['1 FD 2',W_],['A/THR',W_]); else if(S.engMaster[0]) col(462,null,['1 FD 2',W_],['A/THR',C_]);
  D.pfd.t.needsUpdate=true; };

const nd=(S)=>{ const {c}=D.nd; c.fillStyle='#04060a'; c.fillRect(0,0,512,512); const cx=256,cy=418,R=318,rng=[5,10,20,40,80][ndR];
  const h=S.hdg*Math.PI/180; c.save(); c.beginPath(); c.arc(cx,cy,R+34,-Math.PI*.83,-Math.PI*.17); c.lineTo(512,512); c.lineTo(0,512); c.closePath(); c.clip();
  for(const f of [.25,.5,.75]){ c.setLineDash([10,9]); c.strokeStyle='#cfd8d8'; c.lineWidth=1.8; c.beginPath(); c.arc(cx,cy,R*f,-Math.PI*.9,-Math.PI*.1); c.stroke(); } c.setLineDash([]); ln(c,'#0000',0,[0,0],[0,0]); c.strokeStyle=W_; c.lineWidth=2.6; c.beginPath(); c.arc(cx,cy,R,-Math.PI*.92,-Math.PI*.08); c.stroke();
  for(let a=0;a<360;a+=5){ let d=((a-S.hdg+540)%360)-180; if(Math.abs(d)>66) continue; const r=d*Math.PI/180,L=a%10?8:15; ln(c,W_,2.4,[cx+Math.sin(r)*R,cy-Math.cos(r)*R],[cx+Math.sin(r)*(R+L),cy-Math.cos(r)*(R+L)]); if(a%10===0){ c.save(); c.translate(cx+Math.sin(r)*(R+27),cy-Math.cos(r)*(R+27)); c.rotate(r); tx(c,String(a/10),0,0,a%30?14:20,W_,'center'); c.restore(); } }
  // route, world-fixed: runway 09 heads to +x. nm offsets east/north of the aircraft
  c.beginPath(); c.arc(cx,cy,R,0,TAU); c.clip(); const air=airborne(S), dist=air?(/approach|flare/.test(S.phase)?-S.ra/318:.6+S.ra/900):0, k=R/rng; const at=(e,n)=>{ const x=e-dist,y=n; return [cx+(x*Math.cos(h)-y*Math.sin(h))*k,cy-(x*Math.sin(h)+y*Math.cos(h))*k]; };
  const wp=[['PBY09',0,0],['SKUA',4.2,0],['TERNO',9,3.6],['GANET',17,7],['AUKLE',30,9],['FJORD',52,24]]; ln(c,G_,3,...wp.map(w=>at(w[1],w[2]))); const a=at(-.14,0),b=at(1.24,0); ln(c,W_,2.4,[a[0]-5*Math.sin(Math.PI/2-h+Math.PI/2),a[1]-5],[b[0],b[1]-5]); ln(c,W_,2.4,[a[0],a[1]+5],[b[0],b[1]+5]);
  wp.slice(1).forEach(([n,e,no],i)=>{ const [x,y]=at(e,no); c.strokeStyle=i?G_:W_; c.lineWidth=2.6; c.strokeRect(x-6,y-6,12,12); tx(c,n,x+12,y+15,17,i?G_:W_); }); { const [x,y]=at(12,-3.2); c.strokeStyle=M_; c.beginPath(); c.arc(x,y,7,0,TAU); c.stroke(); tx(c,'PBY',x+12,y,16,M_); }
  c.restore(); c.fillStyle='#04060a'; c.fillRect(0,474,512,38);
  ln(c,Y_,5,[cx,cy-R-16],[cx,cy-R+16]); ln(c,Y_,4.5,[cx,cy-18],[cx,cy+30]); ln(c,Y_,4.5,[cx-24,cy],[cx+24,cy]); ln(c,Y_,4.5,[cx-10,cy+24],[cx+10,cy+24]); tx(c,String(rng/2),cx-R*.5-2,cy+14,16,C_,'center'); tx(c,String(rng),cx-R*.9,cy-70,16,C_,'center');
  tx(c,'GS',12,20,18); tx(c,pad(S.gs,3),42,20,20,G_); tx(c,'TAS',96,20,18); tx(c,pad(S.ias*(1+S.alt/60000),3),138,20,20,G_); tx(c,'270/08',12,44,18,G_); tx(c,'SKUA',418,20,19,W_,'right'); tx(c,'090°',500,20,19,G_,'right'); tx(c,air?Math.max(0,4.2-dist).toFixed(1):'4.2',462,44,19,G_,'right'); tx(c,'NM',500,44,16,C_,'right'); tx(c,'PBY 1',12,494,18,M_); tx(c,'VOR2',500,494,18,W_,'right');
  D.nd.t.needsUpdate=true; };

const gauge=(c,x,y,r,v,max,red,col=G_)=>{ const a0=-Math.PI*1.12,a1=-Math.PI*.02,f=q=>a0+(a1-a0)*AL.clamp(q/max); c.lineWidth=4; c.strokeStyle=W_; c.beginPath(); c.arc(x,y,r,a0,f(red)); c.stroke(); c.strokeStyle='#ff3b2a'; c.lineWidth=6; c.beginPath(); c.arc(x,y,r,f(red),a1); c.stroke(); for(let i=0;i<=max;i+=max/10*2){ const a=f(i); ln(c,W_,2.4,[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a)*(r-9),y+Math.sin(a)*(r-9)]); } const a=f(v); ln(c,col,5,[x+Math.cos(a)*r*.38,y+Math.sin(a)*r*.38],[x+Math.cos(a)*(r+5),y+Math.sin(a)*(r+5)]); };
const ewd=(S)=>{ const {c}=D.ew; c.fillStyle='#04060a'; c.fillRect(0,0,512,512);
  [0,1].forEach(i=>{ const x=i?300:104; gauge(c,x,86,60,S.n1[i],110,101); c.strokeStyle='#8d9598'; c.lineWidth=2; c.strokeRect(x-2,86,76,30); tx(c,S.n1[i].toFixed(1),x+70,102,24,G_,'right'); const a=-Math.PI*1.12+(Math.PI*1.1)*AL.clamp((S.thr[i]*66+19.5)/110); c.strokeStyle=C_; c.lineWidth=3; c.beginPath(); c.arc(x+Math.cos(a)*70,86+Math.sin(a)*70,6,0,TAU); c.stroke(); if(S.rev[i]>.05) { c.fillStyle='#04060a'; c.fillRect(x-32,40,56,28); c.strokeStyle='#8d9598'; c.strokeRect(x-32,40,56,28); tx(c,'REV',x-4,55,22,S.rev[i]>.95?G_:A_,'center'); }
    gauge(c,x,204,44,S.egt[i],1000,900); tx(c,String(Math.round(S.egt[i])),x+52,212,22,G_,'right'); tx(c,S.n2[i].toFixed(1),x+(i?26:20),262,25,G_,'center'); tx(c,String(Math.round(S.ff[i]/20)*20),x+(i?26:20),294,25,G_,'center'); });
  tx(c,'N1',214,70,20,W_,'center'); tx(c,'%',214,92,18,C_,'center'); tx(c,'EGT',214,190,20,W_,'center'); tx(c,'°C',214,212,18,C_,'center'); tx(c,'N2 %',214,262,20,W_,'center'); tx(c,'FF KG/H',214,294,17,W_,'center');
  const t=S.thr[0]; tx(c,t>.9?'TOGA':t>.5||!airborne(S)?'FLX':'CLB',430,34,24,C_,'left'); tx(c,t>.9?'101.0%':t>.5||!airborne(S)?'88.4%':'86.2%',500,62,24,G_,'right'); if(!airborne(S)) tx(c,'52°C',500,90,21,C_,'right'); tx(c,'FOB',374,274,18); tx(c,'6420',474,274,21,G_,'right'); tx(c,'KG',500,274,16,C_,'right');
  // slats and flaps
  { const bx=432,by=172; ln(c,W_,3,[bx-20,by],[bx+8,by-6],[bx+22,by]); const sl=S.slat/27,fl=S.flap/40; c.fillStyle=G_; const p=(x,y)=>{ c.beginPath(); c.moveTo(x-7,y-4); c.lineTo(x+7,y-7); c.lineTo(x+7,y+5); c.lineTo(x-7,y+7); c.fill(); }; p(bx-26-sl*34,by+5+sl*18); p(bx+28+fl*34,by+6+fl*26); for(let i=1;i<4;i++){ c.fillStyle=W_; c.fillRect(bx-28-i*11,by+12+i*6,4,4); c.fillRect(bx+30+i*11,by+13+i*8.5,4,4); } tx(c,'S',bx-62,by-8,18); tx(c,'F',bx+66,by-8,18); const n=['0',S.ra<50&&S.flapLever===1?'1+F':'1','2','3','FULL'][S.flapLever],mv=Math.abs((S._f||0)-S.flap)>.02; S._f=S.flap; if(S.flapLever||S.flap>.5||S.slat>.5) tx(c,n,bx+2,by+44,24,mv?C_:G_,'center'); if(S.slat+S.flap>.5) tx(c,'FLAP',bx+2,by-28,17,W_,'center'); }
  ln(c,'#cfd8d8',2.4,[14,318],[330,318]); ln(c,'#cfd8d8',2.4,[352,326],[352,500]);
  // memos
  const L=[],Rr=[],g=S.gear>.5&&S.ra<800; const pre=/taxi|lineup/.test(S.phase), app=/approach|flare/.test(S.phase);
  if(pre&&S.n2[1]>50){ L.push(['T.O AUTO BRK MAX',G_],['    SIGNS ON',S.seatbelt?G_:C_],['    CABIN READY',G_],['    SPLRS ARM',S.spoilerArmed?G_:C_],['    FLAPS T.O',S.flapLever?G_:C_],['    T.O CONFIG NORMAL',G_]); }
  else if(app){ L.push(['LDG LDG GEAR DN',S.gear>.98?G_:C_],['    SIGNS ON',S.seatbelt?G_:C_],['    CABIN READY',G_],['    SPLRS ARM',S.spoilerArmed||S.spoiler?G_:C_],['    FLAPS '+(S.flapLever===4?'FULL':'CONF 3'),S.flapLever>2?G_:C_]); }
  else { if(S.phase==='gate') L.push(['IR ALIGNED',G_]); if(S.seatbelt) L.push(['SEAT BELTS',G_]); L.push(['NO SMOKING',G_]); if(S.engMode) L.push(['IGNITION',G_]); if(/push|start/.test(S.phase)) L.push(['NW STRG DISC',G_]); }
  if(/roll|rotate/.test(S.phase)&&S.phase!=='landed') Rr.push(['T.O INHIBIT',M_]); if(/flare|landed/.test(S.phase)) Rr.push(['LDG INHIBIT',M_]); if(S.spoilerArmed) Rr.push(['SPOILERS ARM',G_]); if(S.spoiler>.1) Rr.push(['SPEED BRK',S.ra>50?A_:G_]); if(S.parkBrake) Rr.push(['PARK BRK',G_]); if(S.apu>.95) Rr.push([S.apuBleed>.5?'APU BLEED':'APU AVAIL',G_]); if(S.landing) Rr.push(['LDG LT',G_]); if(g&&!pre) Rr.push(['AUTO BRK MAX',G_]); if(K.test){ L.length=0; L.push(['ENG 1 FIRE',RD],['-THR LEVER 1....IDLE',C_],['-ENG MASTER 1.....OFF',C_],['-FIRE PB 1.......PUSH',C_]); }
  L.slice(0,7).forEach((q,i)=>tx(c,q[0],14,342+i*25,20,q[1])); Rr.slice(0,7).forEach((q,i)=>tx(c,q[0],362,342+i*25,18,q[1])); D.ew.t.needsUpdate=true; };

const sdPage=S=>{ if(sdSel) return SDP[sdSel-1]; const n=Math.min(...S.n2),m=S.engMaster[0]||S.engMaster[1]||S.engMode; if(m&&n<57&&!airborne(S)) return 'ENG'; if(S.phase==='gate'||S.phase==='push') return 'DOOR'; if(/roll|rotate/.test(S.phase)&&S.phase!=='landed') return 'ENG'; if(/taxi/.test(S.phase)) return S.elapsed%24<12?'F/CTL':'WHEEL'; if(!airborne(S)||S.gear>.02) return 'WHEEL'; return 'CRUISE'; };
const sdd=(S)=>{ const {c}=D.sd; c.fillStyle='#04060a'; c.fillRect(0,0,512,512); const p=sdPage(S); tx(c,{ENG:'ENGINE',DOOR:'DOOR/OXY','F/CTL':'F/CTL'}[p]||p,16,24,23); ln(c,W_,2.4,[16,38],[130,38]);
  if(p==='ENG'){ [0,1].forEach(i=>{ const x=i?356:156; tx(c,String(Math.round(S.ff[i]*S.elapsed/90000)*10),x,66,22,G_,'center'); gauge(c,x,140,38,11+S.n2[i]*.06,20,20); tx(c,(11+S.n2[i]*.06).toFixed(1),x,160,20,G_,'center'); gauge(c,x,218,38,S.n2[i]*.62,100,100); tx(c,String(Math.round(S.n2[i]*.62)),x,238,20,G_,'center'); tx(c,String(Math.round(15+S.n2[i]*.75)),x,282,22,G_,'center'); tx(c,(S.n1[i]*.011).toFixed(1),x,314,22,G_,'center'); tx(c,(S.n2[i]*.009).toFixed(1),x,344,22,G_,'center'); const open=S.engMaster[i]&&S.n2[i]>.5&&S.n2[i]<50; tx(c,S.engMode&&S.n2[i]>16&&S.n2[i]<50?'A B':'',x,372,20,G_,'center'); c.strokeStyle=open?G_:W_; c.lineWidth=3; c.beginPath(); c.arc(x,414,15,0,TAU); c.stroke(); open?ln(c,G_,4,[x,382],[x,446]):ln(c,W_,4,[x-15,414],[x+15,414]); tx(c,S.apuBleed>.3||S.n2[1-i]>50?'34':'0',x,460,20,G_,'center'); });
    [['F.USED',56],['KG',76,C_],['OIL',122],['QT',142,C_],['PSI',218,C_],['°C',282,C_],['VIB N1',314],['VIB N2',344],['IGN',372],['PSI',460,C_]].forEach(([t,y,k])=>tx(c,t,256,y,18,k||W_,'center')); }
  else if(p==='DOOR'){ const dl=AL.app&&AL.app.ex&&AL.app.ex.doors, o=id=>{ const q=dl&&dl.find(d=>d.id===id); return q?q.open>.02:!dl&&S.phase==='gate'&&/L1|R1|CF|CA/.test(id); }; c.strokeStyle=W_; c.lineWidth=2.6; c.beginPath(); c.moveTo(210,470); c.lineTo(210,120); c.quadraticCurveTo(214,62,256,52); c.quadraticCurveTo(298,62,302,120); c.lineTo(302,470); c.stroke(); for(const [id,y,s,t] of [['L1',112,-1,'CABIN'],['R1',112,1,'CABIN'],['CF',170,1,'CARGO'],['L2',256,-1,'EMER EXIT'],['R2',256,1,'EMER EXIT'],['CA',344,1,'CARGO'],['L4',420,-1,'CABIN'],['R4',420,1,'CABIN']]){ const x=256+s*46,k=o(id); c.fillStyle=k?A_:'#04060a'; c.strokeStyle=k?A_:G_; c.lineWidth=3; c.fillRect(x-9,y-14,18,28); c.strokeRect(x-9,y-14,18,28); if(k){ ln(c,A_,2.4,[x+s*14,y],[x+s*52,y]); tx(c,t,x+s*58,y,18,A_,s>0?'left':'right'); } else if(!/L2|R2/.test(id)) tx(c,'SLIDE',x+s*16,y,16,W_,s>0?'left':'right'); } tx(c,'OXY  1850 PSI',500,24,19,G_,'right'); }
  else if(p==='WHEEL'){ [['NOSE',256,150],['L',110,240],['R',402,240]].forEach(([n,x,y])=>{ const dn=S.gear>.98,tr=S.gear>.02&&!dn; if(S.gear>.02){ c.fillStyle=dn?G_:'#ff3b2a'; for(const q of [-10,10]){ c.beginPath(); c.moveTo(x+q-8,y-12); c.lineTo(x+q+8,y-12); c.lineTo(x+q,y+8); c.fill(); } } const d=tr?22:0; ln(c,tr?A_:G_,4,[x-44,y-26],[x-6,y-26+d]); ln(c,tr?A_:G_,4,[x+44,y-26],[x+6,y-26+d]); }); const t=Math.round(45+(S.phase==='landed'?130:20)+S.gs*.4); [70,150,362,442].forEach((x,i)=>{ c.strokeStyle='#8d9598'; c.lineWidth=2; c.strokeRect(x-26,288,52,84); tx(c,String(t+i*5),x,310,22,G_,'center'); tx(c,String(i+1),x,350,18,W_,'center'); }); tx(c,'°C',256,310,18,C_,'center'); tx(c,'REL',256,350,18,W_,'center'); if(S.parkBrake) tx(c,'PARK BRK',256,410,20,G_,'center'); tx(c,'AUTO BRK MAX',256,440,20,G_,'center'); [-150,-122,-94,-66,-38,38,66,94,122,150].forEach(x=>{ const u=S.spoiler>.1; u?ln(c,G_,4,[256+x,96],[256+x,70],[248+x,80]):ln(c,G_,4,[248+x,96],[264+x,96]); }); }
  else if(p==='F/CTL'){ [-150,-122,-94,-66,-38,38,66,94,122,150].forEach(x=>{ const roll=x*S.stickX>0&&Math.abs(x)>50&&Math.abs(S.stickX)>.2,u=S.spoiler>.1||roll; ln(c,G_,4,[248+x,86],[264+x,86]); if(u) ln(c,G_,4,[256+x,84],[256+x,58],[249+x,68]); }); tx(c,'SPD BRK',256,60,17,W_,'center'); for(const k of [-1,1]){ const x=256+k*200,y=170+S.stickX*k*-34; ln(c,W_,3,[x,130],[x,214]); ln(c,W_,3,[x-8,170],[x+8,170]); c.fillStyle=G_; c.beginPath(); c.moveTo(x-k*2,y); c.lineTo(x-k*18,y-9); c.lineTo(x-k*18,y+9); c.fill(); tx(c,k<0?'L AIL':'R AIL',x-k*44,142,17,W_,'center'); const x2=256+k*130,y2=350-S.stickY*34; ln(c,W_,3,[x2,312],[x2,388]); c.fillStyle=G_; c.beginPath(); c.moveTo(x2-k*2,y2); c.lineTo(x2-k*18,y2-9); c.lineTo(x2-k*18,y2+9); c.fill(); tx(c,k<0?'L ELEV':'R ELEV',x2-k*4,296,17,W_,'center'); } c.strokeStyle=W_; c.lineWidth=3; c.beginPath(); c.arc(256,330,70,Math.PI*.25,Math.PI*.75); c.stroke(); const a=Math.PI/2-S.rudder*.75; ln(c,G_,6,[256,336],[256+Math.cos(a)*74,330+Math.sin(a)*74]); tx(c,'RUD',256,300,18,W_,'center'); tx(c,'PITCH TRIM',240,250,18,W_,'center'); tx(c,'1.2° UP',256,274,20,G_,'center'); }
  else if(p==='ELEC'){ const b=(t,v,x,y,ok=1)=>{ c.strokeStyle='#8d9598'; c.lineWidth=2; c.strokeRect(x-46,y-30,92,60); tx(c,t,x,y-14,18,ok?W_:A_,'center'); tx(c,v,x,y+12,18,ok?G_:A_,'center'); }; b('BAT 1','28 V',150,80); b('BAT 2','28 V',362,80); b('GEN 1',S.n2[0]>50?'115 V':'OFF',90,400,S.n2[0]>50); b('GEN 2',S.n2[1]>50?'115 V':'OFF',422,400,S.n2[1]>50); b('APU',S.apu>.95?'115 V':'OFF',256,400,S.apu>.95||S.n2[0]>50); for(const [t,x,y] of [['DC BUS 1',120,170],['DC BUS 2',392,170],['AC BUS 1',120,290],['AC BUS 2',392,290],['AC ESS',256,290],['DC ESS',256,170]]){ c.fillStyle='#3b4450'; c.fillRect(x-60,y-16,120,32); tx(c,t,x,y,19,G_,'center'); } ln(c,G_,3,[90,370],[90,306]); ln(c,G_,3,[422,370],[422,306]); ln(c,G_,3,[180,290],[196,290]); ln(c,G_,3,[316,290],[332,290]); for(const x of [120,256,392]) ln(c,G_,3,[x,274],[x,186]); }
  else { [['F.USED KG',84,[S.elapsed*1.1,S.elapsed*1.1]],['OIL QT',130,[16.2,16.4]],['VIB N1',176,[.8,.7]]].forEach(([t,y,v])=>{ tx(c,t,256,y,18,W_,'center'); tx(c,v[0].toFixed(y===84?0:1),150,y,22,G_,'center'); tx(c,v[1].toFixed(y===84?0:1),362,y,22,G_,'center'); }); ln(c,'#cfd8d8',2,[20,214],[492,214]); tx(c,'LDG ELEV AUTO',330,250,18); tx(c,'50 FT',470,276,20,G_,'right'); tx(c,'CAB V/S',326,316,17); tx(c,String(Math.round(S.vs*.12/10)*10),470,316,20,G_,'right'); tx(c,'CAB ALT',326,350,17); tx(c,String(Math.round(S.alt*.18/50)*50),470,350,20,G_,'right'); c.strokeStyle=W_; c.beginPath(); c.moveTo(30,390); c.quadraticCurveTo(60,300,130,300); c.lineTo(310,300); c.lineTo(310,390); c.stroke(); [['CKPT',90],['FWD',170],['AFT',256]].forEach(([t,x],i)=>{ tx(c,t,x,326,16,W_,'center'); tx(c,String(22+i%2),x,358,22,G_,'center'); }); }
  ln(c,W_,2.4,[0,476],[512,476]); tx(c,'TAT +15°C',10,494,18,G_); const mn=Math.floor(S.elapsed/60)+14; tx(c,'09 H '+pad(mn%60,2),256,494,19,G_,'center'); tx(c,'GW 64 200 KG',502,494,17,G_,'right'); D.sd.t.needsUpdate=true; };

const small=(S)=>{ // FCU, standby, clock, baro
  let {c}=D.fcu; c.fillStyle='#0a0c0d'; c.fillRect(0,0,1024,96); const o='#ffb648', n=(t,x,px=56)=>tx(c,t,x,52,px,o,'center'); const app=/approach|flare|landed/.test(S.phase), b=l=>(bump[l]||0);
  n(pad(app?137+b('S'):250+b('S'),3),75); n('•',150,34); n(pad(hd(90+b('H')*5),3),310); n('•',384,34); n(pad((app?3000:5000)+b('A')*100,5),690,56); n(b('V')?(b('V')>0?'+':'')+pad(b('V')*500,4):'-----',930,50); tx(c,'SPD',20,14,15,o); tx(c,'HDG',255,14,15,o); tx(c,'LAT',400,14,15,o); tx(c,'ALT',620,14,15,o); tx(c,'LVL/CH',770,14,15,o); tx(c,'V/S',880,14,15,o); D.fcu.t.needsUpdate=true;
  c=D.isis.c; c.fillStyle='#04060a'; c.fillRect(0,0,192,192); c.save(); c.beginPath(); c.rect(40,28,104,136); c.clip(); c.translate(92,96); c.rotate(-S.roll*Math.PI/180); c.translate(0,S.pitch*3); c.fillStyle='#1c8fe0'; c.fillRect(-150,-250,300,250); c.fillStyle='#8a5426'; c.fillRect(-150,0,300,250); ln(c,W_,2,[-150,0],[150,0]); for(const p of [-20,-10,10,20]) ln(c,W_,2,[-16,-p*3],[16,-p*3]); c.restore(); ln(c,Y_,4,[56,96],[78,96],[78,102]); ln(c,Y_,4,[128,96],[106,96],[106,102]); c.fillStyle='#10151a'; c.fillRect(0,28,38,136); c.fillRect(146,28,46,136); tx(c,pad(Math.max(30,S.ias),3),35,96,17,G_,'right'); tx(c,String(Math.round(S.alt/20)*20),190,96,16,G_,'right'); ln(c,W_,2,[38,28],[38,164]); ln(c,W_,2,[146,28],[146,164]); tx(c,'1013',96,180,16,C_,'center'); D.isis.t.needsUpdate=true;
  c=D.clk.c; c.fillStyle='#0a0c0d'; c.fillRect(0,0,160,96); const e=Math.floor(S.elapsed); tx(c,'09:'+pad((14+Math.floor(e/60))%60,2)+':'+pad(e%60,2),80,30,28,'#e8efe6','center'); tx(c,'ET '+pad(Math.floor(e/3600),2)+':'+pad(Math.floor(e/60)%60,2),80,70,24,'#e8efe6','center'); D.clk.t.needsUpdate=true;
};
{ const c=D.baro.c; c.fillStyle='#0a0c0d'; c.fillRect(0,0,128,48); tx(c,'1013',64,26,38,'#ffb648','center'); D.baro.t.needsUpdate=true; }
/* a screen without power, warming up, or without a position */
const blank=d=>{ const {c,w,h}=d; c.fillStyle='#020304'; c.fillRect(0,0,w,h); if(CK.power===2&&w===512){ if(CK.up>.5&&CK.up<.75){c.fillStyle='#dfe8e8';c.fillRect(0,0,w,h);} else if(CK.up>1.1){ tx(c,'SELF TEST IN PROGRESS',256,240,24,G_,'center'); tx(c,'(MAX 40 SECONDS)',256,274,20,G_,'center'); } } d.t.needsUpdate=true; };
const noIR=(d,l)=>{ const {c}=d; c.fillStyle='#04060a'; c.fillRect(0,96,512,416); if(l.length>1){ tx(c,l[0],222,258,34,'#ff3b2a','center'); tx(c,l[1],44,258,22,'#ff3b2a','center'); tx(c,l[2],410,258,22,'#ff3b2a','center'); tx(c,l[3],222,454,22,'#ff3b2a','center'); } else tx(c,l[0],256,250,28,A_,'center'); const a=CK.irSel[0]?Math.ceil((1-CK.ir[0])*7)+' MIN TO ALIGN':'IR OFF'; tx(c,a,l.length>1?222:256,330,22,CK.irSel[0]?W_:A_,'center'); d.t.needsUpdate=true; };
let mcPhase=null; const mcdu=S=>{ if(CK.mc){ const {c}=D.mcdu; c.fillStyle='#04060a'; c.fillRect(0,0,320,256); if(!(CK.on&&CK.power<2))CK.mc.forEach((r,i)=>{ tx(c,r[0],8,18+i*33,18,i?r[2]||G_:W_); if(r[1])tx(c,r[1],312,18+i*33,17,r[2]||M_,'right'); }); D.mcdu.t.needsUpdate=true; mcPhase=0; return; } if(CK.on&&CK.power<2){ if(mcPhase!==-1){mcPhase=-1;const {c}=D.mcdu;c.fillStyle='#020304';c.fillRect(0,0,320,256);D.mcdu.t.needsUpdate=true;} return; } if(S.phase===mcPhase) return; mcPhase=S.phase; const {c}=D.mcdu; c.fillStyle='#04060a'; c.fillRect(0,0,320,256); const L=(y,a,b,ca=C_,cb=G_)=>{ tx(c,a,8,y,17,ca); tx(c,b,312,y,17,cb,'right'); }, s=(y,a,b)=>{ tx(c,a,16,y,12,W_); tx(c,b,304,y,12,W_,'right'); };
  if(/gate|push|start|taxi|lineup/.test(S.phase)){ tx(c,'TAKE OFF RWY',120,16,18,W_,'center'); tx(c,'09',222,16,18,G_); s(36,'V1','FLP RETR'); L(53,'141','F=148'); s(70,'VR','SLT RETR'); L(87,'145','S=192'); s(104,'V2','CLEAN'); L(121,'149','O=214'); s(138,'TRANS ALT','FLAPS/THS'); L(155,'5000','1/UP1.2',C_,C_); s(172,'THR RED/ACC','FLX TO TEMP'); L(189,'1500/1500','52°',C_,C_); L(224,'<TO DATA','NEXT PHASE>',W_,W_); }
  else { tx(c,'FROM  PB204',60,16,17,W_); [['PBY09','0914','152/ 50'],['SKUA','0917','250/ 3000'],['TERNO','0921','"/ 7000'],['GANET','0926','"/FL110'],['AUKLE','0933','.78/FL250']].forEach((r,i)=>{ const y=48+i*36; tx(c,r[0],8,y,18,i?G_:W_); tx(c,r[1],140,y,17,i?G_:W_); tx(c,r[2],312,y,17,i?M_:W_,'right'); }); tx(c,'TNH09  1032   412  6.4',8,234,16,W_); }
  D.mcdu.t.needsUpdate=true; };

/* ================================================================ update */
const eyes={capt:new T.Vector3(-.53,4.86,3.25-AL.S0),fo:new T.Vector3(.53,4.86,3.25-AL.S0),jump:new T.Vector3(0,4.98,3.92-AL.S0)};
let acc=0,tick=0;
/* finer flight phases for the displays, worked out from the broad phase and the numbers */
const FPH={descent:'clean',app:'approach',flare:'flare',roll:'landed',exit:'landed',line:'lineup',run:'roll',up:'rotate',climb:'climb',cruise:'clean',ga:'rotate',circuit:'clean'};
const view={}, shown=S=>{ Object.assign(view,S); const p=S.phase; view.phase=p==='stand'?'gate':p==='air'||p==='roll'?(S.fp&&FPH[S.fp]||(S.ra<=0?(S.thr[0]>.25?'roll':'landed'):S.vs>200?(S.ra>900?'climb':'rotate'):S.ra>4000?'clean':S.ra>40?'approach':'flare')):p==='takeoff'?(S.ra>5?'rotate':S.thr[0]>.25?'roll':'lineup'):p==='landing'||p==='landed'||p==='end'||p==='done'?(S.ra>45?'approach':S.ra>0?'flare':'landed'):p; return view; };
const sm=(o,k,t,dt,r=9)=>{ o[k]+=(t-o[k])*Math.min(1,dt*r); };
const thrAng=(S,i)=>AL.lerp(.2,-.45,S.thr[i])+S.rev[i]*.24*(S.thr[i]<.1?1:0);
const update=(dt,S)=>{
  CK.step(dt,S); if(!group.visible) return;
  root.updateWorldMatrix(true,false); LU.uInv.value.copy(root.matrixWorld).invert(); const n=S.night||0, dome=S.cabin?1:.35;
  LU.uDay.value.setRGB(1.0,1.04,1.1).multiplyScalar(AL.lerp(1,.03,n)); LU.uDome.value.setRGB(1,.88,.7).multiplyScalar(AL.lerp(.1,.13,n)*dome); LU.uFld.value.setRGB(1,.74,.45).multiplyScalar(.03+.05*n);
  for(const m of mats.panelTex) m.emissiveIntensity=.03+.09*n; mats.glow.color.setScalar(AL.lerp(.9,1.1,n));
  for(const i of [0,1]){ sm(levers['t'+i].rotation,'x',thrAng(S,i),dt); sm(levers['m'+i].rotation,'x',S.engMaster[i]?-.42:.42,dt,16); }
  levers.ir.forEach((g,i)=>sm(g.rotation,'z',CK.irSel[i]?.7:-.7,dt,14));
  sm(levers.mode.rotation,'z',S.engMode?-.75:0,dt,12); sm(levers.flap.rotation,'x',-.42+S.flapLever*.21,dt,8); sm(levers.spd.rotation,'x',-.42+AL.clamp(S.spoiler)*.84,dt,8); sm(levers.spd.position,'z',S.spoilerArmed&&S.spoiler<.05?-.108:-.12,dt,8);
  sm(levers.park.rotation,'z',S.parkBrake?-1.57:0,dt,10);
  for(const k of [-1,1]){ levers['w'+k].rotation.x+=((trim+S.pitch*.12)-levers['w'+k].rotation.x)*Math.min(1,dt*2); sm(levers['till'+k].rotation,'y',S.gs<40&&!airborne(S)?-S.rudder*.9:0,dt,5); }
  sm(gearLever.position,'y',S.gearLever?-.05:.05,dt,7); for(const [g,f] of levers.sw) sm(g.rotation,'x',f(S)?0:.95,dt,18);
  sticks.forEach(g=>{ sm(g.rotation,'z',-S.stickX*.3,dt,12); sm(g.rotation,'x',S.stickY*.28,dt,12); }); for(const [p,j] of pedals) sm(p.position,'z',2.2-j*S.rudder*.055,dt,9);
  for(const t of trays) if(t.v!==t.t){ t.v=AL.toward(t.v,t.t,dt*1.6); t.g.position.z=2.44+AL.smooth(0,1,t.v)*.27; }
  for(const v of visors) { v.v=AL.toward(v.v,v.t,dt*2.4); v.g.rotation.x=AL.lerp(-1.95,.1,AL.smooth(0,1,v.v)); }
  if(door.v!==door.t){ door.v=AL.toward(door.v,door.t,dt*.9); door.g.rotation.y=-AL.smooth(0,1,door.v)*1.42; }
  acc+=dt; if(acc<.05) return; acc=0; tick++; S=shown(S); mcdu(S);                 // 20 ticks a second, two canvases each
  const off=CK.on&&(CK.power<2||CK.up<3.2); switch(tick%4){ case 0: case 2: off?blank(D.pfd):pfd(S); if(!off&&CK.on&&CK.ir[0]<1)noIR(D.pfd,['ATT','SPD','ALT','HDG']); if(tick%8===0) off?blank(D.sd):sdd(S); break; case 1: off?blank(D.ew):ewd(S); if(tick%8===1) K.draw(S); break; case 3: off?blank(D.nd):nd(S); if(!off&&CK.on&&CK.ir[0]<1)noIR(D.nd,['MAP NOT AVAIL']); if(tick%8===3) CK.on&&!CK.power?(blank(D.isis),blank(D.fcu),blank(D.clk)):small(S); }
};
pfd(S0); nd(S0); ewd(S0); sdd(S0); small(S0); mcdu(S0); K.draw(S0); update(.001,S0);
return {group,update,eyes,door,setSD(p){ sdSel=p?SDP.indexOf(p)+1:0; }};
};
}
