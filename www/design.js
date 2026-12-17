/* Siraaj — Naya design: 5 rang (themes), background animations, animated salam card. Admin "🎨 Design" se default. */
'use strict';
const PALETTES = [
  ['emerald', '💚', 'Zumurrud (Hara)'],
  ['midnight','🌙', 'Raat aur Sona'],
  ['royal',   '👑', 'Shahi Jamni'],
  ['sunset',  '🌅', 'Maghrib'],
  ['ocean',   '🌊', 'Samandar']
];
const BGFX = [['stars','✨','Sitare'],['lanterns','🏮','Qandeel'],['noor','🌟','Noor ke zarre'],['rain','💧','Rehmat ki boondein'],['off','⭕','Band']];
const uiCfg = () => (window.REMOTE && REMOTE.ui) || {};
const curPal = () => S.palette || uiCfg().palette || 'emerald';
const curFx = () => S.bgfx || uiCfg().bgfx || 'stars';

function applyDesign(){
  const b = document.body;
  PALETTES.forEach(([k])=>b.classList.remove('pal-'+k));
  b.classList.add('pal-'+curPal());
  const m = document.querySelector('meta[name=theme-color]');
  if(m && !b.classList.contains('light')) m.setAttribute('content', {emerald:'#0b3d33', midnight:'#0b1026', royal:'#1e0b33', sunset:'#3a0d12', ocean:'#062b3a'}[curPal()] || '#0b3d33');
  renderBgFx();
}
function renderBgFx(){
  let el = document.getElementById('bgfx');
  if(!el){ el = document.createElement('div'); el.id='bgfx'; document.body.insertBefore(el, document.body.firstChild); }
  const fx = curFx(); el.className = 'fx-'+fx;
  if(fx==='off'){ el.innerHTML=''; return; }
  const N = fx==='rain' ? 26 : 18;
  const ch = {stars:'✦', lanterns:'🏮', noor:'', rain:''}[fx];
  el.innerHTML = Array.from({length:N},(_,i)=>`<i style="left:${(i*53+7)%100}%;animation-delay:-${(i*1.7)%14}s;animation-duration:${(fx==='rain'?3:9)+(i%6)*(fx==='rain'?0.4:2)}s;font-size:${0.6+(i%4)*0.3}rem;opacity:${0.35+(i%5)*0.12}">${ch}</i>`).join('')
    + (fx==='stars' ? `<b class="shoot"></b><b class="shoot s2"></b>` : '');
}

/* ---------- Home: animated salam card ---------- */
const GREET_DEF = {
  ro:['Allah aap ke dil ko sukoon de 🤍','Aaj ek naya din — ek nayi shuruaat','Har neki Allah ke haan likhi ja rahi hai','Nigah neechi, dil roshan ✨','Jo Allah ke liye chhoro, Allah behtar deta hai'],
  en:['May Allah grant your heart peace 🤍','A new day — a fresh start','Every good deed is being written','Lower the gaze, light the heart ✨','Leave it for Allah, He gives better'],
  ur:['اللہ آپ کے دل کو سکون دے 🤍','آج ایک نیا دن — ایک نئی شروعات','ہر نیکی اللہ کے ہاں لکھی جا رہی ہے','نگاہ نیچی، دل روشن ✨','جو اللہ کے لیے چھوڑو، اللہ بہتر دیتا ہے']
};
function greetLines(){
  const g = uiCfg().greet; const L = (typeof LANG!=='undefined'?LANG:'ro');
  const fromAdmin = g && (g[L]||g.ro) ? String(g[L]||g.ro).split('\n').map(x=>x.trim()).filter(Boolean) : [];
  return fromAdmin.length ? fromAdmin : (GREET_DEF[L] || GREET_DEF.ro);
}
function timeSalam(){
  const h = new Date().getHours();
  const k = h<5 ? 'Tahajjud ka waqt 🌌' : h<12 ? 'Subah bakhair ☀️' : h<16 ? 'Dopahar bakhair 🌤️' : h<19 ? 'Shaam bakhair 🌇' : 'Shab bakhair 🌙';
  return T(k);
}
let greetT = null;
function renderGreet(){
  const home = document.getElementById('home'); if(!home) return;
  let el = document.getElementById('greetCard');
  if(!el){ el = document.createElement('div'); el.id='greetCard'; el.className='greet-card'; const hero = home.querySelector('.hero'); home.insertBefore(el, hero || home.firstChild); }
  el.innerHTML = `<div class="gc-orb"></div><div class="gc-top"><span class="gc-salam">السَّلَامُ عَلَيْكُمْ</span><span class="gc-time">${esc(timeSalam())}</span></div><div class="gc-line"><span id="gcType"></span><i class="gc-caret"></i></div>
    <div class="gc-btns"><button data-fxo="tracker">📊 ${T('Tracker')}</button><button data-fxo="quiz">🧠 ${T('Quiz')}</button><button data-fxo="azaab">🎬 ${T('Aakhirat')}</button><button data-fxo="kalme">☝️ ${T('Kalme')}</button></div>`;
  const lines = greetLines(); let li = Math.floor(Math.random()*lines.length), ci = 0, del = false;
  clearInterval(greetT);
  greetT = setInterval(()=>{
    const t = document.getElementById('gcType'); if(!t){ clearInterval(greetT); return; }
    const full = lines[li % lines.length];
    if(!del){ ci++; t.textContent = full.slice(0, ci); if(ci >= full.length){ del = true; ci = full.length + 40; } }
    else { ci--; if(ci <= full.length) t.textContent = full.slice(0, Math.max(0,ci)); if(ci <= 0){ del = false; li++; ci = 0; } }
  }, 55);
}

/* ---------- Settings mein rang + animation ---------- */
const _openSettingsD = openSettings;
openSettings = function(){
  _openSettingsD();
  const body = document.getElementById('fxBody'); if(!body) return;
  const c = document.createElement('div'); c.className='card';
  c.innerHTML = `<h3>${T('🎨 Rang (Theme colour)')}</h3><div class="pal-row">${PALETTES.map(([k,e,l])=>`<button class="pal-sw pal-${k} ${curPal()===k?'on':''}" data-pal="${k}"><i>${e}</i><span>${T(l)}</span></button>`).join('')}</div>
    <h3 style="margin-top:14px">${T('✨ Background animation')}</h3><div class="chips">${BGFX.map(([k,e,l])=>`<button class="chip ${curFx()===k?'on':''}" data-bgfx="${k}">${e} ${T(l)}</button>`).join('')}</div>`;
  body.insertBefore(c, body.children[1] || null);
  c.querySelectorAll('[data-pal]').forEach(x=>x.onclick=()=>{ S.palette=x.dataset.pal; save(); applyDesign(); openSettings(); });
  c.querySelectorAll('[data-bgfx]').forEach(x=>x.onclick=()=>{ S.bgfx=x.dataset.bgfx; save(); applyDesign(); openSettings(); });
};
const _applyRemoteD = applyRemote;
applyRemote = function(cfg){ _applyRemoteD(cfg); applyDesign(); renderGreet(); };
applyDesign();
setTimeout(renderGreet, 300);
try{ FXN.settings = openSettings; }catch(e){}
