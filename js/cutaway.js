/* The "ant farm" view: a flat slice down the centreline, with everything under the floor filled in. */
{
const T=THREE,{P,CY,S0,FLOOR,M,merge,canvas,lerp,rbox,mat}=AL,PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z);
AL.buildCutaway=()=>{
  const g=new T.Group(),api={group:g}; g.visible=false;
  const add=(q,m)=>{const e=new T.Mesh(q,m);g.add(e);return e;};
  const I=(c,r=.7,m=0,x={})=>mat(c,r,m,x);
  /* cut faces */
  const X=[];for(let s=0;s<=37.57;s+=.12)X.push(s);X.push(37.57);
  const sh=new T.Shape();X.forEach((s,i)=>{const y=CY+AL.sec(s).top;i?sh.lineTo(-s,y):sh.moveTo(-s,y);});[...X].reverse().forEach(s=>sh.lineTo(-s,CY+AL.sec(s).bot));
  const hole=(s0,s1,top,bot)=>{const h=new T.Path(),n=Math.max(2,Math.ceil((s1-s0)/.2)),u=[],d=[];for(let i=0;i<=n;i++){const s=lerp(s0,s1,i/n);u.push([-s,CY+top(s)]);d.push([-s,CY+bot(s)]);}[...u,...d.reverse()].forEach((p,i)=>i?h.lineTo(p[0],p[1]):h.moveTo(p[0],p[1]));h.closePath();sh.holes.push(h);};
  const T_=(o)=>s=>AL.sec(s).top-o,B_=(o)=>s=>AL.sec(s).bot+o,K=v=>()=>v,FL=-.48;
  hole(1.62,4.18,T_(.13),s=>Math.max(FL,AL.sec(s).bot+.2));
  hole(4.24,6.38,K(1.5),K(FL));hole(6.40,28.78,K(1.70),K(FL));hole(28.80,31.93,K(1.5),K(FL));
  hole(.35,1.2,T_(.09),B_(.09)); hole(2.9,5.6,K(-.66),B_(.09)); hole(5.7,7.3,K(-.66),B_(.1)); hole(7.4,11.2,K(-.66),B_(.1));
  hole(11.4,15.9,K(-.66),K(-1.95)); hole(16.0,19.3,K(-.66),K(-1.98)); hole(19.5,26.6,K(-.66),B_(.1)); hole(26.7,31.3,K(-.66),s=>Math.min(-.7,AL.sec(s).bot+.1));
  hole(32.25,34.0,T_(.1),B_(.1)); hole(34.12,37.1,T_(.08),B_(.08));
  const cap=add(new T.ShapeGeometry(sh),new T.MeshBasicMaterial({color:'#f98a3c'})); cap.rotation.y=PI/2;cap.position.set(-.004,0,-S0);
  /* fin slice with spars and ribs */
  {const c=canvas(512,512,(c,W)=>{c.fillStyle='#f98a3c';c.fillRect(0,0,W,W);c.fillStyle='#0c4a5b';const y0=.04,y1=.97;for(let i=0;i<9;i++){const a=lerp(y0,y1,i/9)+.012,b=lerp(y0,y1,(i+1)/9)-.012;for(const [u,v] of [[.05,.30],[.325,.665],[.72,.97]]){const L=t=>(29.35+t*5.98*.735-29.35)/7,Rr=t=>(35+t*5.98*.155-29.35)/7;const q=(t,f)=>[lerp(L(t),Rr(t),f)*W,(1-t)*W];c.beginPath();[[a,u],[a,v],[b,v],[b,u]].forEach(([t,f],k)=>{const p=q(t,f);k?c.lineTo(...p):c.moveTo(...p);});c.fill();}}});
   const y0=CY+1.86,y1=11.76,p=[V(0,y0,29.35-S0),V(0,y0,35-S0),V(0,y1,29.35+5.98*.735-S0),V(0,y1,35+5.98*.155-S0)];const q=new T.BufferGeometry().setFromPoints([p[0],p[2],p[1],p[1],p[2],p[3]]);const uv=v=>[(v.z+S0-29.35)/7,(v.y-y0)/(y1-y0)];q.setAttribute('uv',new T.Float32BufferAttribute([p[0],p[2],p[1],p[1],p[2],p[3]].flatMap(uv),2));q.computeVertexNormals();add(q,new T.MeshBasicMaterial({map:c,side:T.DoubleSide})).position.x=-.004;}
  /* inside of the hull: primer and frames */
  const rows=AL.ROWS.slice(AL.ROWS.findIndex(r=>r.y===-.55));const lo=AL.stations(2.9,31.3,.6);
  add(AL.skin({sL:lo,rows,sides:[-1],inset:.06,inward:true}),I('#aebc86',.8,0,{side:T.DoubleSide}));
  add(AL.skin({sL:[0,.05,.15,.35,.6,.9,1.2,1.6,2.1,2.9],sides:[-1],inset:.05,inward:true,rows:AL.ROWS}),I('#aebc86',.8,0,{side:T.DoubleSide}));
  add(AL.skin({sL:[31.95,32.6,33.4,34.2,35,36,37,37.5],sides:[-1],inset:.04,inward:true,rows:AL.ROWS}),I('#aebc86',.8,0,{side:T.DoubleSide}));
  {const fr=[];for(let s=3.2;s<31;s+=.533)fr.push(AL.skin({sL:[s,s+.05],rows,sides:[-1],inset:.17,inward:true}));for(let s=32.4;s<37;s+=.5)fr.push(AL.skin({sL:[s,s+.05],rows:AL.ROWS,sides:[-1],inset:.12,inward:true}));add(merge(fr),I('#8e9c67',.8,0,{side:T.DoubleSide}));}
  const box=(l,c,r=.7,m=0)=>add(merge(l),I(c,r,m));
  const at=(w,h,d,x,y,s,r=.03)=>[rbox(w,h,d,r,1),M(x,CY+y,s-S0)];
  /* bulkheads between the holds */
  {const b=[];for(const s of [5.65,7.35,11.3,15.95,19.4,26.65])b.push(at(1.5,1.2,.04,-.78,-1.25,s,.01));box(b,'#c7cfa9');}
  /* avionics bay */
  {const a=[],l=[],c=[];const r=AL.rng(5);for(let i=0;i<7;i++)for(let j=0;j<3;j++){const s=3.55+i*.29;a.push(at(.3,.27,.25,-.28,-.86-j*.32,s,.012));l.push(at(.01,.02,.03,-.125,-.80-j*.32,s-.06+r()*.1,.002));c.push(at(.012,.05,.16,-.125,-.90-j*.32,s,.003));}box(a,'#39454b',.5,.3);const m=new T.MeshBasicMaterial({color:'#6dffa0'});AL.acMats.push(m);add(merge(l),m);box(c,'#aab4b8',.4,.5);}
  /* holds: containers forward, loose bags aft */
  {const cols=['#b8432f','#2f5d73','#3a3f45','#c99a3b','#5e7a4d','#7b4a6a','#a87950','#d8d2c4'],r=AL.rng(21);const by=cols.map(()=>[]);
   const put=(s0,s1,fill)=>{for(let s=s0;s<s1;){const w=.28+r()*.32;let y=AL.sec(Math.min(s+w,31)).bot+.2;const top=-.8;while(y<top-.16&&r()<fill){const h=Math.min(top-y,.17+r()*.2);by[Math.floor(r()*8)].push(at(.55,h-.015,w-.025,-.36-r()*.08,y+h/2,s+w/2,.03));if(r()>.4)by[Math.floor(r()*8)].push(at(.45,h,w,-.95,y+h/2,s+w/2,.03));y+=h;}s+=w;}};
   put(19.8,26.3,.93);put(26.9,28.6,.7); by.forEach((l,i)=>l.length&&box(l,cols[i],.75));
   /* LD3-45 style containers in the forward hold */
   const u=[],e=[],d=[];for(let i=0;i<2;i++){const s=8.4+i*1.75;u.push(at(1.1,1.06,1.5,-.62,-1.32,s,.02));for(const k of [-.74,.74])e.push(at(.05,1.1,.05,-.06,-1.32,s+k,.01));e.push(at(.05,.05,1.5,-.06,-.79,s,.01),at(.05,.05,1.5,-.06,-1.85,s,.01));d.push(at(.02,.74,1.2,-.06,-1.32,s,.01));}box(u,'#c4cacd',.35,.6);box(e,'#8f999d',.35,.7);box(d,'#e07a2c',.7);
   /* crates and skis ahead of them */
   box([at(.7,.5,.6,-.4,-1.6,6.1),at(.6,.42,.5,-.4,-1.12,6.15),at(.7,.7,.5,-.4,-1.5,6.85)],'#a9814f',.9);box([at(.12,.03,1.6,-.2,-.78,6.5,.01),at(.12,.03,1.6,-.36,-.78,6.5,.01)],'#2aa3b5',.4);
   /* cargo net */
   const n=[];for(let i=0;i<7;i++){n.push(at(.02,1.1,.012,-.05,-1.3,19.72+0*i,.003));}for(let y=0;y<6;y++)n.push(at(1.2,.014,.014,-.6,-.75-y*.21,19.72,.004));box(n,'#e4c43c',.8);}
  /* centre tank, air conditioning packs, wheel well */
  {const t=add(rbox(1.0,1.18,4.3,.04,1),I('#2a86a8',.15,.05,{transparent:true,opacity:.55}));t.position.set(-.55,CY-1.31,13.65-S0);const f=add(rbox(1.0,.74,4.26,.03,1),I('#1c6f94',.1,0,{transparent:true,opacity:.75}));f.position.set(-.54,CY-1.52,13.65-S0);
   const r=[];for(let i=0;i<8;i++)r.push(at(.05,1.16,.03,-.08,-1.31,11.75+i*.54,.005));box(r,'#dfe6d0');
   const y=[];const cyl=(r,l,x,yo,s,rx=PI/2,rz=0)=>[new T.CylinderGeometry(r,r,l,24),M(x,CY+yo,s-S0,rx,0,rz)];box([cyl(.16,1.0,-.35,-2.13,12.3),cyl(.12,.7,-.62,-2.12,12.4),cyl(.13,.8,-.35,-2.13,14.1)],'#b9c0c3',.3,.8);
   box([cyl(.1,2.6,-.2,-.85,17.6),cyl(.05,2.8,-.38,-.8,17.6),cyl(.05,2.8,-.48,-.8,17.6)],'#7a49a0',.5);box([cyl(.17,.55,-.35,-1.15,16.6,0),cyl(.17,.55,-.35,-1.15,18.7,0)],'#d9b23a',.5);}
  /* water and waste, aft pressure bulkhead, APU, jackscrew */
  {const c=(r,l,x,yo,s,rx=PI/2)=>[new T.CapsuleGeometry(r,l,6,20),M(x,CY+yo,s-S0,rx,0,0)];box([c(.24,.6,-.38,-.95,28.95)],'#5fb4d8',.35);box([c(.17,.3,-.36,-.78,29.95)],'#6b7d86',.4);
   const d=new T.SphereGeometry(1.9,28,18,0,2*PI,0,.86);d.rotateX(PI/2);d.scale(.99,1,.38);const b=add(d,I('#c8d19c',.6,.1,{side:T.DoubleSide}));b.position.set(0,CY+.70,31.45-S0);
   const m=(p)=>{const q=new T.LatheGeometry(p.map(v=>new T.Vector2(v[1],v[0])),28);q.rotateX(PI/2);return q;};const ap=add(m([[0,.05],[.05,.2],[.35,.24],[.55,.17],[.8,.26],[1.15,.24],[1.4,.15],[2.2,.14]].reverse()),I('#a08f7b',.35,.8,{side:T.DoubleSide}));ap.position.set(-.27,CY+1.2,34.6-S0);
   box([[new T.CylinderGeometry(.09,.09,.75,14),M(-.27,CY+.85,35.0-S0,.5)]],'#6f7b80',.4,.6);
   box([[new T.CylinderGeometry(.05,.05,1.3,14),M(-.12,CY+1.1,32.9-S0)],[new T.CylinderGeometry(.11,.11,.2,14),M(-.12,CY+1.15,32.9-S0)]],'#c5cbce',.3,.9);
   box([at(.16,.12,.4,-.2,.75,33.55,.02)],'#ff5a1f',.5);}
  /* weather radar in the nose cone */
  {const d=new T.CylinderGeometry(.36,.36,.03,32);const r=add(d,I('#dfe3e2',.4,.3));r.rotation.x=PI/2-.1;r.position.set(-.01,CY-.72,.78-S0);api.radar=r;box([at(.12,.12,.3,-.1,-.72,1.0,.02)],'#485358');}
  /* the ground below, as a section */
  {const t=canvas(2048,512,(c,W,H)=>{const r=AL.rng(8);c.fillStyle='#8f7355';c.fillRect(0,0,W,H);c.fillStyle='#7a5f45';c.beginPath();c.moveTo(0,H);c.lineTo(0,330);for(let x=0;x<=W;x+=40)c.lineTo(x,330+Math.sin(x/170)*24+Math.sin(x/61)*9);c.lineTo(W,H);c.fill();
     for(let i=0;i<700;i++){const y=150+r()*360;c.fillStyle=['#a58a68','#6a523c','#b39d7e','#5d4935'][Math.floor(r()*4)];c.beginPath();c.ellipse(r()*W,y,2+r()*9,2+r()*5,r()*3,0,7);c.fill();}
     c.fillStyle='#a9a294';c.fillRect(0,62,W,58);for(let i=0;i<1500;i++){c.fillStyle=r()>.5?'#8f887b':'#c4bcab';c.beginPath();c.arc(r()*W,66+r()*50,1.5+r()*4,0,7);c.fill();}
     c.fillStyle='#c9ccca';c.fillRect(0,0,W,62);c.fillStyle='#8e9391';for(let x=60;x<W;x+=212)c.fillRect(x,0,4,62);c.fillStyle='#7d8280';c.fillRect(0,40,W,2);
     /* a puffin burrow */
     c.fillStyle='#3d2d20';c.beginPath();c.ellipse(1240,300,120,68,0,0,7);c.fill();c.beginPath();c.ellipse(560,360,96,56,0,0,7);c.fill();c.strokeStyle='#3d2d20';c.lineWidth=46;c.lineCap='round';c.beginPath();c.moveTo(1240,320);c.bezierCurveTo(1000,420,800,250,560,370);c.moveTo(1300,300);c.bezierCurveTo(1500,250,1600,420,1900,340);c.stroke();
     c.strokeStyle='#c9a55e';c.lineWidth=4;for(let i=0;i<34;i++){c.beginPath();const x=1160+r()*160;c.moveTo(x,352);c.quadraticCurveTo(x+10,338,x+34*(r()-.5)*2,346-r()*10);c.stroke();}
     AL.puffin(c,1235,302,.92);AL.puffin(c,556,362,.72,true);c.fillStyle='#fffdf3';c.beginPath();c.ellipse(1306,344,13,10,.2,0,7);c.fill();});
   const q=new T.Mesh(new T.PlaneGeometry(56,14),new T.MeshBasicMaterial({map:t}));q.rotation.y=PI/2;q.position.set(-1.5,-7,0);q.scale.z=1;api.soil=q;q.visible=false;}
  /* name, anchor (station, height), and a clear spot outside the outline for the whole-aircraft view */
  api.labels=[['Cockpit',3,1.0,2.6,2.7],['Avionics bay',4.6,-1.3,4.1,-3.0],['Front galley',5.0,.7,7,3.3],['Cabin, '+AL.ROWN*6+' seats',12,.2,15,2.8],['Forward hold',9.2,-1.25,8.9,-2.6],['Centre fuel tank',13.6,-1.25,13.2,-3.2],['Wheel well',17.6,-1.3,17.6,-2.6],['Aft hold',23,-1.2,22,-2.8],['Aft galley',30.6,.5,26.2,3.0],['Pressure bulkhead',32.2,.2,31.6,-1.9],['APU',35.3,1.1,36.4,.0],['Weather radar',.7,-.7,1.2,-2.2]].map(([t,s,y,s2,y2])=>({t,p:V(0,CY+y,s-S0),p2:V(0,CY+y2,s2-S0)}));
  return api;
};
}
