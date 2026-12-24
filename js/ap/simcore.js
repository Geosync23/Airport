/* Airport simulation, part 1: engine. Headless (runs in Node). Everything that acts is a generator ("process"):
   it yields a number of seconds to wait, or yields WALK / UNTIL objects. A fixed 0.1 s step drives it all. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL, L=A.L, PI=Math.PI, TAU=2*PI;
const rngOf=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const DT=.1, CLK=12/60;                       // clock minutes per second of motion
const angd=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d;};
A.simCore=(opt={})=>{
  const R=rngOf(opt.seed||2024), rr=(a,b)=>a+(b-a)*R(), ri=n=>Math.floor(R()*n), pick=a=>a[Math.floor(R()*a.length)], chance=p=>R()<p;
  const PC=opt.cap||7200,BC=3600,F=n=>new Float32Array(n);
  const sim=A.sim={t:0,clock0:opt.clock0||6*60+10,clock:0,speed:1,alpha:0,acc:0,
    P:{cap:PC,n:0,on:new Uint8Array(PC),x:F(PC),y:F(PC),z:F(PC),px:F(PC),py:F(PC),pz:F(PC),yaw:F(PC),pyaw:F(PC),act:new Uint8Array(PC),spd:F(PC),role:new Uint8Array(PC),look:new Uint32Array(PC),bag:new Uint8Array(PC),lvl:new Uint8Array(PC)},
    B:{cap:BC,n:0,on:new Uint8Array(BC),x:F(BC),y:F(BC),z:F(BC),px:F(BC),py:F(BC),pz:F(BC),yaw:F(BC),look:new Uint32Array(BC),lvl:new Uint8Array(BC)},
    person:new Array(PC).fill(null), bagOf:new Array(BC).fill(null), veh:[], planes:[], trains:[], gates:[], flights:[], radio:[], events:[], beltOn:{colW:1,colE:1,dropW:1,dropE:1,edsW:1,edsE:1}, carOn:[0,0,0,0,0],
    lanes:L.lanes.map(()=>({open:1,alarm:0,q:null})), stats:{dep:0,arr:0,board:0,bags:0,sales:0,missed:0,onTime:0,late:0},
    /* SWITCHES FOR THE MANAGER GAME, all neutral. pace: time factors per kind of work. hold: nothing lands (in) or leaves (out). off: rail, tram, air0, air1, link closed. beltStop: the bag sorter stands still. bootT: when the present schedule began. sim.meter(kind,value,p) hears real measurements; sim.modeOf(way) and sim.wayOf(way) may change how somebody arrives or leaves */
    pace:{desk:1,sec:1,ramp:1,clean:1},hold:{in:0,out:0},off:{},beltStop:0,bootT:0,meter:null,modeOf:null,wayOf:null,nextPair:null};
  /* P and B are what the simulation thinks with (virtual coordinates, see L.FR). sim.P and sim.B are the real places, copied once per step, for everything that draws or looks */
  const P=sim.P,B=sim.B; sim.VP=P;sim.VB=B;
  sim.P={...P,x:F(PC),y:P.y,z:F(PC),px:F(PC),py:P.py,pz:F(PC),yaw:F(PC),pyaw:F(PC)}; sim.B={...B,x:F(BC),z:F(BC),px:F(BC),pz:F(BC),yaw:F(BC)};
  for(const [o,v] of [[sim.P,P],[sim.B,B]])Object.defineProperty(o,'n',{get:()=>v.n});
  const FR=L.FR,VB=L.VB; const isL=L.isLand,LD=L.D,lv=P.lvl; /* people outside the doors (level 3 and up) and vehicles there live in land-side coordinates, see L.LAND */
  const out=sim.landLvl=(x,z,l)=>l>=3&&x<1500&&z<-90&&isL(x,z);
  sim.toV=(x,z,l)=>l>=3&&x<1500&&out(x,z+LD,l)?z+LD:z;              // real z -> the z the simulation thinks with
  const place3=(v,o,n,hy)=>{ const vx=v.x,vz=v.z,pvx=v.px,pvz=v.pz,vy=v.yaw,ox=o.x,oz=o.z,opx=o.px,opz=o.pz,oy=o.yaw,on=v.on; for(let i=0;i<n;i++){ if(!on[i])continue; const a=vx[i]; if(a<1500){const b=vz[i],h=hy&&lv[i]>=3&&b<-90&&isL(a,b)?LD:0;ox[i]=a;oz[i]=b-h;opx[i]=pvx[i];opz[i]=pvz[i]-h;oy[i]=vy[i];if(hy)o.pyaw[i]=v.pyaw[i];} else { const k=Math.min(4,Math.round(a/VB)),f=FR[k],b=k*VB,s=f.s; ox[i]=f.ox+s*(a-b);oz[i]=f.oz+s*vz[i];opx[i]=f.ox+s*(pvx[i]-b);opz[i]=f.oz+s*pvz[i];const r=s<0?PI:0;oy[i]=vy[i]+r;if(hy)o.pyaw[i]=v.pyaw[i]+r;} } };
  const sync=sim.sync=()=>{place3(P,sim.P,PC,1);place3(B,sim.B,BC,0); for(const v of vehs){const o=v.out;if(o===v)continue;if(v.landV){o.x=v.x;o.px=v.px;o.z=L.landZ(v.x,v.z);o.pz=L.landZ(v.px,v.pz);o.yaw=v.yaw;o.pyaw=v.pyaw;continue;}const k=L.frAt(v.x).k,f=FR[k],b=k*VB,r=f.s<0?PI:0;o.x=f.ox+f.s*(v.x-b);o.z=f.oz+f.s*v.z;o.px=f.ox+f.s*(v.px-b);o.pz=f.oz+f.s*v.pz;o.yaw=v.yaw+r;o.pyaw=v.pyaw+r;}};
  let vehs=[]; const W0={};
  const freeP=[],freeB=[]; for(let i=PC;i--;)freeP.push(i); for(let i=BC;i--;)freeB.push(i);

  /* ---- processes ---- */
  const procs=new Set(); let cur; // cur: owner tag of the running process, inherited by whatever it starts
  const run=(gen,tag=cur)=>{const p={g:gen,wake:0,until:null,tag:tag===-1?undefined:tag};procs.add(p);return p;};
  const killTag=tag=>{for(const p of procs)if(p.tag===tag)procs.delete(p);for(const v of vehs)if(v.tag===tag&&!v.dead){if(v.bags)for(const b of v.bags)b.gone();rmVeh(v);}for(const b of sim.bagOf)if(b&&b.tag0===tag)b.gone();};
  const stop=p=>{p&&procs.delete(p);};
  const stepProc=o=>{ // o: {g,wake,until}. returns true when finished
    if(o.until){if(!o.until())return false;o.until=null;} else if(sim.t<o.wake)return false;
    const r=o.g.next(); if(r.done)return true; const v=r.value;
    if(typeof v==='number')o.wake=sim.t+v; else if(typeof v==='function')o.until=v; else o.wake=0; return false; };

  /* ---- people ---- */
  let pid=0;
  class Person{
    constructor(role,x,y,z,lvl){ const i=freeP.pop(); this.i=i; this.ok=i!==undefined; if(!this.ok)return; this.id=++pid; this.role=role; this.path=null; this.k=0; this.wake=0; this.until=null; this.g=null; this.v=role===0?rr(1.6,2.15):rr(1.6,1.9); this.log=[]; this.mood=90; this.ride=null; this.q=null; this.doing=''; this.name=this.age=this.child=this.ref=this.trip=this.need=this.spent=this.kind=this.fl=this.row=this.col=this.seatNo=this.grp=this.cls=this.from=this.to=this.title=this.car=this.bay=this.gi=this.seatR=this.seat=this.at=this.conn=this.done=this.keep=this.tramTo=this.tr=this.ok2=this.on2=this.qd=this.spot=this.bagB=this.bagIn=this.jobs=this.make=this.busy=this.solo=this.meet=this.meetAt=this.bye=this.f=this.dead=this.onGone=this.jumped=this.sat=this.lk=this.mine=undefined;
      P.on[i]=1;P.role[i]=role;P.look[i]=(R()*4294967295)>>>0;P.bag[i]=0;P.act[i]=0;P.spd[i]=0;P.yaw[i]=P.pyaw[i]=R()*TAU; this.put(x,y,z,lvl); P.px[i]=x;P.py[i]=y;P.pz[i]=z; sim.person[i]=this; P.n++; }
    get x(){return P.x[this.i];} get y(){return P.y[this.i];} get z(){return P.z[this.i];}
    put(x,y,z,lvl){const i=this.i;P.x[i]=x;P.y[i]=y;P.z[i]=z;if(lvl!==undefined)P.lvl[i]=lvl;return this;}
    jump(x,y,z,lvl,yaw){const i=this.i;this.put(x,y,z,lvl);P.px[i]=x;P.py[i]=y;P.pz[i]=z;if(yaw!==undefined)P.yaw[i]=P.pyaw[i]=yaw;return this;}
    face(y){P.yaw[this.i]=y;return this;}
    look(x,z){const dx=x-this.x,dz=z-this.z;P.yaw[this.i]=Math.atan2(-dx,-dz);return this;}
    act(a){P.act[this.i]=a;return this;}
    carry(b){P.bag[this.i]|=b;return this;} drop(b){P.bag[this.i]&=~b;return this;} has(b){return P.bag[this.i]&b;}
    say(t){this.doing=t;return this;}
    note(t){this.log.push([sim.clock,t]);this.doing=t;if(this.log.length>40)this.log.splice(1,1);return this;}
    /* same real place, new frame k */
    rebase(k){const i=this.i,a=L.world(P.x[i],P.z[i],W0),x=a.x,z=a.z,r=a.r,q=L.virt(k,x,z,W0),d=r-(L.FR[k].s<0?PI:0);P.x[i]=P.px[i]=q.x;P.z[i]=P.pz[i]=q.z;P.yaw[i]+=d;P.pyaw[i]=P.yaw[i];return this;}
    get fr(){const x=P.x[this.i];return x<1500?0:Math.min(4,Math.round(x/VB));}
    gone(){if(!this.ok)return;const i=this.i;P.on[i]=0;P.n--;sim.person[i]=null;freeP.push(i);this.ok=false;this.dead=true;if(this.onGone)this.onGone();}
  }
  /* pts: [[x,y,z,lvl?],...]; the person walks there. use: yield* walk(p,pts,speedFactor) */
  function* walk(p,pts,f=1){ if(!pts.length)return; p.path=pts;p.k=0;p.f=f;P.act[p.i]=1; yield ()=>p.path===null; }
  const stepWalk=p=>{ const i=p.i; let d=p.v*(p.f||1)*DT; P.spd[i]=p.v*(p.f||1); let x=P.x[i],y=P.y[i],z=P.z[i];
    while(p.k<p.path.length){ const q=p.path[p.k]; let qz=q[2]; if(x<1500&&z<-90){ const l1=q[3]===undefined?P.lvl[i]:q[3],a=out(x,z,P.lvl[i]),b=out(q[0],q[2],l1); if(a!==b){ const h=b?LD:-LD; if(b&&!out(x,z+h,l1))qz-=LD; else { z+=h;P.z[i]=z;P.pz[i]+=h;P.lvl[i]=l1; } } } // through a door: same place, other coordinates
      const dx=q[0]-x,dy=q[1]-y,dz=qz-z,l=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(l>1e-4&&(dx*dx+dz*dz)>1e-6){const w=Math.atan2(-dx,-dz);P.yaw[i]+=angd(P.yaw[i],w)*.45;}
      if(l>d){x+=dx/l*d;y+=dy/l*d;z+=dz/l*d;P.x[i]=x;P.y[i]=y;P.z[i]=z;return;}
      d-=l;x=q[0];y=q[1];z=qz;if(qz!==q[2]){z+=LD;P.pz[i]+=LD;} if(q[3]!==undefined)P.lvl[i]=q[3];p.k++; }
    P.x[i]=x;P.y[i]=y;P.z[i]=z;p.path=null;P.act[i]=0;P.spd[i]=0; };

  /* ---- queues: people stand along a curve at(d) -> {x,z,yaw}; d = 0 is the front ---- */
  class Queue{ constructor(at,y,lvl,gap=.8){this.at=at;this.yy=y;this.lvl=lvl;this.gap=gap;this.a=[];this.inbound=0;}
    get n(){return this.a.length+this.inbound;}
    step(){ for(let k=0;k<this.a.length;k++){ const p=this.a[k],i=p.i,w=k*this.gap; if(p.qd>w+.02){const s=Math.min(p.qd-w,p.v*DT*(this.fast||1));p.qd-=s;const q=this.at(p.qd);P.x[i]=q.x;P.z[i]=q.z;P.yaw[i]+=angd(P.yaw[i],q.yaw)*.5;P.act[i]=1;P.spd[i]=s/DT;}
      else if(P.act[i]===1){P.act[i]=(p.id%5===0)?3:0;P.spd[i]=0;} } } }
  const queues=[]; const mkQueue=(...a)=>{const q=new Queue(...a);queues.push(q);return q;};
  function* join(p,q,pre){ q.inbound++;p.jq=q; const d0=(q.a.length+Math.max(0,q.inbound-1)*.4)*q.gap,w0=q.at(d0); yield* walk(p,(pre?pre(w0):[]).concat([[w0.x,q.yy,w0.z,q.lvl]])); q.inbound--;p.jq=null; p.qd=Math.max(d0,q.a.length*q.gap); q.a.push(p); p.q=q; }
  /* wait until at the front and `free()` says go */
  function* front(p,q,free){ yield ()=>q.a[0]===p&&p.qd<.45&&(!free||free()); q.a.shift(); p.q=null; }
  const leaveQ=p=>{if(p.q){const k=p.q.a.indexOf(p);if(k>=0)p.q.a.splice(k,1);p.q=null;}};

  /* ---- bags ---- */
  class Bag{ constructor(look,x,y,z,lvl){const i=freeB.pop();this.i=i;this.ok=i!==undefined;if(!this.ok)return;this.look=look;this.g=null;this.wake=0;this.until=null;this.path=null;this.ride=null;B.on[i]=1;B.look[i]=look;B.n++;sim.bagOf[i]=this;this.jump(x,y,z,lvl);B.yaw[i]=0;this.tag='';this.where='';}
    get x(){return B.x[this.i];} get y(){return B.y[this.i];} get z(){return B.z[this.i];}
    jump(x,y,z,lvl){const i=this.i;B.x[i]=B.px[i]=x;B.y[i]=B.py[i]=y;B.z[i]=B.pz[i]=z;if(lvl!==undefined)B.lvl[i]=lvl;return this;}
    put(x,y,z,lvl,yaw){const i=this.i;B.x[i]=x;B.y[i]=y;B.z[i]=z;if(lvl!==undefined)B.lvl[i]=lvl;if(yaw!==undefined)B.yaw[i]=yaw;}
    hide(){B.lvl[this.i]=9;} gone(){if(!this.ok)return;const i=this.i;B.on[i]=0;B.n--;sim.bagOf[i]=null;freeB.push(i);this.ok=false;this.dead=true;} }
  function* convey(b,pts,v=1.5,lvl){ if(lvl!==undefined)B.lvl[b.i]=lvl; b.path=pts;b.k=0;b.v=v; yield ()=>b.path===null; }
  const stepBag=b=>{const i=b.i;let d=b.v*DT,x=B.x[i],y=B.y[i],z=B.z[i];while(b.k<b.path.length){const q=b.path[b.k],dx=q[0]-x,dy=q[1]-y,dz=q[2]-z,l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l>1e-4&&dx*dx+dz*dz>1e-6)B.yaw[i]+=angd(B.yaw[i],Math.atan2(-dx,-dz))*.35;if(l>d){B.x[i]=x+dx/l*d;B.y[i]=y+dy/l*d;B.z[i]=z+dz/l*d;return;}d-=l;x=q[0];y=q[1];z=q[2];if(q[3]!==undefined)B.lvl[i]=q[3];b.k++;}B.x[i]=x;B.y[i]=y;B.z[i]=z;b.path=null;};

  /* ---- vehicles ---- */
  let vid=0;
  const mkVeh=(type,x,y,z,yaw,o={})=>{const v={id:++vid,type,x,y,z,yaw,pitch:0,px:x,py:y,pz:z,pyaw:yaw,on:1,look:(R()*4294967295)>>>0,a:0,run:0,load:0,brake:0,blue:0,lvl:3,v:0,vmax:0,rev:0,hold:null,acc:2.2,thru:0,path:null,trail:null,train:null,tag:cur,out:null,bags:null,home:null,open:0,ready:0,res:0,by:0,jam:0,zb:0,fares:0,inn:0,want:0,f0:0,dx:0,dz:0,dead:0,...o};
    /* on an island the thing that gets drawn is a shadow of v with its real position */
    if(x<1500&&z<-90&&isL(x,z)){v.landV=1;v.out=Object.create(v);v.out.x=v.out.px=x;v.out.z=v.out.pz=L.landZ(x,z);v.out.yaw=v.out.pyaw=yaw;v.out.me=v;}else if(x>1500||type==='bagtug'||type==='bagcart'){v.out=Object.create(v);const w=L.world(x,z,W0);v.out.x=v.out.px=w.x;v.out.z=v.out.pz=w.z;v.out.yaw=v.out.pyaw=yaw+w.r;v.out.me=v;}else v.out=v; vehs.push(v);sim.veh.push(v.out);return v;};
  const rmVeh=v=>{v.on=0;v.dead=1;};
  /* round the corners of a polyline [[x,y,z]..] */
  const round=(pts,r=4,n=5)=>{const o=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],c=pts[i+1],l1=Math.hypot(a[0]-b[0],a[2]-b[2]),l2=Math.hypot(c[0]-b[0],c[2]-b[2]),k=Math.min(r,l1*.48,l2*.48);if(k<.2){o.push(b);continue;}
      const A1=[b[0]+(a[0]-b[0])/l1*k,b[1]+(a[1]-b[1])/l1*k,b[2]+(a[2]-b[2])/l1*k],C1=[b[0]+(c[0]-b[0])/l2*k,b[1]+(c[1]-b[1])/l2*k,b[2]+(c[2]-b[2])/l2*k];
      for(let j=0;j<=n;j++){const t=j/n,u=1-t;o.push([u*u*A1[0]+2*u*t*b[0]+t*t*C1[0],u*u*A1[1]+2*u*t*b[1]+t*t*C1[1],u*u*A1[2]+2*u*t*b[2]+t*t*C1[2]]);}}o.push(pts[pts.length-1]);return o;};
  const measure=pts=>{const s=[0];for(let i=1;i<pts.length;i++)s.push(s[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]));return s;};
  const along=(o,s,out)=>{const S=o.S,p=o.pts;let k=o.k||0;while(k<S.length-2&&S[k+1]<s)k++;while(k>0&&S[k]>s)k--;o.k=k;const t=(s-S[k])/((S[k+1]-S[k])||1),a=p[k],b=p[k+1]||a;out.x=a[0]+(b[0]-a[0])*t;out.y=a[1]+(b[1]-a[1])*t;out.z=a[2]+(b[2]-a[2])*t;out.dx=b[0]-a[0];out.dy=b[1]-a[1];out.dz=b[2]-a[2];return out;};
  const Q0={},Y1=[];
  /* yield* drive(vehicle, points, {v,r,rev,go}): go() false = hold */
  function* drive(v,pts,o={}){ const q=round([[v.x,v.y,v.z],...pts],o.r===undefined?4:o.r); v.path={pts:q,S:measure(q),s:0,k:0};v.path.L=v.path.S[v.path.S.length-1];v.vmax=o.v||7;v.rev=o.rev?1:0;v.hold=o.hold||null;v.acc=o.acc||2.2;v.thru=o.thru||0; yield ()=>v.path===null; }
  /* somebody drives here by hand (sim.yieldTo: list of places in the world, v speed, still seconds standing): wait for them; if they just stand there, go round them. never through them */
  const passBy=(v,rem)=>{ const Yt=sim.yieldTo,o=v.out,Y=Yt.list||(Y1[0]=Yt,Y1),s=Math.sin(o.yaw),c=Math.cos(o.yaw),off=v.off||0,tail=v.train?3+3.55*v.train.length:4; let lo=99,hi=-99,f0=99,hit=0; for(let i=0;i<Y.length;i++){const dx=Y[i].x-o.x,dz=Y[i].z-o.z;if(dx*dx+dz*dz>560)continue;const f=-(dx*s+dz*c),q=dx*c-dz*s;if(f<-tail||f>18||Math.abs(q+off)>2.9)continue;if(q+off<lo)lo=q+off;if(q+off>hi)hi=q+off;if(f>-1&&Math.abs(q)<2.35){hit=1;if(f<f0)f0=f;}} if(lo>hi){v.yt=0;v.offT=0;v.side=0;return 99;} if(rem<9&&!v.side&&(v.yt||0)<4){if(hit)v.yt=(v.yt||0)+DT;return hit?Math.sqrt(Math.max(0,3*(f0-6.5))):99;}
    if(!hit)return v.side?2.6:99; if(!v.side){v.yt=(v.yt||0)+(Yt.v>.6||Yt.v<-.6?.2:Yt.wait===v?3:1)*DT;if(v.yt>2.4){const wz=q=>v.z-Math.sin(v.yaw)*(q-off),a=hi+2.65,b=lo-2.65,no=q=>Math.abs(q)>5.6||wz(q)<-35;const A=no(a)?99:Math.abs(a),B=no(b)?99:Math.abs(b);if(A<99||B<99){v.side=A<=B?1:-1;v.offT=v.side>0?a:b;}}} else {const t=v.side>0?hi+2.65:lo-2.65;if(Math.abs(t)<6)v.offT=t;} return v.side?(f0<5.6?0:2.4):Math.sqrt(Math.max(0,3*(f0-7.5))); };
  const sidestep=v=>{ const t=v.offT||0,o0=v.off||0,r=Math.max(.7,v.v*.42)*DT,o1=o0+Math.max(-r,Math.min(r,t-o0)); v.off=Math.abs(o1)<.002&&!t?0:o1; const l=Math.hypot(Q0.dx,Q0.dz)||1,ux=Q0.dx/l,uz=Q0.dz/l; v.x-=uz*v.off;v.z+=ux*v.off; const w=Math.atan2(-Q0.dx,-Q0.dz)-Math.atan2((o1-o0)/DT,Math.max(1.4,v.v)); v.yaw+=angd(v.yaw,w)*Math.min(1,.18+v.v*.05); };
  const stepVeh=v=>{ const h=v.path; const rem=h.L-h.s; let want=v.thru?v.vmax:Math.min(v.vmax,Math.sqrt(2*v.acc*rem)+.25); if(v.hold){const g=v.hold(v,rem);if(g!==undefined&&g<want)want=g;} if(sim.yieldTo&&!v.rev&&v.y<1&&!v.landV){const w=passBy(v,rem);if(w<want)want=w;} v.brake=want<v.v-.05?1:0; v.v+=Math.max(-5*DT,Math.min(v.acc*DT,want-v.v)); if(v.v<0)v.v=0; h.s+=v.v*DT;
    if(h.s>=h.L-.02){const e=h.pts[h.pts.length-1];v.x=e[0];v.y=e[1];v.z=e[2];if(!v.thru)v.v=0;v.path=null;v.brake=v.thru?0:1;}
    else{along(h,h.s,Q0);v.x=Q0.x;v.y=Q0.y;v.z=Q0.z;if(v.off||v.offT){sidestep(v);}else if(Q0.dx*Q0.dx+Q0.dz*Q0.dz>1e-6){const w=Math.atan2(-Q0.dx,-Q0.dz)+(v.rev?PI:0);v.yaw+=angd(v.yaw,w)*Math.min(1,.18+v.v*.05);v.pitch=Math.atan2(Q0.dy,Math.hypot(Q0.dx,Q0.dz))*180/PI*(v.rev?-1:1);}}
    if(v.train)stepTrain(v); };
  /* trailers follow the tug's breadcrumb trail */
  const stepTrain=v=>{const T=v.trail; const n=T.length,l=T[n-1]; if(!l||Math.hypot(l[0]-v.x,l[1]-v.z)>.25){T.push([v.x,v.z]);if(T.length>120)T.shift();}
    let need=v.type==='bagtug'?3.3:4, k=T.length-1, ax=v.x,az=v.z; for(const c of v.train){ let d=need; while(k>=0){const q=T[k],l2=Math.hypot(q[0]-ax,q[1]-az); if(l2>=d||k===0){const t=l2>1e-6?Math.min(1,d/l2):0;const nx=ax+(q[0]-ax)*t,nz=az+(q[1]-az)*t;c.dx=ax-nx;c.dz=az-nz;c.x=nx;c.z=nz;c.y=v.y;ax=nx;az=nz;break;}d-=l2;ax=q[0];az=q[1];k--;} need=3.55; }
    let fx=v.x,fz=v.z;for(const c of v.train){const w=Math.atan2(-(fx-c.x),-(fz-c.z));c.yaw+=angd(c.yaw,w)*.5;fx=c.x;fz=c.z;} };
  const mkTrain=(x,z,yaw,n)=>{const t=mkVeh('bagtug',x,0,z,yaw);t.trail=[];const bx=Math.sin(yaw),bz=Math.cos(yaw);for(let i=60;i>=0;i--)t.trail.push([x+bx*i*.4,z+bz*i*.4]);t.train=[];for(let i=0;i<n;i++)t.train.push(mkVeh('bagcart',x+bx*(3.3+i*3.55),0,z+bz*(3.3+i*3.55),yaw,{bags:[]}));return t;};
  /* a train goes into one tunnel shed and comes out of another */
  const warpTrain=(t,x,z,yaw)=>{ const bx=Math.sin(yaw),bz=Math.cos(yaw); t.x=t.px=x;t.z=t.pz=z;t.yaw=t.pyaw=yaw;t.trail.length=0; for(let i=60;i>=0;i--)t.trail.push([x+bx*i*.4,z+bz*i*.4]); t.train.forEach((c,i)=>{c.x=c.px=x+bx*(3.3+i*3.55);c.z=c.pz=z+bz*(3.3+i*3.55);c.yaw=c.pyaw=yaw;for(const b of c.bags)b.jump(c.x,b.y,c.z);}); };
  const rmTrain=t=>{for(const c of t.train){for(const b of c.bags)b.gone();rmVeh(c);}rmVeh(t);};

  /* ---- radio ---- */
  const subs=[],busy={},wait=[]; let mid=0;
  sim.onRadio=f=>{subs.push(f);};
  /* prio 1 messages always go out; others are dropped when a frequency is congested */
  const tx=(freq,from,who,text,say,voice,prio=0)=>{const len=Math.max(1.8,(say||text).length/17),t=Math.max(sim.t,busy[freq]||0);if(t-sim.t>(prio?45:18))return false;busy[freq]=t+len+.5;wait.push({id:++mid,t,freq,from,who,text,say:say||text,voice:voice||0,len});return true;};
  const stepRadio=()=>{for(let i=0;i<wait.length;i++)if(wait[i].t<=sim.t){const m=wait.splice(i--,1)[0];m.clock=sim.clock;sim.radio.push(m);if(sim.radio.length>160)sim.radio.shift();for(const f of subs)f(m);}};

  const EV=(kind,text,o)=>{sim.events.push({t:sim.t,clock:sim.clock,kind,text,...o});if(sim.events.length>80)sim.events.shift();};

  /* ---- the step ---- */
  const hooks=[]; const Q1={};
  const step=()=>{
    P.px.set(P.x);P.py.set(P.y);P.pz.set(P.z);P.pyaw.set(P.yaw);B.px.set(B.x);B.py.set(B.y);B.pz.set(B.z);
    for(const v of vehs){v.px=v.x;v.py=v.y;v.pz=v.z;v.pyaw=v.yaw;} for(const v of sim.planes){v.px=v.x;v.py=v.y;v.pz=v.z;v.pyaw=v.yaw;v.ppitch=v.pitch;v.proll=v.roll;} for(const v of sim.trains){v.px=v.x;v.ps=v.s;}
    sim.t+=DT;sim.clock=(sim.clock0+sim.t*CLK)%1440;sim.tick=(sim.tick|0)+1;
    for(const o of procs){cur=o.tag;if(stepProc(o))procs.delete(o);} cur=undefined;
    for(const h of hooks)h(DT);
    for(const v of vehs)if(v.path&&!v.hand)stepVeh(v);
    if(sim.tick%50===0){let n=0;for(let i=0;i<vehs.length;i++)if(vehs[i].dead)n++;if(n){vehs=vehs.filter(v=>!v.dead);sim.veh=vehs.map(v=>v.out);}}
    for(const q of queues)if(q.a.length)q.step();
    const pe=sim.person; for(let i=0;i<PC;i++){const p=pe[i];if(!p)continue; if(p.path)stepWalk(p); if(p.path)continue; if(p.ride&&p.ride.o.pose){const r=p.ride,q=r.o.pose(r.ox);P.x[i]=q.x+Math.cos(q.h)*r.oz;P.y[i]=q.y;P.z[i]=q.z-Math.sin(q.h)*r.oz;P.yaw[i]=q.h+r.yw;}else if(p.ride){const r=p.ride;P.x[i]=r.o.x+r.ox;P.z[i]=(r.o.z||0)+r.oz;} if(p.g&&stepProc(p)){p.g=null;if(!p.keep)p.gone();}}
    const ba=sim.bagOf; for(let i=0;i<BC;i++){const b=ba[i];if(!b)continue; if(b.path){stepBag(b);if(b.path)continue;} if(b.ride){const o=b.ride.o,c=Math.cos(o.yaw),s=Math.sin(o.yaw),r=b.ride;B.x[i]=o.x+c*r.ox+s*r.oz;B.z[i]=o.z-s*r.ox+c*r.oz;B.y[i]=o.y+r.oy;B.yaw[i]=o.yaw+PI/2;} if(b.g&&stepProc(b)){b.g=null;if(!b.keep)b.gone();}}
    stepRadio(); sync();
  };
  sim.step=step;
  sim.update=dt=>{ if(!sim.speed){return;} sim.acc+=Math.min(.12,dt)*sim.speed; let n=0; while(sim.acc>=DT&&n<10){step();sim.acc-=DT;n++;} if(n>=10)sim.acc=0; sim.alpha=sim.acc/DT; };
  sim.skip=s=>{for(let k=Math.round(s/DT);k--;)step();};
  sim.hm=c=>{c=((c%1440)+1440)%1440;const m=Math.floor(c);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
  sim.clockAt=t=>(sim.clock0+t*CLK);
  sim.clock=sim.clock0;
  return {sim,P,B,R,rr,ri,pick,chance,Person,Bag,walk,join,front,leaveQ,mkQueue,convey,mkVeh,rmVeh,mkTrain,rmTrain,warpTrain,drive,round,measure,along,run,stop,tx,EV,hooks,angd,DT,CLK,stepTrain,killTag,procs};
};
}
