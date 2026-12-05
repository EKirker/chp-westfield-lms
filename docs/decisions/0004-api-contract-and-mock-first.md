# 0004: A typed API contract, with a mock client first

**Context.** The front end needed to be designed and demonstrated before the database and API
existed, without rewriting screens later.

**Decision.** `packages/shared` defines the domain types and an `LmsApi` interface. The web app
has two implementations, a mock client (in-memory data) and an HTTP client, chosen at build
time with `VITE_API_MODE`. Components only use React Query hooks, never a client directly.
The API is JavaScript checked against the same types through JSDoc and `tsc`.

**Consequences.** Every new endpoint needs a mock implementation too, which keeps demos and
tests working offline. Response bodies are not yet validated at runtime; adding schemas (for
example with zod) in `packages/shared` is the planned next step.
