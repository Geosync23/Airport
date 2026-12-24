/* Builds fuselage surfaces (outer skin, linings, door panels) as grids in station / height space,
   with real holes for windows and doors. */
{
const T=THREE, {P,thAt,clamp,lerp,smooth}=AL;

/* average normals of touching faces unless they meet at more than `deg` */
AL.crease=(g,deg=35)=>{
  if(g.index) g=g.toNonIndexed();
  const p=g.attributes.position.array, n=p.length/3, f=new Float32Array(n*3), map=new Map(), cosT=Math.cos(deg*Math.PI/180);
  const key=i=>Math.round(p[i*3]*2e3)+','+Math.round(p[i*3+1]*2e3)+','+Math.round(p[i*3+2]*2e3);
  for(let i=0;i<n;i+=3){
    const a=i*3,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(let k=0;k<3;k++){f[(i+k)*3]=x;f[(i+k)*3+1]=y;f[(i+k)*3+2]=z;const q=key(i+k);(map.get(q)||map.set(q,[]).get(q)).push(i+k);}
  }
  const out=new Float32Array(n*3);
  for(const list of map.values()) for(const i of list){
    const ax=f[i*3],ay=f[i*3+1],az=f[i*3+2],al=Math.hypot(ax,ay,az)||1; let x=0,y=0,z=0;
    for(const j of list){const bx=f[j*3],by=f[j*3+1],bz=f[j*3+2],bl=Math.hypot(bx,by,bz)||1; if((ax*bx+ay*by+az*bz)/(al*bl)>=cosT){x+=bx;y+=by;z+=bz;}}
    const l=Math.hypot(x,y,z)||1; out[i*3]=x/l;out[i*3+1]=y/l;out[i*3+2]=z/l;
  }
  g.setAttribute('normal',new T.BufferAttribute(out,3)); return g;
};
/* loft closed (or open) loops of equal length. Winding is fixed by `flip`. */
AL.loft=(loops,{closed=true,caps=true,flip=false,deg=35,uv}={})=>{
  const v=[]; const tri=(a,b,c)=>{flip?v.push(a,c,b):v.push(a,b,c);};
  const m=loops[0].length;
  for(let i=0;i<loops.length-1;i++) for(let j=0;j<(closed?m:m-1);j++){
    const k=(j+1)%m,a=loops[i][j],b=loops[i][k],c=loops[i+1][j],d=loops[i+1][k]; tri(a,b,c); tri(b,d,c);
  }
  if(caps&&closed) for(const [L,r] of [[loops[0],1],[loops[loops.length-1],0]]){
    const c=L.reduce((s,q)=>s.add(q),new T.Vector3()).multiplyScalar(1/m);
    /* strip across the loop, robust for thin foils */
    for(let j=0;j<m/2-1;j++){const a=L[j],b=L[j+1],d=L[(m-j)%m],e=L[m-j-1]; if(r){tri(a,d,b);tri(b,d,e);}else{tri(a,b,d);tri(b,e,d);}}
  }
  const pos=new Float32Array(v.length*3), t=new Float32Array(v.length*2);
  v.forEach((q,i)=>{pos[i*3]=q.x;pos[i*3+1]=q.y;pos[i*3+2]=q.z; if(uv){const w=uv(q);t[i*2]=w[0];t[i*2+1]=w[1];}});
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('uv',new T.BufferAttribute(t,2));
  return AL.crease(g,deg);
};

/* ---- openings ---- */
/* two windows to a row: rows are .92 m apart from station 7.3 (L.cab in layout.js), the first window of a row is just ahead of the passenger's eyes */
AL.WIN=[]; for(let s=6.88;s<28.7;s+=.46) AL.WIN.push(+s.toFixed(3));
AL.WY=[.92,.36];                      // window cell, upper and lower height rel. CY
AL.EXITS=[AL.WIN[16],AL.WIN[18]];
AL.DOORS=[
  {id:'L1',name:'Forward door, left',side:-1,s0:4.54,s1:5.36,y0:-.48,y1:1.37,type:'pax'},
  {id:'R1',name:'Forward service door, right',side:1,s0:4.54,s1:5.36,y0:-.48,y1:1.37,type:'pax'},
  {id:'L4',name:'Aft door, left',side:-1,s0:30.0,s1:30.8,y0:-.48,y1:1.37,type:'pax'},
  {id:'R4',name:'Aft service door, right',side:1,s0:30.0,s1:30.8,y0:-.48,y1:1.37,type:'pax'},
  {id:'CF',name:'Forward cargo door',side:1,s0:7.95,s1:9.77,y0:-1.75,y1:-.55,type:'cargo'},
  {id:'CA',name:'Aft cargo door',side:1,s0:22.3,s1:24.12,y0:-1.75,y1:-.55,type:'cargo'},
  ...[-1,1].flatMap(side=>AL.EXITS.map((c,i)=>({id:(side<0?'L':'R')+(i+2),name:'Overwing exit '+(i+1)+(side<0?', left':', right'),side,s0:c-.245,s1:c+.245,y0:-.05,y1:1.06,type:'exit',win:c})))
];
const TOP=1.37, LOW=-.55, tC=y=>Math.acos(y/2.07);
const yRows=[1.37,1.2,1.06,.92,.36,.2,.07,-.05,-.265,-.48,-.55];
AL.ROWS=[...[0,8,16,24,32,40.5].map(d=>({a:d*Math.PI/180})),...yRows.map(y=>({y})),...[-.85,-1.15,-1.45,-1.75].map(y=>({a:tC(y),y,low:1})),...[156,164,172,180].map(d=>({a:d*Math.PI/180}))];
/* angle of a row at station s: side rows stay level so doors and windows are square */
AL.rowTh=(r,s)=>{
  const k=smooth(.8,3.6,s)*(1-smooth(31.6,34.5,s)), hold=y=>lerp(tC(y),thAt(s,y),k);
  if(r.y!==undefined&&!r.low) return hold(r.y);
  const a=r.a, a0=tC(TOP), a1=tC(LOW);
  if(a<a0) return a*hold(TOP)/a0;
  const h=hold(LOW); return h+(a-a1)*(Math.PI-h)/(Math.PI-a1);
};
const _a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3();
const nrm=(s,th,side)=>{
  const e=.01; P(Math.min(37.56,s+e),th,0,_a).sub(P(Math.max(.001,s-e),th,0,_b)); const q=AL.sec(Math.max(.02,s));
  _c.set(q.w*Math.cos(th),-q.h*Math.sin(th),0);
  const n=new T.Vector3().crossVectors(_a,_c); if(n.lengthSq()<1e-12) return new T.Vector3(0,0,-1); return n.normalize();
};
const loopPts=[]; // window hole: 28 directions incl. the cell corners
/* opts: sL stations, rows, sides, inset, cut(s,yTop,yBot,side), win [stations], hole [halfW,halfH], inward, uv(s,th) */
AL.skin=o=>{
  const {sL,rows=AL.ROWS,sides=[1,-1],inset=0,cut,win=[],hole=[.142,.212],inward=false,uv=(s,t)=>[s/AL.LEN,(t+Math.PI)/(2*Math.PI)]}=o;
  const pos=[],nor=[],tex=[];
  const push=(v,flip)=>{const q=flip?[v[0],v[2],v[1]]:v; for(const p of q){pos.push(p.p.x,p.p.y,p.p.z);const k=inward?-1:1;nor.push(p.n.x*k,p.n.y*k,p.n.z*k);tex.push(...p.t);}};
  const V=(s,th)=>({p:P(s,th,inset).clone(),n:nrm(s,th),t:uv(s,th)});
  for(const side of sides){
    const G=sL.map(s=>rows.map(r=>V(s,side*AL.rowTh(r,s)))), flip=(side<0)!==inward;
    for(let i=0;i<sL.length-1;i++) for(let j=0;j<rows.length-1;j++){
      const sm=(sL[i]+sL[i+1])/2, ya=rows[j].y, yb=rows[j+1].y;
      if(cut&&ya!==undefined&&yb!==undefined&&cut(sm,ya,yb,side)) continue;
      const a=G[i][j],b=G[i+1][j],c=G[i+1][j+1],d=G[i][j+1];
      const w=ya===AL.WY[0]&&yb===AL.WY[1]?win.find(x=>Math.abs(x-sm)<.05):undefined;
      if(w===undefined){push([a,b,c],flip);push([a,c,d],flip);continue;}
      const W=sL[i+1]-sL[i],H=ya-yb,pts=[];
      const N=7; for(let e=0;e<4;e++) for(let k=0;k<N;k++){const t=k/N; pts.push(e===0?[t,0]:e===1?[1,t]:e===2?[1-t,1]:[0,1-t]);}
      const mix=(u,v)=>{const f=(q,m)=>q[m].clone().multiplyScalar(1); const L=(k)=>new T.Vector3().addScaledVector(a[k],(1-u)*(1-v)).addScaledVector(b[k],u*(1-v)).addScaledVector(c[k],u*v).addScaledVector(d[k],(1-u)*v);
        return {p:L('p'),n:L('n').normalize(),t:[0,1].map(x=>a.t[x]*(1-u)*(1-v)+b.t[x]*u*(1-v)+c.t[x]*u*v+d.t[x]*(1-u)*v)};};
      const ring=pts.map(([u,v])=>{const dx=(u-.5)*W,dy=(v-.5)*H,k=1/Math.pow(Math.pow(Math.abs(dx/hole[0]),3)+Math.pow(Math.abs(dy/hole[1]),3),1/3); return [mix(u,v),mix(.5+dx*k/W,.5+dy*k/H)];});
      if(o.rings) o.rings.push({side,s:w,pts:ring.map(r=>r[1].p),c:mix(.5,.5).p});
      /* only the four corners touch the neighbouring cells, so no pinholes open along the edges */
      for(let e=0;e<4;e++){const c0=[a,b,c,d][e],c1=[a,b,c,d][(e+1)%4],H=k=>ring[(e*N+k)%ring.length][1];
        for(let k=0;k<N;k++) push([k<4?c0:c1,H(k+1),H(k)],flip); push([c0,c1,H(4)],flip);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  return g;
};
AL.doorCut=(s,a,b,side)=>AL.DOORS.some(d=>d.side===side&&s>d.s0&&s<d.s1&&a<=d.y1+1e-6&&b>=d.y0-1e-6);
/* station lines between s0 and s1 that respect all openings */
AL.stations=(s0,s1,step=.6)=>{
  const fix=new Set([s0,s1]); for(const d of AL.DOORS){fix.add(d.s0);fix.add(d.s1);} for(const w of AL.WIN){fix.add(w-.2);fix.add(w+.2);}
  let a=[...fix].filter(s=>s>=s0-1e-6&&s<=s1+1e-6).sort((x,y)=>x-y); a=a.filter((s,i)=>!i||s-a[i-1]>1e-4);
  const out=[a[0]]; for(let i=1;i<a.length;i++){const n=Math.ceil((a[i]-a[i-1])/step-1e-6); for(let k=1;k<=n;k++) out.push(lerp(a[i-1],a[i],k/n));}
  return out;
};

/* Interior light model. Lit from the ceiling cove (a line light along the aisle) and the window rows,
   worked out in aircraft space so it needs no real lights and stays put while the aircraft moves. */
AL.IU={uAcInv:{value:new T.Matrix4()},uCove:{value:new T.Color(1,1,1)},uDay:{value:new T.Color(1,1,1)}};
AL.interiorize=(m,glow=1)=>{
  m.envMapIntensity=.25; m.userData.interior=1;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,AL.IU,{uGl:{value:glow}});
    sh.vertexShader='uniform mat4 uAcInv;varying vec3 vAP,vAN;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 aP=vec4(transformed,1.);vec3 aN=objectNormal;
      #ifdef USE_INSTANCING
        aP=instanceMatrix*aP;aN=mat3(instanceMatrix)*aN;
      #endif
      mat4 aM=uAcInv*modelMatrix;vAP=(aM*aP).xyz;vAN=mat3(aM)*aN;`);
    sh.fragmentShader='uniform vec3 uCove,uDay;uniform float uGl;varying vec3 vAP,vAN;\n'+sh.fragmentShader
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 n=normalize(vAN);if(!gl_FrontFacing)n=-n;vec2 p=vec2(vAP.x,vAP.y-${AL.CY.toFixed(2)});
       vec2 c=vec2(0.,1.62)-p;float dc=length(c);float lc=(max(dot(n.xy,c/dc),0.)*.85+.15)*1.25/(.62+dc*.72);
       float up=.5+.5*n.y, wl=0.; for(int i=0;i<2;i++){vec2 w=vec2(i==0?-1.75:1.75,.55)-p;float dw=length(w);wl+=max(dot(n.xy,w),0.)/(dw+.3)*.5/(.35+dw*dw*.55);}
       float low=smoothstep(-.55,.75,p.y), ao=mix(.42,1.,low)*mix(.72,1.,up);
       totalEmissiveRadiance+=diffuseColor.rgb*uGl*ao*(uCove*(lc*.62+.13)+uDay*wl);}`)
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=.30;');};
  return m;
};
}
