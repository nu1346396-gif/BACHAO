/* Bachao — Gunah se Hifazat. Sara data sirf phone mein (localStorage / IndexedDB). */
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = 'bachao_v1'; // purana data mehfooz rahe
const DAY = 86400000;

/* ------------------------------------------------------------------ data */
const MESSAGES = [
  {ar:'إِنَّ ٱلصَّلَوٰةَ تَنْهَىٰ عَنِ ٱلْفَحْشَآءِ وَٱلْمُنكَرِ', ur:'Beshak namaz behayai aur buri baaton se rokti hai.', ref:'Surah Al-Ankabut 29:45'},
  {ar:'قُلْ يَٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا', ur:'Keh do: Aye mere bando jinhon ne apni jaanon par zyadti ki, Allah ki rehmat se mayoos na ho. Beshak Allah sab gunah maaf kar deta hai.', ref:'Surah Az-Zumar 39:53'},
  {ar:'أَلَمْ يَعْلَم بِأَنَّ ٱللَّهَ يَرَىٰ', ur:'Kya woh nahin jaanta ke Allah dekh raha hai?', ref:'Surah Al-Alaq 96:14'},
  {ar:'إِنَّ ٱلْحَسَنَٰتِ يُذْهِبْنَ ٱلسَّيِّـَٔاتِ', ur:'Beshak nekiyan buraiyon ko mita deti hain.', ref:'Surah Hud 11:114'},
  {ar:'وَلَا تَقْرَبُوا۟ ٱلزِّنَىٰٓ ۖ إِنَّهُۥ كَانَ فَٰحِشَةً وَسَآءَ سَبِيلًا', ur:'Zina ke qareeb bhi na jao, beshak woh behayai hai aur bura rasta hai.', ref:'Surah Al-Isra 17:32'},
  {ar:'إِنَّ ٱللَّهَ يُحِبُّ ٱلتَّوَّٰبِينَ وَيُحِبُّ ٱلْمُتَطَهِّرِينَ', ur:'Beshak Allah tauba karne walon aur paak rehne walon se mohabbat karta hai.', ref:'Surah Al-Baqarah 2:222'},
  {ar:'وَٱلَّذِينَ جَٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا', ur:'Jo hamari raah mein koshish karte hain, hum unhein zaroor apne raaste dikhate hain.', ref:'Surah Al-Ankabut 29:69'},
  {ar:'أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ', ur:'Suno! Allah ke zikr hi se dilon ko sukoon milta hai.', ref:"Surah Ar-Ra'd 13:28"},
  {ar:'وَمَن يَتَّقِ ٱللَّهَ يَجْعَل لَّهُۥ مَخْرَجًا', ur:'Jo Allah se darta hai, Allah us ke liye nikalne ka rasta bana deta hai.', ref:'Surah At-Talaq 65:2'},
  {ar:'قُل لِّلْمُؤْمِنِينَ يَغُضُّوا۟ مِنْ أَبْصَٰرِهِمْ', ur:'Momin mardon se keh do ke apni nigahein neechi rakhein.', ref:'Surah An-Nur 24:30'},
  {ar:'اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا', ur:'Jahan bhi raho Allah se daro, aur burai ke baad neki karo, woh use mita degi.', ref:'Hadees — Jami Tirmidhi'},
  {ar:'التَّائِبُ مِنَ الذَّنْبِ كَمَنْ لَا ذَنْبَ لَهُ', ur:'Gunah se tauba karne wala aisa hai jaise us ne gunah kiya hi nahin.', ref:'Hadees — Sunan Ibn Majah'},
];

const NOTIF_LINES = [
  'Allah dekh raha hai — aap mazboot hain 💪',
  'Ek pal ki lazzat, lambi sharmindagi. Ruk jaiye 🤍',
  'Aap ki streak qeemti hai — use bachaiye 🔥',
  'Khwahish aaye to app khol kar SOS dabaiye 🆘',
  'Wuzu kijiye, 2 rakat padhiye — dil halka hoga 🕌',
  'Akele mat baithiye, kisi se baat kijiye 🗣️',
  'Phone rakh dijiye, thodi der bahar walk kijiye 🚶',
  'Nekiyan buraiyon ko mita deti hain (Hud 11:114) ✨',
  'Allah ki rehmat se kabhi mayoos na hon (Zumar 39:53) 🌙',
  'Yusuf AS ne kaha: Ma\'aazallah — aap bhi kahiye 🤲',
  '"Inni akhafullah" — main Allah se darta hoon 🛡️',
  'Nigah neechi, dil saaf, rooh khush 🌿',
  'Jo cheez Allah ke liye chhodi jaye, Allah us se behtar deta hai 🎁',
  'Aaj ka sabr kal ki khushi hai 🌅',
  'Shaitan kehta hai "bas ek baar" — yahi jhoot hai ❌',
  'Ek waqia suniye — dil mazboot ho jayega 📖',
  'Astaghfirullah — 3 baar padh lijiye 📿',
  'Aap akele nahin — Allah aap ke saath hai 🤍',
  'Jawani mein ibadat = Arsh ka saaya ☀️',
  'Har guzarta minute aap ki jeet hai ⏱️',
];
const MORNING_LINES = [
  'Subah bakhair! Aaj ka din Allah ke naam — nigah aur dil ki hifazat 🌅',
  'Naya din, naya mauqa. Fajr ki tarah apna din bhi roshan kijiye ☀️',
  'Aaj ka irada: koi gunah nahin, sirf nekiyan InshaAllah 💪',
  'Subah ke azkaar padh lijiye — din bhar ki hifazat 🛡️',
  'Kal se behtar aaj — aap ki streak barh rahi hai 🔥',
  'Allah ki raza sab se badi kamyabi hai 🌙',
  'Aaj kisi ke saath ek neki zaroor kijiye 🤝',
  'Duaa: Allahumma ighfir zanbi wa tahhir qalbi wa hassin farji 🤲',
  'Jo apni jawani paak rakhta hai, Allah usay izzat deta hai 👑',
  'Quran ki kuch ayaat padh kar din shuru kijiye 📖',
  'Raat ki ghaltiyon par tauba, din ka naya aaghaz ✨',
  'Aap kar sakte hain — aaj bhi jeetenge InshaAllah 🏆',
];
const CHECKS = ['Fajr','Zuhr','Asr','Maghrib','Isha','Quran ki tilawat','Subah/shaam ke azkaar','Nigah ki hifazat','Ek waqia suna/padha','Kisi ke saath neki','Istighfar 100 baar'];
const ZIKR = ['سُبْحَانَ ٱللَّٰهِ','ٱلْحَمْدُ لِلَّٰهِ','ٱللَّٰهُ أَكْبَرُ','أَسْتَغْفِرُ ٱللَّٰهَ','لَا إِلَٰهَ إِلَّا ٱللَّٰهُ','لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ'];
const GOALS = [1,3,7,14,21,30,40,60,90,180,365];
const BADGES = [[1,'🌱','1 din'],[3,'⭐','3 din'],[7,'🔥','1 hafta'],[14,'💎','2 hafte'],[21,'🛡️','21 din'],[30,'🌙','1 mahina'],[40,'🕌','40 din'],[60,'🦁','2 mahine'],[90,'👑','90 din'],[180,'🌟','6 mahine'],[365,'🏆','1 saal'],[730,'🕋','2 saal']];
const INTERVALS = [[0,'Band'],[1,'1 min'],[5,'5 min'],[10,'10 min'],[15,'15 min'],[30,'30 min'],[60,'1 ghanta'],[120,'2 ghante']];
const DEFAULT_TIMES = ['05:30','07:00','09:00','13:00','17:00','21:00','23:00'];

/* ------------------------------------------------------------------ state */
function defaults(){
  return {start:Date.now(), best:0, reasons:['Allah ko raazi karna','Apni izzat aur sukoon ke liye'], log:[], daily:{},
    interval:5, sound:true, ongoing:true, times:DEFAULT_TIMES.slice(), tasbeeh:0, zikr:0, ayat:0, announced:0,
    onboarded:false, storyDone:[], music:'off', vol:35, font:1.3, autoNext:true, speed:1, naatName:'',
    lat:null, lng:null, city:'', prayerOn:true, asr:2, duroodEvery:60, voice:true, prayed:{}, geminiKey:'', files:[], lfont:1, lang:'ro', tone:'noor'};
}
let S = load();
let LANG = S.lang || 'ro';
function T(s){ return s; } // i18n.js ise asal tarjume se badal deta hai
const I18N_READY = new Promise(r=>window.addEventListener('i18n-ready', r, {once:true}));
function load(){
  try{ const d = JSON.parse(localStorage.getItem(KEY)); if(d) return Object.assign(defaults(), d); }catch(e){}
  return defaults();
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'),2800); }
const today = () => { const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad = n => String(n).padStart(2,'0');
const rnd = a => a[Math.floor(Math.random()*a.length)];
const vib = p => { try{ navigator.vibrate && navigator.vibrate(p); }catch(e){} };

/* ------------------------------------------------------------------ native bridge */
const CAP = window.Capacitor;
const NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
const reg = n => (window.capacitorExports && window.capacitorExports.registerPlugin) ? window.capacitorExports.registerPlugin(n) : (CAP && CAP.Plugins ? CAP.Plugins[n] : null);
const Alarm = NATIVE ? reg('BachaoAlarm') : null;
const LN = NATIVE ? reg('LocalNotifications') : null;
const TTS = NATIVE ? reg('TextToSpeech') : null;
if(NATIVE) document.documentElement.classList.add('native');
let alarmStatus = null;

async function syncNative(){
  if(!Alarm) return;
  try{
    const opt = {interval:S.interval, start:S.start, sound:S.sound, ongoing:S.ongoing, times:S.times,
      messages:NOTIF_LINES, morning:MORNING_LINES, voice:S.voice, duroodEvery:S.duroodEvery, prayerOn:S.prayerOn, asrFactor:S.asr,
      prayedKeys:Object.keys(S.prayed||{}).slice(-20), lang:S.lang||'ro', tone:S.tone||'noor'};
    if(S.lat!=null && S.lng!=null){ opt.lat=S.lat; opt.lng=S.lng; }
    if(typeof methodOf==='function'){ const m=methodOf(); opt.fajrAngle=m[0]; opt.ishaAngle=m[1]||18; opt.ishaMin=m[2]||0; }
    opt.offsets=(S.offsets||[0,0,0,0,0,0]).map(x=>+x||0); opt.azan=!!S.azan; opt.ramadan=S.ramadan||'auto';
    opt.sehriBefore=S.sehriBefore||45; opt.hijriAdj=S.hijriAdj||0;
    alarmStatus = await Alarm.configure(opt);
  }catch(e){ console.log('alarm configure error', e); }
  renderRemind();
}
async function refreshStatus(){ if(!Alarm) return; try{ alarmStatus = await Alarm.getStatus(); }catch(e){} renderRemind(); }
async function askNotif(){
  if(NATIVE){
    try{ const r = await LN.requestPermissions(); if(r.display!=='granted'){ toast('Notifications ki ijazat dein — Settings khul rahi hai'); await Alarm.openNotificationSettings(); } }catch(e){}
    await syncNative(); return;
  }
  if(!window.Notification) return toast('Is browser mein notifications nahin. Android app download karein.');
  const p = await Notification.requestPermission();
  if(p==='granted'){ webNotify('Notifications ON ho gayin! 🤍'); startWebTimers(); }
  renderRemind();
}

/* ------------------------------------------------------------------ sky animation */
(function sky(){
  const cv=$('#sky'), ctx=cv.getContext('2d'); let W,H,stars=[],shoot=null,dpr=Math.min(2,window.devicePixelRatio||1);
  function size(){ W=cv.width=innerWidth*dpr; H=cv.height=innerHeight*dpr; cv.style.width=innerWidth+'px'; cv.style.height=innerHeight+'px';
    stars=Array.from({length:Math.round(innerWidth*innerHeight/9000)},()=>({x:Math.random()*W,y:Math.random()*H*0.8,r:(Math.random()*1.3+0.3)*dpr,p:Math.random()*6.28,s:0.01+Math.random()*0.03})); }
  size(); addEventListener('resize',size);
  function frame(){
    if(document.hidden){ requestAnimationFrame(frame); return; }
    ctx.clearRect(0,0,W,H);
    for(const s of stars){ s.p+=s.s; ctx.globalAlpha=0.35+0.65*Math.abs(Math.sin(s.p)); ctx.fillStyle='#fff8e1'; ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,6.28); ctx.fill(); }
    if(!shoot && Math.random()<0.004) shoot={x:Math.random()*W*0.7,y:Math.random()*H*0.3,l:0};
    if(shoot){ shoot.l+=1; const x=shoot.x+shoot.l*9*dpr,y=shoot.y+shoot.l*4*dpr; const g=ctx.createLinearGradient(x,y,x-90*dpr,y-40*dpr);
      g.addColorStop(0,'rgba(255,240,200,.9)'); g.addColorStop(1,'rgba(255,240,200,0)'); ctx.globalAlpha=1; ctx.strokeStyle=g; ctx.lineWidth=2*dpr;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-90*dpr,y-40*dpr); ctx.stroke(); if(shoot.l>45) shoot=null; }
    ctx.globalAlpha=1; requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ------------------------------------------------------------------ confetti */
function confetti(){
  const cv=$('#confetti'), ctx=cv.getContext('2d'); cv.width=innerWidth; cv.height=innerHeight;
  const cols=['#ffe29a','#e8b54d','#1ba886','#ffffff','#f0715c'];
  const ps=Array.from({length:140},()=>({x:innerWidth/2,y:innerHeight*0.35,vx:(Math.random()-.5)*12,vy:Math.random()*-12-3,r:Math.random()*6+3,c:rnd(cols),a:Math.random()*6,va:(Math.random()-.5)*.3}));
  let t=0; (function f(){ t++; ctx.clearRect(0,0,cv.width,cv.height);
    for(const p of ps){ p.vy+=0.32; p.x+=p.vx; p.y+=p.vy; p.a+=p.va; ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.a); ctx.fillStyle=p.c; ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2); ctx.restore(); }
    if(t<150) requestAnimationFrame(f); else ctx.clearRect(0,0,cv.width,cv.height); })();
  vib([40,40,80]);
}

/* ------------------------------------------------------------------ tabs */
function go(page){
  $$('.tabs button').forEach(x=>x.classList.toggle('on', x.dataset.page===page));
  $$('.page').forEach(p=>p.classList.remove('active'));
  const el=$('#'+page); void el.offsetWidth; el.classList.add('active');
  if(page==='progress') renderProgress();
  if(page==='remind') refreshStatus();
  window.scrollTo({top:0});
}
$$('.tabs button').forEach(b => b.onclick = () => go(b.dataset.page));
document.addEventListener('click', e => { const g=e.target.closest('[data-goto]'); if(g) go(g.dataset.goto); });

/* ------------------------------------------------------------------ streak */
let lastSec=-1;
function renderStreak(){
  const ms = Math.max(0, Date.now()-S.start), days = Math.floor(ms/DAY);
  const h=Math.floor(ms%DAY/3600000), m=Math.floor(ms%3600000/60000), s=Math.floor(ms%60000/1000);
  if(days > S.best){ S.best = days; save(); }
  $('#streakDays').textContent = days;
  const set=(id,v)=>{ const el=$(id); if(el.textContent!==v){ el.textContent=v; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } };
  set('#cH',pad(h)); set('#cM',pad(m)); set('#cS',pad(s));
  const goal = GOALS.find(g=>g>days) || days+30, prev = [...GOALS].reverse().find(g=>g<=days) || 0;
  $('#goalText').textContent = `Agla target: ${goal} din`;
  const frac = Math.min(1,(ms/DAY-prev)/(goal-prev));
  $('#ringFg').style.strokeDashoffset = 603*(1-frac);
  $('#pillBest').textContent = `🏆 Best: ${S.best} din`;
  $('#pillWins').textContent = `🛡️ ${S.log.filter(l=>l.type==='won').length} jeet`;
  const reached = [...GOALS].reverse().find(g=>g<=days) || 0;
  if(reached > (S.announced||0)){ S.announced=reached; save(); if(lastSec!==-1){ confetti(); toast(`MashaAllah! ${reached} din mukammal 🎉`); } }
  lastSec = s;
}
$('#slipBtn').onclick = () => {
  if(!confirm('Koi baat nahin — har insaan se ghalti hoti hai. Sachi tauba karein aur naye sire se shuru karein. Streak dobara shuru karein?')) return;
  S.log.unshift({t:Date.now(), type:'slip'}); S.start = Date.now(); S.announced=0; save(); renderStreak(); syncNative();
  showSOS('tauba');
};

/* ------------------------------------------------------------------ ayat & reasons */
function renderAyat(){ const m = MESSAGES[S.ayat % MESSAGES.length]; const c=$('.ayat'); c.classList.remove('fade'); void c.offsetWidth; c.classList.add('fade');
  $('#ayatAr').textContent=m.ar; $('#ayatUr').textContent=m.ur; $('#ayatRef').textContent='— '+m.ref; }
$('#nextAyat').onclick = () => { S.ayat++; save(); renderAyat(); };
function renderReasons(){
  $('#reasonList').innerHTML = S.reasons.map((r,i)=>`<li><span class="no-tr">• ${esc(r)}</span><button data-i="${i}">✕</button></li>`).join('') || '<li class="muted">Abhi koi wajah nahin likhi</li>';
  $$('#reasonList button').forEach(b=>b.onclick=()=>{S.reasons.splice(b.dataset.i,1);save();renderReasons();});
}
$('#addReason').onclick = () => { const v=$('#reasonInput').value.trim(); if(!v) return; S.reasons.push(v); $('#reasonInput').value=''; save(); renderReasons(); toast('Wajah save ho gayi 💪'); };

/* ------------------------------------------------------------------ SOS */
let sosTimer=null, breathTimer=null;
function stopTimers(){ clearInterval(sosTimer); clearInterval(breathTimer); }
const SOS_ORDER=['start','breath','move','remind'];
function dots(step){ const i=SOS_ORDER.indexOf(step); return i<0?'':`<div class="steps-dots">${SOS_ORDER.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>`; }
function showSOS(step='start'){
  stopTimers(); $('#sos').classList.remove('hidden');
  const box = $('#sosStep'); const m = rnd(MESSAGES); const st = STORIES.length ? rnd(STORIES) : null;
  const steps = {
    start: `${dots('start')}<div class="big-emoji">🤍</div><h2>Ruk jaiye. Aap akele nahin.</h2>
      <p>${T('Yeh khwahish samandar ki lehar ki tarah hai — <b>10-15 minute</b> mein khud utar jati hai. Bas itni der mazboot rahiye.')}</p>
      <p class="arabic">أَعُوذُ بِٱللَّٰهِ مِنَ ٱلشَّيْطَٰنِ ٱلرَّجِيمِ</p><p>${T("Pehle dil se <b>A'oozu billahi minash shaitanir rajeem</b> padhiye.")}</p>
      <button class="btn" data-go="breath">Padh liya — aage chalein ›</button>`,
    breath: `${dots('breath')}<h2>Saans lijiye 🌬️</h2><div class="breath" id="breathCircle">Saans andar</div>
      <p>${T('Har saans ke saath dil mein <b>"Allah"</b> kahiye.')}</p><div class="timer" id="sosTime">1:00</div>
      <button class="btn" data-go="move">Aage ›</button>`,
    move: `${dots('move')}<h2>Jagah badal dijiye 🚶</h2>
      <p>${T('✔️ Phone neeche rakhiye ya band kar dijiye<br>✔️ Kamre se bahar niklein, logon ke beech jayen<br>✔️ <b>Wuzu</b> kijiye — thanda paani chehre par<br>✔️ 2 rakat nafl padhiye')}</p>
      <div class="timer" id="sosTime">10:00</div><p>Timer khatam hone tak in mein se koi kaam kijiye.</p>
      ${(S.partner && S.partner.phone)?`<button class="chip sos-partner" data-go="callpartner">🆘 ${T('Apne saathi ko bulao — "mujhe roko"')}</button><br>`:''}
      ${st?`<button class="chip" data-story="${st.id}">📖 Tab tak ek waqia sunein</button><br>`:''}
      <button class="btn" data-go="remind">Aage ›</button>`,
    remind: `${dots('remind')}<h2>Yaad rakhiye ✨</h2><p class="arabic">${m.ar}</p><p>${m.ur}</p><p style="opacity:.7">— ${m.ref}</p>
      ${S.reasons.length?'<p><b>'+T('Aap ki apni wajah:')+'</b><br><span class="no-tr">'+S.reasons.map(esc).join('<br>')+'</span></p>':''}
      <button class="btn" data-go="won">✅ Main bach gaya, Alhamdulillah</button><br><button class="chip" data-go="breath">Abhi bhi mushkil hai</button>`,
    won: `<div class="big-emoji">🏆</div><h2>MashaAllah!</h2><p>Aap ne shaitan ko hara diya. Yeh jeet Allah ke haan likhi gayi.</p>
      <p>Is waqt kaisa mehsoos ho raha tha? (pattern samajhne ke liye)</p>
      <div>${['Akela tha','Bore tha','Thaka hua','Pareshan/ghussa','Raat der tak jaga','Phone/social media'].map(f=>`<button class="chip" data-feel="${f}">${f}</button>`).join('')}</div>`,
    tauba: `<div class="big-emoji">🤲</div><h2>Tauba ka darwaza khula hai</h2>
      <p class="arabic">${MESSAGES[11].ar}</p><p>${MESSAGES[11].ur}</p>
      <p>${T('Abhi: wuzu karein, 2 rakat <b>Salat-ut-Tauba</b> padhein, sache dil se maafi maangein aur pakka irada karein. Mayoosi shaitan ka hathiyar hai — aap phir se shuru kar sakte hain.')}</p>
      <p class="arabic">أَسْتَغْفِرُ ٱللَّٰهَ رَبِّي مِن كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ</p>
      <button class="chip" data-story="9">📖 "Baar baar giro, baar baar utho" sunein</button><br>
      <button class="btn" data-go="close">InshaAllah, naye sire se 💪</button>`
  };
  box.innerHTML = steps[step];
  box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{ vib(15); const g=b.dataset.go;
    if(g==='callpartner'){ const ph=(S.partner||{}).phone; if(ph && typeof instantHelpMsg==='function'){ window.open(`https://wa.me/${ph}?text=${encodeURIComponent(instantHelpMsg())}`, '_blank'); toast(T('Saathi ko paigham ja raha hai — ab uska intezar karo, gunah mat karo 🤲')); } return; }
    g==='close'?closeSOS():(g==='won'?logWin():showSOS(g)); });
  box.querySelectorAll('[data-feel]').forEach(b=>b.onclick=()=>{ if(S.log[0]) S.log[0].feel=b.dataset.feel; save(); closeSOS(); toast('Jazak Allah! Aap mazboot hain 💪'); });
  box.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>{ closeSOS(); openStory(STORIES.findIndex(s=>s.id==b.dataset.story), true); });
  if(step==='breath'){ runTimer(60); const c=$('#breathCircle'); let inn=false; const f=()=>{inn=!inn; c.classList.toggle('in',inn); c.textContent=inn?'Saans andar':'Saans bahar'; vib(inn?30:0);}; f(); breathTimer=setInterval(f,4000); }
  if(step==='move') runTimer(600);
}
function runTimer(sec){ const el=$('#sosTime'); sosTimer=setInterval(()=>{ sec--; if(sec<=0){clearInterval(sosTimer); el.textContent='✔️'; vib([60,60,60]); return;} el.textContent=Math.floor(sec/60)+':'+pad(sec%60); },1000); }
function logWin(){ S.log.unshift({t:Date.now(), type:'won'}); save(); confetti(); showSOS('won'); }
function closeSOS(){ stopTimers(); $('#sos').classList.add('hidden'); renderStreak(); }
$('#sosBtn').onclick = () => { vib(20); showSOS('start'); };
$('#sosClose').onclick = closeSOS;

/* ------------------------------------------------------------------ stories */
let STORIES = [], AUDIO = {};
async function loadStories(){
  try{ STORIES = await LIB.stories(); }catch(e){ STORIES=[]; }
  try{ AUDIO = await (await fetch('audio/manifest.json')).json(); }catch(e){ AUDIO={}; }
  renderStoryList(); renderTeaser();
}
function renderStoryList(){
  const urT = (LANG==='ur');
  $('#storyList').innerHTML = STORIES.map((s,i)=>`<div class="card story reveal no-tr" data-i="${i}">
      <div class="s-emoji">${s.emoji}</div>
      <div class="s-body"><div class="${urT?'urdu ':''}s-title">${esc(s.title)}</div><div class="s-roman">${esc(urT?s.ref:s.ref)}</div>
      ${S.storyDone.includes(s.id)?'<div class="s-done">✓ Sun liya</div>':''}</div>
      <button class="s-play" data-play="${i}">▶</button></div>`).join('');
  $$('#storyList .story').forEach(el=>el.onclick=e=>{ const p=e.target.closest('[data-play]'); openStory(+el.dataset.i, !!p); });
}
function renderTeaser(){
  if(!STORIES.length){ $('#storyTeaser').classList.add('hidden'); return; }
  const idx = Math.floor(Date.now()/DAY) % STORIES.length, s = STORIES[idx];
  $('#teaserBody').innerHTML = `<div class="story no-tr" id="teaserStory"><div class="s-emoji">${s.emoji}</div><div class="s-body"><div class="${LANG==='ur'?'urdu ':''}s-title">${esc(s.title)}</div><div class="s-roman">${esc(s.ref)}</div></div><button class="s-play">▶</button></div>`;
  $('#teaserStory').onclick = () => openStory(idx, true);
}
$('#playAll').onclick = () => { S.autoNext=true; save(); openStory(0, true); };

/* --- reader + player --- */
const A = $('#storyAudio');
let cur = -1, paras = [], ttsIdx = 0, ttsPlaying = false, mode = 'audio';
function openStory(i, autoplay){
  if(i<0 || !STORIES[i]) return;
  stopPlayback(); cur = i; const s = STORIES[i];
  $('#reader').classList.remove('hidden');
  $('#rEmoji').textContent = s.emoji; $('#rTitle').textContent = s.title; $('#rRef').textContent = s.ref;
  $('#rTitle').classList.toggle('urdu', LANG==='ur'); $('#rText').classList.toggle('urdu', LANG==='ur'); $('#rText').classList.add('no-tr'); $('#rTitle').classList.add('no-tr');
  paras = s.text.split(/\n\n+/);
  $('#rText').innerHTML = paras.map((p,k)=>`<p data-k="${k}" class="${/^(سبق|Sabaq|Lesson)/.test(p)?'lesson':''}">${esc(p)}</p>`).join('');
  $('#rText').style.fontSize = S.font+'rem';
  $('#readerCount').textContent = `Waqia ${i+1} / ${STORIES.length}`;
  $('#readerBody').scrollTop = 0;
  $('#pAuto').checked = S.autoNext; $('#pSpeed').textContent = S.speed.toFixed(1)+'x';
  const aKey = (LANG==='en' ? 'en-' : '') + s.id;
  mode = AUDIO[aKey] ? 'audio' : 'tts';
  if(mode==='audio'){ A.src = LANG==='en' ? `audio/en/story-${s.id}.mp3` : `audio/story-${s.id}.mp3`; A.playbackRate = S.speed; $('#pMode').textContent = '🎙️ Urdu awaaz'; }
  else { A.removeAttribute('src'); $('#pMode').textContent = NATIVE ? '🗣️ Phone ki Urdu awaaz (paragraph highlight hoga)' : '🗣️ Browser ki awaaz'; ttsIdx = 0; }
  $('#pSeek').value = 0; $('#pCur').textContent='0:00'; $('#pDur').textContent = mode==='tts' ? `${paras.length} hisse` : '0:00';
  setPlayIcon(false);
  if(autoplay) play();
}
function setPlayIcon(on){ $('#pPlay').textContent = on ? '❚❚' : '▶'; $('#pPlay').classList.toggle('playing', on); }
function play(){
  ensureMusicOnStory();
  if(mode==='audio'){ A.playbackRate=S.speed; A.play().then(()=>setPlayIcon(true)).catch(()=>{ mode='tts'; play(); }); }
  else { ttsPlaying = true; setPlayIcon(true); speakFrom(ttsIdx); }
}
function pause(){ if(mode==='audio') A.pause(); else { ttsPlaying=false; ttsStop(); } setPlayIcon(false); }
function stopPlayback(){ try{ A.pause(); }catch(e){} ttsPlaying=false; ttsStop(); setPlayIcon(false); $$('#rText p.speaking').forEach(p=>p.classList.remove('speaking')); }
function finished(){
  const s=STORIES[cur]; if(s && !S.storyDone.includes(s.id)){ S.storyDone.push(s.id); save(); renderStoryList(); }
  setPlayIcon(false);
  if(S.autoNext && cur < STORIES.length-1){ toast('Agla waqia shuru ho raha hai…'); setTimeout(()=>openStory(cur+1,true),1800); }
  else if(S.autoNext){ toast('Sab waqiat mukammal — MashaAllah 🌟'); }
}
A.addEventListener('timeupdate',()=>{ if(!A.duration) return; $('#pSeek').value = A.currentTime/A.duration*1000; $('#pCur').textContent = fmt(A.currentTime); $('#pDur').textContent = fmt(A.duration);
  const k = Math.min(paras.length-1, Math.floor(A.currentTime/A.duration*paras.length)); highlight(k, false); });
A.addEventListener('ended', finished);
A.addEventListener('error', ()=>{ if(mode==='audio' && A.getAttribute('src')){ mode='tts'; $('#pMode').textContent='🗣️ Phone ki Urdu awaaz'; if($('#pPlay').classList.contains('playing')) play(); } });
const fmt = t => Math.floor(t/60)+':'+pad(Math.floor(t%60));
function highlight(k, scroll=true){ $$('#rText p').forEach(p=>p.classList.toggle('speaking', +p.dataset.k===k)); if(scroll){ const el=$(`#rText p[data-k="${k}"]`); el && el.scrollIntoView({behavior:'smooth',block:'center'}); } }

/* TTS (jab mp3 na ho) */
let ttsToken = 0;
async function speakFrom(k){
  const my = ++ttsToken;
  for(let i=k;i<paras.length;i++){
    if(!ttsPlaying || my!==ttsToken) return;
    ttsIdx=i; highlight(i); $('#pSeek').value = i/paras.length*1000; $('#pCur').textContent = `${i+1}/${paras.length}`;
    const ok = await ttsSay(paras[i], my);
    if(my!==ttsToken) return;
    if(!ok){ ttsPlaying=false; setPlayIcon(false); toast('Phone mein Urdu awaaz install nahin — Settings → Text-to-speech → Google → Urdu download karein'); try{ TTS && TTS.openInstall(); }catch(e){} return; }
  }
  if(my===ttsToken && ttsPlaying){ ttsPlaying=false; ttsIdx=0; finished(); }
}
async function ttsSay(text, my){
  text = text.replace(/[ﷺ]/g,' صلی اللہ علیہ وسلم ');
  if(TTS){
    try{ await TTS.speak({text, lang:LANG==='en'?'en-US':'ur-PK', rate:0.9*S.speed, pitch:1.0, volume:1.0, category:'playback'}); return true; }
    catch(e){
      if(my!==ttsToken) return true;               // user ne khud roka
      try{ await TTS.speak({text, lang:'ur', rate:0.9*S.speed}); return true; }catch(e2){ return my!==ttsToken; }
    }
  }
  if('speechSynthesis' in window){
    return new Promise(res=>{ const u=new SpeechSynthesisUtterance(text); u.lang='ur-PK'; u.rate=0.9*S.speed;
      const v=speechSynthesis.getVoices().find(v=>/^ur/i.test(v.lang)); if(v) u.voice=v; u.onend=()=>res(true); u.onerror=()=>res(true); speechSynthesis.speak(u); });
  }
  return false;
}
function ttsStop(){ ttsToken++; try{ TTS && TTS.stop(); }catch(e){} try{ window.speechSynthesis && speechSynthesis.cancel(); }catch(e){} }

$('#pPlay').onclick = () => { vib(10); $('#pPlay').classList.contains('playing') ? pause() : play(); };
$('#pNext').onclick = () => cur<STORIES.length-1 && openStory(cur+1, true);
$('#pPrev').onclick = () => cur>0 && openStory(cur-1, true);
$('#pBack').onclick = () => { if(mode==='audio') A.currentTime=Math.max(0,A.currentTime-10); else { ttsIdx=Math.max(0,ttsIdx-1); if(ttsPlaying) speakFrom(ttsIdx); else highlight(ttsIdx); } };
$('#pFwd').onclick = () => { if(mode==='audio') A.currentTime=Math.min(A.duration||0,A.currentTime+10); else { ttsIdx=Math.min(paras.length-1,ttsIdx+1); if(ttsPlaying) speakFrom(ttsIdx); else highlight(ttsIdx); } };
$('#pSeek').oninput = e => { const f=e.target.value/1000; if(mode==='audio'){ if(A.duration) A.currentTime=f*A.duration; } else { ttsIdx=Math.min(paras.length-1,Math.floor(f*paras.length)); if(ttsPlaying) speakFrom(ttsIdx); else highlight(ttsIdx); } };
$('#pSpeed').onclick = () => { const sp=[0.8,1,1.2,1.5]; S.speed = sp[(sp.indexOf(S.speed)+1)%sp.length]; save(); $('#pSpeed').textContent=S.speed.toFixed(1)+'x'; A.playbackRate=S.speed; if(mode==='tts' && ttsPlaying) speakFrom(ttsIdx); };
$('#pAuto').onchange = e => { S.autoNext = e.target.checked; save(); };
$('#readerFont').onclick = () => { S.font = S.font>=1.7 ? 1.1 : +(S.font+0.2).toFixed(1); save(); $('#rText').style.fontSize=S.font+'rem'; };
$('#readerClose').onclick = () => { stopPlayback(); $('#reader').classList.add('hidden'); };
$('#pMusic').onclick = () => openMusic();
$$('#rText').forEach(el=>el.addEventListener('click',e=>{ const p=e.target.closest('p'); if(p && mode==='tts'){ ttsIdx=+p.dataset.k; ttsPlaying=true; setPlayIcon(true); speakFrom(ttsIdx); } }));

/* ------------------------------------------------------------------ background music (barish / apni naat) */
const BG = $('#bgAudio');
const idb = { open(){ return new Promise((res,rej)=>{ const r=indexedDB.open('bachao',1); r.onupgradeneeded=()=>r.result.createObjectStore('files'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async put(k,v){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('files','readwrite'); t.objectStore('files').put(v,k); t.oncomplete=res; t.onerror=()=>rej(t.error); }); },
  async get(k){ const db=await this.open(); return new Promise((res,rej)=>{ const q=db.transaction('files').objectStore('files').get(k); q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error); }); } };
let naatUrl = null, plIdx = 0;
async function fileUrl(id){ try{ const b=await idb.get(id); return b ? URL.createObjectURL(b) : null; }catch(e){ return null; } }
async function playFileAt(i){
  if(!S.files.length) return false;
  plIdx = ((i % S.files.length) + S.files.length) % S.files.length;
  naatUrl && URL.revokeObjectURL(naatUrl);
  naatUrl = await fileUrl(S.files[plIdx].id);
  if(!naatUrl) return false;
  BG.loop = S.files.length===1; BG.src = naatUrl; BG.volume=S.vol/100; BG.play().catch(()=>{});
  S.naatName = S.files[plIdx].name; renderMusic(); return true;
}
BG.addEventListener('ended', ()=>{ if(S.music==='naat' && S.files.length>1) playFileAt(plIdx+1); });
async function setMusic(m, playNow=true){
  S.music = m; save(); renderMusic();
  BG.pause();
  if(m==='off') return;
  if(['rain','hawa','samandar'].includes(m)){ BG.loop=true; BG.src='audio/'+m+'.mp3'; BG.volume=S.vol/100; if(playNow) BG.play().catch(()=>{}); return; }
  if(m==='naat'){
    if(!S.files.length && S.naatName){ S.files=[{id:'naat',name:S.naatName}]; save(); }
    if(!S.files.length){ toast('Pehle phone se apni naat / file add karein 📂'); S.music='off'; save(); renderMusic(); return; }
    if(playNow) await playFileAt(plIdx);
  }
}
function renderMusic(){
  $$('#musicChips .chip').forEach(c=>c.classList.toggle('on', c.dataset.m===S.music));
  $('#naatName').textContent = S.files.length ? (S.music==='naat' && !BG.paused ? `▶ Chal raha hai: ${S.naatName}` : `${S.files.length} file(s) mehfooz`) : 'Abhi koi file add nahin ki gayi';
  $('#fileList').innerHTML = S.files.map((f,i)=>`<div class="frow"><span>🎧 ${esc(f.name)}</span><button data-play="${i}">▶</button><button data-del="${i}">🗑️</button></div>`).join('');
  $$('#fileList [data-play]').forEach(b=>b.onclick=()=>{ S.music='naat'; save(); playFileAt(+b.dataset.play); });
  $$('#fileList [data-del]').forEach(b=>b.onclick=async()=>{ const f=S.files.splice(+b.dataset.del,1)[0]; save(); try{ const db=await idb.open(); db.transaction('files','readwrite').objectStore('files').delete(f.id); }catch(e){} if(!S.files.length && S.music==='naat') setMusic('off'); renderMusic(); });
  $('#musicVol').value = S.vol;
  $('#musicBtn').textContent = S.music==='off' ? '🎵' : ({rain:'🌧️',hawa:'🍃',samandar:'🌊'}[S.music] || '🕌');
}
function openMusic(){ renderMusic(); $('#musicSheet').classList.remove('hidden'); }
function ensureMusicOnStory(){ if(S.music!=='off' && BG.paused) setMusic(S.music); }
$('#musicBtn').onclick = openMusic;
$('#musicDone').onclick = () => $('#musicSheet').classList.add('hidden');
$('#musicSheet').onclick = e => { if(e.target.id==='musicSheet') $('#musicSheet').classList.add('hidden'); };
$$('#musicChips .chip').forEach(c=>c.onclick=()=>setMusic(c.dataset.m));
$('#musicVol').oninput = e => { S.vol=+e.target.value; BG.volume=S.vol/100; save(); };
$('#naatFile').onchange = async e => {
  const fs=[...e.target.files]; if(!fs.length) return;
  let added=0;
  for(const f of fs){ const id='f'+Date.now()+Math.random().toString(36).slice(2,6); try{ await idb.put(id, f); S.files.push({id,name:f.name}); added++; }catch(err){} }
  save(); e.target.value='';
  if(added){ S.music='naat'; save(); playFileAt(S.files.length-added); toast(`${added} file(s) save ho gayin — app inhein yaad rakhegi 🕌`); } else toast('File save nahin ho saki');
};

/* ------------------------------------------------------------------ reminders UI */
function renderRemind(){
  $('#intervalChips').innerHTML = INTERVALS.map(([v,l])=>`<button class="chip ${S.interval===v?'on':''}" data-v="${v}">${l}</button>`).join('')
    + (INTERVALS.some(([v])=>v===S.interval)?'':`<button class="chip on">${S.interval} min</button>`);
  $$('#intervalChips [data-v]').forEach(b=>b.onclick=()=>{ S.interval=+b.dataset.v; save(); vib(15); syncNative(); startWebTimers(); renderRemind(); toast(S.interval?`Har ${S.interval} minute baad yaad-dihani ⏰`:'Interval yaad-dihani band'); });
  $('#optSound').checked = S.sound; $('#optOngoing').checked = S.ongoing; $('#optVoice').checked = S.voice;
  $('#duroodChips').innerHTML = [[0,'Band'],[15,'15 min'],[30,'30 min'],[60,'Har ghanta'],[120,'2 ghante'],[180,'3 ghante']].map(([v,l])=>`<button class="chip ${S.duroodEvery===v?'on':''}" data-d="${v}">${l}</button>`).join('');
  $$('#duroodChips [data-d]').forEach(b=>b.onclick=()=>{ S.duroodEvery=+b.dataset.d; save(); syncNative(); renderRemind(); toast(S.duroodEvery?'Durood Sharif ki yaad-dihani ON 🌹':'Durood yaad-dihani band'); });
  $('#timeList').innerHTML = S.times.slice().sort().map(t=>`<div class="timeitem"><span>${t>='04:00'&&t<'11:00'?'🌅':(t<'17:00'&&t>='11:00'?'☀️':'🌙')} ${fmt12(t)}</span><button data-t="${t}">✕</button></div>`).join('') || '<p class="muted small">Koi waqt nahin</p>';
  $$('#timeList button').forEach(b=>b.onclick=()=>{ S.times=S.times.filter(x=>x!==b.dataset.t); save(); syncNative(); renderRemind(); });
  $('#pillInterval').textContent = S.interval ? `🔔 Har ${S.interval>=60?(S.interval/60)+' ghanta':S.interval+' min'}` : '🔔 Interval band';
  let nt='';
  if(alarmStatus){
    if(alarmStatus.nextInterval) nt += `Agli yaad-dihani: ${new Date(alarmStatus.nextInterval).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`;
    if(alarmStatus.nextDaily) nt += (nt?' • ':'')+`Agli motivation: ${new Date(alarmStatus.nextDaily).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`;
    const st=(id,ok)=>{ const el=$(id); el.classList.toggle('ok',!!ok); el.classList.toggle('bad',!ok); };
    st('#stNotif', alarmStatus.notificationsEnabled); st('#stBattery', alarmStatus.batteryUnrestricted); st('#stExact', alarmStatus.exactAlarms); $('#stExact').classList.toggle('hidden', alarmStatus.sdk && alarmStatus.sdk<31);
    const m=(alarmStatus.manufacturer||'').toLowerCase(); $('#stAuto').classList.toggle('hidden', !/xiaomi|redmi|poco|vivo|oppo|realme|huawei|honor|infinix|tecno|itel/.test(m));
  } else if(!NATIVE){
    nt = (window.Notification && Notification.permission==='granted') ? 'Website par yaad-dihani sirf tab aayegi jab yeh page khula ho.' : 'Notifications ke liye neeche "Allow" dabayein.';
    $('#stNotif').classList.toggle('ok', window.Notification && Notification.permission==='granted');
    $('#stBattery').classList.add('hidden'); $('#stExact').classList.add('hidden'); $('#stAuto').classList.add('hidden'); $('#autoHelp').classList.add('hidden');
  }
  $('#nextText').textContent = nt;
}
const fmt12 = t => { const [h,m]=t.split(':').map(Number); return `${h%12||12}:${pad(m)} ${h<12?'AM':'PM'}`; };
$('#setCustom').onclick = () => { const v=parseInt($('#customInterval').value,10); if(!v||v<1||v>1440) return toast('1 se 1440 minute ke darmiyan likhein'); S.interval=v; save(); syncNative(); startWebTimers(); renderRemind(); $('#customInterval').value=''; toast(`Har ${v} minute baad yaad-dihani ⏰`); };
$('#optSound').onchange = e => { S.sound=e.target.checked; save(); syncNative(); };
$('#optOngoing').onchange = e => { S.ongoing=e.target.checked; save(); syncNative(); };
$('#optVoice').onchange = e => { S.voice=e.target.checked; save(); syncNative(); };
$('#addTime').onclick = () => { const v=$('#timeInput').value; if(v && !S.times.includes(v)){ S.times.push(v); save(); syncNative(); renderRemind(); toast('Waqt add ho gaya ⏰'); } };
$('#testNotif').onclick = async () => { if(NATIVE){ try{ await Alarm.testNow(); toast('Notification bhej di — upar dekhein 🔔'); }catch(e){ toast('Pehle notifications allow karein'); } } else if(window.Notification && Notification.permission==='granted') webNotify(rnd(NOTIF_LINES)); else toast('Pehle notifications allow karein'); };
$('#setupCard').addEventListener('click', async e => {
  const b=e.target.closest('[data-act]'); if(!b) return;
  if(b.dataset.act==='notif') return askNotif();
  if(!Alarm) return;
  if(b.dataset.act==='battery'){ await Alarm.openBattery(); toast('"Allow" / "No restrictions" chunein'); }
  if(b.dataset.act==='exact'){ await Alarm.openExactAlarm(); toast(T('Siraaj ke liye "Allow" ON kar dein')); }
  if(b.dataset.act==='autostart'){ await Alarm.openAutostart(); toast(T('Siraaj ka switch ON kar dein')); }
});

/* web (website) notifications — sirf jab page khula ho */
let webTimer=null, swReg=null;
function webNotify(body){ const o={body,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'bachao',vibrate:[100,50,100]}; try{ swReg ? swReg.showNotification('🪔 Siraaj', o) : new Notification('🪔 Siraaj', o); }catch(e){} }
function startWebTimers(){ if(NATIVE) return; clearInterval(webTimer); if(!S.interval || !window.Notification || Notification.permission!=='granted') return; webTimer=setInterval(()=>webNotify(rnd(NOTIF_LINES)), S.interval*60000); }
async function registerSW(){ if(NATIVE || !('serviceWorker' in navigator)) return; try{ swReg = await navigator.serviceWorker.register('sw.js'); }catch(e){} }

/* ------------------------------------------------------------------ nekiyan & tasbeeh */
function renderDaily(){
  const d = S.daily[today()] || [];
  $('#checklist').innerHTML = CHECKS.map((c,i)=>`<label class="check ${d.includes(i)?'done':''}"><input type="checkbox" data-i="${i}" ${d.includes(i)?'checked':''}><span>${c}</span></label>`).join('');
  $$('#checklist input').forEach(inp=>inp.onchange=()=>{
    const arr = S.daily[today()] = S.daily[today()] || []; const i=+inp.dataset.i;
    inp.checked ? arr.push(i) : arr.splice(arr.indexOf(i),1); save(); renderDaily(); vib(15);
    if(arr.length===CHECKS.length){ confetti(); toast('MashaAllah! Aaj ki sab nekiyan mukammal 🌟'); }
  });
  $('#dailyBar').style.width = (d.length/CHECKS.length*100)+'%';
  $('#dailyText').textContent = `${d.length} / ${CHECKS.length} mukammal`;
}
function renderTasbeeh(){ $('#tasbeehCount').textContent=S.tasbeeh; $('#tasbeehWord').textContent=ZIKR[S.zikr%ZIKR.length]; $('#tasbeehTarget').textContent='/'+(Math.floor(S.tasbeeh/33)+1)*33; }
$('#tasbeehBtn').onclick = () => { S.tasbeeh++; vib(S.tasbeeh%33===0?[80,60,80]:12); if(S.tasbeeh%100===0) confetti(); save(); renderTasbeeh(); };
$('#tasbeehNext').onclick = () => { S.zikr++; S.tasbeeh=0; save(); renderTasbeeh(); };
$('#tasbeehReset').onclick = () => { S.tasbeeh=0; save(); renderTasbeeh(); };

/* ------------------------------------------------------------------ progress */
function renderProgress(){
  const days = Math.floor((Date.now()-S.start)/DAY), best=Math.max(S.best,days);
  $('#badges').innerHTML = BADGES.map(([d,e,l])=>`<div class="badge ${best>=d?'got':''}"><i>${e}</i>${l}</div>`).join('');
  const won = S.log.filter(l=>l.type==='won'), slip = S.log.filter(l=>l.type==='slip');
  $('#statWon').textContent = won.length; $('#statSlip').textContent = slip.length;
  const hours = Array(24).fill(0); S.log.forEach(l=>hours[new Date(l.t).getHours()]++);
  const max = Math.max(...hours), top = hours.indexOf(max);
  $('#statTop').textContent = max ? ((top%12||12)+(top<12?' AM':' PM')) : '—';
  const cv=$('#hourChart'), ctx=cv.getContext('2d'); const w=cv.width=cv.clientWidth*2, h=cv.height=260;
  ctx.clearRect(0,0,w,h); const bw=w/24;
  hours.forEach((v,i)=>{ const bh = max? (v/max)*(h-50):4; const g=ctx.createLinearGradient(0,h-24-bh,0,h-24); g.addColorStop(0, i===top&&max?'#ffe29a':'#1ba886'); g.addColorStop(1, i===top&&max?'#e8b54d':'#0f5c4d');
    ctx.fillStyle=g; ctx.beginPath(); (ctx.roundRect?ctx.roundRect(i*bw+3,h-24-bh,bw-6,bh,6):ctx.rect(i*bw+3,h-24-bh,bw-6,bh)); ctx.fill();
    if(i%3===0){ctx.fillStyle='#a9cfc3';ctx.font='20px sans-serif';ctx.fillText(i,i*bw+4,h-2);} });
  $('#logList').innerHTML = S.log.slice(0,40).map(l=>`<li><b>${l.type==='won'?'✅ Bach gaye':'🔄 Naya aaghaz (tauba)'}</b><span class="muted">${new Date(l.t).toLocaleString()}${l.feel?' • '+esc(l.feel):''}</span></li>`).join('') || '<li class="muted">Abhi koi entry nahin. Jab dil kare to SOS button use karein.</li>';
  $('#startInput').value = toLocalInput(S.start);
}
function toLocalInput(ms){ const d=new Date(ms); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16); }
$('#saveStart').onclick = () => { const v=$('#startInput').value; if(!v) return; const t=new Date(v).getTime(); if(t>Date.now()) return toast('Aane wali tareekh nahin ho sakti'); S.start=t; S.announced=0; save(); renderStreak(); syncNative(); toast('Save ho gaya ✅'); };
$('#exportBtn').onclick = () => { const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'})); a.download='bachao-backup.json'; a.click(); };
$('#importFile').onchange = e => { const f=e.target.files[0]; if(!f) return; f.text().then(t=>{ try{ S=Object.assign(defaults(),JSON.parse(t)); save(); init(); syncNative(); toast('Backup restore ho gaya ✅'); }catch(err){ toast('Ghalat file'); } }); };
$('#wipeBtn').onclick = () => { if(confirm('Kya aap waqai sara data mitana chahte hain?')){ localStorage.removeItem(KEY); S=defaults(); S.onboarded=true; save(); init(); syncNative(); toast('Data mita diya gaya'); } };

/* ------------------------------------------------------------------ onboarding */
function onboard(step=0){
  const ob=$('#onboard'), box=$('#obStep'); ob.classList.remove('hidden');
  const xiaomi = alarmStatus && /xiaomi|redmi|poco/i.test(alarmStatus.manufacturer||'');
  const steps = [
    `<div class="big-emoji">🌙</div><p class="arabic">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p><h2>Assalamu Alaikum!</h2>
     <p>${T('<b>Siraaj</b> aap ka mukammal Islamic saathi hai — Quran tarjume ke saath, Hadees, namaz ke auqaat aur yaad-dihani, Seerat, Sahaba, duaen, aur gunah se hifazat.')}</p>
     <p class="muted small">🔒 Sab kuch sirf aap ke phone mein. Koi account nahin.</p><button class="btn" data-n="1">Shuru karein ›</button>`,
    `<div class="big-emoji">⏰</div><h2>Kitni der baad yaad dilayein?</h2><p>App band ho, net off ho, tab bhi notification aayegi.</p>
     <div class="chips center">${INTERVALS.filter(i=>i[0]).map(([v,l])=>`<button class="chip ${S.interval===v?'on':''}" data-iv="${v}">${l}</button>`).join('')}</div>
     <button class="btn" data-n="2">🔔 Notifications allow karein ›</button>`,
    `<div class="big-emoji">🛡️</div><h2>Ek aakhri zaroori kaam</h2>
     <p>${xiaomi?T('Aap ka phone <b>Xiaomi/POCO</b> hai — yeh band apps ki notifications rok deta hai.'):T('Kuch phones band apps ki notifications rok dete hain.')} ${T('Neeche dono buttons dabakar allow kar dein:')}</p>
     ${alarmStatus && alarmStatus.exactAlarms===false ? `<button class="chip" data-a="exact">⏰ ${T('Alarms & reminders: Allow')}</button><br>` : ''}
     <button class="chip" data-a="battery">🔋 Battery: No restrictions</button><br>
     <button class="chip" data-a="autostart">🚀 Autostart ON</button>
     <p class="muted small">${T('Autostart screen par Siraaj ka switch ON karein, phir wapas aa jayen.')}</p>
     <button class="btn" data-n="3">Ho gaya ›</button>`,
    `<div class="big-emoji">🏆</div><h2>${T('MashaAllah, sab tayyar!')}</h2><p>${T('Apni zuban kabhi bhi upar 🌐 se badal sakte hain. Jab bhi gunah ka dil kare, <b>SOS</b> dabayein. Quran, Hadees aur Ilm tab aap ka intezar kar rahe hain.')}</p>
     <button class="btn" data-n="done">Bismillah 💪</button>`
  ];
  box.innerHTML = steps[step];
  box.querySelectorAll('[data-iv]').forEach(b=>b.onclick=()=>{ S.interval=+b.dataset.iv; save(); box.querySelectorAll('[data-iv]').forEach(x=>x.classList.toggle('on',x===b)); vib(15); });
  box.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{ if(!Alarm) return; b.dataset.a==='battery'?await Alarm.openBattery():(b.dataset.a==='exact'?await Alarm.openExactAlarm():await Alarm.openAutostart()); b.textContent='✅ '+b.textContent.replace(/^✅ /,''); });
  box.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{
    const n=b.dataset.n; vib(15);
    if(n==='2'){ await askNotif(); startWebTimers(); return onboard(NATIVE?2:3); }
    if(n==='done'){ S.onboarded=true; save(); ob.classList.add('hidden'); confetti(); renderRemind(); return; }
    onboard(+n);
  });
}

/* ------------------------------------------------------------------ install prompt (website) */
let deferred=null;
window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); deferred=e; $('#installBtn').classList.remove('hidden'); });
$('#installBtn').onclick = async () => { if(!deferred) return; deferred.prompt(); await deferred.userChoice; deferred=null; $('#installBtn').classList.add('hidden'); };

/* ------------------------------------------------------------------ init */
function init(){ renderStreak(); renderAyat(); renderReasons(); renderDaily(); renderTasbeeh(); renderRemind(); renderMusic(); }
init();
loadStories();
setInterval(renderStreak, 1000);
if(NATIVE){
  $('#apkBtn').classList.add('hidden');
  Promise.all([syncNative(), I18N_READY]).then(()=>{ if(!S.onboarded) onboard(0); });
} else {
  registerSW().then(startWebTimers);
  if(!S.onboarded) I18N_READY.then(()=>onboard(0));
}
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden){ renderStreak(); renderDaily(); refreshStatus(); } });
// pehli tap par background awaaz (browser autoplay rule)
document.addEventListener('click', function first(){ if(S.music!=='off' && BG.paused) setMusic(S.music); document.removeEventListener('click', first); }, {once:true});
if(location.hash==='#sos') showSOS('start');
