/* Bachao — Namaz, Seekhein, Sawal-Jawab (app.js ke baad load hota hai) */
'use strict';

/* ------------------------------------------------------------------ namaz auqaat (offline) — Android wala hi hisaab */
const PT = (() => {
  const rad = d => d*Math.PI/180, deg = r => r*180/Math.PI;
  const dsin=d=>Math.sin(rad(d)), dcos=d=>Math.cos(rad(d)), dtan=d=>Math.tan(rad(d));
  const darcsin=x=>deg(Math.asin(x)), darccos=x=>deg(Math.acos(Math.max(-1,Math.min(1,x)))), darctan2=(y,x)=>deg(Math.atan2(y,x)), darccot=x=>deg(Math.atan(1/x));
  const fixA=a=>{a=a-360*Math.floor(a/360);return a<0?a+360:a}, fixH=a=>{a=a-24*Math.floor(a/24);return a<0?a+24:a};
  function julian(y,m,d){ if(m<=2){y-=1;m+=12;} const A=Math.floor(y/100),B=2-A+Math.floor(A/4); return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5; }
  function compute(date, lat, lng, asrFactor=2, fa=18, ia=18){
    const y=date.getFullYear(), m=date.getMonth()+1, d=date.getDate();
    const jd=julian(y,m,d)-lng/(15*24);
    const sun=t=>{ const D=jd+t-2451545; const g=fixA(357.529+0.98560028*D), q=fixA(280.459+0.98564736*D), L=fixA(q+1.915*dsin(g)+0.020*dsin(2*g)), e=23.439-0.00000036*D;
      const RA=darctan2(dcos(e)*dsin(L),dcos(L))/15; return {decl:darcsin(dsin(e)*dsin(L)), eqt:q/15-fixH(RA)}; };
    const mid=t=>fixH(12-sun(t).eqt);
    const ang=(a,t,ccw)=>{ const dc=sun(t).decl; const tt=darccos((-dsin(a)-dsin(dc)*dsin(lat))/(dcos(dc)*dcos(lat)))/15; return mid(t)+(ccw?-tt:tt); };
    const asr=(f,t)=>{ const dc=sun(t).decl; return ang(-darccot(f+dtan(Math.abs(lat-dc))),t,false); };
    const noon=new Date(y,m-1,d,12); const tz=-noon.getTimezoneOffset()/60, adj=tz-lng/15;
    const h=[ang(fa,5/24,true), ang(0.833,6/24,true), mid(12/24)+1/60, asr(asrFactor,13/24), ang(0.833,18/24,false)+2/60, ang(ia,18/24,false)];
    const base=new Date(y,m-1,d).getTime();
    return h.map(x=>base+Math.round((x+adj)*60)*60000);
  }
  return {compute};
})();

const PRAYER_NAMES = [['fajr','Fajr','فجر'],['sunrise','Ishraq / Tulu','طلوع'],['dhuhr','Zuhr','ظہر'],['asr','Asr','عصر'],['maghrib','Maghrib','مغرب'],['isha','Isha','عشاء']];
const CITIES = [
  ['Islamabad',33.6844,73.0479],['Rawalpindi',33.5651,73.0169],['Lahore',31.5204,74.3587],['Karachi',24.8607,67.0011],['Peshawar',34.0151,71.5249],
  ['Quetta',30.1798,66.9750],['Multan',30.1575,71.5249],['Faisalabad',31.4504,73.1350],['Gujranwala',32.1877,74.1945],['Sialkot',32.4945,74.5229],
  ['Hyderabad',25.3960,68.3578],['Sukkur',27.7052,68.8574],['Bahawalpur',29.3956,71.6836],['Sargodha',32.0836,72.6711],['Abbottabad',34.1688,73.2215],
  ['Mardan',34.1986,72.0404],['Muzaffarabad',34.3700,73.4711],['Mirpur AJK',33.1484,73.7517],['Gujrat',32.5739,74.0789],['Jhelum',32.9425,73.7257],
  ['Attock',33.7660,72.3609],['Chakwal',32.9328,72.8630],['Sahiwal',30.6682,73.1114],['Sheikhupura',31.7131,73.9783],['Rahim Yar Khan',28.4202,70.2952],
  ['Dera Ghazi Khan',30.0459,70.6403],['Dera Ismail Khan',31.8314,70.9019],['Swat (Mingora)',34.7717,72.3600],['Gilgit',35.9208,74.3080],['Gwadar',25.1264,62.3225],
  ['Kohat',33.5869,71.4429],['Bannu',32.9889,70.6056],['Okara',30.8138,73.4534],['Kasur',31.1187,74.4508],['Jhang',31.2681,72.3181],
  ['Makkah',21.4225,39.8262],['Madinah',24.4672,39.6111],['Riyadh',24.7136,46.6753],['Jeddah',21.4858,39.1925],['Dubai',25.2048,55.2708],
  ['Abu Dhabi',24.4539,54.3773],['Doha',25.2854,51.5310],['Kuwait',29.3759,47.9774],['Muscat',23.5880,58.3829],['London',51.5074,-0.1278],
  ['Birmingham',52.4862,-1.8904],['New York',40.7128,-74.0060],['Toronto',43.6532,-79.3832],['Delhi',28.6139,77.2090],['Dhaka',23.8103,90.4125]
];

function ensureLocation(){
  if(S.lat==null){ // pehli dafa: Pakistan time zone ho to Islamabad, warna Makkah — user baad mein badal sakta hai
    const pk = -new Date().getTimezoneOffset()===300;
    const c = pk ? CITIES[0] : CITIES[35];
    S.lat=c[1]; S.lng=c[2]; S.city=c[0]+' (andaza — apna shehar chunein)'; save();
  }
}
function todayTimes(d=new Date()){ return PT.compute(d, S.lat, S.lng, S.asr); }
const dkey = d => d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const t12 = ms => new Date(ms).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'});
function nextPrayer(){
  const now=Date.now();
  for(let dd=0; dd<2; dd++){
    const d=new Date(); d.setDate(d.getDate()+dd);
    const t=todayTimes(d);
    for(const i of [0,2,3,4,5]) if(t[i]>now){
      const fri = d.getDay()===5 && i===2;
      return {i, at:t[i], name: fri ? "Jumu'ah" : PRAYER_NAMES[i][1], ur: fri ? 'جمعہ' : PRAYER_NAMES[i][2]};
    }
  }
  return null;
}
function cdText(ms){ const s=Math.max(0,Math.floor(ms/1000)); return pad(Math.floor(s/3600))+':'+pad(Math.floor(s%3600/60))+':'+pad(s%60); }

function renderNamaz(){
  ensureLocation();
  const now=new Date(), t=todayTimes(now), np=nextPrayer(), key=dkey(now);
  $('#pzDate').textContent = now.toLocaleDateString([], {weekday:'long', day:'numeric', month:'long'});
  $('#pzCity').textContent = '📍 '+(S.city||'—');
  if(np){ $('#pzNext').textContent = `Agli namaz: ${np.name} — ${t12(np.at)}`; }
  $('#pzList').innerHTML = '<h3>🕰️ Aaj ke auqaat</h3>' + PRAYER_NAMES.map(([k,n,u],i)=>{
    const isNext = np && np.i===i && new Date(np.at).getDate()===now.getDate();
    const past = t[i] < Date.now() && !isNext;
    const done = !!S.prayed[key+'-'+k];
    const nm = (now.getDay()===5 && k==='dhuhr') ? "Jumu'ah" : n;
    return `<div class="prow ${isNext?'next':''} ${past?'past':''}"><div><span class="pn">${nm}</span><span class="pu">${u}</span></div>
      <div style="display:flex;align-items:center"><span class="pt">${t12(t[i])}</span>${k==='sunrise'?'<span style="width:44px"></span>':`<button class="pcheck ${done?'on':''}" data-k="${k}">${done?'✓':''}</button>`}</div></div>`;
  }).join('') + `<p class="muted tiny">Hisaab: University of Islamic Sciences Karachi (Fajr/Isha 18°), Asr ${S.asr===2?'Hanafi':"Shafi'i"}. Apni masjid ke auqaat se 1-3 minute ka farq mumkin hai.</p>`;
  $$('#pzList .pcheck').forEach(b=>b.onclick=()=>{
    const k=key+'-'+b.dataset.k; if(S.prayed[k]) delete S.prayed[k]; else { S.prayed[k]=true; vib(20); toast('MashaAllah! Allah qubool farmaye 🤲'); if(Alarm) Alarm.markPrayed({key:k}).catch(()=>{}); }
    const ks=Object.keys(S.prayed); if(ks.length>60) ks.slice(0,ks.length-60).forEach(x=>delete S.prayed[x]);
    save(); renderNamaz(); renderWeek(); });
  $$('[data-asr]').forEach(b=>b.classList.toggle('on', +b.dataset.asr===S.asr));
  $('#optPrayer').checked = S.prayerOn;
  renderWeek();
}
function renderWeek(){
  const days=['Itw','Peer','Mngl','Budh','Jmrt','Juma','Hfta'], out=[];
  for(let k=6;k>=0;k--){ const d=new Date(); d.setDate(d.getDate()-k); const key=dkey(d);
    const n=['fajr','dhuhr','asr','maghrib','isha'].filter(p=>S.prayed[key+'-'+p]).length;
    out.push(`<div><b>${n}/5</b>${days[d.getDay()]}</div>`); }
  $('#pzWeek').innerHTML = out.join('');
}
function tickPrayer(){
  if(S.lat==null) return;
  const np=nextPrayer(); if(!np) return;
  const cd=cdText(np.at-Date.now());
  $('#hpName').textContent = np.name; $('#hpTime').textContent = ' '+t12(np.at); $('#hpCd').textContent = cd;
  if($('#namaz').classList.contains('active')){ $('#pzCd').textContent = cd; if(np.at-Date.now()<1000) renderNamaz(); }
}
$('#optPrayer').onchange = e => { S.prayerOn=e.target.checked; save(); syncNative(); toast(S.prayerOn?'Namaz yaad-dihani ON 🕌':'Namaz yaad-dihani band'); };
$$('[data-asr]').forEach(b=>b.onclick=()=>{ S.asr=+b.dataset.asr; save(); syncNative(); renderNamaz(); });
$('#testPrayer').onclick = async () => { if(Alarm){ try{ await Alarm.testPrayer(); toast('Namaz notification bhej di 🔔'); }catch(e){ toast('Pehle notifications allow karein'); } } else toast('Yeh Android app mein chalta hai'); };
$('#pzLocate').onclick = () => {
  if(!navigator.geolocation) return toast('Location nahin mil saki — shehar chunein');
  toast('📍 Location dhoond rahe hain…');
  navigator.geolocation.getCurrentPosition(p=>{
    S.lat=+p.coords.latitude.toFixed(4); S.lng=+p.coords.longitude.toFixed(4); S.city=`Meri location (${S.lat}, ${S.lng})`;
    let best=null,bd=1e9; for(const c of CITIES){ const d=Math.hypot(c[1]-S.lat,c[2]-S.lng); if(d<bd){bd=d;best=c;} }
    if(best && bd<0.6) S.city=best[0]+' (GPS)';
    save(); syncNative(); renderNamaz(); toast('Location set ho gayi ✅');
  }, ()=>toast('Location ki ijazat nahin mili — shehar chunein'), {enableHighAccuracy:false, timeout:15000, maximumAge:600000});
};
function openCity(){ $('#cityPick').classList.remove('hidden'); $('#citySearch').value=''; renderCities(''); }
function renderCities(q){
  $('#cityList').innerHTML = CITIES.filter(c=>c[0].toLowerCase().includes(q.toLowerCase())).map(c=>`<button data-c="${c[0]}">📍 ${c[0]}</button>`).join('');
  $$('#cityList button').forEach(b=>b.onclick=()=>{ const c=CITIES.find(x=>x[0]===b.dataset.c); S.lat=c[1]; S.lng=c[2]; S.city=c[0]; save(); syncNative(); renderNamaz(); $('#cityPick').classList.add('hidden'); toast(`${c[0]} ke auqaat set ✅`); });
}
$('#pzCityBtn').onclick = openCity;
$('#citySearch').oninput = e => renderCities(e.target.value);
$('#cityClose').onclick = () => $('#cityPick').classList.add('hidden');

/* ------------------------------------------------------------------ Seekhein */
let LEARN = [], FAQ = [];
async function loadLearn(){
  try{ LEARN = await (await fetch('learn.json')).json(); }catch(e){ LEARN=[]; }
  try{ FAQ = await (await fetch('faq.json')).json(); }catch(e){ FAQ=[]; }
  $('#learnGrid').innerHTML = LEARN.map((s,i)=>`<button class="lcard" style="animation-delay:${i*0.04}s" data-learn="${s.id}"><i>${s.emoji}</i><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></button>`).join('');
  $('#askSuggest').innerHTML = FAQ.slice(0,6).map((f,i)=>`<button class="chip" data-faq="${i}">${esc(f.q.length>38?f.q.slice(0,36)+'…':f.q)}</button>`).join('');
}
document.addEventListener('click', e => {
  const l=e.target.closest('[data-learn]'); if(l) openLearn(l.dataset.learn);
  const f=e.target.closest('[data-faq]'); if(f){ const q=FAQ[+f.dataset.faq]; $('#askInput').value=q.q; ask(); }
});
function openLearn(id){
  const s = LEARN.find(x=>x.id===id); if(!s) return;
  $('#lrTitle').textContent = s.emoji+' '+s.title;
  $('#lrBody').style.fontSize = (S.lfont||1)+'rem';
  $('#lrBody').innerHTML = `<div class="r-emoji">${s.emoji}</div><h2 class="r-title" style="font-family:inherit;font-size:1.4rem">${esc(s.title)}</h2><p class="muted small center">${esc(s.sub)}</p>`
    + (s.note?`<div class="lnote">ℹ️ ${esc(s.note)}</div>`:'')
    + s.items.map((it,k)=>`<div class="litem">${it.ar?`<button class="chip say" data-say="${k}">🔊</button>`:''}<h4>${esc(it.h)}</h4>
      ${it.ar?`<p class="arabic">${esc(it.ar)}</p>`:''}${it.ro?`<p class="ro">${esc(it.ro)}</p>`:''}${it.ur?`<p class="ur">${esc(it.ur)}</p>`:''}${it.ref?`<p class="ref">📚 ${esc(it.ref)}</p>`:''}</div>`).join('');
  $$('#lrBody [data-say]').forEach(b=>b.onclick=()=>sayArabic(s.items[+b.dataset.say].ar, b));
  $('#learnReader').classList.remove('hidden'); $('#lrBody').scrollTop=0;
}
async function sayArabic(text, btn){
  btn.textContent='⏹'; const reset=()=>btn.textContent='🔊';
  try{
    if(TTS){ await TTS.stop().catch(()=>{}); await TTS.speak({text, lang:'ar-SA', rate:0.8}); }
    else if('speechSynthesis' in window){ speechSynthesis.cancel(); await new Promise(r=>{ const u=new SpeechSynthesisUtterance(text); u.lang='ar-SA'; u.rate=0.8; u.onend=r; u.onerror=r; speechSynthesis.speak(u); }); }
  }catch(e){ toast('Arabic awaaz ke liye: Settings → Text-to-speech → Google → Arabic install karein'); }
  reset();
}
$('#lrClose').onclick = () => { try{ TTS && TTS.stop(); }catch(e){} $('#learnReader').classList.add('hidden'); };
$('#lrFont').onclick = () => { S.lfont = (S.lfont||1)>=1.4 ? 0.9 : +((S.lfont||1)+0.15).toFixed(2); save(); $('#lrBody').style.fontSize=S.lfont+'rem'; };

/* ------------------------------------------------------------------ Sawal-Jawab */
const norm = t => t.toLowerCase().replace(/[^a-z0-9؀-ۿ ]/g,' ').split(/\s+/).filter(w=>w.length>2);
function searchLocal(q){
  const qw = norm(q); if(!qw.length) return [];
  const score = txt => { const w=norm(txt); let s=0; for(const x of qw) if(w.some(y=>y.startsWith(x)||x.startsWith(y))) s++; return s; };
  const res = FAQ.map(f=>({type:'faq', q:f.q, a:f.a, ref:f.ref, s: score(f.q+' '+f.k)*2 + score(f.a)*0.5}));
  for(const sec of LEARN) for(const it of sec.items) res.push({type:'learn', q:`${sec.emoji} ${sec.title} — ${it.h}`, a:(it.ro?it.ro+'\n':'')+(it.ur||''), ar:it.ar, ref:it.ref, s: score(it.h+' '+sec.title)*1.5+score(it.ur||'')*0.4});
  return res.filter(r=>r.s>=1).sort((a,b)=>b.s-a.s).slice(0,3);
}
async function ask(){
  const q = $('#askInput').value.trim(); if(!q) return;
  const out = $('#askOut'); const local = searchLocal(q);
  out.innerHTML = local.map(r=>`<div class="card ans fade"><div class="q">📗 ${esc(r.q)}</div>${r.ar?`<p class="arabic">${esc(r.ar)}</p>`:''}<div class="a">${esc(r.a)}</div>${r.ref?`<div class="ref">📚 ${esc(r.ref)}</div>`:''}</div>`).join('');
  if(S.geminiKey){
    const box=document.createElement('div'); box.className='card ans ai fade'; box.innerHTML='<div class="q">🤖 AI jawab</div><div class="a typing">Soch raha hai…</div>'; out.prepend(box);
    try{ const a = await askAI(q); box.querySelector('.a').classList.remove('typing'); box.querySelector('.a').textContent = a;
      box.insertAdjacentHTML('beforeend','<div class="ref">⚠️ AI ka jawab hai — zaroori masail mein mustanad aalim se tasdeeq karein.</div>'); }
    catch(e){ box.querySelector('.a').classList.remove('typing'); box.querySelector('.a').textContent = 'AI se jawab nahin mil saka: '+(e.message||e)+'\n(Internet check karein ya API key dobara daalein.)'; }
  } else if(!local.length){
    out.innerHTML = `<div class="card ans fade"><div class="q">🔍 Mustanad jawabat mein yeh sawal nahin mila</div><div class="a">Har qism ke sawal ka jawab lene ke liye neeche AI ON kijiye (free Gemini key), ya Seekhein tab dekhiye. Masail ke liye apne qareebi mustanad aalim se bhi rujoo karein.</div></div>`;
  }
}
const AI_SYSTEM = `Tum "Bachao" app ke Islamic madadgaar ho. Har jawab Roman Urdu mein do (agar user English ya Urdu script mein poochhe to usi zubaan mein).
Usool:
- Sirf Quran aur sahih/hasan ahadees par jawab do aur har daleel ka hawala do (Surah:Ayat, ya kitab ka naam jaise Sahih Bukhari).
- Kabhi koi hadees ya hawala ghadh kar mat do. Yaqeen na ho to saaf kaho ke "mujhe pakka hawala yaad nahin".
- Fiqhi masail mein bata do ke Pakistan mein aam taur par Hanafi fiqh hai, aur agar maslak mein ikhtilaf hai to mukhtasar batao.
- Fatwa wale ya nazuk masail (talaq, wirasat, waghera) mein aakhir mein mustanad aalim/mufti se rujoo ka mashwara do.
- Gunah se bachne ke sawal mein narmi, umeed aur amli tareeqe do; sharmindagi mat dilao.
- Agar koi shakhs khudkushi, khud ko nuqsan ya shadeed pareshani ki baat kare to hamdardi se jawab do aur use foran kisi qareebi insaan ya mahir doctor se baat karne ko kaho.
- Jawab mukhtasar aur saaf rakho (200 alfaaz tak), zarurat ho to points mein.`;
async function askAI(q){
  const models=['gemini-flash-latest','gemini-2.5-flash','gemini-2.0-flash'];
  let lastErr='';
  for(const m of models){
    try{
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(S.geminiKey)}`, {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({systemInstruction:{parts:[{text:AI_SYSTEM}]}, contents:[{role:'user', parts:[{text:q}]}], generationConfig:{temperature:0.4, maxOutputTokens:1200}})});
      const j = await r.json();
      if(!r.ok){ lastErr=(j.error&&j.error.message)||('HTTP '+r.status); if(r.status===404) continue; throw new Error(lastErr); }
      const txt = (j.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();
      if(txt) return txt.replace(/\*\*/g,'');
      lastErr='Khaali jawab';
    }catch(e){ lastErr=e.message||String(e); if(!/404|not found/i.test(lastErr)) break; }
  }
  throw new Error(lastErr);
}
$('#askBtn').onclick = ask;
$('#askInput').addEventListener('keydown', e=>{ if(e.key==='Enter') ask(); });
$('#aiSave').onclick = () => { S.geminiKey = $('#aiKey').value.trim(); save(); renderAI(); toast(S.geminiKey?'AI ON ho gaya 🤖':'AI band'); };
function renderAI(){ $('#aiKey').value = S.geminiKey ? S.geminiKey.slice(0,6)+'…'+S.geminiKey.slice(-4) : ''; $('#aiStatus').textContent = S.geminiKey ? '✅ AI ON hai' : 'AI band hai — sirf mustanad offline jawabat'; }
$('#aiKey').addEventListener('focus', e=>{ if(S.geminiKey && e.target.value.includes('…')) e.target.value=''; });

/* ------------------------------------------------------------------ Aur menu, share, deep links */
$('#moreMusic').onclick = () => openMusic();
$('#moreShare').onclick = async () => {
  const text = '🌙 Bachao — gunah se bachne aur deen seekhne ki free app: namaz yaad-dihani, waqiat awaaz ke saath, duaen, Durood aur bohat kuch.\nDownload: https://github.com/nu1346396-gif/BACHAO/releases/latest/download/Bachao.apk';
  try{ if(navigator.share) await navigator.share({title:'Bachao App', text}); else { await navigator.clipboard.writeText(text); toast('Link copy ho gaya — WhatsApp par bhej dein 📤'); } }catch(e){}
};
window.bachaoOpen = function(t){
  $$('.overlay').forEach(o=>{ if(o.id!=='sos') o.classList.add('hidden'); });
  if(t==='sos') showSOS('start');
  else if(t==='story'){ if(STORIES.length) openStory(Math.floor(Math.random()*STORIES.length), true); else go('stories'); }
  else if(t==='namaz'){ go('namaz'); setTimeout(()=>openLearn('namaz'), 400); }
};

/* tab hooks */
const _go = go;
go = function(page){
  _go(page);
  const tabOf = {remind:'more', daily:'more', progress:'more', ask:'more'};
  if(tabOf[page]) $$('.tabs button').forEach(x=>x.classList.toggle('on', x.dataset.page===tabOf[page]));
  if(page==='namaz') renderNamaz();
  if(page==='ask') renderAI();
};

/* init */
ensureLocation();
loadLearn();
renderNamaz();
tickPrayer(); setInterval(tickPrayer, 1000);
if(NATIVE && Alarm){ Alarm.getLaunchTarget().then(r=>{ if(r && r.open) setTimeout(()=>bachaoOpen(r.open), 600); }).catch(()=>{}); syncNative(); }
