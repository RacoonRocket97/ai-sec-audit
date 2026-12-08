# REQUIREMENTS

Project: **AISec Audit — Security Audit System for AI Applications Using Open-Source Vulnerability Scanners**
(RU: «Разработка системы аудита безопасности ИИ-приложений с помощью open-source сканеров уязвимостей»)

Course: Full Stack Development (Narxoz University) · Format: individual project · Author: Bekzat

Goal for this project: a **working, defendable system covering the mandatory rubric** (target ≥ 70/100). Features beyond the rubric are out of scope.

---

## 1. Problem, users, aim

| Item | Description |
|---|---|
| Problem | Developers building LLM-based apps often ship code with AI-specific weaknesses: hard-coded LLM API keys, user input concatenated into prompts (prompt injection), `eval`/`exec` on model output, unsafe model loading (`pickle`, `trust_remote_code=True`), vulnerable dependencies. General tools exist but are CLI-only, scattered, and produce different report formats. |
| Target users | Students, junior developers and small teams building AI/LLM applications (mainly Python). |
| Aim | A web platform where a user uploads a project's source code (.zip) and receives one unified, filterable security report produced by several open-source static scanners plus a custom AI-focused ruleset. |
| Objectives | 1) user accounts with roles; 2) project management (CRUD); 3) safe upload + static scanning in isolated containers; 4) normalized findings with search/filter/pagination; 5) admin panel; 6) tests, docs, local deployment. |

## 2. Original grading rubric (from course brief)

| No. | Component | Max |
|---|---|---|
| 1 | Problem definition and requirements | 5 |
| 2 | Frontend development | 25 |
| 3 | Backend and API | 25 |
| 4 | Database design and data operations | 15 |
| 5 | Authentication, authorisation, and security | 10 |
| 7 | Testing and code quality | 10 |
| 9 | Git/GitHub and teamwork | 5 |
| 10 | Documentation, presentation, and defence | 5 |
| | **Total** | **100** |

Assessment levels: 90–100 excellent · 75–89 main requirements with minor limitations · **50–74 basic full-stack workflow works, several sections incomplete** · 0–49 incomplete / cannot explain code.

Hard restrictions from the brief:
- Must be able to explain own code (otherwise 0–49).
- No passwords/API keys in GitHub.
- Must have backend + persistent DB.
- Not deployed → no deployment points (local deployment is accepted, §5.8).
- Instructor must have repository access; project must launch.
- Commit history must be incremental (single final commit not accepted).
- Topic approved by instructor before work begins.
- Upload to Canvas **one day before the exam** (presentation + program).
- Live demo required (screenshots are not enough).

## 3. Mandatory functional requirements → planned implementation

| ID | Requirement | Minimum condition | How AISec Audit satisfies it |
|---|---|---|---|
| F1 | User registration | Registration, login, logout | `POST /api/auth/register`, `/login`, `/logout`, `GET /me`; JWT; Register/Login pages; Logout button |
| F2 | Roles and permissions | ≥ 2 roles | `user` and `admin`; `requireRole('admin')` middleware; owners only see their own data; admin-only pages hidden + blocked on backend |
| F3 | Core module | Full CRUD on main entity | **Project**: create, list, view, edit, delete. (Scans: create/read/delete; Findings: read/update status) |
| F4 | Related data | Meaningful relationship ≥ 2 entities | `User 1–N Project 1–N Scan 1–N Finding` with FKs and cascade delete |
| F5 | Search & filtering | Search, sort, filter or pagination | Projects: search by name, sort, pagination. Findings: filter by severity/tool/category/status, text search, sort, pagination. Admin users: search + role filter |
| F6 | Forms | Client + server validation | Client validation in forms (`utils/validation.js`); server validation with `express-validator`; field errors displayed |
| F7 | Notifications & states | Loading, success, empty, validation, error | Shared components: `Spinner`, `EmptyState`, `ErrorMessage`, `Toast`; scan status badges (queued/running/completed/failed) |
| F8 | Administration | Manage users or content | Admin panel: list/search users, change role, activate/deactivate, delete; view all scans; system stats |

## 4. Technical requirements → planned implementation

| Brief § | Requirement | Plan |
|---|---|---|
| 5.1 | Client–server, HTTP methods, status codes, no repeated hard-coded URLs | React ↔ Express over HTTP/JSON; GET/POST/PUT/PATCH/DELETE; 200/201/202/204/400/401/403/404/409/413/415/429/500; API base URL only in `frontend/.env` → `src/api/client.js`; backend config only in `backend/src/config/env.js` |
| 5.2 | Frontend: modern framework, reusable components, navigation, responsive, forms, API data, states, semantic HTML, labels, keyboard access, alt text, no broken links/JS errors | React 18 + Vite + React Router; reusable components folder; navbar; CSS flex/grid + media queries; `<label htmlFor>`; native `<button>`/`<a>`; `alt` on images; 404 page |
| 5.3 | Backend layers, REST, consistent JSON, centralized + secure errors, Swagger/Postman | Express: routes / controllers / services / models / middleware / validators; Sequelize as DB access layer; JSON envelope (see API.md); `errorHandler` middleware hides stack traces; Swagger UI at `/api/docs` |
| 5.4 | DB: ER diagram, keys, types, required, unique, FKs, indexes, migrations, seeds, credentials in env | MySQL 8.4; see DATABASE.md; Sequelize migrations + seeders; `.env` (not committed) |
| 5.5 | Integration: frontend gets data from backend, API error messages, UI reflects server state after CRUD | All data via API; `ErrorMessage` shows server message; lists re-fetched after create/update/delete |
| 5.6 | Security: hashing, no plain passwords, protected endpoints, validation, ORM, no real personal data | bcrypt (bcryptjs, cost 10); `authenticate` middleware on all private routes; ORM only; fake seed data. Plus: secure ZIP extraction, isolated scanner containers, upload limits, timeouts, login rate limit, helmet |
| 5.7 | Tests: unit, integration/API, auth, E2E; commands in README | Jest unit (zip safety, parsers, utils); Jest + Supertest API tests; auth tests; Playwright E2E (login → create project → view → delete) |
| 5.8 | Deployment | Local: Docker Compose (MySQL) + `npm run dev` |
| 5.9 | Git/GitHub | Private GitHub repo, instructor added, small meaningful commits per stage |
| Arch | Architecture diagram | Mermaid diagram in ARCHITECTURE.md / README |

## 5. Non-functional requirements

| Category | Requirement |
|---|---|
| Security | Uploaded code is **never executed**; only static analysis. ZIP extraction rejects path traversal, absolute paths and symlinks; limits on size and entry count. Scanners run in Docker with no network, read-only mount, CPU/memory limits and timeout. |
| Limits | Upload ≤ 20 MB; ≤ 5000 ZIP entries; ≤ 100 MB uncompressed; 120 s timeout per scanner; 1 active scan per project; 2 concurrent scans per server |
| Performance | List endpoints paginated (default 10, max 50); DB indexes on FK and filter columns |
| Usability | Responsive (≥ 360 px wide), clear error messages, keyboard-accessible controls |
| Maintainability | Layered backend, consistent naming (see ARCHITECTURE.md §6), documentation in repo |
| Portability | Runs on Windows 10/11 with Docker Desktop, Node.js LTS |
| Privacy | Extracted source deleted after scan; secrets in findings are redacted; no real personal data |

## 6. User roles

| Role | Can do |
|---|---|
| Guest | View landing/login/register pages, register, log in |
| User | Manage own projects; upload code and run scans; view own scans and findings; mark findings as resolved / false positive |
| Admin | Everything a user can do for own data + admin panel: manage all users (role, active flag, delete), view all scans, view system statistics |

## 7. Main use-case scenarios

1. **Register & log in** — guest registers → logs in → lands on "My Projects".
2. **Create project** — user creates project "Chatbot API" with description → it appears in the list.
3. **Scan code (critical scenario)** — user opens project → uploads `app.zip` → scan status `queued → running → completed` → sees summary by severity.
4. **Review findings** — user filters findings (severity = high, tool = semgrep), searches by file name, opens recommendation, marks one finding as *false positive*.
5. **Edit / delete project** — user edits name; deletes project (scans and findings are removed by cascade).
6. **Administer** — admin opens panel → searches user → changes role / deactivates → deactivated user can no longer log in.
7. **Access control** — user tries to open another user's project → 404; user calls admin API → 403.

## 8. Scanners and what they detect

| Tool | Purpose | Runs as |
|---|---|---|
| Semgrep (custom ruleset `scanners/semgrep-rules/ai-security.yml`) | AI-specific code patterns (prompt injection, eval of LLM output, unsafe model loading, dangerous agent tools) | `returntocorp/semgrep` container |
| Gitleaks | Hard-coded secrets / API keys (OpenAI, Anthropic, HuggingFace, AWS, generic) | `ghcr.io/gitleaks/gitleaks` container |
| Bandit | General Python security issues | local image `aisec-bandit` built from `scanners/bandit/Dockerfile` |

Planned custom AI rules (final list fixed in Stage 5):

| Code | Rule | Category |
|---|---|---|
| AI001 | LLM client created with hard-coded `api_key="..."` | secrets |
| AI002 | User/request input inserted into prompt via f-string/concat/format | prompt_injection |
| AI003 | `eval`/`exec` on LLM response | unsafe_code_exec |
| AI004 | `os.system`/`subprocess` with LLM response | unsafe_code_exec |
| AI005 | `pickle.load(s)` / `torch.load` without `weights_only=True` | unsafe_deserialization |
| AI006 | `trust_remote_code=True` when loading models | supply_chain |
| AI007 | LangChain dangerous tools (`allow_dangerous_code=True`, `PythonREPLTool`) | unsafe_code_exec |
| AI008 | `yaml.load` without SafeLoader on model/config files | unsafe_deserialization |

## 9. Out of scope (explicitly)

Scanning live/running apps, dynamic analysis, LLM-based analysis, Git URL import, real-time websockets, email verification/password reset, production cloud deployment, CI/CD, languages other than Python for AI rules (secrets scanning works for any language).
