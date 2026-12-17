---
name: cinema-slide
description: Builds cinematic WebGL presentations as one HTML file, with real-time 3D scenes, camera moves, shader transitions and procedural sound. Use for 3D, cinematic or WebGL decks.
---

# Cinema Slide

A deck that feels like a short film. One HTML file: three.js inlined, fonts embedded as base64, no network requests, no AI-generated images or video. Every visual is code: shaders, geometry, noise, light.

## Workflow: lock the facts, then build autonomously

Only two checkpoints with the user. Do not stop between scenes.

1. **Brief and facts (checkpoint 1).** Get topic, audience, on-screen language, and rough length (default 6-8 scenes, ~2 min). If the user gives a free creative prompt, don't over-ask: propose the angle yourself. Research every number you plan to show and present a fact block: claim, number, date, source, confidence. Flag scope differences between sources. Wait for "ok" on the facts only.
2. **Concept.** One physical metaphor per scene (a glass vs a drop at true volume scale, a tank holding a whole city's water, a field of Olympic pools). Plan beats, on-screen text, captions, speaker notes and transitions yourself.
3. **Build.** Engine first (spec below), then every scene, in one run.
4. **Self-review loop (mandatory, at least two passes).** Render headless screenshots of every beat and of transitions mid-flight (Playwright + Chrome with `--use-angle=swiftshader`, a `?speed=N` query param to speed time). Fix before showing the user: unreadable text, washed-out or flat frames, aliasing, overlapping text, wrong camera framing, anything that looks like clip-art or pixel art.
5. **Deliver and iterate (checkpoint 2).** Publish, tell the user what to check on a real GPU, then fix per scene number.

## Engine spec

If this skill folder contains `engine/` (engine.js, template.html, build.py, walk.py), start from it: write each scene as its own .js file that calls `DECK.push({...})`, then run `python3 engine/build.py scene1.js scene2.js --title "..."` after `npm install three@0.159.0 @fontsource/newsreader @fontsource/inter @fontsource/jetbrains-mono`. Otherwise write an engine that meets this spec.

- Fixed 1920x1080 stage, letterboxed; all layers scale together.
- Scene registry: `{id, title, enterWith, hud, post, beats:[{dur, delay, hold, page}], notes:[], create(ctx) -> {enter, exit, beat(b,dir), update(state), render(target)}}`.
- Beat timeline: Right/Space/click next, Left back (going back snaps to the beat's end state). State helpers: `k(beat, t0, t1, ease)`, `at`, `since`, `p[]`, `time`, `dt`, `dir`, smoothed `mouse` for parallax, quality `q`.
- Text: Canvas2D layer uploaded as a texture and composited inside the scene's render target (so transitions affect text), with `show(text, {font, size, align, style: rise|blur|fade, by: word|line|glyph, stagger, out}, progress)`. One serif, one sans, one mono.
- HDR pipeline: half-float targets, 4-level bloom, ACES, halation, vignette, grain, saturation/contrast; post params per scene, eased between scenes.
- Transitions are full-screen shaders from target A to B, each with its own sound.
- Presenter keys: N notes, G grid with live thumbnails, A autoplay (for screen-recording reels), F fullscreen, M mute, ? help, 1-9 jump. Cursor hides when idle.
- Quality scaler lowers resolution when FPS drops. Cap `dt`.
- Optional footer on every slide, only if the user asks for one (`--footer`), with `mix-blend-mode: difference` so it reads on light and dark slides.
- HUD: one small mono number per beat (`page`).
- One recurring UI motif reused across scenes (for example a callout ring or a selection box with handles).
- For raymarched scenes, TAA-style jitter accumulation when they shimmer.
- Thumbnails of every scene are captured while presenting so a closing scene can reuse them.

## Scene design patterns that work

- **Scale ride:** one continuous camera move from human scale to absurd scale, with live numbers.
- **Exponential made physical:** objects that each grow by a fixed ratio (dominoes x1.5), so the audience feels compounding.
- **Warp a familiar object:** a calendar, map, chat box or chart whose parts resize or react to the data.
- **True-scale comparison:** a glass next to a drop drawn at their real volume ratio.
- **Same scene, two outcomes:** split screen with a draggable divider.

## Camera language (what makes it feel like a film)

- Every scene moves: drift, parallax, a pull-back or push-in tied to beats. Never a static frame.
- **Stack transition:** the slide becomes a sheet of paper on a desk, the camera pulls back and tilts, the next sheet drops on top (paper + thud sound), the camera pushes into it.
- **Scale ride:** one continuous move from human scale to absurd scale (one pool to 16,500 pools).
- **Dive / rise:** cross a boundary in one shot (above water to under water, chip to cooling tower).
- **Closing pile:** pull back from the last slide to reveal every slide stacked on the desk.
- **Bookends:** open and close on a deliberately ordinary frame (a default chat box, a dull template slide).

## Transition catalog

All are full-screen shader passes between render target A and B, each with its own sound. Built and tested: fade, ripple (drop rings from the centre), wash (water front sweeps across), steam (noise dissolve with a vapour edge), split (line opens from the centre), stack (sheets on a desk, camera pulls back and pushes in).

More options: portal-in/out (next slide is a quad in the old scene, camera flies into it), fold (slide folds into a paper airplane), flaps (split-flap tiles flip), slam (printing-press stamp, ink ripple), daybreak (dissolve into bokeh), line (CRT collapse to one glowing line), tear (paper tears down the middle with fibres and scraps).

## Audio (procedural WebAudio only, starts on first click)

One-shots: tick, click, whoosh, rise, sub, shimmer, drop, bubble, splash, paper, thud. Ambient beds driven by scenes: hum, air, tension, waves, rain (with random drops), underwater.

## Quality bar and lessons learned

- Physically plausible light: soft shadows, AO, depth fog, filmic tone; no default three.js look.
- 60fps at 1080p on a modern laptop; degrade gracefully.
- Copy is short and declarative, one idea per beat. Speculation is labelled "illustration".
- Keep text readable: dim or darken the scene behind text; never put light text on a bright sky.
- Emissive or glowing surfaces must vary inside each block, or they read as pixel art.
- Check every "true scale" claim with real arithmetic before drawing it.
- Never present numbers with different scopes, units or years as like-for-like; say so on screen.
- Every on-screen number has a small source caption; derived numbers say "illustration" or show the arithmetic.
- Headless renders run slower than real time; judge timing on a real GPU.

## Fact check (mandatory)

Never invent sources, quotes or statistics. If a claim cannot be verified, say "This needs verification" and leave it off the screen.

## Output

Publish the single HTML file as an artifact. three.js (MIT) and the fonts (SIL OFL) may be inlined.
