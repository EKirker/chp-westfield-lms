# API

`src/services/transactions.js` is the transactional service layer: file upload, assignment
submission (with attempt limits), bulk grading, grade release, enrollment, and authorized
file download. Every multi-statement write runs in a transaction with row locks.

The Express HTTP server that exposes these over `/api/...` is not built yet. Read the security
contract at the top of `transactions.js` before wiring routes: user IDs must come from the
verified session, never from the request.

Configuration comes from environment variables; copy `.env.example` to `.env`.
