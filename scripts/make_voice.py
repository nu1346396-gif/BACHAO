"""Notification ke 5-second Urdu awaaz clips banata hai (GitHub Actions mein). res/raw/v_*.mp3"""
import asyncio, json, os
import edge_tts
here = os.path.dirname(os.path.abspath(__file__))
raw = os.path.join(here, "..", "android", "app", "src", "main", "res", "raw")
V = json.load(open(os.path.join(here, "voice_lines.json"), encoding="utf-8"))
VOICE = "ur-PK-AsadNeural"
jobs = []
for i, r in enumerate(V["remind"], 1): jobs.append((f"v_remind_{i}", r["urdu"]))
for i, r in enumerate(V["durood"], 1): jobs.append((f"v_durood_{i}", r["urdu"]))
for i, r in enumerate(V["morning"], 1): jobs.append((f"v_morning_{i}", r["urdu"]))
P = V["prayer"]
for k, u in P["urdu"].items():
    if k != "jumuah": jobs.append((f"v_pre_{k}", P["pre_urdu"].replace("{u}", u)))
    if k == "fajr": jobs.append(("v_at_fajr", P["fajr_at_urdu"]))
    elif k == "jumuah": jobs.append(("v_at_jumuah", P["jumuah_at_urdu"]))
    else: jobs.append((f"v_at_{k}", P["at_urdu"].replace("{u}", u)))
for i, r in enumerate(P["late"], 1): jobs.append((f"v_late_{i}", r["urdu"]))

async def main():
    ok = 0
    for name, text in jobs:
        out = os.path.join(raw, name + ".mp3")
        for a in range(3):
            try:
                await edge_tts.Communicate(text, VOICE, rate="+0%", pitch="+2Hz").save(out)
                if os.path.getsize(out) > 3000: ok += 1; break
            except Exception as e:
                print("retry", name, e); await asyncio.sleep(2)
        else:
            if os.path.exists(out): os.remove(out)
    print(f"{ok}/{len(jobs)} voice clips")
asyncio.run(main())
