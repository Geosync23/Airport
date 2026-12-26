for(const f of ['layout','jetpath','simcore','simpeople','simcurb','simrent','simland','simvillage','simedges','sim'])require(require('path').join(__dirname,'../js/ap/',f+'.js'));
const s=AL.buildSim({pax:94});s.skip(120);const back=+process.argv[2];
const d=s.findFlight({min:back+20,max:back+300,test:f=>f.plane&&f.plane.mode==='stand'})[0];while(d.tDep-s.t>back)s.step();s.focus(d.plane);const p=d.plane;
const rep=()=>{let n=0,k={};for(let i=0;i<s.P.cap;i++){const q=s.person[i];if(q&&s.P.lvl[i]===6){n++;const c=q.kind+(q.fl===d?'':'*');k[c]=(k[c]||0)+1;}}console.log(Math.round(s.t),'T-'+Math.round(d.tDep-s.t),d.status,p.mode,'boarded',d.boarded,'onboard',d.onboard,'cabin',p.cabin.length,'crew',p.crew.length,'crewOn',s.gates[d.gate].crewOn,'left',p.leftN,JSON.stringify(k));};
rep();for(let i=0;i<9&&p.on;i++){s.skip(38);rep();}
