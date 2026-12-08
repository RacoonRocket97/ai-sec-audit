# ARCHITECTURE

## 1. Overview

Three-tier layered web application:

- **Presentation** — React SPA (Vite) in the browser.
- **Application** — Node.js + Express REST API (business logic, auth, scan orchestration).
- **Data** — MySQL 8.4 (via Sequelize ORM) + temporary file storage for uploads.
- **Scanner sandbox** — Docker containers (Semgrep, Gitleaks, Bandit) started by the backend for each scan.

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
    FS[[storage/<br/>uploads · workspaces]]
  end
  subgraph Sandbox[Docker scanner containers<br/>--network none · read-only]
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

## 2. Technology stack

| Layer | Technology | Version (major, locked by package-lock) | Why |
|---|---|---|---|
| Runtime | Node.js | 22 LTS or newer LTS | One language (JS) on both sides |
| Backend framework | Express | ^4.21 | Minimal, widely documented |
| ORM | Sequelize + mysql2 | ^6.37 / ^3.11 | Models, associations, migrations, parameterized queries |
| Migrations/seeds | sequelize-cli | ^6.6 | Standard migration tool for Sequelize |
| Auth | jsonwebtoken, bcryptjs | ^9.0 / ^2.4 | JWT stateless auth; bcryptjs = pure JS (no native build issues on Windows) |
| Validation | express-validator | ^7.2 | Declarative server-side validation |
| Upload | multer | ^2.0 | Multipart upload with size limit |
| ZIP | adm-zip | ^0.5 | Reads entries so we can validate each path before writing |
| Security middleware | helmet, cors, express-rate-limit | ^8 / ^2.8 / ^7 | Headers, CORS whitelist, brute-force limit on login |
| Logging | morgan | ^1.10 | HTTP request log |
| Config | dotenv | ^16 | Env variables |
| API docs | swagger-ui-express + yaml | ^5 / ^2 | Swagger UI from `openapi.yaml` |
| Backend tests | jest, supertest | ^29 / ^7 | Unit + API tests |
| Dev | nodemon | ^3 | Auto-restart |
| Frontend | React, React DOM | ^18.3 | Required by brief (React/Vue/Angular) |
| Build tool | Vite + @vitejs/plugin-react | ^5 / ^4 | Fast dev server |
| Routing | react-router-dom | ^6.28 | Client routing |
| HTTP client | axios | ^1.7 | Interceptors for token + error normalization |
| Styling | Plain CSS (one `styles.css`) | — | No library to learn/explain |
| E2E tests | @playwright/test | ^1.49 | One critical user scenario |
| Database | MySQL (Docker image `mysql:8.4`) | 8.4 LTS | Approved by brief, relational fits our data |
| Scanners | `returntocorp/semgrep`, `ghcr.io/gitleaks/gitleaks:v8.21.2`, `aisec-bandit` (local build of `python:3.12-slim` + bandit 1.8.0) | Semgrep 1.187.0 (verified on dev PC), Gitleaks 8.21.2 (pinned) | Open-source static analyzers |

Images are configurable in `backend/.env` (`SEMGREP_IMAGE`, `GITLEAKS_IMAGE`, `BANDIT_IMAGE`).

## 3. Folder structure (target)

```
ai-sec-audit/
├── README.md
├── HANDOVER.md
├── .gitignore
├── docker-compose.yml               # MySQL service
├── docker/
│   └── mysql/init.sql               # creates aisec_dev + aisec_test DBs
├── docs/
│   ├── REQUIREMENTS.md  ARCHITECTURE.md  DATABASE.md  API.md
│   ├── DEVELOPMENT_PLAN.md  PROGRESS.md  DECISIONS.md
├── scanners/
│   ├── bandit/Dockerfile
│   └── semgrep-rules/ai-security.yml
├── samples/out/                     # generated demo app + zip (gitignored)
├── backend/
│   ├── package.json  .env.example  .sequelizerc  jest.config.js
│   ├── scripts/generate-sample.js   # npm run sample -> samples/out/vulnerable-ai-app.zip
│   ├── src/
│   │   ├── server.js                # starts HTTP server
│   │   ├── app.js                   # builds Express app (used by tests too)
│   │   ├── config/
│   │   │   ├── env.js               # reads + validates env vars (single source of config)
│   │   │   └── database.js          # Sequelize CLI + app DB config
│   │   ├── models/                  # index.js, user.js, project.js, scan.js, finding.js
│   │   ├── migrations/
│   │   ├── seeders/
│   │   ├── routes/                  # index.js, auth.routes.js, project.routes.js,
│   │   │                            # scan.routes.js, finding.routes.js, admin.routes.js
│   │   ├── controllers/             # auth.controller.js, project.controller.js, ...
│   │   ├── services/                # auth.service.js, project.service.js, scan.service.js,
│   │   │   │                        # finding.service.js, admin.service.js
│   │   │   └── scanner/
│   │   │       ├── ScanError.js     # user-safe scan error
│   │   │       ├── zip.service.js   # safe extraction
│   │   │       ├── docker.runner.js # runs one container with limits + timeout
│   │   │       ├── tools.js         # semgrep / gitleaks / bandit container commands
│   │   │       ├── scan.runner.js   # orchestrates a scan end-to-end
│   │   │       └── parsers/         # semgrep.parser.js, gitleaks.parser.js, bandit.parser.js
│   │   ├── middleware/              # authenticate.js, requireRole.js, validate.js,
│   │   │                            # upload.js, errorHandler.js, notFound.js
│   │   ├── validators/              # common.validators.js, auth.validators.js, project.validators.js, ...
│   │   ├── utils/                   # ApiError.js, asyncHandler.js, pagination.js, constants.js, severity.js, redact.js
│   │   └── docs/openapi.yaml, swagger.js   # Swagger UI at /api/docs
│   ├── storage/                     # gitignored: uploads/, workspaces/
│   └── tests/
│       ├── unit/  integration/  fixtures/  helpers/
├── frontend/
│   ├── package.json  vite.config.js  index.html  .env.example
│   └── src/
│       ├── main.jsx  App.jsx  styles.css
│       ├── api/                     # client.js, auth.api.js, projects.api.js, scans.api.js,
│       │                            # findings.api.js, admin.api.js
│       ├── context/AuthContext.jsx
│       ├── components/              # Navbar, ProtectedRoute, GuestRoute, AdminRoute, Spinner, ErrorMessage,
│       │                            # EmptyState, Toast, Pagination, FormField, SeverityBadge,
│       │                            # StatusBadge, ConfirmDialog, ScanUploadForm, ScanHistory, FindingItem, AdminNav
│       ├── pages/                   # LoginPage, RegisterPage, ProjectsPage, ProjectFormPage,
│       │                            # ProjectDetailPage, ScanDetailPage, AdminUsersPage,
│       │                            # AdminScansPage, NotFoundPage
│       ├── hooks/useFlashMessage.js
│       └── utils/validation.js, format.js
└── e2e/
    ├── package.json  playwright.config.js  global-setup.js
    └── tests/                        # critical-flow, access-control, accessibility (axe) specs
```

## 4. Layer responsibilities (backend)

| Layer | Responsibility | Must NOT |
|---|---|---|
| `routes/` | Map URL + method → middleware chain → controller | Contain logic |
| `middleware/` | Cross-cutting: authenticate JWT, check role, run validators, handle upload, errors | Access business data (except loading `req.user`) |
| `validators/` | express-validator rule arrays per endpoint | Touch DB (except uniqueness handled in service) |
| `controllers/` | Read `req`, call service, send JSON with correct status | Use Sequelize directly |
| `services/` | Business logic, ownership checks, DB access via models, throw `ApiError` | Know about `req`/`res` |
| `models/` | Sequelize definitions, associations (= DB access layer) | Business rules |
| `services/scanner/` | Extract ZIP safely, run containers, parse reports | Execute uploaded code |
| `utils/` | Small pure helpers | Side effects |

Frontend responsibilities: `pages/` = screens (fetch data, hold state), `components/` = reusable UI, `api/` = all HTTP calls (only place that knows URLs), `context/` = auth state (user, token, login, logout).

## 5. Data flows

### 5.1 Authenticated request
1. React calls `projectsApi.list()` → axios `client` adds `Authorization: Bearer <token>`.
2. Express: `helmet` → `cors` → `json` → router → `authenticate` (verify JWT, load active user) → `validate` → controller.
3. Controller → `projectService.list(userId, query)` → Sequelize parameterized query → MySQL.
4. Controller returns `200 { data, meta }`. Any thrown error → `errorHandler` → `{ error: { code, message, details } }`.
5. React shows Spinner while loading, then list / EmptyState / ErrorMessage.

### 5.2 Scan pipeline
```mermaid
sequenceDiagram
  participant U as React
  participant A as Express API
  participant DB as MySQL
  participant FS as storage/
  participant D as Docker scanners
  U->>A: POST /api/projects/:id/scans (multipart "archive")
  A->>A: authenticate, owner check, multer (≤20MB, .zip, PK magic bytes)
  A->>DB: INSERT scan (status=queued)
  A-->>U: 202 { data: scan }
  A->>FS: safe extract → workspaces/<scanId>/src (traversal/symlink/size checks)
  A->>DB: status=running
  loop semgrep, gitleaks, bandit
    A->>D: docker run --rm --network none --cap-drop ALL --mount src:/src,readonly --memory 1g --cpus 1 (timeout 120s)
    D-->>A: JSON report
    A->>A: parser → normalized findings
  end
  A->>A: read code snippet from extracted files, redact secrets
  A->>DB: bulk INSERT findings, counts, status=completed (or failed + error_message)
  A->>FS: delete upload + workspace
  loop every 3 s while queued/running
    U->>A: GET /api/scans/:id
  end
  U->>A: GET /api/scans/:id/findings?severity=...
```

Rules: scans run **in-process asynchronously** (no queue server), max 2 concurrent; on server start any `queued`/`running` scans are marked `failed` ("Server restarted"). If one scanner fails, the others' findings are kept and the scan is `completed` with a note in `error_message`; if all fail, status is `failed`.

## 6. Naming conventions

| Thing | Convention | Example |
|---|---|---|
| DB tables | snake_case plural | `projects`, `findings` |
| DB columns | snake_case | `user_id`, `created_at` |
| Sequelize model | PascalCase singular, `underscored: true` | `Project` |
| JS variables/functions | camelCase | `findByIdForUser` |
| API JSON fields | camelCase | `projectId`, `createdAt` |
| URLs | lowercase, plural nouns, kebab-case | `/api/admin/users` |
| Backend files | `<name>.<layer>.js` | `project.service.js` |
| React components/pages | PascalCase `.jsx` | `ProjectsPage.jsx` |
| Env vars | UPPER_SNAKE | `JWT_SECRET` |
| Enum values | lowercase snake | `false_positive` |
| Branch / commits | `stage-N-<topic>`; Conventional Commits | `feat(auth): add login endpoint` |

## 7. Configuration (env vars)

`backend/.env` (template `backend/.env.example`):

| Var | Example | Purpose |
|---|---|---|
| `NODE_ENV` | development | mode |
| `PORT` | 4000 | API port |
| `CLIENT_ORIGIN` | http://localhost:5173 | CORS whitelist |
| `DB_HOST` / `DB_PORT` | 127.0.0.1 / 3307 | MySQL in Docker |
| `DB_NAME` / `DB_NAME_TEST` | aisec_dev / aisec_test | dev / test DBs |
| `DB_USER` / `DB_PASSWORD` | aisec / (local secret) | credentials |
| `JWT_SECRET` | long random string | token signing |
| `JWT_EXPIRES_IN` | 8h | token lifetime |
| `BCRYPT_ROUNDS` | 10 | hash cost |
| `UPLOAD_MAX_MB` | 20 | upload limit |
| `ZIP_MAX_ENTRIES` / `ZIP_MAX_UNCOMPRESSED_MB` | 5000 / 100 | zip-bomb limits |
| `SCAN_TIMEOUT_SEC` | 120 | per scanner |
| `SCAN_MAX_CONCURRENT` | 2 | parallel scans |
| `SEMGREP_IMAGE` / `GITLEAKS_IMAGE` / `BANDIT_IMAGE` | returntocorp/semgrep:latest / ghcr.io/gitleaks/gitleaks:v8.21.2 / aisec-bandit:latest | scanner images |
| `SCANNERS_ENABLED` | semgrep,gitleaks,bandit | which tools run |

Root `.env` for docker-compose: `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD`.
`frontend/.env`: `VITE_API_URL=http://localhost:4000/api`.

Only `.env.example` files are committed.

## 8. Security design (summary)

| Threat | Control |
|---|---|
| Password theft | bcrypt hashes; `password_hash` never returned by API (model `toJSON` strips it) |
| Unauthorized access | JWT on all private routes; ownership enforced in services (404 for others' resources); `requireRole('admin')` |
| Brute force | `express-rate-limit` on `/auth/login` + `/auth/register` (10 failed attempts / 15 min / IP) |
| SQL injection | Sequelize only; sort fields whitelisted |
| XSS | React escapes output; snippets rendered as text in `<pre>`; never `dangerouslySetInnerHTML` |
| Malicious upload | `.zip` extension + `PK\x03\x04` magic bytes, size limit, random server filename |
| Zip slip / zip bomb | Each entry path normalized and must stay inside workspace; reject absolute, `..`, symlinks; entry-count and uncompressed-size limits |
| Code execution | Uploaded code never executed; scanners are static analyzers in containers with `--network none`, read-only source mount, `--cap-drop ALL`, `no-new-privileges`, `--memory 1g`, `--cpus 1`, `--pids-limit 256`, timeout (container killed), `--rm` |
| Command injection | `child_process.execFile('docker', [args])` — no shell, paths built by server |
| Secret leakage in results | Gitleaks `--redact`; every finding passes `utils/redact.js` (known key patterns masked; all literals masked in `secrets` findings); snippets ≤ 500 chars |
| Error leakage | `errorHandler` returns generic message for 500, logs details server-side only |
| Data retention | Upload + extracted source deleted after scan |
