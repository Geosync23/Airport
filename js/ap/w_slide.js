/* The land side is modelled in its own coordinates (L.LAND, see layout.js). Here everything w_land, w_gate, w_link and w_village draw is moved L.D north to its real place.
   Runs after those four and before w_edges.js, whose ground belongs to the airfield. */
{
const T=THREE,M=AL.M,W=AL.W,L=AL.L,D=L.D,old={...W.land};
const mv=p=>[p[0],p[1]-D], slide=F=>new Proxy(F,{get(t,k){ const v=t[k]; if(typeof v!=='function') return v;
  if(k==='rect') return (a,b,c,d,...o)=>t.rect(a,b-D,c,d-D,...o);
  if(k==='line'||k==='poly') return (p,...o)=>t[k](p.map(mv),...o);
  if(k==='quad') return (a,b,c,d,...o)=>t.quad(mv(a),mv(b),mv(c),mv(d),...o);
  if(k==='tri') return (a,b,c,...o)=>t.tri(mv(a),mv(b),mv(c),...o);
  return v.bind(t); }});
W.land.clear=(old.clear||[]).map(q=>[q[0],q[1]-D,q[2],q[3]-D]);
W.land.pave=k=>old.pave({...k,asph:slide(k.asph),conc:slide(k.conc),marks:slide(k.marks)});
W.land.paint=(put,C)=>old.paint((k,x,z,...o)=>put(k,x,z-D,...o),C);
W.land.trees=(put,r)=>old.trees((x,z,...o)=>put(x,z-D,...o),r);
W.land.build=k=>{ const g=new T.Group(); g.position.z=-D; g.updateMatrixWorld(true); k.group.add(g); const all=AL.solid,m=M(0,0,-D); if(all) AL.solid=l=>all(l.map(e=>({...e,mat:m.clone().multiply(e.mat)})));
  const inst=(geo,mat,list,colors,shadow)=>W.instanced(g,geo,mat,list,colors,shadow);
  try{ k.stat.at(m,()=>old.build({...k,group:g,instanced:inst,lamp:(x,y,z,...o)=>k.lamp(x,y,z-D,...o)})); }finally{ AL.solid=all; } };
}
