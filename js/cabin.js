/* Cabin: linings, windows and shades, bins, passenger service units, seats, galleys, lavatories. */
{
const T=THREE,{P,CY,S0,FLOOR,M,merge,canvas,lerp,clamp,smooth}=AL,PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z),D=PI/180,L=AL.LIV;
/* the numbers live in layout.js (L.cab), because the simulation seats people without any graphics */
const CB=()=>AL.L.cab; AL.rowS=r=>CB().row1+(r-1)*CB().pitch;       // seat reference (back/cushion crease), row 1..rows
/* cloth, stripe and trim colours of each airline's cabin */
const INSIDE={Puffin:{f:'#17556a',l:'#8fd0d6',c:'#ff7a1f'},'Mistral Air':{f:'#12757a',l:'#e6fffb',c:'#0e7478'},'Northern Lights':{f:'#35246b',l:'#58d68d',c:'#58d68d',w:'#efeafc'},Sunhop:{f:'#c43a26',l:'#ffc62e',c:'#ffb81e',w:'#fff3d0'},'Kestrel Regional':{f:'#24503d',l:'#f1e8d0',c:'#b5552b',w:'#f4ecd6'},'Bluefin Airways':{f:'#1c4f86',l:'#69a9dc',c:'#69a9dc'}};
AL.LETTER='ABCDEF'; const SW=.92;   // seats are a little slimmer than drawn, which gives the aisle its width
Object.defineProperties(AL,{ROWN:{get:()=>CB().rows},PITCH:{get:()=>CB().pitch},SEATX:{get:()=>CB().seatX}});
/* Repeated cabin parts in two densities. rowInst(geo, material, n, unit) looks like an InstancedMesh of n parts; unit(i) says which block of seats (row*2+side) part i belongs to.
   lodStep decides once per frame for every block: 0 not in view, 1 close (geo), 2 further off (geo.lo, or nothing when geo.lo===null). Only those are sent to the card. */
let LO=0; const rbox=(w,h,d,ra,seg)=>LO?new T.BoxGeometry(w,h,d):AL.rbox(w,h,d,ra,seg), two=f=>{const a=f();LO=1;a.lo=f();LO=0;return a;}, cyl=(a,b,h,n,...o)=>new T.CylinderGeometry(a,b,h,LO?Math.max(5,n>>1):n,...o);
const LODS=[],LEV=new Uint8Array(64); let levKey='';
const rowInst=(geo,m,n,unit,show)=>{ const A=new Float32Array(n*16),C={a:null},U=new Uint8Array(n),q=new T.InstancedMesh(geo,m,n),lo=geo.lo?new T.InstancedMesh(geo.lo,m,n):null,mq=new Uint16Array(n),ml=new Uint16Array(n); for(let i=0;i<n;i++)U[i]=unit(i);
  const ball=new T.Sphere(new T.Vector3(),1e4); for(const x of[q,lo])if(x){x.boundingSphere=ball;x.frustumCulled=false;x.instanceMatrix.setUsage(T.DynamicDrawUsage);} if(lo)q.add(lo); let dirty=1; const nu={set needsUpdate(v){dirty=1;}};
  q.setMatrixAt=(i,x)=>{x.toArray(A,i*16);dirty=1;}; q.getMatrixAt=(i,x)=>{x.fromArray(A,i*16);}; q.setColorAt=(i,c)=>{if(!C.a)C.a=new Float32Array(n*3).fill(1);c.toArray(C.a,i*3);dirty=1;};
  const L={all:A,n,mark:nu,touch(){dirty=1;},tap(label,fn){for(const [x,mp] of[[q,mq],[lo,ml]])if(x)x.userData.tap={label:typeof label==='function'?i=>label(mp[i]):label,fn:i=>fn(mp[i])};return q;},
   step(ch){ if(!ch&&!dirty)return;dirty=0; let a=0,b=0;const pa=q.instanceMatrix.array,pb=lo?lo.instanceMatrix.array:null; if(C.a)for(const x of[q,lo])if(x&&!x.instanceColor){x.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);x.instanceColor.setUsage(T.DynamicDrawUsage);m.needsUpdate=true;}
    for(let i=0;i<n;i++){ const v=LEV[U[i]]; if(!v||show&&!show(i))continue; const o=i*16; if(v===1||geo.lo===undefined){const w=a*16;for(let k=0;k<16;k++)pa[w+k]=A[o+k];if(C.a)for(let k=0;k<3;k++)q.instanceColor.array[a*3+k]=C.a[i*3+k];mq[a++]=i;} else if(lo){const w=b*16;for(let k=0;k<16;k++)pb[w+k]=A[o+k];if(C.a)for(let k=0;k<3;k++)lo.instanceColor.array[b*3+k]=C.a[i*3+k];ml[b++]=i;} }
    q.count=a;q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true; if(lo){lo.count=b;lo.instanceMatrix.needsUpdate=true;if(lo.instanceColor)lo.instanceColor.needsUpdate=true;} } };
  q.userData.lod=L;LODS.push(L);return q; };
/* window passengers sit close to their own window, eyes level with the middle of it */
AL.eyeAt=(row,i)=>{const x=AL.SEATX[i];return Math.abs(x)>1.4?V(Math.sign(x)*1.45,FLOOR+1.15,AL.rowS(row)-S0-.27):V(x,FLOOR+1.14,AL.rowS(row)-S0-.13);};

/* where to look from a window seat: the nearest window slightly ahead */
AL.seatLook=(row,i,lean=0)=>{const p=AL.eyeAt(row,i),s=p.z+S0,sd=i<3?-1:1;p.x+=sd*lean;if(i>0&&i<5)return {p,yaw:-sd*.3,pitch:-.12};
  const w=AL.WIN.reduce((a,b)=>Math.abs(b-(s-.15))<Math.abs(a-(s-.15))?b:a),dx=1.88-Math.abs(p.x),dz=Math.max(.05,s-w);return {p,yaw:-sd*Math.atan2(dx,dz),pitch:-.09};};

AL.buildCabin=ex=>{
  const g=new T.Group(),S=AL.S,api={group:g,detail:new T.Group()},det=api.detail;g.add(det);
  /* open the cabin from above: everything that hangs at locker height is hidden (the camera's near plane cuts the ceiling). open(1) / open(0) */
  {let l=null;const v=new T.Vector3(),m4=new T.Matrix4(),bx=new T.Box3();api.open=on=>{if(!l){l=[];for(const c of det.children){let y=9;if(c.isInstancedMesh){if(!c.geometry.boundingBox)c.geometry.computeBoundingBox();const cn=c.userData.lod?c.userData.lod.n:c.count;for(let i=0;i<Math.min(8,cn);i++){c.getMatrixAt(i,m4);const s=m4.elements;if(!s[0]&&!s[1]&&!s[2])continue;bx.copy(c.geometry.boundingBox).applyMatrix4(m4);y=Math.min(y,bx.min.y);}}else if(c.isMesh){if(!c.geometry.boundingBox)c.geometry.computeBoundingBox();c.updateMatrix();y=bx.copy(c.geometry.boundingBox).applyMatrix4(c.matrix).min.y;}else continue;if(y>AL.CY+.82&&y<9)l.push(c);}}for(const c of l)c.visible=!on;};}
  const cm=(c,r=.7,m=0,x={},glow=1)=>AL.interiorize(AL.mat(c,r,m,x),glow);
  const add=(geo,m,par=det,cast=false)=>{const q=new T.Mesh(geo,m);q.castShadow=cast;q.receiveShadow=true;par.add(q);return q;};
  const wall=cm('#efece4',.75),dado=cm('#d9d5ca',.8),plast=cm('#f3f1eb',.55),greyP=cm('#b9bdbd',.6),darkP=cm('#2c3235',.7,0),steel=cm('#c3c8ca',.35,.7),teal=cm(L.deep,.7),hot=cm(L.hot,.6),black=cm('#101314',.8,0);
  const led=new T.MeshBasicMaterial({color:'#fff6e6'});AL.acMats.push(led);
  const cut=AL.doorCut;

  /* ----- sidewalls with window openings ----- */
  const sL=AL.stations(4.25,31.95,.8),rowsAll=AL.ROWS,iTop=0,iMid=rowsAll.findIndex(r=>r.y===.2),iFl=rowsAll.findIndex(r=>r.y===-.48);
  const rings=[],WC=(AL.WY[0]+AL.WY[1])/2;
  add(AL.skin({sL,rows:rowsAll.slice(iTop,iMid+1),inset:.13,inward:true,cut,win:AL.WIN,hole:[.178,.25],rings}),wall,g);
  add(AL.skin({sL,rows:rowsAll.slice(iMid,iFl+1),inset:.13,inward:true,cut}),dado,g);
  add(AL.skin({sL,rows:[{y:.225},{y:.175}],inset:.137,inward:true,cut}),greyP,g);
  {const outer=new Map(AL.windowRings.map(r=>[r.side+'_'+r.s,r])),rv=[];
   for(const r of rings){const o=outer.get(r.side+'_'+r.s);if(!o)continue;const p=[],n=V(-r.side*.045,0,0);r.pts.forEach((a,k)=>{const k2=(k+1)%r.pts.length,b=r.pts[k2],c=o.pts[k].clone().add(n),d=o.pts[k2].clone().add(n);r.side>0?p.push(a,c,b,b,c,d):p.push(a,b,c,b,d,c);});const q=new T.BufferGeometry().setFromPoints(p);rv.push(AL.crease(q,50));}
   add(merge(rv),cm('#fbfaf5',.5,0,{side:T.DoubleSide}),g);}
  /* window shades, tap to slide */
  {const geo=rbox(.33,1,.008,.004,1);geo.translate(0,-.5,0);const lip=rbox(.24,.02,.02,.006,1);const im=new T.InstancedMesh(geo,cm('#e6e3da',.7),rings.length),hd=new T.InstancedMesh(lip,greyP,rings.length);const st=rings.map((r,i)=>({v:.1,t:i%11===4&&Math.abs(r.s-20.5)>3?.55:.1}));
   const tm=new T.Matrix4(),lm=new T.Matrix4();const set=i=>{const r=rings[i],top=P(r.s,r.side*AL.thAt(r.s,WC+.235),.10).clone(),bot=P(r.s,r.side*AL.thAt(r.s,WC-.235),.10).clone(),d=bot.clone().sub(top),h=d.length();
      const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,-r.side),d.clone().normalize().negate(),new T.Vector3().crossVectors(V(0,0,-r.side),d.clone().normalize().negate())));
      tm.compose(top,q,V(1,h*st[i].v,1));im.setMatrixAt(i,tm);lm.compose(top.clone().addScaledVector(d,st[i].v*.985),q,V(1,1,1));hd.setMatrixAt(i,lm);};
   api.shades=st;api.shadeRings=rings;rings.forEach((r,i)=>{st[i].v=st[i].t;set(i);});im.instanceMatrix.needsUpdate=true;g.add(im,hd);im.frustumCulled=hd.frustumCulled=false;
   const fn=i=>{const h=[.1,.55,1],k=h.findIndex(x=>Math.abs(x-st[i].t)<.02);st[i].t=h[(k+1)%3];AL.play&&AL.play('tray');};AL.tap(im,'Window shade',fn);AL.tap(hd,'Window shade',fn);
   /* the whole window opening answers a tap, not only the visible strip of blind */
   const hitG=new T.PlaneGeometry(.33,.47);const hm=new T.InstancedMesh(hitG,AL.mat('#fff',1,0,{side:T.DoubleSide,colorWrite:false,depthWrite:false}),rings.length);rings.forEach((r,i)=>{const p=P(r.s,r.side*AL.thAt(r.s,WC),.095).clone();hm.setMatrixAt(i,M(p.x,p.y,p.z,0,r.side*PI/2,0));});hm.frustumCulled=false;det.add(hm);AL.tap(hm,'Window shade',fn);
   api.shadeStep=dt=>{let c=0;st.forEach((q,i)=>{if(q.v!==q.t){q.v=AL.toward(q.v,q.t,dt*2.2);set(i);c=1;}});if(c){im.instanceMatrix.needsUpdate=hd.instanceMatrix.needsUpdate=true;}};
  }

  /* ----- floor ----- */
  const inW=(s,yo,ins=.13)=>{const q=AL.sec(s),v=clamp((yo-q.c)/(q.h-ins),-1,1);return (q.w-ins)*Math.sqrt(1-v*v);};
  {const tx=canvas(512,1024,(c,W,H)=>{c.fillStyle='#31454d';c.fillRect(0,0,W,H);const r=AL.rng(9);for(let i=0;i<26000;i++){c.fillStyle=r()>.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.09)';c.fillRect(r()*W,r()*H,2,3);}
      const X=x=>(x+1.9)/3.8*W;c.fillStyle='#24363d';c.fillRect(X(-.31),0,X(.31)-X(-.31),H);const q=AL.rng(3);for(let i=0;i<9000;i++){c.fillStyle=q()>.5?'rgba(255,255,255,.045)':'rgba(0,0,0,.1)';c.fillRect(X(-.31)+q()*(X(.31)-X(-.31)),q()*H,2,2);}
      c.fillStyle='rgba(255,122,31,.75)';for(let y=0;y<H;y+=128)for(const k of [-1,1]){c.save();c.translate(X(k*.13),y+64);c.rotate(PI/4);c.fillRect(-4,-4,8,8);c.restore();}
      c.fillStyle='#dfe8c6';for(const k of [-1,1])c.fillRect(X(k*.335)-3,0,6,H);c.fillStyle='#8f989b';for(const x of [.62,1.54])for(const k of [-1,1])c.fillRect(X(k*x)-3,0,6,H);});
   tx.wrapT=T.RepeatWrapping;const p=[],u=[],ss=[4.25,4.6,5.42,6.3,8,12,24.5,26,28,29,30,31,31.95];
   const strip=(a,b,m,map)=>{const p=[],u=[];for(let i=0;i<ss.length-1;i++){const s=ss[i],e=ss[i+1];if(s<a-1e-6||e>b+1e-6)continue;const w=inW(s,-.48)+.09,v=inW(e,-.48)+.09;for(const [x,z,f] of [[-w,s],[-v,e],[w,s],[w,s],[-v,e],[v,e]]){p.push(V(x,FLOOR,z-S0));u.push((x+1.9)/3.8,z/2.4);}}const q=new T.BufferGeometry().setFromPoints(p);q.setAttribute('uv',new T.Float32BufferAttribute(u,2));q.computeVertexNormals();return add(q,m,g);};
   strip(6.3,29,cm('#fff',.95,0,{map:tx})); const vin=canvas(256,256,(c,W)=>{c.fillStyle='#6e7c81';c.fillRect(0,0,W,W);const r=AL.rng(2);for(let i=0;i<3000;i++){c.fillStyle=r()>.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.06)';c.fillRect(r()*W,r()*W,2,2);}});vin.wrapS=vin.wrapT=T.RepeatWrapping;const vm=cm('#fff',.6,0,{map:vin});strip(4.25,6.3,vm);strip(29,31.95,vm);
   /* underside of the floor, seen in the cutaway */
   const uf=[];for(let i=0;i<ss.length-1;i++){const s=ss[i],e=ss[i+1];const w=Math.min(inW(s,-.48),inW(e,-.48));uf.push([new T.BoxGeometry(w*2,.05,e-s),M(0,FLOOR-.03,(s+e)/2-S0)]);}for(let s=4.4;s<31.5;s+=.533)uf.push([new T.BoxGeometry(inW(s,-.55)*2,.12,.05),M(0,FLOOR-.115,s-S0)]);api.floorBeams=add(merge(uf),cm('#a9b28c',.7,.1),g);
  }

  /* ----- ceiling and overhead bins ----- */
  const NR=CB().rows,BL=CB().pitch,B0=CB().row1-.86,BN=NR,B1=B0+BN*BL; // bins, one over each row on both sides
  const ext=(prof,s0,s1,m,par=det,deg=30)=>{const a=prof.map(p=>V(p[0],CY+p[1],s0-S0)),b=prof.map(p=>V(p[0],CY+p[1],s1-S0));return AL.loft([a,b],{closed:false,caps:false,deg});};
  const ceil=[[-.78,1.52],[-.6,1.63],[-.35,1.70],[0,1.72],[.35,1.70],[.6,1.63],[.78,1.52]];
  add(ext(ceil,B0,B1),cm('#fbfaf6',.7,0,{side:T.DoubleSide}));
  {const f=[];for(const k of [-1,1])f.push(ext([[k*.80,1.50],[k*.70,1.555]],B0,B1));const cove=add(merge(f),led);api.cove=cove;led.side=T.DoubleSide;
   const j=[];for(let s=B0;s<=B1+.01;s+=BL*2)j.push([new T.BoxGeometry(1.45,.008,.012),M(0,CY+1.655,s-S0)]);add(merge(j),greyP);}
  add(merge([[4.25,B0],[B1,31.95]].map(([a,b])=>{const n=8,o=[];const W=1.62;for(let i=0;i<n;i++){const s=lerp(a,b,i/n),e=lerp(a,b,(i+1)/n);const w=inW(s,1.5),v=inW(e,1.5);o.push(new T.BufferGeometry().setFromPoints([V(-w,CY+1.5,s-S0),V(w,CY+1.5,s-S0),V(-v,CY+1.5,e-S0),V(w,CY+1.5,s-S0),V(v,CY+1.5,e-S0),V(-v,CY+1.5,e-S0)]));}return merge(o);})),cm('#f6f4ee',.7,0,{side:T.DoubleSide}),g);
  {const pn=[];for(const s of [4.95,5.9,29.5,30.4])pn.push([new T.BoxGeometry(.9,.02,.28),M(0,CY+1.49,s-S0)]);add(merge(pn),led);}
  /* bin body + door, one side; mirrored through instance matrices */
  const doorP=[[.96,1.08],[.88,1.13],[.82,1.21],[.785,1.31],[.785,1.41],[.80,1.49]],bodyP=[[1.66,1.03],[1.3,1.025],[.98,1.05],[.96,1.08]];
  const mir=(s,k)=>new T.Matrix4().makeScale(k*Math.min(1,(AL.sec(s+BL).w-.02)/1.955),1,1).setPosition(0,0,s-S0+0);
  {const z0=S0,ez=(p,a,b)=>ext(p,a+z0,b+z0); // local z 0..BL
   const body=merge([ez([...bodyP].reverse(),.0,BL),ez([[1.62,1.065],[1.0,1.08]],.02,BL-.02)]);
   const side=(()=>{const o=[];for(const z of [.008,BL-.008]){const sh=new T.Shape();const pts=[...bodyP,...doorP.slice(1),[1.03,1.59],[1.40,1.3],[1.62,1.06]];pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));const q=new T.ShapeGeometry(sh);q.translate(0,CY,z);o.push(q);}return merge(o);})();
   const back=ez([[1.62,1.06],[1.40,1.31],[1.03,1.58],[.82,1.50]],.01,BL-.01);
   const N=BN*2,bu=n=>(n%BN)*2+(n>=BN?1:0),ib=rowInst(body,cm('#f1eee7',.6,0,{side:T.DoubleSide}),N,bu),is=rowInst(merge([side,back]),cm('#dcd9d0',.8,0,{side:T.DoubleSide}),N,bu,n=>AL.cutting||AL.cabCut||st[n].v>0||LEV[bu(n)]===1);
   const hinge=[.80,1.49];const dg=ez(doorP.map(p=>[p[0]-hinge[0],p[1]-hinge[1]-CY]),.006,BL-.006);const dg2=ez(doorP.map(p=>[p[0]-hinge[0]+.022,p[1]-hinge[1]-CY]),.006,BL-.006);
   const id=rowInst(merge([dg,dg2]),cm('#fbf9f3',.45,0,{side:T.DoubleSide}),N,bu);const lg=rbox(.03,.035,.13,.01,1);lg.translate(.095,-.33,BL/2);const il=rowInst(lg,steel,N,bu);
   const st=[],bagCols=['#b8432f','#2f5d73','#3a3f45','#c99a3b','#5e7a4d','#7b4a6a','#1f2b38','#a87950'];const bagG=two(()=>merge([rbox(.5,.24,.34,.05,2),[rbox(.02,.03,.16,.008,1),M(-.255,0,0)],...[-.1,.1].map(z=>[rbox(.505,.245,.012,.005,1),M(0,0,z)])]));const nb=N*3,bags=rowInst(bagG,cm('#fff',.75),nb,i=>bu(Math.floor(i/3)),i=>AL.cutting||AL.cabCut||st[Math.floor(i/3)].v>0);const r=AL.rng(12);
   for(let k=0;k<2;k++)for(let i=0;i<BN;i++){const sd=k?1:-1,n=k*BN+i,s=B0+i*BL,m=mir(s,sd);ib.setMatrixAt(n,m);is.setMatrixAt(n,m);st.push({sd,s,v:0,t:0});
     for(let b=0;b<3;b++){const q=n*3+b,sc=.75+r()*.3,on=r()>.22;bags.setMatrixAt(q,M(sd*(1.24+r()*.03)*Math.min(1,(AL.sec(s+BL).w-.02)/1.955),CY+1.08+.12*sc,s-S0+.16+b*.3,0,(r()-.5)*.2,0,on?sc:0,on?sc:0,on?sc*.9:0));bags.setColorAt(q,new T.Color(bagCols[Math.floor(r()*bagCols.length)]));}}
   /* take one of the three bags in a locker away for a while: binBag(locker, 0..2, 0 or 1) */
   {const kp={},z=new T.Matrix4().makeScale(0,0,0);api.binBag=(n,b,on)=>{const q=n*3+b;if(!kp[q]){kp[q]=new T.Matrix4();bags.getMatrixAt(q,kp[q]);}bags.setMatrixAt(q,on?kp[q]:z);bags.instanceMatrix.needsUpdate=true;};}
   const set=n=>{const q=st[n],m=mir(q.s,q.sd).multiply(M(hinge[0],CY+hinge[1],0,0,0,-smooth(0,1,q.v)*84*D));id.setMatrixAt(n,m);il.setMatrixAt(n,m);};st.forEach((_,n)=>set(n));
   for(const q of [ib,is,id,il,bags]){q.frustumCulled=false;det.add(q);q.receiveShadow=true;}
   api.bins=st;const fn=n=>{st[n].t=st[n].t?0:1;AL.play&&AL.play('bin');};AL.tap(id,'Overhead bin',fn);AL.tap(il,'Overhead bin',fn);AL.tap(bags,'Close overhead bin',i=>fn(Math.floor(i/3)));
   /* the ready-made bags in one locker on or off, for whoever wants to pack it themselves */
   const bA=bags.userData.lod.all,bm0=bA.slice();api.binBags=(n,on)=>{for(let q=n*3;q<n*3+3;q++)for(let k=0;k<12;k++)if(k%4<3)bA[q*16+k]=on?bm0[q*16+k]:0;bags.userData.lod.touch();};
   api.binStep=dt=>{let c=0;st.forEach((q,n)=>{if(q.v!==q.t){q.v=AL.toward(q.v,q.t,dt*1.8);set(n);c=1;}});if(c)for(const x of[is,bags])x.userData.lod.touch();};
   /* bin row numbers */
   const pl=[];const nt=canvas(1024,512,(c,W,H)=>{c.fillStyle='#f1eee7';c.fillRect(0,0,W,H);c.fillStyle='#22343b';c.font='700 44px Arial';c.textAlign='center';c.textBaseline='middle';for(let i=0;i<NR;i++)for(let k=0;k<2;k++){const x=(i%7)*146+73,y=(Math.floor(i/7)*2+k)*64+32;c.fillText((i+1)+' '+(k?'DEF':'ABC'),x,y,140);}});
   for(let i=0;i<NR;i++)for(let k=0;k<2;k++){const q=new T.PlaneGeometry(.12,.045),u=q.attributes.uv,cx=(i%7)*146/1024,cy=1-((Math.floor(i/7)*2+k)+1)*64/512;for(let j=0;j<4;j++)u.setXY(j,cx+u.getX(j)*146/1024,cy+u.getY(j)*64/512);const sd=k?1:-1;pl.push([q,M(sd*.905,CY+1.115,AL.rowS(i+1)-.4-S0,0,0,0).multiply(M(0,0,0,0,-sd*PI/2,0)).multiply(M(0,0,.006,.65))]);}
   add(merge(pl),cm('#fff',.6,0,{map:nt}));
  }
  /* ----- passenger service units ----- */
  {const N=NR*2,mm=[];for(let r=1;r<=NR;r++)for(const k of [-1,1])mm.push(M(k*1.29,CY+1.022,AL.rowS(r)-.42-S0));
   const inst=(geo,m,label,fn)=>{const q=rowInst(geo,m,N,i=>i);mm.forEach((a,i)=>q.setMatrixAt(i,a));q.frustumCulled=false;det.add(q);if(fn)AL.tap(q,label,fn);return q;};
   const c=(r,h,x,z)=>[cyl(r,r*1.1,h,14),M(x,-h/2,z)];
   inst(two(()=>merge([rbox(.56,.016,.3,.007,1)])),cm('#e9e6de',.6));
   inst(two(()=>merge([-.16,0,.16].flatMap(x=>[c(.026,.022,x,.07)]))),greyP);
   inst(two(()=>merge([[new T.BoxGeometry(.16,.004,.07),M(.17,-.01,-.09)],...[-.16,0,.16].map(x=>c(.012,.026,x,.07))])),darkP);
   const lm=new T.MeshBasicMaterial({color:'#fff'});AL.acMats.push(lm);const read=rowInst(two(()=>merge([[new T.CircleGeometry(.02,LO?6:14),M(0,0,0,PI/2)]])),lm,N*3,i=>Math.floor(i/3));const on=new Uint8Array(N*3);const cOn=new T.Color('#fff3cf').multiplyScalar(1.6),cOff=new T.Color('#8d9293');
   mm.forEach((a,i)=>[-.16,0,.16].forEach((x,j)=>{read.setMatrixAt(i*3+j,a.clone().multiply(M(x,-.011,.005)));read.setColorAt(i*3+j,cOff);}));read.frustumCulled=false;det.add(read);AL.tap(read,'Reading light',i=>{on[i]^=1;read.setColorAt(i,on[i]?cOn:cOff);AL.play&&AL.play('click');});
   const call=rowInst(two(()=>rbox(.035,.012,.035,.005,1)),lm.clone(),N,i=>i);AL.acMats.push(call.material);const co=new Uint8Array(N),b1=new T.Color('#2d9fe0').multiplyScalar(1.5),b0=new T.Color('#3f5a68');mm.forEach((a,i)=>{call.setMatrixAt(i,a.clone().multiply(M(0,-.01,-.09)));call.setColorAt(i,b0);});call.frustumCulled=false;det.add(call);AL.tap(call,'Call the crew',i=>{co[i]^=1;call.setColorAt(i,co[i]?b1:b0);AL.play&&AL.play('chime');});
   const sg=canvas(256,128,(c,W,H)=>{c.fillStyle='#15191b';c.fillRect(0,0,W,H);c.strokeStyle='#ff9b3d';c.fillStyle='#ff9b3d';c.lineWidth=8;c.beginPath();c.moveTo(14,84);c.lineTo(48,64);c.moveTo(80,64);c.lineTo(114,84);c.stroke();c.fillRect(46,48,36,32);c.fillStyle='#15191b';c.fillRect(56,58,16,12);c.fillStyle='#f1f1ea';c.fillRect(150,62,72,14);c.strokeStyle='#ff4030';c.lineWidth=9;c.beginPath();c.arc(186,66,44,0,7);c.moveTo(156,36);c.lineTo(216,98);c.stroke();});
   const sm=new T.MeshBasicMaterial({map:sg});AL.acMats.push(sm);api.sign=sm;inst(merge([[new T.PlaneGeometry(.15,.065),M(-.17,-.0105,-.09,PI/2,0,PI)]]),sm);
  }

  /* ----- seats ----- */
  const drawFab=(base,line)=>(c,W)=>{c.fillStyle=base;c.fillRect(0,0,W,W);for(let y=0;y<W;y+=4)for(let x=0;x<W;x+=4){c.fillStyle=((x+y)/4)%2?'rgba(255,255,255,.055)':'rgba(0,0,0,.10)';c.fillRect(x,y,4,4);}c.strokeStyle=line;c.globalAlpha=.3;c.lineWidth=3;for(let i=-4;i<8;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+128,W);c.stroke();}c.globalAlpha=1;},fab=canvas(256,256,drawFab('#17556a','#8fd0d6'));
  fab.wrapS=fab.wrapT=T.RepeatWrapping;
  const cloth=cm('#fff',.95,0,{map:fab}), leather=cm('#e8e3d6',.55), shell=cm('#c3cbcd',.45), frame=cm('#8e979b',.4,.6);
  const seats=[];for(let r=1;r<=NR;r++)for(let i=0;i<6;i++)seats.push({r,i,x:AL.SEATX[i],z:AL.rowS(r)-S0,rec:0,recT:0,tray:0,trayT:0}); api.seats=seats;const NS=seats.length;
  const tuv=(q,k=3)=>{const p=q.attributes.position,n=q.attributes.normal,u=q.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));if(ay>ax&&ay>az)u.setXY(i,p.getX(i)*k,p.getZ(i)*k);else if(az>ax)u.setXY(i,p.getX(i)*k,p.getY(i)*k);else u.setXY(i,p.getZ(i)*k,p.getY(i)*k);}return q;};
  /* back cushion: lofted sections with lumbar curve and side bolsters */
  const backSec=(y,w,t,zc,bol)=>{const o=[];const n=LO?8:18;for(let i=0;i<n;i++){const a=i/n*2*PI,cx=Math.cos(a),cy=Math.sin(a);const X=Math.sign(cx)*Math.pow(Math.abs(cx),.45)*w/2,Z=Math.sign(cy)*Math.pow(Math.abs(cy),.6)*t/2;o.push(V(X,y,zc+Z-(cy<0?bol*Math.pow(Math.abs(X)/(w/2),3):0)));}return o;};
  const backG=two(()=>tuv(AL.loft([[.02,.38,.05,0,0],[.05,.42,.085,-.01,.02],[.14,.435,.10,-.025,.03],[.28,.435,.09,-.02,.03],[.42,.43,.078,-.008,.028],[.53,.425,.07,0,.02],[.56,.41,.05,0,0]].filter((a,i)=>!LO||i%2===0).map(a=>backSec(...a)),{deg:60,flip:true})));
  const headG=two(()=>AL.loft([[.565,.36,.05,0,0],[.585,.40,.085,-.012,.03],[.66,.42,.10,-.02,.055],[.74,.41,.092,-.018,.055],[.785,.38,.06,-.008,.02],[.80,.33,.03,0,0]].filter((a,i)=>!LO||i!==1&&i!==4).map(a=>backSec(...a)),{deg:60,flip:true}));
  const cushG=two(()=>tuv(AL.loft([[-.47,.40,.05,.40],[-.465,.43,.10,.395],[-.40,.445,.125,.395],[-.2,.445,.12,.385],[0,.44,.11,.38],[.03,.40,.06,.38]].filter((a,i)=>!LO||i!==0&&i!==3).map(([z,w,h,y])=>backSec(0,w,h,0,0).map(p=>V(p.x,FLOOR*0+y+p.z,z))),{deg:60})));
  const drawCover=(c,W,H)=>{c.fillStyle='#fbf7ec';c.fillRect(0,0,W,H);c.fillStyle=L.hot;c.fillRect(0,H-20,W,8);AL.puffin(c,128,72,1.05,true);},coverT=canvas(256,160,drawCover);
  const coverG=two(()=>{const q=new T.PlaneGeometry(.27,.15,LO?2:6,LO?1:4);const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,.0);p.setXYZ(i,-x,p.getY(i),0);}for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,-.072-.035*Math.pow(Math.abs(x)/.2,3)+(Math.abs(y)>.05?.006:0));}q.computeVertexNormals();q.translate(0,.685,LO?.012:0);return q;});
  /* back shell, tray recess, pocket and contents, latch, coat hook, phone holder */
  const shellG=two(()=>merge([[rbox(.43,.60,.035,.016,2),M(0,.32,.052)],[rbox(.36,.18,.045,.02,2),M(0,.69,.042)],[rbox(.40,.035,.05,.012,1),M(0,.565,.06)]]));
  const detailG=merge([[rbox(.035,.045,.02,.006,1),M(0,.532,.092)],[rbox(.16,.012,.022,.005,1),M(0,.60,.075)],[rbox(.02,.03,.03,.006,1),M(.17,.62,.07)]]);detailG.lo=null;
  const pocketG=two(()=>{const lo=[];for(const [y,d] of [[.02,.072],[.04,.098],[.12,.108],[.20,.118]])lo.push([-.195,-.18,-.09,0,.09,.18,.195].map((x,i)=>V(x,y,i===0||i===6?.068:d)));return merge([AL.loft(lo,{closed:false,caps:false,deg:60}),[rbox(.39,.014,.016,.006,1),M(0,.202,.116)]]);});
  const cardT=canvas(512,256,(c,W,H)=>{c.fillStyle='#f7f3e6';c.fillRect(0,0,W/2,H);c.fillStyle=L.deep;c.fillRect(0,0,W/2,60);c.fillStyle='#fff';c.font='800 34px Arial';c.fillText('Safety',16,42);c.fillStyle='#c8372d';c.fillRect(0,60,W/2,8);c.fillStyle='#fff';c.fillStyle=L.hot;c.fillRect(W/2,0,W/2,H);c.fillStyle='#fbf7ec';c.font='800 40px "Trebuchet MS",Arial';c.fillText('Burrow',W/2+22,48);AL.puffin(c,W*.75,150,1.7);});
  const litG=(()=>{const a=new T.PlaneGeometry(.15,.21),b=new T.PlaneGeometry(.17,.23);const f=(q,o)=>{const u=q.attributes.uv;for(let i=0;i<4;i++)u.setX(i,o+u.getX(i)*.5);return q;};return merge([[f(a,0),M(-.07,.16,.098,-.02,0,.04)],[f(b,.5),M(.06,.165,.088,-.02,0,-.03)]]);})();
  /* tray: hinge at y=0, folded upwards; the face against the seat becomes the table top */
  const trayG=two(()=>merge([[rbox(.40,.245,.02,.009,2),M(0,.165,.012)],[rbox(.018,.20,.018,.006,1),M(-.19,.07,.002)],[rbox(.018,.20,.018,.006,1),M(.19,.07,.002)],...(LO?[]:[[new T.TorusGeometry(.038,.003,6,28),M(.13,.235,.0025)],[rbox(.36,.004,.004,.0015,1),M(0,.05,.001)]])]));
  const SP=AL.SEATX[4]-AL.SEATX[3]; const parts=()=>{const armPad=[],armF=[],legsG=[],belt=[],vest=[];
  for(const x of [-1.5,-.5,.5,1.5].map(k=>k*SP)){armPad.push([rbox(.048,.035,.36,.014,2),M(x,.625,-.16)]);armF.push([rbox(.022,.24,.05,.008,1),M(x,.50,-.03)],[rbox(.03,.03,.32,.01,1),M(x,.595,-.17)],[rbox(.016,.02,.02,.005,1),M(x,.627,-.325)]);}
  for(const x of [-.5,.5]){legsG.push([rbox(.035,.30,.05,.01,1),M(x,.17,-.36,.18)],[rbox(.035,.32,.05,.01,1),M(x,.17,-.04,-.3)],[rbox(.04,.03,.50,.01,1),M(x,.015,-.2)],[rbox(.02,.02,.40,.006,1),M(x,.11,-.2,-.35)]);}
  legsG.push([rbox(1.38,.035,.04,.012,1),M(0,.325,-.40)],[rbox(1.38,.035,.04,.012,1),M(0,.325,-.05)],[rbox(1.3,.02,.02,.008,1),M(0,.055,-.44)]);
  for(const x of [-SP,0,SP]){vest.push([rbox(.3,.05,.2,.02,1),M(x,.29,-.22)]);
    for(const k of [-1,1]){belt.push([rbox(.045,.004,.24,.0015,1),M(x+k*.17,.462,-.10,.12,k*.65)],);}}
  const buck=[];if(!LO)for(const x of [-SP,0,SP]){buck.push([rbox(.052,.014,.066,.005,1),M(x+.065,.468,-.215,.05,.6)],[rbox(.04,.006,.05,.002,1),M(x-.085,.463,-.2,.05,-.6)]);}
  return [armPad,[...armF,...legsG],belt,buck,vest].map(l=>l.length?merge(l):null);};const PT=parts();LO=1;parts().forEach((g,i)=>PT[i].lo=i===2||i===3?null:g);LO=0;
  const triples=[];for(let r=1;r<=NR;r++)for(const k of [-1,1])triples.push(M(k*AL.SEATX[4],FLOOR,AL.rowS(r)-S0));
  const tri=(geo,m)=>{const q=rowInst(geo,m,NR*2,i=>i);triples.forEach((a,i)=>q.setMatrixAt(i,a));q.frustumCulled=false;q.castShadow=false;q.receiveShadow=true;det.add(q);return q;};
  tri(PT[0],darkP);tri(PT[1],frame);tri(PT[2],darkP);tri(PT[3],steel);tri(PT[4],cm('#c9b23d',.8));
  const per=(geo,m,label,fn)=>{const q=rowInst(geo,m,NS,i=>Math.floor(i/6)*2+(i%6>2?1:0));q.frustumCulled=false;q.receiveShadow=true;det.add(q);if(fn)AL.tap(q,label,fn);return q;};
  const cush=per(cushG,cloth);const nm=(i,o=0)=>(seats[i].r+o)+AL.LETTER[seats[i].i];
  const recl=i=>{const q=seats[i];q.recT=q.recT?0:1;AL.play&&AL.play('latch');},trayF=i=>{const q=seats[i];q.trayT=q.trayT?0:1;AL.play&&AL.play('tray');};
  const rl=i=>(seats[i].recT?'Seat upright ':'Recline seat ')+nm(i),tl=i=>(seats[i].trayT?'Stow':'Lower')+' tray '+nm(i,1);
  const pk=()=>AL.onCard&&AL.onCard();
  const bk=[per(backG,cloth,rl,recl),per(headG,leather,rl,recl),per(coverG,cm('#fff',.9,0,{map:coverT}),rl,recl),per(shellG,shell,tl,trayF),per(detailG,greyP,tl,trayF),per(pocketG,cm('#3b4a50',.95,0,{side:T.DoubleSide,transparent:false}),'Read the safety card',pk),per(litG,cm('#fff',.6,0,{map:cardT,side:T.DoubleSide}),'Read the safety card',pk)];
  const trayM=per(trayG,cm('#eceae3',.5),tl,trayF);
  const HY=.235,HZ=.078,base=11*D;
  const setSeat=(i)=>{const q=seats[i],a=base+smooth(0,1,q.rec)*7*D,sm=M(q.x,FLOOR+.40,q.z,a,0,0,SW);for(const b of bk)b.setMatrixAt(i,sm);const t=smooth(0,1,q.tray);trayM.setMatrixAt(i,sm.clone().multiply(M(0,HY,HZ+t*.05,t*(PI/2-a))));};
  seats.forEach((q,i)=>{cush.setMatrixAt(i,M(q.x,FLOOR,q.z,0,0,0,SW));setSeat(i);});
  api.seatStep=dt=>{let c=0;seats.forEach((q,i)=>{if(q.rec!==q.recT||q.tray!==q.trayT){q.rec=AL.toward(q.rec,q.recT,dt*2);q.tray=AL.toward(q.tray,q.trayT,dt*2.4);setSeat(i);c=1;}});if(c){for(const b of bk)b.instanceMatrix.needsUpdate=true;trayM.instanceMatrix.needsUpdate=true;}};
  api.setTray=(row,i,v)=>{const q=seats[(row-1)*6+i];if(q)q.trayT=v;};

  /* ----- partitions, galleys, lavatories ----- */
  const wallTo=(s,x0,x1,m,th=.05,yT=1.5,par=det)=>{ // transverse wall trimmed to the section
    const sh=new T.Shape(),n=10,side=x1>0?1:-1,a=Math.min(Math.abs(x0),Math.abs(x1)),pts=[];pts.push([a,-.48]);for(let i=0;i<=n;i++){const y=lerp(-.48,yT,i/n);pts.push([Math.min(Math.max(Math.abs(x0),Math.abs(x1)),inW(s,y,.12)),y]);}pts.push([a,yT]);
    pts.forEach((p,i)=>i?sh.lineTo(side*p[0],p[1]):sh.moveTo(side*p[0],p[1]));const q=new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false});q.translate(0,CY,s-S0-th/2);return add(q,m,par);};
  const drawArt=(c,W,H)=>{c.fillStyle=L.deep;c.fillRect(0,0,W,H);c.fillStyle='#125e72';for(let i=0;i<6;i++){c.beginPath();c.moveTo(0,H*(.5+i*.1));for(let x=0;x<=W;x+=32)c.lineTo(x,H*(.5+i*.1)+Math.sin(x/110+i*1.3)*22);c.lineTo(W,H);c.lineTo(0,H);c.globalAlpha=.4;c.fill();}c.globalAlpha=1;AL.puffin(c,W*.5,H*.46,4.2);},art=canvas(1024,1024,drawArt);
  const lam=cm('#cfcabc',.6);
  /* front bulkheads ahead of row 1, with art */
  for(const k of [-1,1]){wallTo(6.36,k*.36,k*1.9,lam,.04);const q=add(new T.PlaneGeometry(.95,.95),cm('#fff',.6,0,{map:art}));q.position.set(k*1.05,CY+.45,6.383-S0);const rk=add(merge([[rbox(.5,.24,.05,.01,1),M(k*1.05,CY-.2,6.42-S0)]]),greyP);}
  /* curtains */
  const curtM=cm('#a9441a',.95,0,{side:T.DoubleSide});
  {const cu=(k,s,w)=>{const a=[],b=[];for(let i=0;i<=40;i++){const u=i/40,x=k*lerp(.33,.33+w,u),z=s-S0+Math.sin(u*PI*13)*.028;a.push(V(x,CY-.44,z));b.push(V(x,CY+1.46,z));}return AL.loft([a,b],{closed:false,caps:false,deg:70});};add(merge([cu(-1,6.45,.16),cu(1,6.45,.16),cu(-1,28.93,.16),cu(1,28.93,.16)]),curtM);add(merge([6.45,28.93].map(s=>[new T.CylinderGeometry(.012,.012,1.1,8),M(0,CY+1.47,s-S0,0,0,PI/2)])),steel);}
  /* galley face builder: local x across, y up from floor, z towards the crew */
  const bins={ply:[],st:[],dk:[],hot:[],disp:[]},puts=(k,geo,m,F)=>bins[k].push([geo,F.clone().multiply(m)]);
  api.carts=[];
  const cartG={a:merge([[rbox(.29,.93,.38,.015,1),M(0,.53,-.19)],[rbox(.27,.02,.36,.008,1),M(0,1.005,-.19)]]),b:merge([[rbox(.25,.80,.012,.005,1),M(0,.52,.004)],[rbox(.2,.03,.03,.01,1),M(0,.96,.02)],...[-.1,.1].flatMap(x=>[-.04,-.34].map(z=>[new T.CylinderGeometry(.035,.035,.03,12),M(x,.035,z,0,0,PI/2)]))])};
  const cartF=cm('#c9ced0',.35,.5),cartD=cm(L.deep,.5);
  const galley=(F,W,opt={})=>{const n=Math.round(W/.31),cw=W/n;
    puts('ply',rbox(W,.05,.46,.01,1),M(0,1.06,-.2),F);puts('ply',new T.BoxGeometry(W,1.02,.02),M(0,1.55,-.41),F);puts('ply',new T.BoxGeometry(.03,2.0,.46),M(-W/2,1,-.2),F);puts('ply',new T.BoxGeometry(.03,2.0,.46),M(W/2,1,-.2),F);
    for(let i=0;i<n;i++){const x=(i+.5)*cw-W/2;const c=new T.Group();c.applyMatrix4(F.clone().multiply(M(x,0,-.01)));add(cartG.a,cartF,c);add(cartG.b,cartD,c);const lt=add(rbox(.06,.03,.02,.008,1),hot,c);lt.position.set(0,1.03,.0);det.add(c);
      const st={c,v:0,t:0,home:c.position.clone(),dir:V(0,0,1).transformDirection(F)};api.carts.push(st);const f=()=>{st.t=st.t?0:1;AL.play&&AL.play('latch');};c.traverse(m=>m.isMesh&&AL.tap(m,()=>st.t?'Stow the trolley':'Pull out the trolley',f));
      /* ovens and stowage above the counter */
      const oven=opt.ovens&&i<opt.ovens; puts(oven?'st':'ply',rbox(cw-.02,.32,.34,.012,1),M(x,1.60,-.2),F);puts('ply',rbox(cw-.02,.24,.34,.012,1),M(x,1.90,-.2),F);puts('st',rbox(.05,.03,.02,.006,1),M(x,1.80,-.022),F);
      if(oven){puts('dk',rbox(cw-.08,.2,.01,.004,1),M(x,1.56,-.028),F);puts('disp',new T.PlaneGeometry(.09,.03),M(x,1.72,-.024),F);puts('st',rbox(cw-.1,.018,.025,.007,1),M(x,1.68,-.015),F);}else puts('st',rbox(.05,.03,.02,.006,1),M(x,1.68,-.022),F);
      if(i%2===0){puts('dk',rbox(.17,.30,.24,.015,1),M(x,1.24,-.25),F);puts('st',new T.CylinderGeometry(.052,.06,.14,18),M(x,1.16,-.14),F);puts('disp',new T.PlaneGeometry(.05,.02),M(x,1.36,-.128),F);puts('hot',rbox(.02,.05,.02,.006,1),M(x+.065,1.17,-.1),F);}
      else{puts('st',rbox(.22,.012,.26,.004,1),M(x,1.092,-.2),F);puts('st',new T.CylinderGeometry(.008,.008,.18,8),M(x,1.18,-.36),F);for(let q=0;q<3;q++)puts('ply',new T.CylinderGeometry(.034,.026,.09,14),M(x-.06+q*.06,1.14,-.12-q*.03),F);}
    }};
  galley(M(1.03,FLOOR,5.43-S0,0,PI,0),1.0,{ovens:1}); // forward, starboard, faces the door area
  wallTo(5.93,.5,1.9,lam,.03);
  galley(M(0,FLOOR,31.02-S0,0,PI,0),2.55,{ovens:4});
  add(new T.BoxGeometry(2.6,2,.04),lam).position.set(0,CY+.52,31.5-S0);
  add(merge(bins.ply),cm('#e4e0d4',.6));add(merge(bins.st),steel);add(merge(bins.dk),darkP);add(merge(bins.hot),hot);{const m=new T.MeshBasicMaterial({color:'#7dffb0'});AL.acMats.push(m);add(merge(bins.disp),m);}
  api.cartStep=dt=>{for(const q of api.carts)if(q.v!==q.t){q.v=AL.toward(q.v,q.t,dt*.9);q.c.position.copy(q.home).addScaledVector(q.dir,smooth(0,1,q.v)*.55);}};
  /* lavatories: forward port, aft both sides */
  api.lavs=[];
  const lav=(k,s0,s1,xi)=>{wallTo(s0,k*xi,k*1.9,lam,.03);wallTo(s1,k*xi,k*1.9,lam,.03);const len=s1-s0,h=1.98,sm=(s0+s1)/2;
    add(merge([[new T.BoxGeometry(.03,h,.14),M(k*xi,FLOOR+h/2,s0+.07-S0)],[new T.BoxGeometry(.03,h,.14),M(k*xi,FLOOR+h/2,s1-.07-S0)],[new T.BoxGeometry(.03,.14,len),M(k*xi,FLOOR+h-.07,sm-S0)]]),lam);
    const dp=new T.Group();dp.position.set(k*xi,FLOOR,s0+.145-S0);det.add(dp);const w=len-.29;
    const dt=canvas(256,512,(c,W,H)=>{c.fillStyle='#d8d3c5';c.fillRect(0,0,W,H);c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=3;c.strokeRect(12,12,W-24,H-24);c.fillStyle='#2f6f4f';c.fillRect(150,232,74,20);c.fillStyle='#fff';c.font='700 14px Arial';c.fillText('VACANT',156,247);c.fillStyle='#22343b';c.font='700 26px Arial';c.textAlign='center';c.fillText('Lavatory',W/2,72);});
    const d=add(rbox(.025,h-.16,w,.008,1),cm('#ddd8ca',.6),dp);d.position.set(0,(h-.14)/2,w/2);for(const q of [-1,1]){const f=add(new T.PlaneGeometry(w-.02,h-.18),cm('#fff',.6,0,{map:dt}),dp);f.rotation.y=q*PI/2;f.position.set(q*.0135,(h-.14)/2,w/2);}
    const hd=add(rbox(.09,.02,.08,.006,1),steel,dp);hd.position.set(0,.98,w-.09);
    const st={d:dp,k,v:0,t:0};api.lavs.push(st);dp.traverse(m=>m.isMesh&&AL.tap(m,()=>st.t?'Close the lavatory':'Open the lavatory',()=>{st.t=st.t?0:1;AL.play&&AL.play('latch');}));
    const cx=k*lerp(xi,inW(sm,-.1),.62);const wc=new T.LatheGeometry([[.0,.02],[.10,.06],[.15,.2],[.17,.22],[.19,.215],[.2,.18],[.17,.0]].map(p=>new T.Vector2(...p)),28);wc.scale(1,1,1.1);
    add(merge([[wc,M(cx+k*.05,FLOOR+.22,sm+.03-S0)],[rbox(.44,.3,.4,.03,1),M(cx+k*.05,FLOOR+.08,sm+.03-S0)]]),steel);
    const sd=add(merge([[rbox(.5,.06,.24,.02,1),M(cx-k*.1,FLOOR+.86,s0+.15-S0)],[rbox(.5,.8,.2,.01,1),M(cx-k*.1,FLOOR+.42,s0+.13-S0)],[rbox(.03,.16,.03,.008,1),M(cx-k*.1,FLOOR+.95,s0+.06-S0)]]),plast);
    const mr=add(new T.PlaneGeometry(.5,.55),AL.mat('#dfe8ea',.03,1));mr.position.set(cx-k*.1,FLOOR+1.42,s0+.022-S0);
    const lp=add(new T.BoxGeometry(.4,.02,.06),led);lp.position.set(cx-k*.1,FLOOR+1.75,s0+.06-S0);};
  lav(-1,5.44,6.33,.5); lav(-1,29.0,29.93,.44); lav(1,29.0,29.93,.44);
  api.lavStep=dt=>{for(const q of api.lavs)if(q.v!==q.t){q.v=AL.toward(q.v,q.t,dt*1.3);q.d.rotation.y=-q.k*smooth(0,1,q.v)*1.75*1;}};
  /* cabin crew jump seats, with harness; seat pan folds */
  api.jumps=[];
  const jump=(x,s,face)=>{const j=new T.Group();j.position.set(x,FLOOR,s-S0);j.rotation.y=face>0?PI:0;det.add(j); // default faces -Z
    add(merge([[rbox(.42,.62,.06,.025,2),M(0,.85,.0)],[rbox(.30,.2,.07,.03,2),M(0,1.32,.0)]]),teal,j);add(merge([[rbox(.025,.7,.006,.002,1),M(-.09,.95,-.034,0,0,.05)],[rbox(.025,.7,.006,.002,1),M(.09,.95,-.034,0,0,-.05)]]),black,j);
    const p=new T.Group();p.position.set(0,.47,-.03);j.add(p);const c=add(merge([[rbox(.42,.07,.38,.03,2),M(0,0,-.19)]]),teal,p);const st={p,v:1,t:1};p.rotation.x=1.5;api.jumps.push(st);j.traverse(m=>m.isMesh&&AL.tap(m,()=>st.t?'Fold down the crew seat':'Let the crew seat spring up',()=>{st.t=st.t?0:1;AL.play&&AL.play('latch');}));
    const hs=add(rbox(.05,.2,.05,.015,1),darkP,j);hs.position.set(.3,1.25,.0);};
  jump(-.95,5.40,-1);jump(.95,29.985,1);jump(-.95,29.985,1);
  api.jumpStep=dt=>{for(const q of api.jumps)if(q.v!==q.t){q.v=AL.toward(q.v,q.t,dt*2.6);q.p.rotation.x=smooth(0,1,q.v)*1.5;}};
  /* exit signs and exit-row placards */
  {const e=canvas(256,96,(c,W,H)=>{c.fillStyle='#0b7a3b';c.fillRect(0,0,W,H);c.fillStyle='#f4fff6';c.font='800 66px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',W/2,H/2+4);});const m=new T.MeshBasicMaterial({map:e});AL.acMats.push(m);const q=[];
   for(const s of [5.45,(AL.EXITS[0]+AL.EXITS[1])/2,29.0])for(const f of [0,PI])q.push([new T.PlaneGeometry(.24,.09),M(0,CY+1.40,s+(f?-.012:.012)-S0,0,f,0)]);for(const d of AL.DOORS)if(d.type==='pax')q.push([new T.PlaneGeometry(.2,.075),M(d.side*(inW((d.s0+d.s1)/2,1.42,.13)-.02),CY+1.43,(d.s0+d.s1)/2-S0,0,-d.side*PI/2,0)]);add(merge(q),m);}
  /* the airline's own seat cloth, headrest covers, curtains and bulkhead picture. o: one of AL.LIVERIES */
  let paintJobs=[];
  api.setLivery=o=>{ const pf=o.name==='Puffin',re=(t,f)=>()=>{const c=t.image.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;f(c,t.image.width,t.image.height);t.needsUpdate=true;}, x=INSIDE[o.name]||{f:L.deep,l:L.pale,c:L.hot};
    paintJobs=[re(fab,drawFab(x.f,x.l)),re(coverT,pf?drawCover:(c,W,H)=>{c.fillStyle=x.w||'#fbf7ec';c.fillRect(0,0,W,H);c.fillStyle=x.c;c.fillRect(0,H-20,W,8);c.setTransform(-.42,0,0,.42,128+63,70-63);c.beginPath();c.arc(150,150,150,0,7);c.fillStyle=x.f;c.fill();c.lineCap='butt';o.badge(c,150);c.setTransform(1,0,0,1,0,0);}),
      re(art,pf?drawArt:(c,W,H)=>{c.setTransform(W/384,0,0,H/384,-190*W/384,0);c.lineCap='butt';o.fin(c,640,384);c.setTransform(1,0,0,1,0,0);}),
      ()=>{curtM.color.set(pf?'#a9441a':x.c);cartD.color.set(x.f);teal.color.set(x.f);hot.color.set(x.c);}]; };
  /* which blocks of seats are in view, and how close. cut: the half at x > 0 is cut away */
  {const fr=new T.Frustum(),pm=new T.Matrix4(),im=new T.Matrix4(),sp=new T.Sphere(new T.Vector3(),1.15),e=new T.Vector3();
   api.lodStep=(cam,inside,cut)=>{ if(!det.visible)return; AL.cabCut=cut; im.copy(g.matrixWorld);pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(im);fr.setFromProjectionMatrix(pm);e.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(im.invert()); const z=Math.tan(cam.fov*D/2)/.65; let ky=cut?'c':'';
    for(let u=0;u<NR*2;u++){ sp.center.set(u&1?1.05:-1.05,FLOOR+1,AL.rowS((u>>1)+1)-S0-.1); const v=cut&&u&1||!fr.intersectsSphere(sp)?0:sp.center.distanceTo(e)*z<(inside?2.9:2.2)?1:2; LEV[u]=v;ky+=v; }
    const ch=ky!==levKey;levKey=ky;for(const l of LODS)l.step(ch); };}
  api.update=(dt,S)=>{if(paintJobs.length)paintJobs.shift()();api.shadeStep(dt);api.seatStep(dt);api.binStep(dt);api.cartStep(dt);api.lavStep(dt);api.jumpStep(dt);
    AL.IU.uAcInv.value.copy(g.matrixWorld).invert();AL.IU.uDay.value.set('#d8e8ff').multiplyScalar(1-S.night*.93);AL.IU.uCove.value.set(S.cabin===2?'#ff9d6b':'#fff1dc').multiplyScalar(S.cabin===2?.62:S.cabin?1:.12);
    led.color.set(S.cabin===2?'#ff9a5c':S.cabin?'#fff6e6':'#4a5054');api.sign.color.setScalar(S.seatbelt?1:.18);};
  return api;
};
}
