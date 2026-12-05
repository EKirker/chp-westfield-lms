# 0001: Organize the web app by feature, with enforced import boundaries

**Context.** The app started with folders by file type (`components/`, `pages/`, `lib/`).
At around 30 screens that layout makes it hard to tell what belongs to what, and any file can
import any other, so changes ripple unpredictably.

**Decision.** Folders by feature (`features/home`, `features/profile`, …) on top of a `shared/`
layer and an `app/` layer. Features may not import each other or `app/`; `shared/` may not
import features or `app/`. `scripts/check-boundaries.mjs` resolves every import and enforces
this in CI. A linter rule could only approximate it, because relative paths can hide which
folder they point into.

**Consequences.** Code needed by two features must be moved to `shared/` first, which is
deliberate friction. In return, each feature can be changed, lazy-loaded or deleted on its own.
