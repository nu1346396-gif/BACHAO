/* Siraaj — Gunah aur Azaab / Nekiyan aur Sawab (animation ke saath)
   Mazmoon: content/azaab.json — Admin "🔥 Gunah/Azaab" tab se badal sakta hai (remote config: azaab). */
'use strict';
let AZ = null;
async function loadAZ(){
  const r = window.REMOTE && window.REMOTE.azaab;
  if(r && ((r.gunah && r.gunah.length) || (r.neki && r.neki.length))){ AZ = r; return AZ; }
  if(AZ && !AZ._remote) return AZ;
  try{ AZ = await (await fetch('content/azaab.json')).json(); }catch(e){ AZ = {gunah:[], neki:[]}; }
  return AZ;
}
window.loadAZdefault = async () => { try{ return await (await fetch('content/azaab.json')).json(); }catch(e){ return {gunah:[], neki:[]}; } };

/* ---------- Shield ke block screen ke liye mazmoon + admin ke alfaaz native ko do ---------- */
async function syncShieldContent(){
  if(!Alarm || !Alarm.shieldConfig) return;
  await loadAZ();
  const content = (AZ.gunah||[]).filter(g=>!g.off).map(g=>({e:g.e||'', t:g.t||'', az:g.azaab||'', ref:g.azRef||'', bachao:(g.bachao||[]).slice(0,5)}));
  const opts = {content};
  const w = window.REMOTE && window.REMOTE.shield && window.REMOTE.shield.words;
  if(Array.isArray(w)) opts.adminWords = w;
  try{ await Alarm.shieldConfig(opts); }catch(e){}
}
const _applyRemoteAZ = applyRemote;
applyRemote = function(cfg){ _applyRemoteAZ(cfg); AZ = null; setTimeout(syncShieldContent, 300); };
setTimeout(syncShieldContent, 1500);

/* ---------- Fehrist ---------- */
async function openAzaab(tab){
  await loadAZ();
  tab = tab || 'gunah';
  const list = (AZ[tab]||[]).filter(x=>!x.off);
  FX.open(T('🔥 Gunah ka Anjaam aur Nekiyon ka Sawab'), `
    <div class="chips"><button class="chip ${tab==='gunah'?'on':''}" data-azt="gunah">🔥 ${T('Gunah aur Azaab')}</button><button class="chip ${tab==='neki'?'on':''}" data-azt="neki">🌟 ${T('Nekiyan aur Sawab')}</button></div>
    <p class="tiny muted">${tab==='gunah' ? T('Har gunah par tap karein — Quran/Hadees, us ka azaab, bachne ka tareeqa aur bachne ka inaam animation ke saath.') : T('Chhote chhote amal, bare inaam — tap kar ke dekhein.')}</p>
    <button class="btn wide" id="azAll" style="margin:10px 0">▶️ ${T('Sab ek ke baad ek chalayein')}</button>
    <div class="azgrid">${list.map((g,i)=>`<button class="azcard ${tab}" data-azi="${i}" style="animation-delay:${i*0.04}s"><i>${esc(g.e||'•')}</i><b class="no-tr">${esc(g.t||'')}</b><small>${esc(g.azRef||g.arRef||g.ref||'')}</small></button>`).join('')}</div>
    <p class="tiny muted center" style="margin-top:12px">${T('Sab hawale Quran aur sahih ahadees se. Allah hum sab ki hifazat farmaye 🤲')}</p>`, b=>{
    b.querySelectorAll('[data-azt]').forEach(x=>x.onclick=()=>openAzaab(x.dataset.azt));
    b.querySelectorAll('[data-azi]').forEach(x=>x.onclick=()=>azPlay(list, +x.dataset.azi, tab));
    b.querySelector('#azAll').onclick = () => azPlay(list, 0, tab, true);
  });
}

/* ---------- Animation player (story jaisa) ---------- */
const SCENES = {
  fire: () => `<div class="sc sc-fire">${Array.from({length:14},(_,i)=>`<span style="left:${4+i*7}%;animation-delay:${(i%5)*0.25}s;animation-duration:${1.2+(i%4)*0.3}s"></span>`).join('')}<div class="glow"></div></div>`,
  grave: () => `<div class="sc sc-grave"><div class="ground"></div><div class="hole"><div class="wl"></div><div class="wr"></div></div>${Array.from({length:8},(_,i)=>`<em style="left:${20+i*8}%;animation-delay:${i*0.3}s"></em>`).join('')}</div>`,
  river: () => `<div class="sc sc-river"><div class="wave w1"></div><div class="wave w2"></div><div class="bob">🙆</div><div class="rock">🪨</div></div>`,
  stone: () => `<div class="sc sc-stone"><div class="rock">🪨</div><div class="hit"></div></div>`,
  pain: () => `<div class="sc sc-pain">${[0,1,2].map(i=>`<i style="animation-delay:${i*0.6}s"></i>`).join('')}<b>⚠️</b></div>`,
  dark: () => `<div class="sc sc-dark"><div class="fog f1"></div><div class="fog f2"></div><b>👁️</b></div>`,
  chain: () => `<div class="sc sc-chain"><b>⛓️</b><b>⛓️</b><b>🔒</b></div>`,
  scale: () => `<div class="sc sc-scale"><div class="beam"><span>🔥</span><span>✨</span></div><div class="post"></div></div>`,
  light: () => `<div class="sc sc-light"><div class="rays"></div>${Array.from({length:16},(_,i)=>`<em style="left:${(i*37)%100}%;animation-delay:${(i%6)*0.4}s"></em>`).join('')}</div>`,
  garden: () => `<div class="sc sc-garden"><div class="rays"></div><div class="hills"></div><span class="t1">🌳</span><span class="t2">🌴</span><span class="t3">🌳</span><div class="stream"></div><span class="bird">🕊️</span></div>`
};
const scene = k => (SCENES[k] || SCENES.light)();

function azSlides(g, tab){
  const S2 = [];
  if(tab==='gunah'){
    S2.push({sc:g.scene, cls:'cover', h:`<div class="az-emoji">${esc(g.e||'')}</div><h2 class="no-tr">${esc(g.t)}</h2><p class="no-tr">${esc(g.intro||'')}</p>`});
    if(g.ar || g.tr) S2.push({sc:'dark', cls:'ayah', h:`<div class="az-tag">📖 ${T('Allah aur Rasool ﷺ ka farmaan')}</div>${g.ar?`<div class="arabic az-ar">${esc(g.ar)}</div>`:''}<p class="az-big no-tr">${esc(g.tr||'')}</p><div class="az-ref no-tr">— ${esc(g.arRef||'')}</div>`});
    S2.push({sc:g.scene, cls:'azaab', h:`<div class="az-tag red">⚠️ ${T('Is gunah ka azaab')}</div><p class="az-big no-tr">${esc(g.azaab||'')}</p><div class="az-ref no-tr">— ${esc(g.azRef||'')}</div>`});
    if((g.bachao||[]).length) S2.push({sc:'chain', cls:'bachao', h:`<div class="az-tag green">✅ ${T('Is se kaise bachein?')}</div><ul class="az-list no-tr">${g.bachao.map((x,i)=>`<li style="animation-delay:${0.3+i*0.5}s">${esc(x)}</li>`).join('')}</ul>`});
    if(g.sawab) S2.push({sc:'garden', cls:'sawab', h:`<div class="az-tag gold">🌟 ${T('Bachne ka inaam')}</div><p class="az-big no-tr">${esc(g.sawab)}</p><div class="az-ref no-tr">— ${esc(g.sawabRef||'')}</div>
      <div class="row center"><button class="btn" data-azx="tauba">🤲 ${T('Astaghfirullah — tauba')}</button></div>`});
  } else {
    S2.push({sc:g.scene||'light', cls:'cover', h:`<div class="az-emoji">${esc(g.e||'')}</div><h2 class="no-tr">${esc(g.t)}</h2>${g.ar?`<div class="arabic az-ar">${esc(g.ar)}</div>`:''}`});
    S2.push({sc:'garden', cls:'sawab', h:`<div class="az-tag gold">🌟 ${T('Sawab')}</div><p class="az-big no-tr">${esc(g.sawab||'')}</p><div class="az-ref no-tr">— ${esc(g.ref||'')}</div>`});
    if((g.kaise||[]).length) S2.push({sc:'light', cls:'bachao', h:`<div class="az-tag green">✅ ${T('Kaise karein?')}</div><ul class="az-list no-tr">${g.kaise.map((x,i)=>`<li style="animation-delay:${0.3+i*0.5}s">${esc(x)}</li>`).join('')}</ul>`});
  }
  return S2;
}

let AZP = null;
function azPlay(list, idx, tab, chain){
  FX.close();
  let el = document.getElementById('azPlayer');
  if(!el){ el = document.createElement('div'); el.id='azPlayer'; document.body.appendChild(el); }
  const g = list[idx]; if(!g) return azClose();
  const slides = azSlides(g, tab);
  AZP = {list, idx, tab, chain, slides, i:0, t:null, paused:false};
  el.className = 'azp '+tab;
  el.innerHTML = `<div class="azp-bars">${slides.map(()=>'<i><b></b></i>').join('')}</div>
    <button class="azp-x" aria-label="close">✕</button><div class="azp-count">${idx+1}/${list.length}</div>
    <div class="azp-stage"></div>
    <div class="azp-nav"><button class="azp-prev">‹</button><button class="azp-next">›</button></div>`;
  el.querySelector('.azp-x').onclick = azClose;
  el.querySelector('.azp-prev').onclick = e => { e.stopPropagation(); azGo(-1); };
  el.querySelector('.azp-next').onclick = e => { e.stopPropagation(); azGo(1); };
  const st = el.querySelector('.azp-stage');
  st.onpointerdown = () => { if(AZP){ AZP.paused = true; el.classList.add('paused'); } };
  st.onpointerup = st.onpointercancel = () => { if(AZP){ AZP.paused = false; el.classList.remove('paused'); } };
  document.body.style.overflow='hidden';
  azShow();
}
function azShow(){
  const el = document.getElementById('azPlayer'); if(!el || !AZP) return;
  const s = AZP.slides[AZP.i];
  el.querySelector('.azp-stage').innerHTML = `${scene(s.sc)}<div class="azp-card ${s.cls}">${s.h}</div>`;
  el.querySelectorAll('.azp-bars i').forEach((b,k)=>{ b.className = k<AZP.i?'done':(k===AZP.i?'on':''); });
  const txt = el.querySelector('.azp-card').textContent.length;
  const dur = Math.min(16000, Math.max(5500, txt*62));
  const bar = el.querySelectorAll('.azp-bars i')[AZP.i].firstChild; bar.style.animationDuration = dur+'ms';
  el.querySelectorAll('[data-azx="tauba"]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); vib && vib([40,30,40]); toast('🤲 أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ'); });
  clearInterval(AZP.t); let left = dur;
  AZP.t = setInterval(()=>{ if(!AZP) return; if(AZP.paused || document.hidden) return; left -= 100; if(left<=0) azGo(1, true); }, 100);
  if(s.cls==='azaab') vib && vib([80]);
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
  if(AZP) clearInterval(AZP.t);
  const tab = AZP ? AZP.tab : 'gunah'; AZP = null;
  const el = document.getElementById('azPlayer'); if(el) el.remove();
  document.body.style.overflow='';
  openAzaab(tab);
}
window.openAzaab = openAzaab;

/* ---------- Home aur Ilm mein rasta ---------- */
function renderAzHome(){
  const sos = document.getElementById('sosBtn'); if(!sos || document.getElementById('azHome')) return;
  const b = document.createElement('button'); b.id='azHome'; b.className='az-home';
  b.innerHTML = `<span>🔥</span><span><b>${T('Gunah ka Anjaam')}</b><small>${T('Azaab, bachne ka tareeqa aur sawab — animation ke saath')}</small></span><span class="arr">›</span>`;
  b.onclick = () => openAzaab('gunah');
  const after = document.getElementById('shieldCard') || sos; after.insertAdjacentElement('afterend', b);
}
setTimeout(renderAzHome, 1200);
try{
  FXN.azaab = () => openAzaab('gunah');
  LIB_CATS.splice(0, 0, {id:'azaab', e:'🔥', t:'Gunah aur Azaab', s:'Anjaam, bachao aur sawab', fn:'azaab'});
  renderLib();
}catch(e){}
