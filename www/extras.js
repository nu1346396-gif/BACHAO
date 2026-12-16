/* Siraaj — Update sheet (app ke andar hi update), Admin ka "app khulte hi paigham", Splash, 6 Kalme */
'use strict';

/* ================= 1. Splash ================= */
(function(){
  const sp = document.getElementById('splash'); if(!sp) return;
  const hide = () => { sp.classList.add('out'); setTimeout(()=>sp.remove(), 700); };
  setTimeout(hide, 1700);
  sp.onclick = hide;
})();

/* ================= 2. Update — app ke andar, ek tap mein ================= */
let US = null;
window.showUpdSheet = function(latest, manual){
  if(!latest) return;
  if(!manual && sessionStorage.getItem('siraaj_upd_seen') === String(latest.code)) return;
  sessionStorage.setItem('siraaj_upd_seen', String(latest.code));
  let el = document.getElementById('updSheet');
  if(!el){ el = document.createElement('div'); el.id = 'updSheet'; document.body.appendChild(el); }
  el.className = 'us-wrap';
  el.innerHTML = `<div class="us-card">
    <div class="us-rocket">🚀</div>
    <h2>${T('Naya update aa gaya!')}</h2>
    <p class="us-ver">v${esc(APP_VER.name||'')} → <b>v${esc(latest.name)}</b></p>
    ${latest.notes ? `<p class="us-notes no-tr">${esc(latest.notes)}</p>` : `<p class="us-notes">${T('Naye features, behtar design aur ghalatiyon ki islah.')}</p>`}
    <div class="us-bar"><i id="usBar"></i></div>
    <p class="us-txt" id="usTxt">${T('Ek tap — app ke andar hi download aur install hoga. Kisi website par jane ki zaroorat nahin.')}</p>
    <button class="btn wide" id="usGo">⬇️ ${T('Abhi update karein')}</button>
    <button class="link" id="usLater">${T('Baad mein')}</button></div>`;
  el.querySelector('#usLater').onclick = () => el.remove();
  el.querySelector('#usGo').onclick = () => { US = {url:latest.url}; el.querySelector('#usGo').disabled = true; el.querySelector('#usTxt').textContent = '⏳ '+T('Shuru ho raha hai…'); startUpdate(latest.url); };
};
window.updSheetProgress = function(d){
  const bar = document.getElementById('usBar'), txt = document.getElementById('usTxt'), go = document.getElementById('usGo');
  if(!txt) return;
  if(d.state==='download'){ if(bar) bar.style.width = (d.percent>=0?d.percent:30)+'%'; txt.textContent = '⬇️ '+T('Download ho raha hai…')+(d.percent>=0?' '+d.percent+'%':''); }
  else if(d.state==='install'){ if(bar) bar.style.width='100%'; txt.textContent = '📦 '+T('Install ho raha hai…'); }
  else if(d.state==='confirm'){ txt.textContent = '✅ '+T('Ab screen par "Update" / "Install" dabayein — app khud naye version mein khul jayegi'); if(go){ go.disabled=false; go.textContent='🔁 '+T('Dobara'); } }
  else if(d.state==='perm'){ txt.textContent = '🔓 '+T('Ek dafa ki ijazat: "Allow from this source" ON karein aur wapas aayein — update khud shuru ho jayega'); if(US) US.waitPerm = true; if(go) go.disabled=false; }
  else if(String(d.state).startsWith('error')){ txt.textContent = '⚠️ '+T('Download ruk gaya — internet check kar ke dobara dabayein'); if(go){ go.disabled=false; go.textContent='🔁 '+T('Dobara'); } }
};
document.addEventListener('visibilitychange', () => {
  if(!document.hidden && US && US.waitPerm){ US.waitPerm = false; const t=document.getElementById('usTxt'); if(t) t.textContent='⏳ '+T('Shuru ho raha hai…'); setTimeout(()=>startUpdate(US.url), 600); }
});

/* ================= 3. Admin ka paigham — app khulte hi ================= */
window.showPopup = function(P, force){
  if(!P || (!P.active && !force)) return;
  const text = tri(P.text), title = tri(P.title);
  if(!text && !title) return;
  if(!force && P.every==='once'){ const k='siraaj_pop_'+(P.id||''); if(localStorage.getItem(k)) return; localStorage.setItem(k,'1'); }
  if(!force && P.every!=='once'){ if(sessionStorage.getItem('siraaj_pop_s')===(P.id||'x')) return; sessionStorage.setItem('siraaj_pop_s', P.id||'x'); }
  let el = document.getElementById('popWrap'); if(el) el.remove();
  el = document.createElement('div'); el.id='popWrap'; el.className='pop-wrap anim-'+(P.anim||'stars');
  const fx = {stars:'✨', confetti:'🎉', lanterns:'🏮', hearts:'💚'}[P.anim||'stars'] || '✨';
  el.innerHTML = `<div class="pop-fx">${Array.from({length:22},(_,i)=>`<span style="left:${(i*47)%100}%;animation-delay:${(i%11)*0.35}s;animation-duration:${4+(i%5)}s;font-size:${0.9+(i%4)*0.35}rem">${fx}</span>`).join('')}</div>
    <div class="pop-card"><div class="pop-e">${esc(P.e||'🌙')}</div>${title?`<h2 class="no-tr">${esc(title)}</h2>`:''}<p class="no-tr">${esc(text).replace(/\n/g,'<br>')}</p>
    ${P.link && tri(P.btn) ? `<button class="btn wide" id="popGo">${esc(tri(P.btn))}</button>` : ''}<button class="link" id="popX">${T('Theek hai')}</button></div>`;
  document.body.appendChild(el);
  const close = () => { el.classList.add('out'); setTimeout(()=>el.remove(), 400); };
  el.querySelector('#popX').onclick = close;
  el.addEventListener('click', e => { if(e.target === el) close(); });
  const go = el.querySelector('#popGo'); if(go) go.onclick = () => { try{ (Alarm && Alarm.openUrl) ? Alarm.openUrl({url:P.link}) : window.open(P.link,'_blank'); }catch(e){ window.open(P.link,'_blank'); } close(); };
};
const _applyRemotePop = applyRemote;
applyRemote = function(cfg){ _applyRemotePop(cfg); if(cfg && cfg.popup) setTimeout(()=>window.showPopup(cfg.popup), 2200); };
setTimeout(()=>{ if(window.REMOTE && REMOTE.popup) window.showPopup(REMOTE.popup); }, 2400);

/* ================= 4. Chhe Kalme ================= */
let KALME = [];
fetch('content/kalme.json').then(r=>r.json()).then(j=>{ KALME=j.kalme||[]; }).catch(()=>{});
function openKalme(){
  const L = (typeof LANG!=='undefined'?LANG:'ro'), tt = o => o[L] || o.ro;
  FX.open(T('☝️ Chhe Kalme'), KALME.map((k,i)=>`<div class="card kalma" style="animation-delay:${i*0.08}s"><div class="k-n">${i+1}</div><h3 class="${L==='ur'?'urdu':''}">${esc(tt(k.n))}</h3>
    <p class="arabic">${esc(k.ar)}</p><p class="small no-tr ${L==='ur'?'urdu':''}">${esc(tt(k.t))}</p>
    <div class="row"><button class="chip" data-ksay="${i}">🔊 ${T('Sunein')}</button><button class="chip" data-kcopy="${i}">📋 ${T('Copy')}</button></div></div>`).join(''), b=>{
    b.querySelectorAll('[data-kcopy]').forEach(x=>x.onclick=()=>{ const k=KALME[+x.dataset.kcopy]; shareText(k.ar+'\n\n'+tt(k.t)+'\n\n— Siraaj'); });
    b.querySelectorAll('[data-ksay]').forEach(x=>x.onclick=async()=>{ const k=KALME[+x.dataset.ksay]; x.textContent='⏳';
      try{ if(typeof sayOne==='function'){ stopVoice(); const tok=AZV.token; await sayOne({l:'ar', t:k.ar}, tok); } }catch(e){} x.textContent='🔊 '+T('Sunein'); });
  });
}
try{ FXN.kalme = openKalme; FXN.updcheck = () => checkUpdate(true); FXN.azaab = FXN.azaab || (()=>openAzaab('gunah'));
  LIB_CATS.splice(1, 0, {id:'kalme', e:'☝️', t:'Chhe Kalme', s:'Arabic + tarjuma + awaaz', fn:'kalme'}); renderLib(); }catch(e){}
