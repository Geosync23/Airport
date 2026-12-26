for(const f of ['layout','jetpath','simcore','simpeople','simcurb','simrent','simland','simvillage','simedges','sim'])require(require('path').join(__dirname,'../js/ap/',f+'.js'));
const s=AL.buildSim({pax:+process.argv[2]||78});const T=+process.argv[3]||600;let t0=Date.now();
for(let i=0;i<T*10;i++){s.step();if(i%600===599){const a={};for(const f of s.flights)a[f.status]=(a[f.status]||0)+1;console.log(Math.round(s.t),s.hm(s.clock),Date.now()-t0+'ms','P',s.P.n,'B',s.B.n,'V',s.veh.length,'pl',s.planes.length,'sec',s.secQ.a.length,JSON.stringify(s.stats).slice(0,190),JSON.stringify(a));t0=Date.now();}}
module.exports=s;
