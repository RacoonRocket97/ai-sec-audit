# AISec Audit — Security Audit System for AI Applications

**RU:** Разработка системы аудита безопасности ИИ-приложений с помощью open-source сканеров уязвимостей
**Course:** Full Stack Development · Narxoz University · Endterm project
**Author:** Bekzat (individual project)
**Status:** 🚧 In development — see [`docs/PROGRESS.md`](docs/PROGRESS.md)

## Description
A web platform where developers upload the source code of an AI/LLM application (`.zip`) and receive a unified security report. The backend extracts the archive safely and runs open-source **static** scanners in isolated Docker containers:

- **Semgrep** with a custom AI ruleset — prompt injection, `eval`/`exec` of model output, unsafe model loading (`pickle`, `trust_remote_code`), dangerous agent tools
- **Gitleaks** — hard-coded API keys and secrets (OpenAI, Anthropic, HuggingFace, …)
- **Bandit** — general Python security issues

Results are normalized (severity, category, file, line, recommendation), stored in MySQL and shown with search, filters and pagination. Uploaded code is **never executed**.

**Problem:** AI-specific vulnerabilities are easy to miss, and existing scanners are CLI tools with different output formats.
**Target users:** students, junior developers and small teams building LLM-based applications.
**Roles:** `user` (own projects and scans), `admin` (user management, all scans, statistics).

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, plain CSS |
| Backend | Node.js, Express 4, Sequelize 6, JWT, bcryptjs, express-validator, multer |
| Database | MySQL 8.4 (Docker Compose) |
| Scanners | Semgrep, Gitleaks, Bandit (Docker containers) |
| Tests | Jest, Supertest, Playwright |
| API docs | Swagger UI (OpenAPI 3) |

Justification: see [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Prerequisites (Windows 10/11)
```powershell
winget install -e --id Git.Git
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Microsoft.VisualStudioCode
winget install -e --id Docker.DockerDesktop
wsl --install
```
Restart, start Docker Desktop, then verify:
```powershell
git --version; node -v; npm -v
docker run hello-world
```

## Installation and running (planned — finalized in Stage 8)
```powershell
git clone <repo-url> ai-sec-audit
cd ai-sec-audit
copy .env.example .env
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
docker compose up -d                          # MySQL on localhost:3307
docker build -t aisec-bandit:latest scanners/bandit
docker pull returntocorp/semgrep:latest
docker pull ghcr.io/gitleaks/gitleaks:latest

cd backend
npm install
npm run db:reset                              # migrations + seed data
npm run dev                                   # API on http://localhost:4000

# second terminal
cd frontend
npm install
npm run dev                                   # UI on http://localhost:5173
```
- API docs: http://localhost:4000/api/docs
- Demo vulnerable app: `node samples/generate-sample.js` → `samples/out/vulnerable-ai-app.zip`

## Tests (planned)
```powershell
cd backend; npm test            # unit + API + auth tests
cd e2e; npm install; npx playwright install chromium; npm test
```

## Test accounts (seed data, fake)
| Role | Email | Password |
|---|---|---|
| Admin | admin@aisec.local | Admin123! |
| User | user@aisec.local | User1234! |
| User (inactive) | demo@aisec.local | Demo1234! |

## Production URL
Not deployed to a public server — local deployment per course brief §5.8.

## Documentation
| Document | Content |
|---|---|
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | Rubric, problem, users, functional & non-functional requirements, use cases |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture diagram, stack, folder structure, layers, data flow, env vars, security |
| [docs/DATABASE.md](docs/DATABASE.md) | ER diagram, tables, constraints, indexes, migrations, seeds |
| [docs/API.md](docs/API.md) | REST endpoints, request/response formats, status codes |
| [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) | Stages, tasks, tests, completion criteria |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Task checklist |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Technical decisions and reasoning |
| [HANDOVER.md](HANDOVER.md) | How to continue development |

### Documentation checklist (course brief) — completed in Stage 8
- [x] Title and author · [x] Description · [x] Problem & target users · [x] Aim & objectives (REQUIREMENTS) · [x] Functional & non-functional requirements · [x] Roles · [x] Use cases · [x] Technologies + justification · [x] Architecture diagram (ARCHITECTURE) · [x] Modules · [x] ER diagram (DATABASE) · [ ] API documentation (Swagger) · [ ] Run instructions (final) · [x] Env variables (ARCHITECTURE §7) · [ ] DB + seed commands (final) · [ ] Test commands (final) · [x] Production URL · [x] Test accounts · [ ] Known limitations · [ ] Contribution

## Known limitations (initial)
- AI-specific rules target Python code; secrets detection works for any language.
- Static analysis only — no runtime testing of the uploaded app.
- Scans run inside the API process (no external job queue).

## Contribution
Individual project — all parts (analysis, design, frontend, backend, database, tests, documentation) by Bekzat.
