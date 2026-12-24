/* CABIN ANNOUNCEMENTS: what the captain and the crew say over the speakers, as a caption, for anybody inside an aircraft.
   Driven by the real state of the aircraft that is shown in detail. AL.cabinPA(dt,inside) runs every frame (main.js).
   AL.cabinSay(who,text,seconds) puts any other announcement in the same place. AL.noPA=1 keeps it quiet. */
{
AL.css(`#cabcap{position:fixed;left:50%;top:86px;transform:translate(-50%,-14px);z-index:6;display:flex;gap:11px;align-items:center;max-width:min(520px,calc(100vw - 28px));width:max-content;background:rgba(251,246,234,.96);color:#10272f;border-radius:16px;padding:9px 17px 10px 11px;box-shadow:0 5px 22px rgba(6,35,44,.32);opacity:0;visibility:hidden;transition:opacity .35s,transform .35s,visibility .35s;pointer-events:none}
#cabcap.on{opacity:1;visibility:visible;transform:translate(-50%,0)}#cabcap svg{flex:none;width:34px;height:34px;border-radius:50%;background:#0c4a5b;padding:7px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round}#cabcap.cap svg{background:#a8480a}#cabcap b{display:block;font-weight:800;font-size:14px;line-height:1.1;color:#0c4a5b}#cabcap.cap b{color:#a8480a}#cabcap span{display:block;font-size:16px;line-height:1.27;margin-top:1px}
#cabcap.on svg path:nth-child(n+2){animation:cabw 1.1s infinite alternate}@keyframes cabw{from{opacity:.25}to{opacity:1}}.gover #cabcap{display:none}
[data-g=play] #cabcap{top:calc(max(12px,env(safe-area-inset-top)) + 4px);left:calc(50% + 100px);max-width:min(520px,calc(100vw - 510px))}@media(max-width:900px){[data-g=play] #cabcap{top:calc(max(12px,env(safe-area-inset-top)) + 142px);left:50%;max-width:calc(100vw - 28px)}#cabcap span{font-size:15px}}@media(max-height:480px){#cabcap{top:62px}[data-g=play] #cabcap{top:70px;left:50%;max-width:44vw}}@media(prefers-reduced-motion:reduce){#cabcap,#cabcap *{transition:none!important;animation:none!important}}`);
const sim=()=>AL.sim, D=p=>p.dep||{}, R=p=>p.arr||{}, air=(p,o)=>{const f=o||(p.out?D(p):R(p));return (sim().AIRLINES[f.airline===undefined?p.livery:f.airline]||{}).name||'Puffin Air';};
const hr=()=>{const h=(sim().clock/60)%24;return h<12?'Good morning':h<18?'Good afternoon':'Good evening';}, on=p=>R(p).tOn!==undefined, C='Captain',A='Cabin crew',B=60;
/* [key, who, test(plane), text(plane)]. In the order they can happen. Only the newest true one is spoken, once per aircraft */
const LINES=[
 ['cr0',C,p=>!p.out&&p.mode==='air'&&p.x<-11000,p=>`${hr()} from the flight deck. We have started down towards Puffin Bay, and we should be on the ground in a few minutes.`],
 ['d1',A,p=>!p.out&&p.mode==='air'&&p.x>=-11000,p=>'We are getting ready to land. Seat belts on, tables up, seat backs up, please.'],
 ['d2',C,p=>!p.out&&p.mode==='air'&&p.x>-4300&&!p.ga,p=>'Cabin crew, seats for landing.'],
 ['ga',C,p=>!p.out&&p.mode==='air'&&R(p).status==='Going around',p=>'Nothing to worry about. The runway was not free, so we are going round once more.'],
 ['l1',A,p=>!p.out&&p.mode==='roll'&&p.y<.1&&p.v<34||!p.out&&p.mode==='taxi',p=>`Welcome to Puffin Bay. It is ${sim().hm(sim().clock)}. Please stay in your seat until the belt sign goes off.`],
 ['l2',C,p=>!p.out&&p.mode==='stand'&&!on(p),p=>'Cabin crew, doors to manual and cross-check.'],
 ['l3',A,p=>p.mode==='stand'&&on(p)&&p.cabin&&p.cabin.length>0&&sim().t-R(p).tOn<40&&!D(p).board,p=>`Thank you for flying ${air(p,R(p))}. Mind your head, and please check the seat pocket one more time.`],
 ['b1',A,p=>p.mode==='stand'&&D(p).board&&!D(p).shut,p=>`Welcome aboard flight ${D(p).no} to ${D(p).city}. Big bags go in the lockers, wheels first. Small ones under the seat in front.`],
 ['b2',A,p=>p.mode==='stand'&&D(p).group===9&&!D(p).shut,p=>'We are nearly ready to go. Please take your seat as soon as you can, so others can pass.'],
 ['b3',A,p=>p.mode==='stand'&&D(p).shut&&!p.out,p=>'Everyone is on board. Phones to flight mode now, please.'],
 ['b4',C,p=>p.mode==='stand'&&D(p).shut&&p.doors&&p.doors.L1<.03,p=>'Cabin crew, arm the doors and cross-check.'],
 ['p1',C,p=>p.mode==='push',p=>`${hr()}, this is your captain. We are pushing back for ${D(p).city}. Sit back, we will do the rest.`],
 ['t1',A,p=>p.out&&p.mode==='taxi',p=>'Please watch the crew for a short safety demonstration, even if you know it by heart.'],
 ['t2',A,p=>p.out&&p.mode==='taxi'&&p.x<60,p=>'Your nearest exit may be behind you. Seat backs up, tables away, blinds open.'],
 ['t3',C,p=>p.out&&p.mode==='taxi'&&sim().ig&&p.strobe,p=>'Cabin crew, seats for take-off.'],
 ['c1',C,p=>p.out&&p.y>420,p=>`We are on our way to ${D(p).city}. ${sim().t%2<1?'Smooth air ahead, as far as we can see.':'A few small bumps in the climb, then it should be calm.'}`],
 ['c2',A,p=>D(p).status==='Cruise'&&p.out,p=>'The belt sign is off. We will be along with the trolley soon. Please keep your belt on while you sit.'],
];
let el=null,t=0,tick=0,cur=null,said={},id=-1,last=-1;
const show=(who,text,s)=>{ if(!el){el=document.createElement('div');el.id='cabcap';el.setAttribute('role','status');el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M15.5 9.5a4 4 0 0 1 0 5"/><path d="M18 7a8 8 0 0 1 0 10"/></svg><div><b></b><span></span></div>';document.body.append(el);} el.className='on'+(who===C?' cap':'');el.querySelector('b').textContent=who;el.querySelector('span').textContent=text;place();t=s||Math.max(4.5,2+text.length*.055);cur=who; if(AL.play)AL.play('chime'); };
/* in the viewer the caption hangs below the rows of view buttons, however many there are and wherever they wrap */
const place=()=>{ const top=document.getElementById('top'),b=document.body.dataset.g==='play'||!top?0:top.getBoundingClientRect().bottom, v=b?Math.round(b)+10+'px':document.body.dataset.g==='play'?'':'14px'; if(el.style.top!==v)el.style.top=v; };
AL.cabinSay=(who,text,s)=>show(who,text,s);
AL.cabinPA=(dt,inside)=>{ if(t>0&&((t-=dt)<=0||!inside)){t=0;if(el)el.className=cur===C?'cap':'';} AL.paOn=t>0; if((tick-=dt)>0)return; tick=.35; if(t>0)place(); const s=sim(),p=s&&s.hero&&s.hero.plane; if(!p||!inside||AL.noPA||!s.speed)return; if(p.id!==id){id=p.id;said={};last=-1;t=0;AL.paOn=0;if(el)el.className='';}
 let k=-1; for(let i=LINES.length-1;i>=0;i--){let ok=0;try{ok=LINES[i][2](p);}catch(e){}if(ok){k=i;break;}} if(k<0||said[LINES[k][0]]||t>0&&k<last)return; if(t>2.2)return; said[LINES[k][0]]=1;last=k;show(LINES[k][1],LINES[k][3](p)); };
AL.cabinPA.LINES=LINES;
}
