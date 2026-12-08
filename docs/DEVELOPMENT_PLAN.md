# DEVELOPMENT PLAN

Rules for every stage:
1. Deliver complete files with exact relative paths; mark each as **NEW** or **MODIFIED**.
2. Do not change schema (DATABASE.md), API contract (API.md) or architecture (ARCHITECTURE.md) without a new entry in DECISIONS.md.
3. After delivery: user runs the listed commands and reports results. Only then tasks move from `[~]` to `[x]` in PROGRESS.md.
4. After a confirmed stage: update PROGRESS.md + HANDOVER.md, then commit with the suggested message.
5. Rubric first. Anything not needed for the rubric goes to "Future improvements".

Timeline target (defense ≈ Wed 2026-12-09; Canvas upload one day before):
- **Mon 12-07:** Stages 0–4
- **Tue 12-08:** Stages 5–8, Canvas upload
- **Tue night / Wed morning:** Stage 9 (defense prep)

Dependency chain: `0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9` (5 needs 4's projects; 6 needs 5's findings; 7 needs 3's roles).

---

## Stage 0 — Repository & documentation
Tasks
- S0.1 Create repo folder with `README.md`, `HANDOVER.md`, `.gitignore`, `docs/*.md`.
- S0.2 Create private GitHub repo `ai-sec-audit`, add instructor as collaborator.
- S0.3 First commit + push.

Test: `git log --oneline` shows 1 commit; GitHub shows docs.
Done when: docs visible on GitHub, instructor invited.
Commit: `docs: add project requirements, architecture, database, API and development plan`

## Stage 1 — Scaffolding (backend, frontend, MySQL)
Depends on: 0
Tasks
- S1.1 `docker-compose.yml` (mysql:8.4, port 3307, volume, healthcheck), `docker/mysql/init.sql` (aisec_dev, aisec_test, grants), root `.env.example`.
- S1.2 `backend/package.json` with scripts and dependencies; `backend/.env.example`; `src/config/env.js`.
- S1.3 `src/app.js` (helmet, cors, json limit, morgan, routes, notFound, errorHandler), `src/server.js`.
- S1.4 `utils/ApiError.js`, `utils/asyncHandler.js`, `middleware/notFound.js`, `middleware/errorHandler.js`.
- S1.5 `GET /api/health` (checks DB connection).
- S1.6 Frontend: Vite React app, `api/client.js` (base URL from env, token + error interceptors), `App.jsx` routes skeleton, `Navbar`, `NotFoundPage`, `styles.css` base (responsive layout).

Test
```powershell
docker compose up -d
docker compose ps                    # mysql "healthy"
cd backend; npm install; npm run dev # "API listening on :4000"
curl http://localhost:4000/api/health      # {"data":{"status":"ok","db":"up"}}
curl http://localhost:4000/api/nope        # 404 {"error":{"code":"NOT_FOUND",...}}
cd ../frontend; npm install; npm run dev   # open http://localhost:5173 → navbar + page
```
Done when: health returns `db: up`, unknown route returns JSON 404, frontend loads with no console errors.
Commit: `chore: scaffold express api, react client and mysql docker setup`

## Stage 2 — Database layer
Depends on: 1
Tasks
- S2.1 `.sequelizerc`, `src/config/database.js` (dev/test from env).
- S2.2 Models `user.js`, `project.js`, `scan.js`, `finding.js`, `models/index.js` with associations (hasMany/belongsTo, CASCADE). `User.toJSON` strips `passwordHash`.
- S2.3 Four migrations exactly as DATABASE.md §2.
- S2.4 Seeders: users, projects, scans + findings (DATABASE.md §5).
- S2.5 Scripts `db:migrate`, `db:seed`, `db:reset`, `db:migrate:test`.

Test
```powershell
cd backend
npm run db:reset
docker compose exec mysql mysql -uaisec -p aisec_dev -e "SHOW TABLES; SELECT email, role FROM users;"
npm test
```
Expected: tables `users, projects, scans, findings, SequelizeMeta`; 3 users.
Done when: reset runs without errors twice in a row; FKs visible in `SHOW CREATE TABLE findings`.
Commit: `feat(db): add sequelize models, migrations and demo seed data`

## Stage 3 — Authentication & roles
Depends on: 2
Tasks
- S3.1 `auth.validators.js`, `middleware/validate.js`.
- S3.2 `auth.service.js` (register with bcrypt, login, inactive check, sign JWT), `auth.controller.js`, `auth.routes.js`, rate limiter.
- S3.3 `middleware/authenticate.js` (verify token, load active user → `req.user`), `middleware/requireRole.js`.
- S3.4 Frontend: `AuthContext` (user, token in localStorage, login, register, logout, `/me` on load), `ProtectedRoute`, `AdminRoute`, `LoginPage`, `RegisterPage`, `FormField`, `ErrorMessage`, `Spinner`, `utils/validation.js`; Navbar shows user + Logout; admin links only for admins.
- S3.5 Tests: `tests/integration/auth.test.js` (register 201, duplicate 409, weak password 400, login ok, wrong password 401, inactive 403, `/me` without token 401, user → admin route 403). Jest setup on `aisec_test`.

Test
```powershell
cd backend; npm test -- auth
```
Manual: register in UI → redirected to projects; logout → login page; wrong password shows error; refresh keeps you logged in.
Done when: auth tests green; UI flow works.
Commit: `feat(auth): add registration, login, jwt middleware and role guard`

## Stage 4 — Projects CRUD
Depends on: 3
Tasks
- S4.1 `project.validators.js`, `utils/pagination.js`.
- S4.2 `project.service.js` (list with search/sort/pagination + scanCount/lastScan, get/update/delete with ownership → 404, unique name → 409, block delete with active scan), controller, routes.
- S4.3 Frontend: `ProjectsPage` (search box, sort select, `Pagination`, `EmptyState`), `ProjectFormPage` (create/edit, client validation, server errors), `ProjectDetailPage` (info + edit/delete with `ConfirmDialog`, scans section placeholder), `Toast` for success.
- S4.4 Tests: `tests/integration/projects.test.js` (CRUD, validation, ownership 404, search, pagination); `tests/unit/pagination.test.js`.

Test: `npm test -- projects pagination`. Manual: create, search, edit, delete; list refreshes after each action.
Done when: tests green; all CRUD visible in UI with loading/empty/error/success states.
Commit: `feat(projects): implement project crud with search, sorting and pagination`

## Stage 5 — Scan engine
Depends on: 4
Tasks
- S5.1 `scanners/bandit/Dockerfile`; `scanners/semgrep-rules/ai-security.yml` (AI001–AI008, each with `metadata: {severity, category, recommendation}`).
- S5.2 `middleware/upload.js` (multer disk storage to `storage/uploads`, random name, 20 MB limit, `.zip` + magic bytes check → 413/415).
- S5.3 `services/scanner/zip.service.js` (safe extraction: normalize path, reject absolute / `..` / symlink, entry & size limits).
- S5.4 `services/scanner/docker.runner.js` (`execFile('docker', args)`, timeout, kill on timeout, returns stdout).
- S5.5 Parsers `semgrep.parser.js`, `gitleaks.parser.js`, `bandit.parser.js` → normalized finding objects; `utils/severity.js`.
- S5.6 `scan.runner.js` (status transitions, run enabled tools, bulk insert, counts, partial failure, cleanup in `finally`, concurrency limit, startup recovery).
- S5.7 `scan.service.js`, controller, routes: POST/GET list/GET one/DELETE.
- S5.8 `samples/generate-sample.js` → `samples/out/vulnerable-ai-app.zip`.
- S5.9 Tests: `unit/zip.service.test.js` (traversal zip rejected, normal zip ok), `unit/parsers.test.js` (fixture JSON → expected findings), `integration/scans.test.js` (upload with runner mocked → 202; non-zip → 415; other user's project → 404).

Test
```powershell
docker build -t aisec-bandit:latest scanners/bandit
docker pull ghcr.io/gitleaks/gitleaks:v8.21.2
cd backend; npm run sample
# upload samples/out/vulnerable-ai-app.zip with curl.exe (UI comes in Stage 6)
npm test
```
Expected: scan goes queued → running → completed in < 2 min; 27 findings (11 semgrep, 5 gitleaks, 11 bandit).
Done when: real scan completes with findings; tests green; workspace folder empty after scan.
Commit: `feat(scans): add secure upload, isolated docker scanners and result parsers`

## Stage 6 — Scan & findings UI
Depends on: 5
Tasks
- S6.1 `ProjectDetailPage`: upload form (file input with label, client size/type check), scans table with `StatusBadge`, delete scan.
- S6.2 `ScanDetailPage`: polling while queued/running, severity summary cards, filters (severity, tool, category, status), search, sort, pagination, `SeverityBadge`, snippet in `<pre>`, recommendation, status dropdown (PATCH).
- S6.3 Backend: `finding.service.js` (list with filters, severity sort order, ownership via scan→project), `PATCH /findings/:id`.
- S6.4 Tests: `integration/findings.test.js` (filters, invalid enum 400, patch status, ownership 404).

Test: upload sample in UI → watch status change → filter high severity → mark false positive → reload keeps status.
Done when: full critical scenario works in UI; tests green.
Commit: `feat(findings): add scan results page with filters and finding triage`

## Stage 7 — Administration
Depends on: 3 (and 5 for scan data)
Tasks
- S7.1 `admin.service.js`, `admin.validators.js`, controller, routes (all with `authenticate` + `requireRole('admin')`): stats, users list/patch/delete (self-protection 409), all scans.
- S7.2 `AdminUsersPage` (search, role filter, change role, activate/deactivate, delete with confirm), `AdminScansPage` (stats cards + scans table).
- S7.3 Tests: `integration/admin.test.js` (user → 403, admin list, patch role, cannot delete self, deactivated user cannot log in).

Done when: admin flows work; tests green.
Commit: `feat(admin): add user management, scan overview and system stats`

## Stage 8 — Docs, E2E, polish
Depends on: 1–7
Tasks
- S8.1 `backend/src/docs/openapi.yaml` + Swagger UI at `/api/docs`.
- S8.2 Playwright: `e2e/tests/critical-flow.spec.js` — login as seeded user → create project → open it → upload sample zip → see "completed" or findings → delete project. (Fallback scenario without Docker: login → create → edit → delete.)
- S8.3 Accessibility/responsive pass: labels, focus styles, alt texts, mobile nav, no console errors.
- S8.4 README final: all 20 required sections from brief (see README "Documentation checklist").
- S8.5 Test summary: run all tests, record results in `docs/TEST_RESULTS.md`.

Test
```powershell
cd backend; npm test
npm run db:reset
cd ../e2e; npm install; npx playwright install chromium; npm test
```
Done when: all tests pass; Swagger opens; README complete.
Commit: `docs: add openapi spec, e2e test and final readme`

## Stage 9 — Defense preparation (not code)
- S9.1 `docs/DEFENSE.md`: plain-language architecture, "where is X in code" map, ~20 Q&A.
- S9.2 Presentation 6–8 min (problem → users → architecture → DB → tech choices → live demo → tests → git → limitations).
- S9.3 Demo script (exact clicks), rehearsal, backup plan (seeded scan if Docker fails).
- S9.4 Upload to Canvas: GitHub link, presentation, project zip.

Commit: `docs: add defense notes`

---

## Future improvements (not planned)
Git URL import, more languages, dependency vulnerability scanning (OSV) with offline DB, PDF report export, httpOnly cookie auth, job queue (Redis), cloud deployment with CI/CD.
