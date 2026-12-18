# Dharatatva — Step 1 v10 (Editorial PDP Dock · Psychoactive Word Scrub · Full-Screen Right-to-Left Pop Cart · App-Wide Bidirectional Write-In)

## v10 Updates
1. **PDP Bare Shortcut Heads:** `DETAILS • REVIEWS • FAQ` rendered as clean bare uppercase text with solid black dots between items (zero pill backgrounds).
2. **PDP Frosted Action Card Redesign:** Full-height product photo (`8px` equal top/bottom/left padding), Name → Sale/Cut Price → breathing gap → bare `− 1 +` quantity stepper (no pill) on left & ALL-CAPS bare `+ CART` on right. Smoothly morphs into a sleek frosted pill on scroll with zero double text.
3. **ALL-CAPS Bottom Category Label (Grid & List):** `MEN ⌃`, `WOMEN ⌃`, `KIDS ⌃`, `HEALTH ⌃` match the exact ALL-CAPS font size & styling of `+ BAG`.
4. **Tighter PDP 2-Line Title:** Reduced vertical gap between `titlePart1` and `titlePart2` (`line-height: 0.86`, `margin-top: -4px`).
5. **Zero Scroll Dead-Zone Over PDP Hero/Video:** Strict `pointer-events: none !important` on all pinned media/video layers, GPU-promoted `#pdpScrollBody`, hit-testable `pan-y` hero spacer, and instant reel pause on vertical drag `> 6px`.
6. **Sequential Word-by-Word Scrub (`video_1.mp4`) + Global Bidirectional Write-In (`video_2.mp4`):**
   - PDP Story illuminates sequentially word-by-word, left-to-right as you scroll down (and un-fills scrolling up).
   - Scrollable content blocks across PDP, Cart Drawer, and Info Sheets smoothly write in word-by-word whenever entering the viewport — and replay cleanly when scrolling up and back down.
7. **Full-Screen Top-Right Pop Cart Drawer (`video_2.mp4` + Menu Pop):** Pops smoothly right-to-left & top-to-bottom from the Cart icon to full screen (`8px` equal margins) and elastically pops back into the Cart icon on close.
