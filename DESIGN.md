# Design System — Apple HIG Two-Layer Liquid Glass

Aligned with [`dickwu/apple-design-skill`](https://github.com/dickwu/apple-design-skill) (`references/hig/liquid-glass.md` & `assets/apple-style.css`).

## 1. Strict Two-Layer Hierarchy

- **Content Layer (Opaque System Surfaces)**: Page ground (`#f2f2f7` light / `#000000` dark) and content cards (`#ffffff` light / `#1c1c1e` dark) stay solid opaque for sharp academic reading legibility and contrast.
- **Functional Layer (See-Through Liquid Glass)**: Reserved exclusively for floating navigation and transient chrome (top floating navigation capsule `.site-header`, mobile drawer `.mobile-nav`, back-to-top progress pill `.scroll-top-btn`, BibTeX modal `.modal-dialog`, toast `.toast`).

## 2. See-Through Floating Top Bar

- Fixed at `top: 14px` with `main` padded cleanly underneath so page headings, portraits, and cards **scroll directly behind the glass capsule**.
- Translucent vertical specular gradient (`rgba(255,255,255,0.34 → 0.12 → 0.22)` light; `rgba(255,255,255,0.14) → rgba(24,24,28,0.24) → rgba(255,255,255,0.08)` dark) with `backdrop-filter: blur(10–12px) saturate(190%)` so underlying colors and shapes visibly refract through the bar.
- Seamless transparent `.nav-track` with a clear translucent sliding droplet lens (`.nav-lens`) and subtle scroll-edge fade band (`.scroll-edge-top`).

## 3. Accessibility States

- `@media (prefers-reduced-transparency: reduce)`: falls back to solid opaque surfaces and hides scroll-edge fade / ambient wash.
- `@media (prefers-contrast: more)`: strengthens labels, borders, and glass bar fill opacity.
- `@media (prefers-reduced-motion: reduce)`: disables ambient orb drift, ripples, and lens morph motion.
