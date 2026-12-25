# For G'mom — a Truitts Christmas card

An animated Christmas card and companion website made for **G'mom**, from **Joy, Walter, James, Craig, Bryce, and Newt**.

It is a fully static site: no backend, no database, no tracking. Build it, drop `dist/` on any static host, and send G'mom the link.

---

## Quick start

Requirements: **Node 20+** and npm.

```bash
npm install
npm run dev        # local dev server (Vite prints the address)
npm run build      # type-checks and builds the static site into dist/
npm run preview    # serves the production build locally
npm run typecheck  # TypeScript check (alias: npm run lint)
```

---

## What's in the site

| Section | What it does |
| --- | --- |
| **Cover** | Snow, a gold-sealed envelope addressed to G'mom, and one clear call to action: **Open your card**. Clicking also unlocks the music (browsers require a tap before audio). |
| **The card** | A ~1 min 54 s cinematic sequence: Christmas Eve reading photo comes alive → golden tree-star bloom → Christmas morning photo of everyone holding up the gifts and cards G'mom gave them comes alive → a note, line by line, at a comfortable reading pace → **Merry Christmas, G'mom** in sparkling gold script, signed by everyone (and Newt). |
| **A Letter for G'mom** | The same note set as a keepsake letter on cream paper, with a print button. |
| **From All of Us** | Optional short personal notes from Joy, Walter, James, Craig, and Bryce, supplied through environment variables. Blank notes simply disappear; if all five are blank, the whole section and its nav link disappear. |
| **Twelve Days of G'mom** | Twelve hand-built glass ornaments. Tap one to open a reason we love her; open them one at a time, or all at once. |
| **Christmas, Together** | The two photos as tilted snapshot prints with captions and a single-photo lightbox. |
| **With all our love** | A closing blessing, everyone's names, a replay button, and a quiet footer. |

### The card, beat by beat

| Time | Moment |
| --- | --- |
| 0:00–0:07 | Overture: "For G'mom" over the living Christmas Eve photo. |
| 0:07–0:32 | **Christmas Eve** — slow camera push with 2.5D parallax; tree lights twinkle, snow drifts past the windows, everyone breathes gently, Newt's tail wags and head lifts toward the story, the page flutters. Two lines from *A Visit from St. Nicholas* (public domain, 1823) appear and fade. The camera pushes toward the tree star. |
| 0:32–0:41 | **The Golden Bloom** — the star swells into warm gold with bokeh and sparks while the scene dissolves into Christmas morning, sharpening from soft focus. |
| 0:41–1:00 | **Christmas Morning** — the family bundled on the couch, holding up the gifts and cards they received from G'mom; light glints and sparkles, gentle breathing, a soft line about being together. |
| 1:00–1:35 | **The Note** — the morning photo dims under a pine-green scrim. "G'mom," and four short passages appear one at a time with generous reading time. Pause / Back / Next are always available; nothing is timed as a test. |
| 1:35–1:54 | **Merry Christmas, G'mom** — huge gold-foil calligraphy sweeps across the screen over the still-living morning photo, with sparkles, snow, the signatures, and the final chord. |

The score is a continuous 114-second original arrangement of the public-domain carol **"Silent Night"**, rendered locally from MIDI (see `tools/`). Every DOM cue is driven off the same audio clock, so picture and music stay locked.

### Controls & accessibility

- **Before the card:** the camera/photo is one tap away. No autoplay audio.
- **During the card:** play/pause, replay, mute, close, progress, elapsed time, and Back/Next line buttons while the note is on screen.
- **Keyboard:** `Space` play/pause, `M` mute, `←`/`→` previous/next note line, `Esc` close, `Tab` is trapped inside the card while it is open. Focus returns to **Open your card** on close.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, the card swaps the WebGL living photo for a calm fade-through-dark photo sequence with the same text and music. All CSS sheen, sparkle and reveal animations are switched off site-wide.
- **No WebGL2:** the card falls back automatically to a gentle CSS/JS Ken Burns crossfade with a gold flash at the transition, keeping the full timeline and audio.
- **Screen readers:** the card is a labelled modal dialog with a full hidden transcript of the scenes and note. Both photos have descriptive alt text; controls have visible or ARIA labels; ornaments expose pressed state and update a live region.
- **Mobile portrait:** the card becomes a framed "photo on top, story below" layout so faces are never cropped off on narrow screens. All final text fits from 320 × 568 upward.

---

## Personal notes via environment variables

Copy `.env.example` to `.env.local` and fill in any (or all) of:

```dotenv
VITE_NOTE_JOY=
VITE_NOTE_WALTER=
VITE_NOTE_JAMES=
VITE_NOTE_CRAIG=
VITE_NOTE_BRYCE=
```

- Leave a value empty and that person's card is omitted.
- Leave all five empty (the default) and the **From All of Us** section and its navigation link are not rendered at all.
- For a line break inside a note, use `\n`: in `.env.local`, write `VITE_NOTE_JOY="Line one.\nLine two."`; in a GitHub Actions variable, typing `Line one.\nLine two.` works too.
- Vite inlines `VITE_*` values at build time, so set the same variables in your host's build settings before deploying. (Do not put anything private in them — they become part of the public static bundle.)
- **On the live GitHub Pages site:** add or edit repository **Variables** named `VITE_NOTE_JOY`, `VITE_NOTE_WALTER`, `VITE_NOTE_JAMES`, `VITE_NOTE_CRAIG`, and/or `VITE_NOTE_BRYCE` (repo → Settings → Secrets and variables → Actions → Variables tab, or `gh variable set VITE_NOTE_JOY --body "..."`). Then push any commit or run the **Deploy to GitHub Pages** workflow again (`gh workflow run deploy.yml`) to rebuild.

Card copy, the letter, captions, ornament messages, and alt text live in [`src/content.ts`](src/content.ts).

---

## Hosting

**Live site (GitHub Pages):** <https://49115566.github.io/gmom-christmas-card/>  
**Repository (public):** <https://github.com/49115566/gmom-christmas-card>

### GitHub Pages — automatic deploys

- Pushing to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs `npm ci` + `npm run build` on Node 22 and deploys `dist/` with the official GitHub Pages Actions. There is no `gh-pages` branch to maintain.
- You can also run it manually from the Actions tab or with `gh workflow run deploy.yml` (handy after changing a repository variable).
- Repository **Variables** (`VITE_NOTE_JOY`, etc.) are passed into the build as described above. They are optional; unset variables are simply empty.
- Repository Pages settings: **Source = GitHub Actions** (already configured).
- `og:url` and `og:image` in `index.html` point at the live Pages URL. If you rename the repo or move to a custom domain, update those two tags.

### Any other static host

```bash
npm ci
npm run build
# upload everything in dist/
```

- **Build command:** `npm run build` · **Publish directory:** `dist` · **Node:** 20 or newer.
- Works on Netlify, Vercel, Cloudflare Pages, S3 + CloudFront, or any plain web server. `base: './'` in `vite.config.ts` means every asset is relative, so it works at a domain root **or** in a subfolder.
- It is a single-page site with hash anchors only, so no SPA rewrite rules are needed.
- Add any `VITE_NOTE_*` variables in the host dashboard **before** building (or set them in GitHub repository Variables for the Pages workflow).
- If you host somewhere other than the Pages URL, update the absolute `og:url` / `og:image` tags in `index.html` to match.
- The site sets `noindex, nofollow`, so it will not show up in search engines.

> **Privacy notes**
>
> - **Photo metadata / location:** neither source photo contains GPS or place metadata (EXIF GPS IFD empty; no GPS fields in XMP; no City/Sub-location/State/Country fields in IPTC). The web copies in `public/media` are rebuilt from pixels only by `tools/prepare_images.py` and audited to contain no EXIF, GPS, XMP, IPTC, MakerNotes, thumbnails or comments. `og-cover.jpg` is stripped too. The original `IMG_*.jpeg` files are not copied into `dist/` and are listed in `.gitignore`, so a git-based deploy never publishes them. If you ever swap in new photos, run `python tools/prepare_images.py` and check its audit output before building.
> - **Who can see the card:** the stripped photos and the music are public files in the built site. Anyone with the URL can open them. Share the link only with people you want to see the card.

---

## How it is built

```
src/
  App.tsx                  page composition, card open/close, audio priming
  content.ts               all site copy, letter, ornaments, photo captions
  components/              Header, Hero, LetterSection, FamilyNotes, TwelveDays, Gallery, Closing, OrnamentIcon, Snowfall, Reveal
  card/
    CardOverlay.tsx        card modal: renderer lifecycle, master clock, controls, keyboard, HTML overlay
    renderer.ts            WebGL2 pipeline (two scene FBOs + final composite, DPR and pixel-budget caps)
    shaders.ts             living-photo shader + golden-bloom/vignette/grain composite
    camera.ts              photographic camera moves (zoom around tree star, ease-out on morning)
    particles.ts           2D canvas: ambient motes, bloom sparks, finale snow and four-point twinkles
    buildTimeline.ts       GSAP paused timeline for every title, caption, note line and the finale
    timeline.ts            shared cue timings (seconds), matched to the score
    assets.ts / audio.ts   preloading, shared audio element, prime/stop helpers
  styles/                  global.css (site) + card.css (card, all breakpoints)
  lib/                     asset() base-path helper, reduced-motion hook
public/
  media/                   processed web photos (webp + jpg)
  masks/                   authored depth, lighting/window/motion masks and breathing weights
  audio/silent-night.mp3   original rendered score (114 s, 192 kbps)
  og-cover.jpg, favicon.svg
tools/
  prepare_images.py        auto-orients, resizes and metadata-strips the two source photos into public/media
  make_masks.py            builds public/masks/* from public/media/*
  compose_music.py         writes the MIDI score timed to timeline.ts
  render_music.sh          TiMidity++ (FluidR3_GM) → ffmpeg master → public/audio/silent-night.mp3
IMG_2960.jpeg, IMG_2976.jpeg   the two original photos (kept untouched, gitignored, never deployed)
```

### How the "living photo" works

Each photo is rendered in a single fragment shader using five textures: the photo, a smooth depth map, a lighting/window/motion mask pack, a secondary motion pack, and breathing weights.

1. **Camera** — `camera.ts` samples eased keyframes for view centre and zoom, clamped so the view never leaves the photo. The fragment shader maps screen UVs through that camera; the final pass composites two scene framebuffers so scene A can push into the tree star while scene B eases out of soft focus.
2. **Parallax** — a tiny camera drift is multiplied by `(depth − 0.52)`, so Newt and foreground legs shift a little more than the wall and tree. Amplitude is deliberately around a few thousandths of the frame.
3. **Micro-motion** — soft feathered weights bend real pixels rather than moving cut-out layers: per-person breathing and sway, Newt's tail rotating around its base and his head tilting toward the book, and a right-page flutter. Amplitudes are small enough that faces stay completely natural.
4. **Light** — a colour-derived emissive mask makes the tree and window fairy lights twinkle; warm-gold garland glints shimmer separately. On Christmas morning, bright saturated details on the cards and wrapping twinkle as pin-point glints.
5. **Weather** — three parallax layers of procedural snow drift downward inside feathered window masks in the Christmas Eve photo.
6. **The hand-off** — from 32 s the camera pushes toward the star while a screen-space gold bloom grows from the star's projected position; `uMix` hands A over to B underneath the bloom at its brightest, then the bloom falls away as B's defocus blur resolves. The same star projection seeds a canvas-particle burst.
7. **Final composite** — contrast lift, a touch of warmth, a radial vignette, fine animated grain, and the opening fade are applied in one pass. No scene pass runs when it is not on screen (A after 41.6 s, B before 31.2 s), and rendering pauses when the clock is paused.

The renderer caps device pixel ratio at 1.75 and caps total pixels around 2.7 M, so Retina laptops and 4K displays stay smooth while CSS keeps the layout crisp.

### Rebuilding the visual assets (optional)

The generated files in `public/media` and `public/masks` are already in place. Only rerun these if you change photos or want to tune motion masks.

```bash
# Python 3 with Pillow (+ NumPy for make_masks.py)
python tools/prepare_images.py   # source photos -> clean, oriented, resized public/media copies (metadata audit included)
python tools/make_masks.py       # rebuild public/masks/* to match
```

- `prepare_images.py` auto-orients `IMG_2976.jpeg`, resizes both photos to 2560 px on the long edge, writes WebP + JPEG copies, and rebuilds them from raw pixels so no EXIF/GPS/XMP/IPTC/MakerNote/thumbnail/comment data carries over. It prints a source location report and an audit of every generated file, and exits non-zero if any metadata is found.
- Coordinates in `tools/make_masks.py` are normalised to each photo. `eve` uses the full-frame sitting photo (aspect 2560:2051); `morning` uses `IMG_2976.jpeg` after EXIF auto-orientation (aspect 2560:1920).
- If you swap in new photos, keep the same two source filenames (or edit `SOURCES` in `prepare_images.py`), rerun both scripts, then retune the ellipse/capsule coordinates in `make_masks.py` and check `/tmp/opencode/preview/*-masks.jpg` (or change `PREVIEW` at the top of the script).

### Rebuilding the music (optional)

The shipped MP3 is already in `public/audio/silent-night.mp3`.

```bash
# Python 3 with mido; TiMidity++ with FluidR3_GM.sf2; ffmpeg (libmp3lame)
python tools/compose_music.py
bash tools/render_music.sh
```

- `compose_music.py` writes `tools/build/card-score.mid` at 60 BPM (one beat = one second), 114 seconds long, with sections placed at the same timestamps as `src/card/timeline.ts`: overture 0–7, verse 1 7–31, bloom 32–41, verse 2 41.5–60, quiet note bed 60–95, D-major finale 95.5–114.
- `render_music.sh` renders with FluidR3_GM, adds gentle EQ/echo, trims to 114 s, fades the tail, targets −17 LUFS / −2 dBTP, and encodes 192 kbps MP3.
- **If you move major cue times**, update both `src/card/timeline.ts` (and the matching tweens in `buildTimeline.ts`) and the timestamps in `tools/compose_music.py`.

---

## Verification checklist (what was tested)

- `npm run typecheck` and `npm run build` pass cleanly.
- Metadata audit (`python tools/prepare_images.py`): both source photos report zero EXIF GPS entries, no XMP GPS fields and no IPTC place fields; all four generated web photos are clean, and no source originals are present in `dist/`.
- Production build works from both a domain root and a nested subfolder (all assets relative).
- Chrome (headless and real user flows): blank env hides the notes section and its nav link; five notes render as 3 + 2; four notes render 2 × 2 on desktop and full-width on mobile.
- Card controls: play/pause, Space, mute, replay, close, Esc, focus return, body scroll restore, Back/Next line navigation while paused and while playing.
- Twelve Days: single open, open all 12 (summary list), reset; progress counter and live region updates.
- Gallery: lightbox opens with image, closes via Esc/backdrop/button.
- Card layout captured and reviewed at 1920×1080, 1440×900, 768×1024, 390×844, 375×667, 320×568, and 844×390 landscape, at overture, Christmas Eve captions, bloom, morning, each note line, and finale.
- `prefers-reduced-motion: reduce`: fade-through-dark fallback and no sheen/twinkle animations.
- WebGL disabled: automatic fallback with Ken Burns + gold flash, no console errors.

---

## Credits

- Made with love for **G'mom** · Christmas 2026 · **The Truitts**.
- Typefaces: Cormorant Garamond, Great Vibes, and Inter, self-hosted via Fontsource (SIL Open Font License).
- Music: original arrangement of the traditional carol *Silent Night* (public domain), composed and rendered for this card.
- Story excerpt: *A Visit from St. Nicholas* (Clement Clarke Moore, 1823; public domain).
