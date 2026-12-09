# CLAUDE.md

This repo makes vertical story Shorts in the "egg-head" style (three.js world + Canvas 2D characters + puppeteer frame capture).
Read `SKILL.md` first and follow it; `STIL_KITABI.md` and `analiz/` hold the measured targets. Reply to the user in Turkish.

## What the user sends

Usually just a voice file (mp3/wav, often ElevenLabs) and the script text. From that, make the whole video:
new `stories/<name>/` folder, sets, cast, camera, sound, full render, then send the mp4.
Ask nothing unless the script is unclear; the user said "gerisi sende".

## Workflow notes learned in cloud sessions

- **Chrome:** `engine/chrome.mjs` finds Playwright's Chromium under `/opt/pw-browsers/` by itself; `render.mjs` / `faces.mjs`
  add `--no-sandbox` when running as root. No `CHROME_PATH` needed.
- **Word timings:**
  - English script: `python tools/hizala_en.py voice.wav script.txt words.json` (pocketsphinx forced alignment, offline,
    the model ships in the pip wheel). Numbers must be in its `NUM` table (e.g. `500` -> "five hundred"); add new ones there.
  - Turkish script: `tools/kelime_saat.py` needs Whisper from huggingface.co. If that host is blocked, say so and ask
    before changing the environment's network.
- **Voice pace:** trim pauses first. Run the aligner on the raw take, then `python tools/bosluk_kes.py ham.wav ham_words.json voice/voice.wav <tempo>`,
  then align again on the result. English target is about 3 words/s (the sample `unutulan` used tempo 1.12: 66 s -> 52 s).
  Then `python tools/zarf.py voice/voice.wav voice/env.json`.
- **Repeated words:** `W('word', n)` counts every match ("he", "him", "because" repeat). Use `W.after('He', 'REMEMBER.')`
  (first match after an anchor word); see `stories/unutulan/story.js`. A camera key out of order breaks the whole path.
- **Music:** `engine/audio/mix.py` is an oud/frame-drum score for Ottoman stories. For other genres write a story-local
  `stories/<name>/mix.py` (see `stories/unutulan/mix.py`: dark sci-fi synths, sections from `section` cues). Run it as
  `python stories/<name>/mix.py stories/<name>` after `node render.mjs <name> --cues`.
- **Speed in the cloud (software GL, 4 CPUs):** stills ~1 s each at `--scale=0.5`; full 1080x1920 about 1.4 s/frame,
  a 53 s video took 37 min. Run the full render in the background and send the file when it finishes.
- **Checks that paid off:** `node faces.mjs <name>` once, then 3-5 rounds of `--stills` at half scale covering every beat.
  Typical fixes: faces at 35-60 % height (captions at 70 %), props not in front of faces, characters not cut by the frame.
- **Toon options added:** `hat: 'hair'` (with `hairColor`), `hat: 'hood'` + `hatBack: true` (with `hatColor`), `glasses: true`.
- **16:9 (landscape):** `export const SIZE = [1920, 1080];` in the story's `story.js` (default is 1080x1920). Line widths and
  caption size follow the short side, so the look stays the same. `export const CAPTION = { y: .85 }` moves the caption
  (any `drawCaption` option). `--stills` sheets keep the video's aspect.
- `voice/*.wav` and `out/` are git-ignored. Keep the user's voice out of commits unless they ask.

## Stories

- `is-odasi` (Turkish, sample of the original repo)
- `unutulan` (English sci-fi, 52.7 s): LAB set (x 0, also shown as an "old recording" with an overlay) and CITY set
  (x 200, night street with creature sprites). Reuse these sets for sequels; that is far cheaper than new sets.
- **Arkhain series** (medieval, 16:9, about 18 parts, about 30 characters; the user's own drawings, NOT the egg-head toon):
  every character sheet the user sends is kept and returns in later parts. Sheets in `referans/<character>/`, cut by
  `stories/arkhain-seri/kes.sh` (13 parts per sheet: 3 views, 5 heads, 5 poses), cast list with heights in
  `stories/arkhain-seri/kadro.js`, shared village set `stories/arkhain-seri/koy.js`, cards `engine/src/kagit.js`.
  The rest of the cast (35 characters, creatures and bosses, one form `temel` each) is in `referans/arkhain-evreni/`, cut by
  `stories/arkhain-seri/evren_kes.py` (auto-found with `tools/oto_kes.py`, numbers named in its tables), whole-cast check:
  `node render.mjs arkhain-kadro --stills=0.5,1.5,2.5,3.5`. In a story, set the camera before `place()` (cards face it).
  Arkhain has a human form and levels 1-6; an old level is never used again once he evolves. Levels 1-3 carry an aura
  (less human); 4 as drawn; never change 5 and 6. Check page: `node render.mjs arkhain-dizi --stills=1`.
