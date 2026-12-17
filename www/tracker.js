/* Siraaj — 📊 Ibadat Tracker: 5 namaz, roza (Sehri/Iftar timer), Quran, azkar, tahajjud, sadqa
   Streak, 30 din ka naqsha, hafte ka chart, badges. Data sirf phone mein (S.ib). */
'use strict';
const IB_KEYS = [['fajr','Fajr','فجر'],['dhuhr','Zuhr','ظہر'],['asr','Asr','عصر'],['maghrib','Maghrib','مغرب'],['isha','Isha','عشاء']];
const IB_EXTRA = [
  ['azkarS','🌅','Subah ke azkar'], ['azkarM','🌇','Shaam ke azkar'], ['tahajjud','🌌','Tahajjud'],
  ['sadqa','🤲','Sadqa / neki'], ['nazar','🛡️','Nigah ki hifazat'], ['istighfar','💧','Istighfar 100']
];
const IB_BADGES = [
  ['n7','🕌','7 din poori namaz', s=>s.namazStreak>=7], ['n30','🏆','30 din poori namaz', s=>s.namazStreak>=30],
  ['f40','🌅','40 Fajr', s=>s.fajrTotal>=40], ['r3','🌙','3 roze', s=>s.rozaTotal>=3], ['r30','⭐','30 roze', s=>s.rozaTotal>=30],
  ['q100','📖','100 safhe Quran', s=>s.quranTotal>=100], ['q604','👑','Poora Quran (604 safhe)', s=>s.quranTotal>=604],
  ['t10','🌌','10 Tahajjud', s=>s.tahTotal>=10], ['p100','💯','100 kaamil din', s=>s.perfectDays>=100]
];
const ibDay = (d=new Date()) => dkey(d);
function ibGet(k){ S.ib = S.ib || {}; return S.ib[k] = S.ib[k] || {}; }
function ibNamazCount(k){ return IB_KEYS.filter(([p])=>S.prayed && S.prayed[k+'-'+p]).length; }
function ibSnap(k){ const r = ibGet(k); r.n = ibNamazCount(k); r.f = !!(S.prayed && S.prayed[k+'-fajr']); }
function ibScore(k){ const r = (S.ib||{})[k] || {}; const n = r.n || 0; return n + (r.roza?1:0) + ((r.q||0)>0?1:0) + IB_EXTRA.filter(([x])=>r[x]).length*0.5; }
function ibStats(){
  const st = {namazStreak:0, fajrTotal:0, rozaTotal:0, quranTotal:0, tahTotal:0, perfectDays:0};
  Object.values(S.ib||{}).forEach(r=>{ if(r.f) st.fajrTotal++; if(r.roza) st.rozaTotal++; st.quranTotal += +r.q||0; if(r.tahajjud) st.tahTotal++; if((r.n||0)===5) st.perfectDays++; });
  for(let i=0;i<400;i++){ const k = ibDay(addDays(new Date(), -i)); const n = ((S.ib||{})[k]||{}).n || 0; if(n===5) st.namazStreak++; else if(i>0) break; }
  return st;
}

let ibTimer = null;
function openTracker(){
  const k = ibDay(); ibSnap(k); save();
  const r = ibGet(k), st = ibStats();
  // Sehri / Iftar
  let sehri = '', iftar = '';
  try{ if(S.lat!=null){ const t = todayTimes(new Date()); sehri = t[0]; iftar = t[4]; } }catch(e){}
  // 30 din
  const cells = []; for(let i=29;i>=0;i--){ const d=addDays(new Date(),-i), kk=ibDay(d), sc=ibScore(kk); cells.push(`<i class="hm l${Math.min(4,Math.ceil(sc/2))}" title="${kk}">${d.getDate()}</i>`); }
  // 7 din chart
  const wk = []; for(let i=6;i>=0;i--){ const d=addDays(new Date(),-i), kk=ibDay(d), rr=(S.ib||{})[kk]||{}; wk.push({d:['Itw','Peer','Mngl','Budh','Jmrt','Juma','Hfta'][d.getDay()], n: kk===k ? r.n : (rr.n||0), q: +rr.q||0}); }
  const badges = IB_BADGES.map(([id,e,l,f])=>`<div class="ib-badge ${f(st)?'on':''}"><i>${e}</i><small>${T(l)}</small></div>`).join('');
  FX.open(T('📊 Ibadat Tracker'), `
    <div class="ib-hero">
      <div class="ib-ring" style="--p:${Math.round(r.n/5*100)}"><b>${r.n}/5</b><small>${T('namaz')}</small></div>
      <div class="ib-hs"><div><b>🔥 ${st.namazStreak}</b><small>${T('din ki streak')}</small></div><div><b>🌅 ${st.fajrTotal}</b><small>Fajr</small></div><div><b>📖 ${st.quranTotal}</b><small>${T('safhe')}</small></div><div><b>🌙 ${st.rozaTotal}</b><small>${T('roze')}</small></div></div>
    </div>
    <div class="card"><h3>🕌 ${T('Aaj ki namazein')}</h3><div class="ib-namaz">${IB_KEYS.map(([p,n,u])=>`<button class="ib-p ${S.prayed&&S.prayed[k+'-'+p]?'on':''}" data-ibp="${p}"><i>${S.prayed&&S.prayed[k+'-'+p]?'✅':'○'}</i><b>${n}</b><small class="no-tr">${u}</small></button>`).join('')}</div></div>
    <div class="card ib-roza"><h3>🌙 ${T('Roza')}</h3>
      <div class="chips">${[['','Nahin'],['farz','Farz roza'],['nafl','Nafl roza'],['qaza','Qaza roza']].map(([v,l])=>`<button class="chip ${(r.roza||'')===v?'on':''}" data-ibr="${v}">${T(l)}</button>`).join('')}</div>
      ${sehri ? `<div class="ib-times"><div><small>🍽️ ${T('Sehri khatam')}</small><b>${t12(sehri)}</b><em id="ibSehri"></em></div><div><small>🌇 ${T('Iftar')}</small><b>${t12(iftar)}</b><em id="ibIftar"></em></div></div>
        <p class="tiny muted">${T('Iftar ki dua')}: <span class="arabic" style="font-size:1rem">اللَّهُمَّ إِنِّي لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ</span></p>` : `<p class="tiny muted">${T('Sehri/Iftar ka waqt dekhne ke liye Namaz tab mein apna shehar chunein.')}</p>`}
    </div>
    <div class="card"><h3>📖 ${T('Quran — aaj kitne safhe?')}</h3><div class="ib-q"><button class="chip" data-ibq="-1">−</button><b id="ibQ">${+r.q||0}</b><button class="chip" data-ibq="1">+</button><button class="chip" data-ibq="5">+5</button><button class="chip" data-ibq="20">+1 ${T('para')}</button></div></div>
    <div class="card"><h3>✨ ${T('Aur nekiyan')}</h3><div class="ib-extra">${IB_EXTRA.map(([x,e,l])=>`<button class="ib-x ${r[x]?'on':''}" data-ibx="${x}"><i>${e}</i><span>${T(l)}</span></button>`).join('')}</div></div>
    <div class="card"><h3>📈 ${T('Pichhle 7 din')}</h3><div class="ib-chart">${wk.map(w=>`<div><i style="height:${w.n/5*100}%"></i><b>${w.n}</b><small>${w.d}</small></div>`).join('')}</div></div>
    <div class="card"><h3>🗓️ ${T('30 din ka naqsha')}</h3><div class="ib-hm">${cells.join('')}</div><p class="tiny muted">${T('Jitna gehra rang, utni zyada ibadat.')}</p></div>
    <div class="card"><h3>🏅 ${T('Badges')}</h3><div class="ib-badges">${badges}</div></div>
    <div class="row center"><button class="chip" id="ibShare">📤 ${T('Apni progress share karein')}</button></div>`, b=>{
    const re = () => { save(); openTracker(); };
    b.querySelectorAll('[data-ibp]').forEach(x=>x.onclick=()=>{ const kk=k+'-'+x.dataset.ibp; S.prayed=S.prayed||{}; if(S.prayed[kk]) delete S.prayed[kk]; else { S.prayed[kk]=true; vib(20); if(typeof Alarm!=='undefined' && Alarm) Alarm.markPrayed({key:kk}).catch(()=>{}); }
      ibSnap(k); if(ibGet(k).n===5){ confetti(); toast(T('MashaAllah! Aaj ki paanchon namazein mukammal 🌟')); } re(); try{ renderNamaz(); }catch(e){} });
    b.querySelectorAll('[data-ibr]').forEach(x=>x.onclick=()=>{ ibGet(k).roza = x.dataset.ibr || ''; if(x.dataset.ibr) toast(T('Allah aap ka roza qubool farmaye 🤲')); re(); });
    b.querySelectorAll('[data-ibq]').forEach(x=>x.onclick=()=>{ const rr=ibGet(k); rr.q = Math.max(0, (+rr.q||0) + (+x.dataset.ibq)); vib(10); re(); });
    b.querySelectorAll('[data-ibx]').forEach(x=>x.onclick=()=>{ const rr=ibGet(k); rr[x.dataset.ibx] = !rr[x.dataset.ibx]; vib(10); re(); });
    b.querySelector('#ibShare').onclick = () => shareText(`📊 ${T('Meri ibadat — Siraaj app')}\n🔥 ${st.namazStreak} ${T('din ki namaz streak')}\n🌅 ${st.fajrTotal} Fajr\n📖 ${st.quranTotal} ${T('safhe Quran')}\n🌙 ${st.rozaTotal} ${T('roze')}\n\n${T('Aap bhi shuru karein')} 🤲`);
    clearInterval(ibTimer);
    if(sehri){ const tick=()=>{ const a=document.getElementById('ibSehri'), c=document.getElementById('ibIftar'); if(!a){ clearInterval(ibTimer); return; } const now=Date.now();
      a.textContent = sehri>now ? '⏳ '+cdText(sehri-now) : '✓'; c.textContent = iftar>now ? '⏳ '+cdText(iftar-now) : '✓ '+T('Iftar ho gaya'); }; tick(); ibTimer=setInterval(tick,1000); }
  });
}
// namaz page/streak ke saath har din ka record mehfooz
setInterval(()=>{ try{ ibSnap(ibDay()); }catch(e){} }, 60000);
try{ FXN.tracker = openTracker; LIB_CATS.splice(0, 0, {id:'tracker', e:'📊', t:'Ibadat Tracker', s:'Namaz, roza, Quran, badges', fn:'tracker'}); renderLib(); }catch(e){}
