/* Shops of Puffin Bay, part 1: the kit. Geometry writer, sign atlas, the two materials and AL.buildShops(). What stands in each shop is in shops2.js.
   Every unit is modelled once per (name, width) in unit-local metres: x from the middle, y from the floor, z from the front (0) to the back wall (-8).
   Layers: S shell, always there (one mesh per block of the building) | F furniture, blocks near the camera | O glass, contact shadows, steam | N products, one shared mesh per unit within ~45 m | R ceilings, in the roof group
   AL.buildShops() -> {f1, roof, update(dt,camPos,sim), stats, doors}. doors[unit id] = [x0,x1] virtual x of the open part of the shopfront */
{
const T=THREE, L=AL.L, K=AL.SHOP={styles:{},nooks:{}}, TAU=Math.PI*2, HP=Math.PI/2; K.H=3.4;

/* ================================================================ sign atlas */
const AT=2048, cv=document.createElement('canvas'); cv.width=cv.height=AT; const cx=cv.getContext('2d',{willReadFrequently:false}), cells=K.cells={}; let sx=0,sy=0,sh=0;
const cell=K.cell=(name,w,h,draw)=>{ if(cells[name]) return cells[name]; if(sx+w>AT){ sx=0; sy+=sh; sh=0; } if(sy+h>AT) console.warn('shop atlas full at '+name,sy+h);
  cx.save(); cx.beginPath(); cx.rect(sx,sy,w,h); cx.clip(); cx.translate(sx,sy); cx.textBaseline='middle'; draw(cx,w,h); cx.restore();
  const r=[(sx+1)/AT,1-(sy+h-1)/AT,(sx+w-1)/AT,1-(sy+1)/AT]; r.ar=w/h; sx+=w; sh=Math.max(sh,h); return cells[name]=r; };
K.atlasUse=()=>sy+sh;
const hex=K.hex=c=>'#'+c.toString(16).padStart(6,'0');

/* ================================================================ materials: every look is a small record, cached. pt = pattern number in the shader */
const mats=new Map(), enc=v=>Math.round(255*Math.sqrt(v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)));
const mt=(c,ro,me,kind,pt)=>{ const k=c+'|'+ro+'|'+me+'|'+kind+'|'+pt; let r=mats.get(k); if(!r) mats.set(k,r={c,r:enc((c>>16&255)/255),g:enc((c>>8&255)/255),b:enc((c&255)/255),ro:Math.round(ro*255),me:Math.round(me*255),kind,pt}); return r; };
const asM=c=>typeof c==='number'?mt(c,.75,0,0,0):c;
K.G=(c,ro=.28)=>mt(c,ro,0,0,0); K.M=(c,ro=.32)=>mt(c,ro,.62,0,0); K.L=c=>mt(c,1,0,1,0); K.X=(c,pt,ro=.6,me=0)=>mt(c,ro,me,0,pt); K.fire=c=>mt(c,1,0,3,0);
/* shade a colour: k<1 darker, k>1 towards white */
K.sh=(c,k)=>{ const f=v=>Math.max(0,Math.min(255,Math.round(k<=1?v*k:v+(255-v)*(k-1)))); return f(c>>16&255)<<16|f(c>>8&255)<<8|f(c&255); };
const PAT=K.PAT={plank:1,vplank:2,subway:3,brick:4,tile:5,check:6,terrazzo:7,penny:8,parquet:9,slat:10,stripe:11,marble:12,carpet:13,goods:14,plaster:15,play:16,scallop:17,mosaic:18,diag:19,knit:20,peg:21,rug:22,sprinkle:23,gingham:24,grain:25,bottles:26,books:27,cork:28,leafy:29,star:30};
const U0=(AL.W&&AL.W.U)||{uRoom:{value:new T.Color(.34,.29,.23)},uGlow:{value:.62}}, uT=K.uT={value:0};
const VH='#include <common>\nattribute vec4 aC; attribute vec4 aM; attribute vec2 aU; varying vec3 vC,vQ,vNo; varying vec4 vM; varying vec3 vAU; uniform float uT;';
const VB='#include <begin_vertex>\nvC=aC.rgb*aC.rgb; vM=vec4(aM.xy,floor(aM.w*255.+.5),floor(aC.a*255.+.5)); vAU=vec3(aU,aC.a); vQ=position; vNo=normal; if(vM.z>3.5&&vM.z<4.5){ float l=aU.y*16.,s=aU.x*l; transformed.x+=mod(s+uT*.22,l)-s; }';
const FH=`#include <common>
varying vec3 vC,vQ,vNo; varying vec4 vM; varying vec3 vAU; uniform vec3 uRoom; uniform float uGlow,uT; uniform sampler2D uAtl;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ln(float x,float per,float w,float fw){ float f=abs(fract(x/per+.5)-.5)*per; return (1.-smoothstep(w,w+fw,f))*min(1.,2.*w/max(fw,w)); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 hue(float h){ return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67))); }
vec3 pat(vec3 c,int k,vec2 q,vec2 u,inout float ro){ float fw=max(fwidth(q.x),fwidth(q.y))+1e-5, nr=1.-smoothstep(.012,.06,fw), r; vec2 g,f;
  if(k==1||k==2){ if(k==2) q=q.yx; float w=k==1?.15:.13; float ro2=floor(q.y/w); r=h2(vec2(floor((q.x+ro2*.73)/1.4),ro2)); c*=.8+.36*r; c*=1.+.10*(ns(vec2(q.x*3.,q.y*60.))-.5)*nr; c*=1.-.5*ln(q.y,w,.005,fw)*nr; if(k==1) c*=1.-.35*ln(q.x+ro2*.73,1.4,.005,fw)*nr; }
  else if(k==3||k==4){ vec2 b=k==3?vec2(.2,.1):vec2(.25,.085); g.y=floor(q.y/b.y); g.x=floor((q.x+.5*b.x*mod(g.y,2.))/b.x); r=h2(g); float m=max(ln(q.x+.5*b.x*mod(g.y,2.),b.x,.004,fw),ln(q.y,b.y,.004,fw)); c*=k==3?.94+.09*r:.68+.55*r; c=mix(c,k==3?c*.72:vec3(.55,.5,.44),m*(k==3?.8:.75)); if(k==4) ro=.95; else ro=mix(.18,.8,m); }
  else if(k==5){ g=floor(q/.4); r=h2(g); c*=.92+.13*r; float m=max(ln(q.x,.4,.005,fw),ln(q.y,.4,.005,fw)); c*=1.-.35*m; ro=mix(.32,.8,m); }
  else if(k==6){ g=floor(q/.4); c=mix(mix(vec3(.84,.82,.76),c,mod(g.x+g.y,2.)),mix(vec3(.84,.82,.76),c,.5),smoothstep(.12,.4,fw)); c*=1.-.25*max(ln(q.x,.4,.004,fw),ln(q.y,.4,.004,fw))*nr; ro=.3; }
  else if(k==7){ r=h2(floor(q*24.)); float r2=h2(floor(q*24.)+7.); c=mix(c,r2>.6?c*.45:r2>.3?vec3(.85,.8,.72):vec3(.72,.34,.18),step(.86,r)*.6*nr); ro=.3; }
  else if(k==8){ g=q/.09; g.x+=.5*mod(floor(g.y),2.); f=fract(g)-.5; r=h2(floor(g)); float d=length(f); c=mix(c*.55,c*(.88+.2*r),mix(.62,1.-smoothstep(.40,.46,d),nr)); ro=.35; }
  else if(k==9){ g=floor(q/.5); f=fract(q/.5); if(mod(g.x+g.y,2.)<.5) f=f.yx; float s=floor(f.x*4.); r=h2(g*7.+s); c*=.78+.4*r; c*=1.-.45*ln(f.x,.25,.012,fw*2.)*nr; c*=1.-.4*max(ln(q.x,.5,.004,fw),ln(q.y,.5,.004,fw))*nr; ro=.45; }
  else if(k==10){ float s=abs(fract(q.x/.1)-.5); c*=mix(.7,mix(.22,1.,smoothstep(.36,.32,s))*(.86+.24*h2(vec2(floor(q.x/.1),3.))),nr*.9+.1); }
  else if(k==11){ c=mix(vec3(.88,.86,.8),c,smoothstep(-fw,fw,(abs(fract(q.x/.5)-.5)-.25)*.5)); }
  else if(k==12){ float n=ns(q*1.7)+.5*ns(q*4.1)+.25*ns(q*9.); float v=1.-smoothstep(0.,.09,abs(fract(n*1.3+q.x*.12)-.5)); c*=1.-.3*v*(.4+.6*ns(q*2.3+5.)); c*=.94+.08*ns(q*13.); ro=.16; }
  else if(k==13){ c*=.82+.3*h2(floor(q*55.))*nr+.15*(1.-nr); c*=.93+.12*ns(q*2.); ro=1.; }
  else if(k==14||k==26||k==27){ q=u*16.; float w=k==27?.045:k==26?.09:.17; vec2 fq=vec2(fwidth(q.x)/w,fwidth(q.y)); float rw=floor(q.y),i=floor(q.x/w+rw*.37); f=vec2(fract(q.x/w+rw*.37),fract(q.y)); r=h2(vec2(i,rw)+3.); float r2=h2(vec2(i,rw)+17.); vec3 o=mix(vC,hue(r)*.6,k==26?.45:.62); o=mix(o,vec3(.8,.76,.68),step(.78,r2)*.8); if(k==26) o*=.6; float hh=k==27?.66+.26*r2:.5+.38*r2, x=abs(f.x-.5)*2.; if(k==26) x*=mix(1.,2.6,smoothstep(.45,.6,f.y/hh)); float in1=(1.-smoothstep(hh-.02,hh+.02+fq.y,f.y))*(1.-smoothstep(.84,.92+fq.x,x))*smoothstep(0.,.04,f.y); vec3 bg=c*.22; c=mix(bg,o*(.7+.4*f.y),in1); c=mix(c,mix(bg,mix(vC,vec3(.32,.27,.22),.5),.6),smoothstep(.5,1.2,fq.x)); ro=.6; }
  else if(k==15){ c*=.93+.1*ns(q*1.4)+.05*ns(q*14.)*nr; ro=.9; }
  else if(k==16){ g=floor(q/.9); r=h2(g+2.); f=fract(q/.9)-.5; vec3 o=r<.25?vec3(.90,.30,.10):r<.5?vec3(.95,.66,.12):r<.75?vec3(.10,.44,.60):vec3(.36,.62,.24); float d=r<.5?length(f):max(abs(f.x),abs(f.y)); c=mix(c,o,1.-smoothstep(.32,.32+fw,d)); c*=1.-.12*max(ln(q.x,.9,.01,fw),ln(q.y,.9,.01,fw)); ro=.9; }
  else if(k==17){ g=q/vec2(.36,.18); g.x+=.5*mod(floor(g.y),2.); f=fract(g); float d=length((f-vec2(.5,0.))*vec2(2.,1.)); float a=.5+.5*cos(d*18.); c*=1.-.16*mix(.5,a,1.-smoothstep(.01,.05,fw))*step(d,1.); }
  else if(k==18){ g=floor(q/.055); r=h2(g); c=mix(c,mix(c*1.5+.03,c*.5,r),.75*(1.-smoothstep(.02,.06,fw))); c*=1.-.3*max(ln(q.x,.055,.003,fw),ln(q.y,.055,.003,fw))*nr; ro=.2; }
  else if(k==19){ c=mix(c,c*.62,smoothstep(-fw,fw,abs(fract((q.x+q.y)/.4)-.5)*.4-.1)); }
  else if(k==20){ float s=abs(fract(q.x/.034)-.5); r=fract(q.y/.026+s*1.4); c*=mix(.86,.62+.5*smoothstep(0.,.6,r)*(1.-.8*s),1.-smoothstep(.004,.012,fw)); ro=1.; }
  else if(k==21){ f=fract(q/.06)-.5; c*=1.-.6*(1.-smoothstep(.14,.2,length(f)))*(1.-smoothstep(.01,.03,fw)); }
  else if(k==22){ f=abs(u*2.-1.); float d=max(f.x,f.y); c=mix(c,vec3(.8,.72,.58),smoothstep(.80,.81,d)*(1.-smoothstep(.86,.87,d))); c=mix(c,c*.45,smoothstep(.93,.94,d)); float z=abs(fract(u.x*7.)-.5)+abs(fract(u.y*5.)-.5); c=mix(c,vec3(.76,.5,.26),(1.-smoothstep(.2,.24,abs(z-.45)+.12))*step(d,.8)*.7); c*=.85+.25*h2(floor(q*60.))*nr; ro=1.; }
  else if(k==23){ g=floor(q/.16); f=fract(q/.16)-.5; r=h2(g); float a=r*6.28; f+=.18*vec2(cos(r*40.),sin(r*31.)); vec2 e=vec2(f.x*cos(a)+f.y*sin(a),-f.x*sin(a)+f.y*cos(a)); float d=length(e-vec2(clamp(e.x,-.16,.16),0.)); vec3 o=mix(hue(h2(g+9.)),vec3(1.),.25); c=mix(c,o,(1.-smoothstep(.07,.07+fw*6.,d))*.9); }
  else if(k==24){ f=step(.5,fract(q/.14)); c=mix(vec3(.88,.85,.78),c,mix(.5,(f.x+f.y)*.5,1.-smoothstep(.04,.12,fw))); }
  else if(k==25){ c*=.84+.32*ns(vec2(q.x*1.6,q.y*24.+1.5*ns(q*2.)))*mix(.5,1.,nr); ro=.42; }
  else if(k==28){ c*=.78+.4*h2(floor(q*90.))*nr+.2*(1.-nr); ro=1.; }
  else if(k==29){ r=ns(q*7.)*.6+ns(q*19.)*.4; c*=.45+1.1*r; c=mix(c,vec3(.8,.3,.25),step(.93,h2(floor(q*11.)))*.7*nr); ro=.9; }
  else if(k==30){ g=floor(q/.42); f=fract(q/.42)-.5; r=h2(g); f+=.2*vec2(cos(r*40.),sin(r*31.)); float d=length(f)*(1.+.35*cos(atan(f.y,f.x)*5.)); c=mix(c,vec3(.95,.75,.25),(1.-smoothstep(.07,.07+fw*3.,d))*step(.4,r)); }
  return c; }`;
const swap=(m,o)=>{ m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uRoom:U0.uRoom,uGlow:U0.uGlow,uT,uAtl:{value:K.tex}}); s.vertexShader=s.vertexShader.replace('#include <common>',VH).replace('#include <begin_vertex>',VB); s.fragmentShader=s.fragmentShader.replace('#include <common>',FH); for(const k in o) s.fragmentShader=s.fragmentShader.replace(k,o[k]); }; return m; };
const makeMats=()=>{
  K.tex=new T.CanvasTexture(cv); K.tex.colorSpace=T.SRGBColorSpace; K.tex.anisotropy=8;
  K.solid=swap(new T.MeshStandardMaterial({polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-2,roughness:1,metalness:1}),{
    '#include <map_fragment>':`float kd=floor(vM.z+.5); int pk=int(vM.w+.5); float pro=vM.x; vec3 no=normalize(vNo); vec4 sg=texture2D(uAtl,vAU.xy); bool isS=kd==2.||kd==5.; if(isS){ if(sg.a<.5) discard; diffuseColor.rgb*=vC*sg.rgb; }
      else if(pk>0){ vec3 an=abs(no); vec2 q=an.y>.7?vQ.xz:an.x>.7?vQ.zy:vQ.xy; diffuseColor.rgb*=pat(vC,pk,q,vAU.xy,pro); } else diffuseColor.rgb*=vC;`,
    '#include <roughnessmap_fragment>':'float roughnessFactor=pro;','#include <metalnessmap_fragment>':'float metalnessFactor=vM.y;',
    /* room light: warm from above, a little darker towards the floor, slightly stronger on faces that look at the shopfront */
    '#include <emissivemap_fragment>':`if(kd==1.){ totalEmissiveRadiance+=diffuseColor.rgb*(uGlow*1.15); diffuseColor.rgb*=.15; }
      else if(kd==3.){ float fl=.72+.28*sin(uT*11.+vQ.x*9.)*sin(uT*7.3+vQ.y*13.); totalEmissiveRadiance+=diffuseColor.rgb*fl*(uGlow*2.2); diffuseColor.rgb*=.1; }
      else if(kd==5.) totalEmissiveRadiance+=diffuseColor.rgb*max(uRoom*1.1,vec3(.42+.35*uGlow)*smoothstep(.12,.6,min(sg.r,min(sg.g,sg.b))));
      else { float lt=(.80+.42*no.y+.07*no.x)*mix(.66,1.06,smoothstep(-.1,1.5,vQ.y+max(0.,no.y)*1.1)); totalEmissiveRadiance+=diffuseColor.rgb*uRoom*lt*1.28; }`,
    '#include <opaque_fragment>':'outgoingLight*=mix(.80,1.,smoothstep(-.05,.7,vQ.y+max(0.,no.y)*.6));\n#include <opaque_fragment>'});
  K.solid.customProgramCacheKey=()=>'shopS';
  /* glass (kind 0), soft contact shadow (1), steam (2), light halo (3) */
  K.over=swap(new T.MeshStandardMaterial({polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-3,roughness:.06,metalness:.1,transparent:true,depthWrite:false,side:T.DoubleSide}),{
    '#include <map_fragment>':`float kd=floor(vM.z+.5),al=vAU.z; vec2 uv0=vAU.xy*2.-1.; if(kd<.5) diffuseColor=vec4(vC,al); else if(kd<1.5){ vec2 e=1.-smoothstep(.35,1.,abs(uv0)); diffuseColor=vec4(0.,0.,0.,al*e.x*e.y); }
      else if(kd<2.5){ float r=length(uv0*vec2(1.,.9)); float n=ns(vec2(uv0.x*2.2+sin(uT*.6+vQ.x)*.5,uv0.y*2.-uT*.9)+vQ.x*3.); diffuseColor=vec4(vec3(.92),al*smoothstep(1.,.15,r)*smoothstep(.28,.85,n)); } else diffuseColor=vec4(vC,al*pow(max(0.,1.-length(uv0)),1.6));`,
    '#include <opaque_fragment>':`if(kd>.5) outgoingLight=kd<1.5?vec3(0.):kd<2.5?vec3(.8)*(.35+uRoom):vC*(.6+uGlow*.6); else diffuseColor.a=min(.85,diffuseColor.a+.35*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.));\n#include <opaque_fragment>`});
  K.over.customProgramCacheKey=()=>'shopO'; };

/* ================================================================ geometry templates {p,n,uv,i} */
const geoCache=new Map(), memo=(k,f)=>{ let g=geoCache.get(k); if(!g) geoCache.set(k,g=f()); return g; };
const BOXF=(()=>{ const out=[],ax=[[0,1,2],[1,2,0],[2,0,1]]; for(let a=0;a<3;a++) for(const s of [1,-1]){ const [n,u,v]=ax[a],p=[]; for(const [q,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const e=[0,0,0]; e[n]=s*.5; e[u]=q*.5*s; e[v]=w*.5; p.push(e); } const N=[0,0,0]; N[n]=s; out.push({p,N}); } return out; })(); // +x -x +y -y +z -z
const boxG=mask=>memo('b'+mask,()=>{ const p=[],n=[],i=[],uv=[]; BOXF.forEach((f,k)=>{ if(!(mask>>k&1)) return; const o=p.length/3; for(const e of f.p){ p.push(...e); n.push(...f.N); uv.push(0,0); } i.push(o,o+1,o+2,o,o+2,o+3); }); return {p,n,uv,i}; });
const ALL=63, NOB=63-8, ITEM=63-8-32;
const cylG=(n,top,bot=false,capT=true)=>memo('c'+n+'|'+top+bot+capT,()=>{ const p=[],N=[],i=[],uv=[],sl=1-top,q=1/Math.hypot(1,sl); for(let k=0;k<=n;k++){ const a=k/n*TAU,s=Math.sin(a),c=Math.cos(a); p.push(s,0,c,s*top,1,c*top); N.push(s*q,sl*q,c*q,s*q,sl*q,c*q); uv.push(k/n,0,k/n,1); if(k<n){ const o=k*2; i.push(o,o+2,o+1,o+1,o+2,o+3); } } const cap=(y,r,up)=>{ const o=p.length/3; for(let k=0;k<n;k++){ const a=k/n*TAU; p.push(Math.sin(a)*r,y,Math.cos(a)*r); N.push(0,up,0); uv.push(0,0); } for(let k=1;k<n-1;k++) up>0?i.push(o,o+k,o+k+1):i.push(o,o+k+1,o+k); }; if(capT&&top>0) cap(1,top,1); if(bot) cap(0,1,-1); return {p,n:N,uv,i}; });
const sphG=(n,m,half=false)=>memo('s'+n+'|'+m+half,()=>{ const p=[],N=[],i=[],uv=[]; for(let j=0;j<=m;j++){ const t=j/m*(half?HP:Math.PI); for(let k=0;k<=n;k++){ const a=k/n*TAU,x=Math.sin(t)*Math.sin(a),y=Math.cos(t),z=Math.sin(t)*Math.cos(a); p.push(x,y,z); N.push(x,y,z); uv.push(k/n,1-j/m); if(j<m&&k<n){ const o=j*(n+1)+k; if(j) i.push(o,o+n+1,o+1); if(half||j<m-1) i.push(o+1,o+n+1,o+n+2); } } } return {p,n:N,uv,i}; });
const torG=(r,n,m)=>memo('t'+r+'|'+n+'|'+m,()=>{ const p=[],N=[],i=[],uv=[]; for(let j=0;j<=n;j++){ const a=j/n*TAU; for(let k=0;k<=m;k++){ const b=k/m*TAU,q=1+r*Math.cos(b); p.push(q*Math.sin(a),r*Math.sin(b),q*Math.cos(a)); N.push(Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)); uv.push(0,0); if(j<n&&k<m){ const o=j*(m+1)+k; i.push(o,o+m+1,o+1,o+1,o+m+1,o+m+2); } } } return {p,n:N,uv,i}; });
/* turned shape from a profile [[r,y],...] bottom to top */
const latG=(pts,n)=>{ const m=pts.length,p=[],N=[],i=[],uv=[]; for(let j=0;j<m;j++){ const a=pts[Math.max(0,j-1)],b=pts[Math.min(m-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1; for(let k=0;k<=n;k++){ const t=k/n*TAU,s=Math.sin(t),c=Math.cos(t); p.push(pts[j][0]*s,pts[j][1],pts[j][0]*c); N.push(dy/l*s,-dr/l,dy/l*c); uv.push(0,0); if(j<m-1&&k<n){ const o=j*(n+1)+k; i.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1); } } } return {p,n:N,uv,i}; };
K.lat=(pts,n=9)=>memo('l'+n+JSON.stringify(pts),()=>latG(pts,n));
/* flat shape [[x,y],...] with thickness 1 in z (centred) */
K.ext=pts=>memo('e'+JSON.stringify(pts),()=>{ let ar=0; pts.forEach((a,k)=>{ const b=pts[(k+1)%pts.length]; ar+=a[0]*b[1]-b[0]*a[1]; }); if(ar<0) pts=pts.slice().reverse(); const v=pts.map(q=>new T.Vector2(q[0],q[1])),fs=T.ShapeUtils.triangulateShape(v,[]),p=[],N=[],i=[],uv=[],n=pts.length;
  for(const s of [1,-1]){ const o=p.length/3; for(const q of pts){ p.push(q[0],q[1],s*.5); N.push(0,0,s); uv.push(0,0); } for(const f of fs) s>0?i.push(o+f[0],o+f[1],o+f[2]):i.push(o+f[0],o+f[2],o+f[1]); }
  for(let k=0;k<n;k++){ const a=pts[k],b=pts[(k+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,o=p.length/3; p.push(a[0],a[1],.5,a[0],a[1],-.5,b[0],b[1],-.5,b[0],b[1],.5); for(let j=0;j<4;j++){ N.push(dy/l,-dx/l,0); uv.push(0,0); } i.push(o,o+1,o+2,o,o+2,o+3); } return {p,n:N,uv,i}; });
const QUAD={p:[-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],n:[0,0,1,0,0,1,0,0,1,0,0,1],uv:[0,0,1,0,1,1,0,1],i:[0,1,2,0,2,3]};
/* chamfered box: same 24 corners as a box, the bevel is spanned between the faces, 44 triangles */
const CB=(()=>{ const id=[],sg=[]; for(let k=0;k<8;k++) for(let a=0;a<3;a++) sg.push([k&1?1:-1,k&2?1:-1,k&4?1:-1,a]); const at=(k,a)=>k*3+a, pos=(v)=>{const s=sg[v];return [0,1,2].map(q=>s[q]*(q===s[3]?1:.8));};
  const tri=(a,b,c,skip)=>{ const A=pos(a),B=pos(b),C=pos(c),u=[0,1,2].map(q=>B[q]-A[q]),v=[0,1,2].map(q=>C[q]-A[q]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=n[0]*(A[0]+B[0]+C[0])+n[1]*(A[1]+B[1]+C[1])+n[2]*(A[2]+B[2]+C[2]); id.push(...(d>0?[a,b,c]:[a,c,b])); };
  for(let a=0;a<3;a++){ const u=1<<((a+1)%3),v=1<<((a+2)%3); for(const s of [0,1<<a]){ if(a===1&&!s) continue; const q=[s,s+u,s+u+v,s+v].map(k=>at(k,a)); tri(q[0],q[1],q[2]); tri(q[0],q[2],q[3]); } }
  for(let c=0;c<3;c++){ const a=(c+1)%3,b=(c+2)%3; for(const sa of [0,1<<a]) for(const sb of [0,1<<b]){ const k0=sa+sb,k1=k0+(1<<c); tri(at(k0,a),at(k1,a),at(k1,b)); tri(at(k0,a),at(k1,b),at(k0,b)); } }
  for(let k=0;k<8;k++) tri(at(k,0),at(k,1),at(k,2)); return {id,sg}; })();

/* ================================================================ writer */
const X=K.X0=[1,0,0,0,1,0,0,0,1,0,0,0]; // current frame: rows of the rotation (scaled), then the position
let Xs=1; const st=[];
/* run fn in a frame placed at x,y,z, turned by ry (then rx, rz), scaled by s */
K.at=(x,y,z,ry,fn,rx=0,rz=0,s=1)=>{ st.push(X.slice(),Xs); const o=X.slice(),R=rot(ry||0,rx,rz); for(let r=0;r<3;r++){ for(let c=0;c<3;c++) X[r*3+c]=(o[r*3]*R[c]+o[r*3+1]*R[3+c]+o[r*3+2]*R[6+c])*s; X[9+r]=o[r*3]*x+o[r*3+1]*y+o[r*3+2]*z+o[9+r]; } Xs*=s; fn(); Xs=st.pop(); const b=st.pop(); for(let i=0;i<12;i++) X[i]=b[i]; };
const Rm=new Float64Array(9), rot=(y,x,z)=>{ const cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x),cz=Math.cos(z),sz=Math.sin(z); // Ry*Rx*Rz
  Rm[0]=cy*cz+sy*sx*sz; Rm[1]=-cy*sz+sy*sx*cz; Rm[2]=sy*cx; Rm[3]=cx*sz; Rm[4]=cx*cz; Rm[5]=-sx; Rm[6]=-sy*cz+cy*sx*sz; Rm[7]=sy*sz+cy*sx*cz; Rm[8]=cy*cx; return Rm; };
/* small goods get fewer sides: how many depends on the real radius */
const XS=()=>Math.hypot(X[0],X[3],X[6]), few=(n,r)=>{ r*=XS(); return Math.min(n,r<.022?5:r<.045?6:r<.09?7:r<.16?9:12); }, fewm=(m,r)=>{ r*=XS(); return Math.min(m,r<.03?3:r<.11?4:r<.17?5:7); };
class Buf{
  constructor(){ this.n=0; this.ni=0; this.cap=2048; this.ci=4096; this.p=new Float32Array(this.cap*3); this.q=new Int8Array(this.cap*4); this.c=new Uint8Array(this.cap*4); this.m=new Uint8Array(this.cap*4); this.u=new Uint16Array(this.cap*2); this.i=new Uint32Array(this.ci); }
  room(v,k){ if(this.n+v>this.cap){ while(this.n+v>this.cap) this.cap*=2; const g=(a,s,C)=>{ const b=new C(this.cap*s); b.set(a); return b; }; this.p=g(this.p,3,Float32Array); this.q=g(this.q,4,Int8Array); this.c=g(this.c,4,Uint8Array); this.m=g(this.m,4,Uint8Array); this.u=g(this.u,2,Uint16Array); } if(this.ni+k>this.ci){ while(this.ni+k>this.ci) this.ci*=2; const b=new Uint32Array(this.ci); b.set(this.i); this.i=b; } }
  vert(j,x,y,z,a,b,c,m,al){ const p=this.p,o=j*3; p[o]=X[0]*x+X[1]*y+X[2]*z+X[9]; p[o+1]=X[3]*x+X[4]*y+X[5]*z+X[10]; p[o+2]=X[6]*x+X[7]*y+X[8]*z+X[11]; const u=X[0]*a+X[1]*b+X[2]*c,v=X[3]*a+X[4]*b+X[5]*c,w=X[6]*a+X[7]*b+X[8]*c,l=127/(Math.hypot(u,v,w)||1),q=j*4; this.q[q]=u*l; this.q[q+1]=v*l; this.q[q+2]=w*l;
    this.c[q]=m.r; this.c[q+1]=m.g; this.c[q+2]=m.b; this.c[q+3]=al===undefined?m.pt:al; this.m[q]=m.ro; this.m[q+1]=m.me; this.m[q+2]=255; this.m[q+3]=m.kind; }
  /* template g scaled by sx,sy,sz about its origin, turned, moved to x,y,z. uv: [u0,v0,u1,v1] */
  put(g,m,sx,sy,sz,x,y,z,ry=0,rx=0,rz=0,uv=null,al){ m=asM(m); const P=g.p,N=g.n,I=g.i,nv=P.length/3,o=this.n; this.room(nv,I.length); const t=ry||rx||rz,R=t?rot(ry,rx,rz):null;
    for(let k=0;k<nv;k++){ let a=P[k*3]*sx,b=P[k*3+1]*sy,c=P[k*3+2]*sz,d=N[k*3]/sx,e=N[k*3+1]/sy,f=N[k*3+2]/sz; const l=1/(Math.hypot(d,e,f)||1); d*=l;e*=l;f*=l; if(t){ const a1=R[0]*a+R[1]*b+R[2]*c,b1=R[3]*a+R[4]*b+R[5]*c,c1=R[6]*a+R[7]*b+R[8]*c,d1=R[0]*d+R[1]*e+R[2]*f,e1=R[3]*d+R[4]*e+R[5]*f,f1=R[6]*d+R[7]*e+R[8]*f; a=a1;b=b1;c=c1;d=d1;e=e1;f=f1; }
      this.vert(o+k,a+x,b+y,c+z,d,e,f,m,al); if(uv){ this.u[(o+k)*2]=65535*(uv[0]+(uv[2]-uv[0])*g.uv[k*2]); this.u[(o+k)*2+1]=65535*(uv[1]+(uv[3]-uv[1])*g.uv[k*2+1]); } else this.u[(o+k)*2]=this.u[(o+k)*2+1]=0; }
    for(let k=0;k<I.length;k++) this.i[this.ni+k]=o+I[k]; this.n+=nv; this.ni+=I.length; return this; }
  /* boxes: y is the underside, x and z the middle */
  box(c,w,h,d,x,y,z,ry,rx,rz){ return this.put(boxG(rx||rz?ALL:y<1.3?NOB:ALL),c,w,h,d,x,y+h/2,z,ry,rx,rz); }
  it(c,w,h,d,x,y,z,ry){ return this.put(boxG(ITEM),c,w,h,d,x,y+h/2,z,ry); }           // goods on a shelf: no back, no underside
  cb(c,w,h,d,x,y,z,r=.02,ry=0,rx=0,rz=0){ if(this.lite&&Math.max(w,h,d)*XS()<.13) return ry||rx||rz?this.box(c,w,h,d,x,y,z,ry,rx,rz):this.it(c,w,h,d,x,y,z); c=asM(c); r=Math.min(r,w*.49,h*.49,d*.49); const o=this.n; this.room(24,CB.id.length); const t=ry||rx||rz,R=t?rot(ry,rx,rz):null,H=[w/2,h/2,d/2]; y+=h/2;
    for(let k=0;k<24;k++){ const s=CB.sg[k],A=s[3]; let a=s[0]*(A===0?H[0]:H[0]-r),b=s[1]*(A===1?H[1]:H[1]-r),e=s[2]*(A===2?H[2]:H[2]-r),d1=A===0?s[0]:0,e1=A===1?s[1]:0,f1=A===2?s[2]:0; if(t){ const a1=R[0]*a+R[1]*b+R[2]*e,b1=R[3]*a+R[4]*b+R[5]*e,c1=R[6]*a+R[7]*b+R[8]*e,D=R[0]*d1+R[1]*e1+R[2]*f1,E=R[3]*d1+R[4]*e1+R[5]*f1,F=R[6]*d1+R[7]*e1+R[8]*f1; a=a1;b=b1;e=c1;d1=D;e1=E;f1=F; } this.vert(o+k,a+x,b+y,e+z,d1,e1,f1,c); this.u[(o+k)*2]=this.u[(o+k)*2+1]=0; }
    for(let k=0;k<CB.id.length;k++) this.i[this.ni+k]=o+CB.id[k]; this.n+=24; this.ni+=CB.id.length; return this; }
  cyl(c,r,h,x,y,z,n=10,top=1,rx=0,rz=0){ if(this.lite) n=few(n,Math.max(r,r*top)); return this.put(cylG(n,top,!!(rx||rz)),c,r,h,r,x,y,z,0,rx,rz); }
  tube(c,r,h,x,y,z,n=10,top=1){ if(this.lite) n=few(n,r); return this.put(cylG(n,top,false,false),c,r,h,r,x,y,z); }   // no lid
  sph(c,r,x,y,z,sy=1,n=8,m=6,sz=1,ry=0,rx=0,rz=0){ if(this.lite){ n=few(n,r*.8); m=fewm(m,r); } return this.put(sphG(n,m),c,r,r*sy,r*sz,x,y,z,ry,rx,rz); }
  dome(c,r,x,y,z,sy=1,n=8,m=3,ry=0,rx=0,rz=0){ if(this.lite){ n=few(n,r); m=Math.min(m,r*XS()<.09?2:4); } return this.put(sphG(n,m,true),c,r,r*sy,r,x,y,z,ry,rx,rz); }
  tor(c,R,r,x,y,z,rx=0,ry=0,n=12,m=6,rz=0){ if(this.lite){ n=Math.min(n,R*XS()<.05?7:10); m=Math.min(m,r*XS()<.02?3:5); } return this.put(torG(Math.round(r/R*100)/100,n,m),c,R,R,R,x,y,z,ry,rx,rz); }
  lat(c,pts,x,y,z,s=1,n=9,ry=0,rx=0,rz=0){ if(this.lite) n=few(n,pts[Math.min(pts.length-1,2)][0]*s*1.2); return this.put(K.lat(pts,n),c,s,s,s,x,y,z,ry,rx,rz); }
  ext(c,pts,d,x,y,z,s=1,ry=0,rx=0,rz=0){ return this.put(K.ext(pts),c,s,s,d,x,y,z,ry,rx,rz); }
  bar(c,r,ax,ay,az,bx,by,bz,n=5){ if(this.lite&&r*XS()<.02) n=3; const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz)||1e-6; return this.put(cylG(n,1,false,false),c,r,l,r,ax,ay,az,Math.atan2(dx,dz),Math.acos(Math.max(-1,Math.min(1,dy/l))),0); }
  flat(c,x0,z0,x1,z1,y){ return this.put(QUAD,c,x1-x0,z1-z0,1,(x0+x1)/2,y,(z0+z1)/2,0,-HP,0,[0,0,1,1]); }
  /* wall panel facing +z before ry; y = underside. rows: for the "goods" patterns, how many shelves it shows */
  pan(c,w,h,x,y,z,ry=0,rows=0,u0=0){ return this.put(QUAD,c,w,h,1,x,y+h/2,z,ry,0,0,rows?[u0/16,0,(u0+w)/16,rows/16]:[0,0,1,1]); }
  /* picture from the atlas; y = middle */
  sign(k,w,h,x,y,z,ry=0,rx=0,lit=0,rz=0,tint=0xffffff){ const e=typeof k==='string'?cells[k]:k; if(!e){ console.warn('no cell',k); return this; } return this.put(QUAD,mt(tint,.5,0,lit?5:2,0),w,h||w/e.ar,1,x,y,z,ry,rx,rz,e); }
  tris(){ return this.ni/3; }
  /* copy another buffer in, moved by x,z and turned by 0 or 180 degrees */
  join(b,x,z,s){ this.room(b.n,b.ni); const o=this.n; for(let k=0;k<b.n;k++){ const j=(o+k)*3,i=k*3; this.p[j]=x+s*b.p[i]; this.p[j+1]=b.p[i+1]; this.p[j+2]=z+s*b.p[i+2]; const J=(o+k)*4,q=k*4; this.q[J]=s*b.q[q]; this.q[J+1]=b.q[q+1]; this.q[J+2]=s*b.q[q+2]; } this.c.set(b.c.subarray(0,b.n*4),o*4); this.m.set(b.m.subarray(0,b.n*4),o*4); this.u.set(b.u.subarray(0,b.n*2),o*2); for(let k=0;k<b.ni;k++) this.i[this.ni+k]=o+b.i[k]; this.n+=b.n; this.ni+=b.ni; }
  geometry(){ const g=new T.BufferGeometry(),n=this.n,A=(a,s,k)=>new T.BufferAttribute(a.slice(0,n*s),s,k); g.setAttribute('position',A(this.p,3)); g.setAttribute('normal',A(this.q,4,true)); g.setAttribute('aC',A(this.c,4,true)); g.setAttribute('aM',A(this.m,4,true)); g.setAttribute('aU',A(this.u,2,true)); g.setIndex(new T.BufferAttribute(n>65535?this.i.slice(0,this.ni):new Uint16Array(this.i.subarray(0,this.ni)),1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}
/* the see-through layer */
class Over extends Buf{
  glass(w,h,d,x,y,z,a=.2,c=0xd4eef0,ry=0,rx=0){ return this.put(boxG(d<.03?48:ALL-8),mt(c,.06,.1,0,0),w,h,d,x,y+h/2,z,ry,rx,0,null,Math.round(a*255)); }
  pane(w,h,x,y,z,ry=0,a=.2,c=0xd4eef0,rx=0){ return this.put(QUAD,mt(c,.06,.1,0,0),w,h,1,x,y+h/2,z,ry,rx,0,null,Math.round(a*255)); }
  shade(x,z,w,d,a=.45,y=.03,ry=0){ return this.put(QUAD,mt(0,1,0,1,0),w,d,1,x,y,z,ry,-HP,0,[0,0,1,1],Math.round(a*255)); }
  steam(x,y,z,w=.4,h=.7,a=.5){ for(const r of [0,HP]) this.put(QUAD,mt(0xffffff,1,0,2,0),w,h,1,x,y+h/2,z,r,0,0,[0,0,1,1],Math.round(a*255)); return this; }
  halo(c,w,h,x,y,z,ry=0,a=.35,rx=0){ return this.put(QUAD,mt(c,1,0,3,0),w,h,1,x,y,z,ry,rx,0,[0,0,1,1],Math.round(a*255)); }
  jar(c,r,h,x,y,z,a=.25,n=8,top=1){ return this.put(cylG(n,top,false,true),mt(c,.06,.1,0,0),r,h,r,x,y,z,0,0,0,null,Math.round(a*255)); }
}
K.Buf=Buf; K.Over=Over;

/* ================================================================ assembly */
/* z of the shop fronts, distances at which layers appear */
const FAR_N=36, FAR_F=95, FAR_R=130;
AL.buildShops=()=>{
  const t0=(typeof performance!=='undefined'?performance:Date).now(); K.drawAtlas(); makeMats();
  const f1=new T.Group(),roof=new T.Group(); f1.name='shops'; roof.name='shopLids'; const F1=L.F1;
  const uniq=new Map(), units=[], blocks=new Map(), doors={}; const st={units:L.units.length,unique:0,trisShell:0,trisFurniture:0,trisProducts:0,trisRoof:0,perStyle:{},ms:0};
  const block=(fr,x)=>{ const k=fr===0?'A'+Math.floor((x+114)/104):(fr<3?'B':'C')+(x<0?0:1)+(fr&1); let b=blocks.get(k); if(!b) blocks.set(k,b={k,s:L.FR[fr].s,S:new Buf(),F:new Buf(),O:new Over(),R:new Buf()}); return b; };
  const place=(q,fr,x)=>{ const f=L.FR[fr],wx=f.ox+f.s*x,wz=f.oz+f.s*-58,b=block(fr,x); for(const l of ['S','F','O','R']) b[l].join(q[l],wx,wz,f.s); if(q.geo){ const m=new T.Mesh(q.geo,K.solid); m.position.set(wx,F1,wz); m.rotation.y=f.s<0?Math.PI:0; m.updateMatrix(); m.matrixAutoUpdate=false; m.visible=false; m.receiveShadow=true; m.name='goods '+q.name; f1.add(m); units.push({m,x:wx,z:wz-f.s*4,s:f.s,hw:q.w/2,far:q.far||FAR_N}); } };
  const model=(key,name,w,seed,build)=>{ let q=uniq.get(key); if(q) return q; q={name,w,S:new Buf(),F:new Buf(),N:new Buf(),O:new Over(),R:new Buf(),l:-w/2,r:w/2,rnd:AL.rng(seed)}; q.N.lite=true; q.pick=a=>a[Math.floor(q.rnd()*a.length)]; q.rr=(a,b)=>a+(b-a)*q.rnd(); build(q); if(q.N.ni) q.geo=q.N.geometry(); uniq.set(key,q); return q; };
  for(const u of L.units){ const x=u.x-u.fr*L.VB, key=u.name+'|'+u.w.toFixed(2);
    const q=model(key,u.name,u.w,17+u.name.length*31+Math.round(u.w*10),q=>{ q.u=u; const p=L.unitPlan(u), rel=a=>[a[0]-u.x,a[1]+58]; q.tables=p.tables.map(rel); q.spots=p.spots.map(s=>({...s,x:s.x-u.x,z:s.z+58,tx:s.tx===undefined?0:s.tx-u.x,tz:s.tz===undefined?0:s.tz+58})); q.stalls=p.stalls.map(a=>[a[0]-u.x,a[1]]); q.sinks=p.sinks.map(a=>[a[0]-u.x,a[1]]); q.till=p.till&&{x:p.till.x-u.x,z:p.till.z+58}; q.gondola=p.gondola&&{x:p.gondola.x-u.x,z0:p.gondola.z0+58,z1:p.gondola.z1+58,w:p.gondola.w};
      const c1=u.color,c2=u.color2; q.c1=c1; q.c2=c2; q.items=u.items; q.door=[q.l+.3,q.r-.3]; (K.styles[u.style]||K.styles.gifts)(q,u); st.perStyle[u.style]=[q.S.tris(),q.F.tris(),q.O.tris(),q.N.tris(),q.R.tris()]; });
    doors[u.id]=[u.x+q.door[0],u.x+q.door[1]]; place(q,u.fr,x); }
  let i=0; for(const n of L.nooks){ const x=n.x-n.fr*L.VB, v=i++%3, q=model('nook|'+n.t+'|'+n.w.toFixed(2)+'|'+v,'nook '+n.t,n.w,900+i,q=>{ q.v=v; K.nook(q,n.t); st.perStyle['nook-'+n.t]=[q.S.tris(),q.F.tris(),q.O.tris(),q.N.tris(),q.R.tris()]; }); place(q,n.fr,x); }
  const bl=[]; let calls=0;
  for(const b of blocks.values()){ const e={s:b.s,S:null,F:null,O:null,R:null,x0:0,x1:0,z0:0,z1:0}; for(const l of ['S','F','O','R']){ if(!b[l].ni) continue; const g=b[l].geometry(),m=new T.Mesh(g,l==='O'?K.over:K.solid); m.position.y=F1; m.updateMatrix(); m.matrixAutoUpdate=false; m.name='shops'+l+b.k; m.receiveShadow=l!=='O'; m.castShadow=l==='S'||l==='R'; if(l==='O') m.renderOrder=24; (l==='R'?roof:f1).add(m); e[l]=m; calls++; } const B=e.S.geometry.boundingBox; e.x0=B.min.x; e.x1=B.max.x; e.z0=B.min.z; e.z1=B.max.z; st.trisShell+=b.S.tris(); st.trisFurniture+=b.F.tris()+b.O.tris(); st.trisRoof+=b.R.tris(); b.S=b.F=b.O=b.R=null; bl.push(e); }
  for(const q of uniq.values()){ if(q.geo) st.trisProducts+=q.geo.index.count/3; q.S=q.F=q.O=q.R=q.N=null; }
  st.unique=uniq.size; st.blocks=bl.length; st.meshes=calls+units.length; st.atlasRows=K.atlasUse(); st.ms=Math.round((typeof performance!=='undefined'?performance:Date).now()-t0); geoCache.clear();
  /* which layers show (eyes below the ceiling and behind the back wall see nothing of a shop): plain distance tests with a little hysteresis. At most two shops are switched on per frame, nearest first by order of need */
  const v=new T.Vector3(), out={f1,roof,stats:st,doors,quality:1,
    update(dt,cam,sim){ if(dt>0) uT.value=(uT.value+dt)%3600; if(!cam) return; if(cam.isObject3D) cam.getWorldPosition(v); else v.copy(cam); const cx=v.x,cy=v.y-F1-1.5,cz=v.z,Q=out.quality,low=cy<1.8,op=AL.W&&AL.W.openMode;
      for(let i=0;i<bl.length;i++){ const b=bl[i],dx=Math.max(b.x0-cx,0,cx-b.x1),dz=Math.max(b.z0-cz,0,cz-b.z1),d=Math.sqrt(dx*dx+dz*dz+cy*cy); const f=d<FAR_F*Q*(b.F&&b.F.visible?1.06:1)&&!(low&&(b.s>0?cz<b.z0:cz>b.z1)); if(b.F) b.F.visible=f; if(b.O) b.O.visible=f; if(b.R) b.R.visible=d<FAR_R; b.S.castShadow=!!op; }
      let on=0; for(let i=0;i<units.length;i++){ const e=units[i],dx=Math.max(0,Math.abs(e.x-cx)-e.hw),dz=Math.max(0,Math.abs(e.z-cz)-4),d=Math.sqrt(dx*dx+dz*dz+cy*cy),lim=low&&(cz-e.z)*e.s<-4?0:e.far*Q; if(e.m.visible){ if(d>lim*1.07) e.m.visible=false; } else if(d<lim&&(on<2||d<14)){ e.m.visible=true; on++; } } } };
  return out;
};
}
