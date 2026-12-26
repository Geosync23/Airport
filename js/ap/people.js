/* Everybody at Puffin Bay. AL.buildPeople() -> {group, cabinGroup, update(dt,sim), pick(raycaster), setHighlight(i)}
   One toy figure, posed in the vertex shader. Three densities: near (all details), mid, far. Needs m_kit.js. */
AL.buildPeople=()=>{
const T=THREE,K=AL.MK,M=AL.M,PI=Math.PI,TAU=PI*2,U=K.U;
const group=new T.Group(); group.name='people'; const cabinGroup=new T.Group(); cabinGroup.name='cabinPeople';
/* ------------------------------------------------ figure: 1.70 m, faces -z, right hand +x */
const HIP=.78,KNEE=.4,SH=1.2,EL=.95,NK=1.27, SX=.215,LX=.092;
// parts
const TOR=0,HEAD=1,UAR=2,FAR=3,UAL=4,FAL=5,THR=6,SHR=7,THL=8,SHL=9,TRAIL=10,CASE=11,TROL=12,HELD=13,HANG=14,SKIRT=15,HAIR=16,HATS=17;
// colour slots (texels of the per-person row)
const C={skin:0,hair:1,top:2,bot:3,shoe:4,band:5,sleeve:6,shin:7,bag:8,hat:9,acc:10,pack:11, black:12,white:13,grey:14,reflect:15,wand:16,screen:17,cup:18,blush:19,dark:20,gold:21,shop:22,pillow:23,steel:24};
// variants: bits 1..23 in mask A, 24.. in mask B
const V={short:1,bob:2,bun:3,curly:4,pony:5,long:6,cap:7,peak:8,chef:9,ears:10,helmet:11,beanie:12,skirt:13,scarf:14,tie:15,epau:16,apron:17,badge:18,glasses:19,beard:20,hood:21,belt:22,bow:23,
  pack:24,roller:25,suit:26,coffee:27,phone:28,shop:29,pillow:30,trolley:31,wands:32,bun2:33,snack:34};
const bit=v=>1<<((v-1)%23);
const maskOf=(...l)=>{let a=0,b=0;for(const v of l) v<24?a|=bit(v):b|=bit(v);return[a,b];};
const lathe=(pts,n,sz=1)=>{ const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),n); g.scale(1,1,sz); g.rotateY(PI/n); return g; };
const figure=(lod)=>{           // 0 near, 1 mid, 2 far
  const b=new K.Bag(), near=lod===0, far=lod>=2, n=near?10:far?5:7, limb=near?6:4;
  const P=(part,slot,vr,fn)=>b.set({part,slot,vr:vr||0},fn);
  if(lod===3){ const bx=(w,h,d,x,y,z,o=true)=>{ const g=o?new T.CylinderGeometry(.75,.75,1,3,1,o):new T.CylinderGeometry(.7071,.7071,1,4,1,o); g.rotateY(PI/4); b.add(g,0xffffff,M(x,y,z,0,0,0,w,h,d)); };
    for(const s of[1,-1]){ P(s>0?THR:THL,C.bot,0,()=>bx(.16,.4,.16,s*LX,.6,0)); P(s>0?SHR:SHL,C.shin,0,()=>bx(.13,.4,.15,s*LX,.2,0)); P(s>0?UAR:UAL,C.sleeve,0,()=>bx(.1,.5,.11,s*SX,.97,0)); }
    P(TOR,C.top,0,()=>b.add(lathe([[.17,.76],[.2,1.1],[0,1.27]],4,.8))); P(HEAD,C.skin,0,()=>b.sph(0xffffff,0,1.46,0,.18,.2,.18,5,3)); P(HEAD,C.hair,0,()=>b.add(new T.ConeGeometry(.23,.24,5,1,true),0xffffff,M(0,1.58,.035,.2)));
    P(TRAIL,C.bag,V.roller,()=>bx(.34,.55,.2,0,.32,0,false)); return b; }
  const cap=(x,y0,y1,r0,r1,o={})=>{ // limb: y1 top, y0 bottom
    const L=y1-y0; const p=far?[[r0*.8,0],[r0,L*.2],[r1,L*.9],[0,L+r1*.35]]:near?[[0,-r0*.55],[r0*.8,-r0*.2],[r0,L*.16],[(r0+r1)/2,L*.55],[r1,L*.86],[r1*.72,L+r1*.3],[0,L+r1*.55]]:[[0,-r0*.4],[r0,L*.12],[r1,L*.88],[0,L+r1*.5]];
    b.add(lathe(p,limb),0xffffff,M(x,y0,o.z||0)); };
  // legs
  for(const s of[1,-1]){ const x=s*LX, th=s>0?THR:THL, sh=s>0?SHR:SHL;
    P(th,C.bot,0,()=>cap(x,KNEE,HIP,.074,.092));
    P(sh,C.shin,0,()=>cap(x,.09,KNEE,.058,.072));
    P(sh,C.shoe,0,()=>{ if(far) b.box(0xffffff,.12,.09,.24,x,.045,-.045); else if(near){ b.sph(0xffffff,x,.062,-.05,.074,.062,.142,8,5); b.box(0xb9b9b9,.13,.03,.26,x,.015,-.05); } else b.rbox(0xffffff,.128,.1,.25,x,.05,-.05,.04); }); }
  // torso with a coloured band (stripes, reflective tape) across the chest
  const tor=(a,b0)=>lathe(a,n,.74);
  if(far){ P(TOR,C.top,0,()=>b.add(tor([[.15,.72],[.19,.8],[.185,1],[.2,1.12],[.12,1.26],[0,1.28]]))); }
  else { P(TOR,C.bot,0,()=>b.add(tor([[0,.69],[.13,.7],[.178,.76],[.182,.83]])));
    P(TOR,C.top,0,()=>{ b.add(tor([[.19,.81],[.196,.86],[.188,.96]])); b.add(tor([[.196,1.06],[.2,1.13],[.176,1.2],[.105,1.255],[.07,1.27]])); if(near) b.add(tor([[.19,.81],[.165,.815]])); });
    P(TOR,C.band,0,()=>b.add(tor([[.188,.96],[.196,1.06]]))); }
  // arms
  for(const s of[1,-1]){ const x=s*SX, u=s>0?UAR:UAL, f=s>0?FAR:FAL;
    P(u,C.top,0,()=>cap(x,EL,SH-.02,.052,.066));
    P(f,C.sleeve,0,()=>cap(x,.8,EL,.045,.051));
    P(f,C.skin,0,()=>{ if(far) b.box(0xffffff,.075,.09,.075,x,.765,0); else b.sph(0xffffff,x,.755,-.005,.048,.058,.05,near?7:5,near?5:4); if(near) b.sph(0xffffff,x-s*.03,.77,-.035,.018,.032,.02,5,4); }); }
  // head
  P(TOR,C.skin,0,()=>{ if(!far) b.cyl(0xf0e4dc,.062,.1,0,1.27,0,0,0,limb); });
  P(HEAD,C.skin,0,()=>{ if(far) b.sph(0xffffff,0,1.46,0,.175,.195,.175,6,4); else b.sph(0xffffff,0,1.46,0,.176,.196,.176,near?14:8,near?10:6);
    if(near){ b.sph(0xf2dcd2,0,1.435,-.178,.024,.02,.026,6,4); for(const s of[1,-1]) b.sph(0xf0ddd4,s*.174,1.45,.005,.022,.038,.03,5,4); } });
  if(near){ const disc=(x,y,rx,ry,slot,off=.004)=>{ const z=-Math.sqrt(Math.max(0,1-(x/.176)**2-((y-1.46)/.196)**2))*.176-off; const N_=new T.Vector3(x/.031,(y-1.46)/.0384,z/.031).normalize(),X_=new T.Vector3(0,1,0).cross(N_).normalize(),Y_=N_.clone().cross(X_); P(HEAD,slot,0,()=>{ const g=new T.CircleGeometry(1,8); b.add(g,0xffffff,new T.Matrix4().makeBasis(X_,Y_,N_).scale(new T.Vector3(rx,ry,1)).setPosition(x,y,z)); }); };
    for(const s of[1,-1]){ disc(s*.062,1.475,.019,.027,C.dark,.005); disc(s*.056,1.485,.007,.008,C.white,.008); disc(s*.102,1.425,.027,.018,C.blush,.003); disc(s*.064,1.522,.026,.0065,C.hair,.004);}
    P(HEAD,C.dark,0,()=>{ const pts=[]; for(let i=0;i<=5;i++){ const a=(i/5-.5)*1.5,x=Math.sin(a)*.045,y=1.398-Math.cos(a)*.017+.006; pts.push([x,y,-Math.sqrt(1-(x/.176)**2-((y-1.46)/.196)**2)*.176-.002]); } b.tube(0x9a5148,.0045,pts,6,3); }); }
  else if(!far) for(const s of[1,-1]) P(HEAD,C.dark,0,()=>b.box(0xffffff,.032,.046,.012,s*.062,1.475,-.166));
  /* hair and soft hats share one grid each; the shader gives it the shape of the style (see HS in the shader). pivot = angle, fraction */
  const shell=()=>{ const A=near?12:far?5:7,B=near?5:far?2:3,p=[],id=[]; for(let i=0;i<=A;i++) for(let j=0;j<=B;j++) p.push(i/A*TAU,j/B,0);
    for(let i=0;i<A;i++)for(let j=0;j<B;j++){ const a=i*(B+1)+j,c=a+B+1; if(j)id.push(a,c,a+1); id.push(a+1,c,c+1); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(p.length),3)); g.setIndex(id); return g; };
  P(HAIR,C.hair,0,()=>b.add(shell())); if(!far) P(HATS,C.hat,0,()=>b.add(shell()));
  const H=(v,fn)=>P(HEAD,C.hair,v,fn);
  if(far){ P(HEAD,C.hat,V.cap,()=>b.cyl(0xffffff,.235,.17,0,1.635,.01,0,0,7,.62)); P(TOR,C.pack,V.pack,()=>b.box(0xffffff,.28,.38,.16,0,1.02,.22)); P(TRAIL,C.bag,V.roller,()=>b.box(0xffffff,.34,.5,.2,0,.32,0)); P(CASE,C.bag,V.suit,()=>b.box(0xffffff,.28,.66,.45,0,.4,0)); P(TROL,C.steel,V.trolley,()=>b.box(0xffffff,.6,.12,.95,0,.25,0)); P(SKIRT,C.bot,V.skirt,()=>b.add(lathe([[.24,.46],[.19,.8]],5,.85))); return b; }
  H(V.short,()=>{ if(near) b.sph(0xffffff,.05,1.63,-.09,.085,.045,.07,7,4); });
  H(V.bob,()=>{ if(near) for(const s of[1,-1]) b.sph(0xffffff,s*.155,1.4,.02,.055,.12,.1,6,5); });
  H(V.curly,()=>{ if(near) for(let i=0;i<9;i++){ const a=i*2.4,t=.45+i%3*.42; b.sph(0xf4f4f4,.215*Math.sin(t)*Math.sin(a),1.48+.235*Math.cos(t),.05+.19*Math.sin(t)*Math.cos(a)*.8,.068,.062,.068,5,4); } });
  H(V.bun,()=>{ b.sph(0xf0f0f0,0,1.6,.17,.075,.07,.07,near?8:5,near?6:4); });
  H(V.bun2,()=>{ for(const s of[1,-1]) b.sph(0xf0f0f0,s*.13,1.63,.05,.06,.06,.06,near?7:5,4); });
  H(V.pony,()=>{ b.add(lathe([[0,-.3],[.045,-.2],[.062,-.06],[.03,.02],[0,.04]],near?7:4),0xf0f0f0,M(0,1.56,.215,-.25)); });
  H(V.long,()=>{ b.add(lathe([[0,-.36],[.12,-.33],[.165,-.15],[.15,0],[0,.06]],near?10:6,.55),0xf6f6f6,M(0,1.47,.085)); });
  P(HEAD,C.hair,V.beard,()=>{ const g=new T.SphereGeometry(1,near?10:6,4,PI*.06,PI*.88,PI*.62,PI*.38); g.rotateY(PI); b.add(g,0xf2f2f2,M(0,1.462,0,0,0,0,.184,.206,.187)); });
  // hats
  P(HEAD,C.hat,V.cap,()=>{ b.add(lathe([[0,.012],[.1,.01],[.112,-.004],[0,-.008]],near?10:6),0xe4e4e4,M(0,1.545,-.2,.12,0,0,1.05,1,1.1)); });
  P(HEAD,C.hat,V.beanie,()=>{ b.sph(0xffffff,0,1.71,0,.05,.05,.05,6,4); });
  P(HEAD,C.hat,V.peak,()=>{ b.add(lathe([[.178,1.56],[.185,1.6],[.235,1.665],[.2,1.7],[0,1.715]],near?14:8)); });
  P(HEAD,C.gold,V.peak,()=>{ b.cyl(0xffffff,.19,.036,0,1.578,0,0,0,near?14:8); if(near) b.sph(0xffffff,0,1.63,-.215,.026,.026,.012,6,4); });
  P(HEAD,C.dark,V.peak,()=>b.add(lathe([[0,.01],[.12,.008],[.13,-.006],[0,-.01]],near?10:6),0xffffff,M(0,1.552,-.15,.28,0,0,1.1,1,.95)));
  P(HEAD,C.white,V.chef,()=>{ b.cyl(0xf2f2f2,.17,.1,0,1.62,0,0,0,near?12:7); for(let i=0;i<(near?5:1);i++){ const a=i/5*TAU; near?b.sph(0xffffff,.09*Math.sin(a),1.75,.09*Math.cos(a),.105,.1,.105,7,5):b.sph(0xffffff,0,1.75,0,.19,.11,.19,7,4);} });
  P(HEAD,C.hat,V.helmet,()=>{ b.add(lathe([[.2,.012],[.27,-.006],[.2,-.012]],near?12:7),0xe8e8e8,M(0,1.53,.03,-.1,0,0,1,1,1.12)); if(near) b.rbox(0xffffff,.03,.05,.32,0,1.7,0,.012); });
  P(HEAD,C.hat,V.ears,()=>{ for(const s of[1,-1]) b.add(K.cbox(.07,.13,.11,.03),0xffffff,M(s*.197,1.45,.005)); });
  P(HEAD,C.dark,V.ears,()=>{ const g=new T.TorusGeometry(.2,.014,4,near?10:6,PI); b.add(g,0xffffff,M(0,1.47,.005,0,0,0,1,1.12,1)); });
  if(near) P(HEAD,C.dark,V.glasses,()=>{ for(const s of[1,-1]) b.add(new T.TorusGeometry(.04,.0065,3,9),0xffffff,M(s*.062,1.475,-.178,0,s*-.3,0)); b.box(0xffffff,.035,.008,.008,0,1.48,-.187); });
  P(HEAD,C.top,V.hood,()=>b.add(lathe([[.1,-.06],[.15,-.02],[.15,.03],[.09,.05]],near?10:6,.8),0xf0f0f0,M(0,1.27,.055,-.45)));
  // clothes
  P(SKIRT,C.bot,V.skirt,()=>b.add(lathe([[.2,.44],[.262,.445],[.225,.62],[.186,.82]],near?12:7,.86)));
  P(TOR,C.acc,V.scarf,()=>{ b.add(lathe([[.075,1.225],[.112,1.235],[.115,1.275],[.075,1.29]],near?10:6,.92)); if(near) b.add(K.cbox(.06,.15,.02,.01),0xf0f0f0,M(.055,1.165,-.143,.18,0,.35)); });
  P(TOR,C.acc,V.tie,()=>{ b.add(K.cbox(.05,.26,.012,.006),0xffffff,M(0,1.09,-.148,.06)); if(near) b.rbox(0xf0f0f0,.042,.04,.03,0,1.232,-.103,.01); });
  if(near) P(TOR,C.white,V.tie,()=>{ for(const s of[1,-1]) b.box(0xffffff,.055,.018,.05,s*.036,1.252,-.075,0,s*.5,s*-.35); });
  P(TOR,C.gold,V.epau,()=>{ for(const s of[1,-1]) for(let i=0;i<(near?3:1);i++) b.box(0xffffff,.016,.014,.075,s*(.135+i*.024),1.232-i*.013,0,0,0,s*-.45); });
  if(near) for(const s of[1,-1]) P(s>0?FAR:FAL,C.gold,V.epau,()=>{ for(let i=0;i<3;i++) b.cyl(0xffffff,.0505,.01,s*SX,.835+i*.022,0,0,0,7); });
  P(TOR,C.acc,V.apron,()=>{ const g=new T.CylinderGeometry(.196,.22,.5,near?8:5,1,true,PI-1.0,2.0); b.add(g,0xffffff,M(0,.83,-.012,0,0,0,1.04,1,.86)); if(near) b.rbox(0xffffff,.17,.2,.02,0,1.14,-.148,.01); });
  if(near) P(TOR,C.gold,V.badge,()=>b.add(K.cbox(.04,.05,.014,.006),0xffffff,M(.085,1.13,-.148)));
  P(TOR,C.dark,V.belt,()=>b.add(lathe([[.192,.83],[.206,.835],[.206,.875],[.192,.88]],near?10:6,.76)));
  P(HEAD,C.acc,V.bow,()=>{ for(const s of[1,-1]) b.add(new T.ConeGeometry(.045,.085,5),0xffffff,M(s*.045+.06,1.665,-.04,0,0,s*PI/2)); });
  // accessories
  P(TOR,C.pack,V.pack,()=>{ b.rbox(0xffffff,.29,.36,.15,0,1.04,.21,.05); b.rbox(0xe6e6e6,.22,.18,.07,0,.97,.3,.03); if(near){ b.box(0x9a9a9a,.2,.012,.012,0,1.06,.337); for(const s of[1,-1]){ b.tube(0xd0d0d0,.018,[[s*.11,1.2,.15],[s*.115,1.262,.03],[s*.12,1.18,-.13],[s*.13,1.0,-.15],[s*.15,.92,.05]],7,4); } } });
  P(TRAIL,C.bag,V.roller,()=>{ b.rbox(0xffffff,.36,.5,.21,0,.33,0,.05); if(near) for(const x of[-.1,0,.1]) b.rbox(0xe8e8e8,.035,.44,.225,x,.33,0,.01); });
  P(TRAIL,C.dark,V.roller,()=>{ for(const s of[1,-1]) b.cyl(0xffffff,.04,.03,s*.13,.04,.07,0,PI/2,near?8:5); });
  P(TRAIL,C.steel,V.roller,()=>{ for(const s of[1,-1]) b.box(0xffffff,.014,.32,.014,s*.09,.73,.08); b.box(0x606468,.2,.03,.03,0,.89,.08); });
  P(CASE,C.bag,V.suit,()=>{ b.rbox(0xffffff,.3,.64,.46,0,.4,0,.06); if(near) for(const z of[-.13,0,.13]) b.rbox(0xe8e8e8,.315,.56,.04,0,.4,z,.01); });
  P(CASE,C.dark,V.suit,()=>{ for(const s of[1,-1]) for(const z of[1,-1]) b.cyl(0xffffff,.04,.03,s*.1,.04,z*.17,0,PI/2,near?7:5); });
  P(CASE,C.steel,V.suit,()=>{ for(const s of[1,-1]) b.box(0xffffff,.014,.16,.014,0,.8,s*.1); b.box(0x606468,.03,.03,.23,0,.89,0); });
  P(HELD,C.white,V.coffee,()=>b.cyl(0xffffff,.037,.1,0,0,0,0,0,near?9:5,1.2)); P(HELD,C.cup,V.coffee,()=>b.cyl(0xffffff,.043,.05,0,.0,0,0,0,near?9:5,1.05)); if(near) P(HELD,C.dark,V.coffee,()=>b.cyl(0xffffff,.046,.014,0,.056,0,0,0,9,.9));
  P(FAL,C.dark,V.phone,()=>b.add(K.cbox(.078,.15,.012,.005),0xffffff,M(-SX,.75,-.065,.1))); P(FAL,C.screen,V.phone,()=>b.add(new T.PlaneGeometry(.066,.13),0xffffff,M(-SX,.75,-.0575,.1)));
  P(HANG,C.shop,V.shop,()=>{ b.rbox(0xffffff,.13,.3,.3,0,-.3,0,.015); }); P(HANG,C.white,V.shop,()=>{ b.box(0xffffff,.134,.1,.16,0,-.3,0); if(near) for(const s of[1,-1]) b.tube(0xffffff,.006,[[s*.05,-.16,-.07],[0,-.02,-.03],[0,-.02,.03],[s*.05,-.16,.07]],6,3); });
  P(TOR,C.pillow,V.pillow,()=>{ const g=new T.TorusGeometry(.125,.058,near?7:5,near?12:8,PI*1.55); g.rotateX(PI/2); g.rotateY(PI/2+PI*1.55/2+PI); b.add(g,0xffffff,M(0,1.285,.015)); });
  P(HELD,C.acc,V.snack,()=>b.sph(0xffffff,0,0,0,.06,.045,.06,7,5));
  P(TROL,C.steel,V.trolley,()=>{ b.box(0xffffff,.56,.03,.9,0,.24,0); for(const s of[1,-1]) b.bar(0xffffff,.018,[s*.27,.24,.42],[s*.27,1.0,.5],3); b.box(0xffffff,.56,.03,.03,0,.5,-.46); });
  P(TROL,C.acc,V.trolley,()=>{ b.box(0xffffff,.6,.05,.05,0,1.0,.5); b.box(0xffffff,.4,.22,.02,0,.62,.47); });
  P(TROL,C.dark,V.trolley,()=>{ for(const s of[1,-1]) for(const z of[-.38,.34]) b.cyl(0xffffff,.07,.045,s*.22,.07,z,0,PI/2,near?7:4); });
  P(TROL,C.bag,V.trolley,()=>{ b.rbox(0xffffff,.44,.24,.68,.02,.385,-.03,.05); (near?b.rbox:b.box).call(b,0xd8d8d8,.42,.22,.56,-.01,.62,-.08,near?.05:0); });
  for(const s of[1,-1]) P(s>0?FAR:FAL,C.wand,V.wands,()=>b.cyl(0xffffff,.024,.36,s*SX,.54,-.02,0,0,near?7:4));
  for(const s of[1,-1]) P(s>0?FAR:FAL,C.dark,V.wands,()=>b.cyl(0xffffff,.028,.08,s*SX,.73,-.02,0,0,near?7:4));
  return b;
};
/* ------------------------------------------------ shader */
const CAP=7200, TW=12*16, look=new Uint8Array(TW*(CAP/16)*4), tex=new T.DataTexture(look,TW,CAP/16,T.RGBAFormat); tex.colorSpace=T.SRGBColorSpace; tex.needsUpdate=true;
const head=`uniform sampler2D uLook; attribute vec4 iP,iQ,iR; attribute vec4 iS1,iS2;
const vec3 FIX[13]=vec3[13](vec3(.012),vec3(.88),vec3(.35),vec3(.80,.84,.80),vec3(1.,.28,.05),vec3(.55,.75,1.),vec3(.30,.15,.07),vec3(.90,.34,.27),vec3(.018,.02,.028),vec3(.85,.52,.10),vec3(.92,.45,.12),vec3(.28,.42,.72),vec3(.55,.58,.60));\n`;
/* iP x y z yaw | iQ phase scale (negative = inside the aircraft: slimmer, smaller head) maskA maskB | iR slot lit lean seed | iS1 armR armL elbR elbL (/PI) | iS2 abd head sit walk (/PI) */
const xf=`
  int part=int(aX.x+.5), slot=int(aR.z+.5), vr=int(aX.w+.5);
  bool on=vr==0; if(!on){ int m=int((vr<24?iQ.z:iQ.w)+.5); on=((m>>((vr-1)%23))&1)==1; }
  if(!on){ P=vec3(0.,-1e3,0.); } else {
  int sl=int(iR.x+.5); vec3 cS=slot<12?texelFetch(uLook,ivec2((sl&15)*12+slot,sl>>4),0).rgb:FIX[slot-12];
  vCol=color*cS; vRM=vec2(slot==8?.35:slot==0?.55:.78,0.); if(slot==24) vRM=vec2(.3,.7);
  bool cab=iQ.y<0.; float k=abs(iQ.y)*(cab?.88:1.), a1=iS1.x*3.14159265, a2=iS1.y*3.14159265, e1=iS1.z*3.14159265, e2=iS1.w*3.14159265, abd=iS2.x*3.14159265, hd=iS2.y*3.14159265, sit=iS2.z, wk=iS2.w, ph=iQ.x;
  float sp=sin(ph), cp=cos(ph), sw=sin(uTime*1.15+iR.w*6.28)*(1.-wk);
  float hs=mix(1.5,1.17,clamp((abs(iQ.y)-.6)/.36,0.,1.)); if(cab) hs*=.9;
  /* legs: thigh pitch and knee bend, blended towards sitting */
  float slope=clamp((.44+.085*k-${KNEE}*k)/(${(HIP-KNEE).toFixed(3)}*k),0.,.36);
  float tS=1.5708-asin(slope), side=(part==6||part==7)?1.:-1.;
  float tw=.56*wk*sp*side, kw=wk*(.12+.95*max(0.,cp*side)), th=mix(tw,tS,sit), kn=mix(kw,tS,sit);
  float hipY=${HIP}*k; float low=min(abs(.56*wk*sp),1.); float drop=mix((1.-cos(low))*${HIP}*k*.8, hipY-(.44+.085*k), sit);
  float shr=0.; if(part==16||part==17){ int m=int(iQ.z+.5), m2=int(iQ.w+.5); vec4 h=vec4(0.); float pf=0.,up=0.;
    if(part==16){ if((m&1)!=0) h=vec4(1.12,2.0,1.02,.6),pf=.02; else if((m&2)!=0) h=vec4(1.15,2.35,.98,.4),pf=.05; else if((m&4)!=0||(m&16)!=0||(m2&512)!=0) h=vec4(1.1,2.1,.98,.6); else if((m&8)!=0) h=vec4(1.28,2.15,1.,.45),pf=.12,up=.012; else if((m&32)!=0) h=vec4(1.14,2.3,.96,.42),pf=.04; }
    else { if((m&64)!=0) h=vec4(1.2,1.5,1.28,.6); else if((m&2048)!=0) h=vec4(1.22,1.62,1.3,.6); else if((m&1024)!=0) h=vec4(1.26,1.75,1.3,.6),up=.01; }
    shr=h.x; float a=position.x,f=.5-.5*cos(a),t=mix(h.z,h.y,pow(max(f,1e-4),h.w))*position.y,w=h.x*(1.+pf*sin(t)); N=normalize(vec3(sin(t)*sin(a),cos(t)*.9,-sin(t)*cos(a))); P=vec3(.176*w*sin(t)*sin(a),1.46+.196*w*cos(t)+up,-.176*w*sin(t)*cos(a)); part=1; }
  float lean=iR.z; vec3 hip=vec3(0.,${HIP},0.), nk=vec3(0.,${NK},0.);
  bool upper=part<=5||part==13||part==14;
  if(part==1){ P=nk+(P-nk)*hs; }
  if(part==13||part==14){ // items that hang from or stand in a hand but stay upright
    bool rt=part==13&&(int(iQ.w+.5)&2)==0; float s=rt?1.:-1.; float a=rt?a1:a2,e=rt?e1:e2; vec3 h=vec3(0.,${(.755-EL).toFixed(3)},0.); h=rX(h,e); h.y+=${(EL-SH).toFixed(3)}; h=rX(h,a); h=rZ(h,s*abd); h+=vec3(s*${SX},${SH},0.);
    if(part==13) P=P*1.15+vec3(-.02,.05,-.055); else P=rX(P,.25*wk*sp); P+=h; }
  if(part==3||part==5){ vec3 o=vec3(0.,${EL},0.); vec3 q=P-o; q=rX(q,part==3?e1:e2); N=rX(N,part==3?e1:e2); P=q+o; }
  if(part>=2&&part<=5){ float s=part<4?1.:-1., a=part<4?a1:a2; vec3 o=vec3(s*${SX},${SH},0.); vec3 q=rX(P-o,a); N=rX(N,a); q=rZ(q,s*abd); N=rZ(N,s*abd); P=q+o; }
  if(part==1){ P=nk+rX(P-nk,-hd); N=rX(N,-hd); float t=sw*.09+sin(uTime*.31+iR.w*40.)*.32*(1.-wk)*step(-.05,-hd); P=nk+rY(P-nk,t); N=rY(N,t); }
  if(upper){ float br=1.+.012*sin(uTime*1.7+iR.w*30.); P.z*=br; float a=-lean+.05*wk; a=-lean-.05*wk; P=hip+rX(P-hip,a); N=rX(N,a); float r=sw*.018*(1.-sit)+wk*.035*cp; P=hip+rZ(P-hip,r); float y=wk*.10*sp; P=rY(P,y); N=rY(N,y); }
  if(part>=6&&part<=9){ bool sh=part==7||part==9; vec3 kO=vec3(0.,${KNEE},0.); if(sh){ P=kO+rX(P-kO,-kn); N=rX(N,-kn); float f=0.; } P=hip+rX(P-hip,th); N=rX(N,th); }
  if(part==15){ float d=clamp((${HIP}-P.y)/.34,0.,1.); vec3 q=P; float fr=P.z<0.?1.:.35; q=mix(q,hip+rX(q-hip,tS*.93*fr),sit*d); q.z+=d*wk*sp*.05*sign(q.x); P=q; }
  if(part!=10&&part!=11&&part!=12){ P*=k; if(cab) P.x*=.9; P.y-=drop; if(sit>.0) P.z+=.05*sit; }
  if(part==10){ float ang=mix(.0,.62,wk); P=rX(P-vec3(0.,.04,.07),-ang)+vec3(0.,.04,.07); N=rX(N,-ang); P+=vec3(.27*max(k,.75),0.,mix(.12,.30,wk)); if(sit>.5) P+=vec3(.12,0.,-.42); P.y*=min(1.,k+.12); }
  if(part==11){ P+=vec3(-.40*max(k,.8),0.,mix(-.02,.10,wk)); if(sit>.5) P+=vec3(.0,0.,-.5); }
  if(part==12){ P+=vec3(0.,0.,-.86*max(k,.85)); }
  if(slot==0&&part!=0) vCol*=1.;
  if(slot==16) vEm=mix(1.2,3.2,uNight); if(slot==17) vEm=mix(.7,2.2,uNight); if(slot==15) vEm=.12+.3*uNight;
  vLift=lift(iR.y);
  P=rY(P,iP.w)+iP.xyz; N=rY(N,iP.w); }`;
const mkMat=(lam)=>K.mat('people',head,xf,{uniforms:{uLook:{value:tex}}});
const mat=mkMat(); mat.envMapIntensity=.7;
const spec=[['iP',4],['iQ',4],['iR',4]];
/* near and mid figures come as three meshes, so nobody pays for things they do not wear: 0 body, 1 luggage, 2 uniform parts */
const STAFF=[V.peak,V.chef,V.ears,V.helmet,V.epau,V.apron,V.badge,V.belt,V.wands], STAFFA=maskOf(...STAFF)[0], grpOf=v=>v>=V.pack&&v<=V.trolley?1:STAFF.includes(v)?2:0;
const mk=(lod,cap,shadow,grp=-1)=>{ const f=figure(lod); if(grp>=0) f.l=f.l.filter(e=>grpOf(e.s.vr)===grp); const g=f.build(); const o=K.inst(g,cap,spec); for(const n of['iS1','iS2']){ const a=new T.InstancedBufferAttribute(new Int16Array(cap*4),4,true); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n,a); o[n]=a.array; o.list.push(a); } o.tris=g.index.count/3; const m=shadow?K.shadowOnly(o,mat):K.mesh(o,mat,false); m.receiveShadow=!shadow; o.m=m; return o; };
const coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;
const NC=coarse?32:44, MC=coarse?80:100, FC=500;
const trio=(lod,cap)=>{ const o=mk(lod,cap,false,0); o.B=mk(lod,cap,false,1); o.C=mk(lod,cap,false,2); return o; };
const near=trio(0,NC), mid=trio(1,MC), far=mk(2,FC), tiny=mk(3,CAP), shad=mk(3,150,true); group.add(near.m,mid.m,near.B.m,near.C.m,mid.B.m,mid.C.m,far.m,tiny.m,shad.m);
const cN=mk(0,24), cM=mk(1,90), cF=mk(2,220), cT=mk(3,220), cabs=[cN,cM,cF,cT], cw=new T.Vector3(); for(const o of cabs){ cabinGroup.add(o.m); o.m.matrixAutoUpdate=true; }
const blob=K.decals(900,22); group.add(blob.mesh);
const all=[near,near.B,near.C,mid,mid.B,mid.C,far,tiny,blob,cM,cN,cF,cT];
/* highlight: a ring on the floor and a bobbing arrow over the head */
const hl=new T.Group(); hl.visible=false; group.add(hl); { const m=new T.MeshBasicMaterial({color:0xff7a1f,transparent:true,opacity:.95,depthTest:false,depthWrite:false}); const c=new T.Mesh(new T.ConeGeometry(.17,.3,4),m); c.rotation.x=PI; c.renderOrder=61; hl.add(c); const r=new T.Mesh(new T.RingGeometry(.42,.52,32),new T.MeshBasicMaterial({color:0xff7a1f,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})); r.rotation.x=-PI/2; r.renderOrder=23; hl.add(r); hl.userData={c,r}; }
let hi=-1, cut=false;
/* cutaway: the aircraft is sliced at local x=0, so only cabin people on the x<0 side show, and nobody outside */
const setCut=b=>{ b=!!b; if(b===cut) return; cut=b; AL.moversCut=b; group.visible=!b; };
/* ------------------------------------------------ wardrobe */
const skins=[0xffe0c9,0xf8cfae,0xf0bd95,0xe0a273,0xc98654,0xa8693e,0x8f5836,0x6e432b], hairs=[0x1c1614,0x2b1b14,0x4a2c1a,0x6e4424,0x9c6a36,0xd6a552,0xeccf8a,0xb4532a,0x8d8a88,0xdedad4,0x222736];
const tops=[0xe8543f,0xf2a03d,0xf6cf4f,0x5fae6b,0x2f8f8a,0x4aa3d8,0x3560b0,0x6b4fa0,0xc9588f,0xf4f1e8,0x31353c,0xb9c3c8,0x9c3b34,0xf3b8a6,0x9fd0c0,0x20355c,0xd9c7a2,0x7c8b4d];
const bots=[0x2f4a73,0x3d5f91,0x23304a,0x24262b,0x6f665a,0xb59d76,0x7d8790,0x4a3a33,0x8a4a4a], shoes=[0x26221f,0xf0efe9,0x7a4a2c,0xc7473a,0x3d6fb0,0xe7b33c], bagc=[0x24314f,0xd4483a,0xf0b033,0x2e8f88,0x6d4b9a,0x2b2d31,0xb8c0c5,0xe78fa8,0x4d9a56,0x3b80c8,0xf2742b,0x8a5a34];
const h32=(x,s)=>{ x=Math.imul(x^(x>>>15)^s*0x9E3779B1,0x85ebca6b); x^=x>>>13; x=Math.imul(x,0xc2b2ae35); return (x^(x>>>16))>>>0; };
const mA=new Float64Array(CAP), mB=new Float64Array(CAP), hgt=new Float32Array(CAP), seenLook=new Uint32Array(CAP), seenRole=new Uint8Array(CAP).fill(255), seenOn=new Uint8Array(CAP), seenBag=new Int32Array(CAP).fill(-1), seed=new Float32Array(CAP);
const desc=[]; AL.describe=(i,lk,role)=>{ lk=lk>>>0; if(!desc[i]||desc[i].lk!==lk){dress(i,lk,role);seenLook[i]=lk;seenRole[i]=role;seenBag[i]=-1;tex.needsUpdate=true;} return desc[i]; };
const dress=(i,lk,role)=>{
  const r=(s,n)=>h32(lk,s)%n, set=(slot,hex)=>{ const x=((i&15)*12+slot+(i>>4)*TW)*4; look[x]=hex>>16&255;look[x+1]=hex>>8&255;look[x+2]=hex&255;look[x+3]=255; };
  const kid=(lk&31)===0&&(role===0||role===8), fem=r(1,2)===0, V_=[], skin=skins[r(2,8)]; let hair=hairs[r(3,100)<78?r(4,6):r(5,11)]; if(kid&&hair===0xdedad4) hair=0x6e4424;
  let top=tops[r(6,18)], bot=bots[r(7,9)], shoe=shoes[r(8,6)], band=top, sleeve=r(9,100)<62?top:skin, shin=bot, hat=tops[r(10,18)], acc=tops[r(11,18)], pack=bagc[r(12,12)];
  const hs=r(13,100); V_.push(fem?(hs<22?V.bob:hs<44?V.long:hs<62?V.pony:hs<76?V.bun:hs<88?V.curly:V.short):(hs<74?V.short:hs<88?V.curly:hs<92?V.bob:0)); if(kid&&fem&&hs<50) V_[0]=V.bun2;
  if(!fem&&!kid&&r(14,100)<24) V_.push(V.beard); if(r(15,100)<18) V_.push(V.glasses);
  if(role===0||role===8){ const st=r(16,100);
    if(fem&&st<30){ V_.push(V.skirt); if(r(17,2)) bot=top; shin=r(18,3)?skin:0x2a2c33; }
    else if(st<48) shin=skin; else if(st<56){ top=0x2c3340;bot=0x2c3340;shin=bot;sleeve=top;band=top;V_.push(V.tie); }
    if(st>=56&&st<76) V_.push(V.hood); if(st>=76&&st<92) band=tops[r(19,18)]; if(st>=92) V_.push(V.scarf);
    const ht=r(20,100); if(ht<9) V_.push(V.cap); else if(ht<14) V_.push(V.beanie); else if(kid&&fem&&ht<60) V_.push(V.bow); }
  const noHat=()=>{}; let nh=0;
  if(role===1){ top=0x1b2745;bot=0x1b2745;shin=bot;sleeve=top;shoe=0x15161a;hat=0x1b2745;acc=0x10141f;V_.push(V.tie,V.epau,V.peak); }
  if(role===2){ top=0x1b2a49;bot=0x1b2a49;sleeve=top;shoe=0x1a1a20;acc=0xf2742b; V_.push(V.scarf); if(fem){V_.push(V.skirt);shin=0x3a3440;if(V_[0]!==V.short)V_[0]=V.bun;} else {shin=bot;V_.pop();V_.push(V.tie);} V_.push(V.badge); }
  if(role===3){ top=0xf4f1ea;sleeve=top;band=0x2f8f8a;top=0x2f8f8a;sleeve=0xf4f1ea;bot=0x22304c;shin=bot;shoe=0x1a1a20;acc=0xf2742b;V_.push(fem?V.scarf:V.tie,V.badge); }
  if(role===4){ top=0x9cc3e6;sleeve=top;band=top;bot=0x1e2430;shin=bot;shoe=0x15161a;acc=0x1e2430;hat=0x1e2430;V_.push(V.tie,V.badge,V.belt); }
  if(role===5){ const y=r(21,3); top=y?0xffd21f:0xff7a1c; if(y===1)top=0xd8f02a; band=0xe9ede6; sleeve=r(22,2)?0x2b3a55:top; bot=0x2b3345; shin=bot; shoe=0x3a2a1c; hat=r(23,2)?0xe23b2e:0xffc21c; V_.push(V.ears,V.belt); }
  if(role===6){ top=0x3aa36f;sleeve=skin;bot=0x2d3a3a;shin=bot;acc=0xdfe7e2;hat=0x3aa36f;V_.push(V.apron,V.cap); }
  if(role===7){ top=[0x24262b,0xf4f1ea,0x31353c][r(24,3)];sleeve=r(25,2)?top:skin;band=top;bot=0x26282e;shin=bot;acc=[0xd9482b,0x7a4a2e,0x2d6a4f,0xe0a63a,0x33a5c8][r(26,5)];V_.push(V.apron); }
  if(role===9){ top=0x18223a;sleeve=top;band=0xdfe8ea;bot=0x141c2e;shin=bot;shoe=0x111216;hat=0x18223a;V_.push(V.peak,V.badge,V.belt); }
  if(role===10){ top=0x2c5ea8;sleeve=top;band=0xf0823a;bot=top;shin=bot;shoe=0x2a2320;hat=0xf0823a;V_.push(V.cap,V.belt); }
  if(role===11){ top=0xf7f6f1;sleeve=top;band=top;bot=0x5e666c;shin=bot;shoe=0x1c1c1e;acc=0xd9482b;V_.push(V.chef,V.scarf); }
  if(role===12){ top=0xc9a25e;sleeve=top;band=0xf3f06a;bot=0xc9a25e;shin=0x2b2b2d;shoe=0x1a1a1a;hat=0xf4c21c;V_.push(V.helmet,V.belt); }
  if(V_.some(v=>v===V.cap||v===V.peak||v===V.chef||v===V.helmet||v===V.beanie)&&V_[0]!==V.long&&V_[0]!==V.pony) V_[0]=V_[0]===V.curly||V_[0]===V.bob?V.bob:V.short;
  desc[i]={lk,skin,style:V_[0],bot,kid,fem,top,hair,suit:V_.includes(V.tie),glasses:V_.includes(V.glasses),beard:V_.includes(V.beard),cap:V_.includes(V.cap),beanie:V_.includes(V.beanie),skirt:V_.includes(V.skirt),scarf:V_.includes(V.scarf),hat,bag:bagc[r(27,12)],pack};
  [skin,hair,top,bot,shoe,band,sleeve,shin,bagc[r(27,12)],hat,acc,pack].forEach((c,k)=>set(k,c)); if(role===1||role===2) set(8,0x1a2030);
  const [a,b]=maskOf(...V_.filter(v=>v)); mA[i]=a; mB[i]=b; hgt[i]=kid?.58+r(28,100)/100*.16:.93+r(29,100)/100*.13+(fem?-.02:.02); seed[i]=r(30,997)/997; };
/* ------------------------------------------------ per frame */
const cur=new Float32Array(CAP*7), phase=new Float32Array(CAP);    // eased: armR armL elbR elbL abd sit walk
const sn=Math.sin, inv=new T.Matrix4(), lc=new T.Vector3(); let lastT=-1,dN=20,dM=48,dF=130,time=0; AL.peopleTime=1; const stats={near:0,mid:0,far:0,shadow:0,tris:0,ms:0};
const S16=32767/PI;
let inCab=1; const put=(o,x,y,z,yaw,i,lit,lean,hd,a1,a2,e1,e2,ab,st,wk,mb)=>{ if(o.B){ if(mb&255) put(o.B,x,y,z,yaw,i,lit,lean,hd,a1,a2,e1,e2,ab,st,wk,mb); if(mA[i]&STAFFA||mb&256) put(o.C,x,y,z,yaw,i,lit,lean,hd,a1,a2,e1,e2,ab,st,wk,mb); } const k=o.n++*4,P=o.iP,Q=o.iQ,R=o.iR,A=o.iS1,B=o.iS2; P[k]=x;P[k+1]=y;P[k+2]=z;P[k+3]=yaw; Q[k]=phase[i]%TAU;Q[k+1]=hgt[i]*inCab;Q[k+2]=mA[i];Q[k+3]=mb; R[k]=i;R[k+1]=lit;R[k+2]=lean;R[k+3]=seed[i]; A[k]=a1*S16;A[k+1]=a2*S16;A[k+2]=e1*S16;A[k+3]=e2*S16; B[k]=ab*S16;B[k+1]=hd*S16;B[k+2]=st*32767;B[k+3]=wk*32767; };
const update=(dt,sim)=>{
  const t0=performance.now(), P=sim.P; K.begin(); time+=dt; if(time>3600)time-=3600; U.uTime.value=time;
  const al=sim.alpha===undefined?1:sim.alpha, st=(sim.t||0)+al*.1; let sd=lastT<0?0:st-lastT; if(sd<0||sd>2) sd=0; lastT=st; const ez=Math.min(1,Math.max(dt,sd)*9);
  near.B.n=near.C.n=mid.B.n=mid.C.n=near.n=mid.n=far.n=tiny.n=shad.n=blob.n=cN.n=cM.n=cF.n=cT.n=0; let dirty=false, wantN=0,wantM=0,wantF=0; const cap=Math.min(P.cap||P.on.length,CAP), night=AL.S.night||0;
  const cx=K.cx,cY=K.cy,cz=K.cz, kk=K.k, n2=(dN/kk)**2, m2=(dM/kk)**2, f2=(620/kk)**2, r2=(dF/kk)**2, bz=(75/kk)**2, sh=!K.hasCam||night<2, fi=AL.camIn?Math.min(f2,8100):(!AL.layers||AL.layers.mode==='roof')&&cY>26?Math.min(f2,(170/kk)**2):f2;   /* people indoors: not looked for from a cabin seat, nor from high above a closed roof */
  let cabOn=!!cabinGroup.parent; for(let v=cabinGroup;v;v=v.parent) if(!v.visible) cabOn=false; if(cabOn&&K.hasCam) lc.set(cx,cY,cz).applyMatrix4(inv.copy(cabinGroup.matrixWorld).invert());
  for(let i=0;i<cap;i++){ if(!P.on[i]){ if(seenOn[i]) seenOn[i]=0; continue; }
    const lk=P.look[i]>>>0, role=P.role[i]; let fresh=false; if(lk!==seenLook[i]||role!==seenRole[i]){ dress(i,lk,role); seenLook[i]=lk; seenRole[i]=role; seenBag[i]=-1; dirty=true; fresh=true; } if(!seenOn[i]){ seenOn[i]=1; fresh=true; phase[i]=seed[i]*6; }
    const act=P.act[i], sp=P.spd[i]; if(act===1) phase[i]+=sd*Math.min(sp,4)*4.1/hgt[i];
    const lvl=P.lvl[i]; if(lvl===7||i===AL.hideP||(AL.camHide&&AL.camHide(i))||(lvl!==6&&!K.showLvl(lvl,P.y[i])&&!(lvl===0&&(P.x[i]-AL.L.H)**2+(P.z[i]-AL.L.gh.z)**2<210&&K.cy<40&&AL.layers&&AL.layers.mode!=='ground'))) continue;
    if(cut&&(lvl!==6||P.x[i]>.05)) continue;
    const x=P.px[i]+(P.x[i]-P.px[i])*al, y=P.py[i]+(P.y[i]-P.py[i])*al, z=P.pz[i]+(P.z[i]-P.pz[i])*al;
    let d2; if(lvl===6){ if(!cabOn&&i!==hi) continue; cw.set(x,y+.9,z).applyMatrix4(cabinGroup.matrixWorld); if(!K.vis(cw.x,cw.y,cw.z,1.3)) continue; d2=(cw.x-cx)**2+(cw.y-cY)**2+(cw.z-cz)**2; if(d2>f2||d2<.17&&AL.camIn) continue; } else { d2=(x-cx)**2+(y-cY)**2+(z-cz)**2; if(d2>(lvl===3||lvl===4?f2:fi)&&i!==hi) continue; if(!K.vis(x,y+.9,z,1.3)) continue; }
    // pose targets
    const bag=P.bag[i], s=i*7; let a1=.06,a2=.06,e1=.18,e2=.18,ab=.13,sit=0,wk=0,hd=0,lean=0,mb=mB[i];
    if(bag){ if(bag&1)mb|=1; if(bag&2)mb|=2; if(bag&4)mb|=4; if(bag&8)mb|=8; if(bag&16)mb|=16; if(bag&32)mb|=32; if(bag&64)mb|=64; if(bag&128)mb|=128; }
    if(act===1){ wk=sp<.2?.25:sp>1.2?1:.35+.65*(sp/1.2); a1=-.5*wk*sn(phase[i]); a2=-a1; e1=.35;e2=.35; }
    else if(act===2||act===7||act===8){ sit=1; a1=a2=.72; e1=e2=.55; ab=.05; if(act===7){ hd=.62; lean=.1; a1=a2=.55;e1=e2=.95;ab=-.1; } if(act===8){ const q=sn(time*2.1+seed[i]*9); a1=.75+.25*q; e1=1.35+.55*q; hd=.12-.1*q; a2=.8;e2=.8; mb|=1<<10; if(bag&8)mb&=~(1<<10);} }
    else if(act===3){ a1=.72+.06*sn(time*7+seed[i]*20); e1=.85+.1*sn(time*9+i); a2=.62;e2=.95+.1*sn(time*8+i*2); hd=.18; }
    else if(act===4){ a1=a2=2.75; e1=e2=-.35; ab=.5; }
    else if(act===5){ const q=.5+.5*sn(time*2+seed[i]*9); a1=a2=.62+.3*q; e1=e2=.62; ab=-.06; lean=sp>.2?.08:.42*(1-q); if(sp>.2){wk=Math.min(1,sp/1.2);phase[i]+=sd*sp*4.1/hgt[i];} hd=.15; }
    else if(act===6){ const q=sn(time*3.6); a1=a2=1.95+.75*q; e1=e2=.45-.35*q; ab=.32; if(P.role[i]===5)mb|=1<<8; else { /* everybody else simply waves */ a2=-.08;e2=.2;a1=2.6;e1=.35+.4*sn(time*7+i);ab=.12; } }
    if(!sit||act===2){ if(bag&2&&!sit&&act!==3&&act!==4&&act!==5){ a1=act===1?-.62:-.12; e1=.05; } if(bag&4&&!sit&&act!==4&&act!==5){ a2=-.05; e2=.12; ab=.24; } if(bag&32&&!sit&&act<2) { a2=.05;e2=.05;ab=.2; }
      if(bag&8&&bag&2&&act<3){ if(!sit){a2=.45;e2=1.35;} } else if(bag&8&&act<3&&act!==1){ a1=.45+.25*Math.max(0,sn(time*.7+seed[i]*30)-.6); e1=1.45; } else if(bag&8&&act===1&&!(bag&2)){ a1=.42;e1=1.35; }
      if(bag&16&&(act===0||act===2)&&!(bag&36&&!sit)){ a2=.62; e2=1.42; hd=.36; ab=.04; }
      if(bag&128&&act<2){ a1=a2=.62; e1=e2=.55; ab=.02; } }
    if(bag&16&&!(act===0||act===2)) mb&=~16;
    const f=fresh?1:ez; const w1=cur[s]+=(a1-cur[s])*f, w2=cur[s+1]+=(a2-cur[s+1])*f, w3=cur[s+2]+=(e1-cur[s+2])*f, w4=cur[s+3]+=(e2-cur[s+3])*f, w5=cur[s+4]+=(ab-cur[s+4])*f, w6=cur[s+5]+=(sit-cur[s+5])*f, w7=cur[s+6]+=(wk-cur[s+6])*f;
    let yw=P.yaw[i], py=P.pyaw[i], dy=yw-py; if(dy>PI)dy-=TAU; else if(dy<-PI)dy+=TAU; yw=py+dy*al;
    if(lvl===6){ const q=d2*kk*kk, o6=q<15&&cN.n<cN.cap?cN:q<85&&cM.n<cM.cap?cM:q<700&&cF.n<cF.cap?cF:cT; if(o6.n<o6.cap){ inCab=-1; put(o6,x,y,z,yw,i,1,lean,hd,w1,w2,w3,w4,w5,w6,w7,mb); inCab=1; } continue; }
    const lit=(lvl===3||lvl===4)?0:1; let o=tiny; if(d2<r2){ wantF++; if(far.n<FC) o=far; } if(d2<n2||i===hi){ wantN++; if(near.n<NC) o=near; } if(o!==near&&d2<m2){ wantM++; if(mid.n<MC) o=mid; }
    put(o,x,y,z,yw,i,lit,lean,hd,w1,w2,w3,w4,w5,w6,w7,mb);
    if(d2<bz&&!w6){ blob.put(x,y+.02,z,yw,.36,.36,0,0,0,0,lit?.34:.4); if(!lit&&shad.n<150) put(shad,x,y,z,yw,i,lit,lean,hd,w1,w2,w3,w4,w5,w6,w7,mb); }
  }
  dN=wantN>NC?dN*.9:Math.min(20,dN*1.04); dM=wantM>MC?dM*.93:Math.min(48,dM*1.03); dF=wantF>FC?dF*.93:Math.min(130,dF*1.03);
  for(let k=0;k<all.length;k++) all[k].commit(); shad.commit(); if(dirty) tex.needsUpdate=true;
  hl.visible=hi>=0&&!!P.on[hi]&&P.lvl[hi]!==7&&(P.lvl[hi]===6?cabOn&&!(cut&&P.x[hi]>.05):!cut); if(hl.visible){ const q=P.lvl[hi]===6?cabinGroup:group; if(hl.parent!==q) q.add(hl); hl.position.set(AL.lerp(P.px[hi],P.x[hi],al),AL.lerp(P.py[hi],P.y[hi],al),AL.lerp(P.pz[hi],P.z[hi],al)); const {c,r}=hl.userData, d=(cw.copy(hl.position),P.lvl[hi]===6&&cw.applyMatrix4(cabinGroup.matrixWorld),Math.hypot(cw.x-cx,cw.y-cY,cw.z-cz)), z=Math.max(1,d*kk/22); c.position.y=(P.act[hi]===2?1.5:2.05)*1+.12*sn(time*4)+.2*z; c.scale.setScalar(z); c.rotation.y=time*2; r.position.y=.04; r.scale.setScalar(Math.max(1,z*.6)); }
  stats.near=near.n;stats.mid=mid.n;stats.far=far.n;stats.tiny=tiny.n;stats.shadow=shad.n;stats.tris=shad.n*shad.tris; for(let k=0;k<all.length;k++) stats.tris+=all[k].n*(all[k].tris||2); stats.ms=stats.ms*.9+(performance.now()-t0)*.1; };
/* ------------------------------------------------ picking: ray against upright capsules */
const ray=new T.Ray(); let last=null;
const pick=rc=>{ const sim=AL.sim; if(!sim||!sim.P) return -1; const P=sim.P, al=sim.alpha===undefined?1:sim.alpha, cap=Math.min(P.cap||P.on.length,CAP); const O=rc.ray.origin,D=rc.ray.direction; cabinGroup.updateWorldMatrix(true,false); ray.copy(rc.ray).applyMatrix4(inv.copy(cabinGroup.matrixWorld).invert());
  let best=1e9,bi=-1; for(let i=0;i<cap;i++){ if(!P.on[i]) continue; const l=P.lvl[i]; if(cut&&(l!==6||P.x[i]>.05)) continue; if(l!==6&&!K.showLvl(l,P.y[i])) continue; if(l===6){ let v=cabinGroup.parent; while(v){ if(!v.visible) break; v=v.parent; } if(v||!cabinGroup.parent) continue; }
    const o=l===6?ray.origin:O,d=l===6?ray.direction:D, sit=P.act[i]===2||P.act[i]>=7, H=(sit?1.35:1.75)*(hgt[i]||1); const ax=P.px[i]+(P.x[i]-P.px[i])*al,ay=P.py[i]+(P.y[i]-P.py[i])*al,az=P.pz[i]+(P.z[i]-P.pz[i])*al;
    // closest approach of the ray to the vertical segment
    const wx=o.x-ax,wy=o.y-ay,wz=o.z-az,b=d.y,dd=d.x*wx+d.y*wy+d.z*wz,e=wy,den=1-b*b; let s=den>1e-6?(e-b*dd)/den:e; s=Math.max(.2,Math.min(H-.2,s)); const t=b*s-dd; if(t<0||t>=best) continue; const qx=wx+d.x*t,qy=wy+d.y*t-s,qz=wz+d.z*t, r=.27+Math.min(.5,t*.0045*K.k); if(qx*qx+qy*qy+qz*qz<r*r){ best=t; bi=i; } }
  last=bi<0?null:best; return bi; };
return {group,cabinGroup,update,pick,setCut,setHighlight:i=>{hi=i==null?-1:i;},stats,get pickDist(){return last;}, meshes:{near,mid,far,tiny},breakdown:l=>{const o={};for(const e of figure(l).l){const k=e.s.vr;o[k]=(o[k]||0)+(e.geo.index?e.geo.index.count:e.geo.attributes.position.count)/3;}return o;}};
};
