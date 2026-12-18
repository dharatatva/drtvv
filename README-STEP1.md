# Dharatatva — Step 1 v7 (Grid Polish · Continuous Story List View · Fullscreen Editorial PDP)

## v7 Changes
1. **Grid View Polish:** Product Name + Sale/Cut Price + `+ Bag` (icon + "Bag") elevated cleanly (`bottom: 88px`) for better breathing room above the bottom category label.
2. **List View Upgrades:**
   - `3.5s` hold before auto-playing video/reel so users can read & view the product bottle first.
   - Removed `"All"` from category picker (`Men`, `Women`, `Kids`, `Health` only).
   - Product Name + Price + `+ Bag` placed **above** the 5 round circles; smoothly animates & hides when video plays, and animates back when paused.
   - 5 round circles sized & spaced full-width (`space-between`, `12px` edge padding) to eliminate side gaps.
   - Continuous 30-product chain (`Men → Women → Kids → Health → Men`) with live category label updates + instant category jump from bottom picker.
3. **Fullscreen Product Detail Page (PDP):**
   - **Zoom Landing:** Clicking any product card zooms smoothly out of the card to full screen.
   - **Hero & Auto-Play:** Two-line oversized title slides in from left & right (`titlePart1` / `titlePart2`), centered hero image holds `3.5s` then plays video/reel; tapping pauses & restores front image (tap again to resume).
   - **Scroll Illumination:** Scrolling pauses video immediately, softly pins the front image behind rising content, and illuminates story copy word-by-word from faded to crisp dark ink.
   - **Brunello-Style Floating Bottom Dock:** Expanded product action card at top smoothly narrows into a compact horizontal pill on scroll, with `Details`, `Reviews`, `FAQ` shortcut jump chips above it.
   - **Minimal PDP Chrome:** Only `← Back` (top-left), `Cart` (top-right), and `Sound` (bottom-right).
