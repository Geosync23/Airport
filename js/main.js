/* App: renderer, sky, cameras, input and interface. */
{
const T=THREE,S=AL.S,{lerp,clamp,smooth,toward,CY,S0,FLOOR}=AL,D=Math.PI/180,V=(x,y,z)=>new T.Vector3(x,y,z),$=id=>document.getElementById(id);
const wait=()=>new Promise(r=>setTimeout(r,16));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
const boot=async()=>{
  const step=async(t,p)=>{$('ltext').textContent=t;$('lbar').style.width=p+'%';await wait();await wait();};
  await step('Unpacking the box',6);
  const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!window.TEST});
  ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.localClippingEnabled=true;
  let pr=Math.min(devicePixelRatio||1,coarse?1.5:2);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,16000);
  const size=()=>{ren.setPixelRatio(pr);ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};addEventListener('resize',size);

  /* ----- sky, light, time of day ----- */
  const TOD={day:{sun:[-.55,.72,-.42],col:'#fff1dc',i:3.0,hemi:.62,top:'#2b6cb8',mid:'#8fc3e6',hor:'#dcebf0',night:0,exp:.92,g:'#8f9a86'},
    gold:{sun:[-.80,.27,.40],col:'#ffc48c',i:3.3,hemi:.85,top:'#4777b5',mid:'#b9bfcf',hor:'#ffdcae',night:.25,exp:1.12,g:'#a39c8c'},
    night:{sun:[-.4,.62,.5],col:'#b4c8f2',i:.75,hemi:.55,top:'#081230',mid:'#1a2c52',hor:'#3d5078',night:1,exp:1.35,g:'#2a3446'}};
  const su={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()},gnd:{value:new T.Color()},sun:{value:V(0,1,0)},sc:{value:new T.Color()},nt:{value:0},disc:{value:1},tm:{value:0}};
  const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:su,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d;uniform vec3 top,mid,hor,gnd,sun,sc;uniform float nt,disc,tm;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=v.y;vec3 c=y>0.?mix(mix(hor,mid,smoothstep(0.,.22,y)),top,smoothstep(.12,.85,y)):mix(hor,gnd,smoothstep(0.,-.06,y));
      float m=max(dot(v,sun),0.);c+=sc*(pow(m,700.)*9.*disc*(1.-nt*.75)+pow(m,40.)*.16*(1.-nt*.8)+pow(m,6.)*.10*(1.-nt));
      if(y>.015){vec2 p=v.xz/(y+.09)*1.25+tm*.004;float q=smoothstep(.52,.80,fb(p)+.12*fb(p*3.1)),e=smoothstep(.02,.22,y);float lit=.72+.5*fb(p+sun.xz*.22);c=mix(c,mix(hor,vec3(1.),.55)*lit*(1.-nt*.86),q*e*.72);
        if(nt>.3){vec2 g=floor(v.xz/(y+.35)*170.);float s=step(.9972,h(g));c+=vec3(.9,.95,1.)*s*h(g+3.)*nt*(1.-q)*e;}}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const sky=new T.Mesh(new T.SphereGeometry(1,48,32),skyM);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const envS=new T.Scene(),envM=skyM.clone();envM.uniforms=su;envM.fragmentShader=skyM.fragmentShader.replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','');envM.vertexShader='varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';envM.depthWrite=true;envS.add(new T.Mesh(new T.SphereGeometry(50,48,32),envM));
  const pm=new T.PMREMGenerator(ren),envC={};
  const sun=new T.DirectionalLight('#fff',3),hemi=new T.HemisphereLight('#cfe4ff','#7d8372',.6);sun.castShadow=true;sun.shadow.mapSize.setScalar(coarse?2048:4096);sun.shadow.bias=-.0003;scene.add(sun,sun.target,hemi);
  scene.fog=new T.Fog('#dcebf0',900,11000);
  let tod='day',clouds=null;const sunDir=V(0,1,0);
  const setTOD=k=>{tod=k;if(clouds)for(const m of clouds.children)m.material.color.set(k==='night'?'#46536f':k==='gold'?'#ffe0c0':'#ffffff');const q=TOD[k];sunDir.set(...q.sun).normalize();su.sun.value.copy(sunDir);su.top.value.set(q.top);su.mid.value.set(q.mid);su.hor.value.set(q.hor);su.gnd.value.set(q.g);su.sc.value.set(q.col);su.nt.value=q.night;S.night=q.night;sun.color.set(q.col);sun.intensity=q.i;hemi.intensity=q.hemi;hemi.color.set(q.mid).lerp(new T.Color('#fff'),.4);hemi.groundColor.set(q.g);ren.toneMappingExposure=q.exp;scene.fog.color.set(q.hor);
    if(!envC[k]){su.disc.value=.12;envC[k]=pm.fromScene(envS,.015).texture;su.disc.value=1;}scene.environment=envC[k];};
  setTOD('day');

  /* ----- build ----- */
  await step('Moulding the fuselage and wings',18); const root=new T.Group();root.rotation.order='YXZ';scene.add(root);const ex=AL.buildExterior();root.add(ex.group);
  await step('Fitting '+AL.ROWN*6+' seats, trays and pockets',42); const cab=AL.buildCabin(ex);root.add(cab.group);
  await step('Wiring the cockpit',60); let ck=null;if(AL.buildCockpit){ck=AL.buildCockpit();root.add(ck.group);}
  await step('Paving the airport',76); let ap=null;if(AL.buildAirport){ap=AL.buildAirport();scene.add(ap.group);}
  AL.mvCam=cam; await step('Hiring 200 staff',80); const sim=AL.buildSim({pax:coarse?94:100,clock0:7*60+50}); const people=AL.buildPeople(),movers=AL.buildMovers();people.group.name='people';movers.group.name='movers';people.cabinGroup.name='aboard';ex.group.name='skin';if(ap)ap.group.name='ap';scene.add(people.group,movers.group);root.add(people.cabinGroup);
  for(let k=0;k<25;k++){await step('Opening the airport',80+k*.38);sim.skip(6);}
  await step('Slicing the cutaway',90); const cut=AL.buildCutaway();root.add(cut.group);scene.add(cut.soil);
  const aud=AL.buildAudio?AL.buildAudio():null;let sound=true,started=false;AL.play=n=>{if(started&&aud)aud.play(n);};
  const plane=new T.Plane(V(-1,0,0),50);for(const m of AL.acMats){m.shadowSide=T.DoubleSide;}
  const uvM=new Set(AL.acMats);root.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))uvM.add(m);});for(const c of cut.group.children)uvM.delete(c===cut.group.children[0]||c.material.map?c.material:null);
  const gse=null,world=AL.world; const radio=AL.buildRadio?AL.buildRadio(()=>aud&&(typeof aud.context==='function'?aud.context():aud.context)):null;

  /* clouds to climb through */
  const puffT=AL.canvas(256,256,c=>{const r=AL.rng(3);for(let i=0;i<46;i++){const a=r()*7,q=r()*66,x=128+Math.cos(a)*q,y=132+Math.sin(a)*q*.62,R=22+r()*36,g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,256,256);}});
  clouds=new T.Group();{const r=AL.rng(17);for(let i=0;i<70;i++){const m=new T.Sprite(new T.SpriteMaterial({map:puffT,transparent:true,depthWrite:false,opacity:.55+r()*.35,fog:true}));const cl=i%10;const cx=-2600+cl*920,cz=(cl%2?1:-1)*(330+((cl*7)%5)*210);m.position.set(cx+(r()-.5)*420,470+(cl%3)*90+(r()-.5)*60,RZ()+cz+(r()-.5)*260);m.scale.set(260+r()*240,130+r()*110,1);clouds.add(m);}scene.add(clouds);}
  function RZ(){return AL.L.rwL.z;}

  /* smoke puffs */
  const smoke=[];{for(let i=0;i<70;i++){const m=new T.Sprite(new T.SpriteMaterial({map:puffT,transparent:true,depthWrite:false,opacity:0,color:'#dfe3e4'}));m.visible=false;scene.add(m);smoke.push({m,l:0,v:V(0,0,0)});}}
  const emit=(p,v,s,l,o,c)=>{const q=smoke.find(q=>q.l<=0);if(!q)return;q.m.position.copy(p);q.v.copy(v);q.s=s;q.l=q.L=l;q.o=o;q.m.material.color.set(c||'#dfe3e4');q.m.visible=true;q.m.material.rotation=Math.random()*6;};
  const R3=()=>Math.random()-.5;
  const puff=(k,i)=>{if(k==='tyre')for(let n=0;n<26;n++){const p=root.localToWorld(V((n%2?1:-1)*3.8+R3()*1.2,.3,.6+R3()));emit(p,V(22+R3()*22,1.2+Math.random()*2,R3()*4),2.2+Math.random()*2,1.4+Math.random(),.62,'#e9ecec');}
    if(k==='start')for(let n=0;n<9;n++){const p=root.localToWorld(V((i?1:-1)*5.75,1.8,-1.4+n*.35));emit(p,V(0,.5,2.2+Math.random()*2).applyEuler(new T.Euler(0,root.rotation.y,0)),1.2,1.6+Math.random(),.30,'#aab0b3');}};

  /* ----- captions, steps, fade ----- */
  let capT=0;const say=(a,b)=>{$('capt').textContent=a;$('capd').textContent=b;$('cap').classList.remove('off');capT=7;};
  const fade=f=>{$('fade').classList.add('on');setTimeout(()=>{f();setTimeout(()=>$('fade').classList.remove('on'),120);},reduce?0:520);};
  let A=null;
  /* the strip along the bottom: what the aircraft you are watching is doing. Tap another step to jump to an aircraft that is doing it right now */
  let F=null; F=AL.buildFlight({root,jetway:null,tug:null,gse,ex,say:()=>{},fade,onPhase:()=>{},puff});AL.F=F;
  const pz=()=>{$('pause').setAttribute('aria-pressed',!sim.speed);$('pause').textContent=sim.speed?'Pause':'Resume';};$('pause').onclick=()=>{A.setSpeed(sim.speed?0:1);};
  $('spd').onclick=()=>{A.setSpeed(sim.speed===1?2:sim.speed===2?4:1);};
  $('play').onclick=()=>{unlock();setView('cine');};$('skip').onclick=()=>{unlock();A.nextPlane();};
  const unlock=()=>{if(!started&&aud){started=true;try{aud.start();aud.setMuted(!sound);}catch(e){}}};addEventListener('pointerdown',unlock,{once:true});

  /* ----- views ----- */
  const L=(x,y,z)=>V(x,y,z);const eye=ck?ck.eyes:{capt:V(-.53,4.66,3.1-S0),fo:V(.53,4.66,3.1-S0),jump:V(0,4.75,3.95-S0)};
  let G=null; const VIEWS={
    play:{g:'play',n:'Traveller',kind:'play'},
    orbit:{g:'out',n:'Free orbit',kind:'orbit',tgt:L(0,3.6,-1),dist:40,yaw:-2.45,pitch:.16,fov:38},
    engine:{g:'out',n:'Engine',kind:'orbit',tgt:L(-5.75,1.8,-5.2),dist:8.5,yaw:-2.75,pitch:.05,fov:40},
    wing:{g:'out',n:'Flaps',kind:'orbit',tgt:L(8,2.9,2.4),dist:14,yaw:.62,pitch:.22,fov:40},
    gear:{g:'out',n:'Landing gear',kind:'orbit',tgt:L(-3,1.3,0),dist:7.5,yaw:-1.0,pitch:-.02,fov:45},
    tail:{g:'out',n:'Tail camera',kind:'eye',p:L(0,12.15,14.6),yaw:0,pitch:-.27,fov:58},
    air:{g:'out',n:'Whole airport',kind:'orbit',tgt:L(0,2,40),dist:420,yaw:.5,pitch:.42,fov:42},
    tower:{g:'out',n:'Control tower',kind:'track',world:1,p:()=>V(-112,31,-62),fov:0,yaw:0,pitch:0},
    rwy:{g:'out',n:'Runway side',kind:'track',world:1,p:()=>{const p=sim.hero.plane,i=p&&!p.out;return V(i?AL.TDX-160:460,3.2,(i?AL.L.rwR.z:RZ())+46);},fov:0,yaw:0,pitch:0},
    capt:{g:'ck',n:'Captain',kind:'eye',p:eye.capt,yaw:0,pitch:-.17,fov:68},
    fo:{g:'ck',n:'First officer',kind:'eye',p:eye.fo,yaw:0,pitch:-.17,fov:68},
    jump:{g:'ck',n:'Jump seat',kind:'eye',p:eye.jump,yaw:0,pitch:-.12,fov:72},
    over:{g:'ck',n:'Overhead panel',kind:'eye',p:eye.jump.clone().add(V(0,-.18,-.12)),yaw:0,pitch:.72,fov:62},
    seat:{g:'cab',n:'Seat 16A',kind:'eye',...AL.seatLook(16,0),fov:70,row:16,i:0},
    aisle:{g:'cab',n:'Walk the aisle',kind:'eye',p:V(0,FLOOR+1.62,-10.6),yaw:Math.PI,pitch:-.08,fov:66,walk:1},
    gal1:{g:'cab',n:'Front door',kind:'eye',p:V(.15,FLOOR+1.6,5.15-S0),yaw:1.5,pitch:-.1,fov:72},
    gal2:{g:'cab',n:'Aft galley',kind:'eye',p:V(0,FLOOR+1.6,29.3-S0),yaw:Math.PI,pitch:-.12,fov:72},
    cut:{g:'cut',n:'Whole aircraft',kind:'flat',c:V(0,CY-2.1,1.2),w:42}, cutf:{g:'cut',n:'Nose',kind:'flat',c:V(0,CY-.1,-12.4),w:12.5}, cutm:{g:'cut',n:'Middle',kind:'flat',c:V(0,CY-.3,-.5),w:14}, cuta:{g:'cut',n:'Tail',kind:'flat',c:V(0,CY+1.4,14.5),w:16},
    cut3:{g:'cut',n:'In the real world',kind:'orbit',clip:1,tgt:L(0,3.4,0),dist:34,yaw:1.35,pitch:.2,fov:38}, cut3f:{g:'cut',n:'Real world, front',kind:'orbit',clip:1,tgt:L(0,3.9,-9.5),dist:12,yaw:1.25,pitch:.16,fov:42},
    cine:{g:'cine',n:'Cinematic',kind:'cine'}};
  for(const k in AL.AIRVIEWS)VIEWS[k]={g:'sim',kind:'world',...AL.AIRVIEWS[k]};delete VIEWS.air;delete VIEWS.tower;
  AL.TDX=400;for(const k in VIEWS)VIEWS[k].id=k;
  const GROUPS=[['sim','Airport','a_over'],['out','Aircraft','orbit'],['ck','Cockpit','capt'],['cab','Cabin','seat'],['cut','Cutaway','cut'],['cine','Cinematic','cine']];
  let view={},C={yaw:0,pitch:0,dist:40,fov:45,pan:V(0,0,0),p:V(0,0,0)},ease=1;const from={p:V(0,0,0),q:new T.Quaternion(),fov:45};const last={};let cutX=3.2,flat={c:V(0,0,0),w:42};
  const inside=()=>view.kind==='play'?!!(G&&(G.cine?shot.in:G.inn)):view.g==='ck'||view.g==='cab'||(view.kind==='cine'&&shot.in);
  const setView=id=>{const v=VIEWS[id];from.p.copy(cam.position);from.q.copy(cam.quaternion);from.fov=cam.fov;const same=view.g===v.g&&v.kind===view.kind&&v.kind!=='track';ease=same&&!reduce?0:1;const was=view.g;view=v;last[v.g]=id;
    if(v.kind==='flat'){if(was!=='cut'){flat.c.copy(v.c);flat.w=v.w;cutX=reduce?0:2.6;}flat.tc=v.c.clone();flat.tw=v.w;ease=1;}else if(v.kind==='world'){A.enter(v);}else if(v.kind!=='cine'&&v.kind!=='play'){C.yaw=v.yaw;C.pitch=v.pitch;C.dist=v.dist||1;C.fov=v.fov||45;C.zoom=1;C.pan.set(0,0,0);C.p.copy(typeof v.p==='function'?v.p():v.p||V(0,0,0));}
    const c=v.g==='cut',fl2=v.kind==='flat';for(const m of uvM){m.clippingPlanes=c?[plane]:null;m.needsUpdate=true;}cut.group.visible=c;$('labels').hidden=!fl2;document.body.dataset.g=v.g;if(v.clip&&!(was==='cut'))cutX=reduce?0:2.6;
    people.setCut(fl2);if(v.kind!=='world'){A.shut();A.stopFollow();A.setLayer('roof');}
    if(G&&was==='play'&&v.g!=='play')G.quit(1);drawViews();};
  AL.setView=setView;
  const drawViews=()=>{$('groups').replaceChildren(...GROUPS.map(([g,n,d])=>{const b=document.createElement('button');b.id='g-'+g;b.textContent=n;b.setAttribute('aria-pressed',view.g===g);b.onclick=()=>setView(last[g]||d);return b;}));
    const subs=Object.values(VIEWS).filter(v=>v.g===view.g);$('subs').replaceChildren(...(subs.length<2?[]:subs.map(v=>{const b=document.createElement('button');b.id='v-'+v.id;b.textContent=v.n;b.setAttribute('aria-pressed',v===view);b.onclick=()=>setView(v.id);return b;})));
    if(view.g==='cab'){const b=document.createElement('button');b.id='pick';b.textContent='Choose a seat';b.className='hot';b.onclick=()=>$('seatdlg').showModal();$('subs').prepend(b);}
    $('hint').textContent=view.clip?'The aircraft is cut open where it stands. Drag to turn, pinch to zoom':view.kind==='world'?'One finger turns, two fingers move, pinch to zoom. Tap anyone or anything':view.walk?'Drag to look, arrow keys or the pad to walk':view.kind==='flat'?'Drag to slide, scroll or pinch to zoom, tap a label':view.kind==='cine'?'The camera follows the action':view.g==='out'?'Drag to turn, scroll or pinch to zoom, tap parts to work them':'Drag to look around, tap things to use them';$('pad').hidden=!view.walk;};
  /* seat map */
  {const h=[];for(const i of [5,4,3,-1,2,1,0]){if(i<0){h.push('<div class="aisle">aisle</div>');continue;}h.push('<div class="r"><b>'+AL.LETTER[i]+'</b>'+Array.from({length:AL.ROWN},(_,r)=>`<button data-r="${r+1}" data-i="${i}" aria-label="Seat ${r+1}${AL.LETTER[i]}">${r+1}</button>`).join('')+'</div>');}$('seats').innerHTML=h.join('');
   $('seats').onclick=e=>{const b=e.target.closest('button');if(!b)return;const r=+b.dataset.r,i=+b.dataset.i,v=VIEWS.seat;Object.assign(v,AL.seatLook(r,i));v.n='Seat '+r+AL.LETTER[i];v.row=r;v.i=i;$('seatdlg').close();setView('seat');};
   document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d||e.target.closest('.x'))d.close();});}
  AL.onCard=()=>$('card').showModal();

  /* cut-away labels */
  const lab=cut.labels.map(l=>{const b=document.createElement('button');b.textContent=l.t;b.onclick=()=>{flat.tc=l.p.clone();flat.tw=7;};$('labels').append(b);return {...l,b};});

  /* ----- cinematic shots: p and look are in the aircraft's heading frame unless w (world) or in (cabin) ----- */
  const sh=(o)=>o, shot={k:'',t:0,in:false};
  const SH={
    a:{p:[-27,4.2,-31],q:[-22,3.2,-34],l:[0,4,-5],f:36}, b:{p:[-12,1.5,-16],q:[-9.5,1.4,-14],l:[-4.5,2.6,-4],f:46}, c:{in:1,p:[0,4.98,-9.8],q:[0,4.9,4],l:[0,-.5,10],f:62}, d:{p:[34,15,30],q:[26,17,36],l:[0,4,0],f:42},
    pu1:{p:[-9,1.5,-33],q:[-7,1.7,-29],l:[0,2.6,-10],f:40}, pu2:{p:[-46,26,-8],q:[-40,30,14],l:[2,2,0],f:44}, pu3:{in:1,p:eye.capt.toArray(),q:eye.capt.toArray(),l:[.2,-.34,-1],f:68}, pu4:{p:[-15,2,30],q:[-19,3,24],l:[0,4.5,4],f:42},
    e1:{p:[-10.2,2.1,-13.4],q:[-8.9,2.0,-12.2],l:[-5.75,1.85,-6],f:40}, e1b:{p:[-10.5,2.3,3.5],q:[-9.4,2.0,1.6],l:[-5.75,1.8,-3],f:44}, ec:{in:1,p:[-.18,4.62,3.0-S0],q:[-.1,4.58,2.95-S0],l:[.06,-.52,-1],f:46}, e2:{p:[10.4,2.0,-12.8],q:[8.8,2.0,-12.6],l:[5.75,1.85,-6],f:40}, fl:{p:[13,4.7,14],q:[10.5,4.3,12],l:[6,2.8,2],f:44}, fc:{p:[13,8.5,31],q:[9,8,32],l:[2,6,14],f:42},
    tx:{p:[-8,1.1,-30],q:[-13,1.4,-34],l:[0,3,-8],f:40},
    t1:{p:[-7,1.2,-34],q:[-10,1.6,-36],l:[0,3.4,-5],f:32}, t2:{p:[-11.5,2.3,-13],q:[-10.5,2.4,-12],l:[-5,2.2,-3],f:46}, t3:{in:1,p:eye.capt.toArray(),q:eye.capt.toArray(),l:[.12,-.16,-1],f:64}, t4:{p:[17,1.3,6],q:[14,1.1,1],l:[0,3,-1],f:50}, t5:{w:1,p:()=>[Math.round(F.x/50)*50+300,2.2,RZ()+42],l:'ac',f:0}, t6:{p:[-9,1.4,11],q:[-10,.8,8],l:[-1,2.2,-2],f:52}, t7:{p:[-34,-3,-26],q:[-42,-5,-10],l:[0,4,0],f:38},
    c1:{p:[-26,-2,34],q:[-34,6,30],l:[0,4,-4],f:42}, c2:{seat:[17,5],f:64}, c3:{p:[20,7,18],q:[15,6.5,14],l:[7,3,1],f:42}, c4:{p:[-38,3,-34],q:[-30,8,-46],l:[0,4,0],f:36},
    a1:{p:[30,8,36],q:[24,6,42],l:[0,3.5,-6],f:40}, a2:{p:[-11,-1.2,-9],q:[-12,-.6,-5],l:[0,1.6,-2],f:52}, a3:{seat:[17,0],f:64}, a4:{in:1,p:eye.capt.toArray(),q:eye.capt.toArray(),l:[.1,-.13,-1],f:60}, a5:{p:[6,3,-46],q:[-8,2,-44],l:[0,3.5,0],f:34},
    l1:{w:1,p:()=>[AL.TDX+20,1.9,RZ()+34],l:'ac',f:0}, l2:{p:[13,1.0,9],q:[12,1.2,7],l:[2.5,1.7,-1],f:52}, l3:{p:[17,7.5,15],q:[15,6,13],l:[6,2.4,0],f:44}, l4:{p:[-10,2.6,6.5],q:[-12,2.8,5],l:[-5,2,-3],f:50}, l5:{in:1,p:eye.capt.toArray(),q:eye.capt.toArray(),l:[.12,-.16,-1],f:64}, l6:{p:[-22,2.4,-30],q:[-26,3,-26],l:[0,4,-3],f:38}};
  Object.assign(SH,AL.PREPSHOTS); let hT=0,tick=0;
  const cyc0=(a,d)=>a[Math.floor(hT/d)%a.length];
  const RU=(p,k)=>{ /* seconds since something first happened to this aircraft */ const m=p.film||(p.film={});if(m[k]===undefined)m[k]=sim.t;return sim.t-m[k]; };
  const pick=()=>{ const p=sim.hero.plane;if(!p)return 'd'; const v=p.v;
    if(p.mode==='stand')return AL.PREP[A.prepShot()][1];
    if(p.mode==='push')return p.n1>3?cyc0(['e1','ec','e2','fl'],7):cyc0(['pu1','pu2','pu3','pu4'],7);
    if(p.mode==='taxi')return cyc0(['tx','a2','d','l6','pu3'],8);
    if(p.out){ if(p.mode==='roll'&&p.y<3){return v<1?'t1':v<20?'t2':v<40?'t4':v<62?'t3':'t6';} const t=RU(p,'air');return t<5?'t5':t<11?'t7':t<18?'c1':p.y>1500?cyc0(['c2','c4','c3','c1'],11):cyc0(['c4','c2','c3','c1'],9); }
    if(p.y>.4){ if(p.x<-3600)return cyc0(['c4','c2','a1','a4'],10); const h=p.y;return h>190?'a1':h>150?'a2':h>115?'c3':h>75?'a3':h>32?'a4':h>14?'a5':'l1'; }
    const t=RU(p,'down');return t<2.2?'l1':t<6?'l3':t<10?'l4':v>28?'l5':'l6'; };

  /* ----- input ----- */
  const el=$('c'),ptr=new Map();let moved=0,pin=0,tw=null,keys={};
  const ray=new T.Raycaster(),nd=new T.Vector2();let taps=[];const occ=[ex.body,ex.nose];const collect=()=>{taps=[];scene.traverse(o=>{if(o.userData.tap&&(o.isMesh))taps.push(o);});};
  for(const k of ex.kin()){const m=k.me.children[0];if(k.type==='flap'||k.type==='slat')AL.tap(m,()=>'Flaps '+['0','1','2','3','full'][S.flapLever]+', tap for next',()=>{S.flapLever=(S.flapLever+1)%5;AL.play('click');ui();});if(k.type==='spoil')AL.tap(m,'Spoilers',()=>{S.spoilerManual=S.spoilerManual?0:1;});}
  ex.engines.forEach((e,i)=>e.traverse(o=>{if(o.isMesh)AL.tap(o,()=>(S.engMaster[i]?'Shut down':'Start')+' engine '+(i+1),()=>{if(S.gs>1||S.ra>0)return;S.engMaster[i]=S.engMaster[i]?0:1;if(S.engMaster[i])S.apu=1;});}));
  collect();
  const vis=o=>{while(o){if(!o.visible)return false;o=o.parent;}return true;};const inv=new T.Matrix4(),tp=V(0,0,0);
  const hit=(x,y)=>{if(view.kind==='play')return null;if(view.kind==='world'){nd.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(nd,cam);ray.far=2500;const b=A.pick(ray);return b?{object:{userData:{tap:{label:b.n||'',fn:b.f}}}}:null;}nd.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(nd,cam);ray.far=view.g==='out'?260:view.kind==='flat'?4000:14;const list=(inside()||view.kind==='flat'?taps:[...taps,...occ]).filter(vis);const hs=ray.intersectObjects(list,false);inv.copy(root.matrixWorld).invert();for(const h of hs){if(view.kind==='flat'&&tp.copy(h.point).applyMatrix4(inv).x>cutX+.02)continue;return h.object.userData.tap?h:null;}return null;};
  const tip=(h,x,y)=>{const t=$('tip');if(!h){t.hidden=true;el.style.cursor=view.g==='out'||view.kind==='flat'?'grab':'move';return;}const l=h.object.userData.tap.label;t.textContent=typeof l==='function'?l(h.instanceId):l;t.hidden=false;t.style.transform=`translate(${Math.min(x+14,innerWidth-t.offsetWidth-8)}px,${Math.max(8,y-38)}px)`;el.style.cursor='pointer';};
  let hv=0;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});if(ptr.size===1)moved=0;if(view.kind==='play')G.ptr=ptr.size===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null;pin=0;tw=null;if(ptr.size===2){const [a,b]=[...ptr.values()];pin=Math.hypot(a.x-b.x,a.y-b.y);}$('tip').hidden=true;});
  el.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p){if(e.pointerType==='mouse'&&performance.now()-hv>70&&view.kind!=='cine'){hv=performance.now();tip(hit(e.clientX,e.clientY),e.clientX,e.clientY);}return;}
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(G&&G.ptr){G.ptr.x=p.x;G.ptr.y=p.y;}moved+=Math.abs(dx)+Math.abs(dy);
    if(ptr.size===2){const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pin)zoom(pin/d);pin=d;const an=Math.atan2(a.y-b.y,a.x-b.x);if(view.kind==='play'){if(tw!==null&&G.twist){let q=an-tw;if(q>Math.PI)q-=2*Math.PI;if(q<-Math.PI)q+=2*Math.PI;G.twist(q);}tw=an;return;}if(view.kind==='world')A.drag(dx/2,dy/2);if(view.kind==='orbit')pan(dx/2,dy/2);if(view.kind==='flat')slide(dx/2,dy/2);return;}
    if(view.kind==='play')return G.drag(dx,dy);if(moved<5)return; if(view.kind==='cine'){if(moved>40)setView(shot.in?'capt':'orbit');return;}
    if(view.kind==='world')return p.b===2||e.shiftKey?A.drag(dx,dy):A.turn(dx,dy);if(view.kind==='flat')return slide(dx,dy);if(view.kind==='orbit'&&(p.b===2||e.shiftKey))return pan(dx,dy);
    const st=AL.SET,k=(view.kind==='orbit'?.0052:.0042*cam.fov/60)*st.sens,iy=st.invY?-1:1,ix=st.invX?-1:1;C.yaw+=(view.kind==='orbit'?-1:1)*dx*k*ix;C.pitch=clamp(C.pitch+dy*k*iy,view.kind==='orbit'?-.45:-1.45,1.5);});
  const up=e=>{if(G)G.ptr=null;const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);pin=0;tw=null;if(p&&moved<7&&e.type==='pointerup'){if(view.kind==='play'){G.tap(e);return;}const h=hit(e.clientX,e.clientY);if(h){h.object.userData.tap.fn(h.instanceId);if(e.pointerType!=='mouse'){tip(h,e.clientX,e.clientY);setTimeout(()=>$('tip').hidden=true,1300);}ui();}}};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('contextmenu',e=>e.preventDefault());
  const zoom=f=>{if(view.kind==='play')G.zoom(f);else if(view.kind==='world')A.zoom(f);else if(view.kind==='orbit')C.dist=clamp(C.dist*f,2.4,1500);else if(view.kind==='flat')flat.tw=clamp(flat.tw*f,2,70);else if(view.kind!=='cine')C.zoom=clamp((C.zoom||1)*f,.3,1.35);};
  const pan=(dx,dy)=>{const k=C.dist*.0014;C.pan.add(V(-dx*k,dy*k,0).applyQuaternion(cam.quaternion).applyAxisAngle(V(0,1,0),-root.rotation.y));C.pan.clampLength(0,400);};
  const slide=(dx,dy)=>{const k=flat.w/innerWidth;flat.tc.z+=dx*k;flat.tc.y+=dy*k;flat.tc.z=clamp(flat.tc.z,-20,22);flat.tc.y=clamp(flat.tc.y,-4,13);};
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012));},{passive:false});
  addEventListener('keydown',e=>{if(/INPUT|DIALOG/.test(document.activeElement.tagName))return;keys[e.key]=1;if(view.kind==='play')return;if(e.key===' '&&document.activeElement===document.body)A.setSpeed(sim.speed?0:1);});addEventListener('keyup',e=>{keys[e.key]=0;});
  for(const [id,k] of [['fwd','ArrowUp'],['bck','ArrowDown']]){const b=$(id);b.onpointerdown=()=>{keys[k]=1;};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>{keys[k]=0;};}

  /* ----- control drawer ----- */
  const all=(a,v)=>a.forEach(q=>q.t=v);
  const CTL=[
    ['Doors',()=>ex.doors.some(d=>d.type==='pax'&&d.target),v=>ex.doors.forEach(d=>d.type==='pax'&&d.toggle(v?1:0)),()=>S.gs<1&&S.ra===0],
    ['Overwing exits',()=>ex.doors.some(d=>d.type==='exit'&&d.target),v=>ex.doors.forEach(d=>d.type==='exit'&&d.toggle(v?1:0)),()=>S.gs<1&&S.ra===0],
    ['Cargo doors',()=>ex.doors.some(d=>d.type==='cargo'&&d.target),v=>ex.doors.forEach(d=>d.type==='cargo'&&d.toggle(v?1:0)),()=>S.gs<1&&S.ra===0],
    ['Overhead bins',()=>cab.bins.some(b=>b.t),v=>{all(cab.bins,v?1:0);AL.play('bin');}],
    ['Tray tables',()=>cab.seats.some(b=>b.trayT),v=>{cab.seats.forEach(q=>q.trayT=v?1:0);AL.play('tray');}],
    ['Seats reclined',()=>cab.seats.some(b=>b.recT),v=>{cab.seats.forEach(q=>q.recT=v?1:0);AL.play('latch');}],
    ['Window blinds down',()=>cab.shades.every(b=>b.t>.9),v=>{all(cab.shades,v?1:.1);AL.play('tray');}],
    ['Seat belt sign',()=>S.seatbelt,v=>{S.seatbelt=v?1:0;AL.play('chime');}],
    ['Spoilers up',()=>S.spoilerManual||S.spoiler>.5,v=>{S.spoilerManual=v?1:0;},()=>S.ra===0],
    ['Reversers open',()=>S.revManual||S.rev[0]>.5,v=>{S.revManual=v?1:0;},()=>S.ra===0],
    ['Landing lights',()=>S.landing,v=>{S.landing=v?1:0;}],['Beacon and strobes',()=>S.beacon&&S.strobe,v=>{S.beacon=S.strobe=v?1:0;}]];
  const SEG=[['flapseg','Flaps',[['0',0],['1',1],['2',2],['3',3],['Full',4]],()=>S.flapLever,v=>{S.flapLever=v;AL.play('click');}],
    ['todseg','Time of day',[['By the clock','auto'],['Day','day'],['Golden','gold'],['Night','night']],()=>A.auto?'auto':tod,k=>{A.auto=k==='auto';if(A.auto)A.tod='';else setTOD(k);}],
    ['cabseg','Cabin lights',[['Bright',1],['Sunset',2],['Off',0]],()=>S.cabin,v=>{S.cabin=v;}]];
  $('segs').innerHTML=SEG.map(([id,n,o])=>`<fieldset id="${id}"><legend>${n}</legend>${o.map((q,i)=>`<button id="${id}-${i}">${q[0]}</button>`).join('')}</fieldset>`).join('');
  $('toggles').innerHTML=CTL.map((c,i)=>`<button id="tg-${i}" role="switch"><span>${c[0]}</span><i></i></button>`).join('');
  SEG.forEach(([id,,o,,set])=>o.forEach((q,i)=>$(id+'-'+i).onclick=()=>{set(q[1]);ui();}));CTL.forEach((c,i)=>$('tg-'+i).onclick=()=>{c[2](!c[1]());ui();});
  const ui=()=>{SEG.forEach(([id,,o,get])=>o.forEach((q,i)=>$(id+'-'+i).setAttribute('aria-pressed',get()===q[1])));CTL.forEach((c,i)=>{const b=$('tg-'+i);b.setAttribute('aria-checked',!!c[1]());b.disabled=!!c[3]&&!c[3]();});$('snd').textContent=sound?'Sound on':'Sound off';};
  $('snd').onclick=()=>{unlock();sound=!sound;if(aud)aud.setMuted(!sound);ui();};
  $('set').onclick=()=>AL.openSettings();
  $('ctl').onclick=()=>{const o=document.body.classList.toggle('open');$('ctl').setAttribute('aria-expanded',o);};
  $('hide').onclick=()=>{const o=document.body.classList.toggle('clean');$('hide').textContent=o?'Show panels':'Hide panels';};

  A=AL.buildAirportUI({sim,scene,root,ex,cam,F,say,fade,setView:id=>setView(id),people,movers,radio,world,getView:()=>view,unlock,setTOD:k=>{setTOD(k);ui();},noFade:reduce});AL.air=A;AL.setTOD=k=>{A.auto=false;setTOD(k);};
  {const bs=A.PHASES.map(([id,n],i)=>{const b=document.createElement('button');b.id='st-'+id;b.innerHTML='<i></i><span>'+n+'</span>';b.onclick=()=>{unlock();A.toPhase(i);};$('steps').append(b);return b;});
   A.onPhase=(k,p)=>{bs.forEach((b,i)=>b.className=i<k?'done':i===k?'on':'');$('play').querySelector('span').textContent='Film it';const f=p&&(p.out||p.dep&&p.arr&&p.arr.tOn!==undefined?p.dep:p.arr);$('acft').textContent=f?f.no+(f.dir==='D'?' to ':' from ')+f.city:'';};}

  /* ----- per frame ----- */
  const q1=new T.Quaternion(),eu=new T.Euler(0,0,0,'YXZ'),tgt=V(0,0,0),pos=V(0,0,0),up3=V(0,1,0),m4=new T.Matrix4(),hy=new T.Quaternion();let hYaw=0,near=0;
  const lookQ=(p,t,u=up3)=>q1.setFromRotationMatrix(m4.lookAt(p,t,u));
  /* seen from above: leave out everything higher than y (upper floors, roofs), by tilting the near plane of the camera to lie flat at that height */
  const ob=new T.Vector4(),oq=new T.Vector4(),nm=new T.Matrix4();const obliq=y=>{if(cam.position.y<y+.3)return;ob.set(0,-1,0,y).applyMatrix4(nm.copy(cam.matrixWorld).transpose());const e=cam.projectionMatrix.elements;oq.set((Math.sign(ob.x)+e[8])/e[0],(Math.sign(ob.y)+e[9])/e[5],-1,(1+e[10])/e[14]);ob.multiplyScalar(2/ob.dot(oq));e[2]=ob.x;e[6]=ob.y;e[10]=ob.z+1;e[14]=ob.w;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();};
  const camera=dt=>{
    let fov=45,q=q1;hy.setFromAxisAngle(up3,root.rotation.y);const k=view.kind==='play'&&G.cine?'cine':view.kind;
    if(k==='play'){fov=G.camera(dt,pos,tgt,up3);lookQ(pos,tgt,up3);up3.set(0,1,0);ease=1;}
    else if(k==='world'){fov=A.camera(dt,pos,tgt);lookQ(pos,tgt);}
    else if(k==='orbit'){tgt.copy(view.tgt).add(C.pan).applyQuaternion(hy);if(view.id!=='air')tgt.add(root.position);const cp=Math.cos(C.pitch);if(view.clip){C.yaw=clamp(C.yaw,.3,Math.PI-.3);cutX=toward(cutX,0,dt*1.5);}const a=C.yaw+root.rotation.y;pos.set(Math.sin(a)*cp,Math.sin(C.pitch),Math.cos(a)*cp).multiplyScalar(C.dist).add(tgt);if(pos.y<.45)pos.y=.45;lookQ(pos,tgt);fov=C.fov;}
    else if(k==='eye'){if(view.walk){const f=((keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0))*dt*1.9;C.p.z=clamp(C.p.z-Math.cos(C.yaw)*f,4.5-S0,30.6-S0);}pos.copy(C.p);root.localToWorld(pos);eu.set(C.pitch,C.yaw,0);q.setFromEuler(eu).premultiply(root.quaternion);fov=C.fov*(C.zoom||1);}
    else if(k==='track'){pos.copy(C.p);tgt.set(0,3.5,0).applyQuaternion(hy).add(root.position);lookQ(pos,tgt);const d=pos.distanceTo(tgt);fov=clamp(2*Math.atan(26/d)/D,3.5,62)*(C.zoom||1);}
    else if(k==='flat'){const e=1-Math.exp(-dt*6);flat.c.lerp(flat.tc,e);flat.w=lerp(flat.w,flat.tw,e);cutX=toward(cutX,0,dt*1.5);fov=5;const w=Math.max(flat.w,flat.w*(innerWidth/innerHeight<1?.9:1)),d=w/2/Math.tan(fov/2*D)/cam.aspect;tgt.copy(flat.c).applyQuaternion(hy).add(root.position);pos.set(d,0,0).applyQuaternion(hy).add(tgt);lookQ(pos,tgt);C.fd=d;}
    else{const n=pick();if(n!==shot.k){shot.k=n;shot.t=0;const s=SH[n];if(s.w)shot.wp=V(...s.p());{const g=AL.PREP.find(g=>g[1]===n);A.setLayer(g?g[2]:'roof');}}shot.t+=dt*(sim.speed?1:0);const s=SH[shot.k],w3=s.w3===2?(q,o)=>A.atGate(q,o):(q,o)=>o.set(...q),u=reduce?0:1-Math.exp(-shot.t*.16);shot.in=!!(s.in||s.seat);
      if(s.w){pos.copy(shot.wp);tgt.set(0,3.5,0).applyQuaternion(hy).add(root.position);lookQ(pos,tgt);fov=clamp(2*Math.atan(17/pos.distanceTo(tgt))/D,6,70);}
      else if(s.seat){const k=AL.seatLook(...s.seat,.13);pos.copy(k.p);root.localToWorld(pos);eu.set(k.pitch,k.yaw,0);q.setFromEuler(eu).premultiply(root.quaternion);fov=s.f;}
      else if(s.w3){w3([lerp(s.p[0],s.q[0],u),lerp(s.p[1],s.q[1],u),lerp(s.p[2],s.q[2],u)],pos);w3(s.l,tgt);lookQ(pos,tgt);fov=s.f*(cam.aspect<.8?1.45:1);}
      else if(s.in){pos.set(lerp(s.p[0],s.q[0],u),lerp(s.p[1],s.q[1],u),lerp(s.p[2],s.q[2],u));tgt.set(...s.l).add(pos);root.localToWorld(pos);root.localToWorld(tgt);up3.set(0,1,0).applyQuaternion(root.quaternion);lookQ(pos,tgt,up3);up3.set(0,1,0);fov=s.f;}
      else{pos.set(lerp(s.p[0],s.q[0],u),lerp(s.p[1],s.q[1],u),lerp(s.p[2],s.q[2],u)).applyQuaternion(hy).add(root.position);tgt.set(...s.l).applyQuaternion(hy).add(root.position);if(pos.y<.5)pos.y=.5;lookQ(pos,tgt);fov=s.f*(cam.aspect<.8?1.45:1);}
      ease=1;}
    if(k==='orbit'&&cam.aspect<.9)fov*=1.4;if(k==='eye'&&cam.aspect<.8)fov*=1.2;
    if(ease<1){ease=Math.min(1,ease+dt*1.6);const e=smooth(0,1,ease);cam.position.lerpVectors(from.p,pos,e);cam.quaternion.slerpQuaternions(from.q,q,e);fov=lerp(from.fov,fov,e);}else{cam.position.copy(pos);cam.quaternion.copy(q);}
    /* touchdown and roll shake inside */
    if(inside()&&sim.speed&&!reduce&&S.ra===0&&S.gs>12){const a=.0016*clamp(S.gs/130);cam.position.y+=R3()*a;cam.position.x+=R3()*a*.6;}
    const inn=inside(),nn=k==='flat'?C.fd-60:inn?(k==='play'&&G.near||.035):k==='play'?(G.near||.09):k==='world'?clamp(A.cam.d*.03,.12,4):clamp(cam.position.distanceTo(root.position)*.012,.12,3),ff=k==='flat'?C.fd+120:15000;
    cam.near=nn;cam.far=ff;cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();if(k==='play'&&G.clipY)obliq(G.clipY);
    return inn;
  };
  /* interior panels seen edge-on from outside must never win the depth test against the skin */
  const inMats=AL.acMats.filter(m=>m.userData.interior);let offs=null;
  const budget=AL.buildBudget&&ap?AL.buildBudget({ap:ap.group,world,movers:movers.group,ck:ck&&ck.group}):null;AL.budget=budget;
  let shS=0,lt=performance.now(),slow=0,frames=0,uiT=0;const cutBG=new T.Color();
  const frame=dt=>{if(AL.menu)AL.menu.tick(dt);AL.cutting=view.kind==='flat';AL.camIn=inside();
    hT+=dt;A.sim(dt);const sd=dt*Math.min(2,sim.speed);{const p=sim.hero.plane;F.x=root.position.x;F.v=p?p.v:0;F.ph=p?(p.mode==='stand'?'gate':p.mode==='push'?'push':p.mode==='taxi'?'taxi':p.out?(p.y>3?'climb':'takeoff'):p.y>.4?'approach':'landing'):'gate';if(p&&p.touch!==undefined&&!p.puffed){p.puffed=1;if(sim.t-p.touch<2)puff('tyre');}}root.updateMatrixWorld(true);if(view.kind==='play')G.update(dt);const inn=camera(dt),isCut=view.kind==='flat',clip=view.g==='cut',d=cam.position.distanceTo(root.position);
    ex.update(sd||.00001,S);const near=inn||clip||d<27;cab.detail.visible=near;cab.group.visible=near||d<320||inn;cab.update(dt,S);cab.lodStep(cam,inn,(clip||isCut)&&cutX<.05);
    if(offs!==!inn){offs=!inn;for(const m of inMats){m.polygonOffset=offs&&!clip;m.polygonOffsetFactor=1.5;m.polygonOffsetUnits=30;}}
    if(ck){ck.group.visible=inn||clip||d<40;ck.update(dt,S);}if(AL.cabinPA)AL.cabinPA(dt,inn);
    ex.glass.opacity=inn?.10:S.night>.5?(S.cabin?.12:.6):.62;ex.cglass.opacity=inn?.05:clip?.12:.6;
    if(ap){ap.group.visible=!isCut;if(!isCut)ap.update(sd,S);}world.group&&(world.group.visible=!isCut&&!AL.noWorld);people.group.visible=!isCut&&!AL.noWorld;movers.group.visible=!isCut&&!AL.noWorld;if(!isCut){world.update(dt,sim);for(let i=0;i<14;i++)world.jets[i].set(sim.gates[i].jet);}people.update(dt,sim);movers.update(dt,sim);A.after(dt);
    sky.visible=!isCut;clouds.visible=!isCut&&root.position.y>25;if(clouds.visible&&(root.position.x>3000||root.position.x<-5000||clouds.w)){clouds.w=1;for(const m of clouds.children){if(m.x0===undefined)m.x0=m.position.x;m.position.x=m.x0+9200*Math.round((root.position.x-m.x0)/9200);}}
    if(isCut){cutBG.set(S.night>.6?'#152438':S.ra>2?'#a9d5e6':'#f3dfb4');scene.background=cutBG;scene.fog.near=1e6;scene.fog.far=2e6;cut.soil.visible=S.ra<150;cut.soil.position.set(root.position.x,-7,root.position.z);cut.soil.position.add(V(-1.5,0,0).applyQuaternion(hy));cut.soil.rotation.y=Math.PI/2+root.rotation.y;if(cut.radar)cut.radar.rotation.y=Math.sin(performance.now()/500)*.5*(S.engMaster[0]?1:0);
      plane.normal.set(-1,0,0).applyQuaternion(root.quaternion);plane.constant=-plane.normal.dot(root.position)+cutX;cut.group.visible=true;cut.group.children[0].visible=cutX<.05;}
    else{scene.background=null;scene.fog.near=900;scene.fog.far=11000;cut.soil.visible=false;}
    if(clip&&!isCut){plane.normal.set(-1,0,0).applyQuaternion(root.quaternion);plane.constant=-plane.normal.dot(root.position)+cutX;cut.group.visible=true;cut.group.children[0].visible=cutX<.05;}
    su.tm.value+=sd;
    ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=(view.kind!=='world'&&view.kind!=='play')||frames<40||!(tick=(tick+1)%(coarse?3:2));
    /* shadow frustum follows the subject */
    const wv=view.kind==='world'||(view.kind==='cine'&&SH[shot.k]&&SH[shot.k].w3),pv=view.kind==='play'&&!G.cine,want=pv?(inn?7:G.wide?(G.shw||34):13):wv&&view.kind==='cine'?34:wv?(A.cam.d<30?26:A.cam.d<75?60:A.cam.d<200?130:300):inn?9:isCut?24:d<70?24:d<190?70:190;if(want!==shS){shS=want;const c=sun.shadow.camera;c.left=c.bottom=-want;c.right=c.top=want;c.near=1;c.far=600;c.updateProjectionMatrix();sun.shadow.normalBias=want*.0016;}
    tgt.copy(inn?cam.position:root.position);if(!inn&&want>24)tgt.lerp(V(root.position.x,0,root.position.z-10),1);if(inn)tgt.y-=1;if(pv)tgt.copy(G.focus);else if(view.kind==='world')tgt.copy(A.cam.t);else if(wv){if(SH[shot.k].w3===2)A.atGate(SH[shot.k].l,tgt);else tgt.set(...SH[shot.k].l);}const tx=want*2/sun.shadow.mapSize.x*8;tgt.set(Math.round(tgt.x/tx)*tx,Math.round(tgt.y/tx)*tx,Math.round(tgt.z/tx)*tx);sun.target.position.copy(tgt);sun.position.copy(tgt).addScaledVector(sunDir,300);sun.target.updateMatrixWorld();
    for(const q of smoke)if(q.l>0){q.l-=sd;const a=1-q.l/q.L;q.m.position.addScaledVector(q.v,sd);q.v.multiplyScalar(Math.exp(-sd*1.6));q.m.scale.setScalar(q.s*(.5+a*2.6));q.m.material.opacity=q.o*Math.pow(1-a,1.4)*smooth(0,.08,a);if(q.l<=0)q.m.visible=false;}
    if(aud&&started)aud.update(sd||dt,S,{inside:inn,dist:inn?0:Math.max(d,1),cockpit:view.g==='ck'});if(aud&&started&&aud.ambience)aud.ambience(view.kind==='play'?G.crowd:0);
    if(isCut){for(const l of lab){tp.copy(l.p2).lerp(l.p,smooth(30,18,flat.w));root.localToWorld(tp).project(cam);const x=(tp.x*.5+.5)*innerWidth,y=(.5-tp.y*.5)*innerHeight;l.b.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;const on=cutX<.05&&(flat.w<24||!/Pressure|radar|Avionics|galley|Wheel|Centre/.test(l.t)||innerWidth>900);l.b.style.opacity=on?1:0;l.b.style.pointerEvents=on?'auto':'none';}}
    if(!F.hold&&capT>0){}else if(capT>0){capT-=dt;if(capT<=0)$('cap').classList.add('off');}
    uiT+=dt;if(uiT>.12){uiT=0;const st=[['Speed',Math.round(S.ias)+' kt'],['Height',Math.round(S.ra/10)*10+' ft'],['Flaps',['0','1','2','3','Full'][S.flapLever]],['Gear',S.gear>.99?'Down':S.gear<.01?'Up':'Moving'],['Fan 1',Math.round(S.n1[0])+'%'],['Fan 2',Math.round(S.n1[1])+'%']];st.forEach(([n,v],i)=>{const e=$('rd').children[i];if(e.lastChild.textContent!==v)e.lastChild.textContent=v;});if(document.body.classList.contains('open'))ui();}
    if(budget&&!isCut)budget.step(cam,inn,shS);
    ren.render(scene,cam);
  };
  AL.app={get view(){return view;},frame,ren,scene,cam,setView,F,setTOD,VIEWS,C,flat,ex,cab,cut,get shot(){return shot.k;}};
  $('rd').innerHTML=['Speed','Height','Flaps','Gear','Fan 1','Fan 2'].map(n=>`<div><span>${n}</span><b>0</b></div>`).join('');
  size();setView('a_over');F.go('gate');ui();
  if(AL.buildPlay){G=AL.play_=AL.buildPlay({sim,scene,root,F,S,fade,setView,people,world,cab,ex,A,unlock,ren,cam,noFade:reduce});}
  await step('Ready',100);
  const loop=()=>{requestAnimationFrame(loop);const n=performance.now(),dt=Math.min(.1,(n-lt)/1000);lt=n;frame(dt);
    /* drop resolution on slow machines */
    if(++frames>40){slow=slow*.95+(dt>.031?1:0)*.05;if(slow>.7&&pr>.8){pr=Math.max(.8,pr*.8);slow=0;size();if(sun.shadow.mapSize.x>2048){sun.shadow.mapSize.setScalar(2048);sun.shadow.map&&sun.shadow.map.dispose();sun.shadow.map=null;}}}};
  frame(.016);if(G)G.title();$('load').classList.add('gone');setTimeout(()=>$('load').remove(),700);window.ready=1;
  if(!window.TEST)loop();
};
boot().catch(e=>{console.error(e.stack||e);$('ltext').textContent='This model needs WebGL, and it could not start here. Try a current desktop or phone browser. ('+e.message+')';});
}
