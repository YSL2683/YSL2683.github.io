# Design System — Apple iOS 26 Liquid Glass

This site applies Apple's latest **iOS 26 Liquid Glass** optical design language to a calm, high-contrast academic researcher webpage.

## 1. Layered Optical Architecture

1. **Ambient Atmospheric Canvas (`.ambient-canvas`)**: Three slowly drifting, softly blurred luminous orbs (cool pearl / sky-ice in Light Mode; midnight sapphire / slate-indigo in Dark Mode) sit behind content so translucent glass panels visibly refract depth as you scroll.
2. **Liquid Glass Surface System (`.glass-surface`)**: Semi-translucent panels (`backdrop-filter: blur(26px) saturate(195%)`) with:
   - Masked **Fresnel specular rim** (`::before`) whose highlight intensifies near the pointer.
   - Interior **optical caustic glow** (`::after`) tracking cursor position (`--mx`, `--my`).
   - Dual inset crown/base highlights (`inset 0 1px 0.75px` and `inset 0 -1px 1px`).
3. **Floating Navigation Capsule (`.site-header`)**: Pill-shaped floating glass bar with an **elastic sliding Liquid Lens** (`.nav-lens`) that glides smoothly to hovered links and settles onto the active scroll-spy section.
4. **Tinted Blue Liquid Glass CTA**: Primary action (`Copy Email`) uses translucent luminous Apple Blue with specular crown sheen.

## 2. Interactive Optical Physics (`scripts/app.js`)

- **Pointer Specular Caustic & Rim Tracking**: Live `--mx` / `--my` CSS custom property updates on `.glass-surface` cards and avatar bezel.
- **Restrained 3D Micro-Tilt**: Subtle optical tilt (±1.4°–3.2°) with damped spring return on pointer leave.
- **Magnetic Pill Pull**: Primary pills and icon buttons gently respond toward the cursor within a tiny radius.
- **Tactile Liquid Ripple**: Radial translucent ripple emitted from the exact press coordinate with bouncy spring rebound.
- **Floating Back-to-Top Glass Pill**: Displays live scroll progress on an SVG ring once scrolled down.

## 3. Accessibility Overrides

- `@media (prefers-reduced-transparency: reduce)`: switches all Liquid Glass chrome to solid opaque surfaces and hides ambient orbs.
- `@media (prefers-reduced-motion: reduce)`: disables ambient drift, 3D tilt, ripples, and magnetic transforms.
- High-contrast ink maintained in both Light (`#111114`) and Dark (`#f5f6fa`) modes.
