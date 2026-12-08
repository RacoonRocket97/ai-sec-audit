# AISec Audit — Security Audit System for AI Applications

**RU:** Разработка системы аудита безопасности ИИ-приложений с помощью open-source сканеров уязвимостей
**Course:** Full Stack Development · Narxoz University · Endterm project
**Author / team:** Bekzat (individual project)

## Contents
1. [Project description](#1-project-description) · 2. [Problem and target users](#2-problem-statement-and-target-users) · 3. [Aim and objectives](#3-aim-and-objectives) · 4. [Requirements](#4-functional-and-non-functional-requirements) · 5. [User roles](#5-user-roles) · 6. [Use cases](#6-main-use-case-scenarios) · 7. [Technologies](#7-technologies-and-justification) · 8. [Architecture](#8-system-architecture) · 9. [Modules](#9-system-modules) · 10. [Data model](#10-er-diagram--data-model) · 11. [API](#11-api-documentation) · 12. [Running locally](#12-running-the-project-locally) · 13. [Environment variables](#13-environment-variables) · 14. [Database commands](#14-database-creation-and-seed-commands) · 15. [Tests](#15-running-the-tests) · 16. [Production URL](#16-production-url) · 17. [Test accounts](#17-test-accounts) · 18. [Limitations](#18-known-limitations-and-future-improvements) · 19. [Contribution](#19-contribution)

---

## 1. Project description
AISec Audit is a web platform where developers upload the source code of an AI/LLM application as a `.zip` and receive one unified security report. The backend extracts the archive safely and runs three open-source **static** scanners in isolated Docker containers:

- **Semgrep** with a **custom AI ruleset** (8 rules written for this project) — prompt injection, `eval`/shell execution of model output, unsafe model loading (`pickle`, `torch.load`, `trust_remote_code`), dangerous agent tools, unsafe YAML, hard-coded LLM keys
- **Gitleaks** — leaked API keys and secrets (OpenAI, Hugging Face, AWS, GitHub, …)
- **Bandit** — general Python security issues

Results are normalized (severity, category, file, line, code snippet, how to fix), secrets are redacted, and everything is stored in MySQL and shown with search, filters, sorting and pagination. **Uploaded code is never executed** and is deleted after each scan.

## 2. Problem statement and target users
**Problem.** Apps built on LLMs introduce new kinds of vulnerabilities: user input mixed into system prompts, model output passed to `eval()` or the shell, pickled model files that execute code on load, API keys committed to code. General scanners exist, but they are command-line tools with different output formats and no AI-specific rules, so small teams and students rarely use them.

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
Full table with rubric mapping: [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).

| ID | Requirement | Implementation |
|---|---|---|
| F1 | Registration, login, logout | `/api/auth/*`, JWT, Login/Register pages, Logout button |
| F2 | ≥ 2 roles | `user`, `admin`; `requireRole('admin')` on backend; route guards on frontend |
| F3 | CRUD for main entity | **Projects**: create, list, view, edit, delete |
| F4 | Related data | User 1–N Project 1–N Scan 1–N Finding (FKs, cascade) |
| F5 | Search, sort, filter, pagination | projects (search/sort/page), findings (severity/scanner/category/status + search + sort + page), admin users (search/role/status) |
| F6 | Client + server validation | `frontend/src/utils/validation.js` + `express-validator` in `backend/src/validators/` |
| F7 | Loading, success, empty, validation, error states | `Spinner`, `Toast`, `EmptyState`, field errors, `ErrorMessage`; live scan status |
| F8 | Administration | Admin panel: users (role, activate/deactivate, delete), all scans, statistics |

**Non-functional:** uploaded code never executed; zip-slip / zip-bomb protection; scanners in Docker with no network, read-only mount, no capabilities, CPU/memory/process limits, 120 s timeout; upload ≤ 20 MB; secrets redacted; passwords hashed with bcrypt; parameterized queries via ORM; login rate limiting; paginated lists with DB indexes; responsive down to 360 px; keyboard accessible, automated WCAG check.

## 5. User roles
| Role | Permissions |
|---|---|
| Guest | Register, log in, view status page |
| User | Own projects only: CRUD, upload code, view scans and findings, change finding status |
| Admin | Own projects + admin panel: manage all users (role, active, delete — not own account), view all scans, system statistics |

## 6. Main use-case scenarios
1. **Register and log in** → land on "My projects".
2. **Create a project** ("Chatbot API").
3. **Scan code** *(critical scenario)* → upload `.zip` → status *queued → running → completed* → severity summary.
4. **Review findings** → filter Critical, search `loader.py`, read "How to fix", mark a finding *False positive*.
5. **Edit / delete** a project (scans and findings deleted with it).
6. **Administer** → admin deactivates a user → that user is logged out and cannot log in.
7. **Access control** → another user's project returns 404; a user calling admin API gets 403.

## 7. Technologies and justification
| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18, Vite, React Router 6, Axios, plain CSS | Required framework family; component reuse; no UI library to justify |
| Backend | Node.js, Express 4 | Same language as frontend (JavaScript) → simpler to build and explain |
| ORM | Sequelize 6 (+ sequelize-cli migrations/seeders) | Parameterized queries, associations, migrations and seeds |
| Database | MySQL 8.4 in Docker Compose | Relational data with FKs; one-command setup |
| Auth | JWT (jsonwebtoken), bcryptjs, express-rate-limit | Stateless auth, hashed passwords, brute-force protection |
| Validation | express-validator | Declarative server-side validation |
| Upload / archive | multer, adm-zip | Size-limited upload; entry-by-entry checks before extraction |
| Scanners | Semgrep 1.187, Gitleaks 8.21.2 (pinned), Bandit 1.8 — all in Docker | Open-source, JSON output, isolated |
| API docs | OpenAPI 3 + Swagger UI | Interactive documentation at `/api/docs` |
| Tests | Jest, Supertest, Playwright, axe-core | Unit, API, auth, E2E and accessibility tests |

All decisions with reasoning: [`docs/DECISIONS.md`](docs/DECISIONS.md).

## 8. System architecture
Three-tier layered architecture + isolated scanner sandbox. Details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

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

**Scan flow:** upload (validated) → `202 queued` → safe extraction → each scanner container → parse + normalize + redact → save findings + counts → `completed` → uploaded files deleted. The browser polls the scan every 3 s.

## 9. System modules
| Module | Location | Responsibility |
|---|---|---|
| Auth | `backend/src/{routes,controllers,services,validators}/auth.*`, `middleware/authenticate.js`, `requireRole.js`; `frontend/src/context/AuthContext.jsx` | Register, login, JWT, roles |
| Projects | `*/project.*`; `ProjectsPage`, `ProjectFormPage`, `ProjectDetailPage` | CRUD, search, sort, pagination |
| Scans | `*/scan.*`, `middleware/upload.js`; `ScanUploadForm`, `ScanHistory` | Upload, scan history, status |
| Scan engine | `backend/src/services/scanner/` (zip.service, docker.runner, tools, parsers, scan.runner) | Safe extraction, isolated containers, parsing, background queue |
| AI ruleset | `scanners/semgrep-rules/ai-security.yml` | 8 custom AI security rules (AI001–AI008) |
| Findings | `*/finding.*`; `ScanDetailPage`, `FindingItem` | Filtered results, triage |
| Admin | `*/admin.*`; `AdminUsersPage`, `AdminScansPage` | Users, all scans, statistics |
| Common | `middleware/errorHandler.js`, `utils/*`, `api/client.js`, shared components | Errors, pagination, redaction, HTTP client, UI states |

## 10. ER diagram / data model
Full column list, constraints and indexes: [`docs/DATABASE.md`](docs/DATABASE.md).

```mermaid
erDiagram
  USERS ||--o{ PROJECTS : owns
  PROJECTS ||--o{ SCANS : has
  SCANS ||--o{ FINDINGS : produces
  USERS {
    int id PK
    varchar email UK
    varchar password_hash
    enum role
    boolean is_active
  }
  PROJECTS {
    int id PK
    int user_id FK
    varchar name
    text description
  }
  SCANS {
    int id PK
    int project_id FK
    enum status
    int total_findings
    int critical_count
    text error_message
  }
  FINDINGS {
    int id PK
    int scan_id FK
    enum tool
    varchar rule_code
    enum severity
    enum category
    varchar file_path
    int line
    enum status
  }
```
Constraints: unique email; unique (user_id, project name); all FKs `ON DELETE CASCADE`; indexes on FK + filter columns.

## 11. API documentation
- **Swagger UI:** http://localhost:4000/api/docs (spec: `backend/src/docs/openapi.yaml`, JSON: `/api/docs.json`)
- Endpoint reference: [`docs/API.md`](docs/API.md)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| Projects | `GET/POST /projects` · `GET/PUT/DELETE /projects/:id` |
| Scans | `POST/GET /projects/:projectId/scans` · `GET/DELETE /scans/:id` |
| Findings | `GET /scans/:scanId/findings` · `PATCH /findings/:id` |
| Admin | `GET /admin/stats` · `GET /admin/users` · `PATCH/DELETE /admin/users/:id` · `GET /admin/scans` |
| Health | `GET /health` |

Responses: `{ data, meta? }` or `{ error: { code, message, details? } }`; status codes 200/201/202/204/400/401/403/404/409/413/415/429/500/503.

## 12. Running the project locally
**Prerequisites (Windows 10/11):**
```powershell
winget install -e --id Git.Git
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Microsoft.VisualStudioCode
winget install -e --id Docker.DockerDesktop
wsl --install
```
Restart, start Docker Desktop.

**Setup and run:**
```powershell
git clone <repo-url> ai-sec-audit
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
| `backend/.env` | `NODE_ENV` / `PORT` / `CLIENT_ORIGIN` | development / 4000 / http://localhost:5173 | server, CORS |
| | `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_NAME_TEST` | 127.0.0.1 / 3307 / aisec_dev / aisec_test | databases |
| | `DB_USER` / `DB_PASSWORD` | aisec / (secret) | DB credentials |
| | `JWT_SECRET` / `JWT_EXPIRES_IN` / `BCRYPT_ROUNDS` | (random) / 8h / 10 | auth |
| | `UPLOAD_MAX_MB` / `ZIP_MAX_ENTRIES` / `ZIP_MAX_UNCOMPRESSED_MB` | 20 / 5000 / 100 | upload + zip-bomb limits |
| | `SCAN_TIMEOUT_SEC` / `SCAN_MAX_CONCURRENT` / `SCANNERS_ENABLED` | 120 / 2 / semgrep,gitleaks,bandit | scanning |
| | `SEMGREP_IMAGE` / `GITLEAKS_IMAGE` / `BANDIT_IMAGE` | see `.env.example` | scanner images |
| `frontend/.env` | `VITE_API_URL` | http://localhost:4000/api | the only place the API URL is set |

## 14. Database creation and seed commands
The databases `aisec_dev` and `aisec_test` are created automatically by `docker compose up -d` (`docker/mysql/init.sql`). From `backend/`:

| Command | Action |
|---|---|
| `npm run db:migrate` | create tables (4 migrations) |
| `npm run db:seed` | insert demo data |
| `npm run db:reset` | undo all → migrate → seed |
| `npm run db:migrate:test` | rebuild test DB schema (tests also do this automatically) |

## 15. Running the tests
```powershell
cd backend
npm test                 # 127 unit + integration/API + auth tests
npm run test:coverage    # with coverage (92.8 % statements)

npm run db:reset
cd ..\e2e
npm install
npx playwright install chromium
npm test                 # 9 E2E + accessibility tests (critical scan scenario included)
```
Results and coverage: [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md).

## 16. Production URL
Not deployed to a public server. Deployment is **local**, as specified in the course brief (§5.8): Docker Compose for the database and scanners, Node.js for API and frontend.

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
- Static analysis only — no runtime/dynamic testing; rules can produce false positives (users can mark them).
- Scans run in a queue inside the API process; a server restart marks running scans as failed.
- No dependency vulnerability scanning (would need network access from the sandbox).
- JWT stored in `localStorage` (mitigated by React escaping and no raw HTML rendering).
- Admin sees all scans as an overview but cannot open other users' findings.
- Local deployment only.

**Future improvements:** JavaScript/TypeScript AI rules; dependency scanning with an offline vulnerability database; Git repository import; PDF report export; httpOnly-cookie sessions; Redis job queue; CI/CD and cloud deployment; scan comparison between versions.

## 19. Contribution
Individual project — analysis, design, frontend, backend, database, scanner integration, AI ruleset, tests and documentation by **Bekzat**. Development history: see the Git commit log (one commit per stage).

---
**Further documentation:** [Requirements](docs/REQUIREMENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md) · [Development plan](docs/DEVELOPMENT_PLAN.md) · [Progress](docs/PROGRESS.md) · [Decisions](docs/DECISIONS.md) · [Test results](docs/TEST_RESULTS.md) · [Handover](HANDOVER.md)
