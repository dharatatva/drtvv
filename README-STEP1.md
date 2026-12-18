# Dharatatva — Step 1 v4 (Curved Flow + Full Header + Bottom Dock + Ambient Sound)

## v4 Features Included
1. **Generous Breathing Gap Between Products:** `stepY` card height ke saath anchored hai (`+17px–21px` guaranteed clearance), zero corner overlap.
2. **Zero Oval Category Plaques:** Saare 30 products (`Men → Women → Kids → Health`) bina beech ke oval labels ke seamlessly ek hi curved path par chalte hain.
3. **Subtle Antique-Brass Thread Behind Cards:** `#ribbonRopeSvg` strictly `z-index: 3` par hai (saari cards `z-index: 10` ke **peeche**), aur rise ke saath smoothly fade-in hota hai.
4. **Oversized Background Category Word (Zero Count):** `MEN`, `WOMEN`, `KIDS`, `HEALTH` cards ke peeche (`z-index: 4`) direction-aware transition aur ambient tint ke saath smoothly change hota hai.
5. **Fixed 3-Column Header:**
   - Top-Left: `4-dot` Menu button → Corner Menu Drawer (Story, Track Order, FAQ, WhatsApp, Replay Intro, EN/HI)
   - Top-Center: Dead-center Leaf Emblem + `DHARATATVA` lockup (loader emblem ka exact landing target)
   - Top-Right: **User Account** button (Account sheet) + **Cart/Bag** button (live count badge + Bag sheet)
6. **Bottom Floating Dock (Android-Safe, Zero `backdrop-filter`):**
   - Bottom-Left: **Grid (default selected)** ↔ **List View** sliding forest-green toggle
   - Bottom-Center: Dynamic **Category Pill** (`Men ⌃`, `Women ⌃`, `Kids ⌃`, `Health ⌃`) + upward parchment category picker
   - Bottom-Right: **4-Bar Animated Sound Toggle** connected to built-in offline Web Audio Raag Bhupali meditative chime + tanpura drone + soft breeze (`js/audio.js`).
