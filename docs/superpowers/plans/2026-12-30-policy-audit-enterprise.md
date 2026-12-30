# POLICY//AUDIT Enterprise Implementation Plan
> **For agentic workers:** Execute each phase in order with a failing test, minimal change, green regression, and documented evidence.
**Goal:** Deliver a locally validated, integrated enterprise pilot candidate.
**Architecture:** Keep browser-local evaluation separate from private pilot persistence and authorization. Source-traceable portable evidence from companion tools passes authoritative verification before being used as evidence.
**Tech stack:** Existing Bun, TypeScript, React, Vite; private pilot uses established local runtime and minimal dependencies.
**Spec:** docs/superpowers/specs/2026-12-30-enterprise-design.md.
## Global constraints
No production-certification claim, no outside contact or public deployment of private evidence, no reuse of user's live credentials, no publishing incomplete work. Uncertain applicability and missing evidence never imply compliance.
## Execution gates
- [ ] Phase 1: src/core/frameworks/catalog.ts and catalog.test.ts; source edition, source kind, authoritative public references, legal date rules; expose catalog in Frameworks screen. Verify source catalog integrity and baseline.
- [ ] Phase 2: src/core/inventory.ts and inventory.test.ts; validated system scope, owner, role, intended use and explicit applicability; add UI inventory and scope audit context; unknown/future classified separately. Test distinct systems and missing scope.
- [ ] Phase 3: src/core/parsers and evidence tests; hash actual bytes, duplicate detection, bounded imports and attributable evidence; immutable evidence snapshot for an audit.
- [ ] Phase 4: src/core/engine and report screens; explicit result statuses, reviewer differentiation, appropriate coverage, prioritized remediation and reproducible export. Test non-selected requirements never appear supported and stale results invalidated.
- [ ] Phase 5: integration adapters with exact pinning, companion authoritative verifiers and import UI; synthetic cross-product end-to-end report. Tests separate cryptographic authenticity, source trust, and evidence applicability.
- [ ] Phase 6: private service with authenticated role-separated persisted cases, audit history and recovery; verify per-case access, least privilege and provider failure behavior using synthetic data.
- [ ] Phase 7: final local regression, deployment rehearsal, browser checks, dependency review, documentation/launch release and GitHub CI; clearly list remaining external gates.
## Review focus
Unscoped systems, incomplete evidence, duplicated inputs, stale/inconsistent evidence, and unknown trust must never become supported findings. All public demos use synthetic inputs. Real evidence stays inside the user's configured local/private deployment.
