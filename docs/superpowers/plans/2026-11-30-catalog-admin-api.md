# Catalog Admin Console & Agent API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a secure branded admin console and scoped, agent-ready REST API for managing the Arawali Arts product catalog and atomically rebuilding the existing static site.

**Architecture:** A modular FastAPI service owns SQLite and a persistent runtime site under `/data`. It validates/audits mutations, writes a stable URL/category manifest, stages the existing Node builder, and atomically publishes the result. Nginx routes `/admin/`, `/api/admin/*`, and `/api/v1/*`; a vanilla console uses HttpOnly sessions plus CSRF protection.

**Tech Stack:** Python 3.12, FastAPI, Pydantic v2, SQLite, Pillow, Uvicorn, Node.js, Docker Compose, Nginx, vanilla JavaScript.

**Spec:** `docs/superpowers/specs/2026-11-30-catalog-admin-api-design.md`

## Global Constraints

- Python 3.12+, FastAPI, Uvicorn, Pydantic v2, Pillow.
- Node.js is available in the catalog service image.
- One Uvicorn worker; SQLite WAL and busy timeouts are enabled.
- The canonical product schema has 15 fields, including `Description`.
- `/data` is authoritative runtime state; the Git checkout is read-only seed/code.
- No secrets in Git, URLs, logs, browser storage, or repeated API-key responses.
- Product SKUs and generated URL slugs are immutable.
- Existing lead and analytics endpoints must not regress.
- Writes use scoped Bearer keys, `Idempotency-Key`, and `If-Match` version checks.
- Soft delete only; aliases never remap to another SKU.
- Admin UI matches the ink/paper/brass brand and meets WCAG 2.1 AA basics.

## Review Focus

- Catalog text containing HTML/script/CSV formula payloads must render as inert text in pages, scripts, search, cards, and CSV — tested in Task 1 and Task 7.
- A timed-out or failed staged build must leave the previously published site byte-for-byte available — tested in Task 2.
- Renaming/deleting products must not change existing canonical URLs or remap positional aliases — tested in Task 3.
- A stale AI update must not overwrite a newer product version — tested in Task 5.
- A batch with one invalid product must change nothing, and duplicate idempotent retries must not duplicate writes — tested in Task 5.

---

### Task 1: Harden the existing builder and browser renderers

**Files:**
- Modify: `tools/build.js`
- Modify: `website/app.js`
- Modify: `website/catalog.html`
- Create: `tests/test_builder_safety.py`

**Interfaces:**
- Consumes: canonical 15-field JSON and optional `website/catalog_manifest.json`.
- Produces: `ARAWALI_BUILD_ROOT`/`ARAWALI_ASSET_ROOT` support, safe HTML/JS/CSV output, stable slug/alias support, regenerated collection cards, and no-cache-friendly robots output.

- [ ] **Step 1: Write failing builder safety tests**

Create a temporary build root with hostile product text (`<img src=x onerror=alert(1)>`, `</script><script>alert(1)</script>`, `=HYPERLINK("https://evil.example")`) and a manifest. Assert generated HTML contains escaped text, inline scripts contain no literal `</script>`, CSV formula cells are neutralized, manifest slugs/aliases are honored, deleted aliases do not remap, and collection cards include the active category counts.

- [ ] **Step 2: Run tests to verify failure**

Run: `python -m pytest tests/test_builder_safety.py -v`
Expected: FAIL because environment-root support, safe serialization, and manifest handling do not exist.

- [ ] **Step 3: Implement builder hardening**

Update `tools/build.js` to resolve roots from env, read/validate `catalog_manifest.json`, preserve slugs and aliases, emit tombstone redirects for deleted SKUs, regenerate collection cards and `catalog.html` division/category configuration from category metadata, use `esc`, `safeJson`, and `csvSafe`, and disallow `/admin/` plus `/api/` in robots. Update `website/app.js` and `website/catalog.html` with `escapeHtml` and apply it to every catalog-derived HTML interpolation, including cards, tables, search results, spec modal, cart drawer, previews, and category lists.

- [ ] **Step 4: Run safety tests and link check**

Run: `python -m pytest tests/test_builder_safety.py -v && node tools/build.js && node tools/check-links.js`
Expected: tests pass, build succeeds, zero missing targets.

- [ ] **Step 5: Commit**

```bash
git add tools/build.js website/app.js website/catalog.html tests/test_builder_safety.py
git commit -m "fix(catalog): harden generated output and stabilize catalog URLs"
```

### Task 2: Staged atomic publication and backup tooling

**Files:**
- Create: `server/catalog_publish.py`
- Create: `server/catalog_backup.py`
- Create: `tests/test_catalog_publish.py`

**Interfaces:**
- Consumes: Task 1 builder; runtime root `/data/site`; repository roots `/workspace/website`, `/workspace/tools`, `/workspace/assets`.
- Produces: `publish_site(runtime_root, repo_root, timeout=120) -> dict`, `validate_staged_site()`, SQLite/media backup and restore helpers.

- [ ] **Step 1: Write failing publication tests**

Use a temporary runtime site and fake builder executable. Assert successful builds create versioned release directories and atomically replace the `current` symlink, failed/timeout builds preserve the previous `current` target, lock acquisition is bounded, staging is cleaned, asset symlinks resolve repository and uploaded media, output validation catches missing `products-data.js`, and backup/restore round-trips SQLite plus media.

- [ ] **Step 2: Run tests to verify failure**

Run: `python -m pytest tests/test_catalog_publish.py -v`
Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement staged publisher and backup CLI**

Create `catalog_publish.py` with a 10-second bounded process lock, versioned release directories, merged asset view, subprocess timeout, validation, atomic `current` symlink replacement, cleanup, and structured build result. Create `catalog_backup.py` using SQLite's backup API and safe archive/copy helpers.

- [ ] **Step 4: Run publication tests**

Run: `python -m pytest tests/test_catalog_publish.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/catalog_publish.py server/catalog_backup.py tests/test_catalog_publish.py
git commit -m "feat(catalog): add atomic staged publication and backups"
```

### Task 3: Configuration, SQLite store, seed, categories, and manifest

**Files:**
- Create: `server/requirements.txt`
- Create: `server/requirements-dev.txt`
- Create: `server/Dockerfile.catalog`
- Create: `server/catalog_config.py`
- Create: `server/catalog_store.py`
- Create: `tests/test_catalog_store.py`

**Interfaces:**
- Consumes: `website/products_500.json`, `PROJECT_ROOT`, `DATA_DIR`, required `ARAWALI_ADMIN_PASSWORD`, `ARAWALI_PUBLIC_ORIGIN`.
- Produces: settings, `Database`, strict 15-field `Product`, category registry, immutable slugs, stable aliases, runtime seed, JSON/manifest export, audit/build/idempotency tables.

- [ ] **Step 1: Write failing store tests**

Assert startup fails without a dedicated password; a 500-product seed creates 500 active rows and 50 categories with division metadata; all 15 fields round-trip; duplicate category numbers with different title/department/division are rejected; slugs/positional aliases remain stable after rename/delete; export excludes deleted products but manifest retains tombstones; startup/re-export reconciles SQLite to runtime JSON/manifest; WAL/busy timeout are enabled.

- [ ] **Step 2: Run tests to verify failure**

Run: `python -m pytest tests/test_catalog_store.py -v`
Expected: FAIL because modules/dependencies do not exist.

- [ ] **Step 3: Implement config and store**

Create requirements and Dockerfile. Implement `catalog_config.py` with fail-closed settings. Implement `catalog_store.py` with schema initialization, one-time seed, category validation, immutable slug/alias creation, CRUD helpers, versioning, soft delete/restore, atomic runtime export, manifest generation, and audit/build/idempotency storage.

- [ ] **Step 4: Run store tests**

Run: `python -m pytest tests/test_catalog_store.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/requirements.txt server/requirements-dev.txt server/Dockerfile.catalog server/catalog_config.py server/catalog_store.py tests/test_catalog_store.py
git commit -m "feat(catalog): add persistent catalog store and stable taxonomy"
```

### Task 4: Admin sessions, CSRF, scoped API keys, and audit endpoints

**Files:**
- Create: `server/catalog_security.py`
- Create: `server/catalog_api.py`
- Create: `tests/test_catalog_auth.py`

**Interfaces:**
- Consumes: Task 3 settings/store.
- Produces: FastAPI `app`; login/logout/me; key list/create/revoke; audit; `require_admin`, `require_scope`, CSRF and rate-limit dependencies.

- [ ] **Step 1: Write failing auth tests**

Cover successful login and HttpOnly cookie, CSRF return from login and `/me`, CSRF rejection, untrusted Origin rejection, expiry/logout, password-change invalidation, API-key secret shown once, hashed storage, scope enforcement, revoked/expired keys, login throttling, and audit entries without secret material.

- [ ] **Step 2: Run tests to verify failure**

Run: `python -m pytest tests/test_catalog_auth.py -v`
Expected: FAIL with 404/unimplemented dependencies.

- [ ] **Step 3: Implement security and app shell**

Implement scrypt verification, hashed random sessions, 12-hour expiry, CSRF, trusted proxy IP parsing, rate limiting, API-key generation/scopes/expiry/revocation, security headers, request-size middleware, and admin auth/key/audit routes.

- [ ] **Step 4: Run auth tests**

Run: `python -m pytest tests/test_catalog_auth.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/catalog_security.py server/catalog_api.py tests/test_catalog_auth.py
git commit -m "feat(catalog): add secure sessions and scoped API keys"
```

### Task 5: Product CRUD, agent API, idempotency, and batches

**Files:**
- Modify: `server/catalog_api.py`
- Create: `tests/test_catalog_products.py`
- Create: `tests/test_catalog_agent_api.py`
- Create: `docs/CATALOG_ADMIN_API.md`

**Interfaces:**
- Consumes: Tasks 2–4 publisher, store, security.
- Produces: admin/product routes, all `/api/v1` routes, OpenAPI, `llms.txt`, schema/export, version checks, idempotency replay/conflict, batch dry-run/atomic apply.

- [ ] **Step 1: Write failing product and agent API tests**

Cover category list/create with division metadata, list/search/filter/pagination, create/duplicate/immutable SKU, patch/If-Match conflict, soft delete/restore, active-only default reads, privileged deleted reads, SQLite-to-runtime reconciliation, build success/failure truthfulness, Bearer scopes, pagination cap, idempotency same-key replay/different-payload conflict/in-progress conflict, batch dry-run, atomic rollback, ordered per-item results, and export.

- [ ] **Step 2: Run tests to verify failure**

Run: `python -m pytest tests/test_catalog_products.py tests/test_catalog_agent_api.py -v`
Expected: FAIL with 404/unimplemented endpoints.

- [ ] **Step 3: Implement product and agent routes**

Wire store operations to admin/API dependencies, return ETags, enforce scopes, implement idempotency state machine, validate batches before writing, invoke staged publication after mutations, and author concise agent documentation with stable operation IDs and examples.

- [ ] **Step 4: Run product/API tests**

Run: `python -m pytest tests/test_catalog_products.py tests/test_catalog_agent_api.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/catalog_api.py tests/test_catalog_products.py tests/test_catalog_agent_api.py docs/CATALOG_ADMIN_API.md
git commit -m "feat(catalog): add product CRUD and agent-ready API"
```

### Task 6: Authenticated image upload pipeline

**Files:**
- Modify: `server/catalog_api.py`
- Create: `tests/test_catalog_uploads.py`

**Interfaces:**
- Consumes: Task 4 auth/CSRF/rate limits; runtime media directories.
- Produces: `POST /api/admin/uploads` and `POST /api/v1/uploads` returning canonical paths and derivative metadata.

- [ ] **Step 1: Write failing upload tests**

Cover valid JPEG/PNG/WebP, 5 MB limit, pixel limit, corrupt/unsupported rejection, metadata stripping, orientation normalization, content-hashed safe names, `-480`, `-960`, `-1024`, and base WebP derivatives, CSRF for admin, Bearer scope for AI, and path traversal rejection.

- [ ] **Step 2: Run tests to verify failure**

Run: `python -m pytest tests/test_catalog_uploads.py -v`
Expected: FAIL with 404.

- [ ] **Step 3: Implement uploads**

Validate with Pillow, reopen bytes, normalize orientation, strip metadata, resize, write JPEG/WebP derivatives under runtime upload directories, return paths, and audit without logging bytes.

- [ ] **Step 4: Run upload tests**

Run: `python -m pytest tests/test_catalog_uploads.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/catalog_api.py tests/test_catalog_uploads.py
git commit -m "feat(catalog): add validated image uploads for staff and AI"
```

### Task 7: Branded responsive admin console

**Files:**
- Create: `admin/index.html`
- Create: `admin/styles.css`
- Create: `admin/app.js`
- Create: `tests/admin/ui.spec.mjs`

**Interfaces:**
- Consumes: Tasks 4–6 `/api/admin/*` endpoints.
- Produces: login, dashboard, product table/drawer, upload, delete/restore, export, API keys, builds, and audit.

- [ ] **Step 1: Write failing browser smoke test**

Use Playwright against a test server. Assert labeled login, invalid error, valid dashboard counts, search, create drawer, edit/delete/restore keyboard access, one-time API-key secret, export action, and no horizontal overflow at 375px.

- [ ] **Step 2: Run browser test to verify failure**

Run: `node tests/admin/ui.spec.mjs`
Expected: FAIL because `/admin/` does not exist.

- [ ] **Step 3: Implement console**

Build brand-matched HTML/CSS/JS with semantic landmarks, safe DOM APIs, fetch/CSRF wrappers, accessible drawer/dialog behavior, loading/empty/error states, form validation, upload preview, pagination, scopes, build/audit panels, and reduced-motion support.

- [ ] **Step 4: Run browser test**

Run: `node tests/admin/ui.spec.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add admin/index.html admin/styles.css admin/app.js tests/admin/ui.spec.mjs
git commit -m "feat(admin): add branded catalog management console"
```

### Task 8: Nginx, Compose, robots, and operations documentation

**Files:**
- Modify: `server/nginx.conf`
- Modify: `docker-compose.yml`
- Modify: `README.md`
- Modify: `docs/CATALOG_ADMIN_API.md`
- Create: `robots.txt`

**Interfaces:**
- Consumes: Tasks 1–7.
- Produces: production routing, persistent runtime mounts, Cloudflare-aware headers, bounded timeouts, cache rules, health checks, and runbook.

- [ ] **Step 1: Write failing configuration checks**

Assert Compose config is valid; `/api/admin/*` and `/api/v1/*` route to `catalog-api:8081`; `/api/lead` remains on `lead-api:8080`; Nginx serves `current/website` and upload overlays from the runtime mount; admin/API are no-store; HTML/catalog JS are no-cache; uploads allow 10 MB; proxy timeout is 180s; root robots disallows admin/API.

- [ ] **Step 2: Run checks to verify failure**

Run: `docker compose config` and configuration assertions.
Expected: FAIL because catalog wiring does not exist.

- [ ] **Step 3: Implement production wiring and docs**

Add `catalog-api` with read-only repo mounts, `/data` volume, health check, required dedicated password, and public origin. Update Nginx maps/locations/headers/body limits/timeouts and runtime overlays. Add root robots. Document seed/cutover, credentials, keys, rebuilds, exports, backups/restore, Git snapshot policy, and flipbook/PDF limitations.

- [ ] **Step 4: Run config/build/link checks**

Run: `docker compose config && node tools/build.js && node tools/check-links.js`
Expected: valid config, successful build, zero broken links.

- [ ] **Step 5: Commit**

```bash
git add server/nginx.conf docker-compose.yml README.md docs/CATALOG_ADMIN_API.md robots.txt
git commit -m "chore(catalog): wire production routing and operations docs"
```

### Task 9: Full verification, review, and production deployment

**Files:**
- Modify: files only if verification finds defects.

**Interfaces:**
- Consumes: all prior tasks.
- Produces: passing tests/browser checks, fresh-context review, live admin/API, and unchanged lead/analytics behavior.

- [ ] **Step 1: Run backend suite**

Run: `python -m pytest tests -v`
Expected: all tests pass.

- [ ] **Step 2: Run static/build checks**

Run: `python -m compileall server && node tools/build.js && node tools/check-links.js`
Expected: clean compile, successful build, zero broken links.

- [ ] **Step 3: Run browser suite**

Run: `node tests/admin/ui.spec.mjs`
Expected: all console smoke tests pass.

- [ ] **Step 4: Review diff and secrets**

Run: `git diff --check && git status --short`
Expected: no whitespace errors or committed credentials.

- [ ] **Step 5: Run fresh-context whole-branch review**

Dispatch a reviewer with the spec, plan, Review Focus, and ledger rulings. Fix Critical/Important findings with RED→GREEN tests; ledger deferred minors.

- [ ] **Step 6: Deploy to Oracle**

Request the dedicated admin password through OpenBot's secure key flow, store it in the Vault, deploy without printing it, start `catalog-api`, reload Nginx, and verify health.

- [ ] **Step 7: Verify live**

Check `/admin/`, `/api/v1/openapi.json`, unauthenticated write rejection, authenticated active-product read, upload/rebuild with a reversible test product, and existing `/api/health`, `/api/lead` validation, `/api/pv`, and site pages.

- [ ] **Step 8: Final report**

Report live URLs, implemented controls, test results, backup location, and the explicit limitation that flipbook/PDF artifacts are not auto-rebuilt.
