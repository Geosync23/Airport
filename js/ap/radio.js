/* Tower and ramp radio. AL.buildRadio(getAudioContext?) -> {setOn(b), tune(freq), freq, on, push(msg), setVolume(0..1), stop(), onSpeak(fn), state()}
   Speaks the messages of the tuned frequency with the browser's own voices; click, hiss and squelch tail come from WebAudio.
   setOn(true) must be called from a tap or click (iOS, Android). Without voices it murmurs like a distant radio instead.
   onSpeak(fn): fn(msg) when a message starts, fn(null) when it ends. push() is what sim.onRadio should be given. */
AL.buildRadio=(getAC)=>{
const syn=typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'?speechSynthesis:null;
let ac=null,out=null,hiss=null,hissG=null,noise=null,own=false,on=false,freq='twr',vol=.8,cur=null,q=[],subs=[],voices=[],gen=0,timer=0,keep=0,fails=0,spoke=false,dead=false;
const now=()=>performance.now()/1000, MAXQ=3, STALE=25;
/* ---- voices: they load late, and some systems never report any */
const load=()=>{ if(!syn) return; let l=[]; try{l=syn.getVoices()||[];}catch(e){} const en=l.filter(v=>/^en([-_]|$)/i.test(v.lang||'')); const bad=/(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe|junior|fred|ralph|kathy|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed|eloquence)/i;
  const a=en.filter(v=>!bad.test(v.name)); voices=(a.length?a:en).sort((x,y)=>(y.localService?1:0)-(x.localService?1:0)||(x.name<y.name?-1:1)); };
load(); if(syn){ try{ syn.addEventListener?syn.addEventListener('voiceschanged',load):(syn.onvoiceschanged=load); }catch(e){} }
/* ---- WebAudio side */
const audio=()=>{ if(ac) return ac; try{ ac=getAC&&getAC()||null; if(!ac){ const C=window.AudioContext||window.webkitAudioContext; if(!C) return null; ac=new C(); own=true; } }catch(e){ return ac=null; }
  out=ac.createGain(); out.gain.value=vol; out.connect(ac.destination); noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); const d=noise.getChannelData(0); let b=0; for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; b=b*.6+w*.4; d[i]=b+(Math.random()<.0004?(Math.random()*2-1)*1.6:0); }
  hiss=ac.createBufferSource(); hiss.buffer=noise; hiss.loop=true; const hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter(); hp.type='highpass';hp.frequency.value=480;lp.type='lowpass';lp.frequency.value=2900; hissG=ac.createGain();hissG.gain.value=0; hiss.connect(hp);hp.connect(lp);lp.connect(hissG);hissG.connect(out);hiss.start(); return ac; };
const wake=()=>{ if(ac&&ac.state!=='running'&&ac.resume) ac.resume().catch(()=>{}); };
const ramp=(p,v,t)=>{ const T=ac.currentTime; p.cancelScheduledValues(T); p.setTargetAtTime(v,T,t); };
const click=(up)=>{ if(!ac) return; const T=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(); o.type='square'; o.frequency.setValueAtTime(up?1900:900,T); o.frequency.exponentialRampToValueAtTime(up?500:260,T+.018); g.gain.setValueAtTime(.09,T); g.gain.exponentialRampToValueAtTime(.0008,T+.035); o.connect(g);g.connect(out);o.start(T);o.stop(T+.05); };
const tail=()=>{ if(!ac) return; const T=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(); s.buffer=noise; f.type='bandpass';f.frequency.value=1800;f.Q.value=.6; g.gain.setValueAtTime(.16,T); g.gain.setValueAtTime(.16,T+.09); g.gain.exponentialRampToValueAtTime(.0006,T+.17); s.connect(f);f.connect(g);g.connect(out); s.start(T,Math.random());s.stop(T+.2); };
/* unintelligible but speech-shaped: a buzzing source through two moving formants */
const babble=(m,done)=>{ const text=m.say||m.text||'', syl=Math.max(4,Math.min(70,Math.round(text.length/3.1))), v=m.voice|0; if(!ac||ac.state!=='running'){ timer=setTimeout(done,syl*145); return; } const T=ac.currentTime+.02,r=AL.rng?AL.rng((m.id||1)*77+v):Math.random, base=(m.from==='ATC'?118:92+(v*37%90)), step=m.from==='ATC'?.125:.13+(v%5)*.008;
  const o=ac.createOscillator(),f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain(),mix=ac.createGain(); o.type='sawtooth'; f1.type=f2.type='bandpass'; f1.Q.value=5;f2.Q.value=7; mix.gain.value=.5; g.gain.value=0; o.connect(f1);o.connect(f2);f1.connect(mix);f2.connect(mix);mix.connect(g);g.connect(out); let t=T; for(let i=0;i<syl;i++){ const pause=text&&r()<.12; o.frequency.setTargetAtTime(base*(1.12-.22*i/syl+.14*(r()-.5)),t,.03); f1.frequency.setTargetAtTime(520+r()*480,t,.02); f2.frequency.setTargetAtTime(1250+r()*1200,t,.02); g.gain.setTargetAtTime(pause?0:.34+.2*r(),t,.014); g.gain.setTargetAtTime(.03,t+step*.62,.02); t+=step*(pause?1.7:.8+r()*.45); }
  g.gain.setTargetAtTime(0,t,.02); o.start(T);o.stop(t+.15); m._o=o; timer=setTimeout(done,(t-T)*1000+80); };
/* utterances over ~15 s are cut off by Chrome, so speak in clauses */
const split=s=>{ const o=[]; let a=''; for(const p of String(s).split(/(?<=[,.;?!])\s+/)){ if((a+' '+p).length>130&&a){o.push(a);a=p;} else a=a?a+' '+p:p; while(a.length>170){ const k=a.lastIndexOf(' ',150); o.push(a.slice(0,k>0?k:150)); a=a.slice(k>0?k+1:150); } } if(a) o.push(a); return o; };
const speak=(m,done)=>{ load(); const id=gen; if(!syn||dead||!voices.length&&spoke===false&&fails>1){ babble(m,done); return; } const v=Math.abs(m.voice|0), atc=m.from==='ATC', parts=split(m.say||m.text||''); let k=0, over=false; const end=()=>{ if(over) return; over=true; clearInterval(keep); clearTimeout(timer); done(); };
  const pitch=atc?.88+(v%4)*.09:.72+(v*13%60)/100, rate=atc?1.16+(v%3)*.05:.98+(v*7%26)/100;
  const next=()=>{ if(id!==gen||over) return; if(k>=parts.length) return end(); const u=new SpeechSynthesisUtterance(parts[k++]); if(voices.length){ const n=voices.length; u.voice=voices[atc?(v*3)%n:(v*7+2)%n]; u.lang=u.voice.lang; } else u.lang='en-US'; u.pitch=pitch;u.rate=rate;u.volume=vol; let started=false,fin=false; const step=()=>{ if(fin) return; fin=true; clearTimeout(timer); next(); };
    u.onstart=()=>{started=true;spoke=true;fails=0;}; u.onend=step; u.onerror=e=>{ if(fin||id!==gen) return; if(e&&(e.error==='interrupted'||e.error==='canceled')) return step(); fin=true; clearTimeout(timer); fails++; if(fails>2&&!spoke) dead=true; over=true; clearInterval(keep); babble(m,done); };
    m._u=u;                                    // keep a reference, or Safari may drop the callbacks
    try{ if(syn.paused) syn.resume(); syn.speak(u); }catch(e){ dead=true; over=true; return babble(m,done); }
    /* watchdog: nothing started in 2.5 s means no working voice; never wait more than the text could take */
    const lim=3500+parts[k-1].length*130; timer=setTimeout(()=>{ if(!started){ fin=true; over=true; clearInterval(keep); fails++; if(fails>1&&!spoke) dead=true; try{syn.cancel();}catch(e){} babble(m,done); } else timer=setTimeout(()=>{ try{syn.cancel();}catch(e){} step(); },lim); },2500); };
  keep=setInterval(()=>{ if(syn.speaking&&!syn.paused&&!/iP(hone|ad|od)|Android/.test(navigator.userAgent)){ syn.pause(); syn.resume(); } },9000); next(); };
/* ---- queue */
const tell=m=>{ for(const f of subs) try{f(m);}catch(e){} };
const pump=()=>{ if(!on||cur) return; const t=now(); while(q.length&&t-q[0]._at>STALE) q.shift(); const m=q.shift(); if(!m) return; cur=m; const id=gen; wake(); click(true); if(ac&&hissG) ramp(hissG.gain,.05,.02); tell(m.m);
  setTimeout(()=>{ if(id!==gen) return; speak(m.m,()=>{ if(id!==gen) return; if(ac&&hissG) ramp(hissG.gain,0,.012); tail(); click(false); cur=null; tell(null); setTimeout(()=>{ if(id===gen) pump(); },260+Math.random()*420); }); },130); };
const push=m=>{ if(!on||!m||m.freq!==freq) return; q.push({m,_at:now()}); while(q.length>MAXQ) q.shift(); pump(); };
const hush=()=>{ gen++; clearTimeout(timer); clearInterval(keep); if(syn) try{syn.cancel();}catch(e){} if(cur){ const o=cur.m._o; if(o) try{o.stop();}catch(e){} cur=null; tell(null); } q.length=0; if(ac&&hissG) ramp(hissG.gain,0,.01); };
const setOn=b=>{ b=!!b; if(b===on) return; on=b; if(on){ audio(); wake(); load(); if(syn&&!spoke){ try{ const u=new SpeechSynthesisUtterance(' '); u.volume=0; syn.speak(u); }catch(e){} } click(true); setTimeout(()=>ac&&tail(),60); } else hush(); };
const tune=f=>{ if(f===freq) return; hush(); freq=f; if(on&&ac){ tail(); setTimeout(()=>click(true),110); } };
if(typeof document!=='undefined') document.addEventListener('visibilitychange',()=>{ if(document.hidden&&on) hush(); else if(on) wake(); });
return {setOn,tune,push,get freq(){return freq;},get on(){return on;},setVolume:v=>{vol=Math.max(0,Math.min(1,v)); if(out) ramp(out.gain,vol,.03);},stop:()=>{on=false;hush();},onSpeak:f=>{subs.push(f);},state:()=>({voices:voices.length,queue:q.length,speaking:!!cur,fallback:!syn||dead,ctx:ac?ac.state:'none'})};
};
