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
async function checkUpdate(manual){
  if(!NATIVE && !APP_VER.code){ if(manual) toast(T('Update sirf Android app mein')); return; }
  let latest = null;
  try{ const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`); if(r.ok){ const j=await r.json(); const m=(j.tag_name||'').match(/(\d+)$/);
      latest = {code: m?+m[1]:0, name:(j.tag_name||'').replace(/^v/,''), url:(j.assets||[]).find(a=>/\.apk$/.test(a.name))?.browser_download_url || `https://github.com/${REPO}/releases/latest`}; } }catch(e){}
  if(REMOTE && REMOTE.latest && (!latest || REMOTE.latest.code > latest.code)) latest = {...REMOTE.latest, notes:tri(REMOTE.latest.notes)};
  if(!latest || !APP_VER.code || latest.code <= APP_VER.code){ if(manual) toast(latest ? '✅ '+T('Aap ke paas sab se naya version hai')+' (v'+APP_VER.name+')' : T('Internet check karein')); return; }
  const b = $('#updBanner');
  b.innerHTML = `<span id="updTxt">🎉 ${esc(T('Naya update aa gaya hai'))} (v${esc(latest.name)})${latest.notes?' — <span class="no-tr">'+esc(latest.notes)+'</span>':''}</span><button class="btn" id="updGo">${esc(T('Update karein'))}</button>`;
  b.classList.remove('hidden');
  $('#updGo').onclick = () => startUpdate(latest.url);
  window.LATEST_UPD = latest; if(window.showUpdSheet) window.showUpdSheet(latest, manual);
  if(NATIVE && LN && localStorage.getItem('siraaj_upd_notified') !== String(latest.code)){
    localStorage.setItem('siraaj_upd_notified', String(latest.code));
    try{ await LN.schedule({notifications:[{id:777, title:'🪔 Siraaj — '+T('Naya update aa gaya hai'), body:T('Behtar features ke liye naya version download karein'), schedule:{at:new Date(Date.now()+2000)}}]}); }catch(e){}
  }
}

/* App ke andar se update: download + install (Android) */
let updListen = null;
async function startUpdate(url){
  const btn = $('#updGo') || document.createElement('button'), txt = $('#updTxt') || document.createElement('span');
  if(!(NATIVE && Alarm && Alarm.updateApp)){ window.open(url, '_blank'); return; }
  try{
    if(!updListen && Alarm.addListener) updListen = await Alarm.addListener('updateProgress', d => {
      window.updSheetProgress && window.updSheetProgress(d);
      if(d.state==='download'){ txt.textContent = '⬇️ '+T('Download ho raha hai…')+(d.percent>=0?' '+d.percent+'%':''); btn.disabled = true; }
      else if(d.state==='install'){ txt.textContent = '📦 '+T('Install ho raha hai…'); }
      else if(d.state==='confirm'){ txt.textContent = '✅ '+T('"Update" / "Install" dabayein'); btn.disabled = false; btn.textContent = T('Dobara'); }
      else if(String(d.state).startsWith('error')){ txt.textContent = '⚠️ '+T('Download nahin hua — internet check karein'); btn.disabled = false; btn.textContent = T('Browser se'); btn.onclick = () => Alarm.openUrl({url}); }
    });
    const r = await Alarm.updateApp({url});
    if(r && r.needPermission){ window.updSheetProgress && window.updSheetProgress({state:'perm'}); txt.textContent = '🔓 '+T('"Allow from this source" ON karein, phir wapas aa kar dobara "Update karein" dabayein'); }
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
    if(h===ADMIN_HASH || (REMOTE && REMOTE.adminHash && h===REMOTE.adminHash) || h===localStorage.getItem('siraaj_admin_hash')){ adminOK=true; draft = JSON.parse(JSON.stringify(REMOTE || {version:1})); renderAdmin(); }
    else { sessionStorage.setItem('adTries', tries+1); $('#adMsg').textContent='❌ Ghalat password'; vib([60,40,60]); }
  };
}
const L3 = (obj, key, label, rows=2) => `<label class="lbl">${label}</label>` + ['ro','en','ur'].map(l=>`<textarea class="adin ${l==='ur'?'urdu-in':''}" data-k="${key}" data-l="${l}" rows="${rows}" placeholder="${{ro:'Roman Urdu',en:'English',ur:'اردو'}[l]}">${esc((obj&&obj[l])||'')}</textarea>`).join('');
function renderAdmin(){
  draft.announcement = draft.announcement || {id:'', active:false};
  draft.daily = draft.daily || {}; draft.notifications = draft.notifications || []; draft.articles = draft.articles || []; draft.latest = draft.latest || {};
  const tabs = [['ann','📢 Elaan'],['daily','✨ Aaj ka paigham'],['push','⚡ Abhi bhejein'],['notif','🔔 Notifications'],['art','📚 Naya content'],['popup','💬 App khulte hi paigham'],['design','🎨 Design'],['quiz','❓ Quiz'],['azaab','🎬 Gunah/Jannat/Aakhirat'],['shield','🛡️ Shield alfaaz'],['sukoon','🎵 Sukoon/Naat'],['upd','🔄 Update'],['raw','🧩 JSON'],['key','🔑 Password/Token']];
  let body='';
  if(adTab==='ann') body = `<label class="switch"><input type="checkbox" id="adAnnOn" ${draft.announcement.active?'checked':''}><span class="sl"></span><span>Elaan sab ko dikhayein</span></label>${L3(draft.announcement,'announcement','Elaan ka text',2)}<label class="lbl">Link (ikhtiyari)</label><input class="adin1" id="adAnnLink" value="${esc(draft.announcement.link||'')}" placeholder="https://...">`;
  if(adTab==='daily') body = `${L3(draft.daily,'daily','Home par "Aaj ka paigham" (khaali chhorein to app ka apna)',3)}<label class="lbl">Arabic (ikhtiyari)</label><textarea class="adin1 arabic-in" id="adDailyAr" rows="2">${esc(draft.daily.ar||'')}</textarea><label class="lbl">Hawala</label><input class="adin1" id="adDailyRef" value="${esc(draft.daily.ref||'')}">`;
  if(adTab==='notif') body = `<p class="muted small">Yeh paigham sab phones ki yaad-dihani notifications mein shamil ho jayenge.</p>` + draft.notifications.map((n,i)=>`<div class="card adcard"><b>#${i+1}</b><button class="chip" data-delnot="${i}">🗑️</button>${['ro','en','ur'].map(l=>`<input class="adnot ${l==='ur'?'urdu-in':''}" data-i="${i}" data-l="${l}" data-f="title" value="${esc((n[l]||{}).title||'')}" placeholder="Title (${l})"><input class="adnot ${l==='ur'?'urdu-in':''}" data-i="${i}" data-l="${l}" data-f="text" value="${esc((n[l]||{}).text||'')}" placeholder="Text (${l})">`).join('')}</div>`).join('') + `<button class="chip" id="adAddNot">+ Naya notification</button>`;
  if(adTab==='push'){ const P=draft.push||{}; body = `<p class="muted small">Ek khaas paigham jo sab phones par notification ban kar aayega — app band ho tab bhi (taqreeban 45 minute ke andar, jab phone ka agla alarm baje; app khuli ho to foran).</p>`
    + ['ro','en','ur'].map(l=>`<input class="adpush ${l==='ur'?'urdu-in':''}" data-l="${l}" data-f="title" value="${esc((P[l]||{}).title||'')}" placeholder="Title (${l})"><textarea class="adpush ${l==='ur'?'urdu-in':''}" data-l="${l}" data-f="text" rows="2" placeholder="Text (${l})">${esc((P[l]||{}).text||'')}</textarea>`).join('')
    + `<label class="switch"><input type="checkbox" id="adPushGo"><span class="sl"></span><span>Publish par yeh paigham sab ko bhejein (24 ghante tak)</span></label>${P.id?`<p class="muted tiny">Pichhla bheja gaya: ${esc(P.id)}</p>`:''}`; }
  if(adTab==='art') body = `<p class="muted small">Naye mazameen / waqiat / duaen — sab phones ke "Ilm" mein 🆕 Naya content mein aa jayenge.</p>` + draft.articles.map((a,i)=>`<div class="card adcard"><b>${esc(tri(a.title)||'Naya mazmoon')}</b> <button class="chip" data-editart="${i}">✏️</button><button class="chip" data-delart="${i}">🗑️</button></div>`).join('') + `<button class="chip" id="adAddArt">+ Naya mazmoon</button><div id="adArtEdit"></div>`;
  if(adTab==='azaab') body = adAzaabHtml();
  if(adTab==='quiz'){ const Z = draft.quiz = draft.quiz || {questions:[]}; Z.questions = Z.questions || [];
    const tq = q => (q.q && (q.q.ro||q.q.en||q.q.ur)) || '—';
    let ed = ''; const qq = Z.questions[qzEdit];
    if(qq){ const oL = {ro:(qq.o&&qq.o.ro||[]).join('\n'), en:(qq.o&&qq.o.en||[]).join('\n'), ur:(qq.o&&qq.o.ur||[]).join('\n')};
      ed = `<div class="card adcard"><b>✏️ Sawal ${qzEdit+1}</b>${L3(qq.q||{},'qzq','Sawal',2)}${L3(oL,'qzo','4 jawab (har jawab nayi line mein — tarteeb teeno zubanon mein ek jaisi)',4)}
        <label class="lbl">Sahi jawab kaun sa hai?</label><select class="adin1" id="qzA">${[0,1,2,3].map(i=>`<option value="${i}" ${(+qq.a||0)===i?'selected':''}>${i+1}${['st','nd','rd','th'][i]} (line ${i+1})</option>`).join('')}</select>
        <label class="lbl">Mauzoo</label><select class="adin1" id="qzC">${['quran','nabi','sahaba','anbiya','ibadat','aqeedah','akhlaq'].map(c=>`<option ${qq.cat===c?'selected':''}>${c}</option>`).join('')}</select>
        <label class="switch"><input type="checkbox" id="qzK" ${qq.kid?'checked':''}><span class="sl"></span><span>Bachon ke liye aasan</span></label>
        ${L3(qq.x||{},'qzx','Wazahat / hawala (ikhtiyari)',2)}<div class="row"><button class="chip" id="qzDone">✅ Done</button></div></div>`; }
    body = `<p class="muted small">Yahan naye quiz sawal add karein — publish ke baad sab users ke "Quiz aur Games" mein aa jayenge. App ke apne 41 sawal bhi saath chalte rahenge.</p>
      <label class="switch"><input type="checkbox" id="qzRep" ${Z.replace?'checked':''}><span class="sl"></span><span>Sirf mere (admin ke) sawal dikhayein</span></label>
      ${Z.questions.map((q,i)=>`<div class="card adcard"><b>${i+1}. ${esc(tq(q))}</b><br><button class="chip" data-qze="${i}">✏️</button><button class="chip" data-qzd="${i}">🗑️</button></div>${qzEdit===i?ed:''}`).join('')}
      <button class="chip" id="qzAdd">+ Naya sawal</button>`; }
  if(adTab==='sukoon'){ const N = draft.naats = draft.naats || []; const hide = draft.hideSections = draft.hideSections || [];
    const secs = [['islami-zindagi','🌙 Islami Zindagi'],['halal-haram','⚖️ Halal/Haram'],['masail-mard','👨 Mardon ke Masail'],['masail-aurat','👩 Auraton ke Masail']];
    body = `<p class="muted small">Sukoon ki awaazein (barish, parinde, chashma…) app mein pehle se hain. Yahan aap apni pasand ki <b>bina music wali naat</b> (jiski ijazat ho) URL ke zariye sab users ke liye add kar sakte hain.</p>
      <h3>🕌 Naat / nasheed (URL)</h3>
      ${N.map((n,i)=>`<div class="card adcard"><input class="adin1" data-naatn="${i}" value="${esc(n.name||'')}" placeholder="Naam (jaise: Tajdar-e-Haram)"><input class="adin1" data-naatu="${i}" value="${esc(n.url||'')}" placeholder="https://...mp3"><button class="chip" data-delnaat="${i}">🗑️ Hatao</button></div>`).join('')}
      <button class="chip" id="adAddNaat">+ Naat add karein</button>
      <p class="tiny muted">Direct mp3 link chahiye (archive.org jaisi free site se, jiski ijazat ho). YouTube ka link nahin chalega.</p>
      <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
      <h3>📚 Ilm ke hisse</h3><p class="muted small">Jo tick hatayenge woh Ilm mein chhup jayega.</p>
      ${secs.map(([id,lbl])=>`<label class="switch"><input type="checkbox" data-sec="${id}" ${hide.includes(id)?'':'checked'}><span class="sl"></span><span>${lbl}</span></label>`).join('')}`; }
  if(adTab==='design'){ const U = draft.ui = draft.ui || {}; body = `<p class="muted small">Sab users ke liye default design (jo user khud Settings mein badal le, us ke liye uska apna).</p>
    <label class="lbl">Rang (theme)</label><select class="adin1" id="adUiPal">${[['emerald','💚 Zumurrud (Hara)'],['midnight','🌙 Raat aur Sona'],['royal','👑 Shahi Jamni'],['sunset','🌅 Maghrib'],['ocean','🌊 Samandar']].map(([v,l])=>`<option value="${v}" ${(U.palette||'emerald')===v?'selected':''}>${l}</option>`).join('')}</select>
    <label class="lbl">Background animation</label><select class="adin1" id="adUiFx">${[['stars','✨ Sitare'],['lanterns','🏮 Qandeel'],['noor','🌟 Noor ke zarre'],['rain','💧 Rehmat ki boondein'],['off','⭕ Band']].map(([v,l])=>`<option value="${v}" ${(U.bgfx||'stars')===v?'selected':''}>${l}</option>`).join('')}</select>
    ${L3(U.greet||{},'uigreet','Home ke salam card mein chalne wali lines (har line nayi line mein)',5)}`; }
  if(adTab==='popup'){ const P = draft.popup = draft.popup || {}; body = `<p class="muted small">Jo aap yahan likhenge woh <b>app kholte hi</b> sab users ko khoobsurat animation ke saath dikhega.</p>
    <label class="switch"><input type="checkbox" id="adPopOn" ${P.active?'checked':''}><span class="sl"></span><span>Paigham ON</span></label>
    <label class="lbl">Emoji</label><input class="adin1" id="adPopE" value="${esc(P.e||'🌙')}">
    ${L3(P.title||{},'poptitle','Heading',1)}${L3(P.text||{},'poptext','Paigham',4)}${L3(P.btn||{},'popbtn','Button ka text (ikhtiyari)',1)}
    <label class="lbl">Button ka link (ikhtiyari — website, YouTube, WhatsApp)</label><input class="adin1" id="adPopLink" value="${esc(P.link||'')}" placeholder="https://...">
    <label class="lbl">Kab dikhe?</label><select class="adin1" id="adPopEvery"><option value="open" ${P.every!=='once'?'selected':''}>Har dafa app khulne par</option><option value="once" ${P.every==='once'?'selected':''}>Har user ko sirf ek dafa</option></select>
    <label class="lbl">Animation</label><select class="adin1" id="adPopAnim">${[['stars','✨ Sitare'],['confetti','🎉 Confetti'],['lanterns','🏮 Qandeel'],['hearts','💚 Dil']].map(([v,l])=>`<option value="${v}" ${P.anim===v?'selected':''}>${l}</option>`).join('')}</select>
    <button class="chip" id="adPopTest" style="margin-top:10px">👁️ Abhi dekhein</button>`; }
  if(adTab==='shield'){ const W=(draft.shield&&draft.shield.words)||[]; body = `<p class="muted small">Yeh alfaaz / websites <b>sab users</b> ke phones mein Bachao Shield se block honge — har app, har jagah. Jitne chahein (hazaron bhi). Har lafz nayi line mein. Website ke liye dot ke saath (example.com).</p><p class="tiny"><b id="adShCount">${W.length}</b> alfaaz</p><textarea id="adShWords" rows="14" class="adin1">${esc(W.join('\n'))}</textarea>`; }
  if(adTab==='upd') body = `<p class="muted small">Naya APK GitHub par release hote hi app khud update ka banner aur notification dikhati hai. Yahan sirf ikhtiyari paigham likhein.</p>${L3(draft.latest.notes||{},'latestnotes','Update ka paigham')}`;
  if(adTab==='raw') body = `<p class="muted small">Advanced: poori config JSON.</p><textarea id="adRaw" rows="18" class="adin1 mono">${esc(JSON.stringify(draft,null,1))}</textarea><button class="chip" id="adRawApply">Apply JSON</button>`;
  if(adTab==='key') body = `<h3>🔐 Admin password badlein</h3><p class="muted small">Apna aasan password rakhein (kam az kam 4 huroof). Publish ke baad sab phones mein yahi password chalega.</p><input class="adin1" id="adNewPw" type="text" placeholder="Naya password" autocomplete="off"><button class="chip" id="adPwSave">💾 Password set karein</button><hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><h3>🔑 GitHub token</h3><p class="muted small">Publish karne ke liye GitHub token chahiye (sirf aap ke phone mein rahega). github.com → Settings → Developer settings → Fine-grained token → Repository: BACHAO → Permission: <b>Contents: Read and write</b>.</p><input class="adin1" id="adTok" type="password" value="${esc(localStorage.getItem('siraaj_gh_token')||'')}" placeholder="github_pat_..."><button class="chip" id="adTokSave">Save token</button>`;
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
  on('#adAddNaat', ()=>{ collect(); draft.naats = draft.naats || []; draft.naats.push({name:'', url:''}); renderAdmin(); });
  $$('[data-delnaat]').forEach(b=>b.onclick=()=>{ collect(); draft.naats.splice(+b.dataset.delnaat,1); renderAdmin(); });
  on('#adPublish', publish);
  on('#adPwSave', async ()=>{ const v=($('#adNewPw').value||'').trim(); if(v.length<4) return toast('Kam az kam 4 huroof'); const h = await sha256('siraaj-admin-v1:'+v); draft.adminHash = h; localStorage.setItem('siraaj_admin_hash', h); toast('✅ Password set — ab Publish dabayein'); });
  on('#adPopTest', ()=>{ collect(); window.showPopup && window.showPopup(draft.popup, true); });
  if(adTab==='azaab') bindAzaab();
  if(adTab==='quiz'){ const reQ=()=>{ collect(); renderAdmin(); };
    $$('[data-qze]').forEach(b=>b.onclick=()=>{ collect(); qzEdit = qzEdit===+b.dataset.qze ? -1 : +b.dataset.qze; renderAdmin(); });
    $$('[data-qzd]').forEach(b=>b.onclick=()=>{ if(confirm('Delete?')){ collect(); draft.quiz.questions.splice(+b.dataset.qzd,1); qzEdit=-1; renderAdmin(); } });
    on('#qzAdd', ()=>{ collect(); draft.quiz.questions.push({id:'a'+Date.now(), cat:'ibadat', a:0, q:{}, o:{ro:[],en:[],ur:[]}, x:{}}); qzEdit = draft.quiz.questions.length-1; renderAdmin(); });
    on('#qzDone', ()=>{ collect(); qzEdit=-1; renderAdmin(); }); }
  const sw=$('#adShWords'); if(sw) sw.oninput=()=>{ $('#adShCount').textContent = sw.value.split(/[,\n]/).map(x=>x.trim()).filter(x=>x.length>=2).length; };
}

/* ------------------------------------------------------------------ Gunah / Azaab / Jannat / Jahannam / Qayamat editor */
let azKind = 'gunah', azEdit = -1, azEdLang = 'ro', qzEdit = -1;
const AZ_KINDS = [['gunah','🔥 Gunah'],['neki','🌟 Nekiyan'],['jannat','🌴 Jannat'],['jahannam','🌋 Jahannam'],['qayamat','⏳ Qabr/Qayamat']];
const AZ_SCENES = [['fire','🔥 Aag'],['boil','♨️ Khaulta paani'],['grave','⚰️ Qabr'],['river','🩸 Khoon ki nehar'],['stone','🪨 Patthar'],['pain','⚠️ Takleef'],['dark','🌑 Andhera'],['chain','⛓️ Zanjeer'],['scale','⚖️ Mizaan'],['sun','☀️ Hashr ka suraj'],['bridge','🌉 Pul-Siraat'],['light','✨ Noor'],['garden','🌳 Jannat ka baagh'],['palace','🏰 Jannat ka mahal']];
const AZ_FIELDS = {
  gunah:   [['t','Gunah ka naam',1],['intro','Taaruf',2],['ar','Arabic ayat/hadees',2,'x'],['tr','Tarjuma',2],['arRef','Hawala',1,'x'],['azaab','⚠️ Azaab (Quran/Hadees se)',4],['azRef','Azaab ka hawala',1,'x'],['bachao','✅ Bachne ka tareeqa (har nukta nayi line)',5,'list'],['sawab','🌟 Bachne ka inaam',3],['sawabRef','Inaam ka hawala',1,'x']],
  neki:    [['t','Neki ka naam',1],['ar','Arabic',2,'x'],['sawab','🌟 Sawab',3],['ref','Hawala',1,'x'],['kaise','✅ Kaise karein (har nukta nayi line)',4,'list']],
  jannat:  [['t','Manzar ka naam',1],['ar','Arabic ayat',2,'x'],['tr','Tarjuma',2],['arRef','Ayat ka hawala',1,'x'],['desc','Manzar (Quran/Hadees se)',4],['ref','Hawala',1,'x'],['sabaq','💡 Sabaq',2]]
};
AZ_FIELDS.jahannam = AZ_FIELDS.jannat; AZ_FIELDS.qayamat = AZ_FIELDS.jannat;
const azVal = (v, list) => { if(v==null) return list?[]:''; if(typeof v==='string' || Array.isArray(v)) return azEdLang==='ro' ? v : (list?[]:''); return v[azEdLang] || (list?[]:''); };
function adAzaabHtml(){
  if(!draft.azaab){ return `<p class="muted small">⏳ Load ho raha hai…</p>`; }
  const L = draft.azaab[azKind] = draft.azaab[azKind] || [];
  const tL = v => !v ? '' : (typeof v==='string' ? v : (v.ro||v.en||v.ur||''));
  let ed = '';
  if(azEdit>=0 && L[azEdit]){ const g = L[azEdit];
    const fld = ([k,label,rows,kind]) => { const glob = kind==='x', list = kind==='list';
      const val = glob ? (g[k]||'') : (list ? azVal(g[k],true).join('\n') : azVal(g[k]));
      const cls = `adin1 azf ${k==='ar'?'arabic-in':''} ${!glob && azEdLang==='ur'?'urdu-in':''}`;
      return `<label class="lbl">${label}${glob?'':' <small class="muted">('+{ro:'Roman Urdu',ur:'اردو',en:'English'}[azEdLang]+')</small>'}</label>` + (rows>1 ? `<textarea class="${cls}" data-f="${k}" data-kind="${kind||''}" rows="${rows}">${esc(val)}</textarea>` : `<input class="${cls}" data-f="${k}" data-kind="${kind||''}" value="${esc(val)}">`); };
    const au = typeof g.audio==='string' ? g.audio : ((g.audio||{})[azEdLang]||'');
    ed = `<div class="card adcard"><b>✏️ ${esc(tL(g.t)||'Naya')}</b>
      <div class="chips">${['ro','ur','en'].map(l=>`<button class="chip ${azEdLang===l?'on':''}" data-azel="${l}">${{ro:'Roman Urdu',ur:'اردو',en:'English'}[l]}</button>`).join('')}</div>
      <label class="switch"><input type="checkbox" class="azf" data-f="off" ${g.off?'checked':''}><span class="sl"></span><span>Chhupa dein (app mein na dikhe)</span></label>
      <label class="lbl">Emoji</label><input class="adin1 azf" data-f="e" data-kind="x" value="${esc(g.e||'')}">
      <label class="lbl">Animation (manzar)</label><select class="adin1 azf" data-f="scene" data-kind="x">${AZ_SCENES.map(([v,l])=>`<option value="${v}" ${g.scene===v?'selected':''}>${l}</option>`).join('')}</select>
      ${(AZ_FIELDS[azKind]||AZ_FIELDS.jannat).map(fld).join('')}
      <label class="lbl">🎙️ Asli insaan ki awaaz (${{ro:'Roman Urdu',ur:'اردو',en:'English'}[azEdLang]}) — ikhtiyari</label>
      <p class="muted tiny">Phone ke recorder se apni awaaz record karein (mp3/m4a), yahan lagayein. Lagi ho to AI awaaz ki jagah yehi chalegi. Khaali ho to AI awaaz khud banti hai (publish ke 5-10 minute baad).</p>
      <div class="row"><input type="file" accept="audio/*" id="azAudioFile" style="max-width:100%"></div>
      ${au?`<p class="tiny">✅ Lagi hui: <span class="no-tr">${esc(au.split('/').pop())}</span> <button class="chip" id="azAudioDel">🗑️</button> <button class="chip" id="azAudioPlay">▶</button></p>`:''}
      <p class="tiny muted" id="azAudioMsg"></p>
      <div class="row"><button class="chip" id="azDone">✅ Done</button></div></div>`; }
  return `<div class="chips">${AZ_KINDS.map(([k,l])=>`<button class="chip ${azKind===k?'on':''}" data-azk="${k}">${l} (${(draft.azaab[k]||[]).length})</button>`).join('')}</div>
    <p class="muted tiny">Har cheez yahan se badlein: naam, azaab, bachne ka tareeqa, sawab, manazir, animation, awaaz — teeno zubanon mein. Naya add karein, hatayein, upar neeche karein. Publish ke baad sab phones mein (aur Shield ki block screen par bhi) yahi dikhega. Sirf Quran aur sahih ahadees ke hawale likhein.</p>
    ${L.map((g,i)=>`<div class="card adcard"><b>${esc(g.e||'')} ${esc(tL(g.t)||'—')}</b>${g.off?' <small class="muted">(chhupa)</small>':''}<br><button class="chip" data-aze="${i}">✏️</button><button class="chip" data-azu="${i}">⬆️</button><button class="chip" data-azd="${i}">🗑️</button></div>${azEdit===i?ed:''}`).join('')}
    <button class="chip" id="azAdd">+ Naya</button> <button class="chip" id="azReset">↩️ Is hisse ka asal mazmoon wapas</button>`;
}
function collectAz(){
  if(azEdit<0 || !draft.azaab || !draft.azaab[azKind] || !draft.azaab[azKind][azEdit]) return;
  const g = draft.azaab[azKind][azEdit];
  $$('.azf').forEach(x=>{ const k=x.dataset.f, kind=x.dataset.kind;
    if(k==='off'){ g.off = x.checked; return; }
    if(kind==='x'){ g[k] = x.value; return; }
    const v = kind==='list' ? x.value.split('\n').map(y=>y.trim()).filter(Boolean) : x.value;
    if(g[k]==null || typeof g[k]==='string' || Array.isArray(g[k])) g[k] = (g[k]!=null && (typeof g[k]==='string' || Array.isArray(g[k]))) ? {ro:g[k]} : {};
    g[k][azEdLang] = v; });
}
async function ghPutFile(path, b64, msg){
  const tok = localStorage.getItem('siraaj_gh_token'); if(!tok) throw new Error('Pehle GitHub token save karein (🔑 tab)');
  const api = `https://api.github.com/repos/${REPO}/contents/${path}`;
  const H = {Authorization:'Bearer '+tok, Accept:'application/vnd.github+json'};
  let sha; const g0 = await fetch(api+'?ref=main', {headers:H}); if(g0.ok) sha = (await g0.json()).sha;
  const r = await fetch(api, {method:'PUT', headers:{...H,'Content-Type':'application/json'}, body: JSON.stringify({message:msg, content:b64, sha, branch:'main'})});
  if(!r.ok){ const j=await r.json().catch(()=>({})); throw new Error(j.message||('HTTP '+r.status)); }
  return `https://raw.githubusercontent.com/${REPO}/main/${path}`;
}
function bindAzaab(){
  if(!draft.azaab){ (window.loadAZdefault ? window.loadAZdefault() : Promise.resolve({})).then(d=>{ draft.azaab = d; renderAdmin(); }); return; }
  ['gunah','neki','jannat','jahannam','qayamat'].forEach(k=>{ if(!draft.azaab[k]) draft.azaab[k] = []; });
  const re = () => { window.__azSkip = true; try{ collect(); } finally { window.__azSkip = false; } renderAdmin(); };
  $$('[data-azk]').forEach(b=>b.onclick=async()=>{ collectAz(); azKind=b.dataset.azk; azEdit=-1;
    if(!(draft.azaab[azKind]||[]).length && window.loadAZdefault){ const d = await window.loadAZdefault(); draft.azaab[azKind] = d[azKind]||[]; } re(); });
  $$('[data-azel]').forEach(b=>b.onclick=()=>{ collectAz(); azEdLang=b.dataset.azel; re(); });
  $$('[data-aze]').forEach(b=>b.onclick=()=>{ collectAz(); azEdit = azEdit===+b.dataset.aze ? -1 : +b.dataset.aze; re(); });
  $$('[data-azu]').forEach(b=>b.onclick=()=>{ collectAz(); const i=+b.dataset.azu, L=draft.azaab[azKind]; if(i>0){ [L[i-1],L[i]]=[L[i],L[i-1]]; azEdit=-1; } re(); });
  $$('[data-azd]').forEach(b=>b.onclick=()=>{ if(confirm('Delete?')){ draft.azaab[azKind].splice(+b.dataset.azd,1); azEdit=-1; re(); } });
  const add=$('#azAdd'); if(add) add.onclick=()=>{ collectAz(); const L=draft.azaab[azKind];
    L.push({id:azKind[0]+Date.now(), e:{gunah:'⚠️',neki:'🌟',jannat:'🌴',jahannam:'🔥',qayamat:'⏳'}[azKind], scene:{gunah:'fire',neki:'light',jannat:'garden',jahannam:'fire',qayamat:'dark'}[azKind], t:{}}); azEdit=L.length-1; re(); };
  const rs=$('#azReset'); if(rs) rs.onclick=async()=>{ if(confirm('Is hisse ki admin tabdeeliyan hata kar app ka asal mazmoon wapas?')){ const d = await window.loadAZdefault(); draft.azaab[azKind] = d[azKind]||[]; azEdit=-1; re(); } };
  const dn=$('#azDone'); if(dn) dn.onclick=()=>{ collectAz(); azEdit=-1; re(); };
  const g = azEdit>=0 ? (draft.azaab[azKind]||[])[azEdit] : null;
  const setAudio = url => { if(!g) return; if(!g.audio || typeof g.audio==='string') g.audio = g.audio ? {ro:g.audio} : {}; if(url) g.audio[azEdLang]=url; else delete g.audio[azEdLang]; };
  const af=$('#azAudioFile'); if(af) af.onchange = async e => {
    const f = e.target.files[0]; if(!f || !g) return; const msg=$('#azAudioMsg');
    if(f.size > 15*1024*1024) return msg.textContent='❌ 15 MB se chhoti file chunein';
    collectAz(); msg.textContent='⏳ Upload ho raha hai…';
    try{ const b64 = await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(String(fr.result).split(',')[1]); fr.readAsDataURL(f); });
      const ext = (f.name.split('.').pop()||'mp3').toLowerCase().replace(/[^a-z0-9]/g,'') || 'mp3';
      const url = await ghPutFile(`remote/audio/${(g.id||'x')}-${azEdLang}-${Date.now()}.${ext}`, b64, 'Admin awaaz: '+(g.id||''));
      setAudio(url); msg.textContent='✅ Awaaz lag gayi — ab "Publish" dabayein'; re(); }
    catch(err){ msg.textContent='❌ '+err.message; } };
  const ad=$('#azAudioDel'); if(ad) ad.onclick=()=>{ collectAz(); setAudio(null); re(); };
  const ap=$('#azAudioPlay'); if(ap) ap.onclick=()=>{ const u = typeof g.audio==='string'?g.audio:(g.audio||{})[azEdLang]; if(u){ const a=new Audio(u); a.play().catch(()=>toast('Play nahin hua')); } };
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
  if(typeof collectAz==='function' && !window.__azSkip) collectAz();
  if(g('#qzRep')){ const Z = draft.quiz = draft.quiz || {questions:[]}; Z.replace = g('#qzRep').checked;
    const qq = Z.questions[qzEdit]; if(qq && g('#qzA')){ qq.q = qq.q||{}; $$('[data-k="qzq"]').forEach(t=>qq.q[t.dataset.l]=t.value);
      qq.o = {}; $$('[data-k="qzo"]').forEach(t=>qq.o[t.dataset.l]=t.value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,4));
      qq.x = qq.x||{}; $$('[data-k="qzx"]').forEach(t=>qq.x[t.dataset.l]=t.value);
      qq.a = +g('#qzA').value; qq.cat = g('#qzC').value; qq.kid = g('#qzK').checked; } }
  if(g('#adUiPal')){ const U = draft.ui = draft.ui || {}; U.palette = g('#adUiPal').value; U.bgfx = g('#adUiFx').value; U.greet = U.greet || {}; $$('[data-k="uigreet"]').forEach(t=>U.greet[t.dataset.l]=t.value); }
  if(g('#adPopE')){ const P = draft.popup = draft.popup || {}; P.active = g('#adPopOn').checked; P.e = g('#adPopE').value; P.link = g('#adPopLink').value.trim(); P.every = g('#adPopEvery').value; P.anim = g('#adPopAnim').value;
    ['title','text','btn'].forEach(f=>{ P[f] = P[f]||{}; $$(`[data-k="pop${f}"]`).forEach(t=>P[f][t.dataset.l]=t.value); }); P.id = 'p'+[P.title&&P.title.ro, P.text&&P.text.ro, P.text&&P.text.en].join('|').length+'-'+(P.text&&(P.text.ro||P.text.en||'')).slice(0,20); }
  if($$('[data-naatu]').length || $$('[data-sec]').length){
    draft.naats = []; $$('[data-naatu]').forEach(u=>{ const i=+u.dataset.naatu; const nm=$(`[data-naatn="${i}"]`); draft.naats.push({name:(nm?nm.value:'').trim(), url:u.value.trim()}); }); draft.naats = draft.naats.filter(n=>n.url);
    draft.hideSections = []; $$('[data-sec]').forEach(c=>{ if(!c.checked) draft.hideSections.push(c.dataset.sec); }); }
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
