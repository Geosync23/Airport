// node gm.js mode botJSON seconds : autopilot, no pictures
const [,,m,b='{}',max='400']=process.argv;const S=[];const st=`JSON.stringify(G.mode?G.mode.state:0,(k,v)=>typeof v==='number'?+v.toFixed(1):v)`;
S.push(['boot',`(()=>{const A=AL.app;window.G=AL.play_;A.ren.render=()=>{};window.TT=0;window.tq=[];window.setTimeout=(f,t)=>{tq.push([TT+(t||0)/1000,f]);return tq.length;};window.f1=()=>{A.frame(1/30);TT+=1/30;for(const q of tq.slice())if(q[0]<=TT){tq.splice(tq.indexOf(q),1);q[1]();}};G.startMode('${m}');G.bot(${b});return 1})()`]);
for(let i=0;i<max/20;i++)S.push([m+i,`(()=>{const a=performance.now();let n=0;for(;n<600&&!document.querySelector('#pover.en');n++)f1();const e=document.querySelector('#pover.en section');return [TT|0,e?e.textContent.slice(0,260):'',${st},[G.me.x|0,G.me.z|0,G.me.mode],((performance.now()-a)/Math.max(1,n)).toFixed(2)+'ms/f']})()`]);
require('./noshot')(S,'index.html');
