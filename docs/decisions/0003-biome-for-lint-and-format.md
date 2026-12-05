# 0003: Biome instead of ESLint + Prettier

**Context.** The project uses TypeScript 7. In December 2026 `typescript-eslint` supported only
TypeScript below 6.1, and `eslint-plugin-jsx-a11y` did not support the current ESLint.

**Decision.** Biome: one tool for linting (including accessibility and React-hooks rules) and
formatting, with no dependency on the TypeScript version. Configured in `biome.json`;
`npm run lint` in CI, `npm run format` to fix.

**Consequences.** Fewer dependencies and one config file. Biome's rule set is smaller than the
ESLint ecosystem's; revisit if a specific ESLint plugin becomes necessary.
