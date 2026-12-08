# DATABASE

DBMS: **MySQL 8.4** (Docker, `docker-compose.yml`), engine InnoDB, charset `utf8mb4`.
Access layer: **Sequelize 6** (`underscored: true` → snake_case columns, camelCase in JS).
Databases: `aisec_dev` (development), `aisec_test` (automated tests). Created by `docker/mysql/init.sql`.

## 1. ER diagram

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
    datetime created_at
    datetime updated_at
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
    datetime created_at
    datetime updated_at
  }
```

Relationships:
- `users 1 — N projects` (a user owns many projects). FK `projects.user_id → users.id`, **ON DELETE CASCADE**.
- `projects 1 — N scans`. FK `scans.project_id → projects.id`, **ON DELETE CASCADE**.
- `scans 1 — N findings`. FK `findings.scan_id → scans.id`, **ON DELETE CASCADE**.

Deleting a user removes their projects, scans and findings.

## 2. Tables

### 2.1 `users`

| Column | Type | Null | Default | Constraints / notes |
|---|---|---|---|---|
| id | INT UNSIGNED | NO | auto | PK, AUTO_INCREMENT |
| name | VARCHAR(100) | NO | | 2–100 chars |
| email | VARCHAR(255) | NO | | **UNIQUE** (`uq_users_email`), stored lowercase |
| password_hash | VARCHAR(255) | NO | | bcrypt hash, never returned by API |
| role | ENUM('user','admin') | NO | 'user' | |
| is_active | BOOLEAN | NO | TRUE | inactive users cannot log in |
| created_at | DATETIME | NO | now | |
| updated_at | DATETIME | NO | now | |

Indexes: `uq_users_email (email)`, `idx_users_role (role)`.

### 2.2 `projects`

| Column | Type | Null | Default | Constraints / notes |
|---|---|---|---|---|
| id | INT UNSIGNED | NO | auto | PK |
| user_id | INT UNSIGNED | NO | | FK → users.id CASCADE |
| name | VARCHAR(100) | NO | | 3–100 chars |
| description | TEXT | YES | NULL | ≤ 1000 chars (validated) |
| created_at | DATETIME | NO | now | |
| updated_at | DATETIME | NO | now | |

Indexes: `uq_projects_user_name (user_id, name)` UNIQUE (a user cannot have two projects with the same name), `idx_projects_user_created (user_id, created_at)`.

### 2.3 `scans`

| Column | Type | Null | Default | Constraints / notes |
|---|---|---|---|---|
| id | INT UNSIGNED | NO | auto | PK |
| project_id | INT UNSIGNED | NO | | FK → projects.id CASCADE |
| status | ENUM('queued','running','completed','failed') | NO | 'queued' | |
| original_filename | VARCHAR(255) | NO | | name of uploaded zip (display only) |
| file_size | INT UNSIGNED | NO | | bytes |
| total_findings | INT UNSIGNED | NO | 0 | |
| critical_count | INT UNSIGNED | NO | 0 | |
| high_count | INT UNSIGNED | NO | 0 | |
| medium_count | INT UNSIGNED | NO | 0 | |
| low_count | INT UNSIGNED | NO | 0 | |
| info_count | INT UNSIGNED | NO | 0 | |
| error_message | TEXT | YES | NULL | failure reason or partial-failure note |
| started_at | DATETIME | YES | NULL | |
| finished_at | DATETIME | YES | NULL | |
| created_at | DATETIME | NO | now | |
| updated_at | DATETIME | NO | now | |

Indexes: `idx_scans_project_created (project_id, created_at)`, `idx_scans_status (status)`.

Counts are denormalized summary fields written once when the scan finishes (fast list pages).

### 2.4 `findings`

| Column | Type | Null | Default | Constraints / notes |
|---|---|---|---|---|
| id | INT UNSIGNED | NO | auto | PK |
| scan_id | INT UNSIGNED | NO | | FK → scans.id CASCADE |
| tool | ENUM('semgrep','gitleaks','bandit') | NO | | which scanner |
| rule_code | VARCHAR(150) | NO | | e.g. `AI003`, `B301`, `openai-api-key` |
| title | VARCHAR(255) | NO | | short message |
| severity | ENUM('critical','high','medium','low','info') | NO | | normalized |
| category | ENUM('secrets','prompt_injection','unsafe_code_exec','unsafe_deserialization','supply_chain','insecure_config','other') | NO | 'other' | |
| file_path | VARCHAR(500) | NO | | path relative to project root |
| line | INT UNSIGNED | YES | NULL | |
| snippet | TEXT | YES | NULL | ≤ 500 chars, secrets redacted |
| recommendation | TEXT | YES | NULL | how to fix |
| status | ENUM('open','resolved','false_positive') | NO | 'open' | user triage (Update operation) |
| created_at | DATETIME | NO | now | |
| updated_at | DATETIME | NO | now | |

Indexes: `idx_findings_scan_severity (scan_id, severity)`, `idx_findings_scan_tool (scan_id, tool)`, `idx_findings_scan_status (scan_id, status)`.

## 3. Severity normalization

| Tool | Tool value | Stored severity |
|---|---|---|
| Semgrep | `metadata.severity` in our rules (critical/high/medium/low) | same |
| Semgrep | ERROR / WARNING / INFO (fallback) | high / medium / low |
| Gitleaks | any leak | critical |
| Bandit | HIGH / MEDIUM / LOW | high / medium / low |

Category: Semgrep rules carry `metadata.category`; Gitleaks → `secrets`; Bandit → mapped by test id (B301/B403 pickle → `unsafe_deserialization`, B102/B307 exec/eval → `unsafe_code_exec`, B105–B107 hard-coded password → `secrets`, B506 yaml → `unsafe_deserialization`, B201/B501 etc. → `insecure_config`, others → `other`).

## 4. Migrations (Sequelize CLI, in order)

| File | Creates |
|---|---|
| `20261207000001-create-users.js` | `users` + indexes |
| `20261207000002-create-projects.js` | `projects` + FK + indexes |
| `20261207000003-create-scans.js` | `scans` + FK + indexes |
| `20261207000004-create-findings.js` | `findings` + FK + indexes |

Commands (from `backend/`): `npm run db:migrate`, `npm run db:migrate:undo:all`, `npm run db:seed`, `npm run db:reset` (undo all → migrate → seed).

## 5. Seed data (fake, for demo and evaluation)

| Seeder | Content |
|---|---|
| `…-demo-users.js` | `admin@aisec.local` / `Admin123!` (admin); `user@aisec.local` / `User1234!` (user); `demo@aisec.local` / `Demo1234!` (user, inactive) |
| `…-demo-projects.js` | 3 projects for user@aisec.local ("Chatbot API", "RAG Assistant", "Image Classifier"), 1 for admin |
| `…-demo-scans.js` | 1 completed scan for "Chatbot API" with ~12 realistic findings across all tools/severities; 1 failed scan example |

The seeded completed scan guarantees the findings page can be demonstrated even if Docker is unavailable during the defense.

## 6. Credentials

DB credentials come only from environment variables (`backend/.env`, root `.env` for docker-compose). `.env` files are in `.gitignore`; only `.env.example` is committed.
