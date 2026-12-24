/* Synthesised sound. Nothing is loaded: noise buffers, oscillators and filters only.
   AL.buildAudio() -> {start(), setMuted(b), update(dt,S,cam), play(name)}; start() must come from a click. */
AL.buildAudio=()=>{
const TAU=Math.PI*2, clamp=AL.clamp, smooth=AL.smooth;
let ac=null, muted=false, master, world, outLP, cabin, ui, noiseW, noiseP, noiseB, layers=null, prevFlap=null, prevSlat=null, prevGear=null, hyd=0, gearN=0;

/* ---- building blocks ---- */
const gain=(v,to)=>{ const g=ac.createGain(); g.gain.value=v; if(to) g.connect(to); return g; };
const filt=(type,f,q,to)=>{ const b=ac.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q; if(to) b.connect(to); return b; };
/* loopable noise: the tail is crossfaded into the head so the seam is silent */
const noise=(sec,kind,seed)=>{ const n=sec*ac.sampleRate|0, x=ac.sampleRate*.25|0, r=AL.rng(seed), buf=ac.createBuffer(2,n,ac.sampleRate);
  for(let ch=0;ch<2;ch++){ const raw=new Float32Array(n+x); let b0=0,b1=0,b2=0,br=0; for(let i=0;i<n+x;i++){ const w=r()*2-1; if(kind==='white') raw[i]=w*.5; else if(kind==='pink'){ b0=.99765*b0+w*.0990460; b1=.963*b1+w*.2965164; b2=.57*b2+w*1.0526913; raw[i]=(b0+b1+b2+w*.1848)*.16; } else { br=(br+.02*w)/1.02; raw[i]=br*3.2; } }
    const d=buf.getChannelData(ch); for(let i=0;i<n;i++){ if(i<x){ const t=i/x; d[i]=raw[i]*Math.sqrt(t)+raw[n+i]*Math.sqrt(1-t); } else d[i]=raw[i]; } }
  return buf; };
const loop=(buf,to,rate=1)=>{ const s=ac.createBufferSource(); s.buffer=buf; s.loop=true; s.playbackRate.value=rate; s.connect(to); s.start(0,Math.random()*buf.duration*.8); return s; };
/* a soft-edged tone from a few harmonics */
const tone=(harm,f,to)=>{ const re=new Float32Array(harm.length+1),im=new Float32Array(harm.length+1); harm.forEach((h,i)=>im[i+1]=h); const o=ac.createOscillator(); o.setPeriodicWave(ac.createPeriodicWave(re,im)); o.frequency.value=f; o.connect(to); o.start(); return o; };
const set=(p,v,t=.08)=>p.setTargetAtTime(v,ac.currentTime,t);

const build=()=>{
  const comp=ac.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=5; comp.attack.value=.006; comp.release.value=.25; comp.connect(ac.destination);
  master=gain(0,comp); ui=gain(1.6,master);
  // everything outside passes one low-pass, which closes when the listener is inside
  outLP=filt('lowpass',16000,.4,master); world=gain(1,outLP); cabin=gain(1,master);
  noiseW=noise(3,'white',11); noiseP=noise(5,'pink',12); noiseB=noise(6,'brown',13);
  const L={eng:[]};
  for(let i=0;i<2;i++){ const pan=ac.createStereoPanner?ac.createStereoPanner():null, e={}; if(pan){ pan.pan.value=i?.32:-.32; pan.connect(world); } const out=gain(1,pan||world); e.out=out; e.pan=pan;
    e.n2g=gain(0,out); const nlp=filt('lowpass',3200,.5,e.n2g); e.n2=tone([1,.22,.08],80,nlp); e.n2bg=gain(.35,nlp); e.n2b=tone([1,.1],120,e.n2bg);          // core whine, two spools slightly apart
    e.fang=gain(0,out); const flp=filt('lowpass',1500,.4,e.fang); e.fan=tone([1,.4,.2,.1],60,flp);                                                             // fan blade tone
    e.buzz=gain(0,out); e.bzf=filt('bandpass',420,.7,e.buzz); e.bz=tone([.5,.9,.35,.8,.5,.3,.65,.28,.42,.2,.32,.14,.2],48,e.bzf);                             // buzz-saw at high fan speed
    e.rum=gain(0,out); e.rumf=filt('lowpass',150,.5,e.rum); loop(noiseB,e.rumf,.8+i*.07);                                                                     // low rumble
    e.jet=gain(0,out); e.jetf=filt('bandpass',500,.35,e.jet); loop(noiseP,e.jetf,.95+i*.08);                                                                  // jet roar
    e.hiss=gain(0,out); const hf=filt('highpass',1800,.4,e.hiss); e.hf=filt('lowpass',7000,.3,hf); loop(noiseW,e.hf,.9+i*.1);                                 // fan air
    e.star=gain(0,out); const sf=filt('bandpass',900,1.2,e.star); e.starf=sf; loop(noiseP,sf,1.2);                                                           // starter air valve
    e.rev=gain(0,out); e.revf=filt('bandpass',260,.5,e.rev); loop(noiseP,e.revf,.7+i*.06);                                                                    // reverser
    L.eng.push(e); }
  L.apu=gain(0,world); const af=filt('lowpass',2400,.5,L.apu); L.apuT=tone([1,.15,.1],420,gain(.24,af)); L.apuT2=tone([1],633,gain(.08,af)); L.apuN=filt('bandpass',700,.5,gain(.5,af)); loop(noiseP,L.apuN,1.1);
  L.wind=gain(0,master); L.windf=filt('bandpass',500,.3,L.wind); loop(noiseP,L.windf,.9);                      // airframe noise, heard inside and out
  L.windL=gain(0,master); loop(noiseB,filt('lowpass',220,.4,L.windL),.6);
  L.roll=gain(0,master); L.rollf=filt('lowpass',160,.7,L.roll); loop(noiseB,L.rollf,1.3); L.rollT=gain(0,L.roll); L.rollT.gain.value=0; L.joint=0;
  L.hyd=gain(0,master); const hl=filt('lowpass',900,.8,L.hyd); L.hydT=tone([1,.5,.3,.12],150,hl); L.hydN=gain(.25,hl); loop(noiseP,filt('bandpass',600,1,L.hydN),1);
  L.gear=gain(0,master); loop(noiseB,filt('lowpass',420,.5,L.gear),1.6);                                       // air over open gear bays
  L.pack=gain(0,cabin); loop(noiseP,filt('lowpass',1100,.4,filt('highpass',180,.4,L.pack)),.85);              // cabin air conditioning
  L.av=gain(0,cabin); loop(noiseP,filt('bandpass',900,.6,L.av),1); L.avT=gain(0,cabin); tone([1,.2],398,filt('lowpass',700,.5,L.avT));   // cockpit avionics fans
  L.air=gain(0,world); loop(noiseP,filt('bandpass',380,.3,L.air),.5);                                          // breeze on the apron
  layers=L;
};

/* ---- one-shots ---- */
const env=(g,t,a,peak,d)=>{ g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(peak,t+a); g.gain.setTargetAtTime(0,t+a,d/4); };
const ping=(f,t,peak,d,to=ui,harm=[1,.18,.06])=>{ const g=gain(0,to), re=new Float32Array(harm.length+1), im=new Float32Array(harm.length+1); harm.forEach((h,i)=>im[i+1]=h); const o=ac.createOscillator(); o.setPeriodicWave(ac.createPeriodicWave(re,im)); o.frequency.value=f; o.connect(g); env(g,t,.008,peak,d); o.start(t); o.stop(t+d*2.2+.05); return o; };
const burst=(type,f,q,t,a,peak,d,buf=noiseP,to=ui)=>{ const g=gain(0,to), b=filt(type,f,q,g), s=ac.createBufferSource(); s.buffer=buf; s.loop=true; s.connect(b); env(g,t,a,peak,d); s.start(t,Math.random()*2); s.stop(t+a+d*2.2+.05); return b; };
const thump=(f0,f1,t,peak,d)=>{ const g=gain(0,ui), o=ac.createOscillator(); o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+d*.7); o.connect(g); env(g,t,.006,peak,d); o.start(t); o.stop(t+d*2.2); };
const SFX={
  chime(t){ ping(587.3,t,.16,1.1); ping(466.2,t+.42,.16,1.5); },
  click(t){ burst('bandpass',2300,1.2,t,.002,.20,.03,noiseW); thump(210,120,t,.10,.05); },
  latch(t){ burst('bandpass',1500,1.4,t,.002,.26,.045,noiseW); thump(190,95,t,.2,.08); burst('bandpass',2100,1.6,t+.07,.002,.16,.035,noiseW); },
  door(t){ thump(120,60,t,.2,.16); burst('bandpass',900,1,t,.004,.18,.08); burst('lowpass',650,.6,t+.1,.35,.14,.7).frequency.linearRampToValueAtTime(320,t+1.1); thump(95,48,t+1.25,.2,.2); },
  bin(t){ burst('bandpass',1300,1.2,t,.003,.2,.05,noiseW); burst('bandpass',500,.7,t+.04,.12,.08,.3); thump(150,80,t+.34,.16,.1); },
  tray(t){ burst('bandpass',1700,1.4,t,.002,.18,.035,noiseW); thump(240,150,t+.13,.14,.07); burst('bandpass',800,1,t+.13,.003,.12,.05); },
  touchdown(t){ for(const o of [0,.09]){ const b=burst('bandpass',1500,2.2,t+o,.012,.24,.22,noiseP); b.frequency.setValueAtTime(1900,t+o); b.frequency.exponentialRampToValueAtTime(760,t+o+.3); } thump(74,34,t+.03,.55,.42); burst('lowpass',240,.6,t+.04,.02,.5,.5,noiseB); burst('bandpass',420,.8,t+.18,.02,.1,.4); },
  gear(t){ thump(105,46,t,.4,.28); burst('bandpass',520,.9,t,.004,.2,.12); thump(88,42,t+.55,.32,.3); burst('bandpass',700,1,t+.56,.004,.14,.1); },
};
SFX.step=t=>{ thump(120+Math.random()*30,60,t,.045,.06); burst('bandpass',1500+Math.random()*700,1,t,.002,.035,.03,noiseW); };
SFX.run=t=>{ thump(130+Math.random()*30,58,t,.09,.07); burst('bandpass',1300+Math.random()*700,.9,t,.002,.06,.04,noiseW); };
SFX.beep=t=>{ ping(1046,t,.12,.12); ping(1568,t+.11,.12,.22); };
SFX.buzz=t=>{ for(const o of [0,.22]){ burst('bandpass',190,3,t+o,.01,.3,.12); ping(1318,t+o*.7+.02,.035,.16); } };
SFX.pop=t=>{ ping(700,t,.09,.07); ping(1050,t+.05,.09,.1); };
SFX.coin=t=>{ ping(1318,t,.07,.09); ping(1760,t+.07,.08,.25); };
SFX.zip=t=>{ burst('bandpass',2600,2,t,.12,.09,.16,noiseW).frequency.linearRampToValueAtTime(4200,t+.28); };
SFX.ding=t=>{ ping(880,t,.1,.5); ping(660,t+.28,.1,.8); };
SFX.tada=t=>{ [523,659,784,1046].forEach((f,i)=>ping(f,t+i*.11,.1,.5,ui,[1,.3,.1])); ping(1318,t+.5,.08,1.4); };
let crowdG=null; const ambience=v=>{ if(!ac||!layers) return; if(!crowdG){ crowdG=gain(0,master); loop(noiseP,filt('bandpass',420,.7,crowdG),.62); const b=gain(.4,crowdG); loop(noiseB,filt('bandpass',240,.6,b),1.7); } set(crowdG.gain,v,.8); };
const play=name=>{ if(!ac||muted||ac.state==='closed') return; const t=ac.currentTime+.01, s=String(name);
  if(s.startsWith('callout')){ const txt=s.slice(8), n=Math.min(3,Math.max(1,txt.split(/\s+/).length)), f=520+(txt.length*37)%180; for(let i=0;i<n;i++) ping(f*(i===n-1?1.12:1),t+i*.14,.07,.12,ui,[1,.1]); return; }
  (SFX[s]||SFX.click)(t); };

/* ---- continuous layers ---- */
const update=(dt,S,cam={})=>{
  if(!ac||!layers||ac.state!=='running') return; const L=layers, inn=!!cam.inside, ck=!!cam.cockpit, d=Math.max(0,cam.dist||0);
  const att=inn?1:1/(1+Math.pow(Math.max(0,d-8)/42,1.25)); set(world.gain,(inn?.62:1)*att,.15); set(outLP.frequency,inn?(ck?620:900):clamp(15000/(1+d/170),900,15000),.18);
  for(let i=0;i<2;i++){ const e=L.eng[i], n2=clamp(S.n2[i]/100,0,1.1), n1=clamp(S.n1[i]/100,0,1.1), hi=smooth(.55,.95,n1), run=smooth(.02,.12,n2);
    set(e.n2.frequency,90+n2*1650,.12); set(e.n2b.frequency,(90+n2*1650)*1.187,.12); set(e.n2g.gain,run*(.01+.037*smooth(.1,.55,n2))*(1-.45*hi)*(inn?.8:1));
    set(e.fan.frequency,30+n1*780,.12); set(e.fang.gain,smooth(.05,.3,n1)*(.022+.03*n1));
    set(e.bz.frequency,20+n1*62,.1); set(e.bzf.frequency,260+n1*380,.1); set(e.buzz.gain,smooth(.7,.95,n1)*(inn?.12:.085));
    set(e.rum.gain,run*.05+n1*.34+hi*.28); set(e.rumf.frequency,90+n1*170);
    set(e.jet.gain,Math.pow(n1,1.7)*.62); set(e.jetf.frequency,260+n1*620); set(e.hiss.gain,smooth(.08,.5,n1)*(.018+.035*n1));
    const st=S.engMaster[i]&&n2<.5?smooth(.0,.04,n2+.02)*(1-smooth(.4,.5,n2)):0; set(e.star.gain,st*.09,.25); set(e.starf.frequency,600+n2*1500);
    const rv=clamp(S.rev[i]); set(e.rev.gain,rv*n1*1.0); set(e.revf.frequency,200+n1*200); }
  const ap=clamp(S.apu); set(L.apu.gain,smooth(.02,1,ap)*.17*(1+.35*(S.apuBleed||0)),.3); set(L.apuT.frequency,120+ap*300,.2); set(L.apuT2.frequency,180+ap*453,.2);
  const v=clamp(S.ias/250,0,1.4), air=v*v; set(L.wind.gain,air*(inn?(ck?.36:.24):.09*att)); set(L.windf.frequency,280+v*(ck?760:460)); set(L.windL.gain,air*(inn?.32:.1*att));
  const gnd=S.ra<1?clamp(S.gs/140):0; set(L.roll.gain,Math.pow(gnd,.8)*(inn?.62:.3*att)); set(L.rollf.frequency,70+gnd*190);
  // pavement joints: quiet thuds whose rate follows the ground speed
  if(gnd>.03&&inn){ L.joint+=dt*S.gs*.514/7.5; if(L.joint>1){ L.joint%=1; if(S.gs<95){ const t=ac.currentTime+.005; thump(64,40,t,.05+gnd*.07,.09); thump(60,38,t+clamp(6.5/(S.gs*.514+.1),.05,.6),.03+gnd*.05,.08); } } }
  if(prevFlap===null){ prevFlap=S.flap; prevSlat=S.slat; prevGear=S.gear; }
  const fm=(Math.abs(S.flap-prevFlap)+Math.abs(S.slat-prevSlat))/Math.max(dt,.001), gm=Math.abs(S.gear-prevGear)/Math.max(dt,.001); prevFlap=S.flap; prevSlat=S.slat; prevGear=S.gear;
  hyd+=(((fm>.05&&fm<200)||(gm>.005&&gm<20)?1:0)-hyd)*Math.min(1,dt*5); gearN+=((S.ra>1?smooth(0,.4,S.gear):0)-gearN)*Math.min(1,dt*2);
  set(L.hyd.gain,hyd*(inn?(ck?.035:.075):.045*att)); set(L.hydT.frequency,118+hyd*74+(gm>.005?-22:0),.2); set(L.gear.gain,gearN*air*2.6*(inn?.36:.2*att));
  const packs=S.apuBleed>.3||S.n2[0]>50||S.n2[1]>50?1:.25; set(L.pack.gain,inn?(ck?.05:.085)*packs:0,.4); set(L.av.gain,inn&&ck?.035:0,.3); set(L.avT.gain,inn&&ck?.0035:0,.3);
  set(L.air.gain,inn?0:.022*(1-clamp(S.ra/600)),.4);
};
const start=()=>{ const C=window.AudioContext||window.webkitAudioContext; if(!C) return; if(!ac){ ac=new C(); build(); } if(ac.state==='suspended') ac.resume(); set(master.gain,muted?0:.8,.35); };
const setMuted=b=>{ muted=!!b; if(ac) set(master.gain,muted?0:.8,.06); };
document.addEventListener('visibilitychange',()=>{ if(!ac) return; if(document.hidden) set(master.gain,0,.05); else set(master.gain,muted?0:.8,.3); });
return {start,setMuted,update,play,ambience,get context(){return ac;}};
};
