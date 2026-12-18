# Dharatatva — Step 1 v9 (List View Choreography · Eye-Level Grid · Full-Bleed Frosted PDP)

## v9 Updates
1. **List View:**
   - Top story progress bar stays completely hidden when idle/paused and smoothly appears ONLY when video/reel starts playing.
   - 5 round circles enlarged with tight `6px` gap; hero bottle (`center 32%`), product name, and circles lifted higher (`bottom: 84px`) for clean breathing gap above bottom nav.
   - When video plays: top progress bar reveals, product name hides, and 5 circles smoothly shift down (`+26px`); pausing restores normal elevated state cleanly.
2. **Grid View:**
   - Center background category watermark (`top: 44%`), curve optical center (`cy = 44%`), and bottom product caption (`bottom: 108px`) lifted to natural eye-level.
   - Fixed List → Grid watermark sync so switching back to Grid always shows the exact active category watermark.
3. **Full-Bleed Cinematic Product Detail Page (PDP):**
   - Clearly visible smooth `720ms` card-to-fullscreen zoom expansion before landing cleanly on the full-bleed product hero image.
   - Full-screen uncut product hero image with faded story teaser softly overriding lower canvas (`62dvh`), filling word-by-word on scroll.
   - Delayed smooth entrances for the oversized 2-line title (`880ms`) and the floating frosted-glass dock (`1120ms`).
   - Warm frosted-glass bottom dock with **Quantity pill (`− 1 +`) on the LEFT** and compact **`+ Cart`** pill shifted to the **RIGHT**, smoothly narrowing into a single frosted pill on scroll.
