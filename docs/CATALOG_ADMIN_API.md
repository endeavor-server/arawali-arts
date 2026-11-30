# Arawali Arts Catalog Admin & Agent API

Base URL: `https://arawali.endeavoracademy.us`

- Admin console: `/admin/`
- OpenAPI: `/api/v1/openapi.json`
- Swagger UI: `/api/v1/docs`
- Agent guide: `/api/v1/llms.txt`

## Staff console

Log in with the dedicated `ARAWALI_ADMIN_PASSWORD`. The session cookie is HttpOnly, SameSite=Strict, Secure on HTTPS, and expires after 12 hours. CSRF is returned by login and `GET /api/admin/me`; the console keeps it in memory only.

Admin endpoints:

| Method | Path |
|---|---|
| POST | `/api/admin/login` |
| POST | `/api/admin/logout` |
| GET | `/api/admin/me` |
| GET | `/api/admin/stats` |
| GET/POST | `/api/admin/products` |
| GET/PATCH/DELETE | `/api/admin/products/{sku}` |
| POST | `/api/admin/products/{sku}/restore` |
| GET/POST | `/api/admin/categories` |
| POST | `/api/admin/uploads` |
| GET | `/api/admin/export` |
| GET/POST | `/api/admin/keys` |
| DELETE | `/api/admin/keys/{id}` |
| GET | `/api/admin/builds` |
| POST | `/api/admin/rebuild` |
| GET | `/api/admin/audit` |

## API keys for AI clients

Create a key in the admin console or with a staff session. The secret is returned once and stored only as a SHA-256 hash.

```http
Authorization: Bearer arawali_<id>_<secret>
```

Scopes:

| Scope | Allows |
|---|---|
| `products:read` | Read active products, categories, schema, export |
| `products:write` | Create, update, delete, restore, upload, batch |
| `products:read_deleted` | Include soft-deleted products |
| `site:rebuild` | Trigger and inspect static builds |
| `audit:read` | Read the audit log |

## Agent endpoints

| Method | Path | Scope |
|---|---|---|
| GET | `/api/v1/schema` | `products:read` |
| GET/POST | `/api/v1/categories` | `products:read` / `products:write` |
| GET | `/api/v1/products` | `products:read` |
| GET | `/api/v1/products/{sku}` | `products:read` |
| POST | `/api/v1/products` | `products:write` |
| PUT/PATCH/DELETE | `/api/v1/products/{sku}` | `products:write` |
| POST | `/api/v1/products/{sku}/restore` | `products:write` |
| POST | `/api/v1/uploads` | `products:write` |
| POST | `/api/v1/batch` | `products:write` |
| POST | `/api/v1/rebuild` | `site:rebuild` |
| GET | `/api/v1/builds` | `site:rebuild` |
| GET | `/api/v1/audit` | `audit:read` |
| GET | `/api/v1/export` | `products:read` |

## Safe write protocol

1. Read the product and note `version`.
2. Send `If-Match: "<version>"` or `expected_version` in the body.
3. Send an `Idempotency-Key` unique to the logical operation. Reuse it on retries.
4. For multi-product changes, call `/batch` with `"dry_run": true` first.
5. Apply the batch, then call `/rebuild` if you need an explicit publish.

```bash
curl -X PATCH https://arawali.endeavoracademy.us/api/v1/products/AA-TT-001 \
  -H "Authorization: Bearer $ARAWALI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "If-Match: \"1\"" \
  -H "Idempotency-Key: moq-update-2026-11-30" \
  -d '{"MOQ":"120 Pcs"}'
```

A stale version returns `409`; the caller must re-read before retrying. Reusing an idempotency key with a different payload returns `409`. An in-progress duplicate returns `409`.

## Batch format

```json
{
  "dry_run": false,
  "items": [
    {"op": "create", "data": {"SKU": "AA-TT-901", "Product_Name": "Example"}},
    {"op": "update", "sku": "AA-TT-001", "expected_version": 2, "data": {"MOQ": "120 Pcs"}},
    {"op": "delete", "sku": "AA-TT-002", "expected_version": 1},
    {"op": "restore", "sku": "AA-TT-002"}
  ]
}
```

The full 15-field product object is required for `create`; updates accept only changed fields. Every item is validated before any write. A failed item changes nothing.

## Publishing

Every accepted mutation runs the existing Node builder into a versioned release and atomically swaps `/data/site/current`. If a build fails, the product change remains saved, the previous site stays live, and the response reports `build.status = "failed"`. Retry with `POST /api/v1/rebuild`.

The 144-page flipbook and offline PDF are snapshot artifacts and are not rebuilt by this API.

## Production environment

The catalog service requires a dedicated password and a persistent data directory:

```bash
export ARAWALI_ADMIN_PASSWORD='<at least 11 characters>'
docker compose up -d --build catalog-api
docker compose up -d web
```

- `/data/catalog.db` is the runtime catalog.
- `/data/site/current` is the published release symlink.
- `/data/site/media` holds uploaded originals and WebP derivatives.
- The service mounts `website`, `tools`, and `assets` read-only from the repository.
- `web` waits for the catalog health check before starting.
- Nginx serves `/website/` from `current/website`, uploads from `current/assets/...`, and routes `/api/admin/` plus `/api/v1/` to `catalog-api:8081`.

## Backups

```bash
python -m server.catalog_backup backup --data /data --backup /backups/arawali-$(date +%F)
python -m server.catalog_backup restore --data /data --backup /backups/arawali-2026-11-30
```

Stop the catalog service before restoring. Back up `/data` after every significant catalog change.
