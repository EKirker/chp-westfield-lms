# 0002: CSS Modules, design tokens and cascade layers

**Context.** One 683-line global stylesheet meant any change could affect unrelated screens,
and its rule order mattered in ways nobody could see.

**Decision.** Design tokens (CSS variables) in `styles/tokens.css`; a CSS Module next to each
component; global CSS limited to element defaults and three utilities. Shared component styles
sit in CSS cascade layers so feature styles always override them regardless of load order.
No CSS framework or CSS-in-JS library: plain CSS, supported natively by Vite.

**Consequences.** Slightly more files. The split was verified to be pixel-identical to the old
stylesheet on 20 screens (light/dark, desktop/tablet/phone, hover states).
