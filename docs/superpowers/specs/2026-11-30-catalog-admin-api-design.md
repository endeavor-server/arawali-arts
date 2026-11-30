# Catalog Admin Console & Agent API — Design

**Date:** 2026-11-30
**Status:** Approved to implement by the user's instruction to research, plan, and execute properly.
**Production:** https://arawali.endeavoracademy.us

## Intent

Give Arawali Arts staff a secure on-site console to add, edit, remove, restore, upload imagery for, and rebuild products, and give AI models a documented, scoped API for the same catalog operations. Changes must flow into the existing static website without replacing its design or Oracle/Docker deployment model.

## Research findings

Reviewed current established options and agent/API guidance:

- [Strapi](https://github.com/strapi/strapi): mature MIT headless CMS with a React admin and REST/GraphQL APIs, but introduces a separate CMS/schema/database.
- [Directus](https://github.com/directus/directus): strong Studio, REST/GraphQL, MCP, and policy controls, but its current source-available license and Core limits are a poor fit for this small export site.
- [FastAPI](https://github.com/fastapi/fastapi): typed validation, automatic OpenAPI, dependency-based auth, and a small operational footprint.
- Admin starters such as [react-fastapi-admin](https://github.com/ZyphrZero/react-fastapi-admin) and [fastapi-react-admin](https://github.com/yilecoding/fastapi-react-admin) validate the FastAPI + SQLite + audit-log pattern, but a full starter would add unnecessary UI and infrastructure.
- [OWASP API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x11-t10/) and the [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) require endpoint-level authorization, scoped credentials, rate limiting, request-size limits, audit logs, and no secrets in URLs.
- Agent-friendly guidance from the [Agent-Friendly HTTP API Profile draft](https://datatracker.ietf.org/doc/html/draft-gaikwad-agent-friendly-http-api-profile-01) and [MCP tool-design guidance](https://harut8.github.io/system-design/ai-rag/31-mcp-tool-design-best-practices/) favors strict OpenAPI schemas, dry runs, batch results, version conflicts, and idempotency keys.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Adopt Strapi or Directus | Strong general CMS, but duplicates the catalog and changes deployment/licensing | Reject |
| Generic FastAPI admin starter | Fast CRUD, but brings a large auth/UI stack that does not match the brand or build | Reject; borrow patterns only |
| Purpose-built FastAPI + SQLite + staged Node publication + branded vanilla console | Small, auditable, preserves the static site, supports safe AI writes | **Selected** |

## Architecture

1. **Modular catalog service:** `server/catalog_config.py`, `catalog_store.py`, `catalog_security.py`, `catalog_publish.py`, and `catalog_api.py`.
2. **Runtime store:** SQLite at `/data/catalog.db`, seeded once from the repository's `website/products_500.json`.
3. **Runtime site:** `/data/site/website` is the published static site. The Git checkout is a read-only seed/code source, not the live mutable catalog.
4. **Staged publication:** each build creates a versioned release directory under `/data/site/releases`, runs the existing Node builder there, validates outputs, then atomically replaces the `/data/site/current` symlink. Nginx serves `current/website`; a failed build leaves the live symlink/site untouched.
5. **Admin console:** `admin/index.html`, `admin/app.js`, and `admin/styles.css`, served at `/admin/`.
6. **API routing:** Nginx sends `/api/admin/*` and `/api/v1/*` to `catalog-api:8081`; lead/analytics routes remain on `lead-api:8080`.
7. **Media:** authenticated uploads are stored under `/data/site/assets/uploads` and `/data/site/assets/webp/uploads`, exposed by read-only Nginx overlays. The service never writes to the Git checkout.
8. **Taxonomy and URL stability:** SQLite category registry plus `website/catalog_manifest.json` preserve immutable product slugs, legacy aliases, category identity, and deleted-product tombstones.

## Goals

- Staff can log in, search/filter products, create, edit, soft-delete, restore, upload imagery, export data, and rebuild the site.
- AI clients can discover OpenAPI and `llms.txt`, then use scoped API keys for read/write/upload/rebuild/audit operations.
- Writes are validated, auditable, version-checked, rate-limited, idempotent, and protected against stored XSS/CSV injection.
- Deleted products disappear from active listings but remain recoverable; old URLs never remap to a different SKU.
- Deployment remains Docker Compose on Oracle with least-privilege mounts and persistent runtime data.
- The console is responsive, keyboard accessible, and visually consistent with Arawali Arts.

## Non-goals

- Replacing the static website with a dynamic CMS.
- Auto-rebuilding the 144-page flipbook or offline PDF on every mutation; they remain explicit snapshot artifacts.
- Multi-organization roles, SSO, billing, or a full MCP server in v1.
- Managing the 19 hardcoded Naturehood records in `website/app.js`; they remain a separate legacy dataset in v1.

## Constraints

- Python 3.12+, FastAPI, Uvicorn, Pydantic v2, Pillow.
- Node.js is available in the catalog image for the existing builder.
- One Uvicorn worker; SQLite WAL and busy timeouts are enabled.
- The canonical product schema has **15 fields**, including `Description`.
- No secrets in Git, URLs, logs, browser storage, or API responses after key creation.
- Product SKUs and generated URL slugs are immutable after creation.
- Existing lead and analytics endpoints must not regress.
- `/data` is the authoritative runtime state and backup boundary; Git contains code plus the initial seed snapshot.

## Data model

### `products`

- `sku TEXT PRIMARY KEY`
- `slug TEXT NOT NULL UNIQUE`
- `data_json TEXT NOT NULL` — canonical 15-field object
- `status TEXT NOT NULL CHECK(status IN ('active','deleted'))`
- `version INTEGER NOT NULL DEFAULT 1`
- `created_at TEXT NOT NULL`
- `updated_at TEXT NOT NULL`
- `deleted_at TEXT`

### `categories`

- `no INTEGER PRIMARY KEY`
- `title TEXT NOT NULL`
- `department TEXT NOT NULL`
- `division_id TEXT NOT NULL`
- `created_at TEXT NOT NULL`
- A category number cannot be reused with a different title or department.

### `product_aliases`

- `alias TEXT PRIMARY KEY`
- `sku TEXT NOT NULL`
- `kind TEXT NOT NULL CHECK(kind IN ('legacy','canonical','positional'))`

### `sessions`

- `token_hash TEXT PRIMARY KEY`
- `csrf_token TEXT NOT NULL`
- `auth_version TEXT NOT NULL`
- `expires_at INTEGER NOT NULL`
- `created_at TEXT NOT NULL`

### `api_keys`

- `id TEXT PRIMARY KEY`
- `name TEXT NOT NULL`
- `prefix TEXT NOT NULL`
- `secret_hash TEXT NOT NULL`
- `scopes_json TEXT NOT NULL`
- `expires_at INTEGER`
- `last_used_at TEXT`
- `revoked_at TEXT`
- `created_at TEXT NOT NULL`

### `audit_log`

- `id INTEGER PRIMARY KEY AUTOINCREMENT`
- `at TEXT NOT NULL`
- `actor TEXT NOT NULL`
- `action TEXT NOT NULL`
- `entity TEXT NOT NULL`
- `entity_id TEXT`
- `detail_json TEXT NOT NULL`
- `request_id TEXT NOT NULL`

### `builds`

- `id INTEGER PRIMARY KEY AUTOINCREMENT`
- `at TEXT NOT NULL`
- `status TEXT NOT NULL`
- `trigger TEXT NOT NULL`
- `actor TEXT NOT NULL`
- `output TEXT NOT NULL`
- `duration_ms INTEGER NOT NULL`

### `idempotency`

- `actor TEXT NOT NULL`
- `key TEXT NOT NULL`
- `payload_hash TEXT NOT NULL`
- `state TEXT NOT NULL CHECK(state IN ('in_progress','complete'))`
- `status INTEGER`
- `response_json TEXT`
- `created_at INTEGER NOT NULL`
- Primary key: `(actor, key)`

## Product and taxonomy validation

- Exactly the 15 canonical fields are accepted; unknown fields are rejected.
- `SKU`: uppercase, `^[A-Z0-9][A-Z0-9-]{2,31}$`, unique, immutable.
- `Product_Name`: 3–160 characters.
- `Category`: `^Cat \d{2}: .+`, maximum 160 characters; number/title/department must match the category registry.
- `Department`: one of `furniture`, `kitchen`, `decor`, `lifestyle`.
- `CBM`: positive decimal no greater than 100.
- `MOQ`: string containing a positive integer.
- `FOB_Mundra_USD` and `Western_Retail_USD`: numerically parseable USD range strings.
- `LeadTime`: non-empty, maximum 100 characters.
- `Image`: safe relative path under `../assets/` or `../assets/uploads/` with `.jpg`, `.jpeg`, `.png`, or `.webp`.
- All text fields have explicit length limits.
- Existing category assignments are preserved; a new category number may be registered only if unused.

## Output safety

- `tools/build.js` uses context-safe HTML escaping, script-safe JSON serialization (`<`, `>`, `&`, U+2028/U+2029 escaped), and CSV formula neutralization for cells beginning with `=`, `+`, `-`, `@`, tab, or carriage return.
- `website/app.js` and `website/catalog.html` escape every catalog-derived value before HTML interpolation and prefer `textContent`/DOM APIs.
- The admin console never inserts catalog data with `innerHTML`; it uses `textContent` and safe element creation.
- Uploaded images are reopened, verified, orientation-normalized, metadata-stripped, resized, pixel-limited, and written with content-hashed filenames.

## Admin authentication and authorization

- `ARAWALI_ADMIN_PASSWORD` is required and must not default to a known value. The lead API token is not reused.
- Startup fails closed if the dedicated password is missing.
- Login is rate-limited by trusted client IP and returns a random session token in an HttpOnly, SameSite=Strict cookie; `Secure` is enabled from the configured HTTPS public origin.
- A CSRF token is returned at login and by `GET /api/admin/me`, and is required on cookie-authenticated mutations. Refresh therefore recovers CSRF state without forcing re-login.
- Sessions expire after 12 hours and are invalidated when the configured password changes.
- All `/api/admin/*` endpoints require a valid session.
- API keys cannot create or revoke API keys.

## AI API

Base path: `/api/v1`

| Method | Path | Scope | Purpose |
|---|---|---|---|
| GET | `/openapi.json` | Public | Machine-readable contract |
| GET | `/llms.txt` | Public | Agent operating guide |
| GET | `/schema` | `products:read` | Product JSON Schema and allowed values |
| GET/POST | `/categories` | `products:read` / `products:write` | List or register presentation categories |
| GET | `/products` | `products:read` | Search/filter/paginate active products |
| GET | `/products/{sku}` | `products:read` | Read one active product |
| GET | `/products/{sku}?include_deleted=true` | `products:read_deleted` | Read active or deleted product |
| POST | `/products` | `products:write` | Create a product |
| PUT | `/products/{sku}` | `products:write` | Idempotent upsert with version check |
| PATCH | `/products/{sku}` | `products:write` | Partial update with version check |
| DELETE | `/products/{sku}` | `products:write` | Soft delete |
| POST | `/products/{sku}/restore` | `products:write` | Restore a deleted product |
| POST | `/uploads` | `products:write` | Upload and derive product imagery |
| POST | `/batch` | `products:write` | Atomic validated batch with dry-run |
| POST | `/rebuild` | `site:rebuild` | Rebuild the static site |
| GET | `/builds` | `site:rebuild` | Recent build history |
| GET | `/audit` | `audit:read` | Recent audit entries |
| GET | `/export` | `products:read` | Download canonical JSON and manifest |

Safety rules:

- API keys use `Authorization: Bearer <key>`; keys are stored hashed and shown once.
- Scopes are enforced per endpoint.
- Writes accept `Idempotency-Key`; same key/payload replays the first settled result for 24 hours, different payload returns 409, and an in-progress duplicate returns 409.
- Updates require `If-Match: "<version>"` or `expected_version`; stale writes return 409. Responses include `ETag: "<version>"`.
- `POST /batch` validates every item first, applies all or none, and returns ordered per-item results. `dry_run: true` writes nothing.
- Read endpoints paginate with a maximum limit of 200.
- Login, API-key, upload, and rebuild endpoints are rate-limited.

## Admin endpoint contract

- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`
- `GET /api/admin/stats`
- `GET/POST /api/admin/categories`
- `GET /api/admin/products`, `POST /api/admin/products`
- `PATCH /api/admin/products/{sku}`, `DELETE /api/admin/products/{sku}`, `POST /api/admin/products/{sku}/restore`
- `POST /api/admin/uploads`
- `GET /api/admin/export`
- `GET/POST /api/admin/keys`, `DELETE /api/admin/keys/{id}`
- `GET /api/admin/builds`, `POST /api/admin/rebuild`
- `GET /api/admin/audit`

Cookie `Path=/`; logout clears the cookie and deletes the session. The SPA keeps CSRF only in memory and re-authenticates after refresh if the session is gone.

## Admin console

- Branded login screen using existing ink, paper, and brass.
- Dashboard with active/deleted counts, last build, export, and quick actions.
- Product table with search, department, category, status, pagination, edit, delete, and restore.
- Accessible product drawer with all canonical fields, validation summary, image upload, preview, and version display.
- API-key panel with name, scopes, expiry, one-time secret display, and revoke.
- Build panel with status/history and audit panel with recent mutations.
- Responsive at 320px, 768px, 1024px, and 1440px; visible focus, labels, keyboard operation, and reduced-motion support.

## Stable URLs and taxonomy

- Each product receives an immutable slug on first seed/create. Renaming a product does not change its canonical URL.
- Existing positional and SKU aliases are captured at seed and never reassigned.
- Deleted products retain redirect/tombstone aliases pointing to the collections page with a `removed=<sku>` notice.
- `catalog_manifest.json` carries product slugs, aliases, deleted entries, and category registry data—including the eight presentation divisions—into the builder.
- The builder regenerates product pages, category pages, collection cards, `catalog.html` division/category configuration, metadata, CSV, sitemap, and robots from the runtime catalog.
- Category numbers are unique and cannot silently change title, department, or presentation division.

## Build, cache, and failure behavior

- Mutations commit to SQLite; every startup and rebuild re-exports JSON/manifest from SQLite into a fresh release before building, so a failed earlier export is reconciled.
- Builds run under a process-wide lock with a 10-second acquisition bound and 120-second execution timeout; lock contention returns a retryable 409.
- Staged output is validated before an atomic `current` symlink swap; failure leaves the previous live release intact.
- If a post-mutation build fails, the API returns a settled result with `build.status="failed"`; the product remains saved and `/rebuild` can retry.
- Nginx allows 180 seconds for catalog API calls, uses Cloudflare-aware forwarded protocol/client IP values, serves HTML and catalog JS as `no-cache`, and keeps content-hashed media immutable.
- Admin and API responses are `no-store`; `/admin/` is `noindex`.

## Deployment and persistence

- Add `server/requirements.txt`, `server/requirements-dev.txt`, and `server/Dockerfile.catalog`.
- Add `catalog-api` to Compose with read-only repository mounts for `server`, `tools`, `website`, and `assets`, plus `/data` read-write.
- Nginx mounts `/data/site` read-only and serves `current/website` over the repository's `website` path, with read-only upload overlays under `current/assets/uploads` and `current/assets/webp/uploads`.
- `catalog-api` has a health check; `web` depends on it being healthy.
- Uploads and generated files live under `/data`, never in the Git checkout.
- Backup uses SQLite's backup API plus the runtime media/site directories; restore is documented and tested.

## Verification

- Automated tests cover auth, CSRF, scopes, CRUD, category conflicts, version conflicts, soft delete/restore, stable aliases, batch dry-run/rollback, idempotency, uploads, XSS/CSV neutralization, staged build failure, export, and backup/restore.
- Run backend tests, `python -m compileall server`, `node tools/build.js`, and `node tools/check-links.js`.
- Browser-test login, product create/edit/delete/restore, upload, API-key creation, export, and rebuild at desktop/mobile widths.
- Verify unauthenticated writes are rejected, deleted reads require the extra scope, secrets appear only once, existing lead/analytics routes still work, and failed builds do not alter live output.

## Rollout

1. Implement and test locally against a temporary runtime directory.
2. Commit and push the feature branch, then merge to `main`.
3. Deploy on Oracle; request the dedicated admin password through OpenBot's secure key flow and store it in the Vault.
4. Seed SQLite/runtime site from the current 500-product JSON on first start.
5. Verify live admin, OpenAPI, authenticated reads/writes, media, rebuild, and existing site pages.
6. Report URLs and safety controls without exposing credentials.
