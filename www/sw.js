/* Bachao service worker — offline + yaad-dihani notifications */
const CACHE = 'siraaj-v10';
const FILES = ['./','index.html','style.css','app.js','capacitor.js','islam.js','i18n.js','library.js','admin.js','features.js','azaab.js','extras.js','design.js','tracker.js','quiz.js','morefeatures.js','content/quiz.json','content/islami-zindagi.ro.json','content/halal-haram.ro.json','content/masail-mard.ro.json','content/masail-aurat.ro.json','content/azaab.json','content/kalme.json','audio/rain.mp3','audio/hawa.mp3','audio/samandar.mp3','audio/aag.mp3','audio/parinde.mp3','audio/nehar.mp3','audio/jungle.mp3','audio/raat.mp3','audio/neend.mp3','privacy.html','manifest.json','version.json','icons/icon-192.png','icons/icon-512.png','fonts/nastaliq.woff2','fonts/nastaliq-bold.woff2','fonts/amiri.woff2','content/i18n.json','quran/index.json','hadith/index.json','audio/manifest.json'];
const LINES = [
  'Allah dekh raha hai — aap mazboot hain 💪',
  'Aap ki streak qeemti hai — use bachaiye 🔥',
  'Khwahish aaye to app khol kar SOS dabaiye 🆘',
  'Wuzu kijiye, 2 rakat padhiye — dil halka hoga 🕌',
  'Nekiyan buraiyon ko mita deti hain ✨',
  'Allah ki rehmat se kabhi mayoos na hon 🌙'
];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'bachao-data' && k !== 'siraaj-hadith').map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res;
  }).catch(() => caches.match('index.html'))));
});

/* App se reminder times milte hain, unhein cache mein save karte hain */
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'times') {
    caches.open('bachao-data').then(c => c.put('/__times', new Response(JSON.stringify(e.data))));
  }
});

/* Background check (Android Chrome, installed app) */
async function checkReminders() {
  const c = await caches.open('bachao-data');
  const r = await c.match('/__times'); if (!r) return;
  const data = await r.json();
  const sentRes = await c.match('/__sent'); const sent = sentRes ? await sentRes.json() : {};
  const now = new Date(), day = now.toISOString().slice(0, 10);
  for (const t of data.times || []) {
    const [h, m] = t.split(':').map(Number);
    const at = new Date(now); at.setHours(h, m, 0, 0);
    const key = day + ' ' + t;
    if (now >= at && now - at < 3 * 3600000 && !sent[key]) {
      sent[key] = 1;
      const days = Math.floor((Date.now() - (data.start || Date.now())) / 86400000);
      await self.registration.showNotification('🌙 Bachao — ' + days + ' din ki streak', {
        body: LINES[Math.floor(Math.random() * LINES.length)], icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'bachao', vibrate: [100, 50, 100], data: { url: './' }
      });
    }
  }
  await c.put('/__sent', new Response(JSON.stringify(sent)));
}
self.addEventListener('periodicsync', e => { if (e.tag === 'bachao-reminder') e.waitUntil(checkReminders()); });

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return clients.openWindow(e.notification.data && e.notification.data.url || './');
  }));
});
