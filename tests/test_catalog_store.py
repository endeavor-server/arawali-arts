import json
import sqlite3
from pathlib import Path

import pytest

from server import catalog_config, catalog_store


def product(sku="AA-TT-001", name="Live-Edge Acacia Board", cat=1, dept="kitchen"):
    return {
        "SKU": sku,
        "Product_Name": name,
        "Category": f"Cat {cat:02d}: Tabletop, Serveware & Culinary Woodcraft",
        "Material_Construction": "Single-slab Acacia timber",
        "Style_Trend": "Organic Modern",
        "Dimensions": "22 x 10 x 0.8 in / 56 x 25 x 2 cm",
        "CBM": "0.003",
        "FOB_Mundra_USD": "$4.80 – $6.20",
        "Western_Retail_USD": "$38 – $48",
        "Target_Buyers": "Williams-Sonoma, Amazon",
        "Image": "../assets/sku_aa_tt_001.jpg",
        "Department": dept,
        "MOQ": "100 Pcs",
        "LeadTime": "45–60 Days (FOB Mundra)",
        "Description": "Handcrafted tabletop piece.",
    }


def make_project(tmp_path: Path, rows=None):
    project = tmp_path / "project"
    (project / "website").mkdir(parents=True)
    rows = rows if rows is not None else [product()]
    (project / "website" / "products_500.json").write_text(json.dumps(rows), encoding="utf-8")
    return project


def settings(project, tmp_path, password="a-strong-test-password"):
    return catalog_config.load_settings(
        {
            "PROJECT_ROOT": str(project),
            "DATA_DIR": str(tmp_path / "data"),
            "ARAWALI_ADMIN_PASSWORD": password,
            "ARAWALI_PUBLIC_ORIGIN": "https://example.test",
        }
    )


def test_settings_fail_closed_without_dedicated_password(tmp_path):
    with pytest.raises(catalog_config.ConfigError):
        catalog_config.load_settings({"PROJECT_ROOT": str(tmp_path), "DATA_DIR": str(tmp_path / "data")})
    with pytest.raises(catalog_config.ConfigError):
        catalog_config.load_settings(
            {"PROJECT_ROOT": str(tmp_path), "DATA_DIR": str(tmp_path / "data"), "ARAWALI_ADMIN_PASSWORD": "short"}
        )


def test_seed_creates_products_categories_and_stable_manifest(tmp_path):
    project = make_project(tmp_path)
    db = catalog_store.Database(settings(project, tmp_path))
    db.initialize()
    assert db.seed_if_empty() is True

    assert db.count_products() == 1
    assert db.list_categories()[0]["division_id"] == "tabletop"
    record = db.get_product("AA-TT-001")
    assert record["status"] == "active"
    assert record["version"] == 1
    assert record["slug"] == "live-edge-acacia-board-aa-tt-001"
    assert record["data"]["Description"] == "Handcrafted tabletop piece."
    assert set(record["data"]) == {
        "SKU", "Product_Name", "Category", "Material_Construction", "Style_Trend", "Dimensions",
        "CBM", "FOB_Mundra_USD", "Western_Retail_USD", "Target_Buyers", "Image", "Department",
        "MOQ", "LeadTime", "Description",
    }
    manifest = db.manifest()
    assert manifest["products"]["AA-TT-001"]["slug"] == "live-edge-acacia-board-aa-tt-001"
    assert "sku_001.html" in manifest["products"]["AA-TT-001"]["aliases"]

    with db.connection() as conn:
        assert conn.execute("PRAGMA journal_mode").fetchone()[0].lower() == "wal"
        assert conn.execute("PRAGMA busy_timeout").fetchone()[0] >= 5000


def test_rename_keeps_slug_and_delete_restore_retains_tombstone(tmp_path):
    project = make_project(tmp_path)
    db = catalog_store.Database(settings(project, tmp_path))
    db.initialize()
    db.seed_if_empty()
    original = db.get_product("AA-TT-001")

    updated = db.update_product(
        "AA-TT-001",
        {"Product_Name": "Renamed Acacia Board"},
        expected_version=1,
        actor="tester",
    )
    assert updated["version"] == 2
    assert updated["slug"] == original["slug"]
    assert updated["data"]["Product_Name"] == "Renamed Acacia Board"

    deleted = db.delete_product("AA-TT-001", expected_version=2, actor="tester")
    assert deleted["status"] == "deleted"
    assert db.export_products() == []
    tombstone = db.manifest()["deleted"]["AA-TT-001"]
    assert tombstone["slug"] == original["slug"]
    assert "sku_001.html" in tombstone["aliases"]

    restored = db.restore_product("AA-TT-001", actor="tester")
    assert restored["status"] == "active"
    assert db.export_products()[0]["SKU"] == "AA-TT-001"


def test_stale_version_and_duplicate_category_identity_are_rejected(tmp_path):
    project = make_project(tmp_path)
    db = catalog_store.Database(settings(project, tmp_path))
    db.initialize()
    db.seed_if_empty()

    db.update_product("AA-TT-001", {"MOQ": "120 Pcs"}, expected_version=1, actor="tester")
    with pytest.raises(catalog_store.ConflictError):
        db.update_product("AA-TT-001", {"MOQ": "150 Pcs"}, expected_version=1, actor="tester")

    with pytest.raises(catalog_store.ConflictError):
        db.create_category(1, "A Different Category", "kitchen", "tabletop")
    created = db.create_category(2, "A New Category", "decor", "wall-decor")
    assert created["no"] == 2


def test_stale_idempotency_rows_are_pruned_and_retryable(tmp_path):
    project = make_project(tmp_path)
    db = catalog_store.Database(settings(project, tmp_path))
    db.initialize()
    db.seed_if_empty()
    with db.connection() as conn:
        conn.execute(
            "INSERT INTO idempotency (actor,key,payload_hash,state,created_at) VALUES ('admin','retry-me','old','in_progress',?)",
            (0,),
        )
    state = db.idempotency_begin("admin", "retry-me", "new")
    assert state == {"state": "new"}


def test_export_reconciles_sqlite_to_runtime_json_and_manifest(tmp_path):
    project = make_project(tmp_path)
    db = catalog_store.Database(settings(project, tmp_path))
    db.initialize()
    db.seed_if_empty()
    runtime_website = tmp_path / "runtime" / "website"
    runtime_website.mkdir(parents=True)

    db.export_to(runtime_website)

    exported = json.loads((runtime_website / "products_500.json").read_text())
    assert exported[0]["SKU"] == "AA-TT-001"
    assert json.loads((runtime_website / "catalog_manifest.json").read_text())["categories"][0]["division_id"] == "tabletop"
