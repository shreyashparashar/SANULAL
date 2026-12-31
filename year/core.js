/* CORE: dates (Asia/Kolkata), saving, sync, sound, the opening, and the switch to Birthday Mode.
   Saved on this device:  y27.me (progress), y27.us (shared things), y27.private (Just for Sanu, NEVER synced).
   When signed in with the birthday site's Google login: me -> users/{her|him}.y27, us -> games/y27.
   Preview helpers: ?date=2027-09-15 pretends it is that day, ?preview=all unlocks everything. Previews never save. */
(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q=new URLSearchParams(location.search),PDATE=/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(Q.get('date')||'')?Q.get('date'):null,PALL=Q.get('preview')==='all',PREVIEW=!!(PDATE||PALL);
const NAME={her:'Sanu',him:'Sheru'},OTHER={her:'him',him:'her'};
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const START=Date.UTC(2027,0,1);
const Y=window.Y={$,$$,esc,RM,NAME,OTHER,MN,PREVIEW,rooms:{},act:{}};

/* ---- time, always in India ---- */
const fmtIST=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
Y.now=function(){const p={};fmtIST.formatToParts(new Date()).forEach(x=>p[x.type]=x.value);const iso=PDATE||p.year+'-'+p.month+'-'+p.day,a=iso.split('-').map(Number),u=Date.UTC(a[0],a[1]-1,a[2]);
  return{iso,y:a[0],m:a[1]-1,d:a[2],h:+p.hour,min:+p.minute,s:+p.second,dow:new Date(u).getUTCDay(),idx:Math.round((u-START)/864e5)}};
Y.day=i=>{const x=new Date(START+i*864e5);return{i,m:x.getUTCMonth(),d:x.getUTCDate(),dow:x.getUTCDay(),iso:x.toISOString().slice(0,10)}};
Y.nice=iso=>{const a=iso.split('-');return +a[2]+' '+MN[+a[1]-1]+' '+a[0]};
Y.short=i=>{const d=Y.day(i);return d.d+' '+MN[d.m]};
Y.open=i=>i>=0&&i<365&&(PALL||i<=Y.now().idx);
Y.lastFriday=()=>{const n=Y.now();let u=Date.UTC(n.y,n.m,n.d),back=(n.dow+2)%7;return new Date(u-back*864e5).toISOString().slice(0,10)};
Y.rng=function(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
Y.shuffle=(a,r)=>{a=a.slice();r=r||Math.random;for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
Y.pick=a=>a[Math.floor(Math.random()*a.length)];
Y.id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---- saving ---- */
const mem={};
const load=k=>{try{return JSON.parse((PREVIEW&&mem[k])||localStorage.getItem('y27.'+k))||{}}catch(e){return{}}};
let warned=false;
const store=(k,v)=>{const s=JSON.stringify(v);if(PREVIEW){mem[k]=s;return}try{localStorage.setItem('y27.'+k,s)}catch(e){if(!warned){warned=true;Y.toast('This browser isn\'t letting me save. Private mode, maybe?')}}};
Y.me=load('me');Y.us=load('us');Y.priv=load('private');
const dig=(o,p,mk)=>{for(let i=0;i<p.length;i++){if(o[p[i]]==null){if(!mk)return undefined;o[p[i]]={}}o=o[p[i]]}return o};
Y.get=(o,...p)=>dig(o,p);
/* newest wins for anything stamped with t; numbers keep the larger size; everything else merges */
function merge(a,b){if(a==null)return b;if(b==null)return a;if(typeof a==='number'&&typeof b==='number')return Math.abs(b)>Math.abs(a)?b:a;
  if(typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){const at=a.t2||a.t,bt=b.t2||b.t;if(typeof at==='number'&&typeof bt==='number')return bt>at?b:a;const o={...a};for(const k in b)o[k]=merge(a[k],b[k]);return o}return b}
Y.merge=merge;
let db=null,FV=null,meT=null;Y.role=null;
const wrap=(p,v)=>p.reduceRight((x,k)=>({[k]:x}),v);
Y.saveMe=function(){store('me',Y.me);if(!db||PREVIEW)return;clearTimeout(meT);meT=setTimeout(pushMe,900)};
function pushMe(){clearTimeout(meT);meT=null;db.doc('users/'+Y.role).set({y27:JSON.parse(JSON.stringify(Y.me))},{merge:true}).then(()=>sync('ok'),()=>sync('fail'))}
Y.setMe=(p,v)=>{dig(Y.me,p.slice(0,-1),1)[p[p.length-1]]=v;Y.saveMe()};
Y.bump=(...p)=>Y.setMe(p,(dig(Y.me,p)||0)+1);
Y.setUs=(p,v)=>{dig(Y.us,p.slice(0,-1),1)[p[p.length-1]]=v;store('us',Y.us);if(db&&!PREVIEW)db.doc('games/y27').set(wrap(p,JSON.parse(JSON.stringify(v))),{merge:true}).then(()=>sync('ok'),()=>sync('fail'))};
Y.savePriv=()=>store('private',Y.priv);
addEventListener('pagehide',()=>{if(meT&&db)pushMe()});

/* ---- sync, using the login the birthday site already has ---- */
Y.sync='local';
function sync(s){if(Y.sync===s)return;Y.sync=s;paintAcct();if(s==='fail')Y.toast('Couldn\'t reach the shared space. It\'s safe on this device.')}
const C=window.SANU_CONFIG||{},F=C.firebase||{};
const script=u=>new Promise((a,b)=>{const s=document.createElement('script');s.src=u;s.onload=a;s.onerror=b;document.head.appendChild(s)});
let sdk=null;
function boot(){if(!F.apiKey)return Promise.reject();return sdk||(sdk=(async()=>{const b='https://www.gstatic.com/firebasejs/12.19.0/firebase-';await script(b+'app-compat.js');await Promise.all([script(b+'auth-compat.js'),script(b+'firestore-compat.js')]);
  firebase.initializeApp(F);firebase.auth().onAuthStateChanged(onUser)})().catch(e=>{sdk=null;throw e}))}
async function onUser(u){if(!u){db=null;Y.role=null;Y.sync='local';paintAcct();return}
  const e=(u.email||'').toLowerCase(),r=e===(C.sanuEmail||'').toLowerCase()?'her':e===(C.sheruEmail||'').toLowerCase()?'him':null;
  if(!r){Y.toast('That Google account isn\'t one of ours.');firebase.auth().signOut();return}
  Y.role=r;paintAcct();if(PREVIEW)return;const d=firebase.firestore();FV=firebase.firestore.FieldValue;
  try{const s=await d.doc('users/'+r).get();Y.me=merge(Y.me,(s.exists&&s.data().y27)||{});store('me',Y.me);db=d;pushMe();sync('ok')}catch(x){db=d;sync('fail')}
  let first=true;d.doc('games/y27').onSnapshot(s=>{const v=s.exists?s.data():{};const before=JSON.stringify(Y.us);Y.us=merge(Y.us,v);store('us',Y.us);
    if(first){first=false;d.doc('games/y27').set(JSON.parse(JSON.stringify(Y.us)),{merge:true}).catch(()=>{})}
    if(JSON.stringify(Y.us)!==before&&!s.metadata.hasPendingWrites)refresh()},()=>sync('fail'));
  d.collection('songs').onSnapshot(q=>{Y.cloudSongs=[];q.forEach(x=>Y.cloudSongs.push({...x.data(),_id:x.id}));if(Y.room==='fridays')refresh()},()=>{});
  if(r==='her')d.collection('surprises').onSnapshot(q=>{const n=[];q.forEach(x=>{const v=x.data();if(!v.seen)n.push({id:x.id,...v})});if(!n.length||$('#dlg').open||Y.mode==='bday')return;n.sort((a,b)=>(a.ms||0)-(b.ms||0));
    Y.modal('<h3>I left you a note</h3><p class="hand" style="font-size:21px">'+esc(n[0].text)+'</p>');Y.chime();d.collection('surprises').doc(n[0].id).update({seen:true,seenAt:Date.now()}).catch(()=>{})},()=>{});
  refresh()}
Y.addSongDoc=o=>{if(!db||PREVIEW||!FV)return Promise.reject();return db.collection('songs').add({...o,createdAt:FV.serverTimestamp()})};
Y.signIn=()=>{Y.toast('Opening Google...');boot().then(()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return firebase.auth().signInWithPopup(p)}).then(()=>Y.toast('Signed in. Bringing your things over.'),e=>{const c=(e&&e.code)||'';Y.toast(c.includes('closed')||c.includes('cancelled')?'No problem. Whenever you like.':c.includes('unauthorized-domain')?'This address isn\'t allowed to sign in yet. Use the main site link.':c.includes('blocked')?'The Google window got blocked. Tap once more.':'Sign in didn\'t work. If you\'re inside Instagram, open this in Chrome or Safari.')})};
Y.signOut=()=>{if(meT&&db)pushMe();firebase.auth().signOut().then(()=>Y.toast('Signed out. Everything is still on this device.'))};
/* re-draw only when nobody is typing or mid-game */
function refresh(){const a=document.activeElement;if(a&&/TEXTAREA|INPUT|SELECT/.test(a.tagName)||$('#dlg').open)return;if(Y.onUs){Y.onUs();return}if(Y.mode!=='bday'&&Y.room)Y.draw(true)}
Y.refresh=refresh;

/* ---- icons ---- */
const IC={sun:'M12 17a5 5 0 100-10 5 5 0 000 10zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',gift:'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-3-4s3 4 3 4 1-4 3-4 2 4-3 4',disc:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM12 6a6 6 0 014.5 2',play:'M4 8h16a2 2 0 012 2l-1 7c-.4 2.600-3 2.600-4 .5L16 16H8l-1 1.500c-1 2.100-3.600 2.100-4-.5L2 10a2 2 0 012-2zM7 10.500v3M5.500 12h3M15.500 11h.01M18 13h.01',map:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',book:'M12 6c-2-2-5-2-8-1.500V19c3-.5 6-.5 8 1.500 2-2 5-2 8-1.500V4.500C17 4 14 4 12 6zM12 6v14.500',user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 4-7 8-7s7 2 8 7',spark:'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',lock:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',flag:'M5 21V4M5 5c5-3 8 3 14 0v9c-6 3-9-3-14 0',snd:'M4 10v4h4l5 4V6L8 10zM16 9c1.500 1.500 1.500 4.500 0 6M18.500 6.500c3 3 3 8 0 11',mute:'M4 10v4h4l5 4V6L8 10zM16.500 10l5 5M21.500 10l-5 5',moon:'M20 14.500A8 8 0 119.500 4a6.500 6.500 0 0010.500 10.500z',note:'M9 18V5l11-2v13M6 21a3 3 0 100-6 3 3 0 000 6zM17 19a3 3 0 100-6 3 3 0 000 6z',film:'M4 5h16v14H4zM8 5v14M16 5v14M4 9.500h4M4 14.500h4M16 9.500h4M16 14.500h4',bread:'M6 9c-3-1-2-5 1-5h10c3 0 4 4 1 5v11H6zM9 12c2-1 4 1 6 0v4c-2 1-4-1-6 0z',school:'M3 20V10l9-6 9 6v10zM10 20v-5h4v5M12 9v.01M6 13h2M16 13h2',gavel:'M13 4l7 7M10 7l7 7M11.500 5.500l-4 4 7 7 4-4zM9.500 12.500L3 19l2 2 6.500-6.500',train:'M6 3h12a2 2 0 012 2v10a3 3 0 01-3 3H7a3 3 0 01-3-3V5a2 2 0 012-2zM4 11h16M8 14.500h.01M16 14.500h.01M8 18l-2 3M16 18l2 3',tulip:'M12 13c-4 0-5-3-5-8 2 0 3 1 5 3 2-2 3-3 5-3 0 5-1 8-5 8zM12 13v8M12 20c-3 0-5-1-6-4M12 20c3 0 5-1 6-4',lamp:'M8 3h8l3 8H5zM12 11v9M8 20h8',house:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6M17 4v4',lake:'M2 17c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M4 13l5-8 4 6 2-3 5 5',key:'M8 16a4 4 0 100-8 4 4 0 000 8zM12 12h9M18 12v4M15 12v3',heart:'M12 20s-8-5-8-10.500A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.500C20 15 12 20 12 20z',end:'M5 4h14v17l-7-4-7 4z'};
Y.ic=(n,c)=>'<svg class="i '+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+IC[n]+'"/></svg>';
Y.star=id=>'<button class="star'+(Y.get(Y.me,'stars',id)?' got':'')+'" data-act="star" data-id="'+id+'" aria-label="A small gold star"><svg viewBox="0 0 24 24"><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></svg></button>';

/* ---- whose voice: the site is Sheru talking to Sanu, so 'you' is her and 'me' is him (unless he is the one signed in) ---- */
Y.nm=r=>Y.role==='him'?(r==='her'?'Sanu':'You'):(r==='her'?'You':'Me');Y.nl=r=>Y.role==='him'?(r==='her'?'Sanu':'you'):(r==='her'?'you':'me');Y.says=r=>r==='him'?'I said':'Sanu said';Y.wins=r=>r==='her'?'You win':'I win';

/* ---- small feedback ---- */
let tt;Y.toast=(m,ms)=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),ms||3800)};
let AC=null,snd=false;try{snd=localStorage.getItem('y27.snd')==='1'}catch(e){}
Y.tone=(f,at,len,v,type)=>{if(!snd)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v||.12,t+.015);g.gain.exponentialRampToValueAtTime(.0008,t+(len||.6));o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+(len||.6)+.05)}catch(e){}};
Y.chime=()=>[659,880,1319].forEach((f,i)=>Y.tone(f,i*.09,1));Y.tick=()=>Y.tone(520,0,.09,.08,'triangle');Y.low=()=>Y.tone(170,0,.25,.12,'triangle');
function paintSnd(){const b=$('#snd');b.innerHTML=Y.ic(snd?'snd':'mute');b.setAttribute('aria-pressed',snd);b.setAttribute('aria-label',snd?'Sound is on. Turn it off':'Sound is off. Turn it on')}
function paintAcct(){$('#acct').innerHTML=Y.ic('user')+(Y.role?'<span class="on"></span>':'')}
$('#snd').onclick=()=>{snd=!snd;try{localStorage.setItem('y27.snd',snd?'1':'0')}catch(e){}paintSnd();Y.chime()};
const dlg=$('#dlg');
Y.modal=(h,after)=>{$('#dlgb').innerHTML=h;if(!dlg.open)dlg.showModal();dlg.querySelector('.sheet').scrollTop=0;after&&after($('#dlgb'))};
Y.close=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
$('#acct').onclick=()=>{const L=Y.sync==='ok'?'Saving to your account, so it follows you to every device.':Y.role?'Signed in, but the shared space isn\'t answering. Everything is safe on this device.':'Right now everything saves on this device only. Sign in with the same Google account as the birthday site and it follows you everywhere.';
  Y.modal('<h3>'+(Y.role?'Hi, '+NAME[Y.role]:'Saved on this device')+'</h3><p>'+L+'</p><p class="mute small">Shared things, like Fridays, the bucket list and two-player answers, are visible to both of us. The room that\'s just for you is different: it stays on the device you wrote it on and never gets sent anywhere, not even to me.</p><div class="row gap">'+(Y.role?'<button class="btn g" data-act="signout">Sign out</button>':'<button class="btn" data-act="signin">Continue with Google</button>')+'</div>')};
Y.act.signin=()=>{Y.close();Y.signIn()};Y.act.signout=()=>{Y.close();Y.signOut()};Y.act.close=()=>Y.close();

/* ---- fireworks and confetti ---- */
const cv=$('#fx'),cx=cv.getContext('2d');let P=[],run=false;const COL=['#FFC23D','#ffffff','#FF7EB6','#8B5CF6','#22C59A'];
function size(){const d=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;cx.setTransform(d,0,0,d,0,0)}
function frame(){cx.clearRect(0,0,innerWidth,innerHeight);P=P.filter(p=>p.l>0);for(const p of P){p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.985;p.vy*=.985;p.l-=p.k;cx.globalAlpha=Math.max(0,p.l);cx.fillStyle=p.c;if(p.r){cx.save();cx.translate(p.x,p.y);cx.rotate(p.l*9);cx.fillRect(-4,-2.500,8,5);cx.restore()}else{cx.beginPath();cx.arc(p.x,p.y,1.900,0,7);cx.fill()}}cx.globalAlpha=1;if(P.length)requestAnimationFrame(frame);else run=false}
function go(){if(!run){run=true;size();requestAnimationFrame(frame)}}
Y.boom=(x,y,n)=>{if(RM)return;x=x==null?innerWidth*(.2+Math.random()*.6):x;y=y==null?innerHeight*(.14+Math.random()*.3):y;const c=Y.pick(COL);for(let i=0;i<(n||70);i++){const a=Math.random()*7,s=1.500+Math.random()*4.500;P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:.045,l:1,k:.011+Math.random()*.012,c:Math.random()<.8?c:'#fff'})}go();Y.tone(90+Math.random()*60,0,.5,.08)};
Y.confetti=n=>{if(RM)return;for(let i=0;i<(n||90);i++)P.push({x:innerWidth/2+(Math.random()-.5)*160,y:innerHeight*.55,vx:(Math.random()-.5)*13,vy:-6-Math.random()*9,g:.24,l:1.300,k:.011,c:Y.pick(COL),r:1});go()};
Y.show=(n)=>{for(let i=0;i<(n||7);i++)setTimeout(()=>Y.boom(),i*380)};

/* ---- rooms and navigation ---- */
Y.nav=[['home','Home','home'],['days','Today','gift'],['fridays','Fridays','disc'],['games','Games','play'],['map','More','map']];
Y.wide=[['days','Today'],['months','Months'],['fridays','Fridays'],['games','Games'],['story','Our story'],['you','You'],['little','A little something'],['map','More']];
function paintNav(){const cur=Y.room,tab=Y.nav.some(n=>n[0]===cur)?cur:'map';$('#tabs').innerHTML=Y.nav.map(n=>'<button data-go="'+n[0]+'"'+(n[0]===tab?' aria-current="page"':'')+'>'+Y.ic(n[2])+n[1]+'</button>').join('');$('#widenav').innerHTML=Y.wide.map(n=>'<button data-go="'+n[0]+'"'+(n[0]===cur?' aria-current="page"':'')+'>'+n[1]+'</button>').join('')}
Y.go=(r,arg)=>{const h='#'+r+(arg!=null?'/'+arg:'');if(location.hash===h)route();else location.hash=h};
function route(){let [r,a]=location.hash.slice(1).split('/');if(!Y.rooms[r])r='home';Y.leave&&Y.leave();Y.leave=null;Y.onUs=null;const same=Y.room===r;Y.room=r;Y.arg=a;document.body.dataset.room=r;Y.draw(false);scrollTo(0,0);paintNav();if(!same)Y.tick();const t=getComputedStyle(document.body).getPropertyValue('--bg').trim();$('meta[name=theme-color]').content=t.startsWith('#')?t:'#0a1230'}
Y.kick=t=>{const n=Y.now(),h=n.h%12||12;return '<p class="kick"><span class="pn">'+t+'</span><span class="tm">'+Y.ic(n.h>=6&&n.h<18?'sun':'moon')+h+':'+String(n.min).padStart(2,'0')+(n.h<12?' am':' pm')+'</span></p>'};
const KICK={games:'The games room',story:'From heya to here',you:'All about you',someday:'Later, together',little:'Press for a smile',sanu:'Yours only',map:'Every room',review:'The end of the year',fridays:'Every Friday'};
Y.draw=quiet=>{const v=$('#view'),y=scrollY;v.innerHTML='<div class="'+(quiet?'':'in')+'">'+Y.rooms[Y.room](Y.arg)+'</div>';const rh=$('.room-head',v);if(rh&&KICK[Y.room]&&!$('.kick',v))rh.insertAdjacentHTML('afterbegin',Y.kick(KICK[Y.room]));Y.after&&Y.after();Y.after=null;if(quiet)scrollTo(0,y)};
addEventListener('hashchange',()=>{if(dlg.open)dlg.close();route();$('#view').focus({preventScroll:true})});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){if(dlg.open)dlg.close();const p=g.dataset.go.split('/');Y.go(p[0],p[1]);return}const m=e.target.closest('[data-mode]');if(m){Y.setMode(m.dataset.mode);return}const a=e.target.closest('[data-act]');if(a&&Y.act[a.dataset.act]){if(a.tagName==='FORM')return;Y.act[a.dataset.act](a,e)}});
document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t.getAttribute&&t.getAttribute('role')==='button'&&t.tagName!=='BUTTON'){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-act]');if(f){e.preventDefault();Y.act[f.dataset.act](f,e)}});

/* ---- Birthday Mode: the original page, untouched, in its own frame ---- */
Y.mode='year';let fr=null;
Y.setMode=m=>{if(m===Y.mode)return;Y.mode=m;try{sessionStorage.setItem('y27.mode',m)}catch(e){}const w=$('#bwrap');
  if(m==='bday'){w.hidden=false;$('#tomain').hidden=false;document.body.classList.add('lock');if(!fr){fr=document.createElement('iframe');fr.title='Sanu\'s 24th birthday site';fr.allow='microphone; autoplay; clipboard-read; clipboard-write; encrypted-media; fullscreen';fr.src='birthday.html'+(Y.bhash||'');w.appendChild(fr)}requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('on')));document.title='Happy 24th, Sanu';$('#year').inert=true}
  else{w.classList.remove('on');$('#tomain').hidden=true;document.body.classList.remove('lock');$('#year').inert=false;document.title='A Year of Us';setTimeout(()=>{if(Y.mode==='year'){w.hidden=true;if(fr){fr.remove();fr=null}}},650);Y.draw(true)}
  $$('.mode [data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m))};
$('#tomain').onclick=()=>Y.setMode('year');
Y.act.bgames=()=>{Y.bhash='#games';Y.setMode('bday');Y.bhash=''};

/* ---- the opening ---- */
const intro=$('#intro');
function stars(n){const r=Y.rng(27);let s='';for(let i=0;i<n;i++)s+='<circle cx="'+(r()*100).toFixed(2)+'%" cy="'+(r()*100).toFixed(2)+'%" r="'+(.5+r()*1.300).toFixed(2)+'" fill="#fff" opacity="'+(.25+r()*.65).toFixed(2)+'"/>';return '<svg class="stars" width="100%" height="100%" aria-hidden="true">'+s+'</svg>'}
Y.stars=stars;
function clockSVG(){let t='';for(let i=0;i<60;i++){const a=i*6*Math.PI/180,b=i%5?93:87;t+='<line x1="'+(100+97*Math.sin(a)).toFixed(1)+'" y1="'+(100-97*Math.cos(a)).toFixed(1)+'" x2="'+(100+b*Math.sin(a)).toFixed(1)+'" y2="'+(100-b*Math.cos(a)).toFixed(1)+'" stroke="#FFC23D" stroke-width="'+(i%15?1:2.600)+'"/>'}
  return '<svg class="clock" viewBox="-4 -4 208 208" role="img" aria-label="A clock near midnight"><circle cx="100" cy="100" r="101" fill="#0a1230" stroke="#FFC23D" stroke-width="1.500"/>'+t+'<g id="ch"><path d="M100 108V52" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></g><g id="cm"><path d="M100 112V24" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></g><g id="cs"><path d="M100 118V18" stroke="#FF7EB6" stroke-width="1.300" stroke-linecap="round"/></g><circle cx="100" cy="100" r="4" fill="#FFC23D"/></svg>'}
function hands(sec){/* seconds from midnight, negative before */const g=(id,a)=>{const e=$('#'+id);e&&e.setAttribute('transform','rotate('+a+' 100 100)')};g('cs',sec*6);g('cm',sec/10);g('ch',sec/120)}
let iv=null;
function endIntro(){clearInterval(iv);iv=null;intro.classList.add('bye');document.body.classList.remove('lock');const k=Y.now().idx;if(k>=0&&k<365)Y.setMe(['visits',k],1);Y.draw(true);$('#year').inert=false;setTimeout(()=>{intro.hidden=true;intro.innerHTML=''},RM?0:800)}
function startIntro(){clearInterval(iv);intro.hidden=false;intro.classList.remove('bye');document.body.classList.add('lock');$('#year').inert=true;intro.scrollTop=0}
function hello(){clearInterval(iv);intro.innerHTML=stars(90)+'<button class="skip" data-act="skip">Skip</button><div class="stage"><p class="digits fade">HELLO, 2027</p><h1 class="fade d1" style="margin-top:28px;font-size:clamp(34px,8vw,64px)">Happy New Year, Sanu.</h1><p class="fade d2" style="font-size:20px;margin-top:16px;color:#dfe4ff">Another year, another 365 chances to make you smile.</p><div class="row fade d3" style="justify-content:center;margin-top:34px"><button class="btn" data-act="envelope">I wrote you a letter</button></div></div>';Y.show(8);Y.chime()}
Y.act.skip=()=>{Y.setMe(['seenIntro'],1);endIntro()};
Y.act.envelope=()=>{intro.innerHTML=stars(90)+'<div class="stage"><p class="hand fade" style="font-size:24px">For you, Sanu</p><button class="envl fade" data-act="openenv" aria-label="Open the envelope"><i></i><u></u><em>S</em></button><p class="fade d1" style="color:#dfe4ff">Tap to open</p></div>'};
Y.act.openenv=b=>{if(b.classList.contains('go'))return;b.classList.add('go');Y.chime();setTimeout(()=>{intro.innerHTML=stars(90)+'<div class="stage" style="padding:44px 0 70px"><div class="letter">'+window.LETTER.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p>Love,<br>Your Shreyash.</p></div><div class="row" style="justify-content:center;margin-top:30px"><button class="btn" data-act="enter">Let\'s enter 2027</button></div></div>';intro.scrollTop=0;
  const ps=$$('.letter p',intro);if(RM||!('IntersectionObserver'in window)){ps.forEach(p=>p.classList.add('v'));return}let q=0;const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);setTimeout(()=>e.target.classList.add('v'),220*(q++%6))}}),{root:intro,threshold:.15});ps.forEach(p=>io.observe(p))},RM?0:750)};
Y.act.enter=()=>{Y.setMe(['seenIntro'],1);endIntro();Y.confetti(70)};
Y.act.replay=()=>{startIntro();ceremony()};
Y.act.letter=()=>Y.modal('<div class="hand" style="font-size:20px">'+window.LETTER.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p>Love,<br>Your Shreyash.</p></div>');
/* the last ten seconds of the old year */
function ceremony(){if(RM){hello();return}intro.innerHTML=stars(90)+'<button class="skip" data-act="skip">Skip</button><div class="stage">'+clockSVG()+'<p class="digits" id="cd">5</p></div>';const t0=performance.now();iv=setInterval(()=>{const left=5-(performance.now()-t0)/1000;hands(-Math.max(0,left));if(left<=0){hello();return}const n=String(Math.ceil(left)),c=$('#cd');if(c.textContent!==n){c.textContent=n;Y.tick()}},60)}
/* opened before midnight: a real countdown */
function waiting(){intro.innerHTML=stars(90)+'<div class="stage">'+clockSVG()+'<p style="color:#dfe4ff;font-size:19px">I made you something, Sanu. It opens at midnight.</p><p class="digits" id="cd" style="margin:14px 0 26px">--:--</p><div class="row" style="justify-content:center"><button class="btn g" data-act="early">Look around while you wait</button></div></div>';
  const tick=()=>{const ms=Date.UTC(2026,11,31,18,30)-Date.now();if(ms<=0){hello();return}const s=Math.ceil(ms/1000),h=Math.floor(s/3600),z=n=>String(n).padStart(2,'0');hands(-s);$('#cd').textContent=s<=10?s:(h>=24?Math.ceil(h/24)+' days':(h?h+':':'')+z(Math.floor(s/60)%60)+':'+z(s%60))};tick();iv=setInterval(tick,250)}
Y.act.early=()=>endIntro();

/* ---- start ---- */
Y.start=()=>{paintSnd();paintAcct();$$('.mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode==='year'));const n=Y.now();
  if(n.idx>=0&&n.idx<365&&!Y.get(Y.me,'visits',n.idx))Y.setMe(['visits',n.idx],1);
  route();let m='year';try{m=sessionStorage.getItem('y27.mode')||'year'}catch(e){}
  if(m==='bday')Y.setMode('bday');else if(!Q.has('nointro')){if(n.idx<0){startIntro();waiting()}else if(!Y.me.seenIntro&&n.idx<365){startIntro();ceremony()}}
  let idx=n.idx;setInterval(()=>{const k=Y.now().idx;if(k!==idx){idx=k;if(k>=0&&k<365)Y.setMe(['visits',k],1);if(k===0&&!Y.me.seenIntro&&Y.mode==='year'&&intro.hidden&&!dlg.open){refresh();startIntro();hello()}else if(Y.mode==='year'&&intro.hidden){refresh();Y.toast('It\'s past midnight. I left you something new.')}}},15000);
  setTimeout(()=>boot().catch(()=>{}),1800)};
let typed='';document.addEventListener('keydown',e=>{if(e.key&&e.key.length===1&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){typed=(typed+e.key.toLowerCase()).slice(-14);Y.word&&Y.word(typed,true)}});
})();
