"use strict";
const $=s=>document.querySelector(s);
const h=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a)){if(n==='class')e.className=v;else if(n.startsWith('on'))e.addEventListener(n.slice(2),v);else e.setAttribute(n,v)}k.flat().forEach(c=>e.append(c));return e};
const pad=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const fmt=x=>(x%12||12)+(x<12?' am':' pm');
const SPORTS={cricket:'Cricket',football:'Football',basketball:'Basketball',badminton:'Badminton',volleyball:'Volleyball'};
const BALL={cricket:0xd8283a,football:0xf4f4f4,basketball:0xff7a1a,badminton:0xeaffc4,volleyball:0xffd84d};
const FAC=[
{id:'cr1',name:'Greenfield Cricket Ground',sport:'cricket',area:'North Community Park',indoor:false,o:6,c:19},
{id:'fb1',name:'Kickoff Turf',sport:'football',area:'Ward 12 Playfield',indoor:false,o:6,c:21},
{id:'fb2',name:'Riverside Football Field',sport:'football',area:'Riverside Park',indoor:false,o:6,c:20},
{id:'bk1',name:'Hoops Court',sport:'basketball',area:'Youth Centre',indoor:true,o:7,c:22},
{id:'bd1',name:'Smash Hall',sport:'badminton',area:'Community Hall',indoor:true,o:7,c:22},
{id:'vb1',name:'Sandstorm Volleyball Court',sport:'volleyball',area:'Lakeside Grounds',indoor:false,o:6,c:19}];
const GOV=[
['Khelo India','National programme for developing sport and finding young talent.','https://kheloindia.gov.in/'],
['Ministry of Youth Affairs and Sports','Official ministry website: schemes, news and sports policy.','https://yas.nic.in/'],
['Fit India Movement','National campaign for everyday fitness and healthy habits.','https://fitindia.gov.in/'],
['Sports Authority of India','Training centres, academies and athlete support.','https://sportsauthorityofindia.nic.in/']];
// pitch markings, shared by the 3D scene and card thumbnails: r=rect, c=circle, l=line
const SHAPES={
cricket:[['c',0,0,6.5],['r',0,0,1.1,6]],
football:[['r',0,0,16,10],['l',0,-5,0,5],['c',0,0,1.6],['r',-6.5,0,3,5.5],['r',6.5,0,3,5.5]],
basketball:[['r',0,0,14,8],['l',0,-4,0,4],['c',0,0,1.3],['c',-6,0,2],['c',6,0,2]],
badminton:[['r',0,0,12,5.6],['l',0,-2.8,0,2.8],['l',-2,-2.8,-2,2.8],['l',2,-2.8,2,2.8],['l',-6,0,6,0]],
volleyball:[['r',0,0,14,7],['l',0,-3.5,0,3.5],['l',-2.5,-3.5,-2.5,3.5],['l',2.5,-3.5,2.5,3.5]]};
function segs(sport){const p=[];for(const s of SHAPES[sport]){if(s[0]==='r'){const[,x,y,w,hh]=s,a=x-w/2,b=x+w/2,c=y-hh/2,d=y+hh/2;p.push([a,c,b,c],[b,c,b,d],[b,d,a,d],[a,d,a,c])}
else if(s[0]==='c'){for(let i=0;i<40;i++){const t1=i/40*6.2832,t2=(i+1)/40*6.2832;p.push([s[1]+s[3]*Math.cos(t1),s[2]+s[3]*Math.sin(t1),s[1]+s[3]*Math.cos(t2),s[2]+s[3]*Math.sin(t2)])}}
else p.push([s[1],s[2],s[3],s[4]])}return p}
function thumb(sport){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','-10 -6 20 12');s.setAttribute('aria-hidden','true');
for(const q of segs(sport)){const l=document.createElementNS(ns,'line');l.setAttribute('x1',q[0]);l.setAttribute('y1',q[1]);l.setAttribute('x2',q[2]);l.setAttribute('y2',q[3]);l.setAttribute('stroke','rgba(255,255,255,.75)');l.setAttribute('stroke-width','.14');s.append(l)}return s}

/* ---------- data layer: shared db when available, device-only demo otherwise ---------- */
let DB=null,uid='',isAdmin=false,demo=false,adminMode=false;
const BK=new Map(),BL=new Map(),today=ymd(new Date());
const key=(f,d,x)=>f+'_'+d+'_'+x;
const refOf=k=>'PG-'+[...k].reduce((a,c)=>(a*33+c.charCodeAt(0))>>>0,5381).toString(36).toUpperCase().slice(0,5);
function persist(){try{localStorage.setItem('pg',JSON.stringify({b:[...BK],l:[...BL]}))}catch(e){}}
function slotState(f,d,x){const k=key(f.id,d,x);if(d===today&&x<=new Date().getHours())return'past';if(BL.has(k))return'blocked';const b=BK.get(k);if(b&&b.status==='confirmed')return b.uid===uid?'mine':'taken';return'free'}
const freeToday=f=>{let n=0;for(let x=f.o;x<f.c;x++)if(slotState(f,today,x)==='free')n++;return n};
async function init(){
  try{const c=window.claude&&await Promise.race([claude.use('db'),new Promise(r=>setTimeout(()=>r(null),6000))]);DB=c||null;
    const u=window.claude&&await claude.use('user');if(u){uid=String(await u.id().catch(()=>''));isAdmin=!!(DB&&await u.canEdit().catch(()=>false))}}catch(e){DB=null}
  if(DB){
    DB.collection('bookings').onSnapshot(s=>{BK.clear();s.docs.forEach(d=>BK.set(d.id,d.data()));renderAll()});
    DB.collection('blocks').onSnapshot(s=>{BL.clear();s.docs.forEach(d=>BL.set(d.id,d.data()));renderAll()});
  }else{
    demo=true;const bn=$('#banner');bn.hidden=false;bn.textContent='Demo mode: bookings are saved in this browser only. A shared backend is needed to show live bookings to other people.';
    try{const s=JSON.parse(localStorage.getItem('pg')||'{}');(s.b||[]).forEach(([k,v])=>BK.set(k,v));(s.l||[]).forEach(([k,v])=>BL.set(k,v));isAdmin=localStorage.getItem('pgadm')==='1';uid=localStorage.getItem('pguid')||('u'+Math.random().toString(36).slice(2));localStorage.setItem('pguid',uid)}catch(e){uid=uid||'u'+Math.random().toString(36).slice(2)}
    const a=$('#adm');a.hidden=false;a.onclick=()=>{isAdmin=!isAdmin;try{localStorage.setItem('pgadm',isAdmin?'1':'0')}catch(e){}renderAll()};
  }
  if(!uid)uid='guest';renderAll();
}
const CONFLICT={ok:false,msg:'Sorry, this slot was just booked. Pick another one.'};
async function book(f,d,x,name){
  const k=key(f.id,d,x);
  if(BL.has(k))return{ok:false,msg:'This slot is blocked by the facility manager.'};
  if([...BK.values()].filter(b=>b.uid===uid&&b.status==='confirmed'&&b.date>=today).length>=2)return{ok:false,msg:'You already hold 2 upcoming bookings. Cancel one to book another.'};
  const rec={fid:f.id,date:d,hr:x,uid,name,status:'confirmed',ref:refOf(k)};
  if(DB){try{const r=DB.doc('bookings/'+k),l=await r.acquire({holder:uid,ttlMs:4000});if(!l.acquired)return CONFLICT;const s=await r.get();if(s.exists&&s.data().status==='confirmed')return CONFLICT;await r.set(rec)}catch(e){return{ok:false,msg:'Could not save the booking. Check your connection and try again.'}}}
  else{const b=BK.get(k);if(b&&b.status==='confirmed')return CONFLICT;persist()}
  BK.set(k,rec);if(demo)persist();return{ok:true,rec}
}
async function cancel(k){
  const b=BK.get(k);if(!b)return'';
  if(!isAdmin&&new Date(b.date+'T'+pad(b.hr)+':00')-Date.now()<7200000)return'Bookings can only be cancelled up to 2 hours before the start.';
  try{if(DB)await DB.doc('bookings/'+k).update({status:'cancelled'});b.status='cancelled';if(demo)persist()}catch(e){return'Could not cancel. Try again.'}return''
}
async function toggleBlock(k){
  try{if(BL.has(k)){if(DB)await DB.doc('blocks/'+k).delete();BL.delete(k)}else{const v={reason:'Maintenance or event'};if(DB)await DB.doc('blocks/'+k).set(v);BL.set(k,v)}if(demo)persist()}catch(e){return'Admin access is needed to block slots.'}return''
}

/* ---------- UI ---------- */
let sport='all';
function renderAll(){renderStats();renderFilters();renderGrid();renderMine();renderAdmin();if(dlg.open&&cur)drawSlots()}
function renderStats(){const n=[...BK.values()].filter(b=>b.status==='confirmed').length,fr=FAC.reduce((a,f)=>a+freeToday(f),0);
  const box=$('#stats');box.replaceChildren(...[[FAC.length,'facilities listed'],[fr,'free slots today'],[n,'bookings made']].map(([v,l])=>h('div',{},String(v),h('span',{},l))))}
function renderFilters(){const box=$('#filters');box.replaceChildren(...['all',...Object.keys(SPORTS)].map(s=>h('button',{class:'chip',type:'button','aria-pressed':String(sport===s),onclick:()=>setSport(s)},s==='all'?'All sports':SPORTS[s])))}
function renderGrid(){const g=$('#grid');const L=FAC.filter(f=>sport==='all'||f.sport===sport);
  g.replaceChildren(...(L.length?L.map(f=>{const n=freeToday(f);const c=h('article',{class:'card'},thumb(f.sport),h('div',{class:'b'},h('h3',{},f.name),h('div',{class:'meta'},SPORTS[f.sport]+' · '+f.area+' · '+(f.indoor?'Indoor':'Outdoor')),h('div',{class:'meta'},'Open '+fmt(f.o)+' to '+fmt(f.c)),h('div',{class:'free'+(n<4?' low':'')},n?n+' free slots today':'No free slots today'),h('button',{class:'btn',type:'button',onclick:()=>openDlg(f)},'Pick a slot')));
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.transform='perspective(700px) rotateY('+((e.clientX-r.left)/r.width-.5)*8+'deg) rotateX('+(-((e.clientY-r.top)/r.height-.5))*8+'deg)'});
    c.addEventListener('pointerleave',()=>c.style.transform='');return c}):[h('div',{class:'empty'},'No facilities for this sport yet. Choose another sport.')]))}
const fname=id=>(FAC.find(f=>f.id===id)||{}).name||'Facility';
function bookingItem(k,b,full){const row=h('div',{class:'item'},h('div',{},h('b',{},fname(b.fid)),h('div',{class:'meta'},new Date(b.date+'T12:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})+', '+fmt(b.hr)+' to '+fmt(b.hr+1)+(full?' · '+b.name:'')+' · ref '+b.ref+' · '+b.status)));
  if(b.status==='confirmed'&&b.date>=today)row.append(h('button',{class:'btn ghost',type:'button',onclick:async()=>{const m=await cancel(k);if(m)alert(m);renderAll()}},'Cancel booking'));return row}
function renderMine(){const L=[...BK].filter(([k,b])=>b.uid===uid).sort((a,b)=>(a[1].date+a[1].hr)>(b[1].date+b[1].hr)?1:-1);
  $('#mylist').replaceChildren(...(L.length?L.map(([k,b])=>bookingItem(k,b,false)):[h('div',{class:'empty'},'No bookings yet. Pick a ground above and choose a free slot.')]))}
function renderAdmin(){$('#admin').hidden=!isAdmin;if(!isAdmin)return;const L=[...BK].sort((a,b)=>(a[1].date+a[1].hr)>(b[1].date+b[1].hr)?1:-1);
  $('#alllist').replaceChildren(...(L.length?L.map(([k,b])=>bookingItem(k,b,true)):[h('div',{class:'empty'},'No bookings yet.')]))}
$('#govlist').replaceChildren(...GOV.map(([t,d,u])=>h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},h('b',{},t),h('span',{},d))));
$('#sports').replaceChildren(...Object.keys(SPORTS).map(s=>h('button',{class:'chip',type:'button','data-s':s,'aria-pressed':'false',onclick:()=>setSport(s)},SPORTS[s])));
function setSport(s){sport=s;document.querySelectorAll('#sports .chip').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===s)));if(s!=='all')morph(s);renderFilters();renderGrid()}
$('#theme').onclick=()=>{const r=document.documentElement,dk=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dk?'light':'dark'};

/* booking dialog */
const dlg=$('#dlg');let cur=null,date=today,pick=null,msgEl=null;
function openDlg(f){cur=f;date=today;pick=null;adminMode=false;drawDlg();dlg.showModal()}
function drawDlg(){
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return d});
  const name=h('input',{type:'text',id:'nm','aria-label':'Your name',placeholder:'Your name',maxlength:'40'});try{name.value=localStorage.getItem('pgname')||''}catch(e){}
  msgEl=h('div',{class:'msg','aria-live':'polite'});
  const go=h('button',{class:'btn',type:'button',id:'go',disabled:''},'Confirm booking');
  go.onclick=async()=>{const nm=name.value.trim();if(!nm){msgEl.className='msg err';msgEl.textContent='Enter your name so the caretaker knows who booked.';return}
    try{localStorage.setItem('pgname',nm)}catch(e){}go.disabled=true;const r=await book(cur,date,pick,nm);
    if(r.ok){msgEl.className='msg ok';msgEl.textContent='Booked. Reference '+r.rec.ref+'. See you on the ground.';pop();pick=null}else{msgEl.className='msg err';msgEl.textContent=r.msg;pick=null}renderAll()};
  const ctl=[name,go];if(isAdmin)ctl.push(h('button',{class:'chip',type:'button','aria-pressed':String(adminMode),onclick:e=>{adminMode=!adminMode;e.target.setAttribute('aria-pressed',String(adminMode));drawSlots()}},'Block mode'));
  dlg.replaceChildren(h('div',{class:'dh'},h('div',{},h('h3',{id:'dt'},cur.name),h('div',{class:'meta'},cur.area+' · '+(cur.indoor?'Indoor':'Outdoor'))),h('button',{class:'btn ghost',type:'button',onclick:()=>dlg.close()},'Close')),
    h('div',{class:'dbody'},h('div',{class:'dates',id:'dates',role:'group','aria-label':'Choose a date'}),h('div',{class:'slots',id:'slots'}),h('div',{class:'form'},ctl),msgEl));
  drawDates();drawSlots()}
function drawDates(){$('#dates').replaceChildren(...[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);const v=ymd(d);return h('button',{type:'button','aria-pressed':String(v===date),onclick:()=>{date=v;pick=null;msgEl.textContent='';drawDates();drawSlots()}},d.toLocaleDateString(undefined,{weekday:'short'}),h('br'),String(d.getDate()))}))}
function drawSlots(){const g=$('#slots');if(!g)return;const out=[];
  for(let x=cur.o;x<cur.c;x++){const st=slotState(cur,date,x),k=key(cur.id,date,x),lab={free:'Free',taken:'Taken',mine:'Yours',blocked:'Blocked',past:'Past'}[st];
    const clickable=st==='free'||(adminMode&&(st==='blocked'||st==='taken'||st==='free'));
    const b=h('button',{type:'button',class:'slot '+st+(pick===x&&st==='free'?' sel':'')+(adminMode&&st!=='past'?' admin':''),'aria-label':fmt(x)+' to '+fmt(x+1)+', '+lab,'aria-pressed':String(pick===x)},fmt(x),h('small',{},lab));
    if(clickable)b.onclick=async()=>{if(adminMode){const m=st==='taken'?await cancel(k):await toggleBlock(k);if(m){msgEl.className='msg err';msgEl.textContent=m}renderAll();return}pick=x;msgEl.textContent='';$('#go').disabled=false;drawSlots()};
    out.push(b)}
  g.replaceChildren(...out);const go=$('#go');if(go)go.disabled=pick==null}
function pop(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const cs=['#C6FF3D','#2DE2E6','#FF9A4D','#fff'];
  for(let i=0;i<40;i++){const s=h('i',{class:'pop'});const a=Math.random()*6.28,r=120+Math.random()*220;s.style.cssText='background:'+cs[i%4]+';--x:'+Math.cos(a)*r+'px;--y:'+(Math.sin(a)*r-60)+'px;--r:'+Math.random()*720+'deg';document.body.append(s);setTimeout(()=>s.remove(),1200)}}

/* hero headline: letters rise once on load */
(()=>{const e=$('#h1'),t=e.textContent;e.textContent='';let i=0;t.split(' ').forEach(w=>{const s=h('span',{class:'w','aria-hidden':'true'});[...w].forEach(c=>{const l=h('span',{class:'l'},c);l.style.animationDelay=(i++*35)+'ms';s.append(l)});e.append(s)})})();

/* ---------- 3D hero ---------- */
let morph=()=>{};
(function(){
  const cv=$('#gl'),hero=cv.parentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!window.THREE){return}
  let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){hero.style.background='radial-gradient(circle at 50% 80%,#14532d,#05070D 70%)';return}
  R.setPixelRatio(Math.min(devicePixelRatio,2));
  const S=new THREE.Scene();S.fog=new THREE.Fog(0x05070d,14,40);
  const cam=new THREE.PerspectiveCamera(50,1,.1,80);
  S.add(new THREE.AmbientLight(0x6070a0,.7));
  const L1=new THREE.PointLight(0xc6ff3d,1.6,30);L1.position.set(-6,6,3);S.add(L1);const L2=new THREE.PointLight(0x2de2e6,1.2,30);L2.position.set(7,6,-2);S.add(L2);
  const gr=new THREE.Mesh(new THREE.CircleGeometry(24,64),new THREE.MeshStandardMaterial({color:0x0e3a21,roughness:.9}));gr.rotation.x=-Math.PI/2;S.add(gr);
  const lm=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9});let lines=null;
  function build(s){if(lines){S.remove(lines);lines.geometry.dispose()}const v=[];segs(s).forEach(q=>v.push(q[0],.02,q[1],q[2],.02,q[3]));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));lines=new THREE.LineSegments(g,lm);S.add(lines)}
  [[-11,-7],[11,-7],[-11,7],[11,7]].forEach(([x,z])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,7,8),new THREE.MeshStandardMaterial({color:0x333a48}));p.position.set(x,3.5,z);S.add(p);
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(1.2,.4,.6),new THREE.MeshBasicMaterial({color:0xfff6c8}));lamp.position.set(x,7.1,z);S.add(lamp);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(4.2,7,24,1,true),new THREE.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.06,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));cone.position.set(x*.8,3.6,z*.8);S.add(cone)});
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1.1,32,24),new THREE.MeshStandardMaterial({color:BALL.football,roughness:.35,metalness:.1,emissive:0x111111}));
  const wire=new THREE.Mesh(new THREE.IcosahedronGeometry(1.16,1),new THREE.MeshBasicMaterial({color:0x000000,wireframe:true,transparent:true,opacity:.35}));ball.add(wire);ball.position.y=2.4;S.add(ball);
  const N=260,pp=new Float32Array(N*3);for(let i=0;i<N;i++){pp[i*3]=(Math.random()-.5)*34;pp[i*3+1]=Math.random()*9;pp[i*3+2]=(Math.random()-.5)*26}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));S.add(new THREE.Points(pg,new THREE.PointsMaterial({color:0xdfff9a,size:.07,transparent:true,opacity:.8})));
  let tgt=new THREE.Color(BALL.football),scl=1,tScl=1,mx=0,my=0,vis=true,t0=0;
  build('football');
  morph=s=>{build(s);tgt=new THREE.Color(BALL[s]);tScl=s==='badminton'?.55:s==='cricket'?.8:1;if(still)frame(0)};
  function size(){const w=hero.clientWidth,hh=hero.clientHeight;R.setSize(w,hh,false);cam.aspect=w/hh;cam.updateProjectionMatrix()}
  function frame(t){const sc=Math.min(1,scrollY/Math.max(1,hero.clientHeight));
    ball.material.color.lerp(tgt,.12);scl+=(tScl-scl)*.1;ball.scale.setScalar(scl);
    if(!still){ball.rotation.y=t*.0006;ball.rotation.x=t*.0003;ball.position.y=2.4+Math.sin(t*.0014)*.35;const a=pg.attributes.position;for(let i=0;i<N;i++){a.array[i*3+1]+=.004;if(a.array[i*3+1]>9)a.array[i*3+1]=0}a.needsUpdate=true}
    cam.position.set(mx*2.2,5.2+sc*10-my*.6,13-sc*9.5);cam.lookAt(0,1.2-sc*1.2,0);R.render(S,cam)}
  function loop(t){if(vis){frame(t)}requestAnimationFrame(loop)}
  size();addEventListener('resize',()=>{size();frame(0)});
  addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(hero);
  if(still){frame(0);addEventListener('scroll',()=>frame(0),{passive:true})}else requestAnimationFrame(loop)
})();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
init();
