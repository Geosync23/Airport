/* STORY OF A FLIGHT: one real flight, and you are whoever matters most at each moment. Plays the moments that all the other games register. */
{
const cfg={type:'turn',off:{}}; const TYPES=[['turn','Quick turnaround','Lands, empties, fills, leaves'],['dep','Departure','From an empty gate to cruise'],['cold','Cold and dark','Out of the hangar and away'],['arr','Arrival','From cruise to the last suitcase']];
const pool=only=>Object.values(AL.MOMENTS).filter(m=>!m.solo&&(only?m.game===only:!cfg.off[m.game]));
const want={turn:m=>m.dir!=='C',dep:m=>m.dir==='D',cold:m=>m.dir==='D'||m.dir==='C',arr:m=>m.dir==='A'};
/* keep the story to a dozen scenes: key ones always, the rest by weight, never twice the same job in a row if it can be helped */
const KEY=['p_land','marshal','load','push','p_takeoff','cab_trolley'];
const choose=l=>{ const MAX=12; l.sort((a,b)=>a.order-b.order); if(l.length<=MAX)return l; const seen={}; l=l.map(m=>[m,(m.key||KEY.includes(m.id)?9:Math.random()*(m.weight||1))]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]).filter(m=>!m.solo&&(seen[m.order|0]=(seen[m.order|0]||0)+1)<2); const key=l.filter(m=>m.key||KEY.includes(m.id)),rest=l.filter(m=>!key.includes(m)).map(m=>[m,Math.random()*(m.weight||1)]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]); return key.concat(rest.slice(0,Math.max(0,MAX-key.length))).sort((a,b)=>a.order-b.order); };
AL.job({id:'story',game:'story',name:'Story of a Flight',line:'Every job on one flight',order:1,go:'Begin',pitch:'Follow one aircraft and step into whoever matters most right now. The flight is real, and it will not wait for ever.',
 options:()=>{const has=g=>Object.values(AL.MOMENTS).some(m=>m.game===g&&!m.solo),cold=Object.values(AL.MOMENTS).some(m=>m.dir==='C');return `<div class="gm" role="group" aria-label="Which flight">${TYPES.filter(t=>t[0]!=='cold'||cold).map(([v,n,d])=>`<button data-ty="${v}" aria-pressed="${cfg.type===v}">${n}<small>${d}</small></button>`).join('')}</div><div class="who" role="group" aria-label="Which jobs">${AL.GAMES.filter(g=>has(g.id)).map(g=>`<button data-of="${g.id}" aria-pressed="${!cfg.off[g.id]}" style="padding-left:16px">${g.name}</button>`).join('')}</div>`;},
 onOption:d=>{ if(d.ty)cfg.type=d.ty; if(d.of){cfg.off[d.of]=!cfg.off[d.of];if(AL.GAMES.every(g=>cfg.off[g.id]||!Object.values(AL.MOMENTS).some(m=>m.game===g.id&&!m.solo)))cfg.off={};} },
 script:function*(H){ const k=H.k,{sim}=k,only=AL.storyOnly,type=only?'turn':cfg.type; let list=choose(pool(only).filter(want[type]));
  if(!list.length)list=choose(pool(only)); const arrF=list.some(m=>m.dir==='A')&&type!=='dep'&&type!=='cold'; let ctx={story:true,type};
  k.aim('Story of a Flight','Finding a flight'); 
  if(type==='cold'&&AL.coldFlight){ Object.assign(ctx,yield* AL.coldFlight(k,H)); }
  else { const near=list.some(m=>m.order<25); let a=null; if(arrF)a=yield* AL.getFlight(k,{dir:'A',min:near?325:185,max:900,test:(f,G)=>f.gate<14&&(!G.plane||!G.plane.on||G.plane.out)}); const G=a?sim.gates[a.gate]:null; const d=a?a.dep:yield* AL.getFlight(k,{min:400,max:760,test:f=>f.gate<14&&f.plane&&f.plane.mode==='stand'&&!f.plane.out}); Object.assign(ctx,{arr:a,fl:d,G:sim.gates[(a||d).gate]}); if(a&&near)a.long=1; }
  const {fl,arr,G}=ctx; if(fl)fl.mine=1; Object.defineProperty(ctx,'plane',{enumerable:true,configurable:true,get:()=>(arr&&arr.plane)||(fl&&fl.plane)||ctx.pl});
  const name=(arr||fl).no; for(const m of list)if(m.prep)m.prep(ctx,H); let hold=0; H.clk=()=>[k.sim.hm(sim.clock),(fl?fl.no+' to '+fl.city:name+' from '+arr.city),1,0];
  const scenes=[]; let lastRole='';
  for(let i=0;i<list.length;i++){ const m=list[i]; const pl=()=>ctx.plane; if(fl&&!hold&&list.slice(i).some(q=>q.dir==='D')){fl.hold=1;hold=1;}
   k.G.cine=true;k.me.mode='still';if(k.tr)k.tr.group.visible=false; const show=()=>{const p=pl();if(p&&p.on&&sim.hero.plane!==p)sim.focus(p);if(p)p.keepFocus=1;}; H.scene={cine:()=>1,update:show}; AL.storyNow=m.id; ctx.next=(list[i+1]||{}).id; if(fl&&hold&&m.order>=88)fl.hold=0; { const p=pl(); if(p&&fl&&m.order>=86&&list.some(q=>q.dir==='D'&&q.order>100))p.stay=1; } /* nothing left to do at the gate: let it go, or it would never get to the runway */ const there=yield* H.idle(m.ready?()=>m.ready(ctx)||(m.gone&&m.gone(ctx)):null,(m.wait||'Meanwhile')+'',420); if(!there){console.warn('story: gave up on '+m.id);continue;}
   if(m.gone&&m.gone(ctx))continue; k.G.cine=false; if(m.hold!==1&&fl&&m.order>=88&&hold){fl.hold=0;}
   yield* H.title(m.role,m.name,m.line,m.role===lastRole||m.id==='p_takeoff'?1.8:2.8); lastRole=m.role; const f=fl; k.fade(()=>{}); yield .55; const r=yield* H.play(m,ctx); scenes.push(r); yield .3; if(r&&r.stop)break; }
  if(fl){fl.hold=0;} const p=ctx.plane;if(p){p.stay=0;p.keepFocus=0;} yield .6;
  const s=H.total(); H.finish({title:s>=.82?'What a flight':s>=.6?name+' did you proud':s>=.35?'It got there':'We do not talk about '+name,text:(fl?`${fl.no} to ${fl.city}`:`${name} from ${arr.city}`)+`. ${scenes.length} moments, ${new Set(scenes.map(r=>r.role)).size} different people, one aeroplane.`}); }});
}
