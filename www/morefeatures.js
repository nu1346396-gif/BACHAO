/* Siraaj — Naye hisse: Ilm mein 4 reference sections + Sukoon audio (sleep timer, admin naats) */
'use strict';

/* ============== 1) ILM: Islami Zindagi, Halal/Haram, Mardon/Auraton ke Masail ============== */
const EXTRA_SECTIONS = ['islami-zindagi','halal-haram','masail-mard','masail-aurat'];
async function loadExtraSections(){
  const lang = (typeof LANG!=='undefined' ? LANG : 'ro');
  const hide = (window.REMOTE && Array.isArray(REMOTE.hideSections)) ? REMOTE.hideSections : [];
  const out = [];
  for(const id of EXTRA_SECTIONS){
    if(hide.includes(id)) continue;
    try{
      let s = await LIB.getJSON(`content/${id}.${lang}.json`);
      if(!s || !s.items) s = await LIB.getJSON(`content/${id}.ro.json`);
      if(s && s.items) out.push(s);
    }catch(e){ try{ const s = await LIB.getJSON(`content/${id}.ro.json`); if(s&&s.items) out.push(s); }catch(_){} }
  }
  // Admin ke apne sections (remote config: sections)
  const extra = (window.REMOTE && Array.isArray(REMOTE.sections)) ? REMOTE.sections : [];
  extra.forEach(s=>{ if(s && s.id && Array.isArray(s.items) && !hide.includes(s.id)){
    const pick = v => !v ? '' : (typeof v==='string'? v : (v[lang]||v.ro||v.en||v.ur||''));
    out.push({ id:s.id, emoji:s.emoji||'📖', title:pick(s.title), sub:pick(s.sub), note:pick(s.note),
      items:(s.items||[]).map(it=>({ h:pick(it.h), t:pick(it.t), ar:it.ar||'', ref:it.ref||'' })) });
  }});
  return out;
}
// LIB.learn ko wrap karo taake yeh sections bhi grid aur search mein aayein
(function(){
  if(typeof LIB==='undefined' || !LIB.learn) return;
  const _learn = LIB.learn.bind(LIB);
  LIB.learn = async function(){
    let base = [];
    try{ base = await _learn(); }catch(e){ base = []; }
    let ex = [];
    try{ ex = await loadExtraSections(); }catch(e){ ex = []; }
    // Islami Zindagi/Masail ko namaz/Quran ke foran baad dikhayein (ehmiyat ke liaye upar)
    return base.concat(ex);
  };
})();

/* ============== 2) SUKOON: nature awaazein + sleep timer + admin naats ============== */
const NATURE = {
  rain:['🌧️','Barish'], hawa:['🍃','Halki hawa'], samandar:['🌊','Samandar'],
  parinde:['🐦','Parindon ki chehak'], nehar:['🏞️','Behta chashma'],
  jungle:['🌴','Jungle ka sukoon'], raat:['🌙','Raat ki awaaz'], neend:['😴','Gehri neend']
};
// setMusic ko nayi awaazon ke liye extend karo
(function(){
  if(typeof setMusic !== 'function') return;
  const _set = setMusic;
  window.setMusic = function(m, playNow=true){
    if(NATURE[m]){
      try{ BG.pause(); }catch(e){}
      S.music = m; save();
      BG.loop = true; BG.src = 'audio/'+m+'.mp3'; BG.volume = S.vol/100;
      if(playNow) BG.play().catch(()=>{});
      try{ renderMusic(); }catch(e){}
      return;
    }
    // admin naat (naat_<index>)
    if(typeof m==='string' && m.indexOf('naaturl_')===0){
      const i = +m.slice(8); const list = adminNaats();
      if(list[i]){ try{ BG.pause(); }catch(e){} S.music=m; save(); BG.loop=true; BG.src=list[i].url; BG.volume=S.vol/100; if(playNow) BG.play().catch(()=>{}); try{ renderMusic(); }catch(e){} return; }
    }
    return _set(m, playNow);
  };
})();
function adminNaats(){ return (window.REMOTE && Array.isArray(REMOTE.naats)) ? REMOTE.naats.filter(n=>n && n.url) : []; }

// Music sheet mein nayi chips + admin naats inject karo (har dafa sheet khulne par)
function injectMusicChips(){
  const box = document.getElementById('musicChips'); if(!box) return;
  // nature chips jo pehle se nahin hain
  Object.keys(NATURE).forEach(k=>{
    if(box.querySelector(`[data-m="${k}"]`)) return;
    const b = document.createElement('button'); b.className='chip'; b.dataset.m=k;
    b.textContent = NATURE[k][0]+' '+T(NATURE[k][1]);
    b.onclick = ()=> setMusic(k);
    const naatBtn = box.querySelector('[data-m="naat"]');
    box.insertBefore(b, naatBtn || null);
  });
  // admin naats
  box.querySelectorAll('[data-naaturl]').forEach(x=>x.remove());
  adminNaats().forEach((n,i)=>{
    const b=document.createElement('button'); b.className='chip'; b.dataset.naaturl=i; b.dataset.m='naaturl_'+i;
    b.textContent = '🕌 '+(n.name||('Naat '+(i+1)));
    b.onclick = ()=> setMusic('naaturl_'+i);
    box.appendChild(b);
  });
  box.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on', c.dataset.m===S.music));
}

/* Sleep timer — chuni hui der ke baad awaaz khud band */
let sleepT = null, sleepEnd = 0;
function setSleep(mins){
  clearTimeout(sleepT); sleepEnd = 0;
  if(mins>0){ sleepEnd = Date.now()+mins*60000; sleepT = setTimeout(()=>{ try{ BG.pause(); setMusic('off'); }catch(e){} toast(T('😴 Sukoon timer khatam — awaaz band. Shab bakhair.')); renderSleep(); }, mins*60000); toast(T('Timer set: ')+mins+' '+T('minute')); }
  renderSleep();
}
function renderSleep(){
  const el = document.getElementById('sleepRow'); if(!el) return;
  el.querySelectorAll('[data-sleep]').forEach(b=>b.classList.toggle('on', sleepEnd>0 && +b.dataset.sleep===sleepMinsLeft()));
  const lab = document.getElementById('sleepLeft');
  if(lab) lab.textContent = sleepEnd>0 ? '⏳ '+Math.ceil((sleepEnd-Date.now())/60000)+' '+T('min baaqi') : '';
}
function sleepMinsLeft(){ return sleepEnd>0 ? Math.round((sleepEnd-Date.now())/60000) : 0; }

// Music sheet ko timer row ke saath behtar banao
function enhanceMusicSheet(){
  const sheet = document.getElementById('musicSheet'); if(!sheet || sheet.querySelector('#sleepRow')) return;
  const vol = document.getElementById('musicVol');
  const host = vol ? vol.closest('.overlay-card, .sheet, div') : sheet;
  const row = document.createElement('div'); row.id='sleepRow'; row.className='sleep-row';
  row.innerHTML = `<div class="sleep-h">😴 ${T('Neend ka timer')} <span id="sleepLeft" class="sleep-left"></span></div>
    <div class="chips">${[0,10,20,30,45,60].map(m=>`<button class="chip" data-sleep="${m}">${m===0?'❌ '+T('Band'):m+' '+T('min')}</button>`).join('')}</div>`;
  if(vol && vol.parentElement) vol.parentElement.insertAdjacentElement('afterend', row);
  else sheet.appendChild(row);
  row.querySelectorAll('[data-sleep]').forEach(b=>b.onclick=()=>setSleep(+b.dataset.sleep));
}

// openMusic ko hook karo
(function(){
  if(typeof openMusic !== 'function') return;
  const _open = openMusic;
  window.openMusic = function(){ _open(); setTimeout(()=>{ enhanceMusicSheet(); injectMusicChips(); renderSleep(); }, 20); };
})();
// Icon bhi nayi awaazon ke liye theek karo
(function(){
  if(typeof renderMusic !== 'function') return;
  const _r = renderMusic;
  window.renderMusic = function(){ _r(); injectMusicChips();
    const btn = document.getElementById('musicBtn');
    if(btn){ const em = (NATURE[S.music]||[])[0]; if(em) btn.textContent = em; else if(String(S.music).indexOf('naaturl_')===0) btn.textContent='🕌'; }
  };
})();

// Admin content aane par Ilm grid refresh
(function(){
  if(typeof applyRemote !== 'function') return;
  const _ar = applyRemote;
  window.applyRemote = function(cfg){ _ar(cfg); try{ if(typeof loadLearn==='function') loadLearn(); }catch(e){} };
})();
