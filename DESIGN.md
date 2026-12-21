# Design System — Apple Design Skill Reference

This template applies Apple Human Interface Guidelines (HIG), Liquid Glass material hierarchy, and the editorial aesthetic of `machinelearning.apple.com` and `apple.com` to a zero-build static researcher webpage.

## 1. Visual Hierarchy & Surfaces

Two-layer model separating calm, high-contrast content surfaces from floating translucent controls:

| Token | Light Mode | Dark Mode | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F5F5F7` | `#000000` | Grouped page ground |
| `--bg-surface` | `#FFFFFF` | `#1C1C1E` | Solid editorial cards & rows |
| `--bg-surface-secondary` | `#FBFBFD` | `#141416` | Subtle inset bands / alternating sections |
| `--hairline` | `rgba(0, 0, 0, 0.08)` | `rgba(255, 255, 255, 0.12)` | 1px structural dividers |
| `--text-primary` | `#1D1D1F` | `#F5F5F7` | Headlines & body |
| `--text-secondary` | `#6E6E73` | `#98989D` | Metadata, dates, descriptions |
| `--accent` | `#0071E3` | `#2997FF` | Deliberate links & primary actions only |

## 2. Liquid Glass Material System

Applied exclusively to chrome and floating control surfaces (sticky navigation bar, segmented control highlight, mobile drawer, BibTeX modal dialog, toast pill):

- Light: `rgba(255, 255, 255, 0.72)` with `backdrop-filter: saturate(180%) blur(20px)` and `1px solid rgba(255, 255, 255, 0.55)` inner sheen.
- Dark: `rgba(28, 28, 30, 0.72)` with `backdrop-filter: saturate(180%) blur(24px)` and `1px solid rgba(255, 255, 255, 0.12)`.
- Content cards stay solid opaque for maximum academic reading legibility.

## 3. Optical Typography Scale

Font stack supports English and Korean seamlessly with Apple system fonts:

```css
-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Apple SD Gothic Neo", "Helvetica Neue", Helvetica, Arial, sans-serif
```

| Role | Size / Line Height | Tracking | Weight |
| :--- | :--- | :--- | :--- |
| Display / Hero Name | `clamp(2.5rem, 5vw, 3.5rem)` / `1.06` | `-0.03em` | `700` |
| Section Title | `clamp(1.75rem, 3vw, 2.25rem)` / `1.12` | `-0.025em` | `600` |
| Card Title / Paper Title | `1.0625rem` / `1.38` | `-0.012em` | `600` |
| Body | `1.0625rem` / `1.6` | `-0.008em` | `400` |
| Metadata / Caption | `0.8125rem` / `1.45` | `0em` | `400–500` |
| Overline / Eyebrow | `0.75rem` / `1.2` | `+0.06em` | `600` |

## 4. Motion & Spring Curves

No linear transitions on interactive UI. Controls use damped spring-inspired cubic-bezier curves:

- `--ease-spring-snappy: cubic-bezier(0.22, 1, 0.36, 1)` — pointer feedback, segmented thumb, card disclosures.
- `--ease-spring-spatial: cubic-bezier(0.16, 1, 0.3, 1)` — modal sheets, section reveals, drawer open/close.
- Immediate press feedback (`transform: scale(0.98)`) on interactive pills and buttons.

## 5. Accessibility & System Overrides

- `@media (prefers-reduced-transparency: reduce)`: switches all Liquid Glass chrome to solid opaque surfaces with crisp hairline borders.
- `@media (prefers-reduced-motion: reduce)`: disables scroll-reveal transitions and spring transforms.
- Keyboard accessible: focus-visible rings in `--accent`, `Escape` closes BibTeX modal and mobile menu, proper ARIA labels on segmented tabs and dialogs.
- Theme switcher supports `System`, `Light`, and `Dark` persisted in `localStorage`.
