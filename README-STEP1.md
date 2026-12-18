# Dharatatva — Step 1 v8 (10/10 Polish Release)

## All v7 Issues Fixed in v8
1. **1:1 Shared-Element Zoom (Open & Close):** `#pdpZoomGhost` lands pixel-exact onto `#pdpMediaBox` (`22px` radius) and reverses cleanly back into the tapped card on `< Back` — zero full-screen overshoot and zero double-bottle flicker.
2. **Zero Scroll Dead-Zone + Clean Opening Frame:** `.pdp-scroll-body` is scrollable anywhere on screen (`pointer-events: auto`), short tap on `#pdpHeroSpacer` toggles hero video pause/resume, and `.pdp-hero-spacer` (`92dvh`) keeps story copy cleanly below the fold so nothing collides behind the bottom CTA on open.
3. **Zero-Glitch Brunello Card → Pill Morph:** Sequenced crossfade ensures expanded and compact titles never appear together during scroll transitions; bottom-right Sound icon aligns cleanly on the exact `44px` horizontal axis of the compact pill.
4. **Top Parchment Scrim + Full Pinned Title Fade:** Dedicated `.pdp-top-scrim` protects `< Back` and Cart icons from scrolling copy, and the 2-line hero title fades smoothly to `opacity: 0` by `150px` scroll.
5. **Uncropped Reel Slides + Zero Pause Ghosting + Crisp 5 Circles:**
   - Editorial `detail-*` and `ritual-*` slides use safe uncropped framing (`.is-editorial-slide`) on parchment — zero cropped letters.
   - PDP and List reels start directly on Scene 2 after the `3.5s` front-image hold (zero double-label blur) and cut crisply on pause (`0.12s`, zero ghosting).
   - List View 5 round circles zoom `1.38x` onto each bottle/jar over a rich lower parchment scrim.
6. **Bulletproof Mobile Chrome Audio Unlock:** `dt-audio-state` listener binds before `enableAutoPlay()`, and `AudioContext` initializes/resumes inside Chrome-trusted `touchend`/`pointerup`/`click` events with `onstatechange` UI sync.
