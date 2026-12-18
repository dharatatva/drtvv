# Dharatatva — Step 1 v5 (Strict Choreography · Anchored Rope · Clean Chrome · Morph Menu)

## v5 Fixes & Upgrades
1. **Zero Double-Bounce on Refresh:** Top header icons & bottom dock stay strictly hidden (`body.is-chrome-ready` gate) until AFTER the loader glides to header AND the curved product ribbon finishes rising and settling cleanly.
2. **Instant 1-Tap Top-Left Menu + klmtwine-Style Corner Morph:** Fixed the v4 CSS bug where invisible `.menu-close-btn` (`z-index: 600; pointer-events: auto`) stole taps over `#menuToggleBtn`. Menu now expands smoothly out of the top-left `4-dot` circle with crisp unsquashed corners and snaps back elastically when closing (`X`).
3. **Anchored Rope Path:** Curve passes through `x = 0` directly into the center of `#headerLogoImg` (fading seamlessly invisible inside the logo via SVG gradient) and exits cleanly from the bottom-left side, keeping `+23px–28px` guaranteed gap between cards.
4. **Background-Free Minimal Top & Bottom Chrome:** Removed outer dock bar background/border/shadow and heavy icon circles, tightened edge gaps to `10px`, and trimmed top/bottom fades so the middle product showcase is maximally open.
5. **Grid → List View Active Product Sync:** Switching to List View now opens on the exact product focused in Grid View instead of resetting to item #1.
