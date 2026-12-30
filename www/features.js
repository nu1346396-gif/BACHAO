/* Siraaj — naye features: App Lock, Qibla, Hijri, Ramazan, Azaan, Asma-ul-Husna, Duaen, Riyad, Hisn,
   Quran search + offline tilawat, Zakat, hisaab ke tareeqe, Blocker, Partner report, Masla report, Theme */
'use strict';

/* ------------------------------------------------------------------ chhote helpers */
const BIO = NATIVE ? reg('BiometricAuthNative') : null;
const FX = {
  open(title, html, onReady){
    $('#fxTitle').textContent = title;
    const b = $('#fxBody'); b.innerHTML = html; b.scrollTop = 0;
    $('#fxSheet').classList.remove('hidden');
    if(onReady) onReady(b);
  },
  close(){ $('#fxSheet').classList.add('hidden'); if(FX.onClose){ const f=FX.onClose; FX.onClose=null; f(); } }
};
$('#fxClose').onclick = () => FX.close();
const triL = o => o ? (o[LANG] || o.ro || o.en || '') : '';
async function shareText(text, title='Siraaj'){
  try{ if(navigator.share){ await navigator.share({title, text}); return; } }catch(e){ return; }
  try{ await navigator.clipboard.writeText(text); toast(T('Copy ho gaya 📋')); }catch(e){}
}
async function sha256h(s){
  try{ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
  catch(e){ let h=5381; for(const c of s) h=((h<<5)+h+c.charCodeAt(0))|0; return 'x'+(h>>>0).toString(16); }
}
const fmtT = ms => new Date(ms).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'});

/* ================================================================== 1. APP LOCK (PIN + fingerprint) */
const LOCK = {
  get on(){ return !!(S.lock && S.lock.on && S.lock.hash); },
  hiddenAt: 0, entered: '',
  async check(pin){ return S.lock && (await sha256h(S.lock.salt + ':' + pin)) === S.lock.hash; },
  show(){
    if(!LOCK.on) return;
    LOCK.entered=''; LOCK.dots();
    $('#lockScreen').classList.remove('hidden');
    $('#lkMsg').textContent = T('Apna PIN darj karein');
    $('#lkBio').classList.toggle('hidden', !(S.lock.bio && BIO));
    if(S.lock.bio && BIO) setTimeout(LOCK.bio, 350);
  },
  hide(){ $('#lockScreen').classList.add('hidden'); },
  dots(){ $('#lkDots').innerHTML = [0,1,2,3].map(i=>`<i class="${i<LOCK.entered.length?'on':''}"></i>`).join(''); },
  async key(k){
    vib(10);
    if(k==='del') LOCK.entered = LOCK.entered.slice(0,-1);
    else if(LOCK.entered.length<4) LOCK.entered += k;
    LOCK.dots();
    if(LOCK.entered.length===4){
      if(await LOCK.check(LOCK.entered)) LOCK.hide();
      else { vib([60,40,60]); $('#lkDots').classList.add('shake'); $('#lkMsg').textContent=T('Ghalat PIN — dobara koshish karein'); setTimeout(()=>{ $('#lkDots').classList.remove('shake'); LOCK.entered=''; LOCK.dots(); }, 450); }
    }
  },
  async bio(){
    if(!BIO) return;
    try{
      const c = await BIO.checkBiometry();
      if(!c || !c.isAvailable){ toast(T('Is phone mein fingerprint dastiyab nahin')); return; }
      await BIO.internalAuthenticate({reason:T('Siraaj kholne ke liye'), cancelTitle:T('PIN istemal karein'), androidTitle:'Siraaj', allowDeviceCredential:false});
      LOCK.hide();
    }catch(e){}
  }
};
$('#lkPad').innerHTML = ['1','2','3','4','5','6','7','8','9','bio','0','del'].map(k=>
  k==='bio' ? `<button class="lk-k ghost" id="lkBio">👆</button>` : k==='del' ? `<button class="lk-k ghost" data-k="del">⌫</button>` : `<button class="lk-k" data-k="${k}">${k}</button>`).join('');
$$('#lkPad [data-k]').forEach(b=>b.onclick=()=>LOCK.key(b.dataset.k));
$('#lkBio').onclick = () => LOCK.bio();
$('#lkForgot').onclick = () => alert(T('PIN bhool gaye? Hifazat ki wajah se PIN wapas nahin mil sakta. Phone ki Settings → Apps → Siraaj → Storage → "Clear data" karein (app ka data mit jayega) ya app dobara install karein.'));
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden) LOCK.hiddenAt = Date.now();
  else if(LOCK.on && LOCK.hiddenAt && Date.now()-LOCK.hiddenAt > 20000) LOCK.show();
});
if(LOCK.on) LOCK.show();

function openLockSettings(){
  const L = S.lock || {};
  FX.open(T('🔒 App Lock'), `
    <div class="card"><p class="small">${T('App kholte waqt PIN ya fingerprint maanga jayega — taake koi aur aap ki namaz, notes aur progress na dekh sake.')}</p>
    <div class="check-row ${LOCK.on?'ok':''}"><span>${LOCK.on?T('✅ App Lock ON hai'):T('App Lock band hai')}</span></div>
    ${LOCK.on ? `
      <label class="switch"><input type="checkbox" id="lkBioOpt" ${L.bio?'checked':''}/><span class="sl"></span><span>${T('Fingerprint se kholein')}</span></label>
      <div class="row"><button class="chip" id="lkChange">🔁 ${T('PIN badlein')}</button><button class="chip" id="lkOff">🔓 ${T('Lock band karein')}</button></div>`
    : `<label class="lbl">${T('Naya 4 hindsi PIN')}</label><input id="lkNew1" type="password" inputmode="numeric" maxlength="4" placeholder="••••"/>
       <label class="lbl">${T('Dobara wahi PIN')}</label><input id="lkNew2" type="password" inputmode="numeric" maxlength="4" placeholder="••••"/>
       <button class="btn wide" id="lkSet">🔒 ${T('Lock ON karein')}</button>`}
    </div>`, b=>{
    const set = b.querySelector('#lkSet');
    if(set) set.onclick = async ()=>{
      const a=b.querySelector('#lkNew1').value, c=b.querySelector('#lkNew2').value;
      if(!/^\d{4}$/.test(a)) return toast(T('PIN 4 hindson ka hona chahiye'));
      if(a!==c) return toast(T('Dono PIN ek jaise nahin'));
      const salt = Math.random().toString(36).slice(2);
      S.lock = {on:true, salt, hash: await sha256h(salt+':'+a), bio:false}; save();
      toast(T('App Lock ON ho gaya 🔒')); openLockSettings();
    };
    const ask = async () => { const p = prompt(T('Purana PIN darj karein')); return p && await LOCK.check(p); };
    const off = b.querySelector('#lkOff');
    if(off) off.onclick = async ()=>{ if(await ask()){ S.lock={on:false}; save(); toast(T('App Lock band')); openLockSettings(); } else toast(T('Ghalat PIN — dobara koshish karein')); };
    const ch = b.querySelector('#lkChange');
    if(ch) ch.onclick = async ()=>{ if(await ask()){ S.lock={on:false}; save(); openLockSettings(); } else toast(T('Ghalat PIN — dobara koshish karein')); };
    const bo = b.querySelector('#lkBioOpt');
    if(bo) bo.onchange = async ()=>{
      if(bo.checked){
        if(!BIO){ bo.checked=false; return toast(T('Fingerprint sirf Android app mein')); }
        try{ const c=await BIO.checkBiometry(); if(!c.isAvailable){ bo.checked=false; return toast(T('Is phone mein fingerprint dastiyab nahin')); } }catch(e){ bo.checked=false; return; }
      }
      S.lock.bio = bo.checked; save();
    };
  });
}

/* ================================================================== 2. QIBLA */
const KAABA = [21.4225, 39.8262];
function qiblaBearing(lat, lng){
  const r=Math.PI/180, f1=lat*r, f2=KAABA[0]*r, dl=(KAABA[1]-lng)*r;
  const y=Math.sin(dl)*Math.cos(f2), x=Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl);
  return (Math.atan2(y,x)/r+360)%360;
}
function kaabaKm(lat, lng){
  const r=Math.PI/180, dLat=(KAABA[0]-lat)*r, dLng=(KAABA[1]-lng)*r;
  const a=Math.sin(dLat/2)**2+Math.cos(lat*r)*Math.cos(KAABA[0]*r)*Math.sin(dLng/2)**2;
  return Math.round(6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)));
}
function openQibla(){
  ensureLocation();
  const qb = qiblaBearing(S.lat, S.lng);
  FX.open(T('🧭 Qibla Rukh'), `
    <div class="card center qibla-card">
      <p class="muted small">📍 ${esc(S.city||'')}</p>
      <div class="compass" id="cmp"><div class="cmp-dial" id="cmpDial">
        <span class="cd-n">N</span><span class="cd-e">E</span><span class="cd-s">S</span><span class="cd-w">W</span>
        <div class="cmp-kaaba" id="cmpKaaba" style="transform:rotate(${qb}deg)"><b>🕋</b><i></i></div>
      </div><div class="cmp-top"></div></div>
      <h2 id="cmpState">${Math.round(qb)}°</h2>
      <p class="small" id="cmpHint">${T('Phone ko seedha (zameen ke mutawazi) rakhein aur ghumaayein — jab 🕋 upar teer ke saath mile, wahi Qibla hai.')}</p>
      <p class="muted tiny">${T('Qibla North se {0}° (clockwise)').replace('{0}', Math.round(qb))} • ${T('Kaaba se faasla: {0} km').replace('{0}', kaabaKm(S.lat,S.lng).toLocaleString())}</p>
      <p class="muted tiny">${T('Compass ghalat lage to phone ko hawa mein 8 ki shakal mein 2-3 baar ghumaayein. Lohe/magnet se door rahein.')}</p>
      <button class="chip" id="cmpStart">🧭 ${T('Compass shuru karein')}</button>
    </div>`, b=>{
    let got=false;
    const onOri = e => {
      let h = null;
      if(typeof e.webkitCompassHeading==='number') h = e.webkitCompassHeading;
      else if(e.absolute && typeof e.alpha==='number') h = 360 - e.alpha;
      else if(typeof e.alpha==='number' && e.type==='deviceorientationabsolute') h = 360 - e.alpha;
      if(h==null) return;
      if(screen.orientation && screen.orientation.angle) h = (h + screen.orientation.angle) % 360;
      got = true;
      b.querySelector('#cmpDial').style.transform = `rotate(${-h}deg)`;
      const diff = Math.abs(((qb - h + 540) % 360) - 180);
      const ok = diff < 5;
      b.querySelector('#cmp').classList.toggle('aligned', ok);
      b.querySelector('#cmpState').textContent = ok ? T('✅ Qibla ki taraf') : `${Math.round(diff)}°`;
      if(ok && !onOri.v){ vib(40); onOri.v=1; } if(!ok) onOri.v=0;
    };
    const start = async () => {
      try{ if(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); }catch(e){}
      window.addEventListener('deviceorientationabsolute', onOri, true);
      window.addEventListener('deviceorientation', onOri, true);
      setTimeout(()=>{ const hn=b.querySelector('#cmpHint'); if(!got && hn) hn.textContent = T('Is device mein compass sensor nahin mila. Upar diye gaye darje (North se) ke mutabiq Qibla maloom karein.'); }, 3000);
    };
    b.querySelector('#cmpStart').onclick = start; start();
    FX.onClose = () => { window.removeEventListener('deviceorientationabsolute', onOri, true); window.removeEventListener('deviceorientation', onOri, true); };
  });
}

/* ================================================================== 3. HIJRI CALENDAR */
const HMONTHS = {
  ro:['Muharram','Safar','Rabi-ul-Awwal','Rabi-us-Sani','Jamadi-ul-Awwal','Jamadi-us-Sani','Rajab','Shaban','Ramazan','Shawwal','Zul-Qadah','Zul-Hijjah'],
  en:['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Ula','Jumada al-Akhirah','Rajab',"Sha'ban",'Ramadan','Shawwal',"Dhu al-Qa'dah",'Dhu al-Hijjah'],
  ur:['محرم','صفر','ربیع الاول','ربیع الثانی','جمادی الاول','جمادی الثانی','رجب','شعبان','رمضان','شوال','ذوالقعدہ','ذوالحجہ']
};
const HEVENTS = [ // [month, day, emoji, ro, en, ur]
  [1,1,'🌙','Islami naya saal','Islamic New Year','اسلامی نیا سال'],
  [1,9,'🤲','Tasu\'a — 9 Muharram ka roza (sunnat)','Tasu\'a — fast of 9 Muharram (sunnah)','تاسوعا — 9 محرم کا روزہ (سنت)'],
  [1,10,'🤲','Ashura — roza pichhle saal ke gunahon ka kaffara','Ashura — fasting expiates the previous year','عاشوراء — روزہ پچھلے سال کے گناہوں کا کفارہ'],
  [3,12,'🌹','12 Rabi-ul-Awwal — Nabi ﷺ ki wiladat (mash-hoor qaul)','12 Rabi al-Awwal — the Prophet\'s ﷺ birth (well-known view)','12 ربیع الاول — نبی ﷺ کی ولادت (مشہور قول)'],
  [7,27,'✨','27 Rajab — Isra o Mi\'raj (mash-hoor qaul)','27 Rajab — Isra and Mi\'raj (well-known view)','27 رجب — اسراء و معراج (مشہور قول)'],
  [8,15,'🌕','15 Shaban — Shab-e-Baraat','15 Sha\'ban — mid-Sha\'ban night','15 شعبان — شبِ برأت'],
  [9,1,'🌙','Ramazan ka aaghaz','Ramadan begins','رمضان کا آغاز'],
  [9,21,'✨','Aakhri ashra — Laylat-ul-Qadr ki talaash','Last ten nights — seek Laylat al-Qadr','آخری عشرہ — لیلۃ القدر کی تلاش'],
  [9,27,'✨','27vi shab','The 27th night','ستائیسویں شب'],
  [10,1,'🎉','Eid-ul-Fitr','Eid al-Fitr','عید الفطر'],
  [10,2,'🤲','Shawwal ke 6 roze shuru kar sakte hain','Six fasts of Shawwal can begin','شوال کے چھ روزے شروع کر سکتے ہیں'],
  [12,1,'🕋','Zul-Hijjah ke 10 afzal din','The 10 best days of Dhu al-Hijjah','ذوالحجہ کے دس افضل دن'],
  [12,8,'🕋','Hajj ka aaghaz (Yaum-ut-Tarwiyah)','Hajj begins (Day of Tarwiyah)','حج کا آغاز (یوم الترویہ)'],
  [12,9,'🤲','Yaum-e-Arafah — roza do saal ke gunahon ka kaffara','Day of Arafah — fasting expiates two years','یومِ عرفہ — روزہ دو سال کے گناہوں کا کفارہ'],
  [12,10,'🐑','Eid-ul-Adha','Eid al-Adha','عید الاضحیٰ'],
];
const HFMT = (() => { try{ const f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}); f.format(new Date()); return f; }catch(e){ try{ return new Intl.DateTimeFormat('en-u-ca-islamic',{day:'numeric',month:'numeric',year:'numeric'}); }catch(e2){ return null; } } })();
function hijri(d=new Date()){
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()+(S.hijriAdj||0), 12);
  if(HFMT){ const p={}; HFMT.formatToParts(x).forEach(o=>p[o.type]=o.value); return {d:+p.day, m:+p.month, y:parseInt(p.year)}; }
  // hisaabi (Kuwaiti) tareeqa — fallback
  const jd = Math.floor(x.getTime()/86400000) + 2440588; const l0=jd-1948440+10632, n=Math.floor((l0-1)/10631), l1=l0-10631*n+354;
  const j=Math.floor((10985-l1)/5316)*Math.floor(50*l1/17719)+Math.floor(l1/5670)*Math.floor(43*l1/15238);
  const l2=l1-Math.floor((30-j)/15)*Math.floor(17719*j/50)-Math.floor(j/16)*Math.floor(15238*j/43)+29; const m=Math.floor(24*l2/709);
  return {d:l2-Math.floor(709*m/24), m, y:30*n+j-30};
}
const hName = h => `${h.d} ${(HMONTHS[LANG]||HMONTHS.ro)[h.m-1]} ${h.y}${LANG==='ur'?' ھ':' AH'}`;
const addDays = (d,n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n);
function hMonthStart(d){ const h=hijri(d); return addDays(d, -(h.d-1)); }
function openHijri(ref){
  ref = ref || new Date();
  const start = hMonthStart(ref), h0 = hijri(start);
  let len=0; while(len<31 && hijri(addDays(start,len)).m===h0.m) len++;
  const todayK = new Date().toDateString();
  const wd = LANG==='ur' ? ['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'] : (LANG==='en' ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['Itw','Pir','Man','Bud','Jmr','Jum','Haf']);
  let cells = Array(start.getDay()).fill('<span></span>');
  for(let i=0;i<len;i++){
    const g = addDays(start,i), ev = HEVENTS.find(e=>e[0]===h0.m && e[1]===i+1), white = [13,14,15].includes(i+1);
    cells.push(`<span class="hc ${g.toDateString()===todayK?'today':''} ${ev?'ev':''} ${white?'white':''}" title="${esc(ev?ev[{ro:3,en:4,ur:5}[LANG]||3]:'')}"><b>${i+1}</b><small>${g.getDate()}/${g.getMonth()+1}</small></span>`);
  }
  // aane wale waqiat
  const up=[]; const t0=new Date(); t0.setHours(12,0,0,0);
  for(let i=0;i<400 && up.length<8;i++){ const g=addDays(t0,i), h=hijri(g); const ev=HEVENTS.find(e=>e[0]===h.m && e[1]===h.d); if(ev) up.push({g,ev,i}); }
  const evName = e => e[{ro:3,en:4,ur:5}[LANG]||3];
  FX.open(T('📅 Hijri Calendar'), `
    <div class="card center"><p class="lbl-sm">${T('Aaj')}</p><h2 class="no-tr">${esc(hName(hijri()))}</h2>
      <p class="muted small">${new Date().toLocaleDateString(LANG==='ur'?'ur-PK':(LANG==='en'?'en-GB':'en-PK'), {weekday:'long', day:'numeric', month:'long', year:'numeric'})}</p></div>
    <div class="card">
      <div class="hcal-head"><button class="chip" id="hPrev">‹</button><b class="no-tr">${(HMONTHS[LANG]||HMONTHS.ro)[h0.m-1]} ${h0.y}</b><button class="chip" id="hNext">›</button></div>
      <div class="hcal no-tr">${wd.map(w=>`<span class="hw">${w}</span>`).join('')}${cells.join('')}</div>
      <p class="muted tiny">${T('🟡 Ahem din • ⚪ Ayyam-e-Beez (13, 14, 15 — har mahine roze ki sunnat)')}</p>
    </div>
    <div class="card"><h3>${T('🗓️ Aane wale Islami din')}</h3>
      ${up.map(u=>`<div class="evrow"><span class="ee">${u.ev[2]}</span><div><b class="no-tr">${esc(evName(u.ev))}</b><small class="no-tr">${u.g.toLocaleDateString(LANG==='ur'?'ur-PK':'en-GB',{day:'numeric',month:'short',year:'numeric'})} • ${esc(hName(hijri(u.g)))}</small></div><span class="ed">${u.i===0?T('Aaj'):(u.i===1?T('Kal'):T('{0} din').replace('{0}',u.i))}</span></div>`).join('')}
    </div>
    <div class="card"><h3>${T('⚙️ Chaand ke hisaab se tareekh theek karein')}</h3>
      <p class="muted small">${T('Calendar Umm al-Qura hisaab par hai. Pakistan/India mein aksar 1 din ka farq hota hai — mahal ki ru\'yat ke mutabiq theek kar lein.')}</p>
      <div class="chips">${[-2,-1,0,1,2].map(v=>`<button class="chip ${(S.hijriAdj||0)===v?'on':''}" data-ha="${v}">${v>0?'+':''}${v} ${T('din')}</button>`).join('')}</div>
    </div>`, b=>{
    b.querySelector('#hPrev').onclick=()=>openHijri(addDays(start,-1));
    b.querySelector('#hNext').onclick=()=>openHijri(addDays(start,len+1));
    b.querySelectorAll('[data-ha]').forEach(x=>x.onclick=()=>{ S.hijriAdj=+x.dataset.ha; save(); syncNative(); renderHijriBadge(); openHijri(ref); });
  });
}
function renderHijriBadge(){ const el=$('#pzDate'); if(el && !el.dataset.hj){ el.dataset.hj=1; } const hb=$('#hijriLine'); if(hb) hb.textContent = '🌙 '+hName(hijri()); }

/* ================================================================== 4. RAMAZAN */
function ramadanInfo(){
  const t=new Date(); t.setHours(12,0,0,0);
  const h=hijri(t);
  if(h.m===9) return {now:true, day:h.d};
  for(let i=1;i<400;i++){ const x=hijri(addDays(t,i)); if(x.m===9 && x.d===1) return {now:false, inDays:i}; }
  return {now:false, inDays:null};
}
function renderRamadanCard(){
  const box=$('#ramCard'); if(!box) return;
  const r = ramadanInfo(), forced = S.ramadan==='on';
  const t = todayTimes(), tm = todayTimes(addDays(new Date(),1));
  const now = Date.now();
  let head;
  if(r.now || forced){
    const sehri = now < t[0] ? t[0] : tm[0], iftar = now < t[4] ? t[4] : tm[4];
    head = `<h3>🌙 ${r.now ? T('Ramazan ka {0} roza').replace('{0}', r.day) : T('Ramazan mode (dasti ON)')}</h3>
      <div class="ram-times"><div><small>${T('Sehri khatam')}</small><b>${fmtT(sehri)}</b></div><div><small>${T('Iftar')}</small><b>${fmtT(iftar)}</b></div></div>
      <p class="center small" id="ramCd"></p>`;
  } else {
    head = `<h3>🌙 ${T('Ramazan')}</h3><p class="small">${r.inDays!=null ? T('Ramazan mein taqreeban {0} din baqi — tayyari shuru karein!').replace('{0}', r.inDays) : ''}</p>`;
  }
  box.innerHTML = head + `
    <label class="lbl">${T('Sehri/Iftar alarm')}</label>
    <div class="chips">${[['auto',T('Ramazan mein khud ON')],['on',T('Abhi ON')],['off',T('Band')]].map(([v,l])=>`<button class="chip ${(S.ramadan||'auto')===v?'on':''}" data-rm="${v}">${l}</button>`).join('')}</div>
    <label class="lbl">${T('Sehri ke liye kitna pehle jagayein?')}</label>
    <div class="chips">${[30,45,60,90].map(v=>`<button class="chip ${(S.sehriBefore||45)===v?'on':''}" data-sb="${v}">${v} min</button>`).join('')}</div>
    <p class="muted tiny">${T('Alarm: Sehri (jagane), Sehri khatam hone se 10 min pehle, Iftar se 10 min pehle aur Iftar par.')}</p>
    <div class="row"><button class="chip" id="ramTable">📋 ${T('Sehri/Iftar ka nizam-ul-auqaat')}</button><button class="chip" id="ramGuide">📖 ${T('Ramazan guide + Taraweeh')}</button></div>`;
  box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ S.ramadan=b.dataset.rm; save(); syncNative(); renderRamadanCard(); toast(T('Mehfooz ho gaya ✅')); });
  box.querySelectorAll('[data-sb]').forEach(b=>b.onclick=()=>{ S.sehriBefore=+b.dataset.sb; save(); syncNative(); renderRamadanCard(); });
  box.querySelector('#ramTable').onclick = openRamadanTable;
  box.querySelector('#ramGuide').onclick = () => openPack('ramadan');
}
function tickRamadan(){
  const el=$('#ramCd'); if(!el || $('#namaz').classList.contains('active')===false) return;
  const t=todayTimes(), now=Date.now();
  if(now < t[0]) el.textContent = T('Sehri khatam hone mein: {0}').replace('{0}', cdText(t[0]-now));
  else if(now < t[4]) el.textContent = T('Iftar mein: {0}').replace('{0}', cdText(t[4]-now));
  else el.textContent = T('Roza mukammal — Allah qubool farmaye 🤲');
}
setInterval(tickRamadan, 1000);
function openRamadanTable(){
  const r = ramadanInfo(); const t0=new Date(); t0.setHours(12,0,0,0);
  const start = r.now ? addDays(t0, -(r.day-1)) : (r.inDays!=null ? addDays(t0, r.inDays) : t0);
  const rows=[]; for(let i=0;i<30;i++){ const g=addDays(start,i); const h=hijri(g); if(h.m!==9 && i>27) break; const t=todayTimes(g);
    rows.push(`<tr class="${g.toDateString()===new Date().toDateString()?'on':''}"><td>${i+1}</td><td>${g.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</td><td>${fmtT(t[0])}</td><td>${fmtT(t[4])}</td></tr>`); }
  FX.open(T('📋 Ramazan nizam-ul-auqaat'), `<div class="card"><p class="muted small">📍 ${esc(S.city||'')} • ${T('Sehri ka aakhri waqt = Fajr shuru')}</p>
    <table class="rtable no-tr"><thead><tr><th>${T('Roza')}</th><th>${T('Tareekh')}</th><th>${T('Sehri')}</th><th>${T('Iftar')}</th></tr></thead><tbody>${rows.join('')}</tbody></table>
    <p class="muted tiny">${T('Ehtiyat ke taur par Sehri 5-10 minute pehle band kar dein. Chaand ke mutabiq tareekh 1 din aage peeche ho sakti hai.')}</p></div>`);
}

/* ================================================================== 5. AZAAN + hisaab ka tareeqa + ± minute */
function renderPrayerSettings(){
  const box=$('#pzSettings'); if(!box) return;
  const t = todayTimes(), o = S.offsets || [0,0,0,0,0,0];
  const names = LANG==='ur' ? ['فجر','طلوع','ظہر','عصر','مغرب','عشاء'] : (LANG==='en' ? ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'] : ['Fajr','Tulu','Zuhr','Asr','Maghrib','Isha']);
  box.innerHTML = `
    <h3>${T('⚙️ Auqaat ka hisaab')}</h3>
    <label class="lbl">${T('Hisaab ka tareeqa')}</label>
    <select id="pzMethod">${Object.entries(METHODS).map(([k,m])=>`<option value="${k}" ${(S.method||'karachi')===k?'selected':''}>${esc(m[3])}</option>`).join('')}</select>
    <label class="lbl">${T('Har namaz ka waqt ± minute (apni masjid ke mutabiq)')}</label>
    <div class="offs no-tr">${names.map((n,i)=>`<div class="offrow"><span>${n}</span><b>${fmtT(t[i])}</b><span class="offc"><button class="chip" data-of="${i}" data-d="-1">−</button><i>${o[i]>0?'+':''}${o[i]||0}</i><button class="chip" data-of="${i}" data-d="1">+</button></span></div>`).join('')}</div>
    <hr class="sep">
    <h3>${T('📢 Poori Azaan')}</h3>
    <p class="muted small">${T('Namaz ka waqt hote hi poori azaan bajegi (app band ho tab bhi). Apni pasand ki azaan ki audio file (MP3) lagayein.')}</p>
    <label class="switch"><input type="checkbox" id="azanOn" ${S.azan?'checked':''}/><span class="sl"></span><span>${T('Waqt par azaan bajayein')}</span></label>
    <p class="small">${S.azanName ? '🎵 '+esc(S.azanName) : T('Abhi koi azaan file nahin lagi')}</p>
    <div class="row"><label class="chip">📁 ${T('Azaan file chunein')}<input type="file" accept="audio/*" id="azanFile" hidden></label>
      <button class="chip" id="azanTest">▶ ${T('Test')}</button><button class="chip" id="azanStop">⏹ ${T('Rokein')}</button></div>
    <p class="muted tiny">${T('Notification mein "Rokein" dabakar azaan band kar sakte hain. Phone silent par ho to azaan nahin bajegi.')}</p>`;
  box.querySelector('#pzMethod').onchange = e => { S.method=e.target.value; save(); syncNative(); renderNamaz(); renderPrayerSettings(); toast(T('Mehfooz ho gaya ✅')); };
  box.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.of; S.offsets = (S.offsets||[0,0,0,0,0,0]).slice(); S.offsets[i]=Math.max(-30,Math.min(30,(S.offsets[i]||0)+(+b.dataset.d))); save(); renderPrayerSettings(); renderNamaz(); clearTimeout(renderPrayerSettings.t); renderPrayerSettings.t=setTimeout(syncNative, 1200); });
  box.querySelector('#azanOn').onchange = e => { if(e.target.checked && !S.azanName){ e.target.checked=false; return toast(T('Pehle azaan ki audio file chunein')); } S.azan=e.target.checked; save(); syncNative(); };
  box.querySelector('#azanFile').onchange = async e => {
    const f=e.target.files[0]; if(!f) return;
    if(f.size > 20*1024*1024) return toast(T('File bohat bari hai (20 MB se kam honi chahiye)'));
    if(!Alarm) return toast(T('Azaan sirf Android app mein'));
    toast(T('Mehfooz ho raha hai…'));
    const data = await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(String(fr.result).split(',')[1]); fr.readAsDataURL(f); });
    try{ await Alarm.saveAzan({data}); S.azanName=f.name; S.azan=true; save(); syncNative(); renderPrayerSettings(); toast(T('Azaan lag gayi ✅')); }catch(err){ toast(T('Mehfooz nahin ho saki')); }
  };
  box.querySelector('#azanTest').onclick = async () => { if(!Alarm) return toast(T('Azaan sirf Android app mein')); if(!S.azanName) return toast(T('Pehle azaan ki audio file chunein')); await Alarm.testAzan(); };
  box.querySelector('#azanStop').onclick = async () => { if(Alarm) await Alarm.stopAzan(); };
}

/* ================================================================== 6. ASMA-UL-HUSNA */
async function openAsma(){
  const d = await LIB.getJSON('content/asma.json');
  const card = n => `<div class="asma" data-n="${n.n}"><span class="an">${n.n}</span><p class="arabic">${n.ar}</p><b>${esc(n.tr)}</b><small class="no-tr">${esc(n[LANG]||n.ro)}</small></div>`;
  FX.open(T('✨ Asma-ul-Husna — Allah ke 99 Naam'), `
    <div class="card"><p class="small no-tr">${esc(triL(d.intro))}</p><p class="ref no-tr">📚 ${esc(d.ref)}</p>
    <input id="asmaQ" placeholder="${esc(T('Naam ya maani dhoondein…'))}"/></div>
    <div class="asma-grid" id="asmaGrid">${d.names.map(card).join('')}</div>`, b=>{
    const bind = () => b.querySelectorAll('.asma').forEach(x=>x.onclick=()=>{ const n=d.names[+x.dataset.n-1]; x.classList.add('pulse'); setTimeout(()=>x.classList.remove('pulse'),600); sayArabic(n.ar, {}); });
    bind();
    b.querySelector('#asmaQ').oninput = e => { const q=e.target.value.toLowerCase().trim();
      b.querySelector('#asmaGrid').innerHTML = d.names.filter(n=>!q || [n.tr,n.ro,n.en,n.ur,n.ar,String(n.n)].some(v=>v.toLowerCase().includes(q))).map(card).join(''); bind(); };
  });
}

/* ================================================================== 7. DUAEN + HISN-UL-MUSLIM */
async function openDuas(cat){
  const d = await LIB.getJSON('content/duas.json');
  cat = cat || 'all';
  const list = d.duas.filter(x=>cat==='all' || x.c===cat);
  FX.open(T('🤲 Masnoon Duaen'), `
    <div class="chips sticky-chips"><button class="chip ${cat==='all'?'on':''}" data-dc="all">${T('Sab')}</button>${d.cats.map(c=>`<button class="chip ${cat===c.id?'on':''}" data-dc="${c.id}">${c.e} <span class="no-tr">${esc(c[LANG]||c.ro)}</span></button>`).join('')}</div>
    <button class="btn wide ghost-btn" id="hisnBtn">🛡️ ${T('Hisn-ul-Muslim — mukammal kitab (Arabic)')}</button>
    ${list.map((x,i)=>`<div class="card dua"><h4 class="no-tr">${esc(triL(x.t))}</h4><p class="arabic">${x.ar}</p>${LANG!=='ur'?`<p class="ro no-tr">${esc(x.tr)}</p>`:''}<p class="no-tr ${LANG==='ur'?'urdu':''}">${esc(triL(x.m))}</p>
      <p class="ref no-tr">📚 ${esc(x.ref)}</p><div class="row"><button class="chip" data-say="${i}">🔊</button><button class="chip" data-sh="${i}">📤 ${T('Share')}</button></div></div>`).join('')}`, b=>{
    b.querySelectorAll('[data-dc]').forEach(x=>x.onclick=()=>openDuas(x.dataset.dc));
    b.querySelectorAll('[data-say]').forEach(x=>x.onclick=()=>sayArabic(list[+x.dataset.say].ar, x));
    b.querySelectorAll('[data-sh]').forEach(x=>x.onclick=()=>{ const u=list[+x.dataset.sh]; shareText(`${triL(u.t)}\n\n${u.ar}\n\n${triL(u.m)}\n📚 ${u.ref}\n\n— Siraaj app`); });
    b.querySelector('#hisnBtn').onclick = openHisn;
  });
}
async function openHisn(ch){
  const d = await LIB.getJSON('hadith/hisn.json');
  if(ch==null){
    FX.open(T('🛡️ Hisn-ul-Muslim'), `<div class="card"><p class="small">${T('Shaikh Sa\'eed bin Ali bin Wahf al-Qahtani ki mash-hoor kitab — Quran o Sunnat ke azkaar. Sirf Arabic mein (tarjuma ke liye upar "Masnoon Duaen" dekhein).')}</p>
      <input id="hisnQ" placeholder="${esc(T('Dhoondein…'))}"/></div><div class="card qlist" id="hisnList"></div><p class="muted tiny center">${esc(d.src)}</p>`, b=>{
      const draw = q => { b.querySelector('#hisnList').innerHTML = d.ch.map((c,i)=>[c,i]).filter(([c])=>!q || c[0].includes(q) || c[1].join(' ').includes(q)).map(([c,i])=>`<div class="qrow" data-hc="${i}"><span class="qnum">${i+1}</span><div class="qmid"><b class="arabic-s">${esc(c[0])}</b><small>${c[1].length} ${T('azkaar')}</small></div></div>`).join('');
        b.querySelectorAll('[data-hc]').forEach(x=>x.onclick=()=>openHisn(+x.dataset.hc)); };
      draw(''); b.querySelector('#hisnQ').oninput = e => draw(e.target.value.trim());
    });
    return;
  }
  const c = d.ch[ch];
  FX.open('🛡️ '+c[0], `<button class="chip" id="hisnBack">‹ ${T('Fehrist')}</button>
    ${c[1].map((t,i)=>`<div class="card"><p class="arabic">${esc(t)}</p>${c[2][i]?`<p class="ref arabic-s">📚 ${esc(c[2][i])}</p>`:''}<button class="chip" data-hs="${i}">🔊</button></div>`).join('')}`, b=>{
    b.querySelector('#hisnBack').onclick=()=>openHisn();
    b.querySelectorAll('[data-hs]').forEach(x=>x.onclick=()=>sayArabic(c[1][+x.dataset.hs], x));
  });
}

/* ================================================================== 8. RIYAD-US-SALIHEEN (offline) */
async function openRiyad(ch, shown=0){
  const d = await LIB.getJSON('hadith/riyad.json');
  if(ch==null){
    FX.open(T('🌿 Riyad-us-Saliheen'), `<div class="card"><p class="small">${T('Imam Nawawi ki mash-hoor kitab — 1896 ahadees, akhlaq aur zindagi ke har pehlu par. Arabic aur English (offline).')}</p>
      <input id="rsQ" placeholder="${esc(T('Hadees mein dhoondein… (English ya Arabic)'))}"/></div><div id="rsRes"></div>
      <div class="card qlist">${d.chapters.map(c=>`<div class="qrow" data-rc="${c[0]}"><span class="qnum">${c[0]}</span><div class="qmid"><b>${esc(c[2])}</b><small>${c[3]} ${T('ahadees')}</small></div><span class="qar">${esc(c[1])}</span></div>`).join('')}</div>
      <p class="muted tiny center">${esc(d.src)}</p>`, b=>{
      b.querySelectorAll('[data-rc]').forEach(x=>x.onclick=()=>openRiyad(+x.dataset.rc));
      let t; b.querySelector('#rsQ').oninput = e => { clearTimeout(t); t=setTimeout(()=>{ const q=e.target.value.trim().toLowerCase(); const box=b.querySelector('#rsRes');
        if(q.length<3){ box.innerHTML=''; return; }
        const qa = stripAr(q); const res = d.h.filter(h=>h[3].toLowerCase().includes(q) || stripAr(h[2]).includes(qa)).slice(0,30);
        box.innerHTML = `<div class="card"><b>${T('{0} nataij').replace('{0}',res.length)}</b></div>` + res.map(rHad).join(''); }, 300); };
    });
    return;
  }
  const c = d.chapters.find(x=>x[0]===ch), list = d.h.filter(h=>h[1]===ch);
  FX.open('🌿 '+c[2], `<button class="chip" id="rsBack">‹ ${T('Fehrist')}</button><p class="arabic center">${esc(c[1])}</p><div id="rsList"></div><button class="btn wide" id="rsMore">${T('Aur dikhayein')}</button>`, b=>{
    b.querySelector('#rsBack').onclick=()=>openRiyad();
    let n=0; const more=()=>{ b.querySelector('#rsList').insertAdjacentHTML('beforeend', list.slice(n,n+20).map(rHad).join('')); n+=20; b.querySelector('#rsMore').classList.toggle('hidden', n>=list.length); };
    b.querySelector('#rsMore').onclick=more; more();
  });
}
const rHad = h => `<div class="hitem"><div class="hnum">#${h[0]}</div><p class="arabic">${esc(h[2])}</p><p class="ht en no-tr">${esc(h[3])}</p></div>`;
const stripAr = s => (s||'').replace(/[ً-ٰٟۖ-ۭـ]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');

/* ================================================================== 9. QURAN: poore Quran mein talaash + offline tilawat */
let QALL = null;
async function quranAll(prog){
  if(QALL) return QALL;
  QIDX = QIDX || await LIB.getJSON('quran/index.json');
  const out=[]; for(let n=1;n<=114;n++){ out.push(await LIB.getJSON(`quran/${n}.json`)); if(prog && n%10===0) prog(n); }
  return QALL = out;
}
async function openQuranSearch(){
  FX.open(T('🔎 Quran mein talaash'), `<div class="card"><input id="qsQ" placeholder="${esc(T('Lafz likhein — Arabic, Urdu ya English (jaise: sabr, رحمت, patience)'))}"/>
    <p class="muted tiny" id="qsInfo">${T('Poore Quran (6236 ayaat) mein Arabic matan aur dono tarjumon mein talaash hogi.')}</p></div><div id="qsRes"></div>`, b=>{
    let t; b.querySelector('#qsQ').oninput = e => { clearTimeout(t); t=setTimeout(async ()=>{
      const q=e.target.value.trim(); const box=b.querySelector('#qsRes'); if(q.length<2){ box.innerHTML=''; return; }
      const all = await quranAll(n=>{ b.querySelector('#qsInfo').textContent = T('Load ho raha hai…')+' '+n+'/114'; });
      const ql=q.toLowerCase(), qa=stripAr(q); const res=[];
      for(let s=0;s<114 && res.length<80;s++) all[s].forEach((a,i)=>{ if(res.length<80 && (stripAr(a[0]).includes(qa) || a[1].includes(q) || a[2].toLowerCase().includes(ql))) res.push([s+1,i+1,a]); });
      b.querySelector('#qsInfo').textContent = T('{0} nataij').replace('{0}', res.length + (res.length>=80?'+':''));
      const hl = (txt) => esc(txt).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'), m=>`<mark>${m}</mark>`);
      box.innerHTML = res.map(([s,v,a])=>`<div class="card ans qsr" data-s="${s}" data-v="${v}"><div class="q">${esc(QIDX?QIDX.surahs[s-1].name:'')} ${s}:${v}</div><p class="qarabic" style="font-size:1.4rem">${a[0]}</p><p class="no-tr ${LANG==='en'?'en':'urdu'}">${hl(LANG==='en'?a[2]:a[1])}</p></div>`).join('');
      box.querySelectorAll('.qsr').forEach(x=>x.onclick=async()=>{ QIDX = QIDX || await LIB.getJSON('quran/index.json'); FX.close(); openSurah(+x.dataset.s, +x.dataset.v); });
    }, 350); };
  });
}
const RECITERS = {alafasy:['Alafasy_128kbps','Mishary Rashid Alafasy (Arabic)'], urdu:['translations/urdu_shamshad_ali_khan_46kbps','Urdu tarjuma — Shamshad Ali Khan']};
const p3 = n => String(n).padStart(3,'0');
const ayahUrl = (s,v,r) => `https://everyayah.com/data/${RECITERS[r||S.qrec||'alafasy'][0]}/${p3(s)}${p3(v)}.mp3`;
const OFF = { have:{} };
async function offlineList(r){ if(!Alarm) return []; try{ const x = await Alarm.listFiles({dir:'q_'+r}); OFF.base=x.base; return x.files||[]; }catch(e){ return []; } }
async function ayahSrc(s,v){
  const r = S.qrec||'alafasy', name = `${p3(s)}${p3(v)}.mp3`;
  if(Alarm){ const k='q_'+r; if(!OFF.have[k]){ OFF.have[k] = new Set(await offlineList(r)); OFF.baseOf=OFF.baseOf||{}; OFF.baseOf[k]=OFF.base; }
    if(OFF.have[k].has(name) && OFF.baseOf[k] && CAP && CAP.convertFileSrc) return CAP.convertFileSrc('file://'+OFF.baseOf[k]+'/'+name); }
  return ayahUrl(s,v,r);
}
// purani playAyah ko offline + qari ke intikhab ke saath badal do
playAyah = async function(v, all){
  if(!qCur) return; qPlayAll = all; qPlayingV = v;
  QA.src = await ayahSrc(qCur.n, v);
  QA.play().catch(()=>toast(T('Tilawat ke liye internet chahiye — ya surah offline download karein')));
  $$('#qrBody .ayah').forEach(a=>a.classList.toggle('playing', +a.dataset.v===v));
  const el=$('#ay'+v); el && el.scrollIntoView({behavior:'smooth', block:'center'});
  S.qLast={s:qCur.n, v}; save();
};
async function downloadSurah(btn){
  if(!qCur) return; if(!Alarm) return toast(T('Offline download sirf Android app mein'));
  const r = S.qrec||'alafasy', n=qCur.n, cnt=qCur.ayat.length, k='q_'+r;
  let ok=0, fail=0;
  for(let v=1; v<=cnt; v++){
    try{ await Alarm.download({url: ayahUrl(n,v,r), name: `q_${r}/${p3(n)}${p3(v)}.mp3`}); ok++; }catch(e){ fail++; if(fail>3) break; }
    btn.textContent = `⬇️ ${v}/${cnt}`;
  }
  OFF.have[k]=null;
  btn.textContent = fail>3 ? T('⬇️ Download ruk gaya — internet check karein') : T('✅ Surah offline mehfooz');
}
function addQuranTools(){
  const box=$('#qrOptBox'); if(!box || $('#qrRec')) return;
  box.insertAdjacentHTML('beforeend', `<div class="row" id="qrRec">${Object.entries(RECITERS).map(([k,v])=>`<button class="chip ${(S.qrec||'alafasy')===k?'on':''}" data-rec="${k}">🎙️ ${esc(T(v[1]))}</button>`).join('')}</div>
    <div class="row"><button class="chip" id="qrDl">⬇️ ${T('Yeh surah offline download karein')}</button></div>`);
  box.querySelectorAll('[data-rec]').forEach(b=>b.onclick=()=>{ S.qrec=b.dataset.rec; save(); box.querySelectorAll('[data-rec]').forEach(x=>x.classList.toggle('on',x===b)); toast(T('Mehfooz ho gaya ✅')); });
  $('#qrDl').onclick = e => downloadSurah(e.currentTarget);
  const h=$('#qSearch'); if(h && !$('#qFull')) h.insertAdjacentHTML('afterend', `<button class="chip" id="qFull">🔎 ${T('Ayaat mein talaash')}</button>`);
  $('#qFull').onclick = openQuranSearch;
}
addQuranTools();

/* ================================================================== 10. ZAKAT CALCULATOR */
function openZakat(){
  const z = S.zakat || {};
  const f = (id,label,ph) => `<label class="lbl">${label}</label><input type="number" inputmode="decimal" id="${id}" value="${z[id]??''}" placeholder="${ph||'0'}"/>`;
  FX.open(T('💰 Zakat Calculator'), `
    <div class="card"><p class="small">${T('Zakat har us aaqil baaligh Musalman par farz hai jo nisab ka maalik ho aur us par saal guzar jaye. Sharah: 2.5% (chaliswan hissa).')}</p>
      <p class="muted tiny">${T('Nisab: sona 87.48 gram (7.5 tola) ya chandi 612.36 gram (52.5 tola). Naqdi aur mila jula maal ho to ulama aam taur par chandi ka nisab batate hain.')}</p></div>
    <div class="card"><h3>${T('1. Aaj ki qeemat (apne bazaar se)')}</h3>
      ${f('gp',T('Sone ki qeemat — fi gram'))}${f('sp',T('Chandi ki qeemat — fi gram'))}</div>
    <div class="card"><h3>${T('2. Aap ka maal')}</h3>
      ${f('gg',T('Sona (gram)'))}${f('sg',T('Chandi (gram)'))}${f('cash',T('Naqdi + bank balance'))}${f('biz',T('Karobari maal (bechne ke liye stock)'))}${f('recv',T('Qarz jo wapas milna hai'))}${f('oth',T('Shares, bachat schemes, doosra maal'))}</div>
    <div class="card"><h3>${T('3. Minus')}</h3>${f('debt',T('Aap par qarz / fori adayigiyan'))}</div>
    <div class="chips"><button class="chip ${z.nis!=='gold'?'on':''}" data-nis="silver">${T('Chandi ka nisab')}</button><button class="chip ${z.nis==='gold'?'on':''}" data-nis="gold">${T('Sone ka nisab')}</button></div>
    <div class="card zres" id="zRes"></div>
    <p class="muted tiny">${T('Rehne ka ghar, istemal ki gaari, kapde aur ghar ka saamaan zakat se bari hain. Mushkil soorat mein mufti sahib se rujoo karein.')}</p>`, b=>{
    const calc = () => {
      const v = id => Math.max(0, parseFloat(b.querySelector('#'+id).value)||0);
      ['gp','sp','gg','sg','cash','biz','recv','oth','debt'].forEach(id=>z[id]=b.querySelector('#'+id).value);
      S.zakat = z; save();
      const total = v('gg')*v('gp') + v('sg')*v('sp') + v('cash') + v('biz') + v('recv') + v('oth') - v('debt');
      const nisab = z.nis==='gold' ? 87.48*v('gp') : 612.36*v('sp');
      const fm = x => Math.round(x).toLocaleString();
      let html = `<div class="zrow"><span>${T('Kul qabil-e-zakat maal')}</span><b>${fm(total)}</b></div><div class="zrow"><span>${T('Nisab')}</span><b>${nisab?fm(nisab):'—'}</b></div>`;
      if(!nisab) html += `<p class="small">${T('Nisab maloom karne ke liye sone/chandi ki qeemat likhein.')}</p>`;
      else if(total >= nisab) html += `<div class="zbig">${T('Aap par zakat')}: <b>${fm(total*0.025)}</b></div>`;
      else html += `<div class="zbig ok">${T('Aap ka maal nisab se kam hai — zakat farz nahin')} ✅</div>`;
      b.querySelector('#zRes').innerHTML = html;
    };
    b.querySelectorAll('input').forEach(i=>i.oninput=calc);
    b.querySelectorAll('[data-nis]').forEach(x=>x.onclick=()=>{ z.nis=x.dataset.nis; b.querySelectorAll('[data-nis]').forEach(y=>y.classList.toggle('on',y===x)); calc(); });
    calc();
  });
}

/* ================================================================== 11. BLOCKER — Bachao Shield + Private DNS */
const DNS_HOST = 'family.cloudflare-dns.com';
async function shieldStat(){ if(!Alarm) return null; try{ return await Alarm.shieldStatus(); }catch(e){ return null; } }
async function openBlocker(){
  const st = await shieldStat();
  const on = st && st.enabled && st.on;
  let custom = []; try{ custom = JSON.parse((st && st.custom) || '[]'); }catch(e){}
  const stateHtml = !Alarm
    ? `<p class="small">${T('Yeh hifazat sirf Android app mein chalti hai. APK install karein.')}</p>`
    : (on ? `<div class="shield-on">✅ <b>${T('Shield ON hai')}</b> — ${T('aap ka poora phone mehfooz hai')}</div>
             <div class="row"><span class="pill">🛡️ ${T('Aaj bachaya')}: <b>${st.today}</b></span><span class="pill">🤲 ${T('Kul')}: <b>${st.total}</b></span></div>`
          : `<div class="shield-off">⚠️ <b>${T('Shield abhi OFF hai')}</b></div>`);
  FX.open(T('🛡️ Bachao Shield'), `
    <div class="card shield-hero">
      <div class="arabic center">ٱللّٰه</div>
      <h3 class="center">${T('Poore phone ki hifazat')}</h3>
      <p class="small">${T('Kisi bhi app ya browser (Chrome, YouTube, Facebook, Instagram, TikTok…) mein gandi website ya fahash alfaaz screen par aayen to Shield foran usay band kar deta hai aur Allah ka naam, Quran ki ayat aur Hadees dikhata hai.')}</p>
      ${stateHtml}
      ${Alarm ? `<div class="row"><button class="btn" id="shOpen">${on?'⚙️ '+T('Settings dekhein'):'🛡️ '+T('Shield ON karein')}</button><button class="chip" id="shTest">👁️ ${T('Block screen dekhein')}</button></div>` : ''}
    </div>
    ${Alarm && st && st.lastPkg ? `<div class="card"><h3>${T('🔎 Aakhri block')}</h3>
      <p class="small">${T('App')}: <b>${esc(st.lastApp||st.lastPkg)}</b> • ${T('wajah')}: <b class="no-tr">"${esc(st.lastHit)}"</b>${st.lastAt?' • '+new Date(st.lastAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):''}</p>
      <p class="tiny muted">${T('Ghalti se block hua? Neeche se theek karein. Sirf tab karein jab waqai ghalti ho — nafs ke dhoke mein na aayein.')}</p>
      <div class="row"><button class="chip" id="shIgW">✋ ${T('Yeh lafz block na karo')}</button><button class="chip" id="shIgA">📱 ${T('Is app mein Shield band')}</button></div></div>` : ''}
    ${Alarm && st && (JSON.parse(st.ignoreWords||'[]').length || JSON.parse(st.ignorePkgs||'[]').length) ? `<div class="card"><h3>${T('✋ Ignore list')}</h3>
      <p class="tiny muted no-tr">${esc([...JSON.parse(st.ignoreWords||'[]'), ...JSON.parse(st.ignorePkgs||'[]')].join(', '))}</p>
      <div class="row"><button class="chip" id="shIgClear">🧹 ${T('Ignore list saaf karein')}</button></div></div>` : ''}
    ${Alarm && st && st.enabled ? `<div class="card"><h3>📱 ${T('Kin apps par Shield na chale?')}</h3>
      <p class="small">${T('Kisi khaas app (jaise bank, office, padhai ki app) ko Shield se azaad karna ho to yahan se chunein. Baaqi sab apps mein Shield chalta rahega.')}</p>
      <p class="tiny"><b>${JSON.parse(st.ignorePkgs||'[]').length}</b> ${T('apps azaad hain')}</p>
      <div class="row"><button class="btn" id="shApps">📱 ${T('Apps chunein')}</button></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
      <label class="switch"><input type="checkbox" id="shOnOff" ${st.on?'checked':''}><span class="sl"></span><span><b>${T('Shield ON / OFF')}</b> <small class="muted">${T('(poori tarah band karna ho to)')}</small></span></label></div>` : ''}
    ${Alarm ? `<div class="card shield-always"><h3>🔒 ${T('Hamesha chalu rakhein (zaroori)')}</h3>
      <p class="small">${T('Xiaomi/POCO phone app band karne par Shield ko bhi band kar dete hain. Yeh 3 kaam ek dafa kar lein — phir Shield app band ho, internet band ho ya phone restart ho, hamesha chalega:')}</p>
      <ol class="steps small">
        <li>${T('Autostart ON karein (neeche button)')}</li>
        <li>${T('Battery: "No restrictions" (neeche button)')}</li>
        <li>${T('Recent apps kholein → Siraaj ki card ko neeche kheenchein ya daba kar rakhein → 🔒 Lock dabayein')}</li>
      </ol>
      <div class="row"><button class="btn" id="shAuto">🚀 ${T('Autostart')}</button><button class="chip" id="shBatt2">🔋 ${T('Battery')}</button></div>
      <p class="tiny muted">${T('Notification bar mein "🛡️ Bachao Shield ON" nazar aaye to Shield chal raha hai.')}</p></div>` : ''}
    ${Alarm ? `<div class="card"><h3>${T('ON karne ka tareeqa (1 minute)')}</h3>
      <ol class="steps small">
        <li>${T('"Shield ON karein" dabayein — Accessibility settings khulengi.')}</li>
        <li>${T('POCO/Xiaomi: "Downloaded apps" (ya "Installed apps") mein jayein.')}</li>
        <li>${T('"Siraaj — Bachao Shield" chunein aur ON kar ke "Allow" dabayein.')}</li>
      </ol>
      <p class="tiny muted">${T('Agar "Restricted setting" likha aaye (APK wali apps ke liye Android ka rule): neeche "App info" dabayein → upar ⋮ (teen dots) → "Allow restricted settings" → phir upar wale qadam dobara.')}</p>
      <div class="row"><button class="chip" id="shInfo">ℹ️ ${T('App info')}</button><button class="chip" id="shBatt">🔋 ${T('Battery: No restrictions')}</button></div>
      <p class="tiny muted">${T('Battery setting "No restrictions" kar dein taake phone Shield ko band na kare.')}</p></div>
    <div class="card"><h3>${T('🚫 Apne alfaaz / websites')}</h3>
      <p class="tiny muted">${T('Jitne chahein alfaaz add karein — 500, 1000 ya zyada, koi hadd nahin. Har lafz nayi line mein ya comma se alag. Website ke liye dot ke saath likhein, jaise example.com. Yeh alfaaz poore phone mein har jagah (har app, har dafa) block honge.')}</p>
      <p class="tiny"><b id="shCount">${custom.length}</b> ${T('alfaaz add hain')}</p>
      <textarea id="shWords" rows="8" style="width:100%;margin-top:8px;padding:12px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.18);color:var(--txt);font-size:.95rem">${esc(custom.join('\n'))}</textarea>
      <div class="row"><button class="btn" id="shSave">💾 ${T('Save')}</button></div></div>
    <div class="card"><h3>${T('🔒 Data ki hifazat')}</h3><p class="tiny muted">${T('Shield sirf phone ke andar screen ka text check karta hai. Kuch bhi save ya kahin bheja nahin jata — sirf block ki ginti rakhi jati hai.')}</p></div>` : ''}
    <div class="card"><h3>${T('🌐 Doosri deewar: Private DNS')}</h3>
      <p class="small">${T('Private DNS se gandi websites khulti hi nahin. Shield aur DNS dono saath hon to sab se mazboot hifazat.')}</p>
      <div class="dnsbox no-tr">${DNS_HOST}</div>
      <div class="row"><button class="btn" id="dnsCopy">📋 ${T('Copy')}</button><button class="chip" id="dnsOpen">⚙️ ${T('Settings kholein')}</button></div>
      <p class="muted tiny">${T('Xiaomi/POCO: Settings → Connection & sharing → Private DNS → "Private DNS provider hostname" → paste → Save.')}</p></div>
    <div class="card"><h3>${T('Mazeed hifazat')}</h3><ul class="steps small">
      <li>${T('YouTube: Settings → General → Restricted Mode ON.')}</li>
      <li>${T('Google: SafeSearch ON (google.com/safesearch).')}</li>
      <li>${T('Raat ko phone kamre se bahar charge karein.')}</li>
      <li>${T('Har dafa dil kare to app mein 🆘 SOS dabayein.')}</li></ul></div>`, b=>{
    const q = id => b.querySelector(id);
    if(q('#shOpen')) q('#shOpen').onclick = () => {
      if(on){ Alarm.openShieldSettings(); return; }
      if(confirm(T('Bachao Shield Accessibility ijazat istemal karta hai taake screen par likha hua parh kar gandi cheez band kar sake. Sab kuch sirf phone ke andar hota hai, koi data bahar nahin jata. Ijazat dene ke liye settings kholein?'))){
        Alarm.shieldConfig({on:true}); Alarm.openShieldSettings(); S.shieldAsked=1; save();
      }
    };
    if(q('#shTest')) q('#shTest').onclick = () => Alarm.testShield();
    if(q('#shInfo')) q('#shInfo').onclick = () => Alarm.openAppSettings();
    if(q('#shBatt')) q('#shBatt').onclick = () => Alarm.openBattery();
    if(q('#shBatt2')) q('#shBatt2').onclick = () => Alarm.openBattery();
    if(q('#shAuto')) q('#shAuto').onclick = () => Alarm.openAutostart();
    if(q('#shApps')) q('#shApps').onclick = () => openShieldApps();
    if(q('#shOnOff')) q('#shOnOff').onchange = async e => {
      if(!e.target.checked){
        if(!confirm(T('Shield band karna chahte hain? Shaitan isi lamhe ka intezar karta hai. 10 second ruk kar sochiye…'))){ e.target.checked = true; return; }
        toast(T('10 second… Astaghfirullah parhiye')); e.target.disabled = true;
        await new Promise(r=>setTimeout(r,10000)); e.target.disabled = false;
        if(!confirm(T('Pakka band karein?'))){ e.target.checked = true; return; }
      }
      await Alarm.shieldConfig({on:e.target.checked}); toast(e.target.checked ? '🛡️ '+T('Shield ON') : T('Shield band — Allah aap ki hifazat kare')); renderShieldCard();
    };
    const addTo = async (key, val) => { let arr=[]; try{ arr=JSON.parse(st[key]||'[]'); }catch(e){} if(!arr.includes(val)) arr.push(val); await Alarm.shieldConfig({[key]:arr}); toast(T('Theek kar diya ✅')); openBlocker(); };
    if(q('#shIgW')) q('#shIgW').onclick = () => { if(confirm(T('"{0}" ab block nahin hoga. Pakka?', st.lastHit))) addTo('ignoreWords', st.lastHit); };
    if(q('#shIgA')) q('#shIgA').onclick = () => { if(confirm(T('{0} mein Shield kaam nahin karega. Pakka?', st.lastApp||st.lastPkg))) addTo('ignorePkgs', st.lastPkg.toLowerCase()); };
    if(q('#shIgClear')) q('#shIgClear').onclick = async () => { await Alarm.shieldConfig({ignoreWords:[], ignorePkgs:[]}); toast(T('Saaf ho gaya 🧹')); openBlocker(); };
    if(q('#shSave')) q('#shSave').onclick = async () => {
      const list = q('#shWords').value.split(/[,\n]/).map(x=>x.trim().toLowerCase()).filter(x=>x.length>=3);
      const uniq = [...new Set(list)];
      await Alarm.shieldConfig({custom:uniq}); q('#shCount').textContent = uniq.length; toast(T('Save ho gaya 🛡️')+' ('+uniq.length+')');
    };
    q('#dnsCopy').onclick = async () => { try{ await navigator.clipboard.writeText(DNS_HOST); toast(T('Copy ho gaya 📋')); }catch(e){ prompt('Copy:', DNS_HOST); } };
    q('#dnsOpen').onclick = async () => { if(Alarm) await Alarm.openPrivateDns(); else toast(T('Yeh sirf Android app mein')); };
  });
}
/* Shield se azaad apps */
async function openShieldApps(){
  let apps = [], st = await shieldStat(); let ign = []; try{ ign = JSON.parse(st.ignorePkgs||'[]'); }catch(e){}
  FX.open(T('📱 Shield se azaad apps'), `<p class="muted small center">⏳ ${T('Apps load ho rahi hain…')}</p>`);
  try{ apps = (await Alarm.listApps()).apps || []; }catch(e){ return toast(T('Apps ki list nahin mili')); }
  const draw = (f='') => FX.open(T('📱 Shield se azaad apps'), `
    <p class="small">${T('Jin apps par ✔ lagayenge, un mein Shield kuch block nahin karega. Social media aur browser ko azaad na karein.')}</p>
    <input id="saQ" placeholder="🔎 ${T('App dhoondein')}" value="${esc(f)}" style="width:100%;padding:12px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.18);color:var(--txt);margin:8px 0">
    <div class="sa-list">${apps.filter(a=>!f || a.label.toLowerCase().includes(f.toLowerCase())).map(a=>`<label class="sa-row"><span class="sa-ic">${esc((a.label||'?')[0].toUpperCase())}</span><span class="sa-n"><b class="no-tr">${esc(a.label)}</b><small class="no-tr">${esc(a.pkg)}</small></span><input type="checkbox" data-pkg="${esc(a.pkg)}" ${ign.includes(a.pkg.toLowerCase())?'checked':''}></label>`).join('')}</div>
    <div class="row center" style="position:sticky;bottom:0;padding:10px 0"><button class="btn" id="saSave">💾 ${T('Save')} (<span id="saN">${ign.length}</span>)</button></div>`, b=>{
    const q = b.querySelector('#saQ'); q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(()=>{ draw(q.value); const n=document.getElementById('saQ'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); } }, 250); };
    b.querySelectorAll('[data-pkg]').forEach(c=>c.onchange=()=>{ const p=c.dataset.pkg.toLowerCase(); if(c.checked){ if(!ign.includes(p)) ign.push(p); } else ign = ign.filter(x=>x!==p); b.querySelector('#saN').textContent = ign.length; });
    b.querySelector('#saSave').onclick = async () => { await Alarm.shieldConfig({ignorePkgs:ign}); toast(T('Save ho gaya ✅')); openBlocker(); };
  });
  draw();
}
/* Home par Shield ka card — jab tak ON na ho, yaad dilata rahe */
async function renderShieldCard(){
  const sos = document.getElementById('sosBtn'); if(!sos || !Alarm) return;
  const st = await shieldStat(); const on = st && st.enabled && st.on;
  let el = document.getElementById('shieldCard');
  if(!el){ el = document.createElement('button'); el.id='shieldCard'; el.className='shield-card'; el.onclick=openBlocker; sos.insertAdjacentElement('afterend', el); }
  el.classList.toggle('ok', !!on);
  el.innerHTML = on
    ? `<span>🛡️</span><span><b>${T('Bachao Shield ON')}</b><small>${T('Aaj bachaya')}: ${st.today} • ${T('Kul')}: ${st.total}</small></span>`
    : (st && st.wasOn && st.on
      ? `<span>🚨</span><span><b>${T('Shield band ho gaya! Dobara ON karein')}</b><small>${T('Phone ne band kar diya — tap karein, phir "Hamesha chalu" wale 3 kaam karein')}</small></span>`
      : `<span>⚠️</span><span><b>${T('Bachao Shield ON karein')}</b><small>${T('Gandi cheez poore phone mein khud block ho')}</small></span>`);
}
setTimeout(renderShieldCard, 800);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) setTimeout(renderShieldCard, 400); });

/* ================================================================== 12. ACCOUNTABILITY PARTNER */
function weekReport(){
  const days = Math.floor((Date.now()-S.start)/DAY);
  let prayed=0; for(let i=0;i<7;i++){ const d=addDays(new Date(),-i); const k=dkey(d); ['fajr','dhuhr','asr','maghrib','isha'].forEach(p=>{ if(S.prayed && S.prayed[k+'-'+p]) prayed++; }); }
  let good=0, tot=0; for(let i=0;i<7;i++){ const d=addDays(new Date(),-i); const k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); const x=(S.daily||{})[k]; if(x){ const v=Object.values(x).filter(Boolean).length; good+=v; } tot+=CHECKS.length; }
  return `🪔 Siraaj — ${T('Hafta-war report')}\n${new Date().toLocaleDateString('en-GB')}\n\n🔥 ${T('Saaf streak')}: ${days} ${T('din')}\n🕌 ${T('Is hafte namazein (app mein "Padh li")')}: ${prayed}/35\n✅ ${T('Nekiyon ki checklist')}: ${good}/${tot}\n🏅 ${T('Sab se lambi streak')}: ${Math.max(S.best||0, days)} ${T('din')}\n\n${T('Meri istiqamat ke liye dua karein 🤲')}`;
}
function instantHelpMsg(){
  return `🆘 ${T('Assalamu alaikum bhai')}\n\n${T('Is waqt mujhe nafs gunah ki taraf bula raha hai. Mujhe roko aur mere liye dua karo — bas yaad dila do ke Allah dekh raha hai. Main is waqt aap ki madad chahta hoon.')}\n\n🤲 ${T('Siraaj se bheja gaya')}`;
}
function openPartner(){
  const P = S.partner || {};
  FX.open(T('🤝 Hisaab ka saathi'), `
    ${(S.partner && S.partner.phone) ? `<div class="card help-now"><h3>🆘 ${T('Abhi khwahish aa rahi hai?')}</h3><p class="small">${T('Ek tap — aap ka saathi foran jaan jayega aur aap ko rokega. Isi lamhe ki madad sab se zyada kaam aati hai.')}</p><button class="btn danger wide" id="ptHelp">🆘 ${T('Saathi ko foran paigham: "mujhe roko"')}</button></div>` : ''}
    <div class="card"><p class="small">${T('Kisi bharose wale dost, bhai ya ustad ko apna "saathi" banayein. Har hafte apni report bhejein — kisi ke saamne jawabdehi istiqamat deti hai. Jab kisi ko pata ho, to insaan ruk jata hai.')}</p>
      <label class="lbl">${T('Saathi ka naam')}</label><input id="ptName" value="${esc(P.name||'')}"/>
      <label class="lbl">${T('WhatsApp number (country code ke saath, jaise 923001234567)')}</label><input id="ptPhone" inputmode="tel" value="${esc(P.phone||'')}"/>
      <label class="switch"><input type="checkbox" id="ptRemind" ${P.remind!==false?'checked':''}/><span class="sl"></span><span>${T('Har Jumma ko report bhejne ki yaad dilayein')}</span></label>
      <button class="chip" id="ptSave">💾 ${T('Mehfooz karein')}</button></div>
    <div class="card"><h3>${T('Is hafte ki report')}</h3><pre class="report no-tr">${esc(weekReport())}</pre>
      <div class="row"><button class="btn" id="ptSend">📤 ${T('WhatsApp par bhejein')}</button><button class="chip" id="ptShare">${T('Kisi aur tareeqe se')}</button></div></div>`, b=>{
    const store = () => { S.partner = {name:b.querySelector('#ptName').value.trim(), phone:b.querySelector('#ptPhone').value.replace(/\D/g,''), remind:b.querySelector('#ptRemind').checked}; save(); };
    b.querySelector('#ptSave').onclick = () => { store(); toast(T('Mehfooz ho gaya ✅')); };
    b.querySelector('#ptSend').onclick = () => { store(); const ph=S.partner.phone; const url=`https://wa.me/${ph}?text=${encodeURIComponent(weekReport())}`; S.partner.lastSent=Date.now(); save(); window.open(url, '_blank'); };
    b.querySelector('#ptShare').onclick = () => shareText(weekReport());
    const hb = b.querySelector('#ptHelp');
    if(hb) hb.onclick = () => { const ph=(S.partner||{}).phone; if(!ph){ toast(T('Pehle saathi ka number save karein')); return; } if(typeof vib==='function') vib([40,30,40]); const url=`https://wa.me/${ph}?text=${encodeURIComponent(instantHelpMsg())}`; window.open(url, '_blank'); };
  });
}
function partnerNudge(){
  const P=S.partner; if(!P || !P.phone || P.remind===false) return;
  if(new Date().getDay()!==5 || (P.lastSent && Date.now()-P.lastSent < 5*DAY) || P.nudged===today()) return;
  P.nudged=today(); save();
  setTimeout(()=>{ if(confirm(T('Aaj Jumma hai — apne saathi {0} ko hafta-war report bhejein?').replace('{0}', P.name||''))) openPartner(); }, 2500);
}

/* ================================================================== 13. MASLA REPORT (crash log) */
const ERRS_KEY='siraaj_errs';
function logErr(m){ try{ const a=JSON.parse(localStorage.getItem(ERRS_KEY)||'[]'); a.push(new Date().toISOString()+' '+String(m).slice(0,400)); localStorage.setItem(ERRS_KEY, JSON.stringify(a.slice(-15))); }catch(e){} }
window.addEventListener('error', e=>logErr((e.message||'')+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));
window.addEventListener('unhandledrejection', e=>logErr('promise: '+(e.reason && (e.reason.message||e.reason))));
async function openReport(){
  let nat=''; if(Alarm){ try{ nat=(await Alarm.getCrash({})).log||''; }catch(e){} }
  const st = alarmStatus||{};
  const info = `Siraaj ${(window.APP_VER||'')}\n${navigator.userAgent}\nLang: ${LANG} • ${st.manufacturer||''} SDK ${st.sdk||''}\nNotif: ${st.notificationsEnabled} • Exact: ${st.exactAlarms} • Battery: ${st.batteryUnrestricted}\n\nJS errors:\n${JSON.parse(localStorage.getItem(ERRS_KEY)||'[]').join('\n')||'—'}\n\nNative crash:\n${nat.slice(-4000)||'—'}`;
  FX.open(T('🐞 Masla report karein'), `<div class="card"><p class="small">${T('Koi masla ho to neeche apni baat likhein aur bhejein. Saath mein technical maloomat jayegi (koi zaati data nahin).')}</p>
    <textarea id="rpTxt" rows="4" placeholder="${esc(T('Kya masla hua? (jaise: notification nahin aayi)'))}"></textarea>
    <details><summary class="small">${T('Technical maloomat dekhein')}</summary><pre class="report no-tr">${esc(info)}</pre></details>
    <div class="row"><button class="btn" id="rpSend">📤 ${T('Bhejein')}</button><button class="chip" id="rpClear">🧹 ${T('Log saaf karein')}</button></div></div>`, b=>{
    b.querySelector('#rpSend').onclick = () => shareText(`🐞 Siraaj problem report\n\n${b.querySelector('#rpTxt').value}\n\n----\n${info}`, 'Siraaj report');
    b.querySelector('#rpClear').onclick = async () => { localStorage.removeItem(ERRS_KEY); if(Alarm) try{ await Alarm.getCrash({clear:true}); }catch(e){} toast(T('Saaf ho gaya')); FX.close(); };
  });
}

/* ================================================================== 14. THEME + FONT SIZE + SETTINGS */
function applyTheme(){
  const t = S.theme || 'dark';
  const light = t==='light' || (t==='auto' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
  document.body.classList.toggle('light', light);
  document.documentElement.style.fontSize = (S.uiScale||100)+'%';
  const m=document.querySelector('meta[name=theme-color]'); if(m) m.setAttribute('content', light?'#f4efe2':'#0b3d33');
}
applyTheme();
function openSettings(){
  FX.open(T('⚙️ Settings'), `
    <div class="card"><h3>${T('🎨 Theme')}</h3><div class="chips">${[['dark',T('🌙 Dark')],['light',T('☀️ Light')],['auto',T('📱 Phone ke mutabiq')]].map(([v,l])=>`<button class="chip ${(S.theme||'dark')===v?'on':''}" data-th="${v}">${l}</button>`).join('')}</div>
      <h3 style="margin-top:14px">${T('🔠 Likhai ka size')}</h3><div class="chips">${[[90,'A−'],[100,'A'],[112,'A+'],[125,'A++']].map(([v,l])=>`<button class="chip ${(S.uiScale||100)===v?'on':''}" data-fs="${v}">${l}</button>`).join('')}</div></div>
    <div class="grid">
      <button class="tile" data-fx="lock"><i>🔒</i><b>${T('App Lock')}</b><small>${LOCK.on?T('ON hai'):T('PIN / fingerprint')}</small></button>
      <button class="tile" data-fx="partner"><i>🤝</i><b>${T('Hisaab ka saathi')}</b><small>${T('Hafta-war report')}</small></button>
      <button class="tile" data-fx="blocker"><i>🛡️</i><b>${T('Bachao Shield')}</b><small>${T('Poore phone ka blocker')}</small></button>
      <button class="tile" data-fx="report"><i>🐞</i><b>${T('Masla report karein')}</b><small>${T('Crash log bhejein')}</small></button>
      <button class="tile" data-fx="lang"><i>🌐</i><b>${T('Zubaan')}</b><small>Roman • English • اردو</small></button>
      <a class="tile" href="privacy.html" target="_blank"><i>📄</i><b>${T('Privacy Policy')}</b><small>${T('Aap ka data')}</small></a>
    </div>
    <div class="card"><h3>${T('🏠 Home screen widget')}</h3><p class="small">${T('Home screen par khali jagah daba kar rakhein → Widgets → Siraaj — agli namaz aur streak hamesha saamne.')}</p></div>`, b=>{
    b.querySelectorAll('[data-th]').forEach(x=>x.onclick=()=>{ S.theme=x.dataset.th; save(); applyTheme(); openSettings(); });
    b.querySelectorAll('[data-fs]').forEach(x=>x.onclick=()=>{ S.uiScale=+x.dataset.fs; save(); applyTheme(); openSettings(); });
    b.querySelectorAll('[data-fx]').forEach(x=>x.onclick=()=>FXN[x.dataset.fx]());
  });
}
const FXN = {lock:openLockSettings, partner:openPartner, blocker:openBlocker, report:openReport, lang:()=>{ FX.close(); openLang(); }, qibla:openQibla, hijri:()=>openHijri(), asma:openAsma, duas:()=>openDuas(), zakat:openZakat, riyad:()=>openRiyad(), hisn:()=>openHisn(), settings:openSettings, qsearch:openQuranSearch};
document.addEventListener('click', e=>{ const x=e.target.closest('[data-fxo]'); if(x){ e.preventDefault(); FXN[x.dataset.fxo](); } });

/* ------------------------------------------------------------------ library + hadees + namaz mein jor */
LIB_CATS.splice(6, 0,
  {id:'salah', e:'🕌', t:'Namaz ke Masail', s:'Witr, Eid, Janaza, Qaza, khawateen', pack:'salah'},
  {id:'ramadan', e:'🌙', t:'Ramazan Guide', s:'Roza, Taraweeh, Laylat-ul-Qadr', pack:'ramadan'},
  {id:'duas', e:'🤲', t:'Masnoon Duaen', s:'Hisn-ul-Muslim + 30 duaen', fn:'duas'},
  {id:'asma', e:'✨', t:'Asma-ul-Husna', s:'Allah ke 99 naam', fn:'asma'},
  {id:'riyad', e:'🌿', t:'Riyad-us-Saliheen', s:'1896 ahadees (offline)', fn:'riyad'},
  {id:'zakat', e:'💰', t:'Zakat Calculator', s:'Nisab aur hisaab', fn:'zakat'},
  {id:'hijri', e:'📅', t:'Hijri Calendar', s:'Islami tareekh aur din', fn:'hijri'},
  {id:'qibla', e:'🧭', t:'Qibla Rukh', s:'Compass', fn:'qibla'}
);
renderLib = function(){
  $('#libGrid').innerHTML = LIB_CATS.map((c,i)=>`<button class="lcard" style="animation-delay:${i*0.03}s" data-cat="${c.id}"><i>${c.e}</i><b>${esc(T(c.t))}</b><small>${esc(T(c.s))}</small></button>`).join('');
  $$('#libGrid [data-cat]').forEach(b=>b.onclick=()=>{ const c=LIB_CATS.find(x=>x.id===b.dataset.cat); if(c.fn) FXN[c.fn](); else if(c.go) go(c.go); else openPack(c.pack); });
};
renderLib();
const _renderHadith = renderHadith;
renderHadith = async function(){
  await _renderHadith();
  $('#hBooks').insertAdjacentHTML('afterbegin', `<div class="grid"><button class="lcard" data-fxo="riyad"><i>🌿</i><b>${esc(T('Riyad-us-Saliheen'))}</b><small>${esc(T('1896 ahadees (offline)'))}</small></button><button class="lcard" data-fxo="hisn"><i>🛡️</i><b>${esc(T('Hisn-ul-Muslim'))}</b><small>${esc(T('Azkaar (offline, Arabic)'))}</small></button></div>`);
};
const _renderNamaz = renderNamaz;
renderNamaz = function(){ _renderNamaz(); renderHijriBadge(); renderRamadanCard(); };
const _go3 = go;
go = function(page){ _go3(page); if(page==='namaz'){ renderPrayerSettings(); } if(page==='quran') addQuranTools(); };
window.addEventListener('i18n-ready', ()=>{ renderLib(); });
renderNamaz(); renderPrayerSettings();
partnerNudge();
