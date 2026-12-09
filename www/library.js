/* Siraaj — Ilm library: Quran, Hadees, Seerat, Sahaba, Zindagi, Arkan, Seekhein, Waqiat + search */
'use strict';
const LIB = (() => {
  const cache = {};
  const getJSON = async (u) => { if(cache[u]) return cache[u]; const r = await fetch(u); if(!r.ok) throw new Error(r.status); return cache[u] = await r.json(); };
  const L = () => LANG || 'ro';

  /* ---------- content packs (3 zubanein) ---------- */
  async function pack(name){ // seerah, sahaba, life, arkan
    try{ return await getJSON(`content/${name}.${L()}.json`); }catch(e){ return await getJSON(`content/${name}.ro.json`); }
  }
  async function learn(){
    const base = JSON.parse(JSON.stringify(await getJSON('content/learn.ro.json')));
    if(L()==='ro'){ base.forEach(s=>s.items.forEach(it=>{ it.t = it.ur; delete it.ur; })); return base; }
    let ov={}; try{ ov = await getJSON(`content/learn.${L()}.json`); }catch(e){}
    return base.map(s=>{ const o=ov[s.id]||{}; return {...s, title:o.title||s.title, sub:o.sub||s.sub, note:o.note||s.note,
      items:s.items.map((it,i)=>{ const x=(o.items||[])[i]; const n={...it, h:x?x[0]:it.h, t:x?x[1]:it.ur}; delete n.ur; return n; })}; });
  }
  async function faq(){
    const base = await getJSON('content/faq.ro.json');
    if(L()==='ro') return base;
    let ov=[]; try{ ov = await getJSON(`content/faq.${L()}.json`); }catch(e){}
    return base.map((f,i)=> ov[i] ? {...f, q:ov[i][0], a:ov[i][1]} : f);
  }
  async function stories(){
    const base = await getJSON('content/stories.ur.json');
    if(L()==='ur') return base;
    let ov=[]; try{ ov = await getJSON(`content/stories.${L()}.json`); }catch(e){}
    return base.map((s,i)=> ov[i] ? {...s, title:ov[i][0], text:ov[i][1], roman:s.roman} : s);
  }
  return {getJSON, pack, learn, faq, stories};
})();

/* ------------------------------------------------------------------ Library grid */
const LIB_CATS = [
  {id:'quran', e:'📗', t:'Quran Majeed', s:'114 surah, Urdu/English tarjuma', go:'quran'},
  {id:'hadith', e:'📜', t:'Hadees', s:'Bukhari, Muslim, Sihah Sitta', go:'hadith'},
  {id:'seerah', e:'🌙', t:'Seerat-un-Nabi ﷺ', s:'Wiladat se wafat tak', pack:'seerah'},
  {id:'sahaba', e:'⭐', t:'Sahaba-e-Kiram', s:'Zindagi ke namoone', pack:'sahaba'},
  {id:'life', e:'🌱', t:'Zindagi ke Usool', s:'Paidaish se wafat tak', pack:'life'},
  {id:'arkan', e:'🕋', t:'Arkan-e-Islam', s:'Imaan, Roza, Zakat, Hajj', pack:'arkan'},
  {id:'stories', e:'📖', t:'Waqiat', s:'Awaaz ke saath', go:'stories'},
  {id:'ask', e:'💬', t:'Sawal-Jawab', s:'Mustanad + AI', go:'ask'},
];
function renderLib(){
  $('#libGrid').innerHTML = LIB_CATS.map((c,i)=>`<button class="lcard" style="animation-delay:${i*0.04}s" data-cat="${c.id}"><i>${c.e}</i><b>${esc(T(c.t))}</b><small>${esc(T(c.s))}</small></button>`).join('');
  $$('#libGrid [data-cat]').forEach(b=>b.onclick=()=>{ const c=LIB_CATS.find(x=>x.id===b.dataset.cat); if(c.go) go(c.go); else openPack(c.pack); });
}
async function openPack(name){
  const p = await LIB.pack(name);
  showReader(p);
}
function showReader(s){
  $('#lrTitle').textContent = s.emoji+' '+s.title;
  $('#lrBody').style.fontSize = (S.lfont||1)+'rem';
  const ur = LANG==='ur';
  $('#lrBody').innerHTML = `<div class="r-emoji">${s.emoji}</div><h2 class="r-title ${ur?'urdu':''}" style="font-size:1.4rem">${esc(s.title)}</h2><p class="muted small center">${esc(s.sub||'')}</p>`
    + (s.note?`<div class="lnote">ℹ️ ${esc(s.note)}</div>`:'')
    + s.items.map((it,k)=>`<div class="litem">${it.ar?`<button class="chip say" data-say="${k}">🔊</button>`:''}<h4>${esc(it.h)}</h4>
      ${it.ar?`<p class="arabic">${esc(it.ar)}</p>`:''}${it.ro && LANG!=='ur'?`<p class="ro">${esc(it.ro)}</p>`:''}${(it.t||it.ur)?`<p class="ur no-tr">${esc(it.t||it.ur)}</p>`:''}${it.ref?`<p class="ref no-tr">📚 ${esc(it.ref)}</p>`:''}</div>`).join('');
  $$('#lrBody [data-say]').forEach(b=>b.onclick=()=>sayArabic(s.items[+b.dataset.say].ar, b));
  $('#learnReader').classList.remove('hidden'); $('#lrBody').scrollTop=0;
}

/* ------------------------------------------------------------------ Ilm search */
let SEARCH_IDX = null;
async function buildSearch(){
  const out=[];
  for(const c of LIB_CATS.filter(c=>c.pack)){ const p=await LIB.pack(c.pack); p.items.forEach(it=>out.push({src:p, title:`${p.emoji} ${p.title} — ${it.h}`, body:it.t||'', it})); }
  const L1 = await LIB.learn(); L1.forEach(p=>p.items.forEach(it=>out.push({src:p, title:`${p.emoji} ${p.title} — ${it.h}`, body:it.t||'', it})));
  (await LIB.faq()).forEach(f=>out.push({faq:f, title:'💬 '+f.q, body:f.a}));
  (await LIB.stories()).forEach((s,i)=>out.push({story:i, title:`${s.emoji} ${s.title}`, body:s.text}));
  if(window.REMOTE && REMOTE.articles) REMOTE.articles.forEach(a=>{ const p=remoteArticle(a); p.items.forEach(it=>out.push({src:p, title:`${p.emoji} ${p.title} — ${it.h}`, body:it.t||'', it})); });
  return SEARCH_IDX = out;
}
const normq = t => (t||'').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').split(/\s+/).filter(w=>w.length>1);
async function ilmSearch(q){
  const box=$('#ilmResults'); if(!q.trim()){ box.innerHTML=''; return; }
  const idx = SEARCH_IDX || await buildSearch(); const qw=normq(q);
  const sc = e => { const tw=normq(e.title), bw=normq(e.body); let s=0; for(const w of qw){ if(tw.some(x=>x.startsWith(w))) s+=3; else if(bw.some(x=>x.startsWith(w))) s+=1; } return s; };
  const res = idx.map(e=>({e, s:sc(e)})).filter(x=>x.s>=Math.max(1,qw.length)).sort((a,b)=>b.s-a.s).slice(0,12);
  box.innerHTML = res.length ? res.map((r,i)=>`<div class="card ans fade sres" data-i="${i}"><div class="q">${esc(r.e.title)}</div><div class="a no-tr">${esc((r.e.body||'').slice(0,160))}…</div></div>`).join('') : `<div class="card ans"><div class="q">🔍 ${esc(T('Kuch nahin mila — doosre alfaaz se dhoondein'))}</div></div>`;
  $$('#ilmResults .sres').forEach(el=>el.onclick=()=>{ const r=res[+el.dataset.i].e;
    if(r.story!=null) openStory(r.story, false);
    else if(r.faq){ go('ask'); $('#askInput').value=r.faq.q; ask(); }
    else showReader({...r.src, items:[r.it]}); });
}
let srchT=null; $('#ilmSearch').addEventListener('input', e=>{ clearTimeout(srchT); srchT=setTimeout(()=>ilmSearch(e.target.value), 250); });

/* ------------------------------------------------------------------ QURAN */
let QIDX = null, qCur = null;
const arNum = n => String(n).replace(/\d/g, d=>'٠١٢٣٤٥٦٧٨٩'[d]);
async function renderQuran(tab){
  QIDX = QIDX || await LIB.getJSON('quran/index.json');
  tab = tab || $('#qTabs .chip.on').dataset.qt;
  $$('#qTabs .chip').forEach(c=>c.classList.toggle('on', c.dataset.qt===tab));
  $('#qCredits').textContent = QIDX.credits;
  const last = S.qLast;
  $('#qContinue').innerHTML = last ? `<button class="btn wide" id="qCont">▶ ${esc(T('Jahan chhora tha wahan se'))}: ${esc(QIDX.surahs[last.s-1].name)} ${last.s}:${last.v}</button>` : '';
  if(last) $('#qCont').onclick = () => openSurah(last.s, last.v);
  const q = ($('#qSearch').value||'').toLowerCase().trim();
  let html='';
  if(tab==='surah'){
    html = QIDX.surahs.filter(s=>!q || String(s.n)===q || s.name.toLowerCase().includes(q) || s.en.toLowerCase().includes(q) || s.ar.includes(q)).map(s=>
      `<div class="qrow" data-s="${s.n}"><span class="qnum">${s.n}</span><div class="qmid"><b>${esc(s.name)}</b><small>${esc(s.en)} • ${s.count} ${esc(T('ayaat'))} • ${s.rev==='Mecca'?esc(T('Makki')):esc(T('Madani'))}</small></div><span class="qar">${s.ar.replace('سُوْرَةُ ','')}</span></div>`).join('');
  } else if(tab==='juz'){
    html = QIDX.juz.map(j=>`<div class="qrow" data-s="${j.s}" data-v="${j.v}"><span class="qnum">${j.j}</span><div class="qmid"><b>${esc(T('Para'))} ${j.j}</b><small>${esc(QIDX.surahs[j.s-1].name)} ${j.s}:${j.v}</small></div><span class="qar">${arNum(j.j)}</span></div>`).join('');
  } else {
    const bm = S.qBm || [];
    html = bm.length ? bm.map(b=>`<div class="qrow" data-s="${b.s}" data-v="${b.v}"><span class="qnum">⭐</span><div class="qmid"><b>${esc(QIDX.surahs[b.s-1].name)} ${b.s}:${b.v}</b><small class="no-tr">${esc((b.t||'').slice(0,80))}</small></div></div>`).join('') : `<p class="muted center small">${esc(T('Abhi koi bookmark nahin. Ayat par ⭐ dabayein.'))}</p>`;
  }
  $('#qList').innerHTML = `<div class="card qlist">${html}</div>`;
  $$('#qList .qrow').forEach(r=>r.onclick=()=>openSurah(+r.dataset.s, +(r.dataset.v||1)));
}
$$('#qTabs .chip').forEach(c=>c.onclick=()=>renderQuran(c.dataset.qt));
$('#qSearch').addEventListener('input', ()=>renderQuran('surah'));

async function openSurah(n, v=1){
  const meta = QIDX.surahs[n-1]; const ayat = await LIB.getJSON(`quran/${n}.json`);
  qCur = {n, ayat, meta};
  S.qtr = S.qtr || (LANG==='en' ? 'en' : 'ur'); S.qfont = S.qfont || 1.9;
  $('#qrTitle').textContent = `${meta.n}. ${meta.name} — ${meta.en}`;
  $$('#qrOptBox [data-tr]').forEach(b=>b.classList.toggle('on', b.dataset.tr===S.qtr));
  const bm = new Set((S.qBm||[]).map(b=>b.s+':'+b.v));
  const head = `<div class="shead"><div class="sname">${meta.ar}</div><small>${meta.count} ${esc(T('ayaat'))} • ${meta.rev==='Mecca'?esc(T('Makki')):esc(T('Madani'))}</small></div>`
    + (n!==1 && n!==9 ? `<p class="arabic center bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>` : '');
  $('#qrBody').innerHTML = head + ayat.map((a,i)=>`<div class="ayah" id="ay${i+1}" data-v="${i+1}">
     <div class="abar"><span class="anum">${n}:${i+1}</span><span><button class="ab" data-play="${i+1}">▶</button><button class="ab ${bm.has(n+':'+(i+1))?'on':''}" data-bm="${i+1}">⭐</button><button class="ab" data-copy="${i+1}">📋</button></span></div>
     <p class="qarabic" style="font-size:${S.qfont}rem">${a[0]} <span class="aend">۝${arNum(i+1)}</span></p>
     ${S.qtr==='ur'||S.qtr==='both'?`<p class="qtr urdu no-tr">${esc(a[1])}</p>`:''}${S.qtr==='en'||S.qtr==='both'?`<p class="qtr en no-tr">${esc(a[2])}</p>`:''}
   </div>`).join('') + `<p class="muted tiny center">${esc(QIDX.credits)}</p>`;
  $('#qReader').classList.remove('hidden');
  requestAnimationFrame(()=>{ const el=$('#ay'+v); if(v>1 && el) el.scrollIntoView({block:'start'}); else $('#qrBody').scrollTop=0; });
  S.qLast = {s:n, v}; save();
  $$('#qrBody [data-bm]').forEach(b=>b.onclick=()=>toggleBm(n,+b.dataset.bm,b));
  $$('#qrBody [data-play]').forEach(b=>b.onclick=()=>playAyah(+b.dataset.play, false));
  $$('#qrBody [data-copy]').forEach(b=>b.onclick=()=>{ const a=ayat[+b.dataset.copy-1]; const tx=`${a[0]}\n\n${S.qtr==='en'?a[2]:a[1]}\n— ${meta.name} ${n}:${b.dataset.copy}`; try{ navigator.clipboard.writeText(tx); toast(T('Copy ho gaya 📋')); }catch(e){} });
}
function toggleBm(n,v,btn){
  S.qBm = S.qBm || []; const i=S.qBm.findIndex(b=>b.s===n&&b.v===v);
  if(i>=0){ S.qBm.splice(i,1); btn.classList.remove('on'); } else { S.qBm.unshift({s:n,v,t:qCur.ayat[v-1][S.qtr==='en'?2:1]}); btn.classList.add('on'); toast(T('Bookmark save ⭐')); }
  save();
}
/* tilawat (Mishary Alafasy) — internet se */
const QA = new Audio(); let qPlayAll=false, qPlayingV=0;
function playAyah(v, all){
  if(!qCur) return; qPlayAll = all; qPlayingV = v;
  const p = n => String(n).padStart(3,'0');
  QA.src = `https://everyayah.com/data/Alafasy_128kbps/${p(qCur.n)}${p(v)}.mp3`;
  QA.play().catch(()=>toast(T('Tilawat ke liye internet chahiye')));
  $$('#qrBody .ayah').forEach(a=>a.classList.toggle('playing', +a.dataset.v===v));
  const el=$('#ay'+v); el && el.scrollIntoView({behavior:'smooth', block:'center'});
  S.qLast={s:qCur.n, v}; save();
}
QA.addEventListener('ended', ()=>{ if(qPlayAll && qCur && qPlayingV < qCur.ayat.length) playAyah(qPlayingV+1, true); else $$('#qrBody .ayah.playing').forEach(a=>a.classList.remove('playing')); });
$('#qrPlayAll').onclick = () => { const v = S.qLast && S.qLast.s===qCur.n ? S.qLast.v : 1; playAyah(v, true); $('#qrOptBox').classList.add('hidden'); };
$('#qrClose').onclick = () => { QA.pause(); $('#qReader').classList.add('hidden'); renderQuran(); };
$('#qrOpts').onclick = () => $('#qrOptBox').classList.toggle('hidden');
$$('#qrOptBox [data-tr]').forEach(b=>b.onclick=()=>{ S.qtr=b.dataset.tr; save(); const sc=$('#qrBody').scrollTop; openSurah(qCur.n, 1).then(()=>$('#qrBody').scrollTop=sc); });
$('#qrFontP').onclick = () => { S.qfont=Math.min(3.2,(S.qfont||1.9)+0.2); save(); $$('.qarabic').forEach(x=>x.style.fontSize=S.qfont+'rem'); };
$('#qrFontM').onclick = () => { S.qfont=Math.max(1.3,(S.qfont||1.9)-0.2); save(); $$('.qarabic').forEach(x=>x.style.fontSize=S.qfont+'rem'); };
let qScrollT=null;
$('#qrBody').addEventListener('scroll', ()=>{ clearTimeout(qScrollT); qScrollT=setTimeout(()=>{ if(!qCur) return; const top=$('#qrBody').getBoundingClientRect().top+80;
  const a=[...$$('#qrBody .ayah')].find(x=>x.getBoundingClientRect().bottom>top); if(a){ S.qLast={s:qCur.n, v:+a.dataset.v}; save(); } }, 400); });

/* ------------------------------------------------------------------ HADEES */
let HIDX = null;
const HURL = (ed, sec) => [`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${ed}/sections/${sec}.min.json`, `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/${ed}/sections/${sec}.min.json`];
async function fetchCached(urls){
  let c=null; try{ c = await caches.open('siraaj-hadith'); const hit = await c.match(urls[0]); if(hit) return await hit.json(); }catch(e){}
  for(const u of urls){ try{ const r = await fetch(u); if(r.ok){ const j = await r.clone().json(); try{ c && c.put(urls[0], r); }catch(e){} return j; } }catch(e){} }
  throw new Error('offline');
}
async function renderHadith(){
  HIDX = HIDX || await LIB.getJSON('hadith/index.json');
  const off = [{id:'nawawi', e:'🌟', t:'40 Hadees-e-Nawawi', s:'Deen ki buniyadi 42 ahadees (offline)'}, {id:'qudsi', e:'✨', t:'40 Hadees-e-Qudsi', s:'Allah ka kalaam, Nabi ﷺ ki zubaani (offline)'}];
  $('#hBooks').innerHTML = `<div class="grid">${off.map(b=>`<button class="lcard" data-off="${b.id}"><i>${b.e}</i><b>${esc(T(b.t))}</b><small>${esc(T(b.s))}</small></button>`).join('')}</div>`
    + `<h3 class="sect">${esc(T('🌐 Sihah Sitta aur Mu\'atta (internet)'))}</h3>`
    + HIDX.books.map(b=>`<div class="card hbook"><div class="hbhead" data-b="${b.id}"><b>${LANG==='ur'?b.ur:b.en}</b><small>${b.sections.length} ${esc(T('abwab'))} ▾</small></div><div class="hsecs hidden" id="hs-${b.id}"></div></div>`).join('');
  $$('#hBooks [data-off]').forEach(b=>b.onclick=()=>openOffline(b.dataset.off));
  $$('#hBooks [data-b]').forEach(h=>h.onclick=()=>{ const id=h.dataset.b, box=$('#hs-'+id); if(!box.innerHTML){ const bk=HIDX.books.find(x=>x.id===id);
      box.innerHTML = bk.sections.map(s=>`<button class="hsec" data-sec="${s[0]}"><span>${s[0]}</span>${esc(s[1])}<small>${s[2]?`#${s[2]}–${s[3]}`:''}</small></button>`).join('');
      box.querySelectorAll('[data-sec]').forEach(x=>x.onclick=()=>openSection(id, +x.dataset.sec)); }
    box.classList.toggle('hidden'); });
}
async function openOffline(id){
  const list = await LIB.getJSON(`hadith/${id}.json`);
  $('#hrTitle').textContent = id==='nawawi' ? T('40 Hadees-e-Nawawi') : T('40 Hadees-e-Qudsi');
  $('#hrBody').innerHTML = (LANG!=='en'?`<div class="lnote">${esc(T('In kitabon ka Urdu tarjuma dastiyab nahin — Arabic aur English pesh hai.'))}</div>`:'')
    + list.map(h=>`<div class="hitem"><div class="hnum">${h[0]}</div><p class="arabic">${esc(h[1])}</p><p class="ht en no-tr">${esc(h[2])}</p></div>`).join('');
  $('#hReader').classList.remove('hidden'); $('#hrBody').scrollTop=0;
}
let hState=null;
async function openSection(book, sec){
  const bk = HIDX.books.find(x=>x.id===book), title = bk.sections.find(s=>s[0]===sec);
  $('#hrTitle').textContent = `${LANG==='ur'?bk.ur:bk.en} — ${title?title[1]:sec}`;
  $('#hrBody').innerHTML = `<p class="center muted">⏳ ${esc(T('Load ho raha hai…'))}</p>`; $('#hReader').classList.remove('hidden');
  const tl = (S.hlang || (LANG==='en'?'eng':'urd'));
  try{
    const [ar, tr] = await Promise.all([fetchCached(HURL('ara-'+book, sec)), fetchCached(HURL(tl+'-'+book, sec)).catch(()=>fetchCached(HURL('eng-'+book, sec)))]);
    const tm = {}; (tr.hadiths||[]).forEach(h=>tm[h.hadithnumber]=h);
    hState = {list:(ar.hadiths||[]).filter(h=>h.text), tm, shown:0, book, tl, sec};
    $('#hrBody').innerHTML = `<p class="muted tiny center">${esc(T('Maakhaz'))}: github.com/fawazahmed0/hadith-api • ${tl==='urd'?'اردو':'English'}</p><div id="hList"></div><button class="btn wide" id="hMore">${esc(T('Aur dikhayein'))}</button>`;
    $('#hMore').onclick = moreHadith; moreHadith();
  }catch(e){ $('#hrBody').innerHTML = `<div class="lnote">📶 ${esc(T('Yeh kitab internet se khulti hai. Internet on kar ke dobara koshish karein — ek dafa khul jaye to offline bhi mehfooz rahegi.'))}</div>`; }
}
function moreHadith(){
  const {list, tm, tl} = hState; const next = list.slice(hState.shown, hState.shown+25); hState.shown += next.length;
  $('#hList').insertAdjacentHTML('beforeend', next.map(h=>{ const t=tm[h.hadithnumber]; const g=(h.grades&&h.grades.length?h.grades:(t&&t.grades)||[]);
    return `<div class="hitem"><div class="hnum">#${h.hadithnumber}</div><p class="arabic hidden-ar">${esc(h.text)}</p>${t?`<p class="ht ${tl==='urd'?'urdu':'en'} no-tr">${esc(t.text)}</p>`:''}${g.length?`<p class="hgrade no-tr">${g.slice(0,2).map(x=>`${esc(x.grade)} (${esc(x.name)})`).join(' • ')}</p>`:''}</div>`; }).join(''));
  if(hState.shown >= list.length) $('#hMore').classList.add('hidden');
}
$('#hrClose').onclick = () => $('#hReader').classList.add('hidden');
$('#hrLang').onclick = () => { S.hlang = (S.hlang||(LANG==='en'?'eng':'urd'))==='urd'?'eng':'urd'; save(); toast(S.hlang==='urd'?'اردو':'English'); if(hState) openSection(hState.book, hState.sec); };

/* ------------------------------------------------------------------ hooks */
const _go2 = go;
go = function(page){ _go2(page); const tabOf={stories:'ilm', hadith:'ilm', ask:'ilm'}; if(tabOf[page]) $$('.tabs button').forEach(x=>x.classList.toggle('on', x.dataset.page===tabOf[page]));
  if(page==='quran') renderQuran(); if(page==='hadith') renderHadith(); if(page==='ilm'){ renderLib(); } };
window.addEventListener('i18n-ready', ()=>{ renderLib(); });
renderLib();
loadStories(); loadLearn();
