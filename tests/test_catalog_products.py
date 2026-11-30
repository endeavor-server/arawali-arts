import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server import catalog_config
from server.catalog_api import create_app


def product(sku="AA-TT-001", name="Test Board", cat=1):
    return {
        "SKU": sku,
        "Product_Name": name,
        "Category": f"Cat {cat:02d}: Tabletop, Serveware & Culinary Woodcraft",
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
    }


def settings(tmp_path: Path):
    project = tmp_path / "project"
    (project / "website").mkdir(parents=True)
    (project / "website" / "products_500.json").write_text(json.dumps([product()]), encoding="utf-8")
    return catalog_config.load_settings({
        "PROJECT_ROOT": str(project),
        "DATA_DIR": str(tmp_path / "data"),
        "ARAWALI_ADMIN_PASSWORD": "a-strong-test-password",
        "ARAWALI_PUBLIC_ORIGIN": "https://example.test",
    })


def fake_publisher(*args, **kwargs):
    return {"status": "success", "release": "test", "output": "", "duration_ms": 1}


def admin_client(tmp_path):
    app = create_app(settings(tmp_path))
    app.state.publisher = fake_publisher
    return TestClient(app, base_url="https://example.test")


def csrf(client):
    return client.post("/api/admin/login", json={"password": "a-strong-test-password"}).json()["csrf"]


def headers(token):
    return {"X-CSRF-Token": token, "Origin": "https://example.test"}


def test_admin_list_create_update_delete_restore_and_export(tmp_path):
    with admin_client(tmp_path) as client:
        token = csrf(client)
        listed = client.get("/api/admin/products")
        assert listed.status_code == 200
        assert listed.json()["total"] == 1

        created = client.post("/api/admin/products", json=product("AA-TT-002", "Second Board"), headers=headers(token))
        assert created.status_code == 200
        record = created.json()["product"]
        assert record["version"] == 1
        assert record["slug"] == "second-board-aa-tt-002"
        assert created.json()["build"]["status"] == "success"

        duplicate = client.post("/api/admin/products", json=product("AA-TT-002"), headers=headers(token))
        assert duplicate.status_code == 409

        updated = client.patch(
            "/api/admin/products/AA-TT-002",
            json={"expected_version": 1, "Product_Name": "Renamed Board"},
            headers=headers(token),
        )
        assert updated.status_code == 200
        assert updated.json()["product"]["version"] == 2
        assert updated.json()["product"]["slug"] == "second-board-aa-tt-002"

        stale = client.patch(
            "/api/admin/products/AA-TT-002",
            json={"expected_version": 1, "MOQ": "120 Pcs"},
            headers=headers(token),
        )
        assert stale.status_code == 409

        deleted = client.delete("/api/admin/products/AA-TT-002?expected_version=2", headers=headers(token))
        assert deleted.status_code == 200
        assert deleted.json()["product"]["status"] == "deleted"
        assert client.get("/api/admin/products?status=active").json()["total"] == 1

        restored = client.post("/api/admin/products/AA-TT-002/restore", headers=headers(token))
        assert restored.status_code == 200
        assert restored.json()["product"]["status"] == "active"

        exported = client.get("/api/admin/export")
        assert exported.status_code == 200
        assert len(exported.json()["products"]) == 2
        assert "AA-TT-002" in exported.json()["manifest"]["products"]


def test_failed_build_is_reported_without_losing_saved_product(tmp_path):
    with admin_client(tmp_path) as client:
        token = csrf(client)
        client.app.state.publisher = lambda *a, **k: {"status": "failed", "error": "boom", "duration_ms": 2}
        created = client.post("/api/admin/products", json=product("AA-TT-003"), headers=headers(token))
        assert created.status_code == 200
        assert created.json()["build"]["status"] == "failed"
        assert client.get("/api/admin/products/AA-TT-003").status_code == 200


def test_locked_build_returns_retryable_conflict_without_losing_product(tmp_path):
    with admin_client(tmp_path) as client:
        token = csrf(client)
        client.app.state.publisher = lambda *a, **k: {"status": "locked", "retryable": True, "error": "busy", "duration_ms": 1}
        response = client.post("/api/admin/products", json=product("AA-TT-005"), headers=headers(token))
        assert response.status_code == 409
        assert response.headers.get("retry-after") == "5"
        assert client.get("/api/admin/products/AA-TT-005").status_code == 200


def test_build_history_and_stats(tmp_path):
    with admin_client(tmp_path) as client:
        token = csrf(client)
        client.post("/api/admin/products", json=product("AA-TT-004"), headers=headers(token))
        stats = client.get("/api/admin/stats")
        assert stats.status_code == 200
        assert stats.json()["products"]["active"] == 2
        builds = client.get("/api/admin/builds")
        assert builds.status_code == 200
        assert builds.json()["builds"][0]["status"] == "success"
