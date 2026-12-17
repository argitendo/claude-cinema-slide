# cinema-slide

Cinematic presentations made entirely in code: one HTML file, real-time WebGL, shader transitions, camera moves and procedural sound. No AI-generated images or video.

![cinema-slide demo](docs/demo.gif)

This repo contains two things:

1. **The `cinema-slide` Claude skill**, instructions that let Claude build decks like this from a brief and a list of facts.
2. **The engine and an example deck**: "Seberapa Haus Satu Pertanyaan AI?" ("How Thirsty Is One AI Question?"), 8 scenes about water and data centers.

## What's inside

```
release/cinema-slide.zip                  skill, ready to upload to Claude
skill/cinema-slide/SKILL.md               skill instructions
skill/cinema-slide/engine/engine.js       stage, beats, text, post-processing, transitions, audio, presenter controls
skill/cinema-slide/engine/template.html   HTML shell
skill/cinema-slide/engine/build.py        bundles engine + scenes into one HTML file
skill/cinema-slide/engine/walk.py         headless screenshot per beat (for self-review)
examples/air-datacenter/                  8 example scenes
```

## Using the skill

### In Claude (web, desktop, mobile)

1. Download `release/cinema-slide.zip` from this repo. Don't unzip it.
2. Make sure code execution and file creation are turned on in your Claude settings.
3. Go to **Customize > Skills**, click **+**, choose **Create skill**, then **Upload a skill**, and upload the zip.
4. Make sure the `cinema-slide` toggle is on.

### In Claude Code

Copy the `skill/cinema-slide` folder to `~/.claude/skills/` (all projects) or to `.claude/skills/` inside a project.

### Asking for a deck

For best results use Opus with effort set to High or above, then write something like:

> Use the cinema-slide skill. Make a 6-scene presentation about [topic] for [audience].

The on-screen text can be in any language; just say which one.

What happens next:

1. Claude drafts a brief and a list of facts with sources. Check the numbers, then reply "ok".
2. Claude builds every scene on its own and checks the result through screenshots. This can take a while.
3. Claude hands over the deck as a single HTML page. Open it on a laptop, watch it, then ask for changes by scene number, e.g. "scene 3 is too dark".

### Tips

- Bring your own facts and sources if you have them. The skill checks every number before it builds, and a deck is only as good as its facts.
- One idea per scene works best. Six to eight scenes is the sweet spot.
- Describe a feeling or a visual for each scene if you have one in mind ("the city slowly runs out of water"). Otherwise Claude picks the visual metaphor.
- Ask for revisions by scene number and be specific: "scene 2, slower camera", "scene 5, bigger numbers".

## The example deck

"Seberapa Haus Satu Pertanyaan AI?" follows one AI question from a chat box to a chip, a cooling tower, a glass of water, 16,500 Olympic pools, a town's water supply and back into the ocean.

![The 8 scenes of the example deck](docs/scenes.jpg)

## Building the example deck

Requires Node.js and Python 3.

```bash
npm install
npm run build:example
# open dist/index.html in Chrome
```

For your own deck:

```bash
python3 skill/cinema-slide/engine/build.py scenes/a.js scenes/b.js --title "Title"   # optional: --footer "footer text"
```

## Presenter controls

`→` / Space / click: next · `←`: back · `A`: autoplay (great for screen recording) · `N`: speaker notes · `G`: scene grid · `F`: fullscreen · `M`: sound · `1-9`: jump to scene · `?`: help

## Facts in the example deck

Every number on screen has a source caption:

- Li, Yang, Islam & Ren, "Making AI Less Thirsty", Communications of the ACM (2025)
- Sam Altman, "The Gentle Singularity" (10 June 2025)
- Equinix, Water Usage Effectiveness
- Google 2026 Environmental Report (2025 data)
- Oregon Public Broadcasting and The Oregonian (The Dalles, Oregon)
- NOAA and UC Berkeley (residence time of water in the atmosphere)

Derived figures (41 billion liters, 16,500 pools) are calculations and are marked as illustrations.

## Credits

Inspired by "The Last Boring Slide", posted by @fluxxrider. The code in this repo was written from scratch.

Made by [Argi Tendo](https://argitendo.com).

## License

Code: MIT, see `LICENSE`. Third-party libraries and fonts: see `THIRD_PARTY.md`.
