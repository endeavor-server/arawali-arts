"""Authentication, sessions, CSRF, API keys, rate limits, and audit helpers."""

from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import time
from collections import defaultdict
from typing import Any, Callable

from fastapi import HTTPException, Request

from .catalog_config import Settings
from .catalog_store import Database

COOKIE_NAME = "arawali_admin_session"
SCOPES = {"products:read", "products:write", "products:read_deleted", "site:rebuild", "audit:read"}
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


class Security:
    def __init__(self, settings: Settings, db: Database):
        self.settings = settings
        self.db = db
        self.auth_version = hashlib.sha256(settings.admin_password.encode()).hexdigest()[:24]
        self._hits: dict[tuple[str, str], list[float]] = defaultdict(list)

    def password_ok(self, password: str) -> bool:
        return hmac.compare_digest(str(password or "").encode("utf-8"), self.settings.admin_password.encode("utf-8"))

    def rate_limited(self, ip: str, bucket: str, limit: int, window: int = 900) -> bool:
        current = time.time()
        key = (bucket, ip)
        hits = [hit for hit in self._hits[key] if current - hit < window]
        if len(hits) >= limit:
            self._hits[key] = hits
            return True
        hits.append(current)
        self._hits[key] = hits
        return False

    def create_session(self) -> dict[str, Any]:
        token = secrets.token_urlsafe(32)
        csrf = secrets.token_urlsafe(24)
        expires_at = int(time.time() + self.settings.session_hours * 3600)
        with self.db.connection() as conn:
            conn.execute(
                "INSERT INTO sessions (token_hash,csrf_token,auth_version,expires_at,created_at) VALUES (?,?,?,?,?)",
                (hashlib.sha256(token.encode()).hexdigest(), csrf, self.auth_version, expires_at, _now()),
            )
        return {"token": token, "csrf": csrf, "expires_at": expires_at}

    def get_session(self, token: str | None) -> dict[str, Any] | None:
        if not token:
            return None
        with self.db.connection() as conn:
            row = conn.execute(
                "SELECT * FROM sessions WHERE token_hash=?",
                (hashlib.sha256(token.encode()).hexdigest(),),
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] <= int(time.time()) or row["auth_version"] != self.auth_version:
                conn.execute("DELETE FROM sessions WHERE token_hash=?", (row["token_hash"],))
                return None
            return {"token": token, "csrf": row["csrf_token"], "expires_at": row["expires_at"]}

    def delete_session(self, token: str | None) -> None:
        if not token:
            return
        with self.db.connection() as conn:
            conn.execute("DELETE FROM sessions WHERE token_hash=?", (hashlib.sha256(token.encode()).hexdigest(),))

    def create_api_key(self, name: str, scopes: list[str], expires_at: int | None = None) -> dict[str, Any]:
        bad = set(scopes) - SCOPES
        if bad:
            raise ValueError("unknown scopes: " + ", ".join(sorted(bad)))
        key_id = secrets.token_hex(6)
        secret = f"arawali_{key_id}_{secrets.token_urlsafe(32)}"
        prefix = secret[:18]
        with self.db.connection() as conn:
            conn.execute(
                "INSERT INTO api_keys (id,name,prefix,secret_hash,scopes_json,expires_at,created_at) VALUES (?,?,?,?,?,?,?)",
                (key_id, name[:80], prefix, hashlib.sha256(secret.encode()).hexdigest(), json.dumps(sorted(set(scopes))), expires_at, _now()),
            )
        return {"id": key_id, "name": name, "prefix": prefix, "scopes": sorted(set(scopes)), "secret": secret, "expires_at": expires_at}

    def verify_api_key(self, secret: str | None) -> dict[str, Any] | None:
        if not secret or not secret.startswith("arawali_"):
            return None
        with self.db.connection() as conn:
            row = conn.execute(
                "SELECT * FROM api_keys WHERE secret_hash=?",
                (hashlib.sha256(secret.encode()).hexdigest(),),
            ).fetchone()
            if not row or row["revoked_at"]:
                return None
            if row["expires_at"] is not None and row["expires_at"] <= int(time.time()):
                return None
            conn.execute("UPDATE api_keys SET last_used_at=? WHERE id=?", (_now(), row["id"]))
            return {"id": row["id"], "name": row["name"], "scopes": json.loads(row["scopes_json"])}

    def list_api_keys(self) -> list[dict[str, Any]]:
        with self.db.connection() as conn:
            rows = conn.execute(
                "SELECT id,name,prefix,scopes_json,expires_at,last_used_at,revoked_at,created_at FROM api_keys ORDER BY created_at DESC"
            ).fetchall()
            return [
                {
                    **{key: row[key] for key in row.keys() if key != "scopes_json"},
                    "scopes": json.loads(row["scopes_json"]),
                }
                for row in rows
            ]

    def revoke_api_key(self, key_id: str) -> bool:
        with self.db.connection() as conn:
            cursor = conn.execute("UPDATE api_keys SET revoked_at=? WHERE id=? AND revoked_at IS NULL", (_now(), key_id))
            return cursor.rowcount > 0

    def audit(self, actor: str, action: str, entity: str, entity_id: str | None, detail: dict[str, Any]) -> None:
        with self.db.connection() as conn:
            conn.execute(
                "INSERT INTO audit_log (at,actor,action,entity,entity_id,detail_json,request_id) VALUES (?,?,?,?,?,?,?)",
                (_now(), actor, action, entity, entity_id, json.dumps(detail, ensure_ascii=False), secrets.token_hex(6)),
            )

    def list_audit(self, limit: int = 100) -> list[dict[str, Any]]:
        with self.db.connection() as conn:
            rows = conn.execute("SELECT * FROM audit_log ORDER BY id DESC LIMIT ?", (max(1, min(limit, 200)),)).fetchall()
            result = []
            for row in rows:
                item = dict(row)
                item["detail"] = json.loads(item.pop("detail_json"))
                result.append(item)
            return result


def _now() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-real-ip") or request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def require_admin(request: Request) -> dict[str, Any]:
    security: Security = request.app.state.security
    session = security.get_session(request.cookies.get(COOKIE_NAME))
    if not session:
        raise HTTPException(status_code=401, detail="admin session required")
    return session


def require_csrf(request: Request, session: dict[str, Any]) -> None:
    security: Security = request.app.state.security
    origin = request.headers.get("origin")
    if origin and origin.rstrip("/") != security.settings.public_origin.rstrip("/"):
        raise HTTPException(status_code=403, detail="untrusted origin")
    token = request.headers.get("x-csrf-token", "")
    if not token or not hmac.compare_digest(token, session["csrf"]):
        raise HTTPException(status_code=403, detail="invalid csrf token")


def require_scope(scope: str) -> Callable[[Request], dict[str, Any]]:
    def dependency(request: Request) -> dict[str, Any]:
        security: Security = request.app.state.security
        auth = request.headers.get("authorization", "")
        secret = auth[7:].strip() if auth.lower().startswith("bearer ") else None
        key = security.verify_api_key(secret)
        if not key:
            raise HTTPException(status_code=401, detail="invalid API key")
        if scope not in key["scopes"]:
            raise HTTPException(status_code=403, detail=f"missing scope {scope}")
        return key

    return dependency
