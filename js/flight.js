/* Choreography: gate, pushback, engine start, taxi, take-off, climb, approach, landing.
   Order of events follows the usual A320 flow; times are compressed. */
{
const T=THREE,S=AL.S,{lerp,clamp,smooth,toward}=AL,D=Math.PI/180,KT=1.9438,FT=3.2808;
const RZ=AL.L.rwL.z,RX=-205,TD=170;                 // runway centreline, line-up point, touchdown aim point
const CONF=[[0,0],[10,18],[15,22],[20,22],[35,27]]; // flap, slat for lever 0, 1(+F), 2, 3, FULL
AL.STEPS=[['gate','At the gate'],['push','Pushback'],['start','Engine start'],['taxi','Taxi'],['takeoff','Take-off'],['climb','Climb'],['approach','Approach'],['landing','Landing']];
AL.buildFlight=({root,jetway,tug,gse,ex,say,fade,onPhase,puff})=>{
  const F={ph:'gate',t:0,auto:false,busy:false,x:0,z:0,yaw:0,h:0,v:0,gam:0,speed:1,paused:false,tugOn:false,jet:1,jetT:1,steer:0};
  const tg={n1:[0,0]}; let marks={}; const once=(k,f)=>{if(!marks[k]){marks[k]=1;f();}};
  const after=(t,k,f)=>{if(F.t>=t)once(k,f);};
  const idle=[19.5,19.5];
  const setThr=v=>{S.thr[0]=S.thr[1]=v;};
  const lights=o=>Object.assign(S,o);
  const engRun=on=>{for(let i=0;i<2;i++){S.engMaster[i]=on;st[i]=on?99:-1;S.n1[i]=on?19.5:0;S.n2[i]=on?58.5:0;S.egt[i]=on?395:15;S.ff[i]=on?290:0;}};
  const st=[-1,-1]; // seconds since master on
  F.eng=st; F.startEngine=i=>{if(st[i]<0){st[i]=0;S.engMaster[i]=1;}}; F.stopEngine=i=>{st[i]=-1;S.engMaster[i]=0;};
  const config=(f,now)=>{S.flapLever=f;if(now){S.flap=CONF[f][0];S.slat=CONF[f][1];}};
  const place=(x,z,yaw,h=0,v=0)=>{Object.assign(F,{x,z,yaw,h,v,gam:0,steer:0});S.pitch=S.roll=S.stickX=S.stickY=S.rudder=0;S.strut=h>1?.32:0;};
  const closeDoors=now=>ex.doors.forEach(d=>{d.target=0;if(now){d.open=0;d.apply();}});
  const PX=35,PZ=75,R=35;

  /* preset(name): put everything where it would be at the start of that step */
  const preset={
    gate(){place(0,0,0);engRun(0);config(0,1);setThr(0);lights({gear:1,gearLever:1,spoiler:0,spoilerArmed:0,parkBrake:1,beacon:0,strobe:0,landing:0,taxi:0,nav:1,engMode:0,apu:0,apuBleed:0,seatbelt:0,rev:[0,0]});F.jetT=1;F.tugOn=false;},
    push(){preset.gate();F.jet=F.jetT=0;closeDoors(1);lights({apu:1,apuBleed:1,beacon:1,seatbelt:1});F.tugOn=true;},
    start(){preset.push();place(PX,PZ,Math.PI/2);},
    taxi(){preset.start();engRun(1);F.tugOn=false;lights({apuBleed:0,apu:0,spoilerArmed:1,parkBrake:0,taxi:1});config(1,1);},
    takeoff(){preset.taxi();place(RX-34,RZ,-Math.PI/2,0,7);lights({strobe:1,landing:1});},
    climb(){preset.takeoff();place(900,RZ,-Math.PI/2,60,82);setThr(.7);S.n1=[87,87];S.pitch=15;F.gam=9;lights({gearLever:0,gear:0,spoilerArmed:0});},
    cruise(){preset.climb();place(-6000,RZ,-Math.PI/2,1900,112);S.n1=[72,72];setThr(.45);S.pitch=2.4;F.gam=0;config(0,1);lights({landing:0,taxi:0,seatbelt:0});},
    approach(){preset.climb();place(TD-2450,RZ,-Math.PI/2,2450*Math.tan(3*D)+.4,76);setThr(.25);S.n1=[46,46];S.pitch=4;F.gam=-3;config(2,1);lights({landing:1,strobe:1,taxi:1,spoilerArmed:0,seatbelt:1});},
    landing(){preset.approach();place(TD-560,RZ,-Math.PI/2,560*Math.tan(3*D)+.4,70);S.pitch=2.6;config(4,1);lights({gear:1,gearLever:1,spoilerArmed:1});}
  };
  let cruiseN=null;
  const step={
    gate(){},
    push(dt){
      if(F.pre){ /* leaving the gate */
        once('d',()=>{closeDoors();lights({seatbelt:1});say('Doors closed and armed','The crew arms the slides. The purser reports the cabin secure.');AL.play('chime');});
        after(1.6,'j',()=>{F.jetT=0;lights({apu:1});say('Jet bridge away','The bridge pulls back. The APU in the tail is already running, for power and air.');});
        after(4.4,'b',()=>{lights({beacon:1,apuBleed:1});F.tugOn=true;say('Beacon on','The red anti-collision light warns the ramp that the aircraft is about to move.');});
        if(F.t>6.4){F.pre=false;F.t=0;marks={};F.d=0;}
        return;
      }
      once('p',()=>{S.parkBrake=0;say('Pushback','Parking brake released. The tug steers through the nose wheel.');AL.play('latch');F.d=F.d||0;});
      const L1=PZ-R, L=L1+R*Math.PI/2, rem=L-F.d; F.v=toward(F.v,rem<13?Math.max(.35,rem*.42):6.2,dt*1.5); F.d=Math.min(L,F.d+F.v*dt);
      const a=clamp((F.d-L1)/R,0,Math.PI/2); if(F.d<L1){F.x=0;F.z=F.d;}else{F.x=R-R*Math.cos(a);F.z=L1+R*Math.sin(a);} F.yaw=a;
      F.steer=toward(F.steer,F.d>L1-6&&rem>4?20*D:0,dt*.35); S.wheelDir=-1;
      after(9,'n',()=>say('Tail swings east','The tug puts the nose toward the runway end.'));
      if(rem<.05){F.v=0;S.parkBrake=1;S.wheelDir=1;return 'start';}
    },
    start(dt){
      after(.2,'m',()=>{S.engMode=1;S.parkBrake=1;say('Mode selector to IGN/START','Parking brake set. APU bleed air is ready to spin the starters.');});
      after(1.8,'1',()=>{F.startEngine(0);say('Engine 1 master on','Start valve opens. The core (N2) turns first and the fan follows.');});
      if(st[0]>2.6)once('1f',()=>say('Fuel and ignition','Fuel flows at about 22% N2. Exhaust temperature climbs as it lights off.'));
      if(st[0]>8.4)once('2',()=>{F.startEngine(1);say('Engine 1 stable, engine 2 master on','Idle is about 19% N1, 58% N2.');});
      if(st[1]>8.6)once('as',()=>{S.engMode=0;S.apuBleed=0;say('After start','Mode selector to NORM, APU bleed off, ground spoilers armed, tug disconnects.');S.spoilerArmed=1;F.tugOn=false;F.t0=F.t;});
      if(marks.as&&F.t>F.t0+2)once('fl',()=>{S.flapLever=1;S.apu=0;say('Flaps 1','Slats move to 18° and flaps to 10° for take-off.');});
      if(marks.fl&&F.t>F.t0+3.6){ /* flight control check */
        const q=F.t-F.t0-3.6;once('fc',()=>say('Flight control check','Full and free: ailerons, elevators, rudder.'));
        S.stickX=q<2?Math.sin(q*Math.PI):0;S.stickY=q>2&&q<4?Math.sin((q-2)*Math.PI):0;S.rudder=q>4&&q<6?Math.sin((q-4)*Math.PI):0;
        if(q>6.2){S.stickX=S.stickY=S.rudder=0;return 'taxi';}
      }
    },
    taxi(dt){
      once('t',()=>{S.parkBrake=0;S.taxi=1;setThr(.12);say('Taxi','Brakes off, a touch of thrust, nose light on.');});
      after(2.4,'i',()=>setThr(.03));
      F.v=toward(F.v,9,dt*1.9);F.x=Math.max(-188,F.x-F.v*dt);
      if(F.t>6.2&&!F.busy){F.busy=true;fade(()=>{F.busy=false;F.go('takeoff',F.auto,true);});}
    },
    takeoff(dt){
      const v=F.v*KT;
      if(!marks.set){F.v=F.x<RX-12?F.v:toward(F.v,0,dt*2.2);F.x+=F.v*dt;once('l',()=>say('Lined up, runway 09','Strobes and landing lights on. Cabin crew are seated.'));if(F.v<.05&&F.t>2.4)once('set',()=>{F.t1=F.t;S.parkBrake=0;setThr(.32);say('50% N1, stabilise','Both engines pause at half fan speed so they spool up evenly.');});return;}
      const q=F.t-F.t1; if(q>2.6)once('flx',()=>{setThr(.7);say('Thrust levers to FLEX','Take-off thrust set. Fan speed goes through 85% N1.');});
      const th=(S.n1[0]+S.n1[1])/200, a=Math.max(0,(th-.3)/.57)*4.0*(1-F.v/330)-(F.h>1?.9+F.gam*.13:0); F.v+=Math.max(-.5,a)*dt; F.x+=F.v*Math.cos(F.gam*D)*dt;
      if(v>100)once('100',()=>say('100 knots','Airspeed cross-check. From here they stop only for something serious.'));
      if(v>138)once('v1',()=>{say('V1','Too fast to stop. They are going.');});
      if(v>143)once('vr',()=>{say('Rotate','Nose up at about 3° a second, towards 15°.');});
      if(marks.vr){S.stickY=S.pitch<11?.55:toward(S.stickY,.05,dt);S.pitch=toward(S.pitch,15,dt*3.1*smooth(0,1.2,F.v*KT-143+.4)*(S.pitch>12?.5:1));}
      if(S.pitch>8.2||F.h>0){F.gam=toward(F.gam,clamp((S.pitch-6.2)*1.02,0,9.2),dt*2.1);F.h+=F.v*Math.sin(F.gam*D)*dt;once('lo',()=>{F.h=.02;});S.strut=toward(S.strut||0,.32,dt*.5);}
      if(F.h>9)once('gu',()=>{S.gearLever=0;say('Positive climb, gear up','Doors open, wheels fold in, doors close.');AL.play('gear');});
      S.roll=F.h>4?Math.sin(F.t*.9)*1.1:0; S.stickX=F.h>4?Math.sin(F.t*.9+1)*.12:0;
      if(F.h>70)return 'climb';
    },
    climb(dt){
      F.v+=(clamp((S.n1[0]-60)/30,0,1)*2.1-Math.sin(F.gam*D)*7.2+(marks.ac?1.7:0))*dt; F.v=clamp(F.v,70,118); F.x+=F.v*Math.cos(F.gam*D)*dt; F.h+=F.v*Math.sin(F.gam*D)*dt;
      S.roll=Math.sin(F.t*.7)*1.6;S.stickX=Math.sin(F.t*.7+1)*.14;
      S.pitch=toward(S.pitch,marks.ac?9:14.5,dt*1.4);F.gam=toward(F.gam,marks.ac?5.5:9.6,dt*1.2);
      if(F.h>140)once('clb',()=>{setThr(.45);S.spoilerArmed=0;say('Thrust reduction','Levers back to the climb detent. The engines settle.');});
      if(F.h>185)once('ac',()=>say('Accelerate','Nose lowers a little to build speed so the flaps can come in.'));
      if(marks.ac&&F.v*KT>194)once('f0',()=>{S.flapLever=0;S.landing=0;S.taxi=0;say('Flaps up','Flaps slide back in, then the slats. The wing is clean.');});
      if(marks.f0){if(S.flap===0&&S.slat===0)once('cl',()=>{S.seatbelt=0;AL.play('chime');say('Clean and climbing','Seat belt sign off.');F.t2=F.t;});}
      if(marks.cl&&F.t>F.t2+4.5&&!F.busy){F.busy=true;fade(()=>{F.busy=false;F.go('approach',F.auto,true);});}
    },
    /* level flight for as long as a game needs it. F.bump 0..1 shakes the aircraft */
    cruise(dt){F.v=112;F.x+=F.v*dt;if(F.x>9000)F.x-=15000;const b=F.bump||0;S.roll=Math.sin(F.t*.5)*1.4+(Math.sin(F.t*5.1)+Math.sin(F.t*7.7))*1.1*b;S.pitch=2.4+Math.sin(F.t*.4)*.2+Math.sin(F.t*6.3)*.8*b;F.h=1900+Math.sin(F.t*8.3)*.12*b+Math.sin(F.t*1.7)*1.5*b;S.stickX=Math.sin(F.t*.5+1)*.1;},
    approach(dt){
      glide(dt,72.5);
      once('a',()=>{S.seatbelt=1;AL.play('chime');say('On the glide path','Three degrees down to runway 09, flaps already at 2.');});
      after(2.5,'g',()=>{S.gearLever=1;say('Gear down','Doors open, wheels drop and lock: three greens.');AL.play('gear');});
      after(7.2,'3',()=>{S.flapLever=3;S.spoilerArmed=1;say('Flaps 3','Flaps to 20°. Ground spoilers armed.');});
      after(10.3,'4',()=>{S.flapLever=4;say('Flaps full','Flaps 35°, slats 27°: the slowest, highest-lift shape.');});
      after(15.5,'st',()=>say('Stabilised','Speed about 138 knots, thrust steady, runway in sight.'));
      if(F.x>TD-560)return 'landing';
    },
    landing(dt){
      const wheels=F.h-(S.strut||0),ra=wheels*FT;
      if(!marks.td){
        if(ra>32)glide(dt,70); else {once('fl',()=>say('Flare','At about 30 feet the nose comes up to soften the descent.'));
          S.pitch=toward(S.pitch,5.8,dt*1.7);S.stickY=.35;F.gam=toward(F.gam,-.8,dt*(F.gam<-1.7?1.05:.4));if(ra<20)once('rt',()=>{setThr(0);say('Retard','Thrust levers to idle.');});
          F.v=toward(F.v,66,dt*.9);F.x+=F.v*dt;F.h+=F.v*Math.sin(F.gam*D)*dt;S.roll=toward(S.roll,0,dt*2);}
        if(wheels<=0){once('td',()=>{F.h=S.strut;F.sink=F.v*Math.sin(F.gam*D);AL.play('touchdown');puff('tyre');say('Touchdown','Main wheels first.');F.t3=F.t;S.stickY=.1;});}
        return;
      }
      const q=F.t-F.t3; S.strut=toward(S.strut,q<.5?-.07:0,dt*1.1);F.h=S.strut;S.roll=0;
      if(q>.25)once('sp',()=>{S.spoilerT=1;say('Ground spoilers','Panels pop up to kill lift and put weight on the wheels.');});
      if(q>1.1)once('rv',()=>{S.revT=1;setThr(.35);say('Reverse thrust','Engine sleeves slide back and turn the fan air forward.');});
      S.pitch=q>.9?toward(S.pitch,0,dt*(S.pitch<1?1.1:2.0)):S.pitch; if(S.pitch===0)once('nd',()=>{AL.play('gear');say('Nose wheel down','Autobrake takes over.');});
      const v=F.v*KT; F.v=Math.max(0,F.v-dt*(q<1.2?1.2:3.7)); if(v<26)F.v+=dt*1.4; F.x+=F.v*dt;
      if(v<70)once('70',()=>{setThr(0);S.revT=0;say('70 knots','Reversers to idle, then stowed.');});
      if(v<18)once('cu',()=>{S.spoilerT=0;S.spoilerArmed=0;S.flapLever=0;S.strobe=0;S.landing=0;say('Vacate the runway','Spoilers down, flaps up.');});
      if(v<.4){F.v=0;S.parkBrake=1;return 'end';}
    }
  };
  const glide=(dt,vt)=>{F.v=toward(F.v,vt,dt*.55);F.x+=F.v*Math.cos(3*D)*dt;const want=(TD+38-F.x)*Math.tan(3*D)+.32;F.h=lerp(F.h,want,Math.min(1,dt*1.2))+0;F.gam=-3;
    S.roll=Math.sin(F.t*.8)*1.5*clamp(F.h/60);S.stickX=Math.sin(F.t*.8+1.2)*.2*clamp(F.h/40);S.stickY=Math.sin(F.t*1.3)*.08;const pt=S.flap>30?2.6:S.flap>18?3.2:4.2;S.pitch=toward(S.pitch,pt+Math.sin(F.t*.9)*.15,dt*.8);setThr(S.gear>.5&&S.flap>25?.27:.17);S.strut=.32;};

  /* start a step. keep: carry on from the current state instead of jumping to the preset */
  F.go=(id,auto,jump)=>{
    const prev=F.ph; F.auto=auto; F.t=0; marks={}; S.spoilerT=S.revT=0; F.hold=false; F.d=0; F.pre=false;
    const flow={push:'gate',start:'push',taxi:'start',takeoff:'',climb:'takeoff',landing:'approach'};
    const cont=!jump&&F.done===flow[id]&&flow[id]!==''&&(id!=='push'||prev==='gate');
    if(!cont){preset[id]();if(id==='push'){preset.gate();}}
    if(id==='push')F.pre=true;
    F.ext=null;F.ph=id;F.done=null;if(id==='gate'){F.done='gate';F.hold=true;}
    if(!cont)onPhase(id,true);else onPhase(id,false);
    apply(0);
  };
  const apply=dt=>{
    root.position.set(F.x,F.h,F.z);root.rotation.set(S.pitch*D,F.yaw,-S.roll*D);S.steer=F.steer;
    S.hdg=((-F.yaw/D)%360+360)%360;S.gs=F.v*KT*Math.cos(F.gam*D);S.ias=F.v*KT<1?0:F.v*KT;S.ra=Math.max(0,(F.h-(S.strut||0))*FT);if(S.ra<.4)S.ra=0;S.alt=F.h*FT+12;S.vs=F.h>.5?F.v*Math.sin(F.gam*D)*FT*60:0;S.phase=F.ph;S.elapsed+=dt;
  };
  const systems=(dt,idle)=>{ if(F.ext){S.spoilerT=F.ext.sp;S.revT=F.ext.rev;}
    const [f,s]=CONF[S.flapLever]; S.flap=toward(S.flap,f,dt*4.2);S.slat=toward(S.slat,s,dt*(S.flap>f+.1&&f===0?0:5));
    S.gear=toward(S.gear,S.gearLever,dt/5.2);S.spoiler=toward(S.spoiler,S.spoilerT||S.spoilerManual||0,dt*1.7);for(let i=0;i<2;i++)S.rev[i]=toward(S.rev[i],S.revT||S.revManual||0,dt*1.1);
    for(let i=0;i<2;i++){
      if(st[i]>=0&&!S.engMaster[i])st[i]=-1; if(st[i]<0&&S.engMaster[i])st[i]=0;
      if(st[i]<0){S.n1[i]=Math.max(0,S.n1[i]*Math.exp(-dt*.35)-dt*.7);S.n2[i]=Math.max(0,S.n2[i]*Math.exp(-dt*.4)-dt*1.2);S.egt[i]=lerp(S.egt[i],15,1-Math.exp(-dt*.12));S.ff[i]=0;continue;}
      const was=st[i];st[i]+=dt;const t=st[i];
      if(t<8.4){S.n2[i]=lerp(0,58.5,Math.pow(clamp(t/8.2),1.15));S.n1[i]=19.5*smooth(1.6,8.3,t);S.ff[i]=t>2.6?lerp(180,290,smooth(2.6,8,t)):0;S.egt[i]=t<2.9?lerp(15,40,t/2.9):t<6?lerp(40,560,smooth(2.9,6,t)):lerp(560,395,smooth(6,8.4,t));if(was<2.9&&t>=2.9)puff('start',i);}
      else{const k=S.thr[i],n=k<.02?19.5:k<.12?lerp(19.5,26,k/.12):k<.45?lerp(26,81,Math.pow((k-.12)/.33,.8)):k<.7?lerp(81,87,(k-.45)/.25):lerp(87,94,(k-.7)/.3);
        const d=n-S.n1[i],rate=d>0?(6+S.n1[i]*.34):(8+S.n1[i]*.22);S.n1[i]+=clamp(d*1.6,-rate,rate)*dt;const u=clamp((S.n1[i]-19.5)/70);S.n2[i]=lerp(58.5,96,Math.pow(u,.6));S.egt[i]=lerp(S.egt[i],lerp(395,830,u),1-Math.exp(-dt*.9));S.ff[i]=lerp(290,4300,Math.pow(u,1.35));}
    }
    if(idle){if(tug)tug.group.visible=false;return;}
    F.jet=toward(F.jet,F.jetT,dt*.22);jetway&&jetway.set(F.jet);if(gse)gse.visible=F.ph==='gate'||(F.ph==='push'&&F.pre&&F.t<4.2);
    if(tug){const w=root.localToWorld(new T.Vector3(0,0,-12.64));F.tugAway=F.tugOn?0:Math.min(60,(F.tugAway||0)+dt*(2+(F.tugAway||0)*.5));const a=F.yaw+F.steer*1.0;tug.group.visible=(F.ph==='gate'||F.ph==='push'||F.ph==='start'||F.ph==='taxi')&&F.tugAway<55;
      if(F.ph==='gate'){tug.group.position.set(9,0,-25);tug.group.rotation.y=-1.45;tug.setBar(true);}else if(F.ph==='push'&&!F.tugOn){const k=smooth(1.6,4.4,F.t);tug.group.position.set(lerp(9,0,k),0,lerp(-25,-12.64,k));tug.group.rotation.y=lerp(-1.45,0,k);F.tugAway=0;}
      else{const away=F.tugAway;const yaw=a+Math.min(1.25,away*.09);const fx=-Math.sin(yaw),fz=-Math.cos(yaw);tug.group.position.set(w.x+fx*away,0,w.z+fz*away);tug.group.rotation.y=yaw;}
      tug.setSteer&&tug.setSteer(-F.steer*.6);}
  };
  F.update=dt0=>{
    const dt=F.paused?0:Math.min(.1,dt0)*F.speed;const n=Math.max(1,Math.ceil(dt/.034));
    for(let i=0;i<n;i++){const d=dt/n;F.t+=d;
      const nx=F.hold?null:step[F.ph](d);
      if(nx){F.done=F.ph;
        if(nx==='end'){F.hold=true;onPhase('end',false);say('Arrived','That is the whole flight. Send it back to the gate and go again.');}
        else if(F.auto||F.ph==='takeoff'||F.ph==='approach'){F.ph=nx;F.t=0;F.d=0;marks={};F.done=null;onPhase(nx,false);}
        else{F.hold=true;onPhase('hold',false,nx);}}
      systems(d);apply(d);}
    return dt;
  };
  F.idle=dt=>{systems(dt,true);S.elapsed+=dt;};
  F.preset=preset;F.apply=apply;F.has=k=>!!marks[k];
  return F;
};
}
