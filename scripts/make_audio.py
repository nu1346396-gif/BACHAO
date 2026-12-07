"""GitHub Actions mein waqiat ki Urdu awaaz (neural voice) banata hai. Fail ho to app phone ki apni awaaz use karegi."""
import asyncio, json, os, re, sys
import edge_tts

VOICE = os.environ.get("VOICE", "ur-PK-AsadNeural")
here = os.path.dirname(os.path.abspath(__file__))
www = os.path.join(here, "..", "www")
stories = json.load(open(os.path.join(www, "stories.json"), encoding="utf-8"))
os.makedirs(os.path.join(www, "audio"), exist_ok=True)

async def one(s):
    out = os.path.join(www, "audio", f"story-{s['id']}.mp3")
    text = s["title"] + "۔\n\n" + s["text"]
    text = re.sub(r"\n+", "\n", text)
    for attempt in range(3):
        try:
            await edge_tts.Communicate(text, VOICE, rate="-6%").save(out)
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
    manifest = {str(s["id"]): os.path.exists(os.path.join(www, "audio", f"story-{s['id']}.mp3")) for s in stories}
    json.dump(manifest, open(os.path.join(www, "audio", "manifest.json"), "w"))
    print(f"{ok}/{len(stories)} audio files")

asyncio.run(main())
