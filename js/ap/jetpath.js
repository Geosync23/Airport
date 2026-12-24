/* Glass jet bridge walking line. Pure maths (no THREE): used by the renderer and by the headless simulation.
   AL.jetPoint(i, v, t, out?) -> {x,y,z,yaw}. t: 0 = terminal door, 1 = aircraft door sill (or the cab mouth while retracted).
   v: 0 retracted .. 1 docked. yaw = walking direction towards the aircraft. Pass `out` to avoid allocating.
   AL.jetLen(i, v) -> length of that line in metres.   AL.jetPose(i, v) -> geometry used to place the moving parts. */
{
const A = typeof window==='undefined' ? (globalThis.AL=globalThis.AL||{}) : AL, L=A.L;
const J=Array.from({length:L.NG},(_,i)=>L.jet(i)), SILL=[-1.95,3.44,-12.76];
A.jetPose=(i,v)=>{
  const j=J[i], k=v<0?0:v>1?1:v, l=(a,b)=>a+(b-a)*k;
  const hd=A.jetHand&&A.jetHand.i===i?A.jetHand:null, cab=hd?hd.cab:[l(j.park[0],j.cab[0]),l(j.park[1],j.cab[1]),l(j.park[2],j.cab[2])];  // jetHand: somebody is driving this bridge by hand
  const dx=cab[0]-j.rot[0], dz=cab[2]-j.rot[2], len=Math.hypot(dx,dz);
  const mx=l(cab[0]+1.6,L.gx(i)+SILL[0]);                    // cab mouth, always 1.6 m beyond the cab centre towards the aircraft
  return {door:j.door,rot:j.rot,cab,mouth:[mx,l(cab[1],SILL[1]),cab[2]],yaw:Math.atan2(-dx,-dz),len,pitch:Math.atan2(cab[1]-j.rot[1],len)};
};
const cache=[], pts=(i,v)=>{ const c=cache[i]; if(c&&c.v===v&&!(A.jetHand&&A.jetHand.i===i)) return c; const p=A.jetPose(i,v), P=[p.door,p.rot,p.cab,p.mouth], d=[0,0,0]; let n=0;
  for(let k=0;k<3;k++) n+=d[k]=Math.hypot(P[k+1][0]-P[k][0],P[k+1][2]-P[k][2]); return cache[i]={v,P,d,n}; };
A.jetLen=(i,v)=>pts(i,v).n;
A.jetPoint=(i,v,t,out={})=>{
  const c=pts(i,v); let s=(t<0?0:t>1?1:t)*c.n, k=0; while(k<2&&s>c.d[k]){ s-=c.d[k]; k++; }
  const a=c.P[k], b=c.P[k+1], f=c.d[k]?s/c.d[k]:0;
  out.x=a[0]+(b[0]-a[0])*f; out.y=a[1]+(b[1]-a[1])*f; out.z=a[2]+(b[2]-a[2])*f; out.yaw=Math.atan2(-(b[0]-a[0]),-(b[2]-a[2])); return out;
};
}
