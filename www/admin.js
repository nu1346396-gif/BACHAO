/* Siraaj — Remote control (admin) + auto update + tones
   Admin apne phone se remote/config.json GitHub par publish karta hai; har phone app khulne par use le leta hai. */
'use strict';
const REPO = 'nu1346396-gif/BACHAO';
const CFG_PATH = 'remote/config.json';
const CFG_URLS = [`https://raw.githubusercontent.com/${REPO}/main/${CFG_PATH}`, `https://cdn.jsdelivr.net/gh/${REPO}@main/${CFG_PATH}`];
const ADMIN_HASH = '88948850105d2864d97612eb811d0362e9e61c8b13ce6e8f4697afabdf486d96'; // sha256('siraaj-admin-v1:' + password)
let REMOTE = null; window.REMOTE = null;
let APP_VER = {code:0, name:'dev'};
const tri = o => !o ? '' : (typeof o === 'string' ? o : (o[LANG] || o.ro || o.en || o.ur || ''));

/* ------------------------------------------------------------------ remote config */
function remoteArticle(a){
  return {id:'r-'+a.id, emoji:a.emoji||'🆕', title:tri(a.title), sub:tri(a.sub), note:tri(a.note),
    items:(a.items||[]).map(it=>({h:tri(it.h), t:tri(it.t), ar:it.ar||'', ro:it.ro||'', ref:it.ref||''}))};
}
window.remoteArticle = remoteArticle;
function applyRemote(cfg){
  if(!cfg) return; REMOTE = window.REMOTE = cfg;
  // elaan (banner)
  const a = cfg.announcement; const ban = $('#annBanner');
  if(a && a.active && tri(a) && localStorage.getItem('siraaj_ann_closed') !== a.id){
    ban.innerHTML = `<span class="no-tr">📢 ${esc(tri(a))}</span>${a.link?` <a href="${esc(a.link)}" target="_blank">›</a>`:''}<button class="bx">✕</button>`;
    ban.classList.remove('hidden'); ban.querySelector('.bx').onclick=()=>{ localStorage.setItem('siraaj_ann_closed', a.id); ban.classList.add('hidden'); };
  } else ban.classList.add('hidden');
  // aaj ka paigham (admin ka)
  if(cfg.daily && tri(cfg.daily)){ $('#ayatUr').textContent = tri(cfg.daily); $('#ayatAr').textContent = cfg.daily.ar || ''; $('#ayatRef').textContent = cfg.daily.ref ? '— '+cfg.daily.ref : ''; }
  // naya content
  const arts = (cfg.articles||[]).map(remoteArticle);
  $('#extraWrap').classList.toggle('hidden', !arts.length);
  $('#extraGrid').innerHTML = arts.map((p,i)=>`<button class="lcard no-tr" data-ra="${i}"><i>${p.emoji}</i><b>${esc(p.title)}</b><small>${esc(p.sub)}</small></button>`).join('');
  $$('#extraGrid [data-ra]').forEach(b=>b.onclick=()=>showReader(arts[+b.dataset.ra]));
  if(typeof SEARCH_IDX!=='undefined') SEARCH_IDX = null;
  // notifications → native
  if(Alarm && cfg.notifications && cfg.notifications.length){
    const list = cfg.notifications.map(n=>{ const x=n[LANG]||n.ro||n.en||{}; return {title:x.title||'', text:x.text||''}; }).filter(x=>x.title||x.text);
    Alarm.configure({remote:list}).catch(()=>{});
  }
  if(cfg.push && cfg.push.active && cfg.push.id && localStorage.getItem('siraaj_push') !== cfg.push.id){
    localStorage.setItem('siraaj_push', cfg.push.id);
    if(Alarm && Alarm.syncNow) Alarm.syncNow().catch(()=>{});
    else { const x = cfg.push[LANG]||cfg.push.ro||{}; if(x.title||x.text) toast('📢 '+(x.title||'')+' — '+(x.text||'')); }
  }
  checkUpdate();
}
async function fetchRemote(){
  try{ const c = JSON.parse(localStorage.getItem('siraaj_remote')||'null'); if(c) applyRemote(c); }catch(e){}
  for(const u of CFG_URLS){
    try{ const r = await fetch(u+'?t='+Date.now(), {cache:'no-store'}); if(!r.ok) continue; const j = await r.json();
      localStorage.setItem('siraaj_remote', JSON.stringify(j)); applyRemote(j); return j; }catch(e){}
  }
  return null;
}

/* ------------------------------------------------------------------ auto update */
async function loadVersion(){ try{ APP_VER = await (await fetch('version.json?t='+Date.now())).json(); }catch(e){} $('#verText').textContent = `Siraaj v${APP_VER.name}`; }
async function checkUpdate(){
  if(!NATIVE && !APP_VER.code) return;
  let latest = null;
  try{ const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`); if(r.ok){ const j=await r.json(); const m=(j.tag_name||'').match(/(\d+)$/);
      latest = {code: m?+m[1]:0, name:(j.tag_name||'').replace(/^v/,''), url:(j.assets||[]).find(a=>/\.apk$/.test(a.name))?.browser_download_url || `https://github.com/${REPO}/releases/latest`}; } }catch(e){}
  if(REMOTE && REMOTE.latest && (!latest || REMOTE.latest.code > latest.code)) latest = {...REMOTE.latest, notes:tri(REMOTE.latest.notes)};
  if(!latest || !APP_VER.code || latest.code <= APP_VER.code) return;
  const b = $('#updBanner');
  b.innerHTML = `<span id="updTxt">🎉 ${esc(T('Naya update aa gaya hai'))} (v${esc(latest.name)})${latest.notes?' — <span class="no-tr">'+esc(latest.notes)+'</span>':''}</span><button class="btn" id="updGo">${esc(T('Update karein'))}</button>`;
  b.classList.remove('hidden');
  $('#updGo').onclick = () => startUpdate(latest.url);
  if(NATIVE && LN && localStorage.getItem('siraaj_upd_notified') !== String(latest.code)){
    localStorage.setItem('siraaj_upd_notified', String(latest.code));
    try{ await LN.schedule({notifications:[{id:777, title:'🪔 Siraaj — '+T('Naya update aa gaya hai'), body:T('Behtar features ke liye naya version download karein'), schedule:{at:new Date(Date.now()+2000)}}]}); }catch(e){}
  }
}

/* App ke andar se update: download + install (Android) */
let updListen = null;
async function startUpdate(url){
  const btn = $('#updGo'), txt = $('#updTxt');
  if(!(NATIVE && Alarm && Alarm.updateApp)){ window.open(url, '_blank'); return; }
  try{
    if(!updListen && Alarm.addListener) updListen = await Alarm.addListener('updateProgress', d => {
      if(d.state==='download'){ txt.textContent = '⬇️ '+T('Download ho raha hai…')+(d.percent>=0?' '+d.percent+'%':''); btn.disabled = true; }
      else if(d.state==='install'){ txt.textContent = '📦 '+T('Install ho raha hai…'); }
      else if(d.state==='confirm'){ txt.textContent = '✅ '+T('"Update" / "Install" dabayein'); btn.disabled = false; btn.textContent = T('Dobara'); }
      else if(String(d.state).startsWith('error')){ txt.textContent = '⚠️ '+T('Download nahin hua — internet check karein'); btn.disabled = false; btn.textContent = T('Browser se'); btn.onclick = () => Alarm.openUrl({url}); }
    });
    const r = await Alarm.updateApp({url});
    if(r && r.needPermission){ txt.textContent = '🔓 '+T('"Allow from this source" ON karein, phir wapas aa kar dobara "Update karein" dabayein'); }
  }catch(e){ Alarm.openUrl ? Alarm.openUrl({url}) : window.open(url,'_blank'); }
}

/* ------------------------------------------------------------------ tones */
const TONES = [
  ['noor','✨ Noor (ghanti)'],['sukoon','🌊 Sukoon'],['fajr','🌅 Fajr Breeze'],['crystal','💎 Crystal'],['rahmah','🤍 Rahmah'],['qandeel','🪔 Qandeel'],
  ['subhanallah','📿 SubhanAllah (Arabic)'],['allahuakbar','🕌 Allahu Akbar (Arabic)'],['astaghfirullah','🤲 Astaghfirullah (Arabic)'],['salawat','🌹 Allahumma salli ala Muhammad'],
  ['custom','📂 Meri tone'],['none','🔇 Sirf vibration']];
const toneAudio = new Audio();
function renderTones(){
  const box=$('#toneChips'); if(!box) return;
  box.innerHTML = TONES.filter(t=>t[0]!=='custom' || S.customTone).map(([id,l])=>`<button class="chip ${S.tone===id?'on':''}" data-tone="${id}">${esc(id==='custom'?(T('📂 Meri tone')+': '+S.customTone):T(l))}</button>`).join('');
  $$('#toneChips [data-tone]').forEach(b=>b.onclick=()=>{ S.tone=b.dataset.tone; save(); renderTones(); syncNative();
    if(S.tone!=='none' && S.tone!=='custom'){ toneAudio.src=`tones/${S.tone}.mp3`; toneAudio.play().catch(()=>{}); }
    toast(T('Tone set ho gayi 🎵')); });
}
$('#toneFile') && ($('#toneFile').onchange = async e => {
  const f=e.target.files[0]; if(!f) return;
  if(f.size > 3*1024*1024) return toast(T('3 MB se chhoti file chunein'));
  if(!Alarm) return toast(T('Yeh Android app mein chalta hai'));
  const b64 = await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(String(fr.result).split(',')[1]); fr.readAsDataURL(f); });
  try{ await Alarm.saveTone({data:b64}); S.customTone=f.name; S.tone='custom'; save(); renderTones(); syncNative(); toast(T('Apni tone set ho gayi 🎵')); }catch(err){ toast(T('Tone save nahin ho saki')); }
});

/* ------------------------------------------------------------------ ADMIN PANEL */
async function sha256(t){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
let adminOK = false, draft = null, adTab = 'ann';
function openAdmin(){ $('#admin').classList.remove('hidden'); adminOK ? renderAdmin() : renderLogin(); }
$('#moreAdmin').onclick = openAdmin;
$('#adClose').onclick = () => $('#admin').classList.add('hidden');
function renderLogin(){
  $('#adBody').innerHTML = `<div class="card"><h3>🔐 Admin Login</h3><p class="muted small">Sirf app ke admin ke liye. Yahan se kiya gaya har change sab phones mein khud pahunch jata hai.</p>
    <div class="row"><input type="password" id="adPw" placeholder="Password"><button class="btn" id="adGo">Login</button></div><p class="muted tiny" id="adMsg"></p></div>`;
  $('#adGo').onclick = async () => {
    const tries = +(sessionStorage.getItem('adTries')||0); if(tries>=5) return $('#adMsg').textContent='Bohat koshishein — app band kar ke dobara kholein.';
    const h = await sha256('siraaj-admin-v1:'+$('#adPw').value);
    if(h===ADMIN_HASH){ adminOK=true; draft = JSON.parse(JSON.stringify(REMOTE || {version:1})); renderAdmin(); }
    else { sessionStorage.setItem('adTries', tries+1); $('#adMsg').textContent='❌ Ghalat password'; vib([60,40,60]); }
  };
}
const L3 = (obj, key, label, rows=2) => `<label class="lbl">${label}</label>` + ['ro','en','ur'].map(l=>`<textarea class="adin ${l==='ur'?'urdu-in':''}" data-k="${key}" data-l="${l}" rows="${rows}" placeholder="${{ro:'Roman Urdu',en:'English',ur:'اردو'}[l]}">${esc((obj&&obj[l])||'')}</textarea>`).join('');
function renderAdmin(){
  draft.announcement = draft.announcement || {id:'', active:false};
  draft.daily = draft.daily || {}; draft.notifications = draft.notifications || []; draft.articles = draft.articles || []; draft.latest = draft.latest || {};
  const tabs = [['ann','📢 Elaan'],['daily','✨ Aaj ka paigham'],['push','⚡ Abhi bhejein'],['notif','🔔 Notifications'],['art','📚 Naya content'],['azaab','🔥 Gunah/Azaab'],['shield','🛡️ Shield alfaaz'],['upd','🔄 Update'],['raw','🧩 JSON'],['key','🔑 GitHub']];
  let body='';
  if(adTab==='ann') body = `<label class="switch"><input type="checkbox" id="adAnnOn" ${draft.announcement.active?'checked':''}><span class="sl"></span><span>Elaan sab ko dikhayein</span></label>${L3(draft.announcement,'announcement','Elaan ka text',2)}<label class="lbl">Link (ikhtiyari)</label><input class="adin1" id="adAnnLink" value="${esc(draft.announcement.link||'')}" placeholder="https://...">`;
  if(adTab==='daily') body = `${L3(draft.daily,'daily','Home par "Aaj ka paigham" (khaali chhorein to app ka apna)',3)}<label class="lbl">Arabic (ikhtiyari)</label><textarea class="adin1 arabic-in" id="adDailyAr" rows="2">${esc(draft.daily.ar||'')}</textarea><label class="lbl">Hawala</label><input class="adin1" id="adDailyRef" value="${esc(draft.daily.ref||'')}">`;
  if(adTab==='notif') body = `<p class="muted small">Yeh paigham sab phones ki yaad-dihani notifications mein shamil ho jayenge.</p>` + draft.notifications.map((n,i)=>`<div class="card adcard"><b>#${i+1}</b><button class="chip" data-delnot="${i}">🗑️</button>${['ro','en','ur'].map(l=>`<input class="adnot ${l==='ur'?'urdu-in':''}" data-i="${i}" data-l="${l}" data-f="title" value="${esc((n[l]||{}).title||'')}" placeholder="Title (${l})"><input class="adnot ${l==='ur'?'urdu-in':''}" data-i="${i}" data-l="${l}" data-f="text" value="${esc((n[l]||{}).text||'')}" placeholder="Text (${l})">`).join('')}</div>`).join('') + `<button class="chip" id="adAddNot">+ Naya notification</button>`;
  if(adTab==='push'){ const P=draft.push||{}; body = `<p class="muted small">Ek khaas paigham jo sab phones par notification ban kar aayega — app band ho tab bhi (taqreeban 45 minute ke andar, jab phone ka agla alarm baje; app khuli ho to foran).</p>`
    + ['ro','en','ur'].map(l=>`<input class="adpush ${l==='ur'?'urdu-in':''}" data-l="${l}" data-f="title" value="${esc((P[l]||{}).title||'')}" placeholder="Title (${l})"><textarea class="adpush ${l==='ur'?'urdu-in':''}" data-l="${l}" data-f="text" rows="2" placeholder="Text (${l})">${esc((P[l]||{}).text||'')}</textarea>`).join('')
    + `<label class="switch"><input type="checkbox" id="adPushGo"><span class="sl"></span><span>Publish par yeh paigham sab ko bhejein (24 ghante tak)</span></label>${P.id?`<p class="muted tiny">Pichhla bheja gaya: ${esc(P.id)}</p>`:''}`; }
  if(adTab==='art') body = `<p class="muted small">Naye mazameen / waqiat / duaen — sab phones ke "Ilm" mein 🆕 Naya content mein aa jayenge.</p>` + draft.articles.map((a,i)=>`<div class="card adcard"><b>${esc(tri(a.title)||'Naya mazmoon')}</b> <button class="chip" data-editart="${i}">✏️</button><button class="chip" data-delart="${i}">🗑️</button></div>`).join('') + `<button class="chip" id="adAddArt">+ Naya mazmoon</button><div id="adArtEdit"></div>`;
  if(adTab==='azaab') body = adAzaabHtml();
  if(adTab==='shield'){ const W=(draft.shield&&draft.shield.words)||[]; body = `<p class="muted small">Yeh alfaaz / websites <b>sab users</b> ke phones mein Bachao Shield se block honge — har app, har jagah. Jitne chahein (hazaron bhi). Har lafz nayi line mein. Website ke liye dot ke saath (example.com).</p><p class="tiny"><b id="adShCount">${W.length}</b> alfaaz</p><textarea id="adShWords" rows="14" class="adin1">${esc(W.join('\n'))}</textarea>`; }
  if(adTab==='upd') body = `<p class="muted small">Naya APK GitHub par release hote hi app khud update ka banner aur notification dikhati hai. Yahan sirf ikhtiyari paigham likhein.</p>${L3(draft.latest.notes||{},'latestnotes','Update ka paigham')}`;
  if(adTab==='raw') body = `<p class="muted small">Advanced: poori config JSON.</p><textarea id="adRaw" rows="18" class="adin1 mono">${esc(JSON.stringify(draft,null,1))}</textarea><button class="chip" id="adRawApply">Apply JSON</button>`;
  if(adTab==='key') body = `<p class="muted small">Publish karne ke liye GitHub token chahiye (sirf aap ke phone mein rahega). github.com → Settings → Developer settings → Fine-grained token → Repository: BACHAO → Permission: <b>Contents: Read and write</b>.</p><input class="adin1" id="adTok" type="password" value="${esc(localStorage.getItem('siraaj_gh_token')||'')}" placeholder="github_pat_..."><button class="chip" id="adTokSave">Save token</button>`;
  $('#adBody').innerHTML = `<div class="chips adtabs">${tabs.map(([k,l])=>`<button class="chip ${adTab===k?'on':''}" data-adt="${k}">${l}</button>`).join('')}</div><div class="card">${body}</div>
    <button class="btn wide" id="adPublish">🚀 Sab phones mein publish karein</button><p class="muted tiny center" id="adStatus">${REMOTE?'Abhi live config: v'+(REMOTE.version||1):''}</p>`;
  $$('[data-adt]').forEach(b=>b.onclick=()=>{ collect(); adTab=b.dataset.adt; renderAdmin(); });
  const on=(id,f)=>{ const e=$(id); if(e) e.onclick=f; };
  on('#adAddNot', ()=>{ collect(); draft.notifications.push({ro:{},en:{},ur:{}}); renderAdmin(); });
  $$('[data-delnot]').forEach(b=>b.onclick=()=>{ collect(); draft.notifications.splice(+b.dataset.delnot,1); renderAdmin(); });
  on('#adAddArt', ()=>{ collect(); draft.articles.push({id:'a'+Date.now(), emoji:'🆕', title:{}, sub:{}, items:[{h:{},t:{},ar:'',ref:''}]}); renderAdmin(); editArt(draft.articles.length-1); });
  $$('[data-editart]').forEach(b=>b.onclick=()=>editArt(+b.dataset.editart));
  $$('[data-delart]').forEach(b=>b.onclick=()=>{ if(confirm('Delete?')){ collect(); draft.articles.splice(+b.dataset.delart,1); renderAdmin(); } });
  on('#adRawApply', ()=>{ try{ draft=JSON.parse($('#adRaw').value); toast('JSON apply ✅'); renderAdmin(); }catch(e){ toast('JSON ghalat hai: '+e.message); } });
  on('#adTokSave', ()=>{ localStorage.setItem('siraaj_gh_token', $('#adTok').value.trim()); toast('Token save ✅'); });
  on('#adPublish', publish);
  if(adTab==='azaab') bindAzaab();
  const sw=$('#adShWords'); if(sw) sw.oninput=()=>{ $('#adShCount').textContent = sw.value.split(/[,\n]/).map(x=>x.trim()).filter(x=>x.length>=2).length; };
}

/* ------------------------------------------------------------------ Gunah / Azaab editor */
let azKind = 'gunah', azEdit = -1;
const AZ_SCENES = [['fire','🔥 Aag'],['grave','⚰️ Qabr'],['river','🩸 Khoon ki nehar'],['stone','🪨 Patthar'],['pain','⚠️ Takleef'],['dark','🌑 Andhera'],['chain','⛓️ Zanjeer'],['scale','⚖️ Mizaan'],['light','✨ Noor'],['garden','🌳 Jannat']];
function adAzaabHtml(){
  if(!draft.azaab){ return `<p class="muted small">⏳ Load ho raha hai…</p>`; }
  const L = draft.azaab[azKind] = draft.azaab[azKind] || [];
  const f = (k, label, val, rows=1, cls='') => `<label class="lbl">${label}</label>` + (rows>1 ? `<textarea class="adin1 azf ${cls}" data-f="${k}" rows="${rows}">${esc(val||'')}</textarea>` : `<input class="adin1 azf ${cls}" data-f="${k}" value="${esc(val||'')}">`);
  let ed = '';
  if(azEdit>=0 && L[azEdit]){ const g = L[azEdit];
    ed = `<div class="card adcard"><b>✏️ ${esc(g.t||'Naya')}</b>
      <label class="switch"><input type="checkbox" class="azf" data-f="off" ${g.off?'checked':''}><span class="sl"></span><span>Chhupa dein (app mein na dikhe)</span></label>
      ${f('e','Emoji',g.e)}<label class="lbl">Animation (scene)</label><select class="adin1 azf" data-f="scene">${AZ_SCENES.map(([v,l])=>`<option value="${v}" ${g.scene===v?'selected':''}>${l}</option>`).join('')}</select>
      ${f('t', azKind==='gunah'?'Gunah ka naam':'Neki ka naam', g.t)}
      ${azKind==='gunah' ? f('intro','Taaruf (chhota)',g.intro,2) : ''}
      ${f('ar','Arabic (ayat/hadees — ikhtiyari)',g.ar,2,'arabic-in')}
      ${azKind==='gunah' ? f('tr','Tarjuma',g.tr,2)+f('arRef','Hawala (ayat/hadees)',g.arRef)+f('azaab','⚠️ Azaab (Quran/Hadees se)',g.azaab,4)+f('azRef','Azaab ka hawala',g.azRef)+f('bachao','✅ Bachne ka tareeqa (har nukta nayi line mein)',(g.bachao||[]).join('\n'),5)+f('sawab','🌟 Bachne ka inaam / sawab',g.sawab,3)+f('sawabRef','Sawab ka hawala',g.sawabRef)
        : f('sawab','🌟 Sawab',g.sawab,3)+f('ref','Hawala',g.ref)+f('kaise','✅ Kaise karein (har nukta nayi line mein)',(g.kaise||[]).join('\n'),4)}
      <div class="row"><button class="chip" id="azDone">✅ Done</button></div></div>`; }
  return `<div class="chips"><button class="chip ${azKind==='gunah'?'on':''}" data-azk="gunah">🔥 Gunah (${(draft.azaab.gunah||[]).length})</button><button class="chip ${azKind==='neki'?'on':''}" data-azk="neki">🌟 Nekiyan (${(draft.azaab.neki||[]).length})</button></div>
    <p class="muted tiny">Yahan har gunah ka azaab, bachne ka tareeqa aur sawab badlein, naya add karein ya hatayein. Publish ke baad sab phones mein (aur Shield ki block screen par bhi) yahi dikhega. Sirf Quran aur sahih ahadees ke hawale likhein.</p>
    ${L.map((g,i)=>`<div class="card adcard"><b>${esc(g.e||'')} ${esc(g.t||'—')}</b>${g.off?' <small class="muted">(chhupa)</small>':''}<br><button class="chip" data-aze="${i}">✏️</button><button class="chip" data-azu="${i}">⬆️</button><button class="chip" data-azd="${i}">🗑️</button></div>${azEdit===i?ed:''}`).join('')}
    <button class="chip" id="azAdd">+ Naya ${azKind==='gunah'?'gunah':'neki'}</button> <button class="chip" id="azReset">↩️ App ka asal mazmoon wapas</button>`;
}
function collectAz(){
  if(azEdit<0 || !draft.azaab || !draft.azaab[azKind] || !draft.azaab[azKind][azEdit]) return;
  const g = draft.azaab[azKind][azEdit];
  $$('.azf').forEach(x=>{ const k=x.dataset.f;
    if(k==='off') g.off = x.checked;
    else if(k==='bachao' || k==='kaise') g[k] = x.value.split('\n').map(y=>y.trim()).filter(Boolean);
    else g[k] = x.value; });
}
function bindAzaab(){
  if(!draft.azaab){ (window.loadAZdefault ? window.loadAZdefault() : Promise.resolve({gunah:[],neki:[]})).then(d=>{ draft.azaab = d; renderAdmin(); }); return; }
  const re = () => { collect(); renderAdmin(); };
  $$('[data-azk]').forEach(b=>b.onclick=()=>{ collectAz(); azKind=b.dataset.azk; azEdit=-1; re(); });
  $$('[data-aze]').forEach(b=>b.onclick=()=>{ collectAz(); azEdit = azEdit===+b.dataset.aze ? -1 : +b.dataset.aze; re(); });
  $$('[data-azu]').forEach(b=>b.onclick=()=>{ collectAz(); const i=+b.dataset.azu, L=draft.azaab[azKind]; if(i>0){ [L[i-1],L[i]]=[L[i],L[i-1]]; azEdit=-1; } re(); });
  $$('[data-azd]').forEach(b=>b.onclick=()=>{ if(confirm('Delete?')){ draft.azaab[azKind].splice(+b.dataset.azd,1); azEdit=-1; re(); } });
  const add=$('#azAdd'); if(add) add.onclick=()=>{ collectAz(); const L=draft.azaab[azKind]; L.push(azKind==='gunah'?{id:'g'+Date.now(),e:'⚠️',scene:'fire',t:'',bachao:[]}:{id:'n'+Date.now(),e:'🌟',scene:'light',t:'',kaise:[]}); azEdit=L.length-1; re(); };
  const rs=$('#azReset'); if(rs) rs.onclick=async()=>{ if(confirm('Admin ki saari tabdeeliyan hata kar app ka asal mazmoon wapas?')){ draft.azaab = await window.loadAZdefault(); azEdit=-1; re(); } };
  const dn=$('#azDone'); if(dn) dn.onclick=()=>{ collectAz(); azEdit=-1; re(); };
}
let artIdx = -1;
function editArt(i){
  artIdx = i; const a = draft.articles[i];
  $('#adArtEdit').innerHTML = `<div class="card adcard"><label class="lbl">Emoji</label><input class="adin1" id="adArtEmoji" value="${esc(a.emoji||'🆕')}">${L3(a.title,'art.title','Unwan (title)',1)}${L3(a.sub,'art.sub','Chhota tafsili jumla',1)}`
    + a.items.map((it,k)=>`<div class="card adcard"><b>Hissa ${k+1}</b> <button class="chip" data-delit="${k}">🗑️</button>${L3(it.h,'it.h.'+k,'Heading',1)}${L3(it.t,'it.t.'+k,'Text',4)}<label class="lbl">Arabic (ikhtiyari)</label><textarea class="adin1 arabic-in" data-itar="${k}" rows="2">${esc(it.ar||'')}</textarea><label class="lbl">Hawala (maakhaz)</label><input class="adin1" data-itref="${k}" value="${esc(it.ref||'')}"></div>`).join('')
    + `<button class="chip" id="adAddIt">+ Hissa</button></div>`;
  $('#adAddIt').onclick = ()=>{ collect(); a.items.push({h:{},t:{},ar:'',ref:''}); editArt(i); };
  $$('[data-delit]').forEach(b=>b.onclick=()=>{ collect(); a.items.splice(+b.dataset.delit,1); editArt(i); });
}
function collect(){
  const g = id => $(id);
  if(typeof collectAz==='function') collectAz();
  if(g('#adShWords')){ draft.shield = draft.shield || {}; draft.shield.words = [...new Set(g('#adShWords').value.split(/[,\n]/).map(x=>x.trim().toLowerCase()).filter(x=>x.length>=2))]; }
  if(g('#adAnnOn')){ draft.announcement.active = g('#adAnnOn').checked; draft.announcement.link = g('#adAnnLink').value.trim(); }
  $$('.adin').forEach(t=>{ const k=t.dataset.k, l=t.dataset.l, v=t.value;
    if(k==='announcement'){ draft.announcement[l]=v; }
    else if(k==='daily'){ draft.daily[l]=v; }
    else if(k==='latestnotes'){ draft.latest.notes = draft.latest.notes||{}; draft.latest.notes[l]=v; }
    else if(artIdx>=0 && draft.articles[artIdx]){ const a=draft.articles[artIdx];
      if(k==='art.title'){ a.title=a.title||{}; a.title[l]=v; } else if(k==='art.sub'){ a.sub=a.sub||{}; a.sub[l]=v; }
      else if(k.startsWith('it.')){ const [, f, n] = k.split('.'); a.items[+n][f] = a.items[+n][f]||{}; a.items[+n][f][l]=v; } } });
  if(g('#adDailyAr')){ draft.daily.ar=g('#adDailyAr').value; draft.daily.ref=g('#adDailyRef').value; }
  if($$('.adpush').length){ draft.push = draft.push || {}; $$('.adpush').forEach(t=>{ draft.push[t.dataset.l]=draft.push[t.dataset.l]||{}; draft.push[t.dataset.l][t.dataset.f]=t.value; }); if(g('#adPushGo') && g('#adPushGo').checked){ draft.push.id='p'+Date.now(); draft.push.active=true; draft.push.until=Date.now()+DAY; } }
  $$('.adnot').forEach(t=>{ const n=draft.notifications[+t.dataset.i]; n[t.dataset.l]=n[t.dataset.l]||{}; n[t.dataset.l][t.dataset.f]=t.value; });
  if(artIdx>=0 && draft.articles[artIdx]){ const a=draft.articles[artIdx]; if(g('#adArtEmoji')) a.emoji=g('#adArtEmoji').value;
    $$('[data-itar]').forEach(t=>a.items[+t.dataset.itar].ar=t.value); $$('[data-itref]').forEach(t=>a.items[+t.dataset.itref].ref=t.value); }
}
const b64utf8 = s => btoa(unescape(encodeURIComponent(s)));
async function publish(){
  collect();
  const tok = localStorage.getItem('siraaj_gh_token'); if(!tok){ adTab='key'; renderAdmin(); return toast('Pehle GitHub token save karein 🔑'); }
  if(draft.announcement && draft.announcement.active) draft.announcement.id = 'a'+Date.now();
  draft.version = (draft.version||0)+1; draft.updated = new Date().toISOString();
  const st=$('#adStatus'); st.textContent='⏳ Publish ho raha hai…';
  const api = `https://api.github.com/repos/${REPO}/contents/${CFG_PATH}`;
  const H = {Authorization:'Bearer '+tok, Accept:'application/vnd.github+json'};
  try{
    let sha; const g = await fetch(api+'?ref=main', {headers:H}); if(g.ok) sha = (await g.json()).sha;
    const r = await fetch(api, {method:'PUT', headers:{...H,'Content-Type':'application/json'}, body: JSON.stringify({message:`Admin update v${draft.version}`, content:b64utf8(JSON.stringify(draft,null,1)), sha, branch:'main'})});
    if(!r.ok){ const j=await r.json().catch(()=>({})); throw new Error(j.message||('HTTP '+r.status)); }
    localStorage.setItem('siraaj_remote', JSON.stringify(draft)); applyRemote(draft);
    st.textContent = `✅ Publish ho gaya (v${draft.version}). Sab phones mein agli dafa app kholne par (taqreeban 5 minute mein) pahunch jayega.`; confetti();
  }catch(e){ st.textContent = '❌ '+e.message+' — token aur internet check karein.'; draft.version--; }
}

/* ------------------------------------------------------------------ init */
loadVersion().then(fetchRemote);
setInterval(fetchRemote, 30*60000);
renderTones();
