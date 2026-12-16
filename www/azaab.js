/* Siraaj — Gunah ka Anjaam • Nekiyon ka Sawab • Jannat • Jahannam • Aakhirat
   Animated "video" player + AI awaaz (Urdu/English/Arabic) + sukoon ki background awaaz.
   Mazmoon: content/azaab.json — Admin "🔥 Gunah/Azaab" tab se mukammal control (remote config: azaab). */
'use strict';
let AZ = null;
const AZ_SECTIONS = [
  ['gunah',   '🔥', 'Gunah aur Azaab'],
  ['neki',    '🌟', 'Nekiyan aur Sawab'],
  ['jannat',  '🌴', 'Jannat ke Manazir'],
  ['jahannam','🌋', 'Jahannam ke Manazir'],
  ['qayamat', '⏳', 'Qabr aur Qayamat']
];
const VOICE = {ur:'ur-PK-AsadNeural', en:'en-US-AndrewNeural', ar:'ar-SA-HamedNeural'};
const VOICE_BASE = ['https://raw.githubusercontent.com/nu1346396-gif/BACHAO/voices/v/', 'https://cdn.jsdelivr.net/gh/nu1346396-gif/BACHAO@voices/v/'];

window.loadAZdefault = async () => { try{ return await (await fetch('content/azaab.json')).json(); }catch(e){ return {gunah:[], neki:[]}; } };
async function loadAZ(){
  const r = window.REMOTE && window.REMOTE.azaab;
  const def = (AZ && AZ._def) ? AZ._def : await loadAZdefault();
  // Admin ka mazmoon jis section mein ho wohi chalega; baaqi sections app ke apne
  AZ = {_def:def};
  AZ_SECTIONS.forEach(([k]) => { AZ[k] = (r && Array.isArray(r[k]) && r[k].length) ? r[k] : (def[k] || []); });
  return AZ;
}

/* ---------- zubaan ---------- */
let azLang = null;
const azL = () => azLang || (typeof LANG !== 'undefined' ? LANG : 'ro');
const tx = v => !v ? '' : (typeof v === 'string' ? v : (v[azL()] || v.ro || v.en || v.ur || ''));
const lx = v => !v ? [] : (Array.isArray(v) ? v : (v[azL()] || v.ro || v.en || []));
const vLang = () => azL()==='en' ? 'en' : 'ur';                      // Roman Urdu ki awaaz bhi Urdu mein
const vtx = v => !v ? '' : (typeof v === 'string' ? '' : (v[vLang()] || ''));
const vlx = v => !v ? [] : (Array.isArray(v) ? [] : (v[vLang()] || []));

/* ---------- Shield ki block screen ke liye mazmoon + admin ke alfaaz native ko ---------- */
async function syncShieldContent(){
  if(typeof Alarm === 'undefined' || !Alarm || !Alarm.shieldConfig) return;
  await loadAZ();
  const L0 = (typeof LANG !== 'undefined' ? LANG : 'ro');
  const pick = v => !v ? '' : (typeof v==='string' ? v : (v[L0] || v.ro || ''));
  const pickL = v => !v ? [] : (Array.isArray(v) ? v : (v[L0] || v.ro || []));
  const content = (AZ.gunah||[]).filter(g=>!g.off).map(g=>({e:g.e||'', t:pick(g.t), az:pick(g.azaab), ref:g.azRef||'', bachao:pickL(g.bachao).slice(0,5)}));
  const opts = {content};
  const w = window.REMOTE && window.REMOTE.shield && window.REMOTE.shield.words;
  if(Array.isArray(w)) opts.adminWords = w;
  try{ await Alarm.shieldConfig(opts); }catch(e){}
}
const _applyRemoteAZ = applyRemote;
applyRemote = function(cfg){ _applyRemoteAZ(cfg); setTimeout(syncShieldContent, 300); };
setTimeout(syncShieldContent, 1500);

/* ---------- Fehrist ---------- */
async function openAzaab(tab){
  await loadAZ();
  tab = tab || 'gunah';
  const list = (AZ[tab]||[]).filter(x=>!x.off);
  const sec = AZ_SECTIONS.find(s=>s[0]===tab);
  FX.open(T('🎬 Aakhirat ka Safar'), `
    <div class="az-tabs">${AZ_SECTIONS.map(([k,e,t])=>`<button class="az-tab ${tab===k?'on':''} t-${k}" data-azt="${k}"><i>${e}</i><span>${T(t)}</span></button>`).join('')}</div>
    <div class="az-langs">${['ro','ur','en'].map(l=>`<button class="chip ${azL()===l?'on':''}" data-azl="${l}">${{ro:'Roman Urdu',ur:'اردو',en:'English'}[l]}</button>`).join('')}</div>
    <button class="az-playall t-${tab}" id="azAll"><span class="pa-ic">▶</span><span><b>${T('Sab chalayein')} — ${sec?sec[1]+' '+T(sec[2]):''}</b><small>${list.length} ${T('animated videos • AI awaaz ke saath')}</small></span></button>
    <div class="azgrid">${list.map((g,i)=>`<button class="azcard ${tab}" data-azi="${i}" style="animation-delay:${i*0.04}s"><i>${esc(g.e||'•')}</i><b class="no-tr ${azL()==='ur'?'urdu':''}">${esc(tx(g.t))}</b><small>${esc(g.azRef||g.arRef||g.ref||'')}</small><em>▶</em></button>`).join('')}</div>
    <p class="tiny muted center" style="margin-top:12px">${T('Sab hawale Quran aur sahih ahadees se. Allah hum sab ki hifazat farmaye 🤲')}</p>`, b=>{
    b.querySelectorAll('[data-azt]').forEach(x=>x.onclick=()=>openAzaab(x.dataset.azt));
    b.querySelectorAll('[data-azl]').forEach(x=>x.onclick=()=>{ azLang = x.dataset.azl; try{ localStorage.setItem('siraaj_azlang', azLang); }catch(e){} openAzaab(tab); });
    b.querySelectorAll('[data-azi]').forEach(x=>x.onclick=()=>azPlay(list, +x.dataset.azi, tab));
    b.querySelector('#azAll').onclick = () => azPlay(list, 0, tab, true);
  });
}
try{ azLang = localStorage.getItem('siraaj_azlang') || null; }catch(e){}

/* ---------- Manazir (animated scenes) ---------- */
const SCENES = {
  fire: () => `<div class="sc sc-fire">${Array.from({length:16},(_,i)=>`<span style="left:${i*6.5}%;animation-delay:${(i%5)*0.25}s;animation-duration:${1.1+(i%4)*0.3}s"></span>`).join('')}<div class="glow"></div>${emb(18)}</div>`,
  boil: () => `<div class="sc sc-boil"><div class="pot"></div>${Array.from({length:14},(_,i)=>`<em style="left:${30+(i*37)%40}%;animation-delay:${(i%7)*0.3}s"></em>`).join('')}<div class="steam s1"></div><div class="steam s2"></div></div>`,
  grave: () => `<div class="sc sc-grave"><div class="moonlt"></div><div class="ground"></div><div class="hole"><div class="wl"></div><div class="wr"></div></div>${Array.from({length:8},(_,i)=>`<em style="left:${20+i*8}%;animation-delay:${i*0.3}s"></em>`).join('')}</div>`,
  river: () => `<div class="sc sc-river"><div class="wave w1"></div><div class="wave w2"></div><div class="bob">🙆</div><div class="rock">🪨</div></div>`,
  stone: () => `<div class="sc sc-stone"><div class="rock">🪨</div><div class="hit"></div></div>`,
  pain: () => `<div class="sc sc-pain">${[0,1,2].map(i=>`<i style="animation-delay:${i*0.6}s"></i>`).join('')}<b>⚠️</b></div>`,
  dark: () => `<div class="sc sc-dark"><div class="fog f1"></div><div class="fog f2"></div>${Array.from({length:30},(_,i)=>`<s style="left:${(i*53)%100}%;top:${(i*29)%60}%;animation-delay:${(i%9)*0.4}s"></s>`).join('')}<b>👁️</b></div>`,
  chain: () => `<div class="sc sc-chain"><b>⛓️</b><b>⛓️</b><b>🔓</b></div>`,
  scale: () => `<div class="sc sc-scale"><div class="beam"><span>🔥</span><span>✨</span></div><div class="post"></div></div>`,
  light: () => `<div class="sc sc-light"><div class="rays"></div>${Array.from({length:18},(_,i)=>`<em style="left:${(i*37)%100}%;animation-delay:${(i%6)*0.4}s"></em>`).join('')}</div>`,
  garden: () => `<div class="sc sc-garden"><div class="rays"></div><div class="hills"></div><span class="t1">🌳</span><span class="t2">🌴</span><span class="t3">🌳</span><span class="t4">🌸</span><div class="stream"></div><span class="bird">🕊️</span><span class="bird b2">🕊️</span></div>`,
  palace: () => `<div class="sc sc-palace"><div class="rays"></div><div class="pal"><i></i><i></i><i></i><b></b></div>${Array.from({length:14},(_,i)=>`<em style="left:${(i*41)%100}%;animation-delay:${(i%7)*0.35}s"></em>`).join('')}</div>`,
  sun: () => `<div class="sc sc-sun"><div class="sunb"></div><div class="heat"></div><div class="crowd">${'🧍'.repeat(9)}</div></div>`,
  bridge: () => `<div class="sc sc-bridge"><div class="abyss"></div><div class="br"></div><span class="walker">🏃</span><span class="flash">⚡</span></div>`
};
const emb = n => Array.from({length:n},(_,i)=>`<u style="left:${(i*47)%100}%;animation-delay:${(i%9)*0.3}s;animation-duration:${2.5+(i%5)*0.5}s"></u>`).join('');
const scene = k => (SCENES[k] || SCENES.light)();
const AMB = {fire:'aag', boil:'aag', sun:'aag', stone:'hawa', pain:'hawa', dark:'hawa', grave:'hawa', river:'hawa', chain:'hawa', scale:'hawa', bridge:'hawa', light:'samandar', garden:'samandar', palace:'samandar'};

/* ---------- Slides ---------- */
function azSlides(g, tab){
  const S2 = [], ur = azL()==='ur' ? 'urdu' : '';
  const refBox = r => r ? `<div class="az-ref no-tr">— ${esc(r)}</div>` : '';
  const ayah = (ar, tr, ref, label) => ({sc:'dark', cls:'ayah', say:[{l:'ar', t:(ar||'').trim()}, {l:vLang(), t:vtx(tr)}],
    h:`<div class="az-tag">📖 ${T(label||'Allah aur Rasool ﷺ ka farmaan')}</div>${ar?`<div class="arabic az-ar">${esc(ar)}</div>`:''}${tx(tr)?`<p class="az-big no-tr ${ur}">${esc(tx(tr))}</p>`:''}${refBox(ref)}`});
  if(tab==='gunah'){
    S2.push({sc:g.scene, cls:'cover', say:[{l:vLang(), t:vtx(g.t)}, {l:vLang(), t:vtx(g.intro)}], h:`<div class="az-emoji">${esc(g.e||'')}</div><h2 class="no-tr ${ur}">${esc(tx(g.t))}</h2><p class="no-tr ${ur}">${esc(tx(g.intro))}</p>`});
    if(g.ar || tx(g.tr)) S2.push(ayah(g.ar, g.tr, g.arRef));
    S2.push({sc:g.scene, cls:'azaab', say:[{l:vLang(), t:vtx(g.azaab)}], h:`<div class="az-tag red">⚠️ ${T('Is gunah ka azaab')}</div><p class="az-big no-tr ${ur}">${esc(tx(g.azaab))}</p>${refBox(g.azRef)}`});
    const B = lx(g.bachao);
    if(B.length) S2.push({sc:'chain', cls:'bachao', say:vlx(g.bachao).map(t=>({l:vLang(), t})), h:`<div class="az-tag green">✅ ${T('Is se kaise bachein?')}</div><ul class="az-list no-tr ${ur}">${B.map((x,i)=>`<li style="animation-delay:${0.3+i*0.5}s">${esc(x)}</li>`).join('')}</ul>`});
    if(tx(g.sawab)) S2.push({sc:'garden', cls:'sawab', say:[{l:vLang(), t:vtx(g.sawab)}], h:`<div class="az-tag gold">🌟 ${T('Bachne ka inaam')}</div><p class="az-big no-tr ${ur}">${esc(tx(g.sawab))}</p>${refBox(g.sawabRef)}
      <div class="row center"><button class="btn" data-azx="tauba">🤲 ${T('Astaghfirullah — tauba')}</button></div>`});
  } else if(tab==='neki'){
    S2.push({sc:g.scene||'light', cls:'cover', say:[{l:vLang(), t:vtx(g.t)}, {l:'ar', t:(g.ar||'').trim()}], h:`<div class="az-emoji">${esc(g.e||'')}</div><h2 class="no-tr ${ur}">${esc(tx(g.t))}</h2>${g.ar?`<div class="arabic az-ar">${esc(g.ar)}</div>`:''}`});
    S2.push({sc:'garden', cls:'sawab', say:[{l:vLang(), t:vtx(g.sawab)}], h:`<div class="az-tag gold">🌟 ${T('Sawab')}</div><p class="az-big no-tr ${ur}">${esc(tx(g.sawab))}</p>${refBox(g.ref)}`});
    const K = lx(g.kaise);
    if(K.length) S2.push({sc:'light', cls:'bachao', say:vlx(g.kaise).map(t=>({l:vLang(), t})), h:`<div class="az-tag green">✅ ${T('Kaise karein?')}</div><ul class="az-list no-tr ${ur}">${K.map((x,i)=>`<li style="animation-delay:${0.3+i*0.5}s">${esc(x)}</li>`).join('')}</ul>`});
  } else {
    const tag = {jannat:['gold','🌴 '+T('Jannat ka manzar')], jahannam:['red','🔥 '+T('Jahannam ka manzar')], qayamat:['','⏳ '+T('Aakhirat ka manzar')]}[tab] || ['',''];
    S2.push({sc:g.scene, cls:'cover', say:[{l:vLang(), t:vtx(g.t)}], h:`<div class="az-emoji">${esc(g.e||'')}</div><h2 class="no-tr ${ur}">${esc(tx(g.t))}</h2>`});
    if(g.ar || tx(g.tr)) S2.push(ayah(g.ar, g.tr, g.arRef, 'Quran-e-Kareem'));
    S2.push({sc:g.scene, cls:tab==='jahannam'?'azaab':'sawab', say:[{l:vLang(), t:vtx(g.desc)}], h:`<div class="az-tag ${tag[0]}">${tag[1]}</div><p class="az-big no-tr ${ur}">${esc(tx(g.desc))}</p>${refBox(g.ref)}`});
    if(tx(g.sabaq)) S2.push({sc:tab==='jahannam'?'chain':'light', cls:'bachao', say:[{l:vLang(), t:vtx(g.sabaq)}], h:`<div class="az-tag green">💡 ${T('Hamare liye sabaq')}</div><p class="az-big no-tr ${ur}">${esc(tx(g.sabaq))}</p>
      ${tab==='jahannam'?`<div class="row center"><button class="btn" data-azx="tauba">🤲 ${T('Allahumma ajirni minan-naar')}</button></div>`:''}`});
  }
  return S2;
}

/* ---------- Awaaz: AI (neural) → phone ki TTS → browser ---------- */
const AZV = {on: localStorage.getItem('siraaj_azvoice') !== '0', amb: localStorage.getItem('siraaj_azamb') !== '0', a:new Audio(), bg:new Audio(), token:0, bgKey:''};
AZV.bg.loop = true; AZV.bg.volume = 0.22;
async function vHash(voice, text){ return (await sha256h(voice+'|'+text)).slice(0,24); }
function playUrl(a, url){ return new Promise(res=>{ let done=false; const fin=ok=>{ if(done) return; done=true; a.onended=a.onerror=null; res(ok); };
  a.onended=()=>fin(true); a.onerror=()=>fin(false); a.src=url; a.play().then(()=>{}).catch(()=>fin(false)); setTimeout(()=>{ if(a.paused && !done && a.currentTime===0) fin(false); }, 6000); }); }
async function sayOne(part, tok){
  if(!part.t || tok!==AZV.token) return true;
  const voice = VOICE[part.l] || VOICE.ur; const h = await vHash(voice, part.t);
  for(const base of VOICE_BASE){ if(tok!==AZV.token) return true; if(await playUrl(AZV.a, base+h+'.mp3')) return true; }
  if(tok!==AZV.token) return true;
  if(typeof Alarm!=='undefined' && Alarm && Alarm.speak){ try{ const r = await Alarm.speak({text:part.t, lang:part.l}); if(r && r.ok) return true; }catch(e){} }
  if('speechSynthesis' in window){ return await new Promise(res=>{ try{ const u=new SpeechSynthesisUtterance(part.t); u.lang={ur:'ur-PK',en:'en-US',ar:'ar-SA'}[part.l]||'ur-PK'; u.rate=.95; u.onend=()=>res(true); u.onerror=()=>res(false); speechSynthesis.speak(u); }catch(e){ res(false); } }); }
  return false;
}
function stopVoice(){ AZV.token++; try{ AZV.a.pause(); }catch(e){} try{ speechSynthesis.cancel(); }catch(e){} try{ Alarm && Alarm.stopSpeak && Alarm.stopSpeak(); }catch(e){} }
function setAmb(sc){
  const k = AMB[sc] || 'hawa';
  if(!AZV.amb){ AZV.bg.pause(); return; }
  if(AZV.bgKey !== k){ AZV.bgKey = k; AZV.bg.src = 'audio/'+k+'.mp3'; }
  AZV.bg.volume = k==='aag' ? 0.3 : 0.22; AZV.bg.play().catch(()=>{});
}

/* ---------- Player ---------- */
let AZP = null;
function azPlay(list, idx, tab, chain){
  FX.close();
  try{ if(typeof BG!=='undefined' && !BG.paused){ BG.pause(); AZV.resumeBG = true; } }catch(e){}
  let el = document.getElementById('azPlayer');
  if(!el){ el = document.createElement('div'); el.id='azPlayer'; document.body.appendChild(el); }
  const g = list[idx]; if(!g) return azClose();
  const slides = azSlides(g, tab);
  AZP = {list, idx, tab, chain, slides, i:0, t:null, paused:false};
  el.className = 'azp '+tab;
  el.innerHTML = `<div class="azp-bars">${slides.map(()=>'<i><b></b></i>').join('')}</div>
    <div class="azp-top"><span class="azp-count">${idx+1}/${list.length}</span>
      <button class="azp-b" id="azV" title="AI awaaz">${AZV.on?'🔊':'🔇'}</button><button class="azp-b" id="azM" title="Background awaaz">${AZV.amb?'🎵':'🔕'}</button>
      <button class="azp-b" id="azLg">${{ro:'RO',ur:'اردو',en:'EN'}[azL()]}</button><button class="azp-b azp-x" aria-label="close">✕</button></div>
    <div class="azp-stage"></div>
    <div class="azp-nav"><button class="azp-prev">‹</button><button class="azp-pp" id="azPP">❚❚</button><button class="azp-next">›</button></div>`;
  el.querySelector('.azp-x').onclick = azClose;
  el.querySelector('.azp-prev').onclick = e => { e.stopPropagation(); azGo(-1); };
  el.querySelector('.azp-next').onclick = e => { e.stopPropagation(); azGo(1); };
  el.querySelector('#azPP').onclick = e => { e.stopPropagation(); AZP.paused = !AZP.paused; el.classList.toggle('paused', AZP.paused); e.target.textContent = AZP.paused?'▶':'❚❚'; if(AZP.paused){ AZV.a.pause(); } else { AZV.a.src && AZV.a.play().catch(()=>{}); } };
  el.querySelector('#azV').onclick = e => { e.stopPropagation(); AZV.on = !AZV.on; localStorage.setItem('siraaj_azvoice', AZV.on?'1':'0'); e.target.textContent = AZV.on?'🔊':'🔇'; if(!AZV.on) stopVoice(); azShow(); };
  el.querySelector('#azM').onclick = e => { e.stopPropagation(); AZV.amb = !AZV.amb; localStorage.setItem('siraaj_azamb', AZV.amb?'1':'0'); e.target.textContent = AZV.amb?'🎵':'🔕'; setAmb(AZP.slides[AZP.i].sc); };
  el.querySelector('#azLg').onclick = e => { e.stopPropagation(); const o=['ro','ur','en']; azLang = o[(o.indexOf(azL())+1)%3]; try{ localStorage.setItem('siraaj_azlang', azLang); }catch(er){} const i=AZP.i; azPlay(list, idx, tab, chain); AZP.i=i; azShow(); };
  document.body.style.overflow='hidden';
  azShow();
}
async function azShow(){
  const el = document.getElementById('azPlayer'); if(!el || !AZP) return;
  stopVoice(); const tok = AZV.token;
  const s = AZP.slides[AZP.i];
  el.querySelector('.azp-stage').innerHTML = `${scene(s.sc)}<div class="azp-card ${s.cls}">${s.h}</div>`;
  el.querySelectorAll('.azp-bars i').forEach((b,k)=>{ b.className = k<AZP.i?'done':(k===AZP.i?'on':''); });
  setAmb(s.sc);
  const txt = el.querySelector('.azp-card').textContent.length;
  const dur = Math.min(18000, Math.max(5500, txt*65));
  const bar = el.querySelectorAll('.azp-bars i')[AZP.i].firstChild;
  el.querySelectorAll('[data-azx="tauba"]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); typeof vib==='function' && vib([40,30,40]); toast('🤲 أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ'); });
  if(s.cls==='azaab' && typeof vib==='function') vib([80]);
  clearInterval(AZP.t);
  const parts = (s.say||[]).filter(p=>p.t);
  if(AZV.on && parts.length){
    bar.style.animation = 'none'; bar.style.width = '0';
    let start = Date.now();
    AZP.t = setInterval(()=>{ if(!AZP || AZP.paused) { start += 100; return; } const p = Math.min(96, (Date.now()-start)/dur*100); bar.style.width = p+'%'; }, 100);
    for(const p of parts){ if(tok!==AZV.token) return; await sayOne(p, tok); while(AZP && AZP.paused && tok===AZV.token) await new Promise(r=>setTimeout(r,200)); }
    if(tok!==AZV.token || !AZP) return;
    clearInterval(AZP.t); bar.style.width='100%';
    await new Promise(r=>setTimeout(r, 1300));
    if(tok===AZV.token && AZP && !AZP.paused) azGo(1, true);
    return;
  }
  bar.style.animation=''; bar.style.width=''; bar.style.animationDuration = dur+'ms';
  let left = dur;
  AZP.t = setInterval(()=>{ if(!AZP) return; if(AZP.paused || document.hidden) return; left -= 100; if(left<=0) azGo(1, true); }, 100);
}
function azGo(d, auto){
  if(!AZP) return;
  const n = AZP.i + d;
  if(n < 0){ if(AZP.idx>0) return azPlay(AZP.list, AZP.idx-1, AZP.tab, AZP.chain); AZP.i = 0; return azShow(); }
  if(n >= AZP.slides.length){
    if(AZP.idx+1 < AZP.list.length && (AZP.chain || !auto)) return azPlay(AZP.list, AZP.idx+1, AZP.tab, AZP.chain);
    return azClose();
  }
  AZP.i = n; azShow();
}
function azClose(){
  stopVoice(); AZV.bg.pause();
  if(AZP) clearInterval(AZP.t);
  const tab = AZP ? AZP.tab : 'gunah'; AZP = null;
  const el = document.getElementById('azPlayer'); if(el) el.remove();
  document.body.style.overflow='';
  try{ if(AZV.resumeBG){ AZV.resumeBG=false; BG.play().catch(()=>{}); } }catch(e){}
  openAzaab(tab);
}
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && AZP){ AZP.paused = true; AZV.a.pause(); AZV.bg.pause(); const b=document.getElementById('azPP'); if(b) b.textContent='▶'; const p=document.getElementById('azPlayer'); if(p) p.classList.add('paused'); } });
window.openAzaab = openAzaab;

/* ---------- Home aur Ilm mein rasta ---------- */
function renderAzHome(){
  const sos = document.getElementById('sosBtn'); if(!sos || document.getElementById('azHome')) return;
  const wrap = document.createElement('div'); wrap.id='azHome'; wrap.className='az-home-wrap';
  wrap.innerHTML = `<div class="az-home-h"><b>🎬 ${T('Aakhirat ka Safar')}</b><small>${T('Animated videos • AI awaaz • 3 zubanein')}</small></div>
    <div class="az-home-row">${AZ_SECTIONS.map(([k,e,t])=>`<button class="az-hb t-${k}" data-azh="${k}"><i>${e}</i><span>${T(t)}</span></button>`).join('')}</div>`;
  wrap.querySelectorAll('[data-azh]').forEach(b=>b.onclick=()=>openAzaab(b.dataset.azh));
  const after = document.getElementById('shieldCard') || sos; after.insertAdjacentElement('afterend', wrap);
}
setTimeout(renderAzHome, 1200);
try{
  FXN.azaab = () => openAzaab('gunah');
  FXN.jannat = () => openAzaab('jannat');
  LIB_CATS.splice(0, 0, {id:'azaab', e:'🎬', t:'Aakhirat ka Safar', s:'Gunah, Jannat, Jahannam, Qayamat — animation', fn:'azaab'});
  renderLib();
}catch(e){}
