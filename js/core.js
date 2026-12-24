/* Shared conventions, aircraft shape and helpers. Classic script; everything lives on window.AL.
   Units are metres, Y up. AIRCRAFT FRAME: nose points to -Z, +X is starboard (right wing),
   origin is on the ground directly under the main landing gear.
   "s" = station, metres aft of the nose tip. z = s - AL.S0. */
window.AL = {};
{
const T = THREE;
AL.S0 = 17.71;            // station of the main gear
AL.CY = 3.92;             // height of the fuselage reference line above ground
AL.FLOOR = 3.44;          // cabin AND cockpit floor height
AL.LEN = 37.57;
AL.z = s => s - AL.S0;

// station, top, bottom (both relative to CY), half width
const TAB = [
 [0,-.72,-.72,0],[.04,-.47,-.97,.26],[.1,-.35,-1.08,.41],[.3,-.1,-1.29,.69],[.6,.09,-1.46,.93],[1,.28,-1.61,1.15],
 [1.5,.47,-1.74,1.34],[1.9,.64,-1.8,1.44],[2.5,1.1,-1.89,1.6],[3,1.43,-1.95,1.71],[3.5,1.66,-1.99,1.79],
 [4,1.81,-2.02,1.855],[5,1.97,-2.05,1.93],[6,2.05,-2.07,1.965],[7,2.07,-2.07,1.975],[24.5,2.07,-2.07,1.975],
 [26,2.07,-1.98,1.96],[28,2.06,-1.62,1.87],[30,2.03,-1.1,1.68],[32,1.97,-.5,1.38],[34,1.87,.1,1.02],
 [36,1.7,.66,.62],[37.2,1.52,.98,.32],[37.57,1.42,1.1,.17]];
AL.pchip = (xs, ys) => {
  const n = xs.length, d = [], m = [];
  for (let i=0;i<n-1;i++) d[i] = (ys[i+1]-ys[i])/(xs[i+1]-xs[i]);
  m[0]=d[0]; m[n-1]=d[n-2];
  for (let i=1;i<n-1;i++) m[i] = d[i-1]*d[i]<=0 ? 0 : 2/(1/d[i-1]+1/d[i]);
  return x => {
    if (x<=xs[0]) return ys[0]; if (x>=xs[n-1]) return ys[n-1];
    let i=0; while (x>xs[i+1]) i++;
    const h=xs[i+1]-xs[i], t=(x-xs[i])/h, a=t*t, b=a*t;
    return (2*b-3*a+1)*ys[i]+(b-2*a+t)*h*m[i]+(3*a-2*b)*ys[i+1]+(b-a)*h*m[i+1];
  };
};
const xs = TAB.map(r=>r[0]);
const ft = AL.pchip(xs,TAB.map(r=>r[1])), fb = AL.pchip(xs,TAB.map(r=>r[2])), fw = AL.pchip(xs,TAB.map(r=>r[3]));
/* Fuselage section at station s: c = centre offset from CY, h = half height, w = half width */
AL.sec = s => { const t=ft(s), b=fb(s); return {top:t, bot:b, c:(t+b)/2, h:(t-b)/2, w:fw(s)}; };
/* Point on the OUTER skin. th: 0 = crown, +PI/2 = starboard side, -PI/2 = port side, PI = keel.
   inset moves the point inwards (metres), for linings. */
AL.P = (s, th, inset=0, out=new T.Vector3()) => {
  const q = AL.sec(s);
  return out.set(Math.max(0,q.w-inset)*Math.sin(th), AL.CY+q.c+Math.max(0,q.h-inset)*Math.cos(th), s-AL.S0);
};
/* angle on the starboard side at which the skin has height yo (relative to CY); negate for port */
AL.thAt = (s, yo) => { const q=AL.sec(s); return Math.acos(Math.max(-1,Math.min(1,(yo-q.c)/q.h))); };

/* Cockpit windows, starboard side, as [station, theta] corner loops. Mirror theta for port. */
const w = (s,yo)=>[s,AL.thAt(s,yo)];
const wx = (s,x)=>[s,Math.asin(x/AL.sec(s).w)];
AL.cockpitWindows = [
  [wx(1.95,.045), w(2.28,.55), w(3.0,1.2), wx(2.74,.045)],   // front pane
  [w(2.38,.52), w(3.16,.52), w(3.2,1.14), w(3.07,1.2)],      // sliding side window
  [w(3.24,.52), w(3.76,.6), w(3.66,1.0), w(3.28,1.13)]       // aft fixed window
];

/* ---------- helpers ---------- */
AL.clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v));
AL.lerp = (a,b,t)=>a+(b-a)*t;
AL.smooth = (a,b,x)=>{const t=AL.clamp((x-a)/(b-a));return t*t*(3-2*t);};
/* move v towards target at rate per second */
AL.toward = (v,target,step)=>v<target?Math.min(target,v+step):Math.max(target,v-step);
AL.rng = seed => () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
AL.canvas = (w,h,draw,opt={}) => {
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c); t.colorSpace=opt.data?T.NoColorSpace:T.SRGBColorSpace; t.anisotropy=8;
  if (opt.repeat) { t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(...opt.repeat); }
  return t;
};
/* Every material used on the AIRCRAFT (exterior, cabin, cockpit) must come from AL.mat, so the
   cutaway view can clip it. Airport materials must not use it. */
AL.acMats = [];
AL.mat = (color, rough=.6, metal=0, extra={}) => {
  const m = new T.MeshStandardMaterial({color, roughness:rough, metalness:metal, ...extra});
  AL.acMats.push(m); return m;
};
/* Merge geometries (indexed or not) into one; keeps position, normal, uv. list: geometry or [geometry, Matrix4] */
AL.merge = list => {
  let n=0; const gs=list.map(e=>{let [g,m]=Array.isArray(e)?e:[e]; g=g.index?g.toNonIndexed():g.clone(); if(m) g.applyMatrix4(m); if(!g.attributes.normal) g.computeVertexNormals(); n+=g.attributes.position.count; return g;});
  const p=new Float32Array(n*3), q=new Float32Array(n*3), u=new Float32Array(n*2); let o=0;
  for (const g of gs) { p.set(g.attributes.position.array,o*3); q.set(g.attributes.normal.array,o*3); if(g.attributes.uv) u.set(g.attributes.uv.array,o*2); o+=g.attributes.position.count; g.dispose(); }
  const r=new T.BufferGeometry();
  r.setAttribute('position',new T.BufferAttribute(p,3)); r.setAttribute('normal',new T.BufferAttribute(q,3)); r.setAttribute('uv',new T.BufferAttribute(u,2));
  return r;
};
/* transform matrix shorthand: position, euler rotation, scale */
AL.M = (x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1) => new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
/* box with softened edges; r = radius */
AL.rbox = (w,h,d,r=.02,seg=2) => {
  r=Math.min(r,w/2-1e-4,h/2-1e-4,d/2-1e-4);
  const g=new T.BoxGeometry(1,1,1,seg*2+1,seg*2+1,seg*2+1).toNonIndexed(), p=g.attributes.position, nn=g.attributes.normal;
  const v=new T.Vector3(), c=new T.Vector3(), k=seg*2+1;
  const map=(t,L)=>{const i=Math.round((t+.5)*k); return i<=seg ? [-(L/2-r), -Math.cos(i/seg*Math.PI/2)] : [L/2-r, Math.cos((k-i)/seg*Math.PI/2)];};
  for(let i=0;i<p.count;i++){
    const a=map(p.getX(i),w),b=map(p.getY(i),h),e=map(p.getZ(i),d);
    c.set(a[0],b[0],e[0]); v.set(a[1],b[1],e[1]); if(v.lengthSq()<1e-9) v.set(nn.getX(i),nn.getY(i),nn.getZ(i)); v.normalize();
    nn.setXYZ(i,v.x,v.y,v.z); c.addScaledVector(v,r); p.setXYZ(i,c.x,c.y,c.z);
  }
  return g;
};
/* Make a mesh clickable: label shows on hover, fn(instanceId) runs on click/tap. */
AL.tap = (mesh,label,fn) => { mesh.userData.tap={label,fn}; return mesh; };

/* ---------- live aircraft state, written by the sequence, read by everything ---------- */
AL.S = {
  phase:'gate',            // gate, push, start, taxi, lineup, roll, rotate, climb, clean, approach, flare, rollout, done
  n1:[0,0], n2:[0,0], egt:[15,15], ff:[0,0],          // %, %, deg C, kg/h   index 0 = left/eng 1
  thr:[0,0],               // thrust lever 0 idle .. .45 CL .. .7 FLX .. 1 TOGA
  rev:[0,0],               // thrust reverser deployment 0..1
  engMaster:[0,0], engMode:0,                          // engMode 0 NORM, 1 IGN/START
  flapLever:0,             // 0,1,2,3,4 (4 = FULL)
  flap:0, slat:0,          // actual degrees
  gear:1, gearLever:1,     // 1 = down
  spoiler:0, spoilerArmed:0, parkBrake:1,
  pitch:0, roll:0, hdg:0,  // degrees, hdg 0..360
  ias:0, gs:0, alt:0, ra:0, vs:0,                      // kt, kt, ft, ft, ft/min
  stickX:0, stickY:0, rudder:0,                        // -1..1
  apu:0, apuBleed:0,       // 0..1
  beacon:0, nav:1, strobe:0, landing:0, taxi:0, cabin:1,
  seatbelt:1, elapsed:0, night:0
};
}
