# Voyage Book development

- Keep mobile UI, workflow, database changes and routing independently testable. Review [mobile backlog](docs/mobile-backlog.md) before merging overlapping branches. Preserve unrelated dirty worktrees.
- Run `npm ci`, `npm test`, `npm run test:browser` (local Chrome), syntax checks and `git diff --check`. Test writes only against disposable fixtures. Never use production sessions or data for QA.
- For every website or schema change evaluate AI API parity. Preserve existing operation IDs, status codes, scopes, field semantics and nullability; version incompatible changes. Update connector/contract.js, handlers, projections and contract/security tests together. Do not grant new data to existing keys implicitly.
- Keep v1 read-only. v2 is QA-only, with separate collection-scoped credentials and exact website-approved previews for every write. Management requires verified website Auth, never a connector credential. Keep travel data under RLS. Never expose service role credentials, full state, payment details or ticket URLs. No private HTTP/service worker caches or logging request bodies/keys.
- When cached browser assets change, update the HTML and service worker URLs together and increment the shell version. Test offline behavior and account switching.
- [Phase 1 deployment gate](docs/connector.md) and [Phase 2 QA runbook](docs/connector-v2.md) are Preview-only. No production migration or deployment without explicit approval. Never bypass a failed isolation check. Disable automatic deployments from the Connector development branch.
