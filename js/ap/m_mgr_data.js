/* AIRPORT MANAGER, words and numbers. AL.MD: airlines, departments, modules, upgrades, policies, events, chapters, advisers.
   No simulation and no page in here: loads in Node too (tools/mgr.js). M is the saved game, see m_mgr_core.js. Money is in dollars, times are minutes of the day. */
{
const A=typeof window==='undefined'?(globalThis.AL=globalThis.AL||{}):AL;
const H=(h,m=0)=>h*60+m;
const D=A.MD={
/* ---------------------------------------------------------------- airlines. n: seats sold on a good day. fee: what they think a landing is worth, percent. turn: minutes on stand. win: hours they like to land in. cares: weights */
AIR:[
 {id:0,boss:'Greta Holm',job:'runs Puffin',temper:'Loyal',n:96,fee:108,turn:94,win:[H(6),H(21)],cares:{time:2,queue:1,bags:1},cities:['Boston','Halifax','Bergen','Bermuda','Quebec City'],
  line:'We were founded in a hut behind your car park. We will complain, but we will stay.',likes:'A steady day, and somebody saying good morning.',
  yes:'Done. I will tell my mother, she still owns the hut.',no:'I like you, but that is a silly number.',counter:'Meet me at',walk:'I am going for a walk. Ask me again in a day or two.'},
 {id:4,boss:'Morag Finlay',job:'runs Kestrel Regional',temper:'Nervous',n:62,fee:88,turn:78,win:[H(6),H(11)],cares:{time:4,bags:1,queue:1},cities:['Portland','Ottawa','Savannah','Charleston'],
  line:'Small planes, small margins, large worries. Please do not be late.',likes:'Mornings, and leaving on the minute.',
  yes:'Oh good. Oh dear. Good.',no:'I have done the sum three times and it cries every time.',counter:'We could just about manage',walk:'I need to lie down. Perhaps later in the week.'},
 {id:3,boss:'Dex Rooney',job:'runs Sunhop',temper:'Loud',n:132,fee:74,turn:78,win:[H(5,30),H(23,30)],cares:{time:3,price:3},cities:['Miami','Orlando','Lisbon','San Juan','Porto'],
  line:'Fill them, fly them, sell them a sandwich. What is your best price? No, your real one.',likes:'Cheap landings, quick turnarounds, any hour at all.',
  yes:'Sold! Take a picture of us shaking hands. Bigger smile.',no:'Is that a landing fee or a phone number?',counter:'Final offer, until the next one:',walk:'I am walking out now. Watch me. This is me walking out.'},
 {id:1,boss:'Etienne Carrow',job:'runs Mistral Air',temper:'Particular',n:100,fee:122,turn:94,win:[H(8),H(20)],cares:{clean:3,queue:3,time:1},cities:['Montreal','Lisbon','New Orleans','Copenhagen'],
  line:'Our passengers notice things. Your restrooms, for example. I noticed them.',likes:'Short queues and a restroom one could write home about.',
  yes:'Agreed. The pen is ours, you may keep it.',no:'One is not offended. One is merely leaving the subject.',counter:'I could be persuaded at',walk:'I shall look at the sea until this improves.'},
 {id:2,boss:'Sunniva Aas',job:'runs Northern Lights',temper:'Calm',n:128,fee:128,turn:94,win:[H(13),H(23)],cares:{bags:4,time:1,clean:1},cities:['Reykjavik','Copenhagen','Edinburgh','Dublin'],need:'b',
  line:'We fly long and late. A suitcase that follows its owner is not a luxury.',likes:'Bags that arrive, evenings, and a gate out on Concourse B.',
  yes:'Good. We shall be here for forty years.',no:'No. But it was politely asked.',counter:'The number is',walk:'We can wait. We are very good at waiting.'},
 {id:5,boss:'Conrad Vale',job:'runs Bluefin Airways',temper:'Grand',n:118,fee:140,turn:94,win:[H(7),H(21)],cares:{queue:2,time:2,shops:2},cities:['Chicago','Denver','Atlanta','Minneapolis','Toronto'],need:'c',
  line:'Bluefin does not choose an airport. Bluefin arrives, and there is an airport.',likes:'Prestige, good shops, and Concourse C to itself.',
  yes:'You have made a wise decision, which was mine.',no:'I have paid more than that for soup.',counter:'My people will accept',walk:'My people will call your people. You do not appear to have people.'}],
/* ---------------------------------------------------------------- departments. per: people for one unit of work. wage: for one shift */
DEPT:{
 sec:{n:'Security',unit:'lane',units:'lanes open',per:2,wage:150,what:'Two people open one lane.'},
 desk:{n:'Check-in',unit:'desk',units:'desks open',per:1,wage:120,what:'One person, one desk. Only travellers with suitcases need one.'},
 ramp:{n:'Ramp',unit:'crew',units:'crews',per:4,wage:160,what:'Four people look after one aircraft at a time. No crew free, and it waits on stand with its doors shut.'},
 clean:{n:'Cleaning',unit:'cleaner',units:'cleaners',per:1,wage:105,what:'Restrooms first, then the cabins.'},
 eng:{n:'Engineering',unit:'engineer',units:'engineers',per:1,wage:210,what:'They keep the belts, the bridges, the scanners and the runway in one piece.'}},
SHIFT:[{n:'Early',t:'04 to 12',a:H(4),b:H(12)},{n:'Late',t:'12 to 20',a:H(12),b:H(20)},{n:'Night',t:'20 to 04',a:H(20),b:H(28)}],
/* ---------------------------------------------------------------- what can be switched on. cost to open, run: per day */
MOD:[
 {id:'core',n:'The middle of Concourse A',d:'Gates A6 to A8, one runway, three lanes, a restroom, a coffee and a burger.',cost:0,run:2800,gates:[5,6,7]},
 {id:'shops',n:'The middle shops',d:'Doughnuts, duty free, a sweater shop. Hungry people are cross people.',cost:7000,run:400,ic:'gift'},
 {id:'garage',n:'Car parks and car hire',d:'The car park, garage P2 and the rental centre. Parking is quietly the best business here.',cost:10000,run:500,ic:'desk'},
 {id:'sec2',n:'Lanes 4 to 8',d:'Five more security lanes. They still need people.',cost:12000,run:300,ic:'sec'},
 {id:'aw',n:'West wing',d:'Gates A1 to A5 and the shops on the way.',cost:12000,run:2000,gates:[0,1,2,3,4],ic:'tug'},
 {id:'rail',n:'City train station',d:'Trains stop here again. More people can reach you, so more people fly.',cost:12000,run:500,ic:'tug'},
 {id:'desks',n:'East check-in hall',d:'Twelve more desks.',cost:9000,run:200,ic:'desk'},
 {id:'tram',n:'Indoor tram',d:'Runs above the concourse. Fewer sprints, fewer missed flights.',cost:15000,run:500,ic:'tug',req:['aw','ae']},
 {id:'ae',n:'East wing',d:'Gates A9 to A14, a lounge, a spa and a pizza oven.',cost:26000,run:2800,gates:[8,9,10,11,12,13],ic:'tug'},
 {id:'link',n:'Harbour Link',d:'The people mover to the metro, long stay parking and the hotel.',cost:38000,run:1100,ic:'tug'},
 {id:'rw2',n:'Second runway',d:'Landings on the south one, take-offs on the north one. No more waiting for each other.',cost:46000,run:2000,ic:'bolt'},
 {id:'b',n:'Concourse B',d:'Eight gates across the taxiway, with the air train to reach them.',cost:85000,run:21000,gates:[14,15,16,17,18,19,20,21],ic:'star',req:['rw2']},
 {id:'sec3',n:'Lanes 9 to 12',d:'The rest of the security hall, with the staff lane.',cost:24000,run:400,ic:'sec',req:['sec2']},
 {id:'c',n:'Concourse C',d:'The last eight gates. After this, there is only sea.',cost:120000,run:23000,gates:[22,23,24,25,26,27,28,29],ic:'star',req:['rw2']}],
/* ---------------------------------------------------------------- things to buy once */
UP:[
 {id:'trays',n:'Bigger trays',d:'Security is a fifth quicker. A coat now fits in one go.',cost:16000,ic:'sec'},
 {id:'drop',n:'Self bag drop',d:'Check-in is a quarter quicker. The machine says please.',cost:14000,ic:'desk'},
 {id:'loader',n:'Quick loaders',d:'Bags and fuel take a sixth less time.',cost:22000,ic:'bags'},
 {id:'sensor',n:'Belt sensors',d:'The bag belts wear half as fast and warn before they stop.',cost:13000,ic:'bolt'},
 {id:'water',n:'Free water fountains',d:'Travellers are happier. Coffee sellers are not.',cost:6000,ic:'cup'},
 {id:'signs',n:'Better signs',d:'Fewer missed flights. The old ones pointed at each other.',cost:8000,ic:'star'},
 {id:'ranger',n:'A puffin ranger',d:'Somebody the puffins respect. No more birds on the runway.',cost:9000,ic:'heart'},
 {id:'radar',n:'Weather radar',d:'Storms close the runway for half as long.',cost:20000,ic:'radio'}],
/* standing orders, on or off */
POL:[
 {id:'quiet',n:'Quiet nights',d:'No landings after 23:00 or before 06:00. The town sleeps, and likes you for it.'},
 {id:'breaks',n:'Proper breaks',d:'Staff cost 6% more and tire half as fast.'},
 {id:'refund',n:'No-argument refunds',d:'A missed flight costs you 90, but the traveller forgives you.'},
 {id:'local',n:'Local shops first',d:'Rent brings in 15% less. The town and the travellers love it.'},
 {id:'kind',n:'Hold for runners',d:'Gates wait a little for late travellers. Fewer missed flights, slightly later planes.'}],
/* wear: what breaks, and what it breaks */
WEAR:{belts:{n:'Baggage belts',d:'When they stop, every suitcase stops.'},bridges:{n:'Boarding bridges',d:'A stuck bridge closes a gate for a while.'},scan:{n:'Scanners',d:'A broken scanner closes a lane.'},runway:{n:'Runway',d:'A rough runway means repairs in the middle of the day.'},halls:{n:'Halls',d:'Lights, lifts and that one tile everybody trips on.'}},
WHO:{
 fin:{n:'Odile Marsh',r:'Finance',c:'#7a3b69'},ops:{n:'Bram Solberg',r:'Operations',c:'#0c5a6b'},pax:{n:'Priya Nakata',r:'Travellers and shops',c:'#b8480c'},town:{n:'Wren Dunn',r:'The town',c:'#3c6b2f'},chair:{n:'Ottoline Barrow',r:'Chair of the harbour council',c:'#1b2a49'},rival:{n:'Magnus Vail',r:'Gullhaven International',c:'#5c5c66'}},
LOAN:[{amt:20000,day:1150,days:20},{amt:50000,day:3100,days:20},{amt:120000,day:8100,days:20}]
};
/* ---------------------------------------------------------------- trouble. w(M,C): how likely (0 never). c: choices {t,d,go(M,C)} -> sentence for the log. C: the running core */
const has=(M,id)=>M.up.includes(id);
D.EV=[
 {id:'storm',who:'ops',n:'Storm on the way',w:(M)=>M.day>1?1.1:0,t:'A front is coming in from the sea. In half an hour nobody will want to land here.',
  c:[{t:'Stop landings for an hour',d:'Safe and late.',go:(M,C)=>{C.fx('storm',has(M,'radar')?35:65);return 'Landings stopped until the storm has passed.';}},{t:'Keep going, carefully',d:'Everything runs, slowly. Wear on the runway, and nerves.',go:(M,C)=>{C.fx('gusts',80);M.wear.runway-=16;C.cheer(-1.5);return 'You kept the runway open. Some landings were described as memorable.';}}]},
 {id:'puffins',who:'town',n:'Puffins on the runway',w:(M)=>has(M,'ranger')?0:1,t:'A colony has settled on the runway centre line. They seem to have brought furniture.',
  c:[{t:'Wait for them to finish',d:'No departures for about half an hour. The town will love you.',go:(M,C)=>{C.fx('puffins',32);C.cheer(2.5);return 'Departures waited. A photograph of the queue behind one small puffin went round the world.';}},{t:'Send Bram with a broom',d:'Ten minutes, some dignity.',go:(M,C)=>{C.fx('puffins',10);C.cheer(-1);return 'Bram came back without the broom.';}}]},
 {id:'belt',who:'ops',n:'The bag belt has stopped',w:(M)=>M.wear.belts<62?(80-M.wear.belts)/18:0,t:'The sorter has stopped with a noise like a sigh. Every suitcase downstairs is standing still.',
  c:[{t:'Fix it properly',d:'40 minutes and 2,600.',go:(M,C)=>{C.fx('belt',40);C.pay('upkeep',2600);M.wear.belts=Math.max(M.wear.belts,78);return 'The belt is running, and quieter than before.';}},{t:'Kick it',d:'12 minutes, free. It will remember.',go:(M,C)=>{C.fx('belt',12);M.wear.belts-=6;return 'It started again. It is making a new noise.';}}]},
 {id:'bridge',who:'ops',n:'A bridge is stuck',w:(M)=>M.wear.bridges<58?1.2:0,t:'One of the boarding bridges has jammed half way. It is pointing at nothing, with confidence.',
  c:[{t:'Call the makers',d:'1,900. All bridges get looked at.',go:(M,C)=>{C.pay('upkeep',1900);M.wear.bridges+=26;return 'The bridge works again. They found a sandwich in it.';}},{t:'Ask our own people',d:'Free. The ramp crews work slower for two hours.',go:(M,C)=>{C.fx('slowramp',120);M.wear.bridges+=12;return 'Fixed with a hammer and patience, mostly hammer.';}}]},
 {id:'scanner',who:'ops',n:'Two scanners are down',w:(M)=>M.wear.scan<60?1.3:0,t:'Two security scanners have decided that everything is a banana.',
  c:[{t:'Rent spares',d:'1,400, sorted in a few minutes.',go:(M,C)=>{C.pay('upkeep',1400);M.wear.scan+=18;return 'The spares arrived. They only see normal things.';}},{t:'Manage without',d:'Two lanes fewer for two hours.',go:(M,C)=>{C.fx('lanes2',120);M.wear.scan+=10;return 'Two lanes stayed shut. So did several mouths.';}}]},
 {id:'strike',who:'fin',n:'The staff room has had a meeting',w:(M,C)=>C.tiredAll()>62||M.wage<0?1.6:0,t:'It lasted four minutes, and everybody clapped at the end. They are tired and they would like you to know it.',
  c:[{t:'Give them a day of overtime pay',d:'Costs a third of a day of wages. Everyone rests.',go:(M,C)=>{C.pay('wages',Math.round(C.wageDay()*.33));for(const k in M.tired)M.tired[k]*=.45;return 'There was cake. You were not told about it, but you were given a slice.';}},{t:'Promise to think about it',d:'Free. They will think about it too.',go:(M,C)=>{C.fx('slow',300);C.cheer(-1);return 'Everything now happens at the pace of a promise.';}},{t:'Turn up and carry bags',d:'You lose the morning. They are quite touched.',go:(M,C)=>{for(const k in M.tired)M.tired[k]*=.75;C.fx('slowramp',45);return 'You loaded eleven bags. Nine of them correctly.';}}]},
 {id:'vip',who:'pax',n:'Somebody famous is coming',w:(M)=>M.pop>35?.8:.2,t:'Lola Sparrow, the singer, lands this afternoon with eleven suitcases and a parrot. Her people want a private route.',
  c:[{t:'Roll out everything',d:'2,400. The papers will be there.',go:(M,C)=>{C.pay('other',2400);C.cheer(4);return 'The parrot gave an interview. It was very nice about the coffee.';}},{t:'Treat her like anybody',d:'Free. It could go either way.',go:(M,C)=>{const g=C.sat()>66;C.cheer(g?3:-3);return g?'She queued with everybody else and wrote a song about it.':'She queued with everybody else and wrote a song about it. It is not a kind song.';}}]},
 {id:'viral',who:'pax',n:'You are in a video',w:()=>.8,t:'A traveller has filmed one of our cleaners dancing with a mop. Four million people have watched it since breakfast.',
  c:[{t:'Ask the cleaner to teach the dance',d:'900 for a loudspeaker. Good for the mood.',go:(M,C)=>{C.pay('other',900);C.cheer(3);M.tired.clean=Math.max(0,M.tired.clean-25);return 'The queue at security now moves in time.';}},{t:'Say nothing, look modest',d:'It passes.',go:(M,C)=>{C.cheer(1);return 'It passed. The cleaner has an agent now.';}}]},
 {id:'delayed',who:'ops',n:'Late inbound',w:()=>.9,t:(M,C)=>`${C.someFlight()} left its last airport an hour late. Someone had put the stairs away.`,
  c:[{t:'Open extra hands on the ramp',d:'800. We win some of it back.',go:(M,C)=>{C.pay('wages',800);C.fx('fastramp',150);return 'The ramp crews are working quickly and singing about it.';}},{t:'Let it be late',d:'The airline will remember.',go:(M,C)=>{const c=C.pick(M.con);if(c)c.happy-=5;return 'It was late. It is in a spreadsheet somewhere now.';}}]},
 {id:'school',who:'pax',n:'Ninety children in yellow hats',w:()=>.7,t:'A school trip has arrived two hours early, all of them thirsty, one of them missing a shoe.',
  c:[{t:'Give them a tour',d:'Costs 300 in biscuits.',go:(M,C)=>{C.pay('other',300);C.cheer(2);return 'Forty of them now want your job. You offered it.';}},{t:'Point at the shops',d:'Good for sales.',go:(M,C)=>{C.book('shops',1100);return 'The sweater shop has sold out of small.';}}]},
 {id:'noise',who:'town',n:'A letter about the noise',w:(M,C)=>M.pol.quiet?0:C.nightFlights()*.7,t:'It is from a street called Fledgling Close. It is signed by nineteen people and one paw.',
  c:[{t:'Promise quiet nights',d:'Turns the quiet nights rule on.',go:(M,C)=>{M.pol.quiet=1;C.replan();C.cheer(3);return 'Quiet nights it is. The paw has withdrawn its complaint.';}},{t:'Send earplugs',d:'400, and a card.',go:(M,C)=>{C.pay('other',400);C.cheer(-1.5);return 'They were the wrong size.';}}]},
 {id:'wedding',who:'pax',n:'A wedding at gate A7',w:()=>.6,t:'They met in the queue for security, eleven years ago. They would like to be married there. Tomorrow. Well, today.',
  c:[{t:'Of course',d:'600 for flowers.',go:(M,C)=>{C.pay('other',600);C.cheer(3);return 'The security officers formed an arch. Everybody cried, and then took their shoes off.';}},{t:'Offer the food court',d:'They will pay for it.',go:(M,C)=>{C.book('shops',900);C.cheer(.5);return 'The burger place made a cake. It was shaped like a burger.';}}]},
 {id:'inspector',who:'fin',n:'The inspector is here',w:(M)=>M.day>2?.7:0,t:'She has a clipboard, quiet shoes and no expression whatsoever.',
  c:[{t:'Show her everything',d:'If the airport is in good repair, there is a grant.',go:(M,C)=>{const v=C.wearAll();if(v>70){C.book('other',4200);return 'She smiled. A grant of 4,200 came with it.';}C.pay('upkeep',2200);return 'She looked at the ceiling for a long time. The fine is 2,200.';}},{t:'Show her the café',d:'500 in pastries. She will be back.',go:(M,C)=>{C.pay('other',500);return 'She wrote "good almond thing" and left.';}}]},
 {id:'gull',who:'rival',n:'Gullhaven is offering a discount',w:(M)=>M.chap>=2||M.mode==='free'?.8:0,t:(M,C)=>{const c=C.sad();return `Magnus Vail has sent ${c?D.air(c.al).boss:'your airlines'} a fruit basket and a very low number. "Just being neighbourly," he says.`;},
  c:[{t:'Match it for a week',d:'Your least happy airline pays a tenth less.',go:(M,C)=>{const c=C.sad();if(c){c.fee=Math.round(c.fee*.9);c.happy=Math.min(100,c.happy+14);}return 'They are staying. The fruit was from our own shop.';}},{t:'Send a basket back',d:'150, and a risk.',go:(M,C)=>{C.pay('other',150);const c=C.sad();if(c)c.happy-=c.happy<45?14:3;return 'Yours had a pineapple in it. Point made.';}}]},
 {id:'coffee',who:'pax',n:'The coffee machine speaks',w:()=>.6,t:'It has printed a receipt that only says "tired". Travellers are gathering round it.',
  c:[{t:'Buy a new one',d:'700.',go:(M,C)=>{C.pay('upkeep',700);C.cheer(1);return 'The new one says nothing. People miss the old one.';}},{t:'Put it in the museum',d:'Free, and slightly odd.',go:(M,C)=>{C.cheer(M.pop>50?1.5:-.5);return 'It has more visitors than the museum had.';}}]}];
D.air=id=>D.AIR.find(a=>a.id===id);
/* ---------------------------------------------------------------- the campaign. goals: [text, now, target]. free: modules handed over. shop: what may be opened from now on. air: who calls */
const g=(t,f,to,u)=>({t,f,to,u});
D.CH=[
 {n:'Lights on',who:'chair',t:['The last director spent the winter budget on a fourteen-metre bronze puffin. It is a very good puffin. It is also why most of this airport is dark.','You have three gates, one runway, one airline and me. Win some trust, and then win a second airline.'],
  done:'Two airlines and a till that opens. I have told the council you may stay until spring.',shop:['shops','garage'],air:[0,4],gift:14000,
  goals:[g('Flights on the plan every day',(M,C)=>M.plan.filter(e=>e.g>=0).length,8),g('Airlines under contract',(M)=>M.con.length,2),g('Travellers who left happy',(M)=>M.tot.pax,900)]},
 {n:'The morning rush',who:'ops',t:['Everybody wants to land at eight. Everybody always wants to land at eight. The hall fills up, the queue goes round the falls, and somebody cries near the scanners.','Spread the flights, open the west wing, and keep that queue short.'],
  done:'That was a proper morning. I only shouted twice.',shop:['sec2','aw','desks','rail'],air:[3],gift:12000,need:['aw'],
  goals:[g('West wing open',(M)=>M.open.aw?1:0,1),g('Flights on the plan every day',(M)=>M.plan.filter(e=>e.g>=0).length,20),g('Queue score',(M)=>Math.round(M.sat.queue),70)]},
 {n:'Getting about',who:'pax',t:['People are walking a very long way, and they have started to say so. We own a tram, a train station and a people mover. All three are under dust sheets.','Bring them back. Popularity follows people who are not out of breath.'],
  done:'A lady rode the tram four times. She did not have a flight. She just looked happy.',shop:['tram','ae','link'],air:[1],gift:16000,need:['tram','rail','link'],
  goals:[g('Tram, trains and Harbour Link running',(M)=>['tram','rail','link'].filter(k=>M.open[k]).length,3),g('Popularity',(M)=>Math.round(M.pop),52),g('Airlines under contract',(M)=>M.con.length,3)]},
 {n:'Across the taxiway',who:'ops',t:['One runway for landing and leaving is like one door for a whole wedding. And there are two more concourses out there with the lights off.','Open the second runway, then Concourse B. Sunniva Aas has been looking at it through binoculars.'],
  done:'I went across on the first air train. There was a puffin already on it. It had a window seat.',shop:['rw2','b','sec3'],air:[2],gift:24000,need:['rw2','b'],
  goals:[g('Second runway and Concourse B open',(M)=>(M.open.rw2?1:0)+(M.open.b?1:0),2),g('Northern Lights under contract',(M)=>M.con.some(c=>c.al===2)?1:0,1),g('Flights on the plan every day',(M)=>M.plan.filter(e=>e.g>=0).length,52)]},
 {n:'Storm season',who:'town',t:['The big weather comes in about now. The town is watching to see whether you look after the planes, or the people, or the neighbours. Please say all three.','Keep going through it. Concourse C is yours when you can afford the lamps.'],
  done:'Three storms, and the bakery stayed open through all of them. The town has decided that you are from here.',shop:['c'],air:[5],gift:20000,need:['c'],storm:1,
  goals:[g('Punctuality score',(M)=>Math.round(M.sat.time),68),g('Popularity',(M)=>Math.round(M.pop),64),g('Concourse C open',(M)=>M.open.c?1:0,1)]},
 {n:'Ready for company',who:'chair',t:['Every light in the building is on. I had forgotten how far it goes.','Magnus Vail from Gullhaven would like to buy us. He has sent a pen. Show the council a full, happy, solvent airport, and we shall see who keeps the pen.'],
  done:'',shop:[],air:[],gift:0,
  goals:[g('Flights on the plan every day',(M)=>M.plan.filter(e=>e.g>=0).length,100),g('Overall satisfaction',(M,C)=>Math.round(C.sat()),72),g('Money in the bank',(M)=>Math.round(M.cash),250000,'$')]}];
D.FINAL={t:'Magnus Vail puts a number on the table. It has a great many zeros, and he turns it round so that you can read them.',c:[{id:'keep',t:'Keep the airport',d:'It is not for sale. It never was.'},{id:'share',t:'Offer him a partnership',d:'Two airports, one storm rota.'},{id:'pen',t:'Keep the pen',d:'It really is a good pen.'}],
 r:{keep:'The council stood up to clap, which took a while, because of the knees. The bronze puffin has been given a scarf in your colours.',share:'Gullhaven now sends you its early flights and you send them your fog. Everybody calls it a success, including the fog.',pen:'You kept the pen, the airport and the last word. Vail has asked for the pen back. Twice.'}};
}
