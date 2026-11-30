# BraveOS — Design System

## 1. Design Direction: Premium Monochrome

BraveOS rejects neon cyberpunk clichés, heavy blur glassmorphism, rainbow gradients, and decorative clutter. Every surface, border, and glyph exists to create calm, tactile clarity.

---

## 2. Colour Tokens

### Dark Mode (Initial Default)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-void` | `#080808` | Primary canvas / viewport background |
| `--bg-surface` | `#151515` | Widget cards, panels, secondary surfaces |
| `--bg-elevated` | `#1D1D1D` | Modals, command palette, popovers, active cards |
| `--bg-hover` | `#242424` | Subtle interactive hover fill |
| `--border-subtle` | `#292929` | Hairline 1px borders and dividers |
| `--border-strong` | `#3D3D3D` | Focus rings, active input borders, selected states |
| `--text-muted` | `#777777` | Hints, timestamps, inactive metadata |
| `--text-secondary` | `#BDBDBD` | Labels, descriptions, secondary copy |
| `--text-primary` | `#F0F0F0` | Primary body copy, headings |
| `--text-pure` | `#FFFFFF` | High-emphasis numerals, active brand marks |
| `--accent-fill` | `#F0F0F0` | Primary action button fill |
| `--accent-ink` | `#080808` | Text on primary action fill |

### Light Mode
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-void` | `#F7F7F6` | Warm paper canvas |
| `--bg-surface` | `#FFFFFF` | Cards and panels |
| `--bg-elevated` | `#FFFFFF` | Modals and command palette |
| `--bg-hover` | `#EFEFED` | Interactive hover fill |
| `--border-subtle` | `#E3E3E0` | Hairline borders |
| `--border-strong` | `#C4C4BF` | Focus and active borders |
| `--text-muted` | `#737370` | Hints and metadata |
| `--text-secondary` | `#4A4A47` | Secondary copy |
| `--text-primary` | `#141413` | Primary copy and headings |
| `--text-pure` | `#000000` | High-emphasis display numerals |
| `--accent-fill` | `#141413` | Primary action fill |
| `--accent-ink` | `#FFFFFF` | Text on primary action fill |

### System Mode
Resolves dynamically using `window.matchMedia('(prefers-color-scheme: dark)')` and reacts immediately to OS theme changes.

---

## 3. Typography (Zero Remote Fonts)

To guarantee instant offline rendering and strict privacy, BraveOS never fetches fonts over the network.

- **Primary / UI:** `'Inter', 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, sans-serif`
- **Display (Clock & Greeting):** `'Geist', 'Segoe UI Variable Display', 'Inter', system-ui, sans-serif` with `font-variant-numeric: tabular-nums`
- **Monospace (Shortcuts, Keys, Tokens):** `'Geist Mono', 'Cascadia Code', 'JetBrains Mono', 'Consolas', ui-monospace, monospace`

---

## 4. Spacing, Radii & Elevation

- **Spacing scale (4px base):** `4, 8, 12, 16, 20, 24, 32, 48, 64`
- **Radii:**
  - `--radius-xs`: `4px` (kbd badges, micro-pills)
  - `--radius-sm`: `8px` (inputs, buttons, list items)
  - `--radius-md`: `12px` (widget cards, panels)
  - `--radius-lg`: `16px` (command palette, settings modal)
- **Borders:** `1px solid var(--border-subtle)` across cards and controls.
- **Shadows:** Restrained (`0 16px 48px rgba(0, 0, 0, 0.48)` in dark mode for elevated overlays only; flat hierarchy on dashboard cards).

---

## 5. Motion & Accessibility

- **Duration:** `140ms` for micro-interactions (hover, focus, toggles); `180ms` for modals, drawers, and palette transitions.
- **Easing:** `cubic-bezier(0.2, 0.8, 0.2, 1)`
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` rule disables transitions and transforms.
- **Zero decorative loops:** No pulsing, floating, or continuous background animations.
- **Focus Visibility:** Keyboard navigation uses crisp `:focus-visible` outlines (`2px solid var(--text-primary)` with `2px` offset).
