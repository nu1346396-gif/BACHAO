# 🪔 Siraaj — Noor-e-Hidayat

Mukammal Islamic app: Quran (tarjume ke saath), Hadees (Sihah Sitta), Namaz auqaat + yaad-dihani, Seerat-un-Nabi ﷺ, Sahaba, Zindagi ke Usool, Arkan-e-Islam, duaen, waqiat awaaz ke saath, aur gunah se hifazat. Roman Urdu / English / اردو.

_(Pehle naam: Bachao)_

Gunahon aur buri aadat se bachne mein madad karne wali **free** app — Android aur website dono.

## 📲 Download
- **Android APK:** [Bachao.apk download karein](https://github.com/nu1346396-gif/BACHAO/releases/latest/download/Siraaj.apk)
- **Website (har phone/computer):** https://nu1346396-gif.github.io/BACHAO/

APK install karte waqt phone "unknown apps" ka poochhe to **Allow from this source** ON kar dein.

## Features
- 🕌 **Namaz:** aap ke shehar/GPS ke hisaab se offline auqaat, agli namaz ka countdown, har namaz par 5 yaad-dihaniyan ("✅ Padh li" button ke saath), hafte ka record
- 🎙️ **Notification ke saath 5 second Urdu awaaz** aur khoobsurat Quran/Hadees tasveeri cards
- 🌹 Durood Sharif ki yaad-dihani (har 15 min se 3 ghante tak)
- 🎓 **Seekhein:** namaz/wuzu ka tareeqa, Durood, subah-shaam azkaar, masnoon duaen, kabeera gunah, haya ki ahadees, Arsh ke saaye wale 7 log, nafs par qaboo, Jumu'ah ke aadaab — sab maakhaz ke saath
- 💬 **Sawal-Jawab:** mustanad offline jawabat + ikhtiyari AI (apni free Gemini key se)
- 🎧 Apni naat / nasheed / bayan files add karein — playlist ki tarah chalein
- ⏱️ Live streak timer (din : ghante : minute : second) — notification bar mein bhi chalta hua
- ⏰ Alarm jaisi yaad-dihani — har 1, 5, 10… minute (apni marzi), app band ho / net off ho / phone restart ho tab bhi
- 🌅 Subah aur rozana motivation ke kai auqaat
- 📖 10 tafseeli sabaq-amoz waqiat (Quran + sahih ahadees) Urdu awaaz ke saath, ek ke baad ek chalte rahein
- 🎵 Background awaaz: barish, ya phone se apni pasand ki naat
- 🛡️ **Bachao Shield:** poore phone (har app aur browser) mein fahash website ya alfaaz nazar aayen to screen foran band — Allah ka naam, Quran ki ayat aur Hadees ke saath (Accessibility, sab kuch phone ke andar)
- 🔥 **Gunah ka Anjaam:** har gunah ka azaab (Quran + sahih Hadees), bachne ka tareeqa aur sawab — animation ke saath; Nekiyon ka sawab; Admin se mukammal control
- 🎬 **Aakhirat ka Safar:** Gunah aur Azaab, Nekiyan aur Sawab, Jannat, Jahannam, Qabr aur Qayamat ke manazir — animated videos, AI awaaz (Urdu/English/Arabic), Roman Urdu/اردو/English
- 🔄 **App ke andar update:** naya version khud batati hai, ek tap mein download + install
- 💬 **Admin paigham:** app khulte hi animation ke saath; admin ka aasan password
- ☝️ Chhe Kalme (Arabic + tarjuma + awaaz)
- 📊 **Ibadat Tracker:** namaz, roza (Sehri/Iftar timer), Quran, azkar, badges, 30 din ka naqsha
- 🧠 **Quiz aur Games:** daily quiz, speed round, bachon ka quiz, Asma-ul-Husna jodiyan; admin se naye sawal
- 🌐 **Download website:** `download.html`
- 🆘 SOS button — khwahish ke waqt 10 minute ka plan (A'oozu billah, saans, jagah badlo, wuzu, ayaat, apni wajahein)
- 🤲 Tauba screen — ghalti par mayoosi nahin, naya aaghaz
- ✅ Rozana nekiyon ki checklist + 📿 tasbeeh
- 📊 Khwahish kis waqt aati hai — graph
- 🔒 Sara data sirf phone mein — koi account, koi server nahin

## Developer notes
- `www/` — app (HTML/CSS/JS), `android/` — Capacitor Android project
- Har push par GitHub Actions khud APK bana kar **Releases** mein daal deta hai, aur website GitHub Pages par update hoti hai.

## Admin (remote control)
App ke **Aur → 🔐 Admin** mein password se login karein. Elaan, aaj ka paigham, notifications aur naya content likh kar **Publish** karein — `remote/config.json` GitHub par update hota hai aur har phone app kholne par khud le leta hai. Publish ke liye admin ke phone mein ek GitHub fine-grained token (Contents: read & write, sirf is repo) chahiye.

## Maakhaz (credits)
- Quran: Uthmani matan (Tanzil), Urdu tarjuma Maulana Fateh Muhammad Jalandhari, English M. M. Pickthall — alquran.cloud
- Hadees: github.com/fawazahmed0/hadith-api
