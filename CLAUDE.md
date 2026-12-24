# CLAUDE.md

This repo makes vertical story Shorts in the "egg-head" style (three.js world + Canvas 2D characters + puppeteer frame capture).
Read `SKILL.md` first and follow it; `STIL_KITABI.md` and `analiz/` hold the measured targets. Reply to the user in Turkish.

## What the user sends

Usually just a voice file (mp3/wav, often ElevenLabs) and the script text. From that, make the whole video:
new `stories/<name>/` folder, sets, cast, camera, sound, full render, then send the mp4.
Ask nothing unless the script is unclear; the user said "gerisi sende".

## Standard for every video (the user asked for this as a standing rule, Dec 2026)

Goal: a Short nobody skips, that also turns views into likes, comments and follows.

1. **Script check BEFORE the voice is recorded** (send it back to the user): the first sentence opens a mystery that is only
   answered at the end; every line answers the last one and opens a new question (question chain); no lists of examples
   (the viewer predicts them and swipes: `dusunce` lost viewers at 8-30 s that way); a small turn every 5-7 s; 30-40 s;
   the last line leads back into the first (loop). Mark weak lines and suggest replacements.
2. **Voice:** ~3 words/s, pauses trimmed, check for repeated lines before rendering.
3. **Picture:** OPENING (user, Dec 24 2026, after calm wide openings lost viewers): frame 0 is a CLOSE shot of the hero's face
   (head >= 40 % of the frame) inside the conflict at its loudest (flash-forward of the danger, never the twist), camera already
   moving fast, big effects flying at the camera, a sound hit at 0, the counter and a 2-line title on frame 0; the first spoken
   line states the conflict. Never open on a wide street with small characters. Then: the strongest, moving image in the first second; something changes every 1.5-2 s; no hard cuts (glides
   and whips); a counter or stamp that points at the ending ("NIGHT 4"); a sound effect on every turn; word captions.
4. **Engagement overlays** from `engine/src/engage.js` (import into the story's overlay):
   - `drawBadge(g, W, H, 'WHAT IF #n')` on every frame: the series badge (keep a running number per series).
   - `drawCta(g, t, t0, W, H, text)` at ~70 % of the video, at peak curiosity, 1.8 s (e.g. "if you'd turn it off",
     "Follow, night 5 is worse").
   - `drawPoll(g, t, t0, t1, W, H, 'Would you want this power?')` near the end: a two-sided question that makes people
     comment. In a loop video it ends >= .3 s before `DUR` so the last frame still equals the first.
   - Rotation: about 1 video in 3 ends on a cliffhanger with `drawPart2(g, t, t0, W, H)` instead of looping (followers);
     the others loop (reach).
5. **Delivery:** the mp4, then a thumbnail (one moment, one face, 4-5 words, hides the payoff) and 3-5 titles that hide
   the payoff and ask a question, plus a pinned-comment question for the user to post.
6. **Measure:** ask the user for the retention graph and the views / likes / follows of each video; targets: >70 %
   "viewed vs swiped", >90 % average view, likes 3-5 % of views, 2-5 follows per 1000 views. Fix the line where the
   graph drops in the next script.

## Workflow notes learned in cloud sessions

- **Characters must MOVE (user, Dec 20 2026: "neden karakterler hiç hareket etmiyor").** Wrap every `c.draw(p)` with
  `alive(t, seed, p, talkBody(t, p.mouth, seed), walk(t) | run(t) when the card slides, react(t, t0, 'shock'|'shake'|'nod'|'slump'|'pop'|'laugh'))`
  from `engine/src/alive.js`: idle breathing/sway, head nods + hand gestures while talking, a real step cycle
  (`p.step` lifts the feet in `toon.js`), squash & stretch (`p.squash`). Put a reaction on every turn of the story.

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
  The container is reclaimed a while after the turn ends, killing background renders (twice on `odin`). For long renders use
  `node render.mjs <story> --from=a --to=b --frames=frames --scale=0.75` (one JPEG per frame in `out/frames/`, existing
  frames skipped, so a restart resumes), run 4 such workers in parallel (one Chrome uses one core: ~4x faster), STAY IN
  THE TURN (foreground waits of ~9 min) until all frames exist, then encode with ffmpeg (`-framerate 30 -i frames/%06d.jpg`,
  `scale=1920:1080:flags=lanczos`, mux `audio/mix.wav`). A 6-min 16:9 video took ~55 min this way.
- **Checks that paid off:** `node faces.mjs <name>` once, then 3-5 rounds of `--stills` at half scale covering every beat.
  Typical fixes: faces at 35-60 % height (captions at 70 %), props not in front of faces, characters not cut by the frame.
- **Toon options added:** `hat: 'hair'` (with `hairColor`), `hat: 'hood'` + `hatBack: true` (with `hatColor`), `glasses: true`.
- **16:9 (landscape):** `export const SIZE = [1920, 1080];` in the story's `story.js` (default is 1080x1920). Line widths and
  caption size follow the short side, so the look stays the same. `export const CAPTION = { y: .85 }` moves the caption
  (any `drawCaption` option). `--stills` sheets keep the video's aspect.
- **Thumbnails:** `node render.mjs <story> --nocap --stills=<t>` passes `&nocap=1`; a story that reads it (`NOCAP` in
  `ayna`) skips captions and labels. Full-size PNGs land in `out/stills/`; add the title with PIL (Inter Display Black).
  SAFE ZONE: the channel's Shorts grid crops a 9:16 thumbnail and prints the view count over its bottom, so the bottom
  ~20 % (below y ~1540 of 1920) is NOT seen: keep the title, the red band and every key element above it (the user
  showed `dusunce`'s and `deniz`'s bands hidden). The top-right corner holds the menu dots: keep it free too.
  The Studio list also crops the TOP (~12 %: `yarin2`'s "HE DIDN'T" line vanished). NO SPOILERS on the cover (the
  user's rule): show the setup / danger from the start, never a later twist, reveal or ending.
- `voice/*.wav` and `out/` are git-ignored. Keep the user's voice out of commits unless they ask.

## Stories

- `is-odasi` (Turkish, sample of the original repo)
- `unutulan` (English sci-fi, 52.7 s): LAB set (x 0, also shown as an "old recording" with an overlay) and CITY set
  (x 200, night street with creature sprites). Reuse these sets for sequels; that is far cheaper than new sets.
- `bodrum` (English horror, 56.8 s): HOUSE (x 0, night living room, basement door with a sconce, phone held by an Arm3D),
  BASEMENT (x 100, stone cellar + stairs, also a sepia "3 YEARS AGO" memory) and OUTSIDE (x 200, house front, police car).
  Toon additions: `hat: 'long'` (+ `hatBack: true`, `hairColor`) for long hair, `hat: 'police'`; props `phone`, `knife`, `flashlight`.
- Word anchors: `W('His')`, `W('A')`, `W('And')`, `W('Her')` hit an EARLIER occurrence than you think; count every
  match in words.json (a wrong one put the flashback 12 s early).
- `gomulu` (English buried-alive, 65.1 s): CEMETERY (x 0, a diorama: grass top plus a cut earth face at z 0 with holes for
  two coffins, `dyn.patch` hides the lower one) and HOSPITAL (x 200, bed, monitor, sheet, "3 DAYS EARLIER").
  Lying characters: `lie()` sets `rotation.y = 0` and `rotation.z = PI/2` (otherwise the card turns to the camera); `stand()` undoes it.
  Coffin close-ups use camera `roll: 90`; reach a roll change with `move: 'whip'`, a glide looks crooked.
  Prop `shovel` added. The script's closing "SUBSCRIBE" is not spoken, so it is an overlay button at the end.
  JS: write `-((x) ** 2)`, not `-(x) ** 2` (that is a syntax error and the page renders nothing).
- `tanitim` (Turkish channel intro "Tuğçe'nin Laf Salatası", 41 s): one STUDY set (bookshelf, wall sign, desk with globe /
  flask / atom, window + telescope, planet mobile). Toon additions: `hat: 'wavy'` (long wavy hair drawn BEHIND the body,
  front cap with a side parting), `earrings`, `boots`, `skirt` (+`skirtH`), `neckTrim`; expression `talk` (dot eyes + smile).
  Overlays: logo bubble, topic stickers, "?!", ABONE OL button + bell + cursor click, confetti.
- **Turkish timings offline:** `python tools/hizala_tr.py voice.wav script.txt words.json` (no Whisper). It matches the
  pauses to word boundaries by comparing syllable counts with loudness peaks; check the printed "pause after" list.
- `belge` (English thriller, 2 parts in ONE video, 193 s; the user cuts at "Follow for Part 2"): HOUSE (x 0), CALLER (x 100),
  STREET (x 200), LOBBY (x 300, also the grey CCTV "REC"/"LIVE" view via an overlay), ROOM (x 400, interrogation, lights out
  then a red emergency light that fades in), LAB (x 500, 48 pods). Cues use word INDICES (`T(i)`), not `W()`.
  Lessons: `CamPath` glide keys END at `t` (`dur` before it); default drift .12 m/s slides long close-ups off frame
  (use `drift: .04`); a card behind transparent glass must be on layer 0 (the character depth pass treats glass as solid);
  `place()` does not reset `rotation.z`, so reset it after laying a card flat. Toon additions: `scar`, `p.back`, props `gun`, `paper`.
- `ayna` (English horror, 35 s, NO hard cuts: whips and glides only): HOUSE (x 0, bodrum's living room without phone/photo,
  sliding black curtains `dyn.curt`, pale marks where mirrors hung, a sheet-covered stack) and BATH (x 100, tiles, sink,
  a mirror = a hole in the back wall with a shallow "mirror room" behind it; the reflection is a second Toon with
  `flip: true` at the man's mirrored z). A reflection only shows through the hole if the man stands square in front of it
  (x = hole centre); film side views at ~25° with fov 54-56. "Tonight": frame hidden, a pale tile patch fades to reveal it.
  Toon addition: `shush` (0..1, with `noArmR`) raises a finger to the lips, drawn over the face. Words by index (`T(i)`).
- `foto` (English horror, 36 s, no hard cuts): one HOUSE set (same living room) with a table, an open album and a row of
  prints lying flat (`screenCard` planes, drawn canvases 360x480: tiny egg-head people + the dark `figure()` with poses
  stand / hold / open), a burning metal bin (HDR cones, flickering `pointKey`, embers + smoke) and the selfie on a phone.
  Close-ups of a flat print: camera ~.4-.5 m above, .14 m toward the viewer, fov 34-36. Phases by time: fire / lamp / phone.
- `gazete` (English horror, 68.8 s, one whip only): HOUSE at dawn (`dawnWindowTex`, the man holds a drawn newspaper
  `paperCard` with two `Arm3D`s; close-ups via `cuA(u, v, widthMetres)` = canvas px -> world, `fit()` gives the distance
  for a 9:16 frame) and CAR (x 100, an open cabin seen from the hood; the road texture and posts/trees/lamps slide by
  `roadDist(t)`, they stop at the brake). Seated man = standing card placed at y -.12, hands on the wheel by `Arm3D`s.
  Lessons: a solid lower-body box filled the cabin and hid the seat prop; roof/header must hide when the camera is above
  them (`dyn.top`); long holds need low `creep` (.08-.15) or the zoom piles up.
- `kat8` (English horror, 92 s): APT (x 0, notes on the front door, a red "2:40" clock, a swinging pendant + dust; also the
  sepia "1 WEEK AGO") and BUILDING (x 200: a seven-storey block below y 0 with floor numbers, the roof at y 0 and on it the
  penthouse "8th floor": door marked 8, hallway with a barred cell, the photo room = one 2240x840 `drawWall` canvas with
  MISSING / LAST SEEN stamps, a side wall of his photos, a spy desk with CCTV `screenCard`s). Toon props `knifeB`, `keys`.
  Lessons: a 180-degree turn in a narrow corridor shows a black wall mid-glide, use a whip; a camera glide from one room
  to another cuts through walls, keep the path inside. Long videos: render in parts (`--from/--to --name=x_p1`), a
  container restart kills background work; join with the ffmpeg concat demuxer and mux `audio/mix.wav`.
- `kayip` (English horror, 48.9 s): one HOUSE set (the same living room; the front door opens OUTWARD onto a porch, a
  MISSING poster + clippings left of it; the left window is a real hole onto a foggy yard with ~330 crowd billboards:
  back/front canvases swapped with a scale.x squash to "turn", additive eye planes). Toon additions: `necklace` (look,
  drawn over long hair), expression `stare`, `red` (0..1, round eyes turn red and glow). The heads are big: a face
  close-up needs ~1 m distance at fov 46-58. POV shots: the camera just in front of his card, looking away, hides him.
  `tools/hizala_cumle.py voice.wav script.txt out.json ham_words.json` aligns per sentence using the raw take's timings
  when `hizala_en.py` fails after the pause trim.
- `otel` (English horror, 47.6 s): ROOM 412 (x 0: striped hotel room, bed, nightstand with lamp / red LED clock / beige
  phone, a window in the back wall with sliding curtains, glass + a breath-fog patch on layer 1; outside it the brick
  facade, the wall across the gap `dyn.across` (hidden when the camera is behind it, for the "four floors up" view
  from the air) and the alley 11 m below) and LOBBY (x 100: desk, key rack, the "412" key sliding by an `Arm3D`).
  The girl = a small robe Toon (1.15 m) floating at y .46 outside the glass; at the end inside with `red`.
  Lessons: face shots need ~1.7-2 m distance (1 m filled the frame); a glide key that starts (t - dur) before the
  previous hold ends steals that shot; a phone held to the ear by `propR` hides behind the big head, use a 3D handset
  at `toWorld(122, 260, .12)` held by an `Arm3D`.
- `ay` ("What if the Moon disappeared tonight?", English, 49 s, an explainer, not horror): BEACH (x 0: night sea with
  sped-up tides that freeze, a tide post, the Moon = a drawn sprite with a face version, wolf/bird sprites, flat turtle
  cards), TOWN (x 300: freezes, then burns: sky/ground/caps swapped behind a whip) and SPACE (x 600: Earth with a tilt
  group, the Moon on a glowing tether, wobble, the 90-degree tilt with a scorched/ice texture fading in).
  Lessons: DirectionalLights light every set, so switch them per set; keep far sets (x 300+) apart so a sky dome never
  sits inside another; anything past the sky sphere's radius vanishes; sprites need `alphaTest` or their box shows.
- `deniz` (English horror, 62.8 s, "They sent him to the deepest point of the ocean"): ONE world: the SHIP floats at sea level
  (deck y 0, sea y -2, an A-frame `dyn.aframe` hinged at the stern lowers the ball, winch, console with 3 monitors) and the
  DEEP is straight below it (ball at y -38.5, seabed y -40), so the lowering is a glide down through the surface. The ball =
  `holedSphere()` shells with a REAL window hole (outer faces out, inner faces in): the character pass's depth copy ignores
  alphaTest and BackSide, so alpha holes / BackSide shells hid the man. Hide the outer shell (and the window group) for
  cutaways. The creature = a drawn canvas card (`Creature`: poses stand / glass / slap, tilt, mouth, wet) + eye glows.
  Lesson: a 9:16 frame is narrow (half-width ≈ 0.27 x distance at fov 50); "missing" characters were just out of frame.
  The script's last line "Then it started to laugh" was not in the voice: a `claugh` effect plays after the last word.
- `dusunce` ("What if you could hear everyone's thoughts?", English, 51.9 s, a SEAMLESS LOOP: no button, the last word "So"
  leads back into "What if"): BEDROOM (x 0), KITCHEN (x 100), CLASSROOM (x 200), STREET (x 300, `folk` cut-out crowd),
  CABIN (x 400, `holedWall` window + a lurking head) and FOREST (x 420). Thoughts = `Bubble` sprites (alphaTest, layer 1);
  the last one is typed word by word. Loop: the first camera key `CU()` is also the last whip key, a `loopEnd` state
  (t < first content word or t > last word) restores the opening pose, `DUR` = last word end + .04, and `mix.py` renders
  4 s past the end and adds that tail onto the start (no fade). New effects there: murmur, birds, crickets.
- `yarin` (English, What If #4 Part 1, 40.4 s, viewers vote PHONE/DOOR) and `yarin2` (Part 2, PHONE won, 41.6 s, vote MEET/CHECK):
  the HOUSE copied verbatim from kayip/yarin (front door BD, porch, rain on layer 1); Part 2 adds the yard outside the door
  (a siding facade = `holedWall` rotated PI at z -4.08 so the house front exists from outside, fence, trees, a lamp), the
  door breaking inward (`backOut` swing + ballistic splinters) and a "rod" prop (shaft + lens + glow + SpotLight + additive
  beam cone, held by an `Arm3D` via `setRod(t, grip, aim)`). A close-up of a moving prop: after `cp.apply`, blend the
  camera's aim onto the prop (`cam.lookAt`). A fallen card: rotate `mesh.rotation.z` about the soles (y lift .2) and fall
  TOWARD the camera's frame, not out of it. Chase through a doorway: keep the camera's x inside the hole for the whole glide.
  New `engage.js` poll icon `rod`; `mix.py` effect `hum`. Part 1 numbers: 90 % average view, 56-57.5 % viewed vs swiped.
- `misir` ("What If You Ruled Ancient Egypt?", English LONG video, 16:9, 368.9 s, 979 words): nine sets side by side
  (`sets.js`, X = pal 0 / tem 200 / val 400 / nil 600 / bat 800 / lab 1000 / emb 1200 / jud 1400 / tmb 1600; only the
  set the camera is in is visible, with its own lights): PALACE (columns, dais + throne, bier, the king's bed with a
  canopy, magicians' table), TEMPLE (Ma'at and Kadesh walls, altar, basin, Ra), VALLEY (tomb door, workers, pyramids,
  robbers at night, procession), NILE (kiosk, fields wet/dry, water level animates, rising columns, gold heap, crowds),
  BATTLE (chariot + horse cards, armies, arrows; the camera FOLLOWS the chariot in frame()), LAB (CT scanner, monitor
  `scanCard`), EMBALM (lion bed, jars, salt, hook), JUDGE (scale, heart, feather, Ammit), TOMB 1922 (sealed wall hole,
  gold room, mask). `lib.js`: painted cut-out crowds (`crowdCard`, poses stand/kneel/cheer/sad/angry/march/dig/carry/plot).
  Toon additions: hats `nemes`, `pschent`, `bob` (+`hatBack`), `fedora`, `anubis` (+`hatBack`, profile by `look` sign);
  `usekh` collar, `fbeard`. Cues by word index; chapter title bars in the overlay; `mix.py` = Hicaz oud/drum/ney per
  section + ~30 synthesized effects. Lessons: a camera line that passes a column (radius .46) shows a black frame, check
  palace shots against the column grid (x ±2.8/±5.2, z -4.6/-1.2/2.2/5.6); `toWorld` ignores `rotation.z`, so lying
  cards need their own mapping (`lieW`); `lit` cards (MeshLambert) go black by firelight, use unlit cards there.
  `bosluk_kes.py` reads `BOSLUK="end=.42,comma=.2,dots=.34"` to override pause targets.
- `odin` ("What If Odin Raised You?", English LONG video, 16:9, 362.7 s, 1057 words, interactive): seven sets (`sets.js`,
  X = vil 0 / cab 100 / edg 200 / wel 300 / jot 400 / cav 500 / rag 600): VILLAGE (log house, door opening inward, torch),
  CABIN (fireplace, table, rune chart on the wall, door on the right wall), EDGE (lone cabin on a cliff, Yggdrasil painted
  on the sky), WELL (trunk + roots, Mimir's pool, the branch of the nine nights), JOTUNHEIM (ice, giants' fire), CAVE
  (Fenrir chained, Gleipnir = glowing tubes), RAGNAROK (burning field that turns green). `creatures.js`: raven, wolf,
  sleipnir (8 legs), fenrir, baby cards; the 24 runes (`FUTHARK`, `drawRune`, `runeGlow`, `chartCanvas`).
  Interactive: "9 RUNES ARE HIDDEN" (one glowing rune per chapter, collected in slots at the end), three PAUSE choices
  (A/B cards + 3-2-1 countdown in silences inserted into the voice), a full-screen "SCREENSHOT THIS" rune chart.
  The "you" grows: kid (1.0) -> kidM -> kidHat -> teen -> adult -> allfather (one eye). Toon additions: `hat: 'wide'`,
  `look.oneEye = 1|-1` (closed scarred lid), prop `spear`, `shushTo: 'eye'`; beards are not drawn in back views.
  Voice: the user edits the script after it is written; `tools/tani_en.py voice.wav script.txt out.json` recognises the
  take with a trigram LM built from the script (Norse names added by PRON) and diffs it against the script; use it when
  `hizala_en.py` fails. `nightSky()` centre (u .5) must face -z: `rotation.y = +PI/2` (with -PI/2 the seam was in front).
  The WELL trunk (radius ~4.4 at y 3, centre z -9) swallowed a card at z -5.5; keep cards at z > -4.7 there.
  `mix.py`: quiet Nordic score (drone, frame drum, harp, bowed string, horn, "ah" choir) per section; ~45 soft effects;
  `voice` cue = a growl that follows the narrator's loudness under Fenrir's lines. The user wants subtle effects (sfx -19 dB).
- `odin_short` (vertical Short cut from `odin`, 40.6 s): imports `/stories/odin/story.js` and maps short time to odin time
  (`SEGS`); odin's `OPT` flags (`bars`, `title`, `camHook(t, cam, cp)` called right after the camera is applied, `front`)
  let a cut-down video re-frame shots without breaking the card facing. Sound: `python3 stories/odin/mix.py stories/odin_short`.
- `dragon` ("What If a Dragon Raised You?", What If #6 Part 1, 44.5 s, viewers vote A DRAGON / B KNIGHTS): odin's VILLAGE
  (x 0, set on fire: roof cones, red sky, embers) and CAVE (x 500: gold heaps `goldTex`, hot stones, a cake, a night entrance
  arch at z 11.5, a painted back rank of knights `P.rank`). `creatures.js`: `dragon(w)` card (poses sit / curl / fly, expr
  calm / soft / scared / angry, mouth, wing phase, throat glow, wingUp; `putDragon()` maps card px to world) and `basket()`.
  Toon additions: `hat: 'helm'` (+ `plume`), props `torch`, `sword`; `engage.js` poll icons `dragon`, `shield`.
  Lessons: a 180-degree camera turn inside the cave showed black mid-glide, use whips; a camera behind the rank card sees
  its back (hide it when cam z > 9.4); `?thumb=1` sets the cover camera. Own `mix.py` (odin's score + wings, cry, crowd,
  purr, sizzle, ignite, march, shout).
- `dragon2` (What If #6 Part 2, 42.5 s, viewers picked A; vote DESTROY / ESCAPE for Part 3): only Part 1's CAVE (x 500), staged
  SIDEWAYS: you left, the dragon in the middle facing +x, five knights + a painted rank on the right. Flying props in story.js:
  `flight()` (arc, then bounce-and-fall or stick), spears, fire arrows (pool of 26 + glows, schedules in `arrowPlan`), two
  chains of torus links (links near the knights hidden, they crossed their faces), spark glows. Dragon `set(..., cover)`
  swings the far wing down over the left as a roof. Poll icon `fire` in engage.js. `hizala_en.py` NUM has '3'.
- `dragon3` (What If #6 FINAL part, 35.2 s, A won: burn them; a SEAMLESS LOOP + subscribe button, no voiced vote): the village
  (basket + a dark new dragon flying over the house) opens and closes it, the cave between. Loop: `loop` = t < T(6) - .47 or
  t > T(113); camera and the dragon then follow `LOOPCAM(loopU(t))` (phase continuous across the seam); encode exactly
  DUR*30 frames (`-frames:v`); `mix.py` renders a 4 s tail, ducks it under the opening line and wraps it onto the start.
  Toon addition `scales` (0..1, red scales rise over the head; use with `red`). A rock wall + winged shadow card (`shadowWall`).
  The series' Part 2 got the channel's best viewed-vs-swiped (65 %) and the most subscribers per view, but stopped at ~1000.
- `magara` ("What If You Woke Up 40,000 Years Ago?", What If #7 Part 1, 45 s, vote ASK HER / RUN): ONE world at x 0: the snowy plain
  where you wake (z 10, a drawn `mammoth()` card walks past, `creatures.js`), the camp (fire at z -8, a 120 m rock cliff with a cave-mouth
  arch at z -14, pines). Ten caveman Toons + an old woman; kneeling = the Toon's `body: 'sit'` switched at runtime (`kneel()` resets `c.key`).
  Phones = `phone3D()` slabs with drawn screens (nosig / bat / light / lock 11:11 / old cracked); close-ups use `insert()` (the phone held
  in front of the camera, an `Arm3D` from its owner). The walk is a camera override (`WALKCAM`) so the camera rides beside you.
  Toon additions: `pattern: 'fur'` (hide with tufts, strap, jagged hem), prop `meat`; poll icon `run`. `hizala_en.py` NUM has 'cavemen'.
  Lessons: a 9:16 frame is ~11 degrees half-wide at fov 40: a figure 0.5 m to the side at 1.6 m is out of frame; a glide whose look
  target swings from far to near leaves empty frames, use a whip.
- `isinla` ("What If You Could Teleport Anywhere?", What If #8 Part 1, 43.8 s, vote STOP / JUMP): four small sets, only the one the
  camera is in is visible with its lights (`SETS`): CLASS (x 0, desks, board, a wall clock card, the bag), BEACH (x 100, sunset `skyDome`,
  sea texture that scrolls, foam strip, palms), BEDROOM (x 200, night, a TV `screenCard` with modes news / faces / boy / room, a world map
  with pins that fill, a red LED "11:47") and the BOY'S ROOM (x 300, the blue "LAST NIGHT" flashback; you land, the boy vanishes).
  Teleport = `tpState(t, segs)` (presence intervals [in, out, charge]): the card squashes in x / stretches in y, a cyan Smoke spiral
  (`makeSwirl`) and a glow; keep `look.flash` low (.22) or the frame goes white. Poll icon `swirl` in engage.js.
  Lessons: the big heads need ~2.1-2.3 m for a face shot; in a 4.2 m room that only fits if the character stands forward (z .6),
  otherwise the camera ends up behind the back wall (black frames). A TV needs ~1.6 m at fov 50 to show its whole width.
- `magara2` (What If #7 Part 2, 45.3 s, A "ask her" won; vote GO HOME / SEND MIA for the final part): imports Part 1's camp
  (`buildWorld`, `rockTex`, `LOOK` are now exported from `stories/magara/story.js`) at x 0 (night), plus the CAVE (x 100, a rock
  tunnel ending in a glowing oval light, hand-print art, dust) and the sepia SCHOOL hallway "1 WEEK AGO" (x 200, lockers, a MISSING
  poster). The old woman is your friend Mia: the reveal is her bead `bracelet()` (spheres around an `Arm3D` hand, `wristUp()`), the
  same one young Mia wears in the flashback. Phone modes added in magara/creatures.js: `photo` (you laughing at school), `bat2`, `bat1`.
  Lessons: hide the kneeling men within ~2 m of the camera (they filled two-shots); the fire cones draw over a card standing in front
  of the fire (hide them when the camera looks back at it); keep the light's glow small (bloom whited the cave out).
- `iq` ("What If You Were Born With 1000 IQ? (Full Story)", English LONG video, 16:9, 587 s, 7 chapters, two PAUSE choices):
  seven sets in `sets.js` (X = hosp 0 / clin 100 / house 200 / sch 300 / out 400 / inst 500 / low 600): nursery with 4 bassinets
  + dose chart, clinic with a scanner, the house (TV, desk with notes, crib, sofa, chess), school, outside (road, kite, glass
  Institute), the Institute room (the machine + red button) and the lowest floor (missile, water machine, server racks).
  `babyCard()` (eyes/mouth/look/blush), glowing `formulaCard`s orbiting via `forms(..., op)`. Toon props `syringeR/B`, `book`,
  `mug`, `notebook`. Lessons: formula cards orbiting close to a face white it out (radius .85 behind the head, opacity .55);
  school close-ups from the board side (cards billboard); a big dark set needs a ceiling light + emissive strips.
  Render: 4 workers took ~2 h for 17,610 frames; split the slowest worker's tail into helpers when others finish.
