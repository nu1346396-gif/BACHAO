/* Siraaj — 🧠 Islamic Quiz + 🎮 Games (Asma-ul-Husna jodiyan). Sawal: content/quiz.json + Admin "❓ Quiz" tab. */
'use strict';
let QZ = null;
async function loadQuiz(){
  if(QZ) return QZ;
  let base = []; try{ base = (await (await fetch('content/quiz.json')).json()).questions || []; }catch(e){}
  const r = (window.REMOTE && REMOTE.quiz) || {};
  const extra = Array.isArray(r.questions) ? r.questions.filter(q=>q && !q.off) : [];
  QZ = r.replace ? extra : base.concat(extra);
  return QZ;
}
const _applyRemoteQ = applyRemote;
applyRemote = function(cfg){ _applyRemoteQ(cfg); QZ = null; };

const qzS = () => (S.qz = S.qz || {pts:0, best:0, played:0, right:0, days:0, last:'', speedBest:0, memBest:0});
const qL = () => (typeof LANG!=='undefined' ? LANG : 'ro');
const qt = v => !v ? '' : (typeof v==='string' ? v : (v[qL()] || v.ro || v.en || ''));
const qo = v => Array.isArray(v) ? v : (v[qL()] || v.ro || v.en || []);
const QCATS = [['all','🌐','Sab'],['quran','📖','Quran'],['nabi','🌹','Seerat'],['sahaba','⭐','Sahaba'],['anbiya','🕊️','Anbiya'],['ibadat','🕌','Ibadat'],['aqeedah','☝️','Aqeedah'],['akhlaq','💚','Akhlaq']];
const level = p => Math.floor(p/100)+1;

async function openQuiz(){
  if(QR){ clearInterval(QR.timer); QR = null; }
  await loadQuiz(); const s = qzS();
  const todayDone = s.last === dkey(new Date());
  FX.open(T('🧠 Quiz aur Games'), `
    <div class="qz-hero"><div class="qz-lvl"><b>${level(s.pts)}</b><small>${T('Level')}</small></div>
      <div class="qz-hs"><div><b>⭐ ${s.pts}</b><small>${T('points')}</small></div><div><b>🎯 ${s.played?Math.round(s.right/s.played*100):0}%</b><small>${T('sahi')}</small></div><div><b>🔥 ${s.days}</b><small>${T('din')}</small></div></div>
      <div class="qz-bar"><i style="width:${s.pts%100}%"></i></div></div>
    <button class="qz-mode daily" data-qm="daily"><i>📅</i><span><b>${T('Aaj ka Quiz')}</b><small>${todayDone?T('Aaj ho gaya ✅ — kal naye sawal'):T('5 sawal • double points')}</small></span></button>
    <button class="qz-mode speed" data-qm="speed"><i>⚡</i><span><b>${T('Speed Round — 60 second')}</b><small>${T('Best')}: ${s.speedBest} ${T('sahi')}</small></span></button>
    <button class="qz-mode kids" data-qm="kids"><i>🧒</i><span><b>${T('Bachon ka Quiz')}</b><small>${T('Aasan sawal, chhote bachon ke liye')}</small></span></button>
    <button class="qz-mode mem" data-qm="mem"><i>🎴</i><span><b>${T('Asma-ul-Husna — jodiyan milao')}</b><small>${T('Allah ke naam aur unka matlab')} • ${T('Best')}: ${s.memBest?s.memBest+' '+T('chaalein'):'—'}</small></span></button>
    <h3 style="margin-top:14px">${T('Mauzoo chunein')}</h3>
    <div class="qz-cats">${QCATS.map(([k,e,l])=>`<button class="chip" data-qc="${k}">${e} ${T(l)}</button>`).join('')}</div>
    <p class="tiny muted center" style="margin-top:10px">${QZ.length} ${T('sawal • naye sawal Admin se aate rehte hain')}</p>`, b=>{
    b.querySelectorAll('[data-qm]').forEach(x=>x.onclick=()=>{ const m=x.dataset.qm;
      if(m==='mem') return memGame();
      if(m==='daily'){ if(todayDone) return toast(T('Aaj ka quiz ho gaya — kal phir aayein 🌙')); return runQuiz(dailySet(), 'daily'); }
      if(m==='speed') return runQuiz(shuffle(QZ.slice()), 'speed');
      if(m==='kids') return runQuiz(shuffle(QZ.filter(q=>q.kid)).slice(0,8), 'kids'); });
    b.querySelectorAll('[data-qc]').forEach(x=>x.onclick=()=>{ const c=x.dataset.qc; runQuiz(shuffle(QZ.filter(q=>c==='all'||q.cat===c)).slice(0,10), 'cat'); });
  });
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function dailySet(){ // har din ke liye wohi 5 sawal (tareekh se)
  const k = dkey(new Date()); let h = 0; for(const c of k) h = (h*31 + c.charCodeAt(0)) >>> 0;
  const idx = QZ.map((_,i)=>i).sort((a,b)=>((a*2654435761+h)>>>0)%9973 - ((b*2654435761+h)>>>0)%9973);
  return idx.slice(0,5).map(i=>QZ[i]);
}

let QR = null;
function runQuiz(list, mode){
  if(!list.length) return toast(T('Is mauzoo mein abhi sawal nahin'));
  QR = {list, mode, i:0, right:0, pts:0, t0:Date.now(), left: mode==='speed'?60:0, timer:null, lock:false};
  if(mode==='speed'){ QR.timer = setInterval(()=>{ if(!QR) return; QR.left--; const el=document.getElementById('qzT'); if(!el && !QR.lock){ clearInterval(QR.timer); QR=null; return; } if(el) el.textContent='⏱ '+QR.left; if(QR.left<=0) endQuiz(); }, 1000); }
  showQ();
}
function showQ(){
  if(!QR) return;
  const q = QR.list[QR.i]; if(!q) return endQuiz();
  const opts = qo(q.o).map((t,i)=>({t, ok:i===q.a})); shuffle(opts);
  FX.open(`${T('Sawal')} ${QR.i+1}${QR.mode==='speed'?'':'/'+QR.list.length}`, `
    <div class="qz-top"><span>✅ ${QR.right}</span>${QR.mode==='speed'?`<b id="qzT">⏱ ${QR.left}</b>`:''}<span>⭐ ${QR.pts}</span></div>
    <div class="card qz-q"><p class="${qL()==='ur'?'urdu':''}">${esc(qt(q.q))}</p></div>
    <div class="qz-opts">${opts.map((o,i)=>`<button class="qz-o" data-ok="${o.ok?1:0}" style="animation-delay:${i*0.07}s"><b>${'ABCD'[i]}</b><span class="no-tr ${qL()==='ur'?'urdu':''}">${esc(o.t)}</span></button>`).join('')}</div>
    <p class="qz-x tiny" id="qzX"></p>`, b=>{
    b.querySelectorAll('.qz-o').forEach(x=>x.onclick=()=>{
      if(QR.lock) return; QR.lock = true;
      const ok = x.dataset.ok==='1';
      x.classList.add(ok?'right':'wrong');
      if(!ok) b.querySelector('.qz-o[data-ok="1"]').classList.add('right');
      if(ok){ QR.right++; QR.pts += QR.mode==='daily' ? 20 : 10; vib(15); } else vib([60,40,60]);
      const ex = qt(q.x); if(ex && QR.mode!=='speed') b.querySelector('#qzX').textContent = (ok?'✅ ':'ℹ️ ') + ex;
      const myQ = QR; setTimeout(()=>{ if(!QR || QR!==myQ) return; QR.lock=false; QR.i++; if(QR.mode==='speed' && QR.i>=QR.list.length) QR.i=0; showQ(); }, QR.mode==='speed' ? 450 : (ex?1800:900));
    });
  });
}
function endQuiz(){
  if(!QR) return; clearInterval(QR.timer);
  const s = qzS(), R = QR; QR = null;
  const asked = R.mode==='speed' ? R.i : R.list.length;
  s.pts += R.pts; s.played += asked; s.right += R.right;
  if(R.mode==='speed') s.speedBest = Math.max(s.speedBest, R.right);
  if(R.mode==='daily'){ const k=dkey(new Date()), y=dkey(addDays(new Date(),-1)); s.days = s.last===y ? s.days+1 : 1; s.last = k; }
  save();
  const pct = asked ? Math.round(R.right/asked*100) : 0;
  if(pct>=80) confetti();
  FX.open(T('🏁 Natija'), `<div class="qz-end"><div class="qz-big">${pct>=80?'🏆':pct>=50?'🌟':'💪'}</div>
    <h2>${R.right} / ${asked} ${T('sahi')}</h2><p>+${R.pts} ${T('points')} • ${T('Level')} ${level(s.pts)}</p>
    <p class="muted small">${pct>=80?T('MashaAllah! Bahut khoob'):pct>=50?T('Achha hai — aur behtar ho sakta hai'):T('Koi baat nahin — seekhte rahiye')}</p>
    <div class="row center"><button class="btn" id="qzAgain">🔁 ${T('Dobara')}</button><button class="chip" id="qzShare">📤 ${T('Share')}</button><button class="chip" id="qzHome">🧠 ${T('Quiz menu')}</button></div></div>`, b=>{
    b.querySelector('#qzAgain').onclick = () => R.mode==='daily' ? openQuiz() : runQuiz(shuffle(R.list.slice()), R.mode);
    b.querySelector('#qzHome').onclick = openQuiz;
    b.querySelector('#qzShare').onclick = () => shareText(`🧠 ${T('Maine Siraaj Islamic Quiz mein')} ${R.right}/${asked} ${T('sahi jawab diye')}! ⭐ ${s.pts} points\n${T('Aap bhi try karein')} 🤲`);
  });
}

/* ---------- 🎴 Asma-ul-Husna memory game ---------- */
let MG = null;
async function memGame(){
  if(QR){ clearInterval(QR.timer); QR = null; }
  let names = []; try{ names = (await LIB.getJSON('content/asma.json')).names || []; }catch(e){}
  if(!names.length) return toast(T('Internet check karein'));
  const pick = shuffle(names.slice()).slice(0,6);
  const cards = shuffle(pick.flatMap(n=>[{id:n.n, t:n.ar, ar:1}, {id:n.n, t:(n[qL()]||n.ro)+' ('+n.tr+')'}]));
  MG = {cards, open:[], done:0, moves:0, t0:Date.now(), lock:false};
  FX.open(T('🎴 Jodiyan milao'), `<p class="small muted center">${T('Allah ka naam (Arabic) aur us ka matlab — dono ko milao')}</p>
    <div class="qz-top"><span id="mgM">🔁 0</span><span id="mgD">✅ 0/6</span></div>
    <div class="mg-grid">${cards.map((c,i)=>`<button class="mg-c" data-i="${i}"><span class="mg-f">☪</span><span class="mg-b ${c.ar?'arabic':'no-tr'}">${esc(c.t)}</span></button>`).join('')}</div>`, b=>{
    b.querySelectorAll('.mg-c').forEach(x=>x.onclick=()=>{
      if(MG.lock || x.classList.contains('up') || x.classList.contains('ok')) return;
      x.classList.add('up'); MG.open.push(x); vib(8);
      if(MG.open.length===2){ MG.moves++; b.querySelector('#mgM').textContent='🔁 '+MG.moves;
        const [a,c] = MG.open, A=MG.cards[+a.dataset.i], C=MG.cards[+c.dataset.i];
        if(A.id===C.id && A.ar!==C.ar){ a.classList.add('ok'); c.classList.add('ok'); MG.open=[]; MG.done++; b.querySelector('#mgD').textContent='✅ '+MG.done+'/6'; vib(20);
          if(MG.done===6){ const s=qzS(); s.memBest = s.memBest ? Math.min(s.memBest, MG.moves) : MG.moves; s.pts += 30; save(); confetti();
            setTimeout(()=>FX.open(T('🎉 Shabash!'), `<div class="qz-end"><div class="qz-big">🎴</div><h2>${MG.moves} ${T('chaalon mein mukammal')}</h2><p>+30 ${T('points')}</p><div class="row center"><button class="btn" id="mgA">🔁 ${T('Dobara')}</button><button class="chip" id="mgH">🧠 ${T('Quiz menu')}</button></div></div>`, bb=>{ bb.querySelector('#mgA').onclick=memGame; bb.querySelector('#mgH').onclick=openQuiz; }), 700); } }
        else { MG.lock=true; setTimeout(()=>{ a.classList.remove('up'); c.classList.remove('up'); MG.open=[]; MG.lock=false; }, 850); } }
    });
  });
}
try{ FXN.quiz = openQuiz; LIB_CATS.splice(1, 0, {id:'quiz', e:'🧠', t:'Quiz aur Games', s:'Daily quiz, speed round, bachon ka quiz', fn:'quiz'}); renderLib(); }catch(e){}
