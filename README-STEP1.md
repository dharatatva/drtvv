# Dharatatva — Step 1 v11 (Single-Play Video · 60fps GPU Transitions · Elevated Uncut Hero · Solid ADD Pills)

## v11 Updates
1. **Single-Play Video/Reel (List View & PDP):** Plays cleanly ONCE, then automatically stops, hides the progress bar, restores the front bottle & normal controls, and resets to the Play (`▶`) icon so users can replay on demand.
2. **Solid `ADD` Pill + Circular Icon Badge:**
   - **Grid & List View:** Solid forest-green pill with uppercase **`ADD`** + solid cream circle containing a Shopping Bag icon.
   - **Product Detail Page:** Matching solid forest-green pill with uppercase **`ADD`** + solid cream circle containing a Shopping Cart icon.
3. **Elevated Uncut Product Framing (List View & PDP):** Both views frame the bottle identically in the upper `74%` zone with a soft feathered parchment edge so the entire bottle and shelf stay clearly visible above captions, circles, story copy, and bottom navigation.
4. **Zero-Lag 60fps GPU Transitions (Grid / List ↔ PDP):**
   - Eliminated layout-thrashing `top/left/width/height` animations and mid-flight double-bottle flickers.
   - **From List View:** Seamless zero-jump GPU lift & crossfade (since the bottle is already in the exact same elevated frame!).
   - **From Grid View:** Pure GPU `translate3d + scale` card glide with crisp 1-frame handoff and smooth reverse return on `< Back`.
5. **Larger PDP Frosted Card Title:** Enlarged product name (`17px`) with tighter spacing between sale price and bare quantity stepper.
