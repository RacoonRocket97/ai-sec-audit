# TEST RESULTS

Last full run: 2026-12-07 · Result: **all tests passed** (136 automated tests: 127 backend + 9 end-to-end)

## How to run

```powershell
docker compose up -d            # MySQL must run (tests use the separate aisec_test database)
cd backend
npm test                        # unit + integration/API + auth tests (Jest + Supertest)
npm run test:coverage           # same, with coverage report in backend/coverage/

npm run db:reset                # E2E uses the seeded development database
cd ..\e2e
npm install
npx playwright install chromium
npm test                        # end-to-end + accessibility tests (Playwright); starts backend + frontend if needed
```

## Summary by type (brief §5.7)

| Required type | Where | Tests | Result |
|---|---|---|---|
| Unit tests (main functions, business logic) | `backend/tests/unit/` | 30 | ✅ passed |
| Integration / API tests (endpoints + database) | `backend/tests/integration/` (projects, scans, findings, admin, models, scan runner, app, API docs) | 84 | ✅ passed |
| Authentication tests (registration, login, permissions) | `backend/tests/integration/auth.test.js` + role checks in `admin.test.js`, `requireRole.test.js` | 13 (+ role checks) | ✅ passed |
| End-to-end test of a critical user scenario | `e2e/tests/critical-flow.spec.js` | 1 scenario | ✅ passed |
| UI access-control E2E | `e2e/tests/access-control.spec.js` | 5 | ✅ passed |
| Accessibility (axe-core, WCAG 2 A/AA) | `e2e/tests/accessibility.spec.js` | 3 (8 pages) | ✅ passed |

## Backend test files

| File | Tests | What is verified |
|---|---|---|
| unit/zip.service.test.js | 10 | normal extraction; zip-slip paths (`../`, absolute, `C:/`) rejected; entry-count limit; zip-bomb size limit; empty and fake archives |
| unit/parsers.test.js | 9 | Semgrep/Gitleaks/Bandit parsers on **real scanner output**; severity + category mapping; secret redaction; snippet truncation |
| unit/docker.runner.test.js | 3 | containers run with `--network none`, read-only mount, `--cap-drop ALL`, limits |
| unit/pagination.test.js | 5 | page/limit/offset, caps, meta, LIKE escaping |
| unit/requireRole.test.js | 3 | admin allowed, user/anonymous → 403 |
| integration/auth.test.js | 13 | register 201, hashed password, role ignored, duplicate 409, validation 400, login, same 401 for unknown/wrong, disabled 403, token checks, deactivated token rejected, logout 204 |
| integration/projects.test.js | 14 | CRUD, validation, duplicate names, search, sort, pagination, invalid query 400, other user → 404, cascade delete, delete blocked during scan |
| integration/scans.test.js | 9 | upload 202 + random server filename, missing file 400, wrong type 415, fake zip 415, other user 404, one active scan 409, list/get/delete, filter validation |
| integration/scanRunner.test.js | 4 | full pipeline with mocked Docker: 27 findings saved, counts, snippet read from file, password redacted, files deleted; partial failure; all scanners fail; malicious archive |
| integration/findings.test.js | 10 | severity sort, filters, search, pagination, invalid filters 400, ownership 404, PATCH status + validation |
| integration/admin.test.js | 14 | 401/403 on all admin endpoints, stats, user list/search/filter, role + active changes, deactivated user locked out, self-protection 409, delete with cascade, all scans |
| integration/models.test.js | 7 | lowercase email, hidden hash, defaults, associations, CASCADE, unique constraints, counter columns |
| integration/apiDocs.test.js | 23 | Swagger UI + spec served; **every one of the 21 documented operations exists** in the API |
| integration/app.test.js | 3 | JSON 404, malformed JSON 400, security headers |
| **Total** | **127** | |

## Coverage (backend, `npm run test:coverage`)

| Area | Statements | Lines |
|---|---|---|
| **All files** | **92.8 %** | **94.1 %** |
| controllers, routes, validators, utils, docs | 100 % | 100 % |
| services | 97.6 % | 98.4 % |
| services/scanner/parsers | 96.7 % | 100 % |
| middleware | 86.1 % | 86.8 % |
| services/scanner (Docker execution) | 77.8 % | 80.6 % |

The lowest coverage is the code that actually calls Docker (`docker.runner.js` → `runContainer`): in automated tests Docker is mocked so tests are fast and independent; the real container run is verified by the E2E critical-flow test.

## End-to-end results

| Test | Result |
|---|---|
| critical flow: register → create project → upload sample → scan completes → filter critical → mark false positive (persists after reload) → delete project | ✅ |
| guest redirected to login | ✅ |
| wrong password error | ✅ |
| registration client-side validation | ✅ |
| user cannot open admin panel | ✅ |
| admin can open admin panel | ✅ |
| accessibility: login, register | ✅ no serious/critical violations |
| accessibility: projects, new project, project detail, scan results | ✅ no serious/critical violations |
| accessibility: admin users, admin scans | ✅ no serious/critical violations |

## Problems found by tests and fixed

| Found by | Problem | Fix |
|---|---|---|
| projects.test.js | All scan counter columns were mapped to one DB column (shared attribute object in Sequelize) | separate definition per column (DECISIONS D32) + regression test |
| manual end-to-end scan | Secret values from Bandit messages / source lines would be stored | `utils/redact.js` for every finding (D41) |
| manual end-to-end scan | AI001 snippet over-masked | whole-line `KEY=value` rule only + test |
| accessibility.spec.js | Triaged findings (opacity 0.7) failed WCAG colour contrast | dashed border instead of opacity |

## Sample scan result (demo app `npm run sample`)

| Scanner | Findings |
|---|---|
| Semgrep (custom AI rules AI001–AI008) | 11 (all 8 rules triggered) |
| Gitleaks | 5 (OpenAI ×2, Hugging Face, AWS, GitHub) |
| Bandit | 11 |
| **Total** | **27** — 8 critical, 9 high, 6 medium, 4 low; 0 secret values stored |
