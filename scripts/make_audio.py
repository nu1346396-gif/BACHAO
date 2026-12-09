"""GitHub Actions mein waqiat ki Urdu awaaz (neural voice) banata hai. Fail ho to app phone ki apni awaaz use karegi."""
import asyncio, json, os, re, sys
import edge_tts

VOICE = os.environ.get("VOICE", "ur-PK-AsadNeural")
here = os.path.dirname(os.path.abspath(__file__))
www = os.path.join(here, "..", "www")
stories = json.load(open(os.path.join(www, "content", "stories.ur.json"), encoding="utf-8"))
stories_en = json.load(open(os.path.join(www, "content", "stories.en.json"), encoding="utf-8"))
os.makedirs(os.path.join(www, "audio", "en"), exist_ok=True)

async def one(s, en=False):
    out = os.path.join(www, "audio", "en" if en else "", f"story-{s['id']}.mp3")
    text = s["title"] + (".\n\n" if en else "۔\n\n") + s["text"]
    text = re.sub(r"\n+", "\n", text)
    for attempt in range(3):
        try:
            await edge_tts.Communicate(text, "en-US-AndrewNeural" if en else VOICE, rate="-4%" if en else "-6%").save(out)
            if os.path.getsize(out) > 20000:
                print("ok", out, os.path.getsize(out)); return True
        except Exception as e:
            print("retry", s["id"], e)
            await asyncio.sleep(3)
    if os.path.exists(out): os.remove(out)
    return False

async def main():
    ok = 0
    for s in stories:
        ok += await one(s)
    for s, e in zip(stories, stories_en):
        ok += await one({"id": s["id"], "title": e[0], "text": e[1]}, en=True)
    manifest = {str(s["id"]): os.path.exists(os.path.join(www, "audio", f"story-{s['id']}.mp3")) for s in stories}
    manifest.update({"en-" + str(s["id"]): os.path.exists(os.path.join(www, "audio", "en", f"story-{s['id']}.mp3")) for s in stories})
    json.dump(manifest, open(os.path.join(www, "audio", "manifest.json"), "w"))
    print(f"{ok}/{len(stories)*2} audio files")

asyncio.run(main())
