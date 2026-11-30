"""FastAPI application for the Arawali Arts catalog console and agent API."""

from __future__ import annotations

import hashlib
import io
import json
import os
import re
import time
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Body, Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import JSONResponse, PlainTextResponse
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

from .catalog_config import Settings, load_settings
from .catalog_publish import publish_site
from .catalog_security import (
    COOKIE_NAME,
    SAFE_METHODS,
    Security,
    client_ip,
    require_admin,
    require_csrf,
    require_scope,
)
from .catalog_store import ConflictError, Database, NotFoundError, Product, StoreError, ValidationError

Image.MAX_IMAGE_PIXELS = 20_000_000


class LoginIn(BaseModel):
    password: str = Field(min_length=1, max_length=200)


class KeyIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    scopes: list[str] = Field(min_length=1, max_length=5)
    expires_days: int | None = Field(default=30, ge=1, le=3650)


class CategoryIn(BaseModel):
    no: int = Field(ge=1, le=99)
    title: str = Field(min_length=1, max_length=160)
    department: str
    division_id: str


class BatchIn(BaseModel):
    dry_run: bool = False
    items: list[dict[str, Any]] = Field(min_length=1, max_length=100)


def _error(status: int, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"ok": False, "error": message})


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    db = Database(settings)
    security = Security(settings, db)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        db.initialize()
        db.seed_if_empty()
        db.export_to(settings.runtime_root / "website")
        if not (settings.runtime_root / "current").exists() and (settings.project_root / "tools" / "build.js").is_file():
            result = app.state.publisher(
                settings.runtime_root,
                settings.project_root,
                db.export_products(),
                db.manifest(),
                timeout=settings.build_timeout,
                lock_timeout=settings.lock_timeout,
            )
            db.record_build(
                str(result.get("status", "failed")),
                "startup",
                "system",
                str(result.get("output") or result.get("error") or ""),
                int(result.get("duration_ms") or 0),
            )
        yield

    app = FastAPI(
        title="Arawali Arts Catalog API",
        version="1.0.0",
        description="Scoped catalog management for staff and AI clients.",
        docs_url="/api/v1/docs",
        redoc_url=None,
        openapi_url="/api/v1/openapi.json",
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.db = db
    app.state.security = security
    app.state.publisher = publish_site

    @app.exception_handler(StoreError)
    async def store_error(_: Request, exc: StoreError):
        if isinstance(exc, NotFoundError):
            return _error(404, str(exc))
        if isinstance(exc, ConflictError):
            return _error(409, str(exc))
        if isinstance(exc, ValidationError):
            return _error(422, str(exc))
        return _error(400, str(exc))

    @app.middleware("http")
    async def guard(request: Request, call_next):
        length = int(request.headers.get("content-length") or 0)
        if length > settings.max_body_bytes:
            return _error(413, "request body too large")
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["X-Frame-Options"] = "DENY"
        if request.url.path.startswith(("/api/", "/admin/")):
            response.headers["Cache-Control"] = "no-store"
            response.headers["X-Robots-Tag"] = "noindex, nofollow"
        return response

    def admin_mutation(request: Request, session: dict[str, Any] = Depends(require_admin)):
        if request.method not in SAFE_METHODS:
            require_csrf(request, session)
        return session

    def run_build(actor: str, trigger: str) -> dict[str, Any]:
        result = app.state.publisher(
            settings.runtime_root,
            settings.project_root,
            db.export_products,
            db.manifest,
            timeout=settings.build_timeout,
            lock_timeout=settings.lock_timeout,
        )
        db.record_build(
            str(result.get("status", "failed")),
            trigger,
            actor,
            str(result.get("output") or result.get("error") or ""),
            int(result.get("duration_ms") or 0),
        )
        if result.get("status") == "locked" and actor != "system":
            raise HTTPException(status_code=409, detail="catalog build is busy; retry shortly", headers={"Retry-After": "5"})
        return result

    def idempotency_start(request: Request, actor: str, payload: Any):
        key = (request.headers.get("idempotency-key") or "").strip()
        if not key:
            return None, None
        body = json.dumps({"method": request.method, "path": request.url.path, "payload": payload}, sort_keys=True, ensure_ascii=False)
        digest = hashlib.sha256(body.encode()).hexdigest()
        state = db.idempotency_begin(actor, key, digest)
        if state and state["state"] == "replay":
            response = JSONResponse(status_code=state["status"], content=state["response"])
            response.headers["Idempotency-Replayed"] = "true"
            return key, response
        return key, None

    def expected_version(request: Request, body: dict[str, Any] | None = None) -> int:
        header = (request.headers.get("if-match") or "").strip().strip('"')
        raw = (body or {}).get("expected_version")
        try:
            header_value = int(header) if header else None
            raw_value = int(raw) if raw not in (None, "") else None
        except (TypeError, ValueError):
            raise HTTPException(status_code=422, detail="expected_version must be an integer")
        if header_value is not None and raw_value is not None and header_value != raw_value:
            raise HTTPException(status_code=409, detail="If-Match and expected_version disagree")
        value = header_value if header_value is not None else raw_value
        if value is None:
            raise HTTPException(status_code=428, detail="expected_version or If-Match is required")
        return value

    def expected_version_value(request: Request, value: int | None) -> int:
        if value is not None:
            return int(value)
        return expected_version(request, None)

    def record_response(record: dict[str, Any], build: dict[str, Any] | None = None, status_code: int = 200):
        response = JSONResponse(status_code=status_code, content={"ok": True, "product": record, "build": build})
        response.headers["ETag"] = f'"{record["version"]}"'
        return response

    def rate_guard(request: Request, bucket: str, limit: int, window: int = 60, subject: str | None = None) -> None:
        if security.rate_limited(subject or client_ip(request), bucket, limit, window):
            raise HTTPException(status_code=429, detail="rate limit exceeded", headers={"Retry-After": str(window)})

    def save_image(data: bytes, sku: str, actor: str) -> dict[str, Any]:
        if not re.match(r"^[A-Z0-9][A-Z0-9-]{2,31}$", sku.upper()):
            raise HTTPException(status_code=422, detail="invalid SKU for image upload")
        if len(data) > 5 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="image must be 5 MB or smaller")
        try:
            probe = Image.open(io.BytesIO(data))
            if probe.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValueError("unsupported image format")
            probe_width, probe_height = probe.size
            if (
                probe_width < 10
                or probe_height < 10
                or probe_width * probe_height > 20_000_000
                or max(probe_width, probe_height) > 6000
            ):
                raise HTTPException(status_code=422, detail="image dimensions are not allowed")
            probe.verify()
            image = Image.open(io.BytesIO(data))
            image = ImageOps.exif_transpose(image).convert("RGB")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=422, detail="file must be a valid JPEG, PNG, or WebP image")
        width, height = image.size
        if width < 10 or height < 10 or width * height > 20_000_000 or max(width, height) > 6000:
            raise HTTPException(status_code=422, detail="image dimensions are not allowed")
        if max(width, height) > 1600:
            image.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            width, height = image.size
        stem = f"{sku.lower().replace('-', '_')}-{hashlib.sha256(data).hexdigest()[:10]}"
        uploads = settings.runtime_root / "media" / "uploads"
        webps = settings.runtime_root / "media" / "webp" / "uploads"
        uploads.mkdir(parents=True, exist_ok=True)
        webps.mkdir(parents=True, exist_ok=True)
        jpeg = uploads / f"{stem}.jpg"
        image.save(jpeg, format="JPEG", quality=88, optimize=True, progressive=True)
        derivatives = []
        image.save(webps / f"{stem}.webp", format="WEBP", quality=84, method=6)
        derivatives.append(f"{stem}.webp")
        for target in (480, 960, 1024):
            if width >= target:
                resized = image.copy()
                resized.thumbnail((target, target * 4), Image.Resampling.LANCZOS)
                name = f"{stem}-{target}.webp"
                resized.save(webps / name, format="WEBP", quality=82, method=6)
                derivatives.append(name)
        security.audit(actor, "upload.create", "image", stem, {"sku": sku.upper(), "width": width, "height": height})
        return {
            "image_path": f"../assets/uploads/{stem}.jpg",
            "webp_path": f"../assets/webp/uploads/{stem}.webp",
            "width": width,
            "height": height,
            "derivatives": derivatives,
        }

    @app.get("/api/v1/health", operation_id="catalog_health")
    def health():
        return {"ok": True, "service": "arawali-catalog-api"}

    @app.post("/api/admin/login", operation_id="admin_login")
    def login(payload: LoginIn, request: Request, response: Response):
        ip = client_ip(request)
        if security.rate_limited(ip, "login", 5):
            return _error(429, "too many login attempts; try again later")
        if not security.password_ok(payload.password):
            security.audit("anonymous", "login.failed", "admin", None, {"ip": ip})
            return _error(401, "invalid credentials")
        session = security.create_session()
        response.set_cookie(
            COOKIE_NAME,
            session["token"],
            max_age=settings.session_hours * 3600,
            httponly=True,
            secure=settings.public_origin.startswith("https://"),
            samesite="strict",
            path="/",
        )
        security.audit("admin", "login", "admin", None, {"ip": ip})
        return {"ok": True, "csrf": session["csrf"], "expires_at": session["expires_at"]}

    @app.get("/api/admin/me", operation_id="admin_me")
    def me(session: dict[str, Any] = Depends(require_admin)):
        return {"ok": True, "csrf": session["csrf"], "expires_at": session["expires_at"]}

    @app.post("/api/admin/logout", operation_id="admin_logout")
    def logout(response: Response, session: dict[str, Any] = Depends(admin_mutation)):
        security.delete_session(session["token"])
        response.delete_cookie(COOKIE_NAME, path="/")
        return {"ok": True}

    @app.get("/api/admin/keys", operation_id="admin_keys_list")
    def keys_list(_: dict[str, Any] = Depends(require_admin)):
        return {"ok": True, "keys": security.list_api_keys()}

    @app.post("/api/admin/keys", operation_id="admin_keys_create")
    def keys_create(request: Request, payload: KeyIn, session: dict[str, Any] = Depends(admin_mutation)):
        rate_guard(request, "keys:create", 10, 3600)
        try:
            expires_at = None if payload.expires_days is None else int(time.time()) + payload.expires_days * 86400
            key = security.create_api_key(payload.name, payload.scopes, expires_at)
        except ValueError as exc:
            return _error(422, str(exc))
        security.audit("admin", "api_key.create", "api_key", key["id"], {"name": key["name"], "scopes": key["scopes"], "prefix": key["prefix"]})
        return {"ok": True, **key}

    @app.delete("/api/admin/keys/{key_id}", operation_id="admin_keys_revoke")
    def keys_revoke(key_id: str, session: dict[str, Any] = Depends(admin_mutation)):
        if not security.revoke_api_key(key_id):
            return _error(404, "API key not found or already revoked")
        security.audit("admin", "api_key.revoke", "api_key", key_id, {})
        return {"ok": True}

    @app.get("/api/admin/audit", operation_id="admin_audit")
    def audit(limit: int = 100, _: dict[str, Any] = Depends(require_admin)):
        return {"ok": True, "entries": security.list_audit(limit)}

    @app.post("/api/admin/categories", operation_id="admin_categories_create")
    def categories_create(payload: CategoryIn, session: dict[str, Any] = Depends(admin_mutation)):
        try:
            created = db.create_category(payload.no, payload.title, payload.department, payload.division_id)
        except StoreError as exc:
            status = 409 if isinstance(exc, ConflictError) else 422
            return _error(status, str(exc))
        security.audit("admin", "category.create", "category", str(payload.no), created)
        return {"ok": True, "category": created}

    @app.get("/api/admin/products", operation_id="admin_products_list")
    def admin_products(
        q: str = "",
        department: str | None = None,
        category: int | None = None,
        status: str = "active",
        limit: int = 50,
        offset: int = 0,
        _: dict[str, Any] = Depends(require_admin),
    ):
        products, total = db.list_products(q=q, department=department, category_no=category, status=status, limit=limit, offset=offset)
        return {"ok": True, "products": products, "total": total, "limit": max(1, min(limit, 200)), "offset": max(0, offset)}

    @app.get("/api/admin/products/{sku}", operation_id="admin_product_get")
    def admin_product_get(sku: str, _: dict[str, Any] = Depends(require_admin)):
        return {"ok": True, "product": db.get_product(sku, include_deleted=True)}

    @app.post("/api/admin/products", operation_id="admin_product_create")
    def admin_product_create(request: Request, payload: dict[str, Any] = Body(...), session: dict[str, Any] = Depends(admin_mutation)):
        actor = "admin"
        key, replay = idempotency_start(request=request, actor=actor, payload=payload)
        if replay is not None:
            return replay
        try:
            record = db.create_product(payload, actor=actor)
            build = run_build(actor, "product.create")
            response = record_response(record, build)
            if key:
                db.idempotency_complete(actor, key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if key:
                db.idempotency_abort(actor, key)
            raise

    @app.patch("/api/admin/products/{sku}", operation_id="admin_product_update")
    def admin_product_update(request: Request, sku: str, payload: dict[str, Any] = Body(...), session: dict[str, Any] = Depends(admin_mutation)):
        actor = "admin"
        body = dict(payload)
        version = expected_version(request, body)
        body.pop("expected_version", None)
        key, replay = idempotency_start(request, actor, payload)
        if replay is not None:
            return replay
        try:
            record = db.update_product(sku, body, version, actor=actor)
            build = run_build(actor, "product.update")
            response = record_response(record, build)
            if key:
                db.idempotency_complete(actor, key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if key:
                db.idempotency_abort(actor, key)
            raise

    @app.delete("/api/admin/products/{sku}", operation_id="admin_product_delete")
    def admin_product_delete(request: Request, sku: str, expected_version: int | None = None, session: dict[str, Any] = Depends(admin_mutation)):
        actor = "admin"
        version = expected_version_value(request, expected_version)
        key, replay = idempotency_start(request, actor, {"sku": sku, "expected_version": version})
        if replay is not None:
            return replay
        try:
            record = db.delete_product(sku, version, actor=actor)
            build = run_build(actor, "product.delete")
            response = record_response(record, build)
            if key:
                db.idempotency_complete(actor, key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if key:
                db.idempotency_abort(actor, key)
            raise

    @app.post("/api/admin/products/{sku}/restore", operation_id="admin_product_restore")
    def admin_product_restore(request: Request, sku: str, session: dict[str, Any] = Depends(admin_mutation)):
        actor = "admin"
        key, replay = idempotency_start(request, actor, {"sku": sku})
        if replay is not None:
            return replay
        try:
            record = db.restore_product(sku, actor=actor)
            build = run_build(actor, "product.restore")
            response = record_response(record, build)
            if key:
                db.idempotency_complete(actor, key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if key:
                db.idempotency_abort(actor, key)
            raise

    @app.get("/api/admin/stats", operation_id="admin_stats")
    def admin_stats(_: dict[str, Any] = Depends(require_admin)):
        return {
            "ok": True,
            "products": {"active": db.count_products("active"), "deleted": db.count_products("deleted")},
            "categories": len(db.list_categories()),
            "builds": db.list_builds(5),
        }

    @app.get("/api/admin/builds", operation_id="admin_builds")
    def admin_builds(_: dict[str, Any] = Depends(require_admin)):
        return {"ok": True, "builds": db.list_builds()}

    @app.get("/api/admin/export", operation_id="admin_export")
    def admin_export(_: dict[str, Any] = Depends(require_admin)):
        return {"ok": True, "products": db.export_products(), "manifest": db.manifest()}

    @app.post("/api/admin/rebuild", operation_id="admin_rebuild")
    def admin_rebuild(request: Request, session: dict[str, Any] = Depends(admin_mutation)):
        rate_guard(request, "rebuild:admin", 3, 60)
        return {"ok": True, "build": run_build("admin", "manual")}

    @app.get("/api/v1/schema", operation_id="catalog_schema")
    def catalog_schema(_: dict[str, Any] = Depends(require_scope("products:read"))):
        schema = Product.model_json_schema()
        schema["$id"] = "https://arawali.endeavoracademy.us/api/v1/schema"
        schema["allowed_departments"] = ["furniture", "kitchen", "decor", "lifestyle"]
        schema["allowed_scopes"] = ["products:read", "products:write", "products:read_deleted", "site:rebuild", "audit:read"]
        return schema

    @app.get("/api/v1/llms.txt", response_class=PlainTextResponse, operation_id="catalog_llms")
    def catalog_llms():
        return """Arawali Arts Catalog API
Base URL: https://arawali.endeavoracademy.us/api/v1
Auth: Authorization: Bearer <API key> for every non-public endpoint.
Scopes: products:read, products:write, products:read_deleted, site:rebuild, audit:read.
Read: GET /products, GET /products/{sku}, GET /schema, GET /export.
Write: POST /products, PUT /products/{sku}, PATCH /products/{sku}, DELETE /products/{sku}, POST /products/{sku}/restore.
Batch: POST /batch with {"dry_run":true} first; all-or-nothing.
Safety: send Idempotency-Key on writes; send If-Match with the product version on updates/deletes.
Rebuild: POST /rebuild after accepted changes; a failed build leaves the previous release live.
Docs: GET /openapi.json and GET /docs.
"""

    @app.get("/api/v1/products", operation_id="products_list")
    def products_list(
        q: str = "",
        department: str | None = None,
        category: int | None = None,
        include_deleted: bool = False,
        limit: int = 50,
        offset: int = 0,
        key: dict[str, Any] = Depends(require_scope("products:read")),
    ):
        if include_deleted and "products:read_deleted" not in key["scopes"]:
            raise HTTPException(status_code=403, detail="missing scope products:read_deleted")
        status = "all" if include_deleted else "active"
        products, total = db.list_products(q=q, department=department, category_no=category, status=status, limit=limit, offset=offset)
        return {"ok": True, "products": products, "total": total, "limit": max(1, min(limit, 200)), "offset": max(0, offset)}

    @app.get("/api/v1/products/{sku}", operation_id="product_get")
    def product_get(sku: str, include_deleted: bool = False, key: dict[str, Any] = Depends(require_scope("products:read"))):
        if include_deleted and "products:read_deleted" not in key["scopes"]:
            raise HTTPException(status_code=403, detail="missing scope products:read_deleted")
        return {"ok": True, "product": db.get_product(sku, include_deleted=include_deleted)}

    @app.post("/api/v1/products", operation_id="product_create")
    def product_create(request: Request, payload: dict[str, Any] = Body(...), key: dict[str, Any] = Depends(require_scope("products:write"))):
        actor = f"key:{key['id']}"
        idem_key, replay = idempotency_start(request, actor, payload)
        if replay is not None:
            return replay
        try:
            record = db.create_product(payload, actor=actor)
            build = run_build(actor, "product.create")
            response = record_response(record, build)
            if idem_key:
                db.idempotency_complete(actor, idem_key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if idem_key:
                db.idempotency_abort(actor, idem_key)
            raise

    @app.put("/api/v1/products/{sku}", operation_id="product_upsert")
    def product_upsert(request: Request, sku: str, payload: dict[str, Any] = Body(...), key: dict[str, Any] = Depends(require_scope("products:write"))):
        actor = f"key:{key['id']}"
        body = dict(payload)
        if body.get("SKU") and body["SKU"].upper() != sku.upper():
            raise HTTPException(status_code=422, detail="body SKU must match the path")
        body["SKU"] = sku.upper()
        idem_key, replay = idempotency_start(request, actor, payload)
        if replay is not None:
            return replay
        try:
            try:
                existing = db.get_product(sku, include_deleted=True)
            except NotFoundError:
                existing = None
            if existing and existing["status"] == "deleted":
                raise ConflictError("product is deleted; restore it before updating")
            if existing:
                version = expected_version(request, body)
                body.pop("expected_version", None)
                record = db.update_product(sku, body, version, actor=actor)
                trigger = "product.update"
            else:
                body.pop("expected_version", None)
                record = db.create_product(body, actor=actor)
                trigger = "product.create"
            build = run_build(actor, trigger)
            response = record_response(record, build)
            if idem_key:
                db.idempotency_complete(actor, idem_key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if idem_key:
                db.idempotency_abort(actor, idem_key)
            raise

    @app.patch("/api/v1/products/{sku}", operation_id="product_update")
    def product_update(request: Request, sku: str, payload: dict[str, Any] = Body(...), key: dict[str, Any] = Depends(require_scope("products:write"))):
        actor = f"key:{key['id']}"
        body = dict(payload)
        version = expected_version(request, body)
        body.pop("expected_version", None)
        idem_key, replay = idempotency_start(request, actor, payload)
        if replay is not None:
            return replay
        try:
            record = db.update_product(sku, body, version, actor=actor)
            build = run_build(actor, "product.update")
            response = record_response(record, build)
            if idem_key:
                db.idempotency_complete(actor, idem_key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if idem_key:
                db.idempotency_abort(actor, idem_key)
            raise

    @app.delete("/api/v1/products/{sku}", operation_id="product_delete")
    def product_delete(request: Request, sku: str, expected_version: int | None = None, key: dict[str, Any] = Depends(require_scope("products:write"))):
        actor = f"key:{key['id']}"
        version = expected_version_value(request, expected_version)
        idem_key, replay = idempotency_start(request, actor, {"sku": sku, "expected_version": version})
        if replay is not None:
            return replay
        try:
            record = db.delete_product(sku, version, actor=actor)
            build = run_build(actor, "product.delete")
            response = record_response(record, build)
            if idem_key:
                db.idempotency_complete(actor, idem_key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if idem_key:
                db.idempotency_abort(actor, idem_key)
            raise

    @app.post("/api/v1/products/{sku}/restore", operation_id="product_restore")
    def product_restore(request: Request, sku: str, key: dict[str, Any] = Depends(require_scope("products:write"))):
        actor = f"key:{key['id']}"
        idem_key, replay = idempotency_start(request, actor, {"sku": sku})
        if replay is not None:
            return replay
        try:
            record = db.restore_product(sku, actor=actor)
            build = run_build(actor, "product.restore")
            response = record_response(record, build)
            if idem_key:
                db.idempotency_complete(actor, idem_key, 200, {"ok": True, "product": record, "build": build})
            return response
        except Exception:
            if idem_key:
                db.idempotency_abort(actor, idem_key)
            raise

    @app.post("/api/v1/batch", operation_id="products_batch")
    def products_batch(request: Request, payload: BatchIn, key: dict[str, Any] = Depends(require_scope("products:write"))):
        actor = f"key:{key['id']}"
        idem_key, replay = idempotency_start(request, actor, payload.model_dump())
        if replay is not None:
            return replay
        try:
            results = db.apply_batch(payload.items, actor=actor, dry_run=payload.dry_run)
            build = None if payload.dry_run else run_build(actor, "batch")
            response = {"ok": True, "dry_run": payload.dry_run, "applied": not payload.dry_run, "results": results, "build": build}
            if idem_key:
                db.idempotency_complete(actor, idem_key, 200, response)
            return response
        except Exception:
            if idem_key:
                db.idempotency_abort(actor, idem_key)
            raise

    @app.get("/api/v1/categories", operation_id="categories_list")
    def categories_list(_: dict[str, Any] = Depends(require_scope("products:read"))):
        return {"ok": True, "categories": db.list_categories()}

    @app.post("/api/v1/categories", operation_id="categories_create")
    def categories_create(payload: CategoryIn, key: dict[str, Any] = Depends(require_scope("products:write"))):
        return {"ok": True, "category": db.create_category(payload.no, payload.title, payload.department, payload.division_id, actor=f"key:{key['id']}")}

    @app.post("/api/v1/rebuild", operation_id="catalog_rebuild")
    def catalog_rebuild(request: Request, key: dict[str, Any] = Depends(require_scope("site:rebuild"))):
        rate_guard(request, "rebuild:agent", 3, 60, subject=f"key:{key['id']}")
        return {"ok": True, "build": run_build(f"key:{key['id']}", "manual")}

    @app.get("/api/v1/builds", operation_id="catalog_builds")
    def catalog_builds(_: dict[str, Any] = Depends(require_scope("site:rebuild"))):
        return {"ok": True, "builds": db.list_builds()}

    @app.get("/api/v1/audit", operation_id="catalog_audit")
    def catalog_audit(limit: int = 100, _: dict[str, Any] = Depends(require_scope("audit:read"))):
        return {"ok": True, "entries": security.list_audit(limit)}

    @app.get("/api/v1/export", operation_id="catalog_export")
    def catalog_export(key: dict[str, Any] = Depends(require_scope("products:read"))):
        manifest = db.manifest()
        if "products:read_deleted" not in key["scopes"]:
            manifest.pop("deleted", None)
        return {"ok": True, "products": db.export_products(), "manifest": manifest}

    @app.post("/api/admin/uploads", operation_id="admin_upload")
    async def admin_upload(
        request: Request,
        sku: str = Form(...),
        file: UploadFile = File(...),
        session: dict[str, Any] = Depends(admin_mutation),
    ):
        rate_guard(request, "upload:admin", 10, 60)
        data = await file.read(5 * 1024 * 1024 + 1)
        return {"ok": True, **save_image(data, sku, "admin")}

    @app.post("/api/v1/uploads", operation_id="agent_upload")
    async def agent_upload(
        request: Request,
        sku: str = Form(...),
        file: UploadFile = File(...),
        key: dict[str, Any] = Depends(require_scope("products:write")),
    ):
        rate_guard(request, "upload:agent", 10, 60, subject=f"key:{key['id']}")
        data = await file.read(5 * 1024 * 1024 + 1)
        return {"ok": True, **save_image(data, sku, f"key:{key['id']}")}

    @app.get("/api/v1/whoami", operation_id="catalog_whoami")
    def whoami(key: dict[str, Any] = Depends(require_scope("products:read"))):
        return {"ok": True, "key": key["name"], "scopes": key["scopes"]}

    return app


app = create_app() if os.environ.get("ARAWALI_ADMIN_PASSWORD") else None
