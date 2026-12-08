# PROGRESS

Legend: `[ ]` pending · `[~]` code delivered, waiting for user test · `[x]` tested and confirmed by user · `[-]` dropped (see DECISIONS.md)

**Current stage:** Stage 8 — docs, E2E, polish delivered, waiting for user test
**Last updated:** 2026-12-07

## Stage 0 — Repository & documentation
- [x] S0.1 Docs, README, HANDOVER, .gitignore created
- [x] S0.2 GitHub repo created, instructor invited
- [x] S0.3 First commit pushed

## Stage 1 — Scaffolding
- [x] S1.1 docker-compose MySQL + init.sql + root .env.example
- [x] S1.2 backend package.json, .env.example, config/env.js
- [x] S1.3 app.js / server.js with middleware
- [x] S1.4 ApiError, asyncHandler, notFound, errorHandler
- [x] S1.5 GET /api/health
- [x] S1.6 frontend skeleton (Vite, router, api client, Navbar, NotFound, styles)

## Stage 2 — Database layer
- [x] S2.1 .sequelizerc (database config already created in Stage 1, D25)
- [x] S2.2 models + associations
- [x] S2.3 migrations (users, projects, scans, findings)
- [x] S2.4 seeders (users, projects, scans+findings)
- [x] S2.5 db scripts
- [x] S2.6 model tests + test DB setup (D28)

## Stage 3 — Authentication & roles
- [x] S3.1 auth validators + validate middleware
- [x] S3.2 auth service/controller/routes + rate limit
- [x] S3.3 authenticate + requireRole middleware
- [x] S3.4 frontend auth (context, pages, guards, navbar)
- [x] S3.5 auth tests

## Stage 4 — Projects CRUD
- [x] S4.1 project validators + pagination util
- [x] S4.2 project service/controller/routes
- [x] S4.3 frontend projects pages
- [x] S4.4 project + pagination tests

## Stage 5 — Scan engine
- [x] S5.1 bandit Dockerfile + semgrep AI rules
- [x] S5.2 upload middleware
- [x] S5.3 safe zip extraction
- [x] S5.4 docker runner
- [x] S5.5 parsers + severity util
- [x] S5.6 scan runner
- [x] S5.7 scan service/controller/routes
- [x] S5.8 sample generator (`npm run sample`, D42)
- [x] S5.9 zip/parser/scan tests

## Stage 6 — Scan & findings UI
- [x] S6.1 upload + scans table
- [x] S6.2 scan detail page (polling, filters, triage)
- [x] S6.3 findings service + PATCH
- [x] S6.4 findings tests

## Stage 7 — Administration
- [x] S7.1 admin backend
- [x] S7.2 admin pages
- [x] S7.3 admin tests

## Stage 8 — Docs, E2E, polish
- [~] S8.1 OpenAPI + Swagger UI
- [~] S8.2 Playwright E2E
- [~] S8.3 accessibility/responsive pass (automated axe test, D55)
- [~] S8.4 final README
- [~] S8.5 test results summary

## Stage 9 — Defense
- [ ] S9.1 DEFENSE.md
- [ ] S9.2 presentation
- [ ] S9.3 demo script + rehearsal
- [ ] S9.4 Canvas upload

## Change log
| Date | Change |
|---|---|
| 2026-12-07 | Plan created (Stage 0 docs delivered) |
| 2026-12-07 | Stage 0 confirmed (repo pushed). Stage 1 delivered: docker-compose MySQL, Express skeleton, health endpoint, React skeleton, 3 backend tests (D24–D26) |
| 2026-12-07 | Stage 1 confirmed. Stage 2 delivered: 4 models, 4 migrations, 3 seeders, db scripts, model tests (9 tests total) (D27–D29) |
| 2026-12-07 | Stage 2 confirmed. Stage 3 delivered: register/login/logout/me, JWT authenticate, requireRole, rate limit, React auth pages + guards; 25 backend tests; UI flow checked in headless Chrome (D30–D31) |
| 2026-12-07 | Stage 3 confirmed. Stage 4 delivered: projects CRUD API (search/sort/pagination, ownership, scan summary), list/form/detail pages, Toast, ConfirmDialog, Pagination, EmptyState; fixed scan counter mapping bug (D32); 45 backend tests; UI flow + mobile checked in headless Chrome (D32–D37) |
| 2026-12-07 | Stage 4 confirmed. Stage 5 delivered: upload middleware, safe zip extraction, docker runner, 3 parsers, 8 AI Semgrep rules, Bandit Dockerfile, scan runner (queue, partial failure, cleanup, restart recovery), redaction, scan API; 80 tests. Verified end-to-end with native scanners: sample → 27 findings, no secrets stored (D38–D45) |
| 2026-12-07 | Stage 5 confirmed by user ("next"; scan output on Windows Docker not pasted — real Docker run is re-checked in Stage 6 UI test). Stage 6 delivered: findings API (filters, search, severity sort, PATCH status), upload form, scan history, scan page with polling/summary/filters/triage; 90 tests; full UI flow + mobile (380px) checked in headless Chrome (D46–D49) |
| 2026-12-07 | Stage 6 confirmed. Stage 7 delivered: admin API (stats, users list/patch/delete with self-protection, all scans), AdminUsersPage, AdminScansPage, AdminNav; 104 tests; admin flow + access denied for users + mobile checked in headless Chrome (D50–D52) |
| 2026-12-07 | Stage 7 confirmed. Stage 8 delivered: OpenAPI spec + Swagger UI (21 operations, sync test), Playwright E2E (critical flow, access control, accessibility — 9 tests), contrast fix, coverage script (92.8 %), final README with all brief sections, docs/TEST_RESULTS.md; 127 backend tests (D53–D56) |
