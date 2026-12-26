for(const f of ['layout','jetpath','simcore','simpeople','simcurb','simrent','simland','simvillage','simedges','sim'])require(require('path').join(__dirname,'../js/ap/',f+'.js'));
const s=AL.buildSim({pax:94});const T=+process.argv[2]||900;let bad=0,sw=0,mx=0;s.skip(150);
const lvl6=()=>{let n=0;for(let i=0;i<s.P.cap;i++)if(s.person[i]&&s.P.lvl[i]===6)n++;return n;};
let R=1;const rnd=n=>{R=(R*16807)%2147483647;return R%n;};
let longOk=0,cr=0,L0=null;
for(let i=0;i<T*10;i++){s.step();
 if(i%70===0){const l=s.planes.filter(p=>p.on&&!p.edge);const p=l[rnd(l.length)];s.focus(p);sw++;const n=lvl6();mx=Math.max(mx,n);if(process.argv[3]&&i%700===0)console.log(Math.round(s.t),p.reg,p.mode,p.out?'out':'',p.arr&&p.arr.status,p.dep&&p.dep.status,'onboard',p.dep&&p.dep.onboard,'cabin',p.cabin.length,'crew',p.crew.length,'lvl6',n);}
 if(i===100){const f=s.findFlight({dir:'A',min:330,max:520})[0];f.long=1;L0=f;const d=s.findFlight({min:200,max:400})[0];d.plane&&(d.plane.stay=1);s._d=d;}
 if(L0&&L0.status==='Descending')longOk=1; if(s._d&&s._d.status==='Cruise'){cr++;if(cr===600)s._d.plane.stay=0;}
}
const st={};for(const f of s.flights)st[f.status]=(st[f.status]||0)+1;
console.log(JSON.stringify(s.stats),JSON.stringify(st),'planes',s.planes.length,'lvl6',lvl6(),'max',mx,'switch',sw,'long',longOk,L0&&L0.status,'cruise',cr,s._d.status);
