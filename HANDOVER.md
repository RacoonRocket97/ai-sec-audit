# HANDOVER — for any AI assistant or developer continuing this project

## 1. What this is
**AISec Audit** — a full-stack web app (university Full Stack Development endterm, solo, Narxoz University). Users upload a Python AI/LLM project as a `.zip`; the backend safely extracts it and runs open-source static scanners (Semgrep with a custom AI ruleset, Gitleaks, Bandit) in isolated Docker containers, then stores normalized findings in MySQL and shows them with filtering. Roles: `user`, `admin`.

Stack: React 18 + Vite · Node.js + Express 4 · Sequelize 6 · MySQL 8.4 (Docker) · Jest/Supertest · Playwright. Dev OS: **Windows + PowerShell + VS Code + Docker Desktop**.

Goal: pass the course rubric (≥ 70/100) with a system the student can explain and demo live. **Rubric > extra features.**

## 2. The repository is the source of truth
Read in this order:
1. `HANDOVER.md` (this file) — current status + rules
2. `docs/PROGRESS.md` — exactly which tasks are done / delivered / pending
3. `docs/DEVELOPMENT_PLAN.md` — what each stage contains, tests, completion criteria
4. `docs/REQUIREMENTS.md` — rubric and feature mapping
5. `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md` — **contracts; do not change silently**
6. `docs/DECISIONS.md` — why things are the way they are

Then inspect the code: `git log --oneline`, `git status`, and the folders listed in ARCHITECTURE.md §3 that exist so far.

## 3. Current status
- **Last completed (confirmed) stage:** Stage 0 (docs pushed to GitHub)
- **Delivered, awaiting user test:** Stages 1–8 — full project delivered as one package with per-stage commits (2026-12-08). All 127 backend tests and 9 E2E tests pass in the development environment; real Docker scanning on the Windows PC not yet confirmed by the user.
- **Next action:** user runs README §12 (setup) and §15 (tests), uploads the sample in the UI (expected: 27 findings). When confirmed → mark Stages 1–8 `[x]` and start Stage 9 (defense pack).
- **Known issues:** none. Note: backend tests require MySQL running (`docker compose up -d`).
- **Environment verified on dev PC (2026-12-07):** Docker Desktop works (`hello-world` OK), `returntocorp/semgrep` image pulled, Semgrep 1.187.0. Git, Node.js LTS, VS Code installed via winget.
- **Deadline:** defense ≈ Wed 2026-12-09; Canvas upload one day before the exam.

## 4. Working rules (agreed with the student)
- Deliver code **per stage**: complete files, exact relative paths, each marked **NEW** or **MODIFIED**. Small fixes inline in chat. The student finds merging partial zips hard — prefer sending a **complete project folder** for bigger changes (D57).
- After each stage give: PowerShell commands to run, expected output, manual UI checks, suggested commit message.
- Never mark a task `[x]` until the student confirms it works. Use `[~]` for delivered-not-tested.
- After every confirmed milestone, update `docs/PROGRESS.md` (checkboxes, current stage, change log) and section 3 of this file.
- Do not change DB schema, API contract or architecture without adding a `DECISIONS.md` entry and updating the affected doc in the same delivery.
- Keep code simple, layered (routes → controllers → services → models), commented where the "why" isn't obvious. The student must be able to explain every file at the defense.
- Security musts: never execute uploaded code; safe ZIP extraction; scanners in Docker with `--network none`, read-only mount, resource limits, timeout; upload limits; backend access control on every private route; no secrets in Git.
- Commands must be Windows PowerShell compatible (use `;` not `&&` in older PowerShell, `curl.exe` or browser for HTTP checks).

## 5. How to verify the project quickly
(Full commands: README sections 12 and 15.)
```powershell
docker compose up -d
cd backend; npm install; npm run db:reset; npm run dev
# new terminal
cd frontend; npm install; npm run dev
# open http://localhost:5173  — login user@aisec.local / User1234!
cd backend; npm test
```

## 6. Message template to start a new AI session
> I'm continuing a university full-stack project. The repo is the single source of truth. Please read `HANDOVER.md`, then `docs/PROGRESS.md` and `docs/DEVELOPMENT_PLAN.md`, then the contracts in `docs/`. Follow the working rules in HANDOVER §4. Here are the files you need: [paste or attach]. Continue from the "Next action" in HANDOVER §3.
