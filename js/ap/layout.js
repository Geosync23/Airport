/* Puffin Bay airport: the single source of truth for WHERE things are. Pure data and maths: no THREE, runs in Node.
   World metres. +X east, +Z south (airside), -Z north (landside), Y up. yaw: 0 faces -Z (north); forward = (-sin yaw, 0, -cos yaw).
   Aircraft at stand i: origin (main gear) at (GX(i),0,0), yaw 0, nose towards the terminal.                       */
{
const A = typeof window==='undefined' ? (globalThis.AL=globalThis.AL||{}) : AL;
const L = A.L = {}, PI_=Math.PI;
const H = L.H = 198;                                 // x of the head-house centre line
L.D=72; L.DS=24;                                     // how far the land side (and check-in) and the security hall stand north of where they were first drawn. see L.LAND
L.F0=0; L.F1=4.35; L.F2=9.7;                         // ground, departures and concourse, tram mezzanine
L.NG=30; L.NA=14; L.GP=44; L.HERO=2;                 // gates (0..13 concourse A, 14..21 island B, 22..29 island C), pitch, index of the detailed aircraft's gate (x=0)
/* FRAMES. Concourse A is frame 0 (identity). Every side of an island is a copy of concourse A's cross-section in its own frame:
   local z means the same thing everywhere (-36 glass front, -58 shop fronts, -66 shop backs, 0 = aircraft stand, 75 departures lane, 118 arrivals lane).
   The simulation works in VIRTUAL coordinates: vx = k*VB + local x, vz = local z. L.world(vx,vz) gives the real place. s=-1 means turned by 180 degrees. */
L.VB=3000;
L.FR=[{k:0,s:1,ox:0,oz:0,g0:0,n:14,name:'A'},
  {k:1,s:-1,ox:84,oz:193,g0:14,n:4,name:'B',side:'N'},{k:2,s:1,ox:84,oz:325,g0:18,n:4,name:'B',side:'S'},
  {k:3,s:-1,ox:312,oz:193,g0:22,n:4,name:'C',side:'N'},{k:4,s:1,ox:312,oz:325,g0:26,n:4,name:'C',side:'S'}];
L.frOf = g => L.FR[g<14?0:1+((g-14)>>2)];
L.frAt = vx => L.FR[vx<1500?0:Math.min(4,Math.round(vx/L.VB))];
L.gl = i => i<14?(i-L.HERO)*L.GP:-66+((i-14)&3)*L.GP; // local x of gate i. A: -88..484. islands: -66,-22,22,66
L.gx = i => L.frOf(i).k*L.VB+L.gl(i);                // VIRTUAL x of gate i
L.world = (vx,vz,o)=>{ o=o||{}; const f=L.frAt(vx); o.x=f.ox+f.s*(vx-f.k*L.VB); o.z=f.oz+f.s*vz; o.r=f.s<0?Math.PI:0; return o; }; // o.r is added to yaw
L.virt  = (k,x,z,o)=>{ o=o||{}; const f=L.FR[k]; o.x=k*L.VB+f.s*(x-f.ox); o.z=f.s*(z-f.oz); return o; };
L.fm = k=>{ const f=L.FR[k]; return {x:f.ox-f.s*k*L.VB,z:f.oz,r:f.s<0?Math.PI:0,s:f.s}; };                       // virtual -> world as one rigid move: AL.M(x,0,z,0,r)
L.gateName = i => { const f=L.frOf(i); return f.name+(i<14?i+1:i<22?i-13:i-21); };
/* islands B and C: buildings of 192 x 60 m on the apron, floors F1 like concourse A, reached from A by the elevated air train */
L.ISL=[{name:'B',ox:84,frN:1,frS:2},{name:'C',ox:312,frN:3,frS:4}].map(i=>({...i,x0:i.ox-96,x1:i.ox+96,z0:229,z1:289,zm:259}));
L.islHalf=96; L.atrium=15;                           // half length; the middle |local x|<15 is open from the north side to the south side (garden atrium), shops fill the rest of the core
/* AIR TRAIN: two elevated tracks, one shuttle each (line 0: A-B, line 1: A-C). World metres.
   The main station is the top floor of the terminal, on its middle axis (x H): one leaves security (z -74), and four escalators rise straight ahead from (H,F1,-70.5) over the
   indoor tram's Central station to (H,15.2,-55.2). Island platform 15 m wide between the tracks, train middle at z -50, arched glass hall |x-H|<hw, z -73 .. -27, open to the south.
   The tracks leave through the arch, run dead straight between stands A7 and A8, cross both taxi lanes on one 112 m span (legs at z 38 and 150) and end between concourses B and C, which mirror each other about x H.
   Island stations: lobby at F1 with a door to each side of the concourse (z zm-14.5, zm+14.5), platform upstairs at F2. e: -1 west (B), +1 east (C). */
L.over=[{x:H,y:15.2,hw:11.9,z0:-70.5,z1:-55.2}];
L.air=(()=>{ const sm=(a,b,q)=>{q=Math.max(0,Math.min(1,(q-a)/(b-a)));return q*q*(3-2*q);}, C=()=>H, Y=z=>15.2-5.5*sm(146,234,z), O=()=>9, Z0=-71; // two dead straight tracks, 18 m apart
  const lines=[-1,1].map((e,j)=>{ const p=[]; let s=0; for(let z=Z0;z<=279;z++){ const x=C(z)+e*O(z),y=Y(z),q=p[p.length-1]; if(q)s+=Math.hypot(x-q[0],y-q[1],1); p.push([x,y,z,s]); }
    /* s (metres along the track) -> place. h: heading of travel away from A, pt: slope */
    const at=(v,o)=>{ let a=0,b=p.length-1; while(b-a>1){const m=(a+b)>>1;if(p[m][3]<=v)a=m;else b=m;} const A=p[a],B=p[b],f=(v-A[3])/(B[3]-A[3]),l=Math.hypot(B[0]-A[0],B[2]-A[2]); o.x=A[0]+(B[0]-A[0])*f;o.y=A[1]+(B[1]-A[1])*f;o.z=A[2]+(B[2]-A[2])*f;o.h=Math.atan2(-(B[0]-A[0]),-(B[2]-A[2]));o.pt=Math.atan2(B[1]-A[1],l); return o; };
    const sOf=z=>p[z-Z0][3], I=L.ISL[j], end=e<0?I.x1:I.x0;
    return {j,e,at,sA:sOf(-50),sI:sOf(259),sW:sOf(-36),X:z=>C(z)+e*O(z),Y,end,I,name:I.name,esc:end-e*1.75,wait:end-e*5.7,track:end-e*9}; });
  return {x:H,C,O,lines,zA:-50,yA:15.2,yI:9.7,car:12,n:3,len:36,z0:38,z1:150,doors:[-16,-12,-8,-4,0,4,8,12,16],legs:[[1,2.8],[38,3.4],[150,3.4]],piers:[180,206]}; })();
L.air.feet=[...L.air.legs.flatMap(([z,w])=>[[L.air.C(z)-w,z],[L.air.C(z)+w,z]]),...L.air.lines.flatMap(N=>[...L.air.piers.map(z=>[N.X(z),z]),...[-13,13].map(z=>[N.end-N.e*9,259+z]),...[-15,-5,5,15].map(z=>[N.end-N.e*6.4,259+z])])]; // every column that stands on the apron
/* bag tunnel portals (virtual): tug trains drive into a dark shed and come out at another one. one in frame 0 at each end, one for each island side */
L.portal=[{x:-128,z:-22},{x:3000-112,z:-22},{x:6000-112,z:-22},{x:9000-112,z:-22},{x:12000-112,z:-22}]; // sheds 7 wide (z), 12 long (x), open towards +x (local)

/* ---- terminal volumes (x0,x1,z0,z1; z0 north) ---- */
L.con  = {x0:-114,x1:510,z0:-70,z1:-36};             // concourse, floor F1; ground floor under it is back-of-house
L.hh   = {x0:H-100,x1:H+100,z0:-204,z1:-70};         // head house: security + check-in on F1, baggage claim on F0
L.roof = {con:15.4, hh:13.5, ground:4.0};            // structural heights: concourse roof (tram fits under), head-house roof, slab underside of F1
L.spine= {z0:-58,z1:-49.5};                          // concourse walking zone; holdrooms z -49..-37; shops z -70..-58
L.holdZ= [-48.5,-46.9,-43.5,-41.9];                  // seat rows of a holdroom: rows 0,1 back to back, rows 2,3 back to back. even rows face north(-z), odd face south(+z)
L.seatX= Array.from({length:18},(_,k)=>-15.4+k*.72+(k>8?2.2:0)); // seat x offsets from the gate centre, gap in the middle
L.gateDesk = i=>({x:L.gx(i)+7.5,z:-39.4});           // podium; boarding queue runs from (gx-4,-40.5) north then west
L.gateDoor = i=>({x:L.gx(i)-13.5,z:-36.2});          // door through the glass to the fixed bridge
/* glass jet bridge i: door -> rotunda -> cab at the aircraft's L1 door. All floors: F1 at the door, 3.44 at the cab */
L.jet = i => { const g=L.gx(i); return {door:[g-13.5,4.35,-36], rot:[g-13.5,4.2,-25.5], cab:[g-3.55,3.46,-12.76], park:[g-11.6,3.7,-19.6]}; };  // cab: extended end of tunnel; park: retracted

/* SHOPS. fronts at z=-58, backs at z=-66. Behind them in concourse A: a service corridor z -66..-70.
   kind drives behaviour (food, coffee, bar, shop, books, duty, pharmacy, kids, lounge, charge, toilet); style is the look; items are the menu/shelf labels and what people buy */
const BR=L.BRANDS={};
const br=(name,kind,style,color,color2,items)=>BR[name]={name,kind,style,color,color2,items:items.split('|').map(q=>{const i=q.lastIndexOf(' ');return [q.slice(0,i),+q.slice(i+1)];})};
br('Restrooms','toilet','toilet',0x5b7f95,0xf4f7f7,'- 0');
br('Beak & Bean','coffee','coffee',0x7a4a2e,0xf3e3c8,'Flat white 4.2|Oat latte 4.8|Iced tea 3.6|Hot chocolate 4.4|Banana bread 3.9');
br('Kettle Point','coffee','tea',0x2f6f62,0xf2efe0,'Pot of tea 3.8|Matcha latte 5.1|Ginger brew 4.2|Shortbread 2.9');
br('Tide Pool Ramen','food','ramen',0xd9482b,0x2b2320,'Miso ramen 13.5|Shrimp ramen 15|Gyoza 7.5|Soft egg 2');
br('Crumb Bakery','food','bakery',0xe0a63a,0xfff3d9,'Cinnamon roll 4.5|Cheese toastie 8.5|Croissant 3.9|Apple turnover 4.2');
br('Runway Burger','food','burger',0xc8322b,0xf6cf4f,'Cheeseburger 9.5|Chicken burger 9.9|Chips 4|Milkshake 6');
br('Noodle Tug','food','noodle',0xd9482b,0xf5e6c4,'Pad thai 12.5|Dan dan noodles 12|Spring rolls 6.5');
br('Taco Taxiway','food','taco',0x2f9e8f,0xf6c445,'Fish taco 5.5|Bean burrito 9.5|Nachos 7|Lime soda 3.5');
br('Fjord Pizza','food','pizza',0xb8402a,0xf4ead6,'Margherita slice 5.5|Mushroom slice 6|Garlic knots 4.5');
br('Rollway Sushi','food','sushi',0x23424d,0xf28a5b,'Salmon roll 9.5|Veggie roll 7.5|Miso soup 3.5');
br('Leaf & Loaf','food','salad',0x5f9e4a,0xf7f5e6,'Grain bowl 11|Soup and roll 8.5|Green juice 6.5');
br('Ring Road Doughnuts','food','donut',0xe78fa8,0x6b3b2a,'Glazed ring 3.2|Jam doughnut 3.5|Box of six 16');
br('Cloud Nine Gelato','food','gelato',0x7cc4d8,0xfdf3f0,'Two scoops 5.5|Pistachio cone 4.5|Affogato 6');
br('Griddle & Go','food','waffle',0xf0b13a,0x4a3226,'Waffle 7.5|Pancake stack 8.5|Bacon roll 6.5');
br('The Holding Pattern','bar','bar',0x4a2f5e,0xd9a441,'Ginger ale 4|Tomato juice 4|Small lager 6.5|Olives 4.5');
br('Oyster & Oar','bar','seafood',0x1f4e6b,0xe9dfc8,'Oysters 14|Fish pie 13|Sparkling water 3.5');
br('Paper Plane Books','books','books',0x2d6a4f,0xf2ead6,'Crime novel 11.9|Crossword book 6.5|Travel guide 17.5|Bookmark 2.5');
br('Hold the Press','books','news',0xc9332c,0xffffff,'Newspaper 3|Magazine 6.9|Chewing gum 1.8|Postcard 1.5');
br('Burrow Gifts','shop','gifts',0xf2742b,0x1b2a49,'Knitted puffin 14|Snow globe 12.5|Keyring 6|Tea towel 9');
br('Tail Fin Toys','shop','toys',0xf2742b,0x33a5c8,'Toy aeroplane 15|Wooden train 22|Bouncy ball 3|Kite 13.5');
br('Knit & Sweater Co','shop','knit',0x9c4668,0xf4e9dc,'Wool jumper 68|Bobble hat 19|Mittens 16');
br('Volt & Jolt','shop','tech',0x20262e,0x3ad0c0,'Headphones 59|Travel adapter 18|Phone cable 14|Power bank 32');
br('Carry-On Co','shop','luggage',0x3f5f86,0xf0b033,'Cabin case 89|Neck pillow 16|Luggage tag 7|Packing cubes 21');
br('Petal Post','shop','florist',0x5f8f5a,0xf3b8c6,'Bunch of tulips 14|Potted fern 11|Rose 4.5');
br('Shade Store','shop','glasses',0xe7b33c,0x22303a,'Sunglasses 42|Reading glasses 18|Glasses case 8');
br('Time Zone','shop','watches',0x2a2f3a,0xd9b45a,'Wrist watch 85|Alarm clock 19|Watch strap 14');
br('Duty Free Cove','duty','duty',0x1b2a49,0xd9b45a,'Perfume 58|Box of chocolates 14|Bottle of gin 27|Face cream 33');
br('Window Seat Pharmacy','pharmacy','pharmacy',0x3aa36f,0xffffff,'Ear plugs 4.5|Sun cream 9|Travel sweets 3.5|Plasters 3');
br('Little Wings Play','kids','kids',0x33a5c8,0xf6cf4f,'A go on the slide 0');
br('Colony Lounge','lounge','lounge',0x8c6d3f,0x23333a,'A quiet chair 0');
br('Layover Spa','lounge','spa',0x7fa39a,0xf3ece0,'Massage chair 0');
br('Plug-in Point','charge','charge',0x3558c4,0xf0f4ff,'A phone charge 0');
const U=L.units=[], NK=L.nooks=[];                   // nooks: the gaps between shops: {x,w,t} t: plant, vending, water, art, phones, bench, cash
const row=(k,x0,x1,list)=>{ let n=0; const sum=list.reduce((a,q)=>a+q[1],0), g=(x1-x0-sum)/(list.filter(q=>q[0][0]==='*').length||1); let x=x0; const B=k*L.VB;
  for(const [name,w0] of list){ if(name[0]==='*'){const w=w0+g; if(w<.3)throw new Error('row too long '+k+' '+x0+' '+g); NK.push({x:B+x+w/2,w,t:name.slice(1),fr:k});x+=w;continue;} const b=BR[name]; U.push({id:U.length,x:B+x+w0/2,w:w0,kind:b.kind,name,color:b.color,color2:b.color2,style:b.style,items:b.items,z:-58,back:-66,fr:k}); x+=w0; } };
row(0,-113,143.4,[['Restrooms',12],['Hold the Press',7],['*bench',2],['Beak & Bean',8],['Tide Pool Ramen',10],['Shade Store',6.5],['*plant',2],['Paper Plane Books',10],['Cloud Nine Gelato',7],['*art',2],['Burrow Gifts',10],['Volt & Jolt',8],['Restrooms',12],['*water',2],['Crumb Bakery',10],['The Holding Pattern',11],['Petal Post',6],['*bench',2],['Little Wings Play',13],['Window Seat Pharmacy',9],['Rollway Sushi',9],['*vending',2],['Runway Burger',11],['Carry-On Co',8],['Restrooms',12],['*art',2],['Kettle Point',8],['Ring Road Doughnuts',7],['Knit & Sweater Co',8],['*phones',2]]);
row(0,150.6,167,[['Duty Free Cove',15],['*art',.4]]); row(0,229,245.4,[['*art',.4],['Duty Free Cove',15]]);
row(0,252.6,509,[['*cash',2],['Griddle & Go',9],['Hold the Press',7],['Noodle Tug',10],['*plant',2],['Restrooms',12],['Time Zone',6.5],['Tail Fin Toys',10],['Leaf & Loaf',9],['*bench',2],['Beak & Bean',8],['Shade Store',6.5],['Colony Lounge',16],['*water',2],['Taco Taxiway',10],['Volt & Jolt',8],['Restrooms',12],['*vending',2],['Plug-in Point',9],['Paper Plane Books',10],['Oyster & Oar',11],['*art',2],['Fjord Pizza',10],['Petal Post',6],['Knit & Sweater Co',8],['Layover Spa',10],['*bench',2],['Burrow Gifts',9],['Restrooms',12],['*phones',2]]);
row(1,-88,-15,[['*vending',1],['Restrooms',12],['Fjord Pizza',10],['Hold the Press',7],['*bench',2],['Tail Fin Toys',9],['Beak & Bean',8],['*plant',1]]); row(1,15,88,[['*plant',1],['Runway Burger',11],['Window Seat Pharmacy',9],['*water',1],['Kettle Point',8],['Time Zone',6.5],['Restrooms',12],['Plug-in Point',9],['*bench',1]]);
row(2,-88,-15,[['*bench',1],['Restrooms',12],['Colony Lounge',16],['*art',1],['Volt & Jolt',8],['Ring Road Doughnuts',7],['*plant',1]]); row(2,15,88,[['*plant',1],['The Holding Pattern',11],['Noodle Tug',10],['Paper Plane Books',9],['*water',1],['Little Wings Play',13],['Restrooms',12],['*vending',1]]);
row(3,-88,-15,[['*water',1],['Restrooms',12],['Taco Taxiway',10],['Carry-On Co',8],['*bench',2],['Cloud Nine Gelato',7],['Beak & Bean',8],['*plant',1]]); row(3,15,88,[['*plant',1],['Duty Free Cove',14],['Griddle & Go',9],['*art',1],['Restrooms',12],['Layover Spa',10],['Petal Post',6],['*bench',1]]);
row(4,-88,-15,[['*bench',1],['Restrooms',12],['Leaf & Loaf',9],['Burrow Gifts',10],['*art',1],['Kettle Point',8],['Shade Store',6.5],['*plant',1]]); row(4,15,88,[['*plant',1],['Oyster & Oar',11],['Tide Pool Ramen',10],['Hold the Press',7],['*water',1],['Plug-in Point',9],['Knit & Sweater Co',8],['Restrooms',12],['*vending',1]]);
/* where everything stands inside a unit. till: where the paying customer stands (counter front .7 further north, staff 1.9 further north). All absolute virtual x and z.
   tables: two chairs each at x +-.62. walls: outer walls at x +-w/2. */
const PLAN=new Map();
L.unitPlan=u=>{ let q=PLAN.get(u.id); if(q)return q; const lx=u.x-u.w/2,rx=u.x+u.w/2,k=u.kind; q={tables:[],spots:[],stalls:[],sinks:[],till:null}; PLAN.set(u.id,q);
  if(k==='toilet'){ for(const s of [-1,1]){ for(let i=0;i<4;i++){const x=u.x+s*(1.05+i*1.25);q.stalls.push([x,s]);q.spots.push({x,z:-65,yaw:0,sit:0});} for(let i=0;i<3;i++){const x=u.x+s*(2.1+i*1.15);q.sinks.push([x,s]);q.spots.push({x,z:-60.3,yaw:Math.PI,sit:0,sink:1});} } return q; } // stalls 1.2 wide, z -66..-64.3, doors at z -64.3. sinks against the inside of the front wall z -59.4. way in: |x-u.x|<.85 at the front. middle partition x=u.x from z -62.3 north
  if(k==='food'||k==='coffee'||k==='bar'){ q.till={x:rx-2.1,z:-62.5}; const cols=Math.max(1,Math.floor((u.w-4.7)/2.05)); for(let r=0;r<3;r++)for(let c=0;c<cols;c++){const tx=lx+1.35+c*2.05,tz=-60-r*2.15;q.tables.push([tx,tz]);for(const s of [-1,1])q.spots.push({x:tx+s*.62,z:tz,yaw:s>0?Math.PI/2:-Math.PI/2,sit:1,tx,tz});} return q; } // counter z -63.2..-63.9 from x rx-4.1 to rx-.3; kitchen/bar back z -64.8..-66
  if(k==='lounge'||k==='charge'){ if(k==='lounge')q.till={x:rx-1.8,z:-62.5}; const w=u.w-(k==='lounge'?4.4:.8),cols=Math.floor(w/2.3); for(let r=0;r<3;r++)for(let c=0;c<cols;c++){const tx=lx+1.5+c*2.3,tz=-60-r*2.2;q.tables.push([tx,tz]);for(const s of [-1,1])q.spots.push({x:tx+s*.68,z:tz,yaw:s>0?Math.PI/2:-Math.PI/2,sit:1,tx,tz});} return q; }
  if(k==='kids'){ q.till={x:rx-1.6,z:-59.8}; for(const [a,z] of [[1.6,-59.4],[3.6,-60.2],[5.6,-59.4],[2.4,-62.2],[6.4,-62.4],[8.4,-60.6]])if(a<u.w-2)q.spots.push({x:lx+a,z,yaw:0,sit:0}); return q; }
  q.till={x:rx-1.5,z:-63.6}; for(const z of [-59.7,-61.3,-62.9])q.spots.push({x:lx+1.05,z,yaw:Math.PI/2,sit:0}); for(let x=lx+1.5;x<rx-3.1;x+=1.25)q.spots.push({x,z:-64.9,yaw:0,sit:0}); // shelves: along the left wall (to x lx+.45), along the back wall (z -66..-65.55), till counter z -64.3..-64.9 x rx-2.6..rx-.3
  if(u.w>=7.5){ q.gondola={x:u.x-.1,z0:-62.7,z1:-59.9,w:.8}; for(const z of [-60.6,-62]){q.spots.push({x:u.x+.85,z,yaw:Math.PI/2,sit:0});q.spots.push({x:u.x-1.05,z,yaw:-Math.PI/2,sit:0});} }
  return q; };
L.unitCounter = u=>{ const t=L.unitPlan(u).till||{x:u.x,z:-62.5}; return {x:t.x,z:t.z-.7}; };
L.unitQueue = (u,k)=>{ const t=L.unitPlan(u).till||{x:u.x,z:-62.5}, n=Math.max(1,Math.floor((-58.7-t.z)/.92)); return k<=n?{x:t.x,z:t.z+k*.92,yaw:0}:{x:t.x-1,z:t.z+Math.max(0,2*n+1-k)*.92,yaw:Math.PI}; };
L.unitSpots = u=>L.unitPlan(u).spots;

/* tram: elevated line inside the concourse, over the front of the spine */
L.tram = {z:-55.6,y:L.F2,stops:[-60,H,452],x0:-78,x1:470,len:24};          // beam y F2-1.0, car floor F2. platforms at F2 on the SOUTH side: x stop-15..stop+15, z -53.8..-50.6
L.tramStair = k=>({x:L.tram.stops[k]+26,z:-52.2,topX:L.tram.stops[k]+15.5}); // escalator pair: foot (x,F1,z), top (topX,F2,z)
L.tramPlat = k=>({x:L.tram.stops[k],z:-52.4});

/* head house, floor F1 */
L.lanes = Array.from({length:12},(_,k)=>({x:H-36.3+k*6.6,z0:-116,z1:-99}));     // security lanes, walked north -> south. belt+X-ray at x+1.5, body scanner at (x-1,-83.5), divest z -91..-86, collect z -81..-76
L.docs  = Array.from({length:9},(_,k)=>({x:H-14.8+k*3.7,z:-122}));            // document check podiums
L.secQ  = {x0:H-22,x1:H+22,z0:-135,z1:-124.5,rows:7};                      // serpentine, rows 1.5 m apart, enters at (x0,z0), leaves at z1
L.secQAt= d=>{ const w=L.secQ.x1-L.secQ.x0, r=Math.min(6,Math.floor(d/w)), f=Math.min(1,(d-r*w)/w); // d metres from the FRONT of the queue
  return {x:(r%2)?L.secQ.x0+f*w:L.secQ.x1-f*w, z:L.secQ.z1-r*1.6, yaw:(r%2)?Math.PI/2:-Math.PI/2}; };
L.desks = []; for(const s of [-1,1]) for(let k=0;k<12;k++) L.desks.push({id:L.desks.length,x:H+s*(61+k*3.2),z:-179,side:s}); // agent stands at z-(-1.2)= -105.8 facing north; passenger at z=-108.4; scale and belt just to the +x side (x+1.1); collector belt at z=-104.4
L.kiosks= []; for(const s of [-1,1]) for(let k=0;k<8;k++) L.kiosks.push({x:H+s*(26+Math.floor(k/2)*4),z:-192.5+(k%2)*2.2,yaw:(k%2)?0:Math.PI});
L.doors1= [H-62,H-24,H,H+24,H+62];                  // kerb doors on F1 at z=-132 (the middle one leads to the sky bridge)
L.exitX = [H-51,H+51];                              // one-way exits from the concourse: down escalator, top (x,F1,-72.5) foot (x,F0,-84)
L.upX   = [H-46,H+46];                              // land-side escalators F0<->F1: foot (x,F0,-114) top (x,F1,-125). walkable both ways (a pair, .9 m either side)
/* baggage claim F0 */
L.car   = [-80,-40,0,40,80].map((d,i)=>({id:i,x:H+d,z:-122,hx:10,hz:2.6}));   // race-track carousels, centre and half sizes; fed from above/behind at (x,z=-95.4)
L.carLen= 2*(2*(10-2.6))+2*Math.PI*2.6;
L.carAt = (c,s)=>{ const r=c.hz,l=c.hx-r,P=L.carLen; s=((s%P)+P)%P; if(s<2*l) return {x:c.x-l+s,z:c.z-r,yaw:-Math.PI/2}; s-=2*l; if(s<Math.PI*r){const a=-Math.PI/2+s/r;return{x:c.x+l+r*Math.cos(a),z:c.z+r*Math.sin(a),yaw:-a+Math.PI};} s-=Math.PI*r; if(s<2*l) return{x:c.x+l-s,z:c.z+r,yaw:Math.PI/2}; s-=2*l; const a=Math.PI/2+s/r; return{x:c.x-l+r*Math.cos(a),z:c.z+r*Math.sin(a),yaw:-a+Math.PI}; };
L.doors0= [H-62,H-24,H+24,H+62];                    // arrivals doors on F0 at z=-132

/* baggage hall F0 (under concourse + front of head house): x H-100..H+100, z -82..-38. Every belt is a polyline [x,y,z]; bags ride at y+.0 (belt top) */
L.bhs = {x0:H-100,x1:H+100,z0:-82,z1:-37};
const by=.95;
L.belts = {
  colW:[[H-98,5.0,-176.4],[H-56,5.0,-176.4]], colE:[[H+98,5.0,-176.4],[H+56,5.0,-176.4]],                              // behind the check-in desks (F1 +.65)
  dropW:[[H-56,5.0,-176.4],[H-56,5.0,-173],[H-56,3.3,-165],[H-56,3.3,-84],[H-56,by,-77]], dropE:[[H+56,5.0,-176.4],[H+56,5.0,-173],[H+56,3.3,-165],[H+56,3.3,-84],[H+56,by,-77]],
  edsW:[[H-56,by,-77],[H-50,by,-77],[H-34,by,-77],[H-28,by,-77],[H-28,by,-66.5]], edsE:[[H+56,by,-77],[H+50,by,-77],[H+34,by,-77],[H+28,by,-77],[H+28,by,-66.5]], // scanner tunnel centred at x = H-/+42
};
L.eds   = [H-42,H+42]; L.inspect = [{x:H-42,z:-72.6},{x:H+42,z:-72.6}];      // level 3 search tables
L.loop  = {x:H,z:-61,hx:78,hz:5.5}; L.loopLen=2*(2*(78-5.5))+2*Math.PI*5.5;   // tilt-tray sorter, belt height .95, runs like carAt (s=0 at north-west corner, eastwards along the north side)
L.loopAt= s=>{ const r=5.5,l=72.5,P=L.loopLen; s=((s%P)+P)%P; if(s<2*l) return{x:H-l+s,z:-66.5,yaw:-Math.PI/2}; s-=2*l; if(s<Math.PI*r){const a=-Math.PI/2+s/r;return{x:H+l+r*Math.cos(a),z:-61+r*Math.sin(a),yaw:-a+Math.PI};} s-=Math.PI*r; if(s<2*l) return{x:H+l-s,z:-55.5,yaw:Math.PI/2}; s-=2*l; const a=Math.PI/2+s/r; return{x:H-l+r*Math.cos(a),z:-61+r*Math.sin(a),yaw:-a+Math.PI}; };
L.chute = i=>({x:H-66.7+i*4.6,z0:-55.5,z1:-49.5});      // one per gate: slides from the loop (y .95) to the make-up table (y .7)
L.makeup= i=>({x:H-66.7+i*4.6,z:-44.5});                // where that gate's bag carts stand while being filled (train heads east-west? no: tug+carts park along z, nose south, at x)
L.ebs   = {x0:H-20,x1:H+20,z:-79.5};                 // early bag store rack
L.inb   = [-80,-40,0,40,80].map((d,i)=>({id:i,x:H+d,pts:[[H+d,by,-40.5],[H+d,by,-46],[H+d,3.3,-53],[H+d,3.3,-114],[H+d,1.4,-119.4]]})); // arrivals: tug unloads at z=-40.5, belt climbs over the sorter, drops on carousel i
L.bagDoors = Array.from({length:14},(_,i)=>H-65+i*10);// openings in the south wall of the hall at z=-36 (roller doors, always up)

/* ---- land side ---- */
L.kerb = {z0:-146,z1:-134,x0:H-110,x1:H+110,ramp:90}; // elevated departures road (y F1) with ramps down at both ends; the arrivals road (y 0) runs underneath
L.lot  = {x0:H-130,x1:H+130,z0:-250,z1:-168};         // surface car park: rows below
L.rowsP= []; for(let r=2;r<4;r++) for(const s of [0,1]) for(let k=0;k<76;k++){ const x=H-128+k*3+(k>37?28:0); if(x>H+127||r===2&&(s?Math.abs(Math.abs(x+1.5-H)-56)<18:Math.abs(Math.abs(x+1.5-H)-68)<5.2)) continue; L.rowsP.push({x:x+1.5,z:-176-r*20-s*5.4+2.7,yaw:s?Math.PI:0}); }
/* upper decks of the car park, one at each end (s -1 west, 1 east). A ramp on the inner side, in and out keep right; stairs beside it. Real parking bays like those below, see AL.L.LAND.bay in layout.js */
L.deckP={y:3.3,x0:72,x1:130,z0:-209.6,z1:-249,ais:[-219.8,-238.6],turn:124.4,foot:74.2,stair:{top:71.6,foot:64.6,z:-213.3},rows:[{z:-213.2,yaw:Math.PI,a:0,x:77.4,n:18},{z:-226.4,yaw:0,a:0,x:77.4,n:15},{z:-232,yaw:Math.PI,a:1,x:77.4,n:15},{z:-245.2,yaw:0,a:1,x:74.4,n:19}]};
L.lotAisle = r=>-166.5-r*20-(0);                      // z of the driving aisles, r 0..4 (aisle r serves the stalls beside it)
L.bridge = {x:H,w:7,z0:-276,z1:-132,y:L.F1};          // glazed sky bridge at F1: kerb door -> lot stairs at z=-209 -> station
L.lotStair = {x:H,z:-209,foot:H+12,top:H+3.2};            // escalator/stair from the car park: foot (foot,0,z) top (top,F1,z)
L.railStair= [H-14,H+14];                             // foot (x,1.05,-276) on the platform, top (H-+3,F1,-274)
L.kerbSlot = k=>({x:H-99+k*13.2,z:-136.6});           // 16 drop-off bays on the viaduct
L.gateQ = (i,d)=>{const g=L.gx(i);return d<9.6?{x:g+10,z:-39.6-d,yaw:Math.PI}:{x:g+10-(d-9.6),z:-49.3,yaw:-Math.PI/2};}; // boarding queue; scan at (g+10,-38.6), then west along z=-38 to the door
L.apuWalk=0;
L.rail = {tracks:[-270,-282],plat:{x0:H-60,x1:H+60,z0:-280.4,z1:-271.6,y:1.05},x0:-1500,x1:1700,len:88}; // commuter line; platform is an island; escalators from the bridge end (x,F1,-274) to platform (x+-12)
L.roadZ = {main:[-153,-157.5],arr:[-137,-141.5]};     // ground roads, eastbound. main road x -420..820
L.road  = {x0:-900,x1:1180,z0:-162,z1:-149};
L.taxiRank = {x:H+60,z:-137}; L.busStop={x:H-70,z:-137};
/* car paths, all one-way west -> east: 'dep' = main road, ramp up, kerb, ramp down; 'arr' = under the viaduct; 'park' = into the lot */
L.carPath = {
  out2:[[H+112,0,-140.3],[H+126,0,-147.5],[H+160,0,-154.4],[1180,0,-154.4]],
  dep:[[-900,0,-153],[H-215,0,-153],[H-200,0,-146],[H-190,0,-140],[H-110,4.35,-140],[H+110,4.35,-140],[H+190,0,-140],[H+200,0,-146],[H+215,0,-151.2],[1180,0,-151.2]],
  arr:[[-900,0,-157.5],[H-160,0,-157.5],[H-128,0,-150],[H-112,0,-140.3],[H+112,0,-140.3],[H+128,0,-150],[H+160,0,-157.5],[1180,0,-157.5]],
  parkIn:[[-900,0,-157.5],[H-150,0,-157.5],[H-137,0,-163],[H-137,0,-170]], parkOut:[[H+138.8,0,-170],[H+138.8,0,-163],[H+151,0,-157.5],[1180,0,-157.5]], rideOut:[[H+135.2,0,-170],[H+135.2,0,-161.5],[H+148,0,-154.4],[1180,0,-154.4]] };   /* two lanes out: parked cars, app rides */

/* THE KERBS, both levels (land-side z, x from H unless noted). Upstairs: drop-off road, planted median, outer drop-off road. Ground: taxis and friends, shuttle island, main road, and the pickup centre
   (three roadways between islands, app-ride rows A to E) in front of the car park. zebras: [x, half width, z0, z1, level], everything on wheels gives way there. Simulation: simcurb.js, drawing: w_curb.js */
L.curb={ med:[-149.6,-146], out:[-160.4,-149.6], outZ:-151.1, outLane:-154.8, outX:[-66,-52.8,-39.6,-26.4,-13.2,13.2,26.4,39.6,52.8,66].filter(x=>Math.abs(x)>9), up:[-52.8,0,52.8], x0:-92,x1:92,
  isl:[-149.2,-144.4], islZ:-146.9, busZ:-150.7, low:[-62,-27,27], shut:[[-94,'Harbour hotels',0xc0486a],[-80,'Long stay P3',0x2c66b8],[-48,'Long stay P4',0x3a78b8],[-37,'Car rental',0xe06a2c],[39,'Old Harbour',0xd07a35],[52,'University',0x2f7d4f],[66,'Ferry port',0x12868a],[80,'Airport staff',0x59656c]].map(([x,n,c],i)=>({x,n,c,i})),
  rideZ:[-170.2,-181.8,-193.2], rideIsl:[[-178.2,-173.8],[-189.6,-185.4],[-203.4,-196.8]], rows:[{k:'A',z:-172.5,ai:0,isl:-175.2},{k:'B',z:-179.5,ai:1,isl:-176.9},{k:'C',z:-184.1,ai:1,isl:-186.6},{k:'D',z:-190.9,ai:2,isl:-188.4},{k:'E',z:-195.5,ai:2,isl:-198}], stalls:[-1,1].flatMap(s=>Array.from({length:10},(_,i)=>s*(36+i*8.7))).sort((a,b)=>a-b), rideX:[-27,27], col:[0x8b3b78,0x2f8f93,0xd07a35,0x3a4aa0,0x5b8f4c], deck:[72,130] };
L.zebras=[...L.curb.up.flatMap(x=>[[x,3,-145.4,-135.4,4],[x,3,-160.4,-149.6,4]]),...L.curb.low.map(x=>[x,2.4,-144.4,-135.2,3]),...[-27,27].map(x=>[x,2.4,-162,-149.2,3]),...[-27,27].flatMap(x=>L.curb.rideZ.map(z=>[x,2.4,z-3.6,z+3.6,3]))].map(([x,w,z0,z1,lvl])=>({x:H+x,w,z0,z1,lvl,on:0}));
/* garage P2 west of the car park and garage P1 east of it. ent, exit: x of the drives. both are joined to the sky bridge by footbridges at z L.link.z on F1 */
L.garage={x0:-62,x1:42,z0:-250,z1:-177,ent:-44,exit:26}; L.link={z:-186.5};
L.gar2={x0:354,x1:458,z0:-250,z1:-177,ent:372,exit:444};
/* CAR RENTAL CENTRE, 750 m down the road. Shuttles go round: terminal stop, main road, front of the building (heading west), then the busway behind everything back to x way.jx and the main road.
   hall: x0,x1,z0 (north), z1 (south). desks: x of the four counters. rows: ready cars, two aisles. ret: lanes where cars come back. out: x of the exit lane. Simulation simrent.js, drawing w_rent.js */
L.rental={x0:886,x1:1037,z0:-262,z1:-165, hall:{x0:900,x1:972,z0:-215.5,z1:-186}, door:[926,950], north:938, side:-198, desks:[911,922.5,953.5,965], cz:-208.5, kiosk:[[934.5,-201.6],[938,-201.6],[941.5,-201.6]],
  curb:-184.5, lane:-180.3, in:986, west:894, stop:940, ret:[1003,1009.5,1016], retZ:-195, out:1027, booth:-188, aisle:[-227.4,-244.4], rows:[{z:-221.6,yaw:Math.PI,a:0},{z:-233.2,yaw:0,a:0},{z:-238.6,yaw:Math.PI,a:1},{z:-250.2,yaw:0,a:1}], bx:[906,992], gap:4.2, way:{z:-258.5,jx:50}, tstop:3};
{ const R=L.rental; R.bays=[]; for(const r of R.rows) for(let x=R.bx[0];x<=R.bx[1];x+=3) if(Math.abs(x-R.north)>R.gap) R.bays.push({x,z:r.z,yaw:r.yaw,a:r.a}); }
/* HARBOUR LINK: the elevated train outside. a closed loop, keep right: eastbound track z -162, westbound z -172, island platforms between them, turning loops at both ends.
   four stops: J Harbour Junction (metro, Coast Line, coaches), P3 long stay, T terminal (built over the sky bridge), E hotel and P4. floor y 11.2; a mezzanine at F1 under every platform, escalators at x +-6.5 .. +-18 */
L.lk=(()=>{ const y=11.2,z=-167,o=5,stops=[{id:'J',n:'Harbour Junction',x:-700},{id:'P',n:'Long stay P3',x:-176},{id:'T',n:'Terminal',x:H},{id:'E',n:'Hotel and P4',x:612}], W=-762,E=674,r=14,p=[]; const add=(x,z)=>p.push([x,z]), sm=q=>q*q*(3-2*q);
  for(let x=W;x<E;x+=4) add(x,-162); for(let i=0;i<=16;i++){const a=PI_/2-PI_*i/16; add(E+r*Math.cos(a),-176+r*Math.sin(a));} for(let q=1;q<=10;q++) add(E-4*q,-190+18*sm(q/10)); for(let x=E-44;x>W+40;x-=4) add(x,-172); for(let q=0;q<=10;q++) add(W+40-4*q,-172-18*sm(q/10)); for(let i=1;i<=16;i++){const a=-PI_/2-PI_*i/16; add(W+r*Math.cos(a),-176+r*Math.sin(a));}
  const S=[0]; for(let i=1;i<p.length;i++) S.push(S[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); const LT=S[S.length-1];
  const at=(v,o)=>{ v=((v%LT)+LT)%LT; let a=0,b=S.length-1; while(b-a>1){const m=(a+b)>>1;if(S[m]<=v)a=m;else b=m;} const A=p[a],B=p[b],f=(v-S[a])/(S[b]-S[a]); o.x=A[0]+(B[0]-A[0])*f;o.z=A[1]+(B[1]-A[1])*f;o.y=y;o.pt=0;o.h=Math.atan2(-(B[0]-A[0]),-(B[1]-A[1])); return o; };
  const find=(x,w)=>{ for(let i=1;i<p.length;i++) if((w?p[i][1]===-172&&p[i-1][1]===-172:p[i][1]===-162&&p[i-1][1]===-162)&&(p[i][0]-x)*(p[i-1][0]-x)<=0) return S[i-1]+Math.abs(x-p[i-1][0]); };
  const halts=[...stops.map((q,k)=>({k,dir:1,s:find(q.x,0)})),...stops.map((q,k)=>({k,dir:-1,s:find(q.x,1)}))].sort((a,b)=>a.s-b.s);
  return {y,z,o,stops,p,S,LT,at,halts,hw:26}; })();
L.jn={plat:{x0:-800,x1:-704,z0:-211.8,z1:-198.2,y:1.05},tracks:[-196.6,-213.4],stop:[-740,-752],cut:-912,esc:{foot:[-709.5,1.05,-205],top:[-702.6,4.35,-205]},brX:-700}; // platform between metro (north of... z -196.6) and Coast Line; both come out of the motorway bank at x -893 and end here
/* long stay car parks: the row next to the road is used by simulated cars. ent, ex: drives; ais: z of the aisle; z: stalls */
L.P3={ent:-240,ex:-112,ais:-176,z:-182.3,yaw:0,xs:[]}; for(let x=-254.5;x<-98;x+=3) if(Math.abs(x+176)>6) L.P3.xs.push(x);
L.P4={ent:718,ex:864,ais:-176,z:-182.3,yaw:0,xs:[]}; for(let x=703.5;x<876;x+=3) L.P4.xs.push(x);
L.PW={ent:-222,ex:-156,ais:-131,z:-123.5,yaw:Math.PI,south:1,xs:[]}; for(let x=-224.5;x<-152;x+=3) L.PW.xs.push(x);
/* ---- airside ---- */
L.svc  = {z0:-36,z1:-27.6,e:-30,w:-33.6};             // service road along the terminal face; east lane, west lane
/* WORLD z of the taxi lanes, all westbound. 75: departures of A, arrivals of the islands' north side. 118: arrivals of A, departures of the north side. 400/443: departures/arrivals of the south side */
L.lanesZ=[75,118,400,443]; L.lane = {z:75}; L.twyA={z:118,x0:-212,x1:960};
L.conn = {dep:-200,arr:900};                          // connector to runway 09L (x=-200, southbound); arrivals cross 09L northbound at x=900
L.rwL  = {z:555,x0:-260,x1:2300,w:45}; L.rwR={z:755,x0:-260,x1:2300,w:45}; // 09L departures, 09R arrivals. both land and take off towards +X
L.exitR= {x0:830,x1:900};                             // rapid exit from 09R curving north on to x=900
L.apron= {x0:-165,x1:560,z0:-27.6,z1:461};            // everything here is paved
/* depots, all reached from the service road */
L.depot= {gse:{x:-150,z:-10},fuel:{x:548,z:-60},catering:{x:548,z:-110},fire:{x:-225,z:0}};
/* parking positions round an aircraft at a stand (offsets from the stand origin; yaw) */
L.stand= { bagF:{x:7.2,z:-8.85,yaw:Math.PI/2}, bagA:{x:7.2,z:5.5,yaw:Math.PI/2},        // belt loaders at CF and CA, nose to the aircraft
  cartsF:{x:12.5,z:-6.2}, cartsA:{x:12.5,z:8.2},  fuel:{x:-11.5,z:-1,yaw:0}, cater:{x:5.9,z:-12.76,yaw:Math.PI/2}, cater2:{x:5.6,z:12.7,yaw:Math.PI/2},
  gpu:{x:3.2,z:-21,yaw:.4}, water:{x:-4,z:15.8,yaw:-Math.PI/2}, lav:{x:3.6,z:17.6,yaw:Math.PI/2}, tug:{x:0,z:-19.4,yaw:Math.PI}, clean:{x:-8,z:14,yaw:0}, bus:{x:-16,z:-20,yaw:0} };

/* cabin geometry of every A320-size aircraft, aircraft frame */
/* the cabin: rows of seats, pitch, station of row 1, seat centres A..F. Windows (AL.WIN in skin.js) keep step with it */
L.cab = {floor:3.44,rows:23,pitch:.92,row1:7.3,s0:17.71,seatX:[-1.55,-1.08,-.61,.61,1.08,1.55]};
L.cab.grp = r=>r>16?1:r>10?2:r>4?3:1;   // boarding group of a row (back first, front row with the first group)

/* ---- LAND SIDE ----
   Everything outside the kerb doors (roads, car parks, trains, village) is drawn and simulated in its own coordinates, in which the front of the terminal is at z -132.
   L.LAND holds those positions; the same names in L are the real places, L.D further north. L.landZ(x,z): real z of a land-side z.
   L.isLand(x,z): does a land-side coordinate belong to the land side (the border runs round the terminal and the depots). */
const LS=L.LAND=Object.create(L), D=L.D;
L.isLand=(x,z)=>z<(x<98?-97:x<298?-131.9:x<530?-97:-131.9);
L.landZ=(x,z)=>x>1040&&x<1180&&z>-600?z-D*Math.max(0,Math.min(1,(-40-z)/92)):L.isLand(x,z)?z-D:z; // the visitors' road in the east runs on to the airfield: stretched, not cut
const mv=(o,...ks)=>{ const q={...o}; for(const k of ks) q[k]=Array.isArray(q[k])?q[k].map(z=>z-D):q[k]-D; return q; }, land=(k,v)=>{ LS[k]=L[k]; Object.defineProperty(LS,k,{value:L[k],writable:true,enumerable:true}); L[k]=v; };
land('kerb',mv(L.kerb,'z0','z1')); land('lot',mv(L.lot,'z0','z1')); land('rowsP',L.rowsP.map(p=>mv(p,'z'))); { const f=L.lotAisle; land('lotAisle',r=>f(r)-D); } land('bridge',mv(L.bridge,'z0','z1')); land('lotStair',mv(L.lotStair,'z'));
{ const f=L.kerbSlot; land('kerbSlot',k=>mv(f(k),'z')); } land('rail',{...L.rail,tracks:L.rail.tracks.map(z=>z-D),plat:mv(L.rail.plat,'z0','z1')}); land('road',mv(L.road,'z0','z1')); land('taxiRank',mv(L.taxiRank,'z')); land('busStop',mv(L.busStop,'z')); land('link',mv(L.link,'z'));
LS.hh={...L.hh,z0:-132};
/* every bay of the car park, on the ground and on the decks: where it is, the way in and out for a car, the way from and to the foot of the escalator (LS.lotStair) for people. All in land-side coordinates */
LS.bays=[...LS.rowsP.map(b=>({...b,y:0})),...[-1,1].flatMap(s=>L.deckP.rows.flatMap(r=>Array.from({length:r.n},(_,i)=>({x:H+s*(r.x+i*3),y:L.deckP.y,z:r.z,yaw:r.yaw,s,a:r.a}))))];
{ const K=L.deckP,y=K.y,W=H-137,E=H+138.8,ls=LS.lotStair; for(const b of LS.bays){ if(!b.s){ const ais=b.yaw===0?b.z+5.6:b.z-5.6; b.ais=ais; b.inn=[[W,0,ais],[b.x-.1,0,ais],[b.x,0,b.z]]; b.back=[b.x,0,ais]; b.out=[[E,0,ais]]; b.walk=[[b.x+1.2,0,ais,3],[ls.foot+1,0,ais,3]]; continue; }
    const s=b.s,X=q=>H+s*q,z=K.ais[b.a],up=K.ais[0]+s*1.4,dn=K.ais[0]-s*1.4;      // lanes of the ramp and of the aisles, keep right
    const on=b.a?[[X(K.turn),y,up],[X(K.turn),y,z]]:[];
    b.inn=[[W,0,-226.9],...(s<0?[[H-39.6,0,-226.9],[H-39.6,0,up]]:[[H+43.5,0,-226.9],[H+43.5,0,up]]),[X(52),0,up],[X(72.4),y,up],...on,[b.x-s*(b.a?-.1:.1),y,b.a?z:up],[b.x,y,b.z]];
    b.back=[b.x,y,b.a?z:dn]; b.out=[...(b.a?[[X(K.turn),y,z],[X(K.turn),y,dn]]:[]),[X(72.4),y,dn],[X(52),0,dn],[X(43),0,dn],[X(43),0,-224.3],[E,0,-224.3]];
    b.walk=[[b.x+1.2,y,z,3],[X(K.foot),y,z,3],[X(K.foot),y,K.stair.z,3],[X(K.stair.top),y,K.stair.z,3],[X(K.stair.foot),0,K.stair.z,3],[X(K.stair.foot-1.2),0,K.stair.z+1,3],[X(K.stair.foot-1.2),0,-208.2,3],[ls.foot+1,0,-208.2,3]]; } }
land('garage',mv(L.garage,'z0','z1')); land('gar2',mv(L.gar2,'z0','z1')); { const R=L.rental; LS.rental=R; Object.defineProperty(LS,'rental',{value:R,enumerable:true}); L.rental={...R,z0:R.z0-D,z1:R.z1-D,hall:{...R.hall,z0:R.hall.z0-D,z1:R.hall.z1-D}}; }
/* the garden hall between check-in and security, and the plaza behind security. G: things people walk round */
L.gh={z0:-172,z1:-141,z:-156.5,falls:7.2,ring:9.6,
  cols:[-46,-27,-13.5,13.5,27,46],                    // promenades from check-in to security (x from H). +-27 cross the ponds on little bridges
  pond:{x:27,rx:9.4,rz:9.6}, br:.62};
L.lowLanes=[-86,-64,-43,-27.5,-14.4,14.4,27.5,43,64,86];   // ways through the arrivals hall, x from H
/* baggage claim: aisle = main way from the escalators, lanes = ways past the carousels (x from H, two between each pair), gaps = gardens between them, pod = seats in front, wall = customs wall */
L.clm={aisle:-93.5,north:-135.6,lanes:[-92,-68,-52,-28,-12,12,28,52,68,92],gaps:[-60,-20,20,60],gapZ:[-132.4,-105.6],pod:-102,wall:-145};
/* arrivals hall north of the customs wall: free ways are the south aisle, a corridor in front of every door, the way to the escalators and the north aisle by the doors; spots = places to stand about, each beside a corridor */
L.arr={south:-172.4,mid:-183.6,north:-200.6,cor:[-62,-24,24,62],spots:[-1,1].flatMap(s=>[[21,-192.5],[27.9,-190],[27.9,-195],[27.9,-178],[58.2,-190],[58.2,-195],[65.7,-179],[65.7,-187],[65.7,-195]].map(([x,z])=>[s*x,z]))};
L.plz={z0:-99,z1:-71,light:-86.5};
/* places to pause. in, out: the way there and on, x and z from the promenade */
L.gardenSeats=(()=>{ const o=[],X=x=>H+x, S=(x,z,yaw,o2)=>({x:X(x),z,yaw,...o2}); const G=L.gh, w=a=>a.map(q=>[X(q[0]),q[1]]);
  for(let i=0;i<16;i++){ const a=(i+.5)/16*2*PI_,sx=Math.sin(a),cz=Math.cos(a),s=sx<0?-1:1,sit=i%3===1,q=sit?9.75:10.5; o.push(S(sx*q,G.z+cz*q,sit?Math.atan2(-sx,-cz):Math.atan2(sx,cz),{sit,say:'Going to see the falls',note:'Watched the falls',in:w([[s*13.5,-173.4],[s*13.2,G.z+cz*10]]),out:w([[s*13.2,G.z+cz*10],[s*13.5,-141.2]])})); }
  for(const s of [-1,1]) for(let k=0;k<6;k++) o.push(S(s*38.3,-163.5+k*2.4+(k>2?1.2:0),s*PI_/2,{sit:1,say:'Finding a bench by the pond',note:'Sat by the koi pond',in:w([[s*44.6,-172.6],[s*38.4,-168.6]]),out:w([[s*37.4,-144.6],[s*36,-141]])}));
  for(const s of [-1,1]) for(let i=0;i<10;i++) for(const e of [-1,1]){ const tx=s*(i&1?52.6:56.8),tz=-137.6+(i>>1)*3.6; o.push(S(tx+e*.62,tz,e>0?PI_/2:-PI_/2,{sit:1,act:8,cafe:s<0?'Harbour Buns':'Terrace Coffee',say:'Getting a coffee at '+(s<0?'Harbour Buns':'Terrace Coffee'),in:w([[s*46,-172.6],[s*47.5,-141.4],[s*49.4,tz+1.8],[tx+e*.62,tz+1.7]]),out:w([[tx+e*.62,tz+1.7],[s*49.4,tz+1.8],[s*47,-140.4]])})); }
  for(let k=0;k<5;k++){ o.push(S(-56,-161+k*4.4+1.4,PI_/2,{say:'Looking at Little Harbour',note:'Looked at the boats in Little Harbour',in:w([[-46,-172.6]]),out:w([[-50,-141]])})); o.push(S(57.4,-164+k*4.6,-PI_/2,{sit:1,say:'Off to sit by the Terraces',note:'Sat by the water in the Terraces',in:w([[46,-172.6]]),out:w([[50,-141]])})); }
  return o; })();
L.plazaSeats=(()=>{ const o=[],w=a=>a.map(q=>[H+q[0],q[1]]); for(const s of [-1,1]) for(let k=0;k<8;k++) o.push({x:H+s*25.7,z:-88.6+k*1.55,yaw:s*PI_/2,sit:1,say:'Taking a breather by the globe',note:'Watched the globe turn',in:w([[s*23.2,-93]]),out:w([[s*22.6,-86]])});
  for(let k=0;k<9;k++){ const a=-.95+k*.24,r=k&1?8.6:7.2; o.push({x:H+74-Math.cos(a)*r,z:-85+Math.sin(a)*r,yaw:Math.atan2(-Math.cos(a),Math.sin(a)),sit:1,say:'Listening to the piano',note:'Listened to the piano',in:w([[46,-94.6],[62,-94.6]]),out:w([[61.5,-94],[46,-94.6]])}); }
  for(let k=0;k<7;k++) o.push({x:H-60.6-(k&1)*.7,z:-93+k*1.9,yaw:PI_/2,say:'Watching the Suitcase Machine',note:'Watched the Suitcase Machine',in:w([[-46,-94.6],[-58.6,-94.6]]),out:w([[-58.6,-94.6],[-46,-94.6]])});
  return o; })();
L.halls={cafe:[[-62.2,-129,'Barista, Harbour Buns'],[-62.2,-133,'Baker, Harbour Buns'],[62.2,-129,'Barista, Terrace Coffee'],[62.2,-133,'Barista, Terrace Coffee']],piano:[73.1,-85,-PI_/2]};
}
