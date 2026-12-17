# Dharatatva — Step 1 (Fresh Modular Foundation)

Clean Step 1 build testing ONLY:
1. Preymaker-inspired minimal parchment loader (`LOADING...`, center leaf emblem, `DHARATATVA`, *Elements of Earth*, brass hairline bar, `000% -> 100%`).
2. `100%` hold + soft diagonal brass sheen + radial zoom portal opening.
3. Smooth 1:1 center-to-header emblem glide straight into `#headerLogoImg`.
4. Garcy-inspired bottom-to-top fanned entry wave settling into **4 category-wise curved galleries** (`MEN`, `WOMEN`, `KIDS`, `HEALTH`) with mathematically guaranteed **zero overlap** (~13.8px+ minimum gap across `360px–480px` phones and all drag offsets).
5. Smooth horizontal swipe/drag on every category row + calm `Replay` button.

## Files Included
- `step1-loader.html` — Open at `https://dharatatva.github.io/drtv/step1-loader.html` (ya direct `/drtv/` par kholne ke liye is file ko `index.html` rename kar dein).
- `css/step1.css` — All Step 1 styles.
- `js/data.js` — All 30 real Dharatatva products (`men`, `women`, `kids`, `health`).
- `js/step1.js` — Timing knobs (`STEP1_TIMING` top par), loader + wave + curved drag engine.
- `assets/` — `logo.svg` + saari `39` product/detail/ritual/parchment `.webp` images (Steps 2–5 mein dobara upload nahi karni padengi).

## Speed Tweak Kaise Karein
`js/step1.js` ke top par `STEP1_TIMING` object mein values change karein:
- `counterMs`: `1850` (000% -> 100%)
- `fullHoldShineMs`: `440` (100% pause & shine)
- `logoGlideMs`: `1050` (center -> header glide)
- `waveRiseMs`: `1120` (bottom-to-top rise wave)
- `autoDrift`: `true` / `false` (`autoDriftCardsPerSec: 0.085` ≈ 12s per card)
