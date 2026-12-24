// node menu.js [group]  pictures of the menu, wide and tall
const g=process.argv[2]||'';const W=+process.argv[3]||1000,H=+process.argv[4]||620,n=process.argv[5]||'menu';
require('./browser')([[n,`(async()=>{const A=AL.app,G=AL.play_;G.title(1,${g?`'${g}'`:'null'});for(let i=0;i<6;i++)A.frame(.05);await new Promise(r=>setTimeout(r,900));A.frame(.02);return document.querySelector('#pover').innerText.slice(0,500)})()`]],{size:{width:W,height:H},pictures:1,touch:W<600});
