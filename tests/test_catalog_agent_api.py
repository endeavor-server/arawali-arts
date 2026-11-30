import json

from fastapi.testclient import TestClient

from server.catalog_api import create_app
from tests.test_catalog_products import admin_client, csrf, headers, product, settings


def key_for(client, scopes):
    token = csrf(client)
    response = client.post(
        "/api/admin/keys",
        json={"name": "test key", "scopes": scopes, "expires_days": 30},
        headers=headers(token),
    )
    assert response.status_code == 200
    return response.json()["secret"]


def auth(secret):
    return {"Authorization": f"Bearer {secret}"}


def test_agent_read_create_and_scope_enforcement(tmp_path):
    with admin_client(tmp_path) as client:
        secret = key_for(client, ["products:read", "products:write", "site:rebuild", "audit:read"])
        listed = client.get("/api/v1/products", headers=auth(secret))
        assert listed.status_code == 200
        assert listed.json()["total"] == 1

        created = client.post(
            "/api/v1/products",
            json=product("AA-TT-010", "Agent Board"),
            headers={**auth(secret), "Idempotency-Key": "create-1"},
        )
        assert created.status_code == 200
        assert created.json()["product"]["sku"] == "AA-TT-010"
        assert created.json()["build"]["status"] == "success"

        replay = client.post(
            "/api/v1/products",
            json=product("AA-TT-010", "Agent Board"),
            headers={**auth(secret), "Idempotency-Key": "create-1"},
        )
        assert replay.status_code == 200
        assert replay.json()["product"]["sku"] == "AA-TT-010"
        assert client.get("/api/v1/products", headers=auth(secret)).json()["total"] == 2

        conflict = client.post(
            "/api/v1/products",
            json=product("AA-TT-011", "Different Board"),
            headers={**auth(secret), "Idempotency-Key": "create-1"},
        )
        assert conflict.status_code == 409

        read_only = key_for(client, ["products:read"])
        assert client.post("/api/v1/products", json=product("AA-TT-012"), headers=auth(read_only)).status_code == 403


def test_agent_version_conflict_deleted_scope_and_rebuild(tmp_path):
    with admin_client(tmp_path) as client:
        secret = key_for(client, ["products:read", "products:write", "products:read_deleted", "site:rebuild", "audit:read"])
        current = client.get("/api/v1/products/AA-TT-001", headers=auth(secret)).json()["product"]
        assert current["version"] == 1

        updated = client.patch(
            "/api/v1/products/AA-TT-001",
            json={"expected_version": 1, "MOQ": "120 Pcs"},
            headers={**auth(secret), "If-Match": '"1"'},
        )
        assert updated.status_code == 200
        assert updated.json()["product"]["version"] == 2

        stale = client.patch(
            "/api/v1/products/AA-TT-001",
            json={"expected_version": 1, "MOQ": "150 Pcs"},
            headers={**auth(secret), "If-Match": '"1"'},
        )
        assert stale.status_code == 409

        deleted = client.delete("/api/v1/products/AA-TT-001?expected_version=2", headers=auth(secret))
        assert deleted.status_code == 200
        assert client.get("/api/v1/products/AA-TT-001", headers=auth(secret)).status_code == 404
        assert client.get("/api/v1/products/AA-TT-001?include_deleted=true", headers=auth(secret)).status_code == 200

        read_only = key_for(client, ["products:read"])
        assert client.get("/api/v1/products/AA-TT-001?include_deleted=true", headers=auth(read_only)).status_code == 403
        export = client.get("/api/v1/export", headers=auth(read_only)).json()
        assert "deleted" not in export["manifest"]

        rebuild = client.post("/api/v1/rebuild", headers=auth(secret))
        assert rebuild.status_code == 200
        assert rebuild.json()["build"]["status"] == "success"
        assert client.get("/api/v1/builds", headers=auth(secret)).status_code == 200


def test_agent_batch_dry_run_invalid_and_atomic_apply(tmp_path):
    with admin_client(tmp_path) as client:
        secret = key_for(client, ["products:read", "products:write"])
        dry = client.post(
            "/api/v1/batch",
            json={"dry_run": True, "items": [{"op": "create", "data": product("AA-TT-020", "Dry Board")}]},
            headers=auth(secret),
        )
        assert dry.status_code == 200
        assert dry.json()["applied"] is False
        assert client.get("/api/v1/products", headers=auth(secret)).json()["total"] == 1

        invalid = client.post(
            "/api/v1/batch",
            json={
                "dry_run": False,
                "items": [
                    {"op": "create", "data": product("AA-TT-021", "Good Board")},
                    {"op": "create", "data": product("AA-TT-001", "Duplicate Board")},
                ],
            },
            headers=auth(secret),
        )
        assert invalid.status_code == 409
        assert client.get("/api/v1/products", headers=auth(secret)).json()["total"] == 1

        applied = client.post(
            "/api/v1/batch",
            json={
                "dry_run": False,
                "items": [
                    {"op": "create", "data": product("AA-TT-022", "Batch One")},
                    {"op": "create", "data": product("AA-TT-023", "Batch Two")},
                ],
            },
            headers=auth(secret),
        )
        assert applied.status_code == 200
        assert applied.json()["applied"] is True
        assert [item["status"] for item in applied.json()["results"]] == ["created", "created"]
        assert client.get("/api/v1/products", headers=auth(secret)).json()["total"] == 3


def test_agent_rebuild_is_rate_limited(tmp_path):
    with admin_client(tmp_path) as client:
        secret = key_for(client, ["site:rebuild"])
        for _ in range(3):
            assert client.post("/api/v1/rebuild", headers=auth(secret)).status_code == 200
        denied = client.post("/api/v1/rebuild", headers=auth(secret))
        assert denied.status_code == 429
        assert denied.headers.get("retry-after") == "60"


def test_agent_discovery_and_export(tmp_path):
    with admin_client(tmp_path) as client:
        secret = key_for(client, ["products:read"])
        schema = client.get("/api/v1/schema", headers=auth(secret))
        assert schema.status_code == 200
        assert "Product_Name" in schema.json()["properties"]
        assert client.get("/api/v1/openapi.json").status_code == 200
        assert "Arawali" in client.get("/api/v1/llms.txt").text
        export = client.get("/api/v1/export", headers=auth(secret))
        assert export.status_code == 200
        assert export.json()["products"][0]["SKU"] == "AA-TT-001"
