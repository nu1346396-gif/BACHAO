"""Notification ki awaaz (Urdu + English) aur Arabic tones banata hai (GitHub Actions mein).
res/raw/v_*.mp3 (Urdu), v_en_*.mp3 (English), tone_*.mp3 (Arabic) + www/tones/*.mp3 (preview)"""
import asyncio, json, os, shutil
import edge_tts
here = os.path.dirname(os.path.abspath(__file__))
raw = os.path.join(here, "..", "android", "app", "src", "main", "res", "raw")
web = os.path.join(here, "..", "www", "tones")
V = json.load(open(os.path.join(here, "voice_lines.json"), encoding="utf-8"))
UR, EN, AR = "ur-PK-AsadNeural", "en-US-AndrewNeural", "ar-SA-HamedNeural"
jobs = []
for i, r in enumerate(V["remind"], 1): jobs += [(f"v_remind_{i}", r["urdu"], UR), (f"v_en_remind_{i}", r["en"]["voice"], EN)]
for i, r in enumerate(V["durood"], 1): jobs += [(f"v_durood_{i}", r["urdu"], UR), (f"v_en_durood_{i}", r["en"]["voice"], EN)]
for i, r in enumerate(V["morning"], 1): jobs += [(f"v_morning_{i}", r["urdu"], UR), (f"v_en_morning_{i}", r["en"]["voice"], EN)]
P = V["prayer"]; PE = P["en"]
for k, u in P["urdu"].items():
    n = PE["names"][k]
    if k != "jumuah":
        jobs += [(f"v_pre_{k}", P["pre_urdu"].replace("{u}", u), UR), (f"v_en_pre_{k}", PE["pre_voice"].replace("{n}", n), EN)]
    if k == "fajr": jobs += [("v_at_fajr", P["fajr_at_urdu"], UR), ("v_en_at_fajr", PE["fajr_at_voice"], EN)]
    elif k == "jumuah": jobs += [("v_at_jumuah", P["jumuah_at_urdu"], UR), ("v_en_at_jumuah", PE["jumuah_at_voice"], EN)]
    else: jobs += [(f"v_at_{k}", P["at_urdu"].replace("{u}", u), UR), (f"v_en_at_{k}", PE["at_voice"].replace("{n}", n), EN)]
for i, r in enumerate(P["late"], 1): jobs.append((f"v_late_{i}", r["urdu"], UR))
for i, r in enumerate(PE["late"], 1): jobs.append((f"v_en_late_{i}", r["voice"], EN))
TONES = {"tone_subhanallah": "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، سُبْحَانَ اللّٰهِ الْعَظِيمِ", "tone_allahuakbar": "اللّٰهُ أَكْبَرُ، اللّٰهُ أَكْبَرُ",
         "tone_astaghfirullah": "أَسْتَغْفِرُ اللّٰهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ", "tone_salawat": "اللّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ"}
for k, t in TONES.items(): jobs.append((k, t, AR))

async def main():
    ok = 0
    for name, text, voice in jobs:
        out = os.path.join(raw, name + ".mp3")
        for a in range(3):
            try:
                rate = "-12%" if voice == AR else "+0%"
                await edge_tts.Communicate(text, voice, rate=rate).save(out)
                if os.path.getsize(out) > 3000: ok += 1; break
            except Exception as e:
                print("retry", name, e); await asyncio.sleep(2)
        else:
            if os.path.exists(out): os.remove(out)
        if name.startswith("tone_") and os.path.exists(out):
            shutil.copy(out, os.path.join(web, name[5:] + ".mp3"))
    print(f"{ok}/{len(jobs)} voice clips")
asyncio.run(main())
