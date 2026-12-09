"""Quran (Uthmani Arabic) + Urdu (Fateh Muhammad Jalandhari) + English (Pickthall) — alquran.cloud se, www/quran/ mein"""
import json, os, urllib.request, time
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "quran")
os.makedirs(out, exist_ok=True)
def get(ed):
    for a in range(4):
        try:
            with urllib.request.urlopen(f"https://api.alquran.cloud/v1/quran/{ed}", timeout=120) as r:
                return json.load(r)["data"]["surahs"]
        except Exception as e:
            print("retry", ed, e); time.sleep(5)
    raise SystemExit("fetch failed " + ed)
ar, ur, en = get("quran-uthmani"), get("ur.jalandhry"), get("en.pickthall")
meta = []
for s_ar, s_ur, s_en in zip(ar, ur, en):
    n = s_ar["number"]
    assert len(s_ar["ayahs"]) == len(s_ur["ayahs"]) == len(s_en["ayahs"])
    a = [x["text"] for x in s_ar["ayahs"]]
    if n not in (1, 9):  # Bismillah pehli ayat ke shuru se alag
        b = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"
        if a[0].startswith(b): a[0] = a[0][len(b):].strip()
    json.dump({"n": n, "ar": a, "ur": [x["text"] for x in s_ur["ayahs"]], "en": [x["text"] for x in s_en["ayahs"]],
               "g": [x["number"] for x in s_ar["ayahs"]], "p": [x.get("page", 0) for x in s_ar["ayahs"]], "j": [x.get("juz", 0) for x in s_ar["ayahs"]]},
              open(os.path.join(out, f"s{n}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    meta.append({"n": n, "name": s_ar["name"], "en": s_ar["englishName"], "tr": s_ar["englishNameTranslation"], "type": s_ar["revelationType"], "ayahs": len(a), "juz": s_ar["ayahs"][0].get("juz", 0)})
json.dump(meta, open(os.path.join(out, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("ok", len(meta), "surahs", sum(m["ayahs"] for m in meta), "ayahs")
