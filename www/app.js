/* Bachao — Gunah se Hifazat. Sara data sirf phone ke localStorage mein. */
const $ = s => document.querySelector(s);
const KEY = 'bachao_v1';
const DAY = 86400000;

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
  'Khwahish aaye to SOS button dabaiye 🆘',
  'Wuzu kijiye, 2 rakat padhiye — dil halka hoga 🕌',
  'Akele mat baithiye, kisi se baat kijiye 🗣️',
  'Phone rakh dijiye, thodi der bahar walk kijiye 🚶',
  'Nekiyan buraiyon ko mita deti hain (Hud 11:114) ✨',
  'Allah ki rehmat se kabhi mayoos na hon (Zumar 39:53) 🌙',
];

const CHECKS = ['Fajr','Zuhr','Asr','Maghrib','Isha','Quran ki tilawat','Subah/shaam ke azkaar','Nigah ki hifazat','Kisi ke saath neki','Istighfar 100 baar'];
const ZIKR = ['سُبْحَانَ ٱللَّٰهِ','ٱلْحَمْدُ لِلَّٰهِ','ٱللَّٰهُ أَكْبَرُ','أَسْتَغْفِرُ ٱللَّٰهَ','لَا إِلَٰهَ إِلَّا ٱللَّٰهُ','لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ'];
const GOALS = [1,3,7,14,21,30,40,60,90,180,365];

let S = load();
function load(){
  try{ const d = JSON.parse(localStorage.getItem(KEY)); if(d) return d; }catch(e){}
  return {start:Date.now(), best:0, reasons:['Allah ko raazi karna','Apni izzat aur sukoon ke liye'], log:[], daily:{}, times:['09:00','14:00','22:00'], tasbeeh:0, zikr:0, ayat:0};
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'),2600); }
const today = () => new Date().toISOString().slice(0,10);
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Tabs ---------- */
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('on')); b.classList.add('on');
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  $('#'+b.dataset.page).classList.add('active');
  if(b.dataset.page==='progress') renderProgress();
  window.scrollTo(0,0);
});

/* ---------- Streak ---------- */
function renderStreak(){
  const ms = Date.now()-S.start, days = Math.floor(ms/DAY), hrs = Math.floor((ms%DAY)/3600000);
  if(days > S.best){ S.best = days; save(); }
  $('#streakDays').textContent = days;
  $('#streakHours').textContent = `${days} din, ${hrs} ghante — MashaAllah!`;
  const goal = GOALS.find(g=>g>days) || days+30, prev = [...GOALS].reverse().find(g=>g<=days) || 0;
  $('#goalText').textContent = goal+' din';
  $('#bestText').textContent = S.best+' din';
  $('#goalBar').style.width = Math.min(100,((ms/DAY-prev)/(goal-prev))*100)+'%';
}
$('#slipBtn').onclick = () => {
  if(!confirm('Koi baat nahin — har insaan se ghalti hoti hai. Sachi tauba karein aur naye sire se shuru karein. Streak reset karein?')) return;
  S.log.unshift({t:Date.now(), type:'slip'}); S.start = Date.now(); save(); renderStreak();
  showSOS('tauba');
};

/* ---------- Ayat ---------- */
function renderAyat(){ const m = MESSAGES[S.ayat % MESSAGES.length]; $('#ayatAr').textContent=m.ar; $('#ayatUr').textContent=m.ur; $('#ayatRef').textContent='— '+m.ref; }
$('#nextAyat').onclick = () => { S.ayat++; save(); renderAyat(); };

/* ---------- Reasons ---------- */
function renderReasons(){
  $('#reasonList').innerHTML = S.reasons.map((r,i)=>`<li><span>• ${esc(r)}</span><button data-i="${i}">✕</button></li>`).join('') || '<li class="muted">Abhi koi wajah nahin likhi</li>';
  $('#reasonList').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.reasons.splice(b.dataset.i,1);save();renderReasons();});
}
$('#addReason').onclick = () => { const v=$('#reasonInput').value.trim(); if(!v) return; S.reasons.push(v); $('#reasonInput').value=''; save(); renderReasons(); };

/* ---------- SOS flow ---------- */
let sosTimer=null, breathTimer=null;
function stopTimers(){ clearInterval(sosTimer); clearInterval(breathTimer); }
function showSOS(step='start'){
  stopTimers(); $('#sos').classList.remove('hidden');
  const box = $('#sosStep');
  const m = MESSAGES[Math.floor(Math.random()*MESSAGES.length)];
  const steps = {
    start: `<h2>Ruk jaiye. Aap akele nahin. 🤍</h2>
      <p>Yeh khwahish ek lehar ki tarah hai — <b>10-15 minute</b> mein khud utar jati hai. Bas itni der mazboot rahiye.</p>
      <p class="arabic">أَعُوذُ بِٱللَّٰهِ مِنَ ٱلشَّيْطَٰنِ ٱلرَّجِيمِ</p>
      <p>Pehle <b>A'oozu billah</b> padhiye.</p>
      <button class="btn" data-go="breath">Aage chalein ›</button>`,
    breath: `<h2>Saans lijiye 🌬️</h2><div class="breath" id="breathCircle">Saans andar</div>
      <p>Har saans ke saath dil mein <b>"Allah"</b> kahiye.</p><div class="timer" id="sosTime">1:00</div>
      <button class="btn" data-go="move">Aage ›</button>`,
    move: `<h2>Jagah badal dijiye 🚶</h2>
      <p>✔️ Phone neeche rakhiye ya band kar dijiye<br>✔️ Kamre se bahar niklein, logon ke beech jayen<br>✔️ <b>Wuzu</b> kijiye — thanda paani chehre par<br>✔️ 2 rakat nafl padhiye</p>
      <div class="timer" id="sosTime">10:00</div><p>Timer khatam hone tak in mein se koi kaam kijiye.</p>
      <button class="btn" data-go="remind">Aage ›</button>`,
    remind: `<h2>Yaad rakhiye ✨</h2><p class="arabic">${m.ar}</p><p>${m.ur}</p><p style="opacity:.7">— ${m.ref}</p>
      ${S.reasons.length?'<p><b>Aap ki apni wajah:</b><br>'+S.reasons.map(esc).join('<br>')+'</p>':''}
      <button class="btn" data-go="won">✅ Main bach gaya, Alhamdulillah</button><br><button class="chip" data-go="breath">Abhi bhi mushkil hai</button>`,
    won: `<h2>MashaAllah! 🎉</h2><p>Aap ne shaitan ko hara diya. Yeh jeet Allah ke haan likhi gayi.</p>
      <p>Is waqt kaisa mehsoos ho raha tha? (pattern samajhne ke liye)</p>
      <div>${['Akela tha','Bore tha','Thaka hua','Pareshan/ghussa','Raat der tak jaga','Phone/social media'].map(f=>`<button class="chip" data-feel="${f}">${f}</button>`).join('')}</div>`,
    tauba: `<h2>Tauba ka darwaza khula hai 🤲</h2>
      <p class="arabic">${MESSAGES[11].ar}</p><p>${MESSAGES[11].ur}</p>
      <p>Abhi: wuzu karein, 2 rakat <b>Salat-ut-Tauba</b> padhein, sachay dil se maafi maangein aur pakka irada karein. Mayoosi shaitan ka hathiyar hai — aap phir se shuru kar sakte hain.</p>
      <p class="arabic">أَسْتَغْفِرُ ٱللَّٰهَ رَبِّي مِن كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ</p>
      <button class="btn" data-go="close">InshaAllah, naye sire se 💪</button>`
  };
  box.innerHTML = steps[step];
  box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=> b.dataset.go==='close' ? closeSOS() : (b.dataset.go==='won' ? logWin() : showSOS(b.dataset.go)));
  box.querySelectorAll('[data-feel]').forEach(b=>b.onclick=()=>{ if(S.log[0]) S.log[0].feel=b.dataset.feel; save(); closeSOS(); toast('Jazak Allah! Aap mazboot hain 💪'); });
  if(step==='breath'){ runTimer(60); const c=$('#breathCircle'); let inn=false; const f=()=>{inn=!inn; c.classList.toggle('in',inn); c.textContent=inn?'Saans andar':'Saans bahar';}; f(); breathTimer=setInterval(f,4000); }
  if(step==='move') runTimer(600);
}
function runTimer(sec){ const el=$('#sosTime'); sosTimer=setInterval(()=>{ sec--; if(sec<=0){clearInterval(sosTimer); el.textContent='✔️'; return;} el.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); },1000); }
function logWin(){ S.log.unshift({t:Date.now(), type:'won'}); save(); showSOS('won'); }
function closeSOS(){ stopTimers(); $('#sos').classList.add('hidden'); renderStreak(); }
$('#sosBtn').onclick = () => showSOS('start');
$('#sosClose').onclick = closeSOS;

/* ---------- Daily checklist ---------- */
function renderDaily(){
  const d = S.daily[today()] || [];
  $('#checklist').innerHTML = CHECKS.map((c,i)=>`<label class="check ${d.includes(i)?'done':''}"><input type="checkbox" data-i="${i}" ${d.includes(i)?'checked':''}><span>${c}</span></label>`).join('');
  $('#checklist').querySelectorAll('input').forEach(inp=>inp.onchange=()=>{
    const arr = S.daily[today()] = S.daily[today()] || []; const i=+inp.dataset.i;
    inp.checked ? arr.push(i) : arr.splice(arr.indexOf(i),1); save(); renderDaily();
    if(arr.length===CHECKS.length) toast('MashaAllah! Aaj ki sab nekiyan mukammal 🌟');
  });
  $('#dailyBar').style.width = (d.length/CHECKS.length*100)+'%';
  $('#dailyText').textContent = `${d.length} / ${CHECKS.length} mukammal`;
}
function renderTasbeeh(){ $('#tasbeehCount').textContent=S.tasbeeh; $('#tasbeehWord').textContent=ZIKR[S.zikr%ZIKR.length]; }
$('#tasbeehBtn').onclick = () => { S.tasbeeh++; if(navigator.vibrate) navigator.vibrate(S.tasbeeh%33===0?[80,60,80]:15); save(); renderTasbeeh(); };
$('#tasbeehNext').onclick = () => { S.zikr++; S.tasbeeh=0; save(); renderTasbeeh(); };
$('#tasbeehReset').onclick = () => { S.tasbeeh=0; save(); renderTasbeeh(); };

/* ---------- Progress ---------- */
function renderProgress(){
  const won = S.log.filter(l=>l.type==='won'), slip = S.log.filter(l=>l.type==='slip');
  $('#statWon').textContent = won.length; $('#statSlip').textContent = slip.length;
  const hours = Array(24).fill(0); S.log.forEach(l=>hours[new Date(l.t).getHours()]++);
  const max = Math.max(...hours); const top = hours.indexOf(max);
  $('#statTop').textContent = max ? fmtHour(top) : '—';
  const cv=$('#hourChart'), ctx=cv.getContext('2d'); const w=cv.width=cv.clientWidth*2, h=cv.height=240;
  ctx.clearRect(0,0,w,h); const bw=w/24;
  hours.forEach((v,i)=>{ const bh = max? (v/max)*(h-40):0; ctx.fillStyle = i===top&&max ? '#e0b04a' : '#13836c'; ctx.fillRect(i*bw+3,h-20-bh,bw-6,bh); if(i%3===0){ctx.fillStyle='#889';ctx.font='20px sans-serif';ctx.fillText(i,i*bw+4,h-2);} });
  $('#logList').innerHTML = S.log.slice(0,40).map(l=>`<li><b>${l.type==='won'?'✅ Bach gaye':'🔄 Naya aaghaz (tauba)'}</b><span class="muted">${new Date(l.t).toLocaleString()}${l.feel?' • '+esc(l.feel):''}</span></li>`).join('') || '<li class="muted">Abhi koi entry nahin. SOS button use karein jab dil kare.</li>';
}
const fmtHour = h => (h%12||12)+(h<12?' AM':' PM');

/* ---------- Notifications ---------- */
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const LN = NATIVE ? window.Capacitor.Plugins.LocalNotifications : null;
let nativePerm = 'default';
async function nativeCheck(){ try{ const r = await LN.checkPermissions(); nativePerm = r.display==='granted'?'granted':(r.display==='denied'?'denied':'default'); }catch(e){} }
async function nativeSchedule(){
  if(!LN || nativePerm!=='granted') return;
  try{
    const pend = await LN.getPending(); if(pend.notifications.length) await LN.cancel({notifications: pend.notifications.map(n=>({id:n.id}))});
    try{ await LN.createChannel({id:'bachao', name:'Yaad-dihani', importance:4, vibration:true}); }catch(e){}
    const days = Math.floor((Date.now()-S.start)/DAY);
    await LN.schedule({notifications: S.times.map((t,i)=>{ const [h,m]=t.split(':').map(Number);
      return {id:i+1, title:'🌙 Bachao — '+days+' din ki streak', body:randomLine(), channelId:'bachao', schedule:{on:{hour:h, minute:m}, allowWhileIdle:true}}; })});
  }catch(e){ console.log('schedule error', e); }
}
let swReg=null;
async function registerSW(){
  if(NATIVE || !('serviceWorker' in navigator)) return;
  try{ swReg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; syncTimesToSW();
    if('periodicSync' in swReg){ try{ const st = await navigator.permissions.query({name:'periodic-background-sync'}); if(st.state==='granted') await swReg.periodicSync.register('bachao-reminder',{minInterval:60*60*1000}); }catch(e){} }
  }catch(e){ console.log('SW error',e); }
}
function syncTimesToSW(){ if(navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({type:'times', times:S.times, start:S.start}); }
function notify(body){
  if(NATIVE){ if(LN) LN.schedule({notifications:[{id:900+Math.floor(Math.random()*90), title:'🌙 Bachao', body, channelId:'bachao', schedule:{at:new Date(Date.now()+1500)}}]}); return; }
  const opts = {body, icon:'icons/icon-192.png', badge:'icons/icon-192.png', tag:'bachao', renotify:true, vibrate:[100,50,100], data:{url:'./'}};
  if(swReg) swReg.showNotification('🌙 Bachao', opts); else if(window.Notification) new Notification('🌙 Bachao', opts);
}
function randomLine(){ return NOTIF_LINES[Math.floor(Math.random()*NOTIF_LINES.length)]; }
let schedTimers=[];
function scheduleToday(){
  if(NATIVE) return nativeSchedule();
  schedTimers.forEach(clearTimeout); schedTimers=[];
  if(!window.Notification || Notification.permission!=='granted') return;
  const now = new Date();
  S.times.forEach(t=>{ const [h,m]=t.split(':').map(Number); const at=new Date(now); at.setHours(h,m,0,0); const d=at-now; if(d>0 && d<DAY) schedTimers.push(setTimeout(()=>{ notify(randomLine()); }, d)); });
  schedTimers.push(setTimeout(scheduleToday, (new Date(now).setHours(24,0,5,0))-now));
}
function renderNotif(){
  const p = NATIVE ? nativePerm : (window.Notification ? Notification.permission : 'unsupported');
  $('#notifStatus').textContent = p==='granted' ? '✅ Notifications ON hain' : p==='denied' ? (NATIVE?'❌ Block hain — phone Settings → Apps → Bachao → Notifications se allow karein':'❌ Block hain — phone Settings → Apps → Chrome → Notifications se allow karein') : p==='unsupported' ? 'Is browser mein notifications nahin chaltin. Chrome use karein.' : 'Abhi OFF hain';
  $('#notifBtn').classList.toggle('hidden', p==='granted');
  $('#timeList').innerHTML = S.times.sort().map((t,i)=>`<div class="timeitem"><span>⏰ ${t}</span><button data-i="${i}">✕</button></div>`).join('');
  $('#timeList').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.times.splice(b.dataset.i,1);save();renderNotif();scheduleToday();syncTimesToSW();});
}
$('#notifBtn').onclick = async () => {
  if(NATIVE){ try{ const r = await LN.requestPermissions(); nativePerm = r.display==='granted'?'granted':'denied'; }catch(e){} renderNotif(); if(nativePerm==='granted'){ await nativeSchedule(); notify('Notifications ON ho gayin! InshaAllah hum aap ko yaad dilate rahenge 🤍'); } return; }
  if(!window.Notification) return toast('Chrome browser mein kholiye');
  const p = await Notification.requestPermission(); renderNotif();
  if(p==='granted'){ await registerSW(); notify('Notifications ON ho gayin! InshaAllah hum aap ko yaad dilate rahenge 🤍'); scheduleToday(); }
};
$('#addTime').onclick = () => { const v=$('#timeInput').value; if(v && !S.times.includes(v)){ S.times.push(v); save(); renderNotif(); scheduleToday(); syncTimesToSW(); toast('Waqt add ho gaya ⏰'); } };
$('#testNotif').onclick = () => { if((NATIVE && nativePerm==='granted') || (!NATIVE && window.Notification && Notification.permission==='granted')) notify(randomLine()); else toast('Pehle notifications ON karein'); };

/* ---------- Settings ---------- */
function toLocalInput(ms){ const d=new Date(ms); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16); }
$('#saveStart').onclick = () => { const v=$('#startInput').value; if(!v) return; const t=new Date(v).getTime(); if(t>Date.now()) return toast('Aane wali tareekh nahin ho sakti'); S.start=t; save(); renderStreak(); syncTimesToSW(); toast('Save ho gaya ✅'); };
$('#exportBtn').onclick = () => { const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'})); a.download='bachao-backup.json'; a.click(); };
$('#importFile').onchange = e => { const f=e.target.files[0]; if(!f) return; f.text().then(t=>{ try{ S=JSON.parse(t); save(); init(); toast('Backup restore ho gaya ✅'); }catch(err){ toast('Ghalat file'); } }); };
$('#wipeBtn').onclick = () => { if(confirm('Kya aap waqai sara data mitana chahte hain?')){ localStorage.removeItem(KEY); S=load(); init(); toast('Data mita diya gaya'); } };

/* ---------- Install prompt ---------- */
let deferred=null;
window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); deferred=e; $('#installBtn').classList.remove('hidden'); });
$('#installBtn').onclick = async () => { if(!deferred) return; deferred.prompt(); await deferred.userChoice; deferred=null; $('#installBtn').classList.add('hidden'); };

/* ---------- Init ---------- */
function init(){ renderStreak(); renderAyat(); renderReasons(); renderDaily(); renderTasbeeh(); renderNotif(); $('#startInput').value=toLocalInput(S.start); }
init();
if(NATIVE){ $('#apkBtn').classList.add('hidden'); document.querySelectorAll('.tip-web').forEach(e=>e.classList.add('hidden')); nativeCheck().then(async()=>{ if(nativePerm==='default'){ try{ const r=await LN.requestPermissions(); nativePerm=r.display==='granted'?'granted':'denied'; }catch(e){} } renderNotif(); nativeSchedule(); }); }
else registerSW().then(scheduleToday);
setInterval(renderStreak, 60000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden){ renderStreak(); renderDaily(); scheduleToday(); } });
if(location.hash==='#sos') showSOS('start');
