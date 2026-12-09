/* Siraaj — 3 zubanein: Roman Urdu (asal), English, اردو.
   Roman jumla hi "key" hai. content/i18n.json mein en/ur tarjume.
   Har nayi screen/toast khud ba khud badal jati hai (MutationObserver). */
'use strict';
const LANGS = {ro:'RO', en:'EN', ur:'اردو'};
let I18N = {en:{}, ur:{}}, PATTERNS = {en:[], ur:[]};

function T(s, ...vals){
  let out = s;
  if(LANG !== 'ro'){ const d = I18N[LANG] || {}; if(d[s] != null) out = d[s]; }
  vals.forEach((v,i)=>{ out = out.split('{'+i+'}').join(v); });
  return out;
}
function esc_re(s){ return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function buildPatterns(){
  for(const L of ['en','ur']){
    PATTERNS[L] = Object.keys(I18N[L]).filter(k=>/\{\d\}/.test(k)).map(k=>{
      const order=[]; const re = '^'+esc_re(k).replace(/\\\{(\d)\\\}/g,(m,n)=>{ order.push(+n); return '(.+?)'; })+'$';
      return {re:new RegExp(re), order, to:I18N[L][k]};
    });
  }
}
function trText(t){
  const raw = t.trim(); if(!raw || LANG==='ro') return null;
  const d = I18N[LANG]; if(d[raw] != null) return t.replace(raw, d[raw]);
  for(const p of PATTERNS[LANG]){ const m = raw.match(p.re); if(m){ let o=p.to; p.order.forEach((n,i)=>{ o=o.split('{'+n+'}').join(m[i+1]); }); return t.replace(raw,o); } }
  return null;
}
const NO_TR = el => el && el.closest && el.closest('.arabic,.no-tr,script,style,textarea,#adBody,.urdu-src');
function trNode(root){
  if(LANG==='ro' || !root) return;
  if(root.nodeType===3){ if(!NO_TR(root.parentElement)){ const n=trText(root.data); if(n!=null && n!==root.data) root.data=n; } return; }
  if(root.nodeType!==1 || NO_TR(root)) return;
  // data-th: html wale jumle (pehle, taake andar ke tukde alag na badlein)
  root.querySelectorAll && root.querySelectorAll('[data-th]').forEach(el=>{ const k=(el.dataset.k||el.innerHTML).trim(); el.dataset.k=k; const d=I18N[LANG][k]; if(d && el.innerHTML!==d) el.innerHTML=d; });
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
  for(const n of nodes){ if(NO_TR(n.parentElement)) continue; const x=trText(n.data); if(x!=null && x!==n.data) n.data=x; }
  root.querySelectorAll && root.querySelectorAll('[placeholder]').forEach(i=>{ const x=trText(i.getAttribute('placeholder')); if(x) i.setAttribute('placeholder',x); });
}
function applyLangDir(){
  document.documentElement.lang = LANG==='ur' ? 'ur' : (LANG==='en' ? 'en' : 'ur-Latn');
  document.body.classList.toggle('lang-ur', LANG==='ur');
  document.body.classList.toggle('lang-en', LANG==='en');
  const b=$('#langBtn'); if(b) b.textContent='🌐 '+LANGS[LANG];
}
async function initI18n(){
  try{ const j = await (await fetch('content/i18n.json')).json(); I18N.en=j.en||{}; I18N.ur=j.ur||{}; }catch(e){}
  buildPatterns(); applyLangDir(); trNode(document.body);
  new MutationObserver(ms=>{ if(LANG==='ro') return; for(const m of ms){ if(m.type==='characterData') trNode(m.target); else m.addedNodes.forEach(trNode); } })
    .observe(document.body, {subtree:true, childList:true, characterData:true});
  window.dispatchEvent(new Event('i18n-ready'));
}
function setLang(l){
  if(!LANGS[l]) return; S.lang=l; save();
  if(typeof syncNative==='function') syncNative();
  setTimeout(()=>location.reload(), 150);
}
function openLang(){ $('#langPick').classList.remove('hidden'); $$('#langPick .langopt').forEach(b=>b.classList.toggle('on', b.dataset.lang===LANG)); }
$('#langBtn').onclick = openLang;
$('#moreLang').onclick = openLang;
$('#langPick').onclick = e => { const b=e.target.closest('[data-lang]'); if(b) setLang(b.dataset.lang); else if(e.target.id==='langPick') $('#langPick').classList.add('hidden'); };
initI18n();
