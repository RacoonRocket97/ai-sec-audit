# AISec Audit — Security Audit System for AI Applications

**RU:** Разработка системы аудита безопасности ИИ-приложений с помощью open-source сканеров уязвимостей
**Course:** Full Stack Development · Narxoz University · Endterm project
**Team:** Bekzat — individual project

## Contents
1. [Project description](#1-project-description)
2. [Problem statement and target users](#2-problem-statement-and-target-users)
3. [Aim and objectives](#3-aim-and-objectives)
4. [Functional and non-functional requirements](#4-functional-and-non-functional-requirements)
5. [User roles](#5-user-roles)
6. [Main use-case scenarios](#6-main-use-case-scenarios)
7. [Technologies and justification](#7-technologies-and-justification)
8. [System architecture](#8-system-architecture)
9. [System modules](#9-system-modules)
10. [ER diagram / data model](#10-er-diagram--data-model)
11. [API documentation](#11-api-documentation)
12. [Running the project locally](#12-running-the-project-locally)
13. [Environment variables](#13-environment-variables)
14. [Database creation and seed commands](#14-database-creation-and-seed-commands)
15. [Running the tests and test results](#15-running-the-tests-and-test-results)
16. [Production URL](#16-production-url)
17. [Test accounts](#17-test-accounts)
18. [Known limitations and future improvements](#18-known-limitations-and-future-improvements)
19. [Contribution and Git workflow](#19-contribution-and-git-workflow)

---

## 1. Project description
AISec Audit is a web platform where developers upload the source code of an AI/LLM application as a `.zip` and receive one unified security report. The backend extracts the archive safely and runs three open-source **static** scanners in isolated Docker containers:

- **Semgrep** with a **custom AI ruleset** written for this project (8 rules, AI001–AI008)
- **Gitleaks** — leaked API keys and secrets (OpenAI, Hugging Face, AWS, GitHub, …)
- **Bandit** — general Python security issues

Results are normalized (severity, category, file, line, code snippet, how to fix), secrets are redacted, and everything is stored in MySQL and shown with search, filters, sorting and pagination. **Uploaded code is never executed** and is deleted after each scan.

| Code | Custom AI rule | Category |
|---|---|---|
| AI001 | LLM client created with a hard-coded `api_key="..."` | secrets |
| AI002 | User input inserted into a prompt (f-string / concat / format) | prompt_injection |
| AI003 | `eval` / `exec` on LLM output | unsafe_code_exec |
| AI004 | `os.system` / `subprocess` with LLM output | unsafe_code_exec |
| AI005 | `pickle.load` / `torch.load` without `weights_only=True` | unsafe_deserialization |
| AI006 | `trust_remote_code=True` when loading models | supply_chain |
| AI007 | Dangerous LangChain tools (`allow_dangerous_code=True`, `PythonREPLTool`) | unsafe_code_exec |
| AI008 | `yaml.load` without `SafeLoader` | unsafe_deserialization |

## 2. Problem statement and target users
**Problem.** Applications built on LLMs introduce new kinds of vulnerabilities: user input mixed into system prompts, model output passed to `eval()` or the shell, pickled model files that execute code on load, API keys committed to code. General scanners exist, but they are command-line tools with different output formats and no AI-specific rules, so small teams and students rarely use them.

**Target users.** Students, junior developers and small teams building AI/LLM applications (mainly Python), and administrators/teachers who manage the platform.

## 3. Aim and objectives
**Aim:** provide a simple web service that finds AI-specific and general security problems in a project's code and helps the user fix them.

**Objectives:**
1. User accounts with two roles (user, admin) and secure authentication.
2. Project management with full CRUD.
3. Safe upload and static scanning in isolated containers.
4. Unified findings with severity, filters, search, triage status and fix recommendations.
5. Administration of users and an overview of all scans.
6. Automated tests, API documentation and local deployment.

## 4. Functional and non-functional requirements

### Mandatory functional requirements
| ID | Requirement | Implementation |
|---|---|---|
| F1 | Registration, login, logout | `/api/auth/*`, JWT; Login / Register pages, Logout button |
| F2 | ≥ 2 roles | `user`, `admin`; `requireRole('admin')` on the backend; route guards on the frontend |
| F3 | CRUD for the main entity | **Projects**: create, list, view, edit, delete |
| F4 | Related data | User 1–N Project 1–N Scan 1–N Finding (foreign keys, cascade delete) |
| F5 | Search, sort, filter, pagination | Projects (search / sort / page); findings (severity / scanner / category / status + search + sort + page); admin users (search / role / status) |
| F6 | Client + server validation | `frontend/src/utils/validation.js` + `express-validator` in `backend/src/validators/` |
| F7 | Loading, success, empty, validation, error states | `Spinner`, `Toast`, `EmptyState`, field errors, `ErrorMessage`; live scan status |
| F8 | Administration | Admin panel: users (role, activate / deactivate, delete), all scans, system statistics |

### Technical requirements
| Brief § | Requirement | Implementation |
|---|---|---|
| 5.1 | Client–server over HTTP, correct methods and status codes | REST API: GET / POST / PUT / PATCH / DELETE; 200 / 201 / 202 / 204 / 4xx / 5xx (see [§11](#11-api-documentation)) |
| 5.1 | No repeated hard-coded URLs / config | API URL only in `frontend/.env` (`VITE_API_URL`), used only by `frontend/src/api/client.js`; backend config only in `backend/src/config/env.js` |
| 5.2 | Modern frontend, reusable components, navigation, responsive | React 18 SPA, shared components, React Router, responsive down to 360 px |
| 5.2 | Accessibility | Semantic HTML, labels on every form control, keyboard-accessible buttons and navigation, automated axe-core WCAG check |
| 5.3 | Layered backend | `routes/`, `controllers/`, `services/`, `models/`, `middleware/`, `validators/`; Sequelize models = data access layer |
| 5.3 | Consistent JSON, central and secure errors, API docs | `{ data, meta? }` / `{ error }` envelope; `middleware/errorHandler.js` (no stack traces); Swagger UI |
| 5.4 | Database | MySQL 8.4, ER diagram, PK / FK / unique constraints / indexes, migrations, seeders, credentials in env vars |
| 5.5 | Integration | All data comes from the API; API errors shown to the user; lists refresh after every CRUD operation |
| 5.6 | Security | bcrypt hashes, JWT-protected endpoints, client + server validation, ORM only, fake demo data |
| 5.7 | Testing | Unit, integration/API, authentication, E2E (see [§15](#15-running-the-tests-and-test-results)) |
| 5.8 | Deployment | Local deployment with Docker Compose + Node.js (see [§12](#12-running-the-project-locally)) |

### Non-functional requirements
| Area | Requirement |
|---|---|
| Security | Uploaded code is never executed; zip-slip and zip-bomb protection; uploads ≤ 20 MB, `.zip` with `PK` magic bytes only; secrets redacted in results; passwords hashed with bcrypt; login rate limiting |
| Isolation | Scanners run in Docker with `--network none`, read-only source mount, `--cap-drop ALL`, `no-new-privileges`, 1 GB memory, 1 CPU, 256 processes, 120 s timeout |
| Privacy | Uploaded archive and extracted files deleted after each scan |
| Performance | Paginated lists, database indexes on foreign-key and filter columns, max 2 concurrent scans |
| Usability | Responsive layout (360 px and up), keyboard accessible, clear loading / empty / error states |
| Maintainability | Layered architecture, one config module, automated tests with 92.8 % backend coverage |

## 5. User roles
| Role | Permissions |
|---|---|
| Guest | Register, log in |
| User | Own projects only: CRUD, upload code, view scans and findings, change finding status |
| Admin | Own projects + admin panel: manage all users (role, active, delete — not own account), view all scans, system statistics |

Access to another user's project, scan or finding returns `404`; a user calling an admin endpoint gets `403`.

## 6. Main use-case scenarios
1. **Register and log in** → land on "My projects".
2. **Create a project** (for example "Chatbot API").
3. **Scan code** *(critical scenario)* → upload `.zip` → status *queued → running → completed* → severity summary.
4. **Review findings** → filter Critical, search `loader.py`, read "How to fix", mark a finding *False positive*.
5. **Edit / delete** a project (its scans and findings are deleted with it).
6. **Administer** → admin deactivates a user → that user is logged out and cannot log in.
7. **Access control** → another user's project returns 404; a user calling the admin API gets 403.

## 7. Technologies and justification
| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18, Vite, React Router 6, Axios, plain CSS | Required framework family; component reuse; fast dev server; no UI library to justify |
| Backend | Node.js, Express 4 | Same language as the frontend (JavaScript) → simpler to build and explain; mature middleware ecosystem |
| ORM | Sequelize 6 + sequelize-cli | Parameterized queries, associations, migrations and seeds |
| Database | MySQL 8.4 in Docker Compose | Relational data with foreign keys; one-command setup |
| Auth | jsonwebtoken, bcryptjs, express-rate-limit | Stateless auth, hashed passwords, brute-force protection |
| Validation | express-validator | Declarative server-side validation per endpoint |
| Upload / archive | multer, adm-zip | Size-limited upload; entry-by-entry checks before extraction |
| Scanners | Semgrep, Gitleaks 8.21.2 (pinned), Bandit — all in Docker | Open-source, JSON output, run isolated from the host |
| API docs | OpenAPI 3 + Swagger UI | Interactive documentation at `/api/docs` |
| Tests | Jest, Supertest, Playwright, axe-core | Unit, API, auth, E2E and accessibility tests |
| Infrastructure | Docker Desktop, Docker Compose | Same database and scanner versions on every machine |

## 8. System architecture
Three-tier layered architecture plus an isolated scanner sandbox.

```mermaid
flowchart LR
  subgraph Browser
    UI[React SPA<br/>pages · components · AuthContext]
  end
  subgraph Backend[Node.js / Express API :4000]
    R[Routes] --> M[Middleware<br/>auth · role · validate · upload]
    M --> C[Controllers]
    C --> S[Services<br/>business logic]
    S --> ORM[Sequelize models]
    S --> SR[Scan runner]
    EH[Central error handler]
  end
  subgraph Data
    DB[(MySQL 8.4<br/>Docker :3307)]
    FS[[storage/<br/>temporary uploads]]
  end
  subgraph Sandbox[Docker scanner containers<br/>no network · read-only code]
    SG[Semgrep + AI rules]
    GL[Gitleaks]
    BD[Bandit]
  end
  UI -- HTTP JSON + JWT --> R
  ORM --> DB
  SR --> FS
  SR -- docker run --> SG & GL & BD
  SG & GL & BD -- JSON report --> SR
```

| Layer | Responsibility | Components |
|---|---|---|
| Presentation / Frontend | User interface | `frontend/src/pages`, `components`, `api/client.js`, `context/AuthContext.jsx`, React Router |
| Application / Backend | Requests and business logic | `routes/`, `middleware/`, `validators/`, `controllers/`, `services/` |
| Data | Persistence | Sequelize `models/`, `migrations/`, `seeders/`, MySQL |
| Authentication | Identity and access | register / login, bcrypt, JWT, `authenticate`, `requireRole` |
| Testing | Verification | Jest + Supertest (`backend/tests`), Playwright + axe-core (`e2e/`) |
| Infrastructure | Running the system | Docker Compose (MySQL), Docker scanner images |

**Request flow:** React → Axios (adds `Bearer` token) → Express (`helmet` → `cors` → JSON → router → `authenticate` → `validate`) → controller → service → Sequelize → MySQL → `{ data, meta }`. Any thrown error goes to the central error handler.

**Scan flow:** upload (validated) → `202 queued` → safe extraction → each scanner container → parse + normalize + redact → save findings and counts → `completed` → uploaded files deleted. The browser polls the scan every 3 s. If one scanner fails, the other results are kept and a note is saved; if all fail, the scan is `failed`.

## 9. System modules
| Module | Location | Responsibility |
|---|---|---|
| Auth | `backend/src/{routes,controllers,services,validators}/auth.*`, `middleware/authenticate.js`, `middleware/requireRole.js`; `frontend/src/context/AuthContext.jsx` | Register, login, JWT, roles |
| Projects | `*/project.*`; `ProjectsPage`, `ProjectFormPage`, `ProjectDetailPage` | CRUD, search, sort, pagination |
| Scans | `*/scan.*`, `middleware/upload.js`; `ScanUploadForm`, `ScanHistory` | Upload, scan history, status |
| Scan engine | `backend/src/services/scanner/` (`zip.service`, `docker.runner`, `tools`, `parsers/`, `scan.runner`) | Safe extraction, isolated containers, parsing, background queue |
| AI ruleset | `scanners/semgrep-rules/ai-security.yml` | 8 custom AI security rules (AI001–AI008) |
| Findings | `*/finding.*`; `ScanDetailPage`, `FindingItem` | Filtered results, triage |
| Admin | `*/admin.*`; `AdminUsersPage`, `AdminScansPage` | Users, all scans, statistics |
| Common | `middleware/errorHandler.js`, `utils/*`, `api/client.js`, shared components | Errors, pagination, redaction, HTTP client, UI states |

## 10. ER diagram / data model
MySQL 8.4, InnoDB, `utf8mb4`. Sequelize uses `underscored: true` (snake_case columns, camelCase in JS).

```mermaid
erDiagram
  USERS ||--o{ PROJECTS : owns
  PROJECTS ||--o{ SCANS : has
  SCANS ||--o{ FINDINGS : produces
  USERS {
    int id PK
    varchar name
    varchar email UK
    varchar password_hash
    enum role
    boolean is_active
    datetime created_at
    datetime updated_at
  }
  PROJECTS {
    int id PK
    int user_id FK
    varchar name
    text description
    datetime created_at
    datetime updated_at
  }
  SCANS {
    int id PK
    int project_id FK
    enum status
    varchar original_filename
    int file_size
    int total_findings
    int critical_count
    int high_count
    int medium_count
    int low_count
    int info_count
    text error_message
    datetime started_at
    datetime finished_at
  }
  FINDINGS {
    int id PK
    int scan_id FK
    enum tool
    varchar rule_code
    varchar title
    enum severity
    enum category
    varchar file_path
    int line
    text snippet
    text recommendation
    enum status
  }
```

| Table | Required fields and types | Constraints | Indexes |
|---|---|---|---|
| `users` | `name` VARCHAR(100), `email` VARCHAR(255), `password_hash` VARCHAR(255), `role` ENUM(user, admin), `is_active` BOOLEAN | `email` UNIQUE, stored lowercase | `uq_users_email`, `idx_users_role` |
| `projects` | `user_id` INT, `name` VARCHAR(100); `description` TEXT nullable | FK → users CASCADE; UNIQUE (`user_id`, `name`) | `uq_projects_user_name`, `idx_projects_user_created` |
| `scans` | `project_id` INT, `status` ENUM(queued, running, completed, failed), `original_filename`, `file_size`, five severity counters | FK → projects CASCADE | `idx_scans_project_created`, `idx_scans_status` |
| `findings` | `scan_id` INT, `tool` ENUM, `rule_code`, `title`, `severity` ENUM(critical…info), `category` ENUM, `file_path`, `status` ENUM(open, resolved, false_positive) | FK → scans CASCADE | `idx_findings_scan_severity`, `idx_findings_scan_tool`, `idx_findings_scan_status` |

Deleting a user removes their projects, scans and findings. Gitleaks findings are always `critical`; Semgrep uses the severity from the rule; Bandit HIGH / MEDIUM / LOW map to high / medium / low.

## 11. API documentation
- **Swagger UI:** http://localhost:4000/api/docs (source `backend/src/docs/openapi.yaml`, JSON at `/api/docs.json`)
- **Base URL:** `http://localhost:4000/api` · JSON · `Authorization: Bearer <JWT>` on private routes

Auth column: `—` public, `U` logged-in active user (own data only), `A` admin.

| Method | Path | Auth | Success | Purpose |
|---|---|---|---|---|
| GET | `/health` | — | 200 / 503 | API and database status |
| POST | `/auth/register` | — | 201 | Create account (role is always `user`) |
| POST | `/auth/login` | — | 200 | Get JWT |
| POST | `/auth/logout` | U | 204 | Log out (client drops token) |
| GET | `/auth/me` | U | 200 | Current user |
| GET | `/projects` | U | 200 | List: `search`, `page`, `limit`, `sort`, `order` |
| POST | `/projects` | U | 201 | Create project |
| GET | `/projects/:id` | U | 200 | Project detail |
| PUT | `/projects/:id` | U | 200 | Update project |
| DELETE | `/projects/:id` | U | 204 | Delete project (cascade) |
| POST | `/projects/:projectId/scans` | U | 202 | Upload `.zip` (field `archive`) and queue scan |
| GET | `/projects/:projectId/scans` | U | 200 | Scan history: `status`, `page`, `sort` |
| GET | `/scans/:id` | U | 200 | Scan status and counts |
| DELETE | `/scans/:id` | U | 204 | Delete scan |
| GET | `/scans/:scanId/findings` | U | 200 | Findings: `severity`, `tool`, `category`, `status`, `search`, `page`, `sort` |
| PATCH | `/findings/:id` | U | 200 | Set status `open` / `resolved` / `false_positive` |
| GET | `/admin/stats` | A | 200 | System statistics |
| GET | `/admin/users` | A | 200 | Users: `search`, `role`, `isActive`, `page`, `sort` |
| PATCH | `/admin/users/:id` | A | 200 | Change role / active status |
| DELETE | `/admin/users/:id` | A | 204 | Delete user |
| GET | `/admin/scans` | A | 200 | All scans with owner |

**Response format**
```json
{ "data": [ ], "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [ { "field": "email", "message": "Email must be valid" } ] } }
```

| Status | When |
|---|---|
| 400 | Validation error, malformed JSON, missing file |
| 401 | Missing / invalid / expired token, wrong credentials |
| 403 | Role not allowed, disabled account |
| 404 | Not found **or belongs to another user** |
| 409 | Duplicate email / project name, scan already running, admin changing own account |
| 413 / 415 | Upload > 20 MB / not a valid `.zip` |
| 429 | Too many login / register attempts |
| 500 | Unexpected error — always `"Internal server error"`, no stack trace |

## 12. Running the project locally
**Prerequisites (Windows 10/11):**
```powershell
winget install -e --id Git.Git
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Docker.DockerDesktop
wsl --install
```
Restart, then start Docker Desktop.

**Setup and run:**
```powershell
git clone https://github.com/RacoonRocket97/ai-sec-audit.git
cd ai-sec-audit
copy .env.example .env                       # then set passwords
copy backend\.env.example backend\.env       # DB_PASSWORD = MYSQL_PASSWORD, set JWT_SECRET
copy frontend\.env.example frontend\.env

docker compose up -d                         # MySQL on localhost:3307
docker build -t aisec-bandit:latest scanners/bandit
docker pull returntocorp/semgrep:latest
docker pull ghcr.io/gitleaks/gitleaks:v8.21.2

cd backend
npm install
npm run db:reset                             # tables + demo data
npm run sample                               # demo vulnerable app -> samples\out\vulnerable-ai-app.zip
npm run dev                                  # API: http://localhost:4000

# second terminal
cd frontend
npm install
npm run dev                                  # UI: http://localhost:5173
```
Demo: log in as `user@aisec.local`, open a project, upload `samples\out\vulnerable-ai-app.zip`.

## 13. Environment variables
Only `.env.example` files are committed; real `.env` files are git-ignored.

| File | Variable | Example | Purpose |
|---|---|---|---|
| `.env` | `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD` | `aisec` | MySQL container credentials |
| `backend/.env` | `NODE_ENV` / `PORT` / `CLIENT_ORIGIN` | development / 4000 / http://localhost:5173 | Server mode, port, CORS origin |
| | `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_NAME_TEST` | 127.0.0.1 / 3307 / aisec_dev / aisec_test | Databases |
| | `DB_USER` / `DB_PASSWORD` | aisec / (secret) | Database credentials |
| | `JWT_SECRET` / `JWT_EXPIRES_IN` / `BCRYPT_ROUNDS` | (long random string) / 8h / 10 | Authentication |
| | `UPLOAD_MAX_MB` / `ZIP_MAX_ENTRIES` / `ZIP_MAX_UNCOMPRESSED_MB` | 20 / 5000 / 100 | Upload and zip-bomb limits |
| | `SCAN_TIMEOUT_SEC` / `SCAN_MAX_CONCURRENT` / `SCANNERS_ENABLED` | 120 / 2 / semgrep,gitleaks,bandit | Scanning |
| | `SEMGREP_IMAGE` / `GITLEAKS_IMAGE` / `BANDIT_IMAGE` | returntocorp/semgrep:latest / ghcr.io/gitleaks/gitleaks:v8.21.2 / aisec-bandit:latest | Scanner images (keep Gitleaks pinned to v8.21.2) |
| `frontend/.env` | `VITE_API_URL` | http://localhost:4000/api | The only place the API URL is set |

## 14. Database creation and seed commands
The databases `aisec_dev` and `aisec_test` are created automatically by `docker compose up -d` (`docker/mysql/init.sql`). From `backend/`:

| Command | Action |
|---|---|
| `npm run db:migrate` | Create tables (4 migrations: users, projects, scans, findings) |
| `npm run db:seed` | Insert demo data (3 users, 4 projects, 1 completed + 1 failed scan with findings) |
| `npm run db:reset` | Undo all → migrate → seed |
| `npm run db:migrate:test` | Rebuild the test database schema (tests also do this automatically) |

## 15. Running the tests and test results
```powershell
docker compose up -d     # MySQL must run (tests use the separate aisec_test database)
cd backend
npm test                 # unit + integration/API + authentication tests
npm run test:coverage    # same, with coverage report in backend/coverage/

npm run db:reset         # E2E uses the seeded development database
cd ..\e2e
npm install
npx playwright install chromium
npm test                 # E2E + accessibility tests (starts backend + frontend if needed)
```

**Result of the last full run (2026-12-07): all 136 tests passed** (127 backend + 9 end-to-end). Backend coverage: **92.8 % statements, 94.1 % lines**.

| Type (brief §5.7) | Location | Tests | What is verified |
|---|---|---|---|
| Unit | `backend/tests/unit/` | 30 | Zip-slip / zip-bomb protection, scanner parsers on real output, Docker isolation flags, pagination, role check |
| Integration / API | `backend/tests/integration/` | 84 | Projects CRUD + search/sort/pagination, scan upload and pipeline, findings filters and triage, admin endpoints, models and cascades, every documented Swagger operation exists |
| Authentication | `backend/tests/integration/auth.test.js` + role checks | 13 | Register, hashed password, duplicate email, login, same error for unknown / wrong user, disabled account, token checks, logout |
| End-to-end (critical scenario) | `e2e/tests/critical-flow.spec.js` | 1 | Register → create project → upload sample → scan completes → filter critical → mark false positive → delete project |
| UI access control | `e2e/tests/access-control.spec.js` | 5 | Guest redirect, wrong password, form validation, user blocked from admin, admin allowed |
| Accessibility | `e2e/tests/accessibility.spec.js` | 3 (8 pages) | No serious / critical WCAG 2 A/AA violations |

Sample scan of the demo app: **27 findings** (Semgrep 11, Gitleaks 5, Bandit 11) — 8 critical, 9 high, 6 medium, 4 low; no secret values stored.

## 16. Production URL
Not deployed to a public server. Deployment is **local**, as required by the course brief (§5.8): Docker Compose for the database and scanners, Node.js for the API and frontend.

- Frontend: http://localhost:5173
- API: http://localhost:4000/api
- API docs: http://localhost:4000/api/docs

## 17. Test accounts
Fake demo accounts created by `npm run db:reset`:

| Role | Email | Password |
|---|---|---|
| Admin | admin@aisec.local | Admin123! |
| User | user@aisec.local | User1234! |
| User (disabled — shows blocked login) | demo@aisec.local | Demo1234! |

## 18. Known limitations and future improvements
**Limitations**
- AI-specific rules target **Python**; secret detection works for any language.
- Static analysis only — no runtime / dynamic testing; rules can produce false positives (users can mark them).
- Scans run in a queue inside the API process; a server restart marks running scans as failed.
- No dependency vulnerability scanning (would need network access from the sandbox).
- JWT stored in `localStorage` (mitigated by React escaping and no raw HTML rendering).
- Admin sees all scans as an overview but cannot open other users' findings.
- Local deployment only.

**Future improvements:** JavaScript/TypeScript AI rules; dependency scanning with an offline vulnerability database; Git repository import; PDF report export; httpOnly-cookie sessions; Redis job queue; CI/CD and cloud deployment; comparing scans between versions.

## 19. Contribution and Git workflow
Individual project. **Bekzat** — analysis, design, frontend, backend, database, scanner integration, AI ruleset, tests and documentation.

The project was built in stages, with one meaningful commit per stage in [Conventional Commits](https://www.conventionalcommits.org/) style (`feat(scans): …`, `docs: …`). See `git log` for the full history.
