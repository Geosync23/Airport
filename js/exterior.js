/* Aircraft exterior: skin, doors, wings with working high-lift devices, engines, gear, tail, lights. */
{
const T=THREE, {P,CY,S0,M,mat,merge,canvas,lerp,clamp,smooth}=AL, PI=Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
AL.LIV={white:'#f6f4ee',belly:'#c3c9cc',deep:'#0c4a5b',hot:'#ff7a1f',pale:'#8fd0d6'};
const L=AL.LIV;

/* the airline's bird, drawn in a 100 x 100 box facing left */
AL.puffin=(c,x,y,k,flip)=>{
  c.save();c.translate(x,y);c.scale(flip?-k:k,k);c.translate(-50,-50);
  c.fillStyle='#10181c';c.beginPath();c.moveTo(30,34);c.bezierCurveTo(36,8,78,6,86,38);c.bezierCurveTo(92,62,96,84,100,104);c.lineTo(38,104);c.bezierCurveTo(48,84,36,66,30,34);c.fill();
  c.fillStyle='#fbf8f0';c.beginPath();c.ellipse(49,39,17,18,-.15,0,7);c.fill();
  c.beginPath();c.moveTo(38,104);c.bezierCurveTo(40,84,52,72,64,78);c.bezierCurveTo(76,86,78,96,79,104);c.fill();
  c.fillStyle=L.hot;c.beginPath();c.moveTo(36,24);c.bezierCurveTo(16,24,2,40,1,58);c.bezierCurveTo(14,60,30,60,38,54);c.closePath();c.fill();
  c.fillStyle='#ffc23d';c.beginPath();c.moveTo(36,24);c.bezierCurveTo(31,34,32,46,38,54);c.lineTo(31,56.6);c.bezierCurveTo(25,46,25,34,30,24.6);c.fill();
  c.fillStyle='#3c5a68';c.beginPath();c.moveTo(27,25.6);c.bezierCurveTo(21,34,21,48,26,58);c.lineTo(20,59);c.bezierCurveTo(15,48,15,38,20,29);c.fill();
  c.strokeStyle='#a63f0c';c.lineWidth=1.4;c.beginPath();c.moveTo(1,57);c.quadraticCurveTo(18,48,34,47);c.stroke();
  c.fillStyle='#10181c';c.beginPath();c.moveTo(43,35);c.lineTo(50,27);c.lineTo(59,36);c.closePath();c.fill();
  c.fillStyle=L.hot;c.beginPath();c.arc(50,34.5,4.2,0,7);c.fill();c.fillStyle='#10181c';c.beginPath();c.arc(50,34.5,2.6,0,7);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(49,33.3,.9,0,7);c.fill();
  c.restore();
};

/* ---------- livery painted in station / angle space ---------- */
const LTW=2048,LFH=640,LAM=2.25; /* frame the airline painters in m_planes.js work in */
/* o: one of AL.LIVERIES. Runs its painter in this texture's frame, port side as drawn, starboard mirrored */
const paintAirline=(c,W,H,sA,sB,o)=>{ const pm=W/(sB-sA),k=LFH/2/LAM; c.fillStyle=o.base;c.fillRect(0,0,W,H);
  for(const side of [-1,1]){ c.save();c.beginPath();c.rect(0,side<0?H/2:0,W,H/2);c.clip(); const sy=H/(2*PI)/k*-side; c.setTransform(AL.LEN/LTW*pm,0,0,sy,-sA*pm,H/2-LFH/2*sy);
    const y=a=>LFH/2+(a>LAM+.05?PI+.1:a)*k; c.fillStyle=o.belly;c.fillRect(0,y(1.98),LTW+60,LFH); c.lineCap='butt';o.paint(c,y);
    c.save();const s=o.ts,ty=y(AL.thAt(s,1.41));c.translate(s/AL.LEN*LTW,ty);c.scale(.86,.86);if(side>0)c.scale(-1,1);
    c.fillStyle=o.tc;c.textAlign='center';c.textBaseline='middle';c.font=o.font;if('letterSpacing' in c)c.letterSpacing=(o.sp||0)+'px';c.fillText(o.title,0,0);if('letterSpacing' in c)c.letterSpacing='0px';c.restore(); c.restore(); } c.globalAlpha=1; };
const paint=(c,W,H,sA,sB,o)=>{
  const X=s=>(s-sA)/(sB-sA)*W, Y=th=>(1-(th+PI)/(2*PI))*H, pm=W/(sB-sA);
  const other=o&&o.name!=='Puffin',dk=other&&o.dark?'rgba(220,225,255,':'rgba(30,45,55,'; if(other)paintAirline(c,W,H,sA,sB,o); else { c.fillStyle=L.white;c.fillRect(0,0,W,H);
  /* grey belly with a soft deep line */
  const by=1.98; c.fillStyle=L.belly; c.fillRect(0,0,W,Y(by)); c.fillRect(0,Y(-by),W,H);
  c.fillStyle=L.hot; c.fillRect(0,Y(by)-2,W,5); c.fillRect(0,Y(-by)-2,W,5);
  /* tail sweep */
  const edge=(o,p)=>{c.beginPath();for(let i=0;i<=120;i++){const th=-PI+i/60*PI,a=Math.abs(th)/PI; c.lineTo(X(25.0+o+7.6*Math.pow(a,1.25)-1.1*Math.sin(a*PI*1.4)),Y(th));} if(p){c.lineTo(X(38),Y(PI));c.lineTo(X(38),Y(-PI));c.closePath();}};
  c.fillStyle=L.pale;edge(-1.0,1);c.fill();c.fillStyle=L.hot;edge(-.55,1);c.fill();c.fillStyle=L.deep;edge(0,1);c.fill();
  /* titles */
  const word=(t,s,y,size,font,col,sp=0)=>{for(const side of [-1,1]){const th=AL.thAt(Math.max(5,s),y)*side; c.save();c.translate(X(s),Y(th));if(side>0)c.rotate(PI);
      c.scale(pm,H/(2*PI*2.02)); c.font=font.replace('$',size);c.fillStyle=col;c.textBaseline='middle';c.textAlign=side<0?'left':'right';if('letterSpacing' in c)c.letterSpacing=sp+'px';c.fillText(t,0,0);c.restore();}};
  word('Puffin',6.7,1.38,'1.4px','800 $ "Trebuchet MS","Segoe UI",sans-serif',L.deep);
  word('PB-320',26.2,-.78,'.42px','700 $ Arial,sans-serif','#22343b',.02); }
  /* panel joints */
  c.strokeStyle=dk+'.20)';c.lineWidth=Math.max(1,pm*.009);
  for(const s of [1.2,4.0,5.75,8.9,11.1,13.4,16.2,18.7,21.2,24.5,27.0,29.4,31.4,33.6,35.4]){c.beginPath();c.moveTo(X(s),0);c.lineTo(X(s),H);c.stroke();}
  for(const a of [.62,2.35]) for(const k of [-1,1]){c.beginPath();c.moveTo(X(1),Y(a*k));c.lineTo(X(33),Y(a*k));c.stroke();}
  c.strokeStyle=dk+'.07)'; for(let s=.6;s<37;s+=.533){c.beginPath();c.moveTo(X(s),0);c.lineTo(X(s),H);c.stroke();}
  /* door surrounds */
  for(const d of AL.DOORS){const y=q=>Y(d.side*AL.thAt((d.s0+d.s1)/2,q)); const m=d.type==='pax'?.07:.04, a=y(d.y1+m),b=y(d.y0-m);
    c.strokeStyle=other?dk+(d.type==='pax'?'.85)':'.6)'):d.type==='pax'?L.deep:'rgba(40,60,70,.75)'; if(d.s0>27&&!other)c.strokeStyle='#e9f3f4'; c.lineWidth=pm*(d.type==='pax'?.05:.025);
    c.strokeRect(X(d.s0-m),Math.min(a,b),X(d.s1+m)-X(d.s0-m),Math.abs(a-b));}
  /* small service hatches, static port, bulk door */
  const hatch=(s,yo,w,h,side)=>{const y=Y(side*AL.thAt(s,yo));c.strokeStyle='rgba(40,55,65,.45)';c.lineWidth=pm*.012;c.strokeRect(X(s),y-h*pm/2,w*pm,h*pm);};
  hatch(6.6,-1.45,.6,.35,-1);hatch(12,-1.2,.35,.35,1);hatch(25.6,-1.05,.95,.75,1);hatch(27.5,-.95,.4,.3,-1);hatch(3.2,-1.3,.45,.45,1);hatch(3.2,-1.3,.45,.45,-1);
};
const mainTex=()=>canvas(4096,2048,(c,W,H)=>paint(c,W,H,0,AL.LEN));
const SN=4.2; // nose section has its own finer texture, with the cockpit windows cut out
const winPath=(c,X,Y,poly,k,grow)=>{const m=poly.reduce((a,q)=>[a[0]+q[0]/poly.length,a[1]+q[1]/poly.length],[0,0]);const r=9;
  const q=poly.map(([s,t])=>{let x=X(s),y=Y(t*k);const mx=X(m[0]),my=Y(m[1]*k),l=Math.hypot(x-mx,y-my);return [x+(x-mx)/l*grow,y+(y-my)/l*grow];});
  c.beginPath();const n=q.length;for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n];if(!i)c.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);const d=q[(i+2)%n];c.arcTo(b[0],b[1],d[0],d[1],r);}c.closePath();};
const noseMaps=()=>{
  const W=2048,H=4096,X=s=>s/SN*W,Y=th=>(1-(th+PI)/(2*PI))*H;
  const draw=o=>c=>{paint(c,W,H,0,SN,o);
    for(const p of AL.cockpitWindows)for(const k of [1,-1]){winPath(c,X,Y,p,k,38);c.fillStyle='#20282c';c.fill();}
    for(const p of AL.cockpitWindows)for(const k of [1,-1]){winPath(c,X,Y,p,k,14);c.strokeStyle='#59656b';c.lineWidth=5;c.stroke();}
    c.strokeStyle='rgba(30,45,55,.3)';c.lineWidth=3;c.beginPath();c.moveTo(X(1.05),0);c.lineTo(X(1.05),H);c.stroke();
    c.strokeStyle='rgba(90,90,90,.35)';c.lineWidth=4;for(let i=-4;i<=4;i++){const t=i*.42;c.beginPath();c.moveTo(X(.12),Y(t));c.lineTo(X(1.0),Y(t));c.stroke();}
  }, map=canvas(W,H,draw());
  const alpha=canvas(W,H,c=>{c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#000';for(const p of AL.cockpitWindows)for(const k of [1,-1]){winPath(c,X,Y,p,k,0);c.fill();}},{data:true});
  return {map,alpha,draw};
};

/* ---------- foils ---------- */
/* unit airfoil: c 0..1, returns [upper, lower] in chord fractions; aft loaded like a transonic section */
const foil=(c,t,camber=.018)=>{const th=5*t*(.2969*Math.sqrt(c)-.126*c-.3516*c*c+.2843*c**3-.1036*c**4)+.0012*c, m=camber*(c<.55?1-((.55-c)/.55)**2:1-((c-.55)/.45)**2); return [m+th,m-th];};
const wing={yr:CY-1.17,
  le:x=>11.95+(x-1.975)*.522, te:x=>x<6.4?18.92+(x-1.975)*.01:18.964+(x-6.4)*.243,
  t:x=>lerp(.152,.108,smooth(1.9,8,x)), y:x=>CY-1.17+(x-1.975)*.0893, tw:x=>lerp(3.6,-.8,clamp((x-1.9)/15))*PI/180};
/* point on the wing at span x, chord fraction c, height fraction h (in chords) */
const wp=(x,c,h)=>{const a=wing.le(x),b=wing.te(x),ch=b-a,tw=wing.tw(x),dc=(c-.25)*ch,dh=h*ch; return V(x,wing.y(x)+dh*Math.cos(tw)-dc*Math.sin(tw),a+.25*ch+dc*Math.cos(tw)+dh*Math.sin(tw)-S0);};
const wf=(x,c)=>foil(c,wing.t(x));
/* flap leading edge and spoiler-shroud trailing edge, as chord fractions; the inboard flap is narrower to clear the gear */
const fl=x=>x<6.42?lerp(.835,.775,(x-2)/4.4):.735, fk=x=>(1-fl(x))/.265, sh=x=>fl(x)+.13*fk(x);
AL.wingPoint=(x,c,up=1)=>{const f=wf(x,c);return wp(x,c,f[up?0:1]);};
const cs=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,.5-.5*Math.cos(i/n*PI)));
const lin=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n));
/* fixed wing contour. slat: leading edge is set back behind the slat; aft: 'flap' | 'ail' | 'full' */
const fixed=(x,slat,aft)=>{
  const o=[],ch=wing.te(x)-wing.le(x); const f=c=>wf(x,c);
  const ua=aft==='flap'?sh(x):aft==='ail'?.752:1, la=aft==='flap'?fl(x):aft==='ail'?.752:1;
  /* upper, aft to front */
  for(const c of lin(ua,slat?.155:.0,16).map((c,i,a)=>slat?c:ua*(1-Math.sin(i/16*PI/2)))) o.push([c,f(Math.max(c,0))[0]]);
  if(slat){const u=f(.15)[0]-.006,l=f(.05)[1]+.004; for(let i=0;i<=6;i++){const a=i/6*PI; o.push([lerp(.15,.05,i/6)-.052*Math.sin(a),lerp(u,l,i/6)]);} }
  for(const c of (slat?lin(.055,la,14):Array.from({length:15},(_,i)=>la*(1-Math.cos(i/14*PI/2))))) o.push([c,f(Math.max(c,0))[1]]);
  /* cove under the shroud */
  if(aft==='flap'){const q=fl(x),k=fk(x);o.push([q+.01*k,f(q+.01*k)[0]-.02*k]);o.push([q+.065*k,f(q+.065*k)[0]-.012*k]);o.push([sh(x)-.003,f(sh(x))[0]-.0045]);}
  else {o.push([ua,(f(ua)[0]*.3+f(ua)[1]*.7)]);o.push([ua,(f(ua)[0]*.6+f(ua)[1]*.4)]);o.push([ua,f(ua)[0]-.0008]);}
  return o.map(([c,h])=>wp(x,c,h));
};
const span=(a,b,st=.55)=>lin(a,b,Math.max(1,Math.ceil((b-a)/st)));
const flapSec=x=>{const o=[],c0=fl(x),k=fk(x),f=c=>wf(x,c),up=c=>f(c)[0]-(c<sh(x)?k*lerp(.018,.0055,clamp((c-c0-.025*k)/(.11*k))):0);
  const n1=c0+.045*k,nose=(f(c0)[1]+up(n1))/2;
  for(const c of lin(1,n1,10)) o.push([c,up(c)]);
  o.push([c0+.018*k,lerp(up(n1),nose,.35)]);o.push([c0+.003*k,nose+.002]);o.push([c0+.006*k,lerp(f(c0)[1],nose,.4)]);
  for(const c of lin(c0+.02*k,1,9)) o.push([c,f(c)[1]]);
  return o.map(([c,h])=>wp(x,c,h));};
const ailSec=x=>{const o=[],f=c=>wf(x,c);for(const c of lin(1,.775,6))o.push([c,f(c)[0]]);o.push([.758,(f(.758)[0]+f(.758)[1])/2]);for(const c of lin(.775,1,6))o.push([c,f(c)[1]]);return o.map(([c,h])=>wp(x,c,h));};
const slatSec=x=>{const o=[],f=c=>wf(x,c);
  for(let i=0;i<=9;i++){const c=.152*(1-Math.sin(i/9*PI/2));o.push([c,f(c)[0]+.0004]);}
  for(let i=1;i<=5;i++){const c=.055*(1-Math.cos(i/5*PI/2));o.push([c,f(c)[1]-.0004]);}
  const u=f(.15)[0]-.004,l=f(.05)[1]+.003;for(let i=5;i>=1;i--){const a=i/6*PI;o.push([lerp(.148,.054,i/6)-.044*Math.sin(a),lerp(u,l,i/6)]);}
  return o.map(([c,h])=>wp(x,c,h));};

/* hinge frame: returns an Object3D whose local X runs from a to b, holding geometry given in aircraft space */
const hinged=(geo,m,a,b,parent)=>{
  const X=b.clone().sub(a).normalize(),Y=V(0,1,0),Z=new T.Vector3().crossVectors(X,Y).normalize();Y.crossVectors(Z,X);
  const B=new T.Matrix4().makeBasis(X,Y,Z).setPosition(a), piv=new T.Group(); piv.applyMatrix4(B); const me=new T.Group(); piv.add(me);
  const mesh=new T.Mesh(geo.clone().applyMatrix4(B.clone().invert()),m); mesh.castShadow=mesh.receiveShadow=true; me.add(mesh); parent.add(piv); piv.userData.m=me; me.mesh=mesh; return me;
};

AL.buildExterior=()=>{
  const g=new T.Group(), S=AL.S, api={group:g,doors:[],wingPts:{}};
  const add=(geo,m,par=g,sh=true)=>{const q=new T.Mesh(geo,m);q.castShadow=sh;q.receiveShadow=true;par.add(q);return q;};
  const grey=mat('#8d979c',.45,.35), dark=mat('#23292c',.75), metal=mat('#c9ced1',.28,.95), steel=mat('#9aa3a8',.35,.8), rubber=mat('#17191a',.92), white=mat(L.white,.32,.02), black=mat('#0a0c0d',.9);
  const chrome=mat('#e6eaec',.12,1), hyd=mat('#b9bfc2',.3,.7);

  /* ----- fuselage ----- */
  let mFair; const bodyMap=mainTex(), nm=noseMaps();
  const mBody=mat('#fff',.3,.02,{map:bodyMap}), mNose=mat('#fff',.3,.02,{map:nm.map,alphaMap:nm.alpha,alphaTest:.5});
  const nS=[0,.012,.035,.07,.12,.2,.3,.42,.56,.72,.9,1.1,1.3,1.5,1.7,1.9,2.1,2.3,2.5,2.7,2.9,3.1,3.3,3.5,3.7,3.95,SN];
  const nose=add(AL.skin({sL:nS,uv:(s,t)=>[s/SN,(t+PI)/(2*PI)]}),mNose);
  const rings=[]; const cut=AL.doorCut;
  const body=add(AL.skin({sL:AL.stations(SN,37.57,.55),cut,win:AL.WIN,rings}),mBody);
  api.nose=nose; api.body=body;
  /* window reveals and panes */
  const rev=[],pane=[]; const strip=(r,to)=>{const p=[];r.pts.forEach((a,k)=>{const b=r.pts[(k+1)%r.pts.length],n=V(-r.side*to,0,0),c=a.clone().add(n),d=b.clone().add(n);r.side>0?p.push(a,b,c,b,d,c):p.push(a,c,b,b,c,d);});return new T.BufferGeometry().setFromPoints(p);};
  const fan=(r,o)=>{const p=[],n=V(-r.side*o,0,0),c=r.c.clone().add(n);r.pts.forEach((a,k)=>{const b=r.pts[(k+1)%r.pts.length];r.side>0?p.push(c,b.clone().add(n),a.clone().add(n)):p.push(c,a.clone().add(n),b.clone().add(n));});return new T.BufferGeometry().setFromPoints(p);};
  AL.windowRings=rings; for(const r of rings){rev.push(strip(r,.05));pane.push(fan(r,.03));}
  const mReveal=mat('#7f8a90',.5,.4,{side:T.DoubleSide}); add(merge(rev),mReveal,g,false);
  const glass=mat('#16242c',.06,.1,{transparent:true,opacity:.78,side:T.DoubleSide,depthWrite:false}); glass.envMapIntensity=1.6; api.glass=glass;
  const panes=add(merge(pane),glass,g,false); panes.renderOrder=3; api.panes=panes;
  /* cockpit glazing */
  const cg=[]; for(const poly of AL.cockpitWindows) for(const k of [1,-1]){const n=8,p=[];const q=(u,v)=>{const a=poly[0],b=poly[1],c=poly[2],d=poly[3],f=i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v;return P(f(0),f(1)*k,.018).clone();};
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=q(i/n,j/n),b=q((i+1)/n,j/n),c=q((i+1)/n,(j+1)/n),d=q(i/n,(j+1)/n);k>0?p.push(a,c,b,a,d,c):p.push(a,b,c,a,c,d);}
    cg.push(new T.BufferGeometry().setFromPoints(p));}
  const cglass=mat('#0f1d24',.04,.1,{transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}); cglass.envMapIntensity=1.7; api.cglass=cglass; add(merge(cg),cglass,g,false).renderOrder=3;
  /* wipers */
  for(const k of [-1,1]){const a=P(1.98,k*.12,-.02).clone(),b=P(2.62,k*.3,-.03).clone();const h=a.distanceTo(b),q=add(new T.CylinderGeometry(.012,.016,h,6),dark);q.position.copy(a).lerp(b,.5);q.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());}
  /* APU exhaust */
  { const e=P(37.57,0,0).clone(), q=add(new T.CylinderGeometry(.165,.15,.5,24,1,true),mat('#6d6258',.4,.8,{side:T.DoubleSide})); q.rotation.x=PI/2;q.position.set(0,CY+1.26,37.4-S0); const d=add(new T.CircleGeometry(.155,24),black);d.position.set(0,CY+1.26,37.35-S0); }

  /* ----- wing to body fairing ----- */
  { const sec=s=>{const u=(s-10.6)/(21.9-10.6),e=Math.pow(Math.sin(clamp(u)*PI),.2),o=[];for(let i=0;i<=28;i++){const a=PI/2+(i/28)*PI; const q=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.62), r=Math.pow(Math.abs(Math.sin(a)),.7); /* a: port side over keel to starboard */
        const w=lerp(1.5,2.16,e),h=lerp(1.5,2.36,e); o.push(V(q*w,CY-(.62*e+.25)-(h-(.62*e+.25))*r*lerp(.9,1,e),s-S0));}
      return o;};
    const ss=Array.from({length:30},(_,i)=>10.6+(21.9-10.6)*(.5-.5*Math.cos(i/29*PI)));
    api.fairing=add(AL.loft(ss.map(sec),{closed:false,caps:false,flip:false,deg:60}),mFair=mat(L.belly,.4,.05,{side:T.DoubleSide}));
    const hh=[];for(const x of [-.75,.75])hh.push([AL.rbox(.42,.02,.62,.01),M(x,1.555,12.6-S0)]);add(merge(hh),dark);
  }

  /* ----- wings: built starboard, mirrored for port ----- */
  const flex={uAc:{value:g.matrixWorld},uAcInv:{value:new T.Matrix4()},uFlex:{value:-.18}}; api.flex=flex;
  const flexy=m=>{m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,flex);sh.vertexShader='uniform mat4 uAc,uAcInv;uniform float uFlex;\n'+sh.vertexShader.replace('#include <project_vertex>',
    'vec4 ap=uAcInv*(modelMatrix*vec4(transformed,1.));float fx=max(0.,abs(ap.x)-2.)/15.;ap.y+=uFlex*fx*fx;vec4 mvPosition=viewMatrix*(uAc*ap);gl_Position=projectionMatrix*mvPosition;');};return m;};
  const wingTex=canvas(1024,1024,(c,W,H)=>{c.fillStyle='#aeb6ba';c.fillRect(0,0,W,H);const r=AL.rng(4);for(let i=0;i<260;i++){c.fillStyle=`rgba(${r()>.5?'255,255,255':'60,70,78'},${r()*.05})`;c.fillRect(r()*W,r()*H,40+r()*160,20+r()*90);}
    c.strokeStyle='rgba(40,50,58,.35)';c.lineWidth=1.6;for(let i=0;i<=16;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,H);c.stroke();}for(let i=0;i<=10;i++){c.beginPath();c.moveTo(0,i*102);c.lineTo(W,i*102);c.stroke();}
    c.fillStyle='rgba(35,45,52,.25)';for(let i=0;i<=16;i++)for(let j=0;j<128;j++)c.fillRect(i*64+4,j*8,1.5,1.5);});
  const wuv=q=>[q.x/18,(q.z+7)/12];
  const mWing=flexy(mat('#fff',.42,.25,{map:wingTex})), mSlat=flexy(mat('#d5dadd',.24,.85)), mFlap=flexy(mat('#c4cbcf',.4,.25)), mSpoil=flexy(mat('#d3d8da',.4,.2)), mSpoilU=mSpoil, mTip=flexy(mat(L.deep,.3,.05)), mTrack=flexy(mat('#b6bec2',.4,.2)), mWDark=flexy(mat('#3a4246',.7)), mHot=flexy(mat(L.hot,.35,.02));
  const lof=(xs,f)=>AL.loft(xs.map(f),{uv:wuv,deg:32,flip:true});
  const W0=new T.Group(); const kin=[];
  { const parts=[ lof(span(.9,2.02),x=>fixed(x,false,'full')), lof(span(2.02,2.75,.4),x=>fixed(x,false,'flap')), lof(span(2.75,5.02,.4),x=>fixed(x,true,'flap')), lof(span(5.02,6.4,.35),x=>fixed(x,false,'flap')), lof(span(6.4,13.15),x=>fixed(x,true,'flap')), lof(span(13.15,16.1),x=>fixed(x,true,'ail')), lof(span(16.1,16.55,.25),x=>fixed(x,false,'full')) ];
    add(merge(parts),mWing,W0);
    /* sharklet */
    const base=16.55,sl=[];for(let i=0;i<=16;i++){const u=i/16,ang=lerp(5,80,smooth(0,.42,u))*PI/180;sl.push([u,ang]);}
    let px=base,py=wing.y(base),ps=wing.le(base),ch=wing.te(base)-wing.le(base);const c0=ch,loops=[];
    sl.forEach(([u,ang],i)=>{if(i){const d=2.75/16;px+=Math.cos(ang)*d;py+=Math.sin(ang)*d;ps+=lerp(.55,.95,u)*d;}const c=lerp(c0,.58,Math.pow(u,.85)),t=lerp(wing.t(base),.09,u);
      const q=[];const up=cs(1,0,10),lo=cs(0,1,10).slice(1,-1);const pt=(cc,h)=>V(px-Math.sin(ang)*h*c,py+Math.cos(ang)*h*c,ps+cc*c-S0);for(const cc of up)q.push(pt(cc,foil(cc,t,.012)[0]));for(const cc of lo)q.push(pt(cc,foil(cc,t,.012)[1]));loops.push(q);});
    api.tip=V(px,py,ps+.25-S0);
    add(AL.loft(loops.slice(0,6),{deg:50,flip:true}),mWing.clone&&mFlap,W0); add(AL.loft(loops.slice(5,12),{deg:50,flip:true}),mTip,W0); add(AL.loft(loops.slice(11,14),{deg:50,flip:true}),mHot,W0);add(AL.loft(loops.slice(13),{deg:50,flip:true}),mTip,W0);
    const hx=(x0,x1,sec,m,cc,type,st)=>{const cf=typeof cc==='function'?cc:()=>cc,c=cf(x0),c2=cf(x1);const a=wp(x0,c,wf(x0,c)[type==='spoil'?0:1]*(type==='slat'?1:.8)),b=wp(x1,c2,wf(x1,c2)[type==='spoil'?0:1]*(type==='slat'?1:.8));const me=hinged(lof(span(x0,x1,st||.6),sec),m,a,b,W0);kin.push({me,type,x:(x0+x1)/2,ch:wing.te((x0+x1)/2)-wing.le((x0+x1)/2)});return me;};
    const fh=x=>fl(x)+.045*fk(x),s0=x=>sh(x)-.162*Math.min(1,fk(x)+.15); hx(2.08,6.34,flapSec,mFlap,fh,'flap',.5); hx(6.46,13.1,flapSec,mFlap,fh,'flap');
    hx(13.2,16.05,ailSec,mFlap,.76,'ail');
    hx(2.8,4.98,slatSec,mSlat,.09,'slat',.4); for(const [a,b] of [[6.5,8.9],[8.94,11.3],[11.34,13.7],[13.74,16.05]]) hx(a,b,slatSec,mSlat,.09,'slat');
    const spS=x=>{const o=[],f=c=>wf(x,c)[0];for(const c of lin(sh(x)-.003,s0(x),4))o.push([c,f(c)+.0035]);for(const c of lin(s0(x),sh(x)-.003,4))o.push([c,f(c)-.001]);return o.map(([c,h])=>wp(x,c,h));};
    [[3.1,6.1],[6.6,8.2],[8.24,9.8],[9.84,11.4],[11.44,12.95]].forEach(([a,b],i)=>{hx(a,b,spS,mSpoil,s0,'spoil').idx=i;});
    /* bright red-orange undersides on the ground spoilers are not real; keep a dark well instead */
    const wells=[[3.1,6.1],[6.6,12.95]].map(([a,b])=>lof(span(a,b),x=>{const o=[],f=c=>wf(x,c)[0];for(const c of lin(sh(x)-.01,s0(x)+.005,3))o.push([c,f(c)+.0008]);for(const c of lin(s0(x)+.005,sh(x)-.01,3))o.push([c,f(c)-.002]);return o.map(([c,h])=>wp(x,c,h));})); add(merge(wells),mWDark,W0);
    /* flap track fairings: fixed front, moving tail */
    for(const x of [6.4,9.1,11.9]){const c=wing.te(x)-wing.le(x),k=x<7?1.1:lerp(1,.8,(x-8)/4);const y=wing.y(x)+wf(x,.7)[1]*c-.12*k,z0=wing.le(x)+.5*c-S0,zM=wing.le(x)+.80*c-S0,z1=wing.te(x)+.75*k-S0;
      const prof=(za,zb,f)=>{const o=[];for(let i=0;i<=12;i++){const u=lerp(za,zb,i/12),r=f(u);const q=[];for(let j=0;j<14;j++){const a=j/14*2*PI;q.push(V(x+Math.cos(a)*r*.62,y-.03+Math.sin(a)*r*1.15,u));}o.push(q);}return AL.loft(o,{deg:60});};
      const R=u=>.235*k*Math.pow(Math.max(.0001,Math.sin(Math.pow(clamp((u-z0)/(z1-z0),.001,.999),.8)*PI)),.6);
      add(prof(z0,zM,R),mTrack,W0); const a=V(x-.1,y+.05,zM),b=V(x+.1,y+.05,zM);const me=hinged(prof(zM,z1,R),mTrack,a,b,W0);kin.push({me,type:'track',x,ch:c});}
    /* static wicks, fuel panels, over-wing walkway */
    const wk=[];for(const x of [13.6,14.4,15.2,16,16.4]){const q=wp(x,1,0);wk.push([new T.CylinderGeometry(.006,.006,.22,5),M(q.x,q.y,q.z+.1,PI/2)]);}add(merge(wk),mWDark,W0,false);
    /* landing light and nav light lens */
    const q=wp(2.45,.0,0);const ll=add(new T.SphereGeometry(.13,16,10),chrome,W0);ll.scale.set(1.3,.8,.5);ll.position.set(q.x,q.y,q.z+.02);api.rootLight=V(q.x,q.y,q.z-.12);
  }
  const wR=W0,wL=W0.clone(true); wL.scale.x=-1; g.add(wR,wL);
  api.kin=()=>[...kin,...kinL];
  /* find cloned kinematic parts by walking both trees together */
  const kinL=[];{const mp=new Map();const walk=(a,b)=>{mp.set(a,b);a.children.forEach((c,i)=>walk(c,b.children[i]));};walk(wR,wL);for(const k of kin)kinL.push({...k,me:mp.get(k.me),idx:k.me.idx});for(const k of kin)k.idx=k.me.idx;}

  /* ----- engines (geared-size fans, sliding reverser sleeve) ----- */
  api.fans=[];api.sleeves=[];api.engines=[];const badges=[];
  const mNac=mat(L.deep,.28,.05,{side:T.DoubleSide}), mNacW=mat(L.white,.3,.03), mLip=mat('#dfe4e6',.14,1,{side:T.DoubleSide}), mCore=mat('#7d756c',.38,.85,{side:T.DoubleSide}), mBlade=mat('#343b40',.3,.6,{side:T.DoubleSide}), mLiner=mat('#5b656a',.7,.2,{side:T.DoubleSide}), mCasc=mat('#2b3033',.6,.6);
  const swirl=canvas(256,256,(c,W)=>{c.fillStyle='#14181a';c.fillRect(0,0,W,W);});
  const blurT=canvas(256,256,(c,W)=>{const d=c.createRadialGradient(128,128,30,128,128,128);d.addColorStop(0,'rgba(60,66,70,.95)');d.addColorStop(.7,'rgba(74,82,88,.8)');d.addColorStop(1,'rgba(120,128,134,.75)');c.fillStyle=d;c.fillRect(0,0,W,W);c.strokeStyle='rgba(20,24,28,.12)';for(let i=0;i<60;i++){c.beginPath();c.arc(128,128,35+i*1.6,i,i+4.2);c.stroke();}});
  const lathe=(pts,seg=56)=>{const q=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[1],p[0])),seg);q.rotateX(PI/2);return q;}; // [z, r]
  const ENG=V(5.75,1.79,10.7-S0); api.engPos=ENG;
  for(const k of [-1,1]){
    const e=new T.Group();e.position.set(ENG.x*k,ENG.y,ENG.z);e.rotation.x=-.02;g.add(e);api.engines[k<0?0:1]=e;
    const oval=q=>{const p=q.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i);if(y<-.6)p.setY(i,-.6+(y+.6)*lerp(.84,1,clamp(z/3)));}q.computeVertexNormals();return q;};
    add(oval(lathe([[.30,.965],[.16,.985],[.06,1.02],[.0,1.075],[.02,1.13],[.08,1.17],[.2,1.205],[.32,1.225]].reverse())),mLip,e);
    add(oval(lathe([[.32,1.225],[.7,1.262],[1.15,1.285],[1.65,1.285],[2.05,1.27]].reverse())),mNac,e);
    add(oval(lathe([[2.05,.96],[1.1,.985],[.3,.965]].reverse())),mLiner,e);
    const sl=new T.Group();e.add(sl);api.sleeves[k<0?0:1]=sl;
    add(lathe([[3.45,.90],[2.9,.99],[2.05,1.0],[2.06,1.268],[2.7,1.215],[3.15,1.09],[3.45,.925],[3.45,.90]].reverse()),mNacW,sl);
    add(lathe([[2.55,1.12],[2.02,1.17]].reverse(),48),mCasc,e);{const cc=[];for(let i=0;i<48;i++)for(let j=0;j<4;j++){const a=i/48*2*PI;cc.push([new T.BoxGeometry(.12,.05,.015),M(Math.sin(a)*1.165,Math.cos(a)*1.165,2.1+j*.12,.5*Math.cos(a),0,-a)]);}add(merge(cc),steel,e,false);}
    /* core cowl, chevroned nozzle, plug */
    add(lathe([[4.35,.50],[3.9,.62],[3.3,.74],[2.4,.78],[1.6,.62]].reverse()),mCore,e);
    {const o=[];for(let i=0;i<64;i++){const a=i/64*2*PI;o.push(a);}const z=(a,b)=>b?4.35+.09*Math.abs(((a/(2*PI)*16)%1)*2-1):4.3;add(AL.loft([0,1].map(b=>o.map(a=>V(Math.cos(a)*(b?.488:.503),Math.sin(a)*(b?.488:.503),z(a,b)))),{caps:false,deg:60}),mCore,e);}
    add(lathe([[5.0,.012],[4.7,.13],[4.3,.26],[3.9,.33]].reverse(),32),mCore,e);
    /* fan, spinner, outlet guide vanes */
    const fan=new T.Group();fan.position.z=.62;e.add(fan);
    const bl=[];const blade=()=>{const loops=[];for(let i=0;i<=8;i++){const u=i/8,r=lerp(.27,.955,u),tw=lerp(.42,1.08,u),c=lerp(.2,.36,Math.sin(Math.min(1,u*1.15)*PI*.62)),sw=.10*Math.sin(u*PI*.9)-.06*u*u,q=[];for(let j=0;j<4;j++){const cc=(j/3-.5)*c,cam=.05*c*(1-(j/1.5-1)**2);q.push(V(cc*Math.sin(tw)+cam*Math.cos(tw)+sw,r,cc*Math.cos(tw)-cam*Math.sin(tw)));}loops.push(q);}return AL.loft(loops,{closed:false,caps:false,deg:80});};
    const b0=blade();for(let i=0;i<18;i++)bl.push([b0,M(0,0,0,0,0,i/18*2*PI)]);
    const blades=add(merge(bl),mBlade,fan,false);
    add(lathe([[-.52,.004],[-.42,.075],[-.25,.17],[-.05,.245],[.12,.275]].reverse(),32),mat('#15191b',.35,.2),fan);
    {const p=[];for(let i=0;i<36;i++){const a=i/36*3.6,r0=.02+.2*(i/36),a1=(i+1)/36*3.6,r1=.02+.2*((i+1)/36),z=r=>-.525+.10*0-(-.0)+ (r<.075?r*1.33:r<.17?.1+(r-.075)*1.79:.27+(r-.17)*2.67)-.012;const w=.022;const f=(a,r)=>V(Math.cos(a)*r,Math.sin(a)*r,z(r));p.push(f(a,r0),f(a,r0+w),f(a1,r1),f(a1,r1),f(a,r0+w),f(a1,r1+w));}const sg=new T.BufferGeometry().setFromPoints(p);sg.computeVertexNormals();add(sg,mat('#f7f4ea',.5,0,{side:T.DoubleSide}),fan,false);}
    const disc=add(new T.RingGeometry(.26,.955,48),mat('#fff',.5,.4,{map:blurT,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}),e,false);disc.position.z=.5;disc.rotation.y=PI;
    const ogv=[];for(let i=0;i<40;i++){const a=i/40*2*PI;ogv.push([new T.BoxGeometry(.012,.66,.22),M(Math.sin(a)*.64,Math.cos(a)*.64,1.35,0,.0,-a)]);}add(merge(ogv),mLiner,e,false);
    const back=add(new T.RingGeometry(.0,.98,40),black,e,false);back.position.z=1.6;back.rotation.y=PI;
    const back2=add(new T.RingGeometry(.3,.99,40),black,e,false);back2.position.z=2.6;
    const glow=add(new T.RingGeometry(.32,.50,40),new T.MeshBasicMaterial({color:'#ff5a1a',transparent:true,opacity:0,side:T.DoubleSide}),e,false);glow.position.z=3.95;AL.acMats.push(glow.material);
    /* strake and puffin badge */
    {const p=[V(0,1.24,.75),V(0,1.54,1.55),V(0,1.27,1.75)];const s=new T.BufferGeometry().setFromPoints([p[0],p[1],p[2]]);s.computeVertexNormals();const q=add(s,mNac,e);q.rotation.z=k*.75;}
    for(const sd of [-1,1]){const t=canvas(256,256,c=>{AL.puffin(c,128,120,2,sd>0);});badges.push([t,sd]);const n=10,p=[],uv=[];const th0=PI/2;for(let i=0;i<n;i++)for(let j=0;j<n;j++){for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const u=(i+a)/n,v=(j+b)/n,z=.75+u*1.1,an=(v-.5)*.9,r=1.292;p.push(V(sd*Math.cos(an)*r,Math.sin(an)*r,z));uv.push(sd<0?u:1-u,v);}}const q=new T.BufferGeometry().setFromPoints(p);q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const m=mat('#fff',.35,0,{map:t,transparent:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});q.computeVertexNormals();const bm=add(q,m,e,false);bm.renderOrder=1;}
    /* pylon */
    {const lo=[];const x=0;const z0=ENG.z;for(const [zz,yb,yt,w] of [[1.35,1.2,1.28,.03],[2.0,1.1,1.5,.13],[2.9,.8,1.62,.19],[3.9,.45,1.55,.2],[5.0,.55,1.4,.16],[6.0,.98,1.32,.04]])lo.push([V(-w,yb,zz),V(w,yb,zz),V(w,yt-.05,zz),V(w*.5,yt,zz),V(-w*.5,yt,zz),V(-w,yt-.05,zz)]);add(AL.loft(lo,{deg:45,flip:false}),mNacW,e);}
    api.fans[k<0?0:1]={fan,disc,blades,glow};
  }

  /* ----- empennage ----- */
  const drawTail=(c,W,H)=>{c.fillStyle=L.deep;c.fillRect(0,0,W,H);c.fillStyle=L.hot;c.beginPath();c.moveTo(0,H*.98);c.bezierCurveTo(W*.4,H*.9,W*.7,H*.8,W,H*.62);c.lineTo(W,H*.70);c.bezierCurveTo(W*.7,H*.88,W*.4,H*.97,0,H*1.04);c.fill();c.fillStyle=L.pale;c.beginPath();c.moveTo(0,H*1.05);c.bezierCurveTo(W*.4,H*.98,W*.7,H*.89,W,H*.71);c.lineTo(W,H*.735);c.bezierCurveTo(W*.7,H*.92,W*.4,H*1.0,0,H*1.08);c.fill();
    AL.puffin(c,W*.655,H*.46,3.7);}; const tail=canvas(1024,1024,drawTail);
  const mFin=mat('#fff',.3,.03,{map:tail}), mStab=mat('#d8dddf',.38,.1);
  const VF={y0:CY+1.86,y1:11.76,le:y=>29.35+(y-(CY+1.86))*.735,te:y=>35.0+(y-(CY+1.86))*.155};
  const fuv=q=>[(q.z+S0-28.4)/8,(q.y-5.6)/6.4];
  const symLoop=(a,b,n=9)=>{const o=[];for(const c of lin(b,a,n).map(c=>a===0?b*(1-Math.sin((1-c/b)*PI/2)):c))o.push([c,foil(c,1,0)[0]]);for(const c of lin(a,b,n).map(c=>a===0?b*(1-Math.cos(c/b*PI/2)):c).slice(1))o.push([c,-foil(c,1,0)[0]]);return o;};
  const fin=(y,a,b,t=.1)=>{const l=VF.le(y),c=VF.te(y)-l;return symLoop(a,b).map(([q,h])=>V(h*t*c,y,l+q*c-S0));};
  const ys=lin(VF.y0-.15,VF.y1,10);
  add(AL.loft(ys.map(y=>fin(y,0,.7)),{uv:fuv,deg:40,flip:false}),mFin);
  /* rounded fin cap and dorsal fillet */
  add(AL.loft([0,.4,.75,1].map(u=>fin(VF.y1+u*.13,0,1,.1*Math.sqrt(1-u*u*.98))),{uv:fuv,deg:50}),mFin);
  add(AL.loft(lin(0,1,6).map(u=>{const s=lerp(26.9,30.4,u),h=lerp(.0,.95,u*u),w=lerp(.02,.2,u);return [V(-w,CY+1.95,s-S0),V(-w*.45,CY+2.02+h*.6,s-S0),V(0,CY+2.05+h,s-S0),V(w*.45,CY+2.02+h*.6,s-S0),V(w,CY+1.95,s-S0)];}),{uv:fuv,deg:50}),mFin);
  const ry0=VF.y0+.12, ry1=VF.y1-.03; const rl=y=>V(0,y,VF.le(y)+.71*(VF.te(y)-VF.le(y))-S0);
  api.rudder=hinged(AL.loft(lin(ry0,ry1,8).map(y=>fin(y,.71,1)),{uv:fuv,deg:32}),mFin,rl(ry0),rl(ry1).add(V(0,0,.0001)),g);
  const HF={le:x=>31.75+(x-.8)*.60,te:x=>35.45+(x-.8)*.15,y:x=>CY+.98+(x-.8)*.105};
  const hs=(x,a,b,t=.1)=>{const l=HF.le(x),c=HF.te(x)-l;return symLoop(a,b).map(([q,h])=>V(x,HF.y(x)+h*t*c,l+q*c-S0));};
  api.stab=new T.Group();api.stab.position.set(0,CY+1,33.8-S0);g.add(api.stab);const SI=new T.Group();SI.position.copy(api.stab.position).negate();api.stab.add(SI);api.elev=[];
  {const H=new T.Group();add(AL.loft(span(.25,6.1,.6).map(x=>hs(x,0,.7)),{deg:40,flip:true}),mStab,H);add(AL.loft([0,.5,.85,1].map(u=>hs(6.1+u*.13,0,1,.1*Math.sqrt(1-u*u*.98))),{deg:50,flip:true}),mStab,H);
   const el=x=>V(x,HF.y(x),HF.le(x)+.71*(HF.te(x)-HF.le(x))-S0);const e=hinged(AL.loft(span(1.1,6.05,.6).map(x=>hs(x,.71,1)),{deg:32,flip:true}),mStab,el(1.1),el(6.05),H);
   const H2=H.clone(true);H2.scale.x=-1;SI.add(H,H2);api.elev=[e,H2.children[2].children[0]];}

  /* ----- landing gear ----- */
  const wheel=(R,w,hub)=>{const q=[];const o=new T.Group();const prof=[[-w/2,R*.62],[-w/2,R*.86],[-w*.42,R*.955],[-w*.3,R*.995],[0,R],[w*.3,R*.995],[w*.42,R*.955],[w/2,R*.86],[w/2,R*.62]];const t=new T.LatheGeometry(prof.map(p=>new T.Vector2(p[1],p[0])),36);t.rotateZ(PI/2);
    const gr=[];for(const x of [-.22,-.07,.07,.22]){const r=new T.TorusGeometry(R*1.0,.006,4,36);r.rotateY(PI/2);gr.push([r,M(x*w,0,0)]);}
    const tyre=add(AL.crease(t,40),rubber,o);add(merge(gr),black,o,false);
    const h=[];for(const k of [-1,1]){const d=new T.LatheGeometry([[0,w*.30],[R*.18,w*.34],[R*.24,w*.2],[R*.5,w*.24],[R*.62,w*.46],[R*.66,w*.47]].map(p=>new T.Vector2(p[0],p[1]*k)),28);d.rotateZ(-PI/2);h.push(d);for(let i=0;i<9;i++){const a=i/9*2*PI;h.push([new T.CylinderGeometry(R*.035,R*.035,.03,6),M(k*w*.26,Math.sin(a)*R*.36,Math.cos(a)*R*.36,0,0,PI/2)]);}}
    add(merge(h),mat('#dde1e2',.35,.5,{side:T.DoubleSide}),o);
    const hl=[];for(const k of [-1,1])for(let i=0;i<9;i++){const a=(i+.5)/9*2*PI;hl.push([new T.CylinderGeometry(R*.055,R*.055,.012,8),M(k*w*.25,Math.sin(a)*R*.41,Math.cos(a)*R*.41,0,0,PI/2)]);}add(merge(hl),black,o,false);return o;};
  api.wheels=[];api.legs=[];
  const tube=(a,b,r,r2=r)=>{const d=b.clone().sub(a),q=new T.CylinderGeometry(r2,r,d.length(),14);const m=new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1));return [q,m];};
  const gearBay=mat('#d9dfd2',.6), mDoor=mat(L.belly,.4,.05,{side:T.DoubleSide});
  { /* mains */
    const R=.585,TOPY=2.95;
    for(const k of [-1,1]){const piv=new T.Group();piv.position.set(3.795*k,TOPY,0);g.add(piv);const leg=new T.Group();piv.add(leg);
      add(merge([tube(V(0,-.12,0),V(0,-1.35,0),.145,.17),tube(V(0,-.12,-.6),V(0,-.12,.18),.1),tube(V(0,-1.0,0),V(0,-.2,-.6),.05),tube(V(0,-1.28,.17),V(0,-1.28,-.17),.075)]),gearBay,leg);
      const brace=add(merge([tube(V(0,-.55,0),V(-k*1.05,-.1,.1),.055),tube(V(0,-.55,-.08),V(-k*.7,-.12,-.35),.035)]),gearBay,leg);
      const low=new T.Group();leg.add(low);
      add(merge([tube(V(0,-1.0,0),V(0,-2.2,0),.092)]),chrome,low); add(merge([tube(V(-.62,-2.365,0),V(.62,-2.365,0),.085),tube(V(0,-2.2,0),V(0,-2.45,0),.15)]),gearBay,low);
      /* brake packs, torque links, hoses */
      add(merge([-1,1].map(s=>[new T.CylinderGeometry(.24,.24,.18,24),M(s*.27,-2.365,0,0,0,PI/2)])),steel,low);
      const lk=[tube(V(0,-1.3,.17),V(0,-1.72,.46),.035,.025),tube(V(0,-1.72,.46),V(0,-2.2,.14),.025,.035)];add(merge(lk),steel,low);
      const hose=c=>new T.TubeGeometry(new T.CatmullRomCurve3(c),24,.012,6);add(merge([hose([V(.12,-.3,.1),V(.18,-1.2,.2),V(.2,-1.8,.28),V(.3,-2.25,.15)]),hose([V(-.12,-.3,.1),V(-.18,-1.2,.2),V(-.2,-1.8,.28),V(-.3,-2.25,.15)])]),black,leg,false);
      /* leg door */
      const dg=new T.PlaneGeometry(.95,1.75,1,4);dg.rotateY(PI/2);add(dg,mDoor,leg).position.set(k*.27,-.82,0);
      for(const s of [-1,1]){const w=wheel(R,.42);w.position.set(s*.463,-2.365,0);low.add(w);api.wheels.push({w,R});}
      api.legs.push({leg,low,k,brace,type:'main'});
      /* bay and inboard door on the belly fairing */
      const bx=k*.92,by=1.545;const bay=add(new T.PlaneGeometry(1.45,1.7),black,g,false);bay.rotation.x=PI/2;bay.position.set(bx,by,.1);bay.visible=false;
      const dp=new T.Group();dp.position.set(k*.16,by-.012,.1);g.add(dp);const q=add(AL.rbox(1.5,.03,1.75,.012),mDoor,dp);q.position.x=k*.75;api.legs[api.legs.length-1].bay=bay;api.legs[api.legs.length-1].door=dp;}
  }
  { /* nose */
    const R=.381,piv=new T.Group(),NY=2.42;piv.position.set(0,NY,5.07-S0);g.add(piv);const leg=new T.Group();piv.add(leg);
    add(merge([tube(V(0,.1,0),V(0,-1.05,0),.095,.11),tube(V(-.42,0,0),V(.42,0,0),.06),tube(V(0,-.85,-.05),V(.0,.0,-.95),.045),tube(V(.12,-.4,0),V(.36,-.02,.0),.03),tube(V(-.12,-.4,0),V(-.36,-.02,0),.03)]),gearBay,leg);
    const low=new T.Group();leg.add(low);add(merge([tube(V(0,-.9,0),V(0,-1.95,0),.062)]),chrome,low);add(merge([tube(V(-.36,-2.039,0),V(.36,-2.039,0),.05),tube(V(0,-1.85,0),V(0,-2.1,0),.09),tube(V(0,-2.0,0),V(0,-2.0,-.32),.03)]),gearBay,low);
    add(merge([tube(V(0,-1.0,.1),V(0,-1.4,.3),.024),tube(V(0,-1.4,.3),V(0,-1.88,.07),.024)]),steel,low);
    for(const s of [-1,1]){const w=wheel(R,.22);w.position.set(s*.25,-2.039,0);low.add(w);api.wheels.push({w,R});}
    /* taxi and take-off lights */
    const li=[];for(const s of [-1,1])li.push([new T.CylinderGeometry(.1,.07,.1,20),M(s*.17,-.62,-.12,PI/2)]);add(merge(li),steel,leg);
    api.noseLamp=[];for(const s of [-1,1]){const l=add(new T.CircleGeometry(.088,20),new T.MeshBasicMaterial({color:'#cfd8dc'}),leg,false);l.position.set(s*.17,-.62,-.175);l.rotation.y=PI;AL.acMats.push(l.material);api.noseLamp.push(l);}
    const ng={leg,low,type:'nose',doors:[]};api.legs.push(ng);api.noseLeg=low;
    /* four doors: forward pair cycles, aft pair stays open with the gear */
    for(const [s0,s1,kind] of [[3.0,4.72,'fwd'],[4.76,5.5,'aft']])for(const k of [-1,1]){const y0=P(s0,PI).y,y1=P(s1,PI).y,sm=(s0+s1)/2;const hx=.36;const yk=P(sm,PI-Math.asin(hx/AL.sec(sm).w)).y;
      const d=new T.Group();d.position.set(k*hx,yk-.012,sm-S0);g.add(d);const q=new T.PlaneGeometry(hx,s1-s0,2,2);q.rotateX(-PI/2);q.translate(-k*hx/2,0,0);const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+k*hx,s=p.getZ(i)+sm;p.setY(i,P(s,PI-Math.asin(x/AL.sec(s).w)).y-yk-.004);}q.computeVertexNormals();add(q,mDoor,d);ng.doors.push({d,k,kind});}
    const bs=[];for(let i=0;i<=8;i++){const s=lerp(3,5.5,i/8);bs.push([-.35,-.17,0,.17,.35].map(x=>P(s,PI-Math.asin(x/AL.sec(s).w)).clone().add(V(0,-.004,0))));}
    ng.bay=add(AL.loft(bs,{closed:false,caps:false}),mat('#101314',.9,0,{side:T.DoubleSide}),g,false);
  }

  /* ----- doors ----- */
  for(const d of AL.DOORS){
    const grp=new T.Group(),sm=(d.s0+d.s1)/2;g.add(grp);
    const rows=AL.ROWS.filter(r=>r.y!==undefined&&r.y<=d.y1+1e-6&&r.y>=d.y0-1e-6), gp=.012;
    const sL=d.type==='exit'?[d.s0+gp,d.win-.2,d.win+.2,d.s1-gp]:lin(d.s0+gp,d.s1-gp,d.type==='cargo'?4:2);
    const rr=[],win=d.win?[d.win]:[];
    add(AL.skin({sL,rows,sides:[d.side],win,rings:rr}),mBody,grp);
    const inM=AL.interiorize(mat(d.type==='cargo'?'#b9c4a4':'#e8e6e0',.6)); const inn=add(AL.skin({sL,rows,sides:[d.side],win,inset:d.type==='exit'?.1:.13,inward:true,hole:[.16,.235]}),inM,grp);
    /* edge of the plug */
    {const e=[];const A=(s,y,i)=>P(s,d.side*AL.rowTh(rows[0].y===y?rows[0]:rows[rows.length-1],s),i).clone();const ins=d.type==='exit'?.1:.13;const s0=sL[0],s1=sL[sL.length-1];
      const quad=(a,b,c,f)=>e.push(a,b,c,a,c,f);for(const y of [rows[0].y,rows[rows.length-1].y])quad(A(s0,y,0),A(s1,y,0),A(s1,y,ins),A(s0,y,ins));
      for(const s of [s0,s1])for(let i=0;i<rows.length-1;i++){const p=(r,n)=>P(s,d.side*AL.rowTh(r,s),n).clone();quad(p(rows[i],0),p(rows[i+1],0),p(rows[i+1],ins),p(rows[i],ins));}
      const eg=new T.BufferGeometry().setFromPoints(e);eg.computeVertexNormals();add(eg,mat('#9aa39a',.5,.3,{side:T.DoubleSide}),grp);}
    if(d.win)for(const r of rr){add(merge([strip(r,.1)]),mReveal,grp,false);const q=add(merge([fan(r,.03)]),glass,grp,false);q.renderOrder=3;}
    const at=(s,y,i)=>P(s,d.side*AL.thAt(s,y),i).clone();
    if(d.type==='pax'){ /* porthole, exterior handle, interior handle, slide pack, assist handle, hinge arm */
      const n=at(sm,.62,-.004),q=add(new T.CircleGeometry(.075,24),black,grp,false);q.position.copy(n);q.rotation.y=d.side*PI/2;q.rotateX(-.0);q.lookAt(n.clone().add(V(d.side,.3,0)));
      const h=at(sm+.16,.12,-.012);const hb=add(AL.rbox(.03,.05,.24,.012),steel,grp);hb.position.copy(h);
      const sp=add(AL.rbox(.2,.42,.66,.06,3),mat('#d5d2c8',.7),grp);sp.position.copy(at(sm,-.2,.24));const lab=add(new T.PlaneGeometry(.42,.12),new T.MeshStandardMaterial({map:canvas(256,72,(c,W,H)=>{c.fillStyle='#c81e1e';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.font='700 34px Arial';c.textAlign='center';c.fillText('SLIDE ARMED',W/2,49);}),roughness:.7}),grp,false);AL.acMats.push(lab.material);lab.position.copy(at(sm,-.12,.345));lab.rotation.y=-d.side*PI/2;
      const ih=add(AL.rbox(.045,.055,.42,.02),mat('#c4c9cc',.3,.8),grp);ih.position.copy(at(sm+.05,.5,.18));ih.rotation.x=.35;const iw=add(new T.TorusGeometry(.09,.014,8,24),steel,grp);iw.position.copy(at(sm,.62,.14));iw.rotation.y=PI/2;
      const arm=add(AL.rbox(.05,.09,.7,.02),steel,g);arm.visible=false;d.arm=arm;
    }
    if(d.type==='exit'){const ih=add(AL.rbox(.04,.05,.26,.015),mat('#d43a2a',.4),grp);ih.position.copy(at(sm,.97,.13));const eh=add(AL.rbox(.02,.05,.2,.008),steel,grp);eh.position.copy(at(sm,.98,-.006));}
    if(d.type==='cargo'){const h=at(sm,-1.5,-.012);const hb=add(AL.rbox(.03,.05,.3,.012),steel,grp);hb.position.copy(h);const rib=[];for(let i=0;i<5;i++)for(let j=0;j<6;j++){const s=lerp(d.s0+.12,d.s1-.12,i/4),y=lerp(d.y0+.1,d.y1-.1,j/5),q=at(s,y,.15);rib.push([new T.BoxGeometry(.05,.26,.04),M(q.x,q.y,q.z,0,0,-d.side*(AL.thAt(s,y)-PI/2))]);}add(merge(rib),steel,grp);}
    const st={...d,group:grp,open:0,target:0}; api.doors.push(st);
    const hinge=at(sm,d.type==='cargo'?d.y1:d.y1,.02), N=V(d.side,0,0);
    st.apply=()=>{const o=st.open;grp.position.set(0,0,0);grp.rotation.set(0,0,0);
      if(d.type==='pax'){const a=smooth(0,.25,o),b=smooth(.2,1,o),an=b*PI/2;grp.position.set(d.side*(a*.16+Math.sin(b*PI)*.26+b*.09),a*.045,-(1-Math.cos(an))*.55-Math.sin(an)*.42);
        d.arm.visible=o>.12;if(d.arm.visible){d.arm.position.set(d.side*(1.93+.1*b+Math.sin(b*PI)*.12),CY+.42,d.s0-S0-.02-.12*b);d.arm.rotation.y=d.side*(1-b)*-.9;}}
      else{const ang=(d.type==='cargo'?1.95:2.3)*smooth(d.type==='exit'?.12:0,1,o)*d.side, off=d.type==='exit'?smooth(0,.2,o)*.1:0;
        const c=Math.cos(ang),s=Math.sin(ang);grp.rotation.z=ang;grp.position.set(hinge.x-(hinge.x*c-hinge.y*s)+N.x*off,hinge.y-(hinge.x*s+hinge.y*c),0);}
    };
    st.toggle=v=>{st.target=v===undefined?(st.target>.5?0:1):v;AL.play&&AL.play('door');};
    grp.traverse(m=>{if(m.isMesh)AL.tap(m,()=>(st.target>.5?'Close ':'Open ')+d.name.toLowerCase(),()=>st.toggle());});
  }
  /* door frames */
  {const fr=[];for(const d of AL.DOORS){const s=d.side,dep=.13;const pr=(st,y,i)=>P(st,s*AL.thAt(st,y),i).clone();const e=[],quad=(a,b,c,f)=>e.push(a,b,c,a,c,f);
     for(const y of [d.y0,d.y1])quad(pr(d.s0,y,0),pr(d.s1,y,0),pr(d.s1,y,dep),pr(d.s0,y,dep));
     for(const st of [d.s0,d.s1])for(let i=0;i<8;i++){const a=lerp(d.y0,d.y1,i/8),b=lerp(d.y0,d.y1,(i+1)/8);quad(pr(st,a,0),pr(st,b,0),pr(st,b,dep),pr(st,a,dep));}
     const q=new T.BufferGeometry().setFromPoints(e);q.computeVertexNormals();fr.push(q);}add(merge(fr),mat('#aab3b0',.45,.4,{side:T.DoubleSide}));}

  /* ----- antennas, probes, drains, lights ----- */
  {const an=[];const blade=(s,th,h,c)=>{const p=P(s,th).clone(),l=[];for(const u of [0,1])l.push([V(-.018*(1-u*.6),u*h-.02,-c/2+u*c*.35),V(0,u*h-.02,-c/2+u*c*.35-.03),V(.018*(1-u*.6),u*h-.02,-c/2+u*c*.35),V(.012*(1-u*.6),u*h-.02,c/2),V(-.012*(1-u*.6),u*h-.02,c/2)]);an.push([AL.loft(l),M(p.x,p.y,p.z,0,0,-th)]);};
   blade(7.4,0,.34,.36);blade(24.8,PI,.34,.36);blade(9.2,PI,.2,.24);blade(10.2,PI,.12,.2);blade(26.2,0,.22,.3);
   an.push([new T.SphereGeometry(1,20,10),M(0,CY+2.05,20.2-S0,0,0,0,.34,.16,1.25)]);
   add(merge(an),white);
   const pr=[];for(const k of [-1,1])for(const [s,y] of [[1.55,-.55],[1.75,-.75],[2.9,-.85]]){const p=P(s,k*AL.thAt(s,y),-.05).clone();pr.push([new T.CylinderGeometry(.011,.016,.2,8),M(p.x+k*.04,p.y,p.z-.03,PI/2)]);pr.push([AL.rbox(.12,.025,.07,.01),M(p.x-k*.01,p.y,p.z+.03)]);}
   for(const s of [9.9,22.8])pr.push([new T.CylinderGeometry(.018,.03,.22,8),M(0,1.8,s-S0,.5)]);
   add(merge(pr),steel);}
  const spr=canvas(128,128,c=>{const d=c.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.12,'rgba(255,255,255,.75)');d.addColorStop(.35,'rgba(255,255,255,.18)');d.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=d;c.fillRect(0,0,128,128);});AL.glowTex=spr;
  const light=(col,p,size)=>{const s=new T.Sprite(new T.SpriteMaterial({map:spr,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));s.position.copy(p);s.scale.setScalar(size);s.renderOrder=5;g.add(s);const b=new T.Mesh(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:col}));b.position.copy(p);g.add(b);AL.acMats.push(b.material);return {s,b,base:p.clone(),size};};
  const tp=api.tip, tw=V(17.05,wing.y(16.6)+.08,wing.le(16.6)-S0+.05);
  const nav=[light('#ff2b1c',V(-tw.x,tw.y,tw.z),.9),light('#25ff62',tw.clone(),.9),light('#fff4e0',V(0,CY+1.42,37.6-S0),.7)];
  const strobes=[light('#ffffff',V(-tw.x,tw.y+.02,tw.z+.35),4.5),light('#ffffff',V(tw.x,tw.y+.02,tw.z+.35),4.5),light('#ffffff',V(0,CY+1.1,37.6-S0),3.5)];
  const beac=[light('#ff2416',V(0,CY+2.13,13.6-S0),2.6),light('#ff2416',V(0,1.5,14.6-S0),2.6)];
  const land=[light('#fffaf0',V(-api.rootLight.x,api.rootLight.y,api.rootLight.z),5),light('#fffaf0',api.rootLight.clone(),5),light('#fffaf0',V(0,1.8,4.8-S0),4)];
  const setL=(l,v)=>{if(AL.cutting&&l.base.x>1||AL.camIn&&Math.abs(l.base.x)<3)v=0;l.s.material.opacity=v;l.s.visible=v>.01;l.b.visible=v>.3;};

  /* ----- the airline's colours: AL.LIVERIES come from m_planes.js. Painted one piece per frame, so changing aircraft does not stall ----- */
  api.livery=0; let jobs=[]; const redo=(t,f)=>{const c=t.image.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;f(c,t.image.width,t.image.height);t.needsUpdate=true;};
  /* a large picture goes to the graphics card in strips, one per frame: painted first (off screen), then sent. The small versions for the distance are made with the last strip */
  const strips=(t,n,f)=>{ const c=t.image,W=c.width,h=c.height/n; let sm=null; return [()=>{const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;f(q,W,c.height);sm=canvas(W,h,()=>{});sm.flipY=t.flipY;},
    ...Array.from({length:n},(_,k)=>()=>{sm.image.getContext('2d').drawImage(c,0,-k*h);t.generateMipmaps=k===n-1;AL.app.ren.copyTextureToTexture({x:0,y:c.height-(k+1)*h},sm,t);t.generateMipmaps=true;})]; };
  api.setLivery=(id,now)=>{ const o=(AL.LIVERIES||[])[id]; if(!o||id===api.livery)return false; api.livery=id; o.dark=o.base==='#2f2059'; const pf=o.name==='Puffin';
    const big=(t,n,f)=>now||!AL.app?[()=>redo(t,f)]:strips(t,n,f);
    jobs=[...big(bodyMap,8,(c,W,H)=>paint(c,W,H,0,AL.LEN,o)),...big(nm.map,2,nm.draw(o)),
      ()=>{ redo(tail,pf?drawTail:(c,W,H)=>{c.setTransform(W/8*8.2/640,0,0,H/384,0,0);c.lineCap='butt';o.fin(c,640,384);c.setTransform(1,0,0,1,0,0);});
        mNac.color.set(o.eng);mNacW.color.set(pf?L.white:o.eng);mFair.color.set(o.belly);mTip.color.set(pf?L.deep:o.wl);mHot.color.set(pf?L.hot:o.wl);
        for(const [t,sd] of badges)redo(t,(c,W)=>{c.clearRect(0,0,W,W);if(pf)AL.puffin(c,128,120,2,sd>0);else{c.setTransform(W/300,0,0,W/300,0,0);c.lineCap='butt';o.badge(c,150);c.setTransform(1,0,0,1,0,0);}}); }];
    if(now){for(const j of jobs)j();jobs=[];} return true; };
  api.paintStep=()=>{const j=jobs.shift();if(j)j();return jobs.length;};

  /* ----- animate ----- */
  const flapX=[[0,0],[10,.62],[15,.76],[20,.85],[35,1]], ext=a=>{for(let i=1;i<flapX.length;i++)if(a<=flapX[i][0]){const [x0,y0]=flapX[i-1],[x1,y1]=flapX[i];return lerp(y0,y1,(a-x0)/(x1-x0));}return 1;};
  let wa=[0,0],tm=0; const D=PI/180;
  api.update=(dt,S)=>{
    if(jobs.length)api.paintStep(); tm+=dt; flex.uAcInv.value.copy(g.matrixWorld).invert();
    const lift=clamp(S.ias/135)**2*(S.ra>1||S.pitch>1?1:.45)*(1-S.spoiler*.6), tgt=lerp(-.18,1.15,lift)+(S.ra>1?Math.sin(tm*2.1)*.035:S.gs>10?Math.sin(tm*7)*.02:0); flex.uFlex.value+= (tgt-flex.uFlex.value)*Math.min(1,dt*2.5);
    [[kinL,-1],[kin,1]].forEach(([K,side])=>{for(const k of K){const m=k.me,f=S.flap*D,e=ext(S.flap);
      if(k.type==='flap'||k.type==='track'){const r=k.type==='track'?f*.75:f;m.rotation.x=r;m.position.z=e*k.ch*(k.type==='track'?.035:.155);m.position.y=-e*k.ch*(k.type==='track'?.02:.032);}
      else if(k.type==='slat'){const q=S.slat/27;m.rotation.x=-q*20*D;m.position.z=-q*(.16+.045*k.ch);m.position.y=-q*(.05+.022*k.ch);}
      else if(k.type==='ail'){m.rotation.x=(-side*S.stickX*22+(S.flap>5?5:0))*D*1;}
      else if(k.type==='spoil'){let a=S.spoiler*50; if(k.idx>0&&S.ra>1)a=Math.max(a,clamp(side*S.stickX-.12)*28);m.rotation.x=-a*D;}
    }});
    api.rudder.rotation.x=S.rudder*24*D; for(const e of api.elev)e.rotation.x=-S.stickY*20*D; api.stab.rotation.x=(S.trim||0)*D;
    for(let i=0;i<2;i++){const F=api.fans[i],w=S.n1[i]/100;wa[i]+=dt*Math.min(w*70,w>.35?23+w*9:99);F.fan.rotation.z=-wa[i];F.disc.material.opacity=smooth(.16,.42,w)*.72;F.glow.material.opacity=clamp((S.egt[i]-250)/500)*.8;api.sleeves[i].position.z=S.rev[i]*.5;}
    /* gear: doors open, legs travel, doors close */
    const G=S.gear, trans=clamp(Math.min(G,1-G)*9), legT=smooth(.14,.86,G);
    for(const l of api.legs){const up=1-legT;if(l.type==='main'){l.leg.rotation.z=-l.k*up*88*D;l.brace.visible=up<.35;l.door.rotation.z=l.k*-trans*86*D;l.bay.visible=trans>.02;}
      else{l.leg.rotation.x=up*-98*D*-1*-1;l.low.rotation.y=(S.steer||0);for(const q of l.doors)q.d.rotation.z=q.k*-(q.kind==='fwd'?trans:smooth(0,.12,G))*88*D*-1*-1;l.bay.visible=G>.01;}
      l.low.position.y=-(S.strut||0)*(l.type==='main'?1:.7);}
    const wv=S.gs*.5144*(S.wheelDir||1);for(const {w,R} of api.wheels){w.userData.v=S.ra>0.5?(w.userData.v||0)*Math.exp(-dt*.9):wv/R;w.rotation.x-=w.userData.v*dt;}
    for(const d of api.doors)if(d.open!==d.target){d.open=AL.toward(d.open,d.target,dt/(d.type==='pax'?2.2:d.type==='cargo'?3.5:1.6));d.apply();}
    /* lights; wing-mounted ones follow the flex */
    const dy=flex.uFlex.value*((tw.x-2)/15)**2;for(const l of [nav[0],nav[1],strobes[0],strobes[1]]){l.s.position.y=l.b.position.y=l.base.y+dy;}
    const n=.45+.55*S.night;nav.forEach(l=>setL(l,S.nav*n));const p=tm%1.25;const fl=(p<.05||(p>.14&&p<.19))?1:0;strobes.forEach((l,i)=>setL(l,S.strobe*(i<2?fl:(p>.6&&p<.66?1:0))*(.75+.25*S.night)));
    const b=tm%1.05;beac.forEach((l,i)=>setL(l,S.beacon*Math.max(0,1-Math.abs(b-(i?.6:.1))*9)));land.forEach((l,i)=>setL(l,(i<2?S.landing:Math.max(S.taxi*.7,S.landing)*S.gear)*(.55+.45*S.night)));
    api.noseLamp.forEach((l,i)=>l.material.color.set(S.taxi||S.landing?'#ffffff':'#9aa6ab'));
  };
  g.updateMatrixWorld(true);
  return api;
};
}
