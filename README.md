# Dharatatva — Mobile-First Ayurvedic Web App (v4 Android-Bulletproof Build)

Fixes every remaining Phase 1 issue seen in `1000134447.mp4` (and confirmed in Incognito).

## v4 Changelog
1. **Eliminated Android Chrome / PWA Hit-Test Freeze (Menu, X, Grid & List)**
   - Replaced nested CSS `transform-style: preserve-3d` rings with **exact flat 2D cylindrical projection** (`translate3d` + leaf `perspective(900px) rotateY`) + `30fps` update cap. Zero `preserve-3d` z-buffer fighting, drastically lighter GPU load.
   - Moved fixed chrome (`#siteHeader`, `#cornerMenuPanel`, `#bottomDock`, `#detailOverlay`, sheets, `#introOverlay`) directly under `<body>` outside `#appShell`.
   - Removed heavy `backdrop-filter: blur(...)` over animated rings from `.bottom-dock`, `.menu-scrim`, and `.sheet-scrim` (replaced with crisp parchment fills).
   - Removed conflicting capture-phase `pointerup` fallback; fixed `closeMenu(fromScrim)` strict boolean bug (`=== true`) so the `X` close button never ignores rapid taps.
   - Added `pointer-events: none` on child icons/spans inside fixed buttons so taps register cleanly on `<button>`.
   - Added hidden optional `?debug=1` live tap HUD (`dharatatva.github.io/drtv/?debug=1`).
2. **Eliminated Double-Logo Splash Flash**
   - Added real `manifest.json` + crisp PNG icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) matching `#F4EDDF` parchment.
   - Added `splashSettleMs: 180` smooth fade-in on `#introLogo` and faded wordmark/tagline when orbiting starts (`is-orbiting`).
3. **Slow-Motion Cinematic Blast & Silky Logo Glide**
   - Blast switched to smoothstep curve over `1450ms` (`blastDist = H * 0.72`) so all 9 cards visibly drift and burst outward before fading.
   - Center-to-header emblem glide slowed to `1250ms` with `cubic-bezier(0.45, 0, 0.20, 1)`.
   - Counter uses gentler `gentleCounterEase` over `2050ms`.
4. **Calmer Ring Rotation & Clean Bottom Clearance**
   - Slowed `ringSpeedDegPerSec` to `5.2 deg/s` (`~8.5–9.6s` per card), editable in `js/config.js`.
   - Increased bottom padding so `KIDS` / `HEALTH` pills sit clearly above the dock.
5. **Cache Reset (`dharatatva-v4`)**
   - Bumped `sw.js` to `dharatatva-v4` with `?v=4` query strings to purge old `v1`/`v2`/`v3` caches.
