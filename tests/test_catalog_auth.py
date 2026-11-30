import json
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server import catalog_config
from server.catalog_api import create_app


def make_settings(tmp_path: Path, password="a-strong-test-password"):
    project = tmp_path / "project"
    (project / "website").mkdir(parents=True)
    (project / "website" / "products_500.json").write_text(
        json.dumps([{
            "SKU": "AA-TT-001",
            "Product_Name": "Test Board",
            "Category": "Cat 01: Tabletop, Serveware & Culinary Woodcraft",
            "Material_Construction": "Acacia",
            "Style_Trend": "Modern",
            "Dimensions": "10 x 5 in",
            "CBM": "0.003",
            "FOB_Mundra_USD": "$4.80 – $6.20",
            "Western_Retail_USD": "$38 – $48",
            "Target_Buyers": "Amazon",
            "Image": "../assets/sku.jpg",
            "Department": "kitchen",
            "MOQ": "100 Pcs",
            "LeadTime": "45–60 Days",
            "Description": "Test product.",
        }]),
        encoding="utf-8",
    )
    return catalog_config.load_settings({
        "PROJECT_ROOT": str(project),
        "DATA_DIR": str(tmp_path / "data"),
        "ARAWALI_ADMIN_PASSWORD": password,
        "ARAWALI_PUBLIC_ORIGIN": "https://example.test",
    })


def login(client: TestClient, password="a-strong-test-password"):
    return client.post("/api/admin/login", json={"password": password})


def test_login_session_cookie_csrf_and_logout(tmp_path):
    app = create_app(make_settings(tmp_path))
    with TestClient(app, base_url="https://example.test") as client:
        response = login(client)
        assert response.status_code == 200
        cookie = response.headers.get("set-cookie", "")
        assert "arawali_admin_session=" in cookie
        assert "HttpOnly" in cookie
        assert "SameSite=strict" in cookie
        assert "Secure" in cookie
        csrf = response.json()["csrf"]

        me = client.get("/api/admin/me")
        assert me.status_code == 200
        assert me.json()["csrf"] == csrf

        logout = client.post("/api/admin/logout", headers={"X-CSRF-Token": csrf, "Origin": "https://example.test"})
        assert logout.status_code == 200
        assert client.get("/api/admin/me").status_code == 401


def test_wrong_password_and_login_rate_limit(tmp_path):
    app = create_app(make_settings(tmp_path))
    with TestClient(app, base_url="https://example.test") as client:
        for _ in range(5):
            assert login(client, "wrong-password").status_code == 401
        assert login(client, "wrong-password").status_code == 429


def test_csrf_and_origin_are_required_for_cookie_mutations(tmp_path):
    app = create_app(make_settings(tmp_path))
    with TestClient(app, base_url="https://example.test") as client:
        csrf = login(client).json()["csrf"]
        payload = {"no": 2, "title": "New Line", "department": "decor", "division_id": "wall-decor"}
        assert client.post("/api/admin/categories", json=payload).status_code == 403
        assert client.post("/api/admin/categories", json=payload, headers={"X-CSRF-Token": csrf, "Origin": "https://evil.test"}).status_code == 403
        assert client.post("/api/admin/categories", json=payload, headers={"X-CSRF-Token": csrf, "Origin": "https://example.test"}).status_code == 200


def test_api_key_secret_is_shown_once_and_scopes_are_enforced(tmp_path):
    app = create_app(make_settings(tmp_path))
    with TestClient(app, base_url="https://example.test") as client:
        csrf = login(client).json()["csrf"]
        created = client.post(
            "/api/admin/keys",
            json={"name": "AI reader", "scopes": ["products:read"], "expires_days": 30},
            headers={"X-CSRF-Token": csrf, "Origin": "https://example.test"},
        )
        assert created.status_code == 200
        secret = created.json()["secret"]
        assert secret.startswith("arawali_")

        listed = client.get("/api/admin/keys").json()["keys"]
        assert listed and "secret" not in listed[0]
        assert "secret_hash" not in listed[0]

        who = client.get("/api/v1/whoami", headers={"Authorization": f"Bearer {secret}"})
        assert who.status_code == 200
        assert who.json()["scopes"] == ["products:read"]

        limited = client.post(
            "/api/admin/keys",
            json={"name": "rebuild only", "scopes": ["site:rebuild"], "expires_days": 30},
            headers={"X-CSRF-Token": csrf, "Origin": "https://example.test"},
        ).json()["secret"]
        assert client.get("/api/v1/whoami", headers={"Authorization": f"Bearer {limited}"}).status_code == 403

        key_id = created.json()["id"]
        revoke = client.delete(
            f"/api/admin/keys/{key_id}",
            headers={"X-CSRF-Token": csrf, "Origin": "https://example.test"},
        )
        assert revoke.status_code == 200
        assert client.get("/api/v1/whoami", headers={"Authorization": f"Bearer {secret}"}).status_code == 401


def test_expired_key_is_rejected_and_audit_records_key_events(tmp_path):
    app = create_app(make_settings(tmp_path))
    with TestClient(app, base_url="https://example.test") as client:
        csrf = login(client).json()["csrf"]
        created = client.post(
            "/api/admin/keys",
            json={"name": "expired", "scopes": ["products:read"], "expires_days": 1},
            headers={"X-CSRF-Token": csrf, "Origin": "https://example.test"},
        ).json()
        with app.state.db.connection() as conn:
            conn.execute("UPDATE api_keys SET expires_at=? WHERE id=?", (int(time.time()) - 1, created["id"]))
        assert client.get("/api/v1/whoami", headers={"Authorization": f"Bearer {created['secret']}"}).status_code == 401

        audit = client.get("/api/admin/audit").json()["entries"]
        actions = {entry["action"] for entry in audit}
        assert "api_key.create" in actions
        assert "login" in actions
        assert all("secret" not in json.dumps(entry) for entry in audit)
