# API

Base URL (local): `http://localhost:4000/api` · Format: JSON (UTF-8) · Auth: `Authorization: Bearer <JWT>`
Interactive docs (after Stage 8): `http://localhost:4000/api/docs` (Swagger UI, source `backend/src/docs/openapi.yaml`).

## 1. Conventions

### 1.1 Response envelope

Single object:
```json
{ "data": { "...": "..." } }
```
List:
```json
{ "data": [ ], "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
```
Error (every error, from central `errorHandler`):
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [ { "field": "email", "message": "Email must be valid" } ]
  }
}
```
`details` only for validation errors. 500 errors always return `"message": "Internal server error"` (no stack trace).

### 1.2 Status and error codes

| HTTP | `error.code` | When |
|---|---|---|
| 200 | — | OK (GET, PUT, PATCH) |
| 201 | — | Created (POST register, project) |
| 202 | — | Accepted (scan queued, runs asynchronously) |
| 204 | — | Deleted / logged out (no body) |
| 400 | `VALIDATION_ERROR` | Invalid body / query / params |
| 400 | `BAD_REQUEST` | Malformed JSON, missing file |
| 401 | `UNAUTHORIZED` | Missing/invalid/expired token, wrong credentials |
| 403 | `FORBIDDEN` | Role not allowed |
| 403 | `ACCOUNT_DISABLED` | Login by inactive user |
| 404 | `NOT_FOUND` | Unknown route, or resource does not exist **or belongs to another user** |
| 409 | `CONFLICT` | Email taken, duplicate project name, admin self-modification |
| 409 | `SCAN_IN_PROGRESS` | New scan while one is queued/running for the project; deleting a running scan |
| 503 | — | `/health` when the database is unreachable |
| 413 | `PAYLOAD_TOO_LARGE` | Upload > 20 MB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Not a valid .zip |
| 429 | `TOO_MANY_REQUESTS` | Rate limit on auth endpoints |
| 500 | `INTERNAL_ERROR` | Unexpected error |

### 1.3 Pagination, sorting

Query params on list endpoints: `page` (int ≥ 1, default 1), `limit` (1–50, default 10), `sort` (whitelisted field), `order` (`asc` | `desc`, default `desc`). Invalid values → 400.

### 1.4 Resource shapes

**User**
```json
{ "id": 2, "name": "Test User", "email": "user@aisec.local", "role": "user", "isActive": true, "createdAt": "2026-12-07T10:00:00.000Z" }
```
**Project**
```json
{ "id": 1, "userId": 2, "name": "Chatbot API", "description": "FastAPI + OpenAI bot",
  "createdAt": "...", "updatedAt": "...", "scanCount": 2,
  "lastScan": { "id": 5, "status": "completed", "totalFindings": 12, "createdAt": "..." } }
```
(`scanCount`, `lastScan` included in list and detail; `lastScan` may be `null`.)

**Scan**
```json
{ "id": 5, "projectId": 1, "status": "completed", "originalFilename": "app.zip", "fileSize": 48213,
  "totalFindings": 12, "criticalCount": 2, "highCount": 4, "mediumCount": 3, "lowCount": 3, "infoCount": 0,
  "errorMessage": null, "startedAt": "...", "finishedAt": "...", "createdAt": "..." }
```
**Finding**
```json
{ "id": 77, "scanId": 5, "tool": "semgrep", "ruleCode": "AI003", "title": "LLM output passed to eval()",
  "severity": "critical", "category": "unsafe_code_exec", "filePath": "app/agent.py", "line": 42,
  "snippet": "eval(response.choices[0].message.content)", "recommendation": "Never execute model output...",
  "status": "open", "createdAt": "...", "updatedAt": "..." }
```

## 2. Endpoints

Legend — Auth: `—` public, `U` any logged-in active user, `A` admin only. Ownership: user may only access own projects/scans/findings (others → 404).

### 2.1 Health

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/health` | — | `200 { "data": { "status": "ok", "db": "up" } }` · DB unreachable → `503 { "data": { "status": "degraded", "db": "down" } }` |

### 2.2 Auth

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | — | `{ name, email, password }` | `201 { data: { user, token } }` | 400, 409, 429 |
| POST | `/auth/login` | — | `{ email, password }` | `200 { data: { user, token } }` | 400, 401, 403 `ACCOUNT_DISABLED`, 429 |
| POST | `/auth/logout` | U | — | `204` | 401 |
| GET | `/auth/me` | U | — | `200 { data: user }` | 401 |

Validation:
- `name`: required, trimmed, 2–100 chars.
- `email`: required, valid email, ≤ 255, normalized to lowercase.
- `password` (register): 8–72 chars, ≥ 1 letter and ≥ 1 digit.
- Login with unknown email or wrong password → same `401 "Invalid email or password"` (no user enumeration).
- Registration always creates role `user` (role in body is ignored).
- Logout: JWT is stateless; server returns 204 and the client deletes the token (see DECISIONS D4).

Token: HS256, payload `{ sub: userId, role }`, expires `JWT_EXPIRES_IN` (8h). `authenticate` also reloads the user and rejects inactive/deleted users (401).

### 2.3 Projects (main CRUD entity)

| Method | Path | Auth | Body / Query | Success | Errors |
|---|---|---|---|---|---|
| GET | `/projects` | U | `search`, `page`, `limit`, `sort` ∈ {`createdAt`,`name`,`updatedAt`}, `order` | `200 { data: Project[], meta }` | 400, 401 |
| POST | `/projects` | U | `{ name, description? }` | `201 { data: Project }` | 400, 401, 409 |
| GET | `/projects/:id` | U | — | `200 { data: Project }` | 401, 404 |
| PUT | `/projects/:id` | U | `{ name, description? }` | `200 { data: Project }` | 400, 401, 404, 409 |
| DELETE | `/projects/:id` | U | — | `204` | 401, 404, 409 `SCAN_IN_PROGRESS` |

Validation: `name` 3–100 chars trimmed, unique per user; `description` optional ≤ 1000 chars; `:id` positive int. `search` matches project name (case-insensitive, `LIKE %search%`, max 100 chars).

### 2.4 Scans

| Method | Path | Auth | Body / Query | Success | Errors |
|---|---|---|---|---|---|
| POST | `/projects/:projectId/scans` | U | `multipart/form-data`, field **`archive`** (.zip ≤ 20 MB) | `202 { data: Scan }` (status `queued`) | 400 (no file), 401, 404, 409 `SCAN_IN_PROGRESS`, 413, 415 |
| GET | `/projects/:projectId/scans` | U | `page`, `limit`, `status`, `sort` ∈ {`createdAt`,`totalFindings`}, `order` | `200 { data: Scan[], meta }` | 400, 401, 404 |
| GET | `/scans/:id` | U | — | `200 { data: Scan & { project: { id, name } } }` | 401, 404 |
| DELETE | `/scans/:id` | U | — | `204` | 401, 404, 409 `SCAN_IN_PROGRESS` |

Frontend polls `GET /scans/:id` every 3 s while status is `queued` or `running`.

### 2.5 Findings

| Method | Path | Auth | Body / Query | Success | Errors |
|---|---|---|---|---|---|
| GET | `/scans/:scanId/findings` | U | `severity`, `tool`, `category`, `status` (each optional, enum), `search` (title / file path / rule code), `page`, `limit`, `sort` ∈ {`severity`,`filePath`,`tool`,`createdAt`}, `order` | `200 { data: Finding[], meta }` | 400, 401, 404 |
| PATCH | `/findings/:id` | U | `{ status: "open" \| "resolved" \| "false_positive" }` | `200 { data: Finding }` | 400, 401, 404 |

Sorting by `severity` uses order critical > high > medium > low > info.

### 2.6 Admin (role `admin`)

| Method | Path | Body / Query | Success | Errors |
|---|---|---|---|---|
| GET | `/admin/stats` | — | `200 { data: { users, activeUsers, projects, scans, scansByStatus: {queued,running,completed,failed}, findingsBySeverity: {critical,high,medium,low,info} } }` | 401, 403 |
| GET | `/admin/users` | `search` (name/email), `role`, `isActive`, `page`, `limit`, `sort` ∈ {`createdAt`,`name`,`email`}, `order` | `200 { data: (User & {projectCount})[], meta }` | 400, 401, 403 |
| PATCH | `/admin/users/:id` | `{ role?, isActive? }` (at least one) | `200 { data: User }` | 400, 401, 403, 404, 409 (admin cannot change own role/status) |
| DELETE | `/admin/users/:id` | — | `204` | 401, 403, 404, 409 (cannot delete self) |
| GET | `/admin/scans` | `status`, `page`, `limit`, `order` | `200 { data: (Scan & { project: {id,name}, owner: {id,name,email} })[], meta }` | 400, 401, 403 |

## 3. Frontend routes (for reference)

| Path | Page | Access |
|---|---|---|
| `/login` | LoginPage | guest |
| `/register` | RegisterPage | guest |
| `/` → `/projects` | ProjectsPage (list, search, sort, pagination) | U |
| `/projects/new` | ProjectFormPage (create) | U |
| `/projects/:id` | ProjectDetailPage (info, upload, scans list) | U |
| `/projects/:id/edit` | ProjectFormPage (edit) | U |
| `/scans/:id` | ScanDetailPage (summary, findings filters/table) | U |
| `/admin/users` | AdminUsersPage | A |
| `/admin/scans` | AdminScansPage (+ stats) | A |
| `/admin` | → `/admin/users` | A |
| `*` | NotFoundPage | all |
