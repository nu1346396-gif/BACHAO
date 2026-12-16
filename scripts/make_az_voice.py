"""Gunah/Azaab, Nekiyan, Jannat, Jahannam, Aakhirat — har text ki AI awaaz (Urdu, English, Arabic) banata hai.
GitHub Actions mein chalta hai (voices.yml). File ka naam = sha256(voice|text)[:24] — app bhi yahi hisaab lagati hai,
is liye admin jab bhi koi text badle, nayi awaaz khud ban jati hai. Pehle se bani files dobara nahin banti.
Istemal: python make_az_voice.py <out_dir>"""
import asyncio, hashlib, json, os, sys
import edge_tts

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, "..")
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "voices", "v")
os.makedirs(out, exist_ok=True)
VOICE = {"ur": "ur-PK-AsadNeural", "en": "en-US-AndrewNeural", "ar": "ar-SA-HamedNeural"}
RATE = {"ur": "-4%", "en": "+0%", "ar": "-12%"}
FIELDS = ["t", "intro", "tr", "azaab", "sawab", "desc", "sabaq"]
LISTS = ["bachao", "kaise"]

def key(voice, text):
    return hashlib.sha256((voice + "|" + text).encode("utf-8")).hexdigest()[:24]

def collect(d, jobs):
    for sec in ("gunah", "neki", "jannat", "jahannam", "qayamat"):
        for it in (d or {}).get(sec, []) or []:
            if not isinstance(it, dict) or it.get("off"): continue
            for f in FIELDS:
                v = it.get(f)
                if isinstance(v, dict):
                    for lang in ("ur", "en"):
                        if (v.get(lang) or "").strip(): jobs.add((lang, v[lang].strip()))
            for f in LISTS:
                v = it.get(f)
                if isinstance(v, dict):
                    for lang in ("ur", "en"):
                        for x in v.get(lang) or []:
                            if (x or "").strip(): jobs.add((lang, x.strip()))
            if (it.get("ar") or "").strip(): jobs.add(("ar", it["ar"].strip()))

jobs = set()
collect(json.load(open(os.path.join(root, "www", "content", "azaab.json"), encoding="utf-8")), jobs)
try:
    for k in json.load(open(os.path.join(root, "www", "content", "kalme.json"), encoding="utf-8")).get("kalme", []):
        if k.get("ar"): jobs.add(("ar", k["ar"].strip()))
except Exception as e: print("kalme:", e)
cfgp = os.path.join(root, "remote", "config.json")
if os.path.exists(cfgp):
    try: collect(json.load(open(cfgp, encoding="utf-8")).get("azaab"), jobs)
    except Exception as e: print("config.json:", e)

todo = []
for lang, text in sorted(jobs):
    v = VOICE[lang]; f = os.path.join(out, key(v, text) + ".mp3")
    if not os.path.exists(f): todo.append((lang, text, f))
print(f"{len(jobs)} texts, {len(todo)} naye banenge")

sem = asyncio.Semaphore(6)
async def one(lang, text, f):
    async with sem:
        for a in range(4):
            try:
                await edge_tts.Communicate(text, VOICE[lang], rate=RATE[lang]).save(f + ".tmp")
                if os.path.getsize(f + ".tmp") > 2000: os.replace(f + ".tmp", f); return 1
            except Exception as e:
                print("retry", lang, text[:30], e); await asyncio.sleep(2 + a * 2)
        if os.path.exists(f + ".tmp"): os.remove(f + ".tmp")
        return 0

async def main():
    r = await asyncio.gather(*[one(*t) for t in todo])
    print("ban gaye:", sum(r), "/", len(todo))
asyncio.run(main())
