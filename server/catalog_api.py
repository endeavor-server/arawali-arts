"""FastAPI application for the Arawali Arts catalog console and agent API."""

from __future__ import annotations

import os
import time
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from .catalog_config import Settings, load_settings
from .catalog_security import (
    COOKIE_NAME,
    SAFE_METHODS,
    Security,
    client_ip,
    require_admin,
    require_csrf,
    require_scope,
)
from .catalog_store import ConflictError, Database, NotFoundError, StoreError, ValidationError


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
    def keys_create(payload: KeyIn, session: dict[str, Any] = Depends(admin_mutation)):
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

    @app.get("/api/v1/whoami", operation_id="catalog_whoami")
    def whoami(key: dict[str, Any] = Depends(require_scope("products:read"))):
        return {"ok": True, "key": key["name"], "scopes": key["scopes"]}

    return app


app = create_app() if os.environ.get("ARAWALI_ADMIN_PASSWORD") else None
