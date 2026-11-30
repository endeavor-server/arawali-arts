import json
import sqlite3
import threading
from pathlib import Path

import pytest

from server import catalog_backup, catalog_publish


FAKE_BUILDER = r"""
const fs = require('fs');
const path = require('path');
const root = process.env.ARAWALI_BUILD_ROOT;
const assets = process.env.ARAWALI_ASSET_ROOT;
const mode = process.env.FAKE_BUILD_MODE || 'ok';
if (mode === 'fail') {
  console.error('intentional build failure');
  process.exit(2);
}
if (mode === 'slow') {
  setTimeout(() => process.exit(0), 5000);
} else {
  if (mode === 'missing') {
    fs.rmSync(path.join(root, 'website', 'products-data.js'), { force: true });
    fs.rmSync(path.join(root, 'website', 'p'), { recursive: true, force: true });
  } else {
    fs.mkdirSync(path.join(root, 'website', 'p'), { recursive: true });
    fs.writeFileSync(path.join(root, 'website', 'p', 'test.html'), 'product');
    fs.writeFileSync(path.join(root, 'website', 'products-data.js'), 'window.__BUILD_OK__ = true;\n');
    fs.writeFileSync(path.join(root, 'website', 'build-marker.txt'), mode);
  }
  fs.writeFileSync(path.join(root, 'website', 'asset-check.txt'), fs.existsSync(path.join(assets, 'sku.jpg')) ? 'yes' : 'no');
  fs.writeFileSync(path.join(root, 'website', 'upload-check.txt'), fs.existsSync(path.join(assets, 'uploads', 'pic.jpg')) ? 'yes' : 'no');
}
"""


def make_repo(tmp_path: Path) -> Path:
    repo = tmp_path / "repo"
    (repo / "tools").mkdir(parents=True)
    (repo / "website").mkdir(parents=True)
    (repo / "assets" / "webp").mkdir(parents=True)
    (repo / "tools" / "build.js").write_text(FAKE_BUILDER, encoding="utf-8")
    (repo / "website" / "index.html").write_text("repo seed", encoding="utf-8")
    (repo / "assets" / "sku.jpg").write_bytes(b"image")
    (repo / "assets" / "webp" / "sku.webp").write_bytes(b"webp")
    return repo


def product():
    return {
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
    }


def manifest():
    return {
        "products": {"AA-TT-001": {"slug": "test-board-aa-tt-001", "aliases": ["sku_001.html"]}},
        "deleted": {},
        "categories": [{"no": 1, "title": "Tabletop, Serveware & Culinary Woodcraft", "department": "kitchen", "division_id": "kitchen-tabletop"}],
    }


def test_publish_creates_versioned_release_and_atomic_current_symlink(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    runtime = tmp_path / "runtime"
    monkeypatch.delenv("FAKE_BUILD_MODE", raising=False)

    first = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)

    assert first["status"] == "success"
    current = runtime / "current"
    assert current.is_symlink()
    first_target = current.resolve()
    assert first_target.parent.name == "releases"
    assert (first_target / "website" / "products-data.js").exists()
    assert (first_target / "website" / "asset-check.txt").read_text() == "yes"
    assert (first_target / "website" / "upload-check.txt").read_text() == "no"
    assert json.loads((first_target / "website" / "products_500.json").read_text())[0]["SKU"] == "AA-TT-001"
    assert json.loads((first_target / "website" / "catalog_manifest.json").read_text())["categories"][0]["division_id"] == "kitchen-tabletop"

    (first_target / "assets" / "uploads").mkdir(parents=True, exist_ok=True)
    (first_target / "assets" / "uploads" / "pic.jpg").write_bytes(b"upload")

    second = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)

    assert second["status"] == "success"
    assert current.resolve() != first_target
    assert (current.resolve() / "website" / "upload-check.txt").read_text() == "yes"
    assert len(list((runtime / "releases").iterdir())) == 2


def test_old_releases_are_pruned_but_current_is_kept(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    runtime = tmp_path / "runtime"
    monkeypatch.delenv("FAKE_BUILD_MODE", raising=False)
    for _ in range(7):
        assert catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)["status"] == "success"
    releases = [path for path in (runtime / "releases").iterdir() if path.is_dir()]
    assert len(releases) <= 5
    assert (runtime / "current").resolve() in [path.resolve() for path in releases]


def test_failed_or_timed_out_build_preserves_current_release(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    runtime = tmp_path / "runtime"
    monkeypatch.delenv("FAKE_BUILD_MODE", raising=False)
    assert catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)["status"] == "success"
    before = (runtime / "current").resolve()
    marker = (before / "website" / "build-marker.txt").read_text()
    release_count = len(list((runtime / "releases").iterdir()))

    monkeypatch.setenv("FAKE_BUILD_MODE", "fail")
    failed = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)
    assert failed["status"] == "failed"
    assert (runtime / "current").resolve() == before
    assert (before / "website" / "build-marker.txt").read_text() == marker

    monkeypatch.setenv("FAKE_BUILD_MODE", "missing")
    missing = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)
    assert missing["status"] == "failed"
    assert (runtime / "current").resolve() == before

    monkeypatch.setenv("FAKE_BUILD_MODE", "slow")
    timed_out = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=0.2)
    assert timed_out["status"] == "failed"
    assert (runtime / "current").resolve() == before
    assert len(list((runtime / "releases").iterdir())) == release_count


def test_runtime_media_is_copied_into_the_release(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    runtime = tmp_path / "runtime"
    media = runtime / "media" / "uploads"
    media.mkdir(parents=True)
    (media / "pic.jpg").write_bytes(b"upload")
    monkeypatch.delenv("FAKE_BUILD_MODE", raising=False)
    result = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10)
    assert result["status"] == "success"
    assert (runtime / "current" / "assets" / "uploads" / "pic.jpg").read_bytes() == b"upload"


def test_snapshot_callables_run_after_lock_is_held(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    runtime = tmp_path / "runtime"
    called = {"products": False, "manifest": False}

    def products():
        called["products"] = catalog_publish.BUILD_LOCK.locked()
        return [product()]

    def manifest_value():
        called["manifest"] = catalog_publish.BUILD_LOCK.locked()
        return {
            "products": {"AA-TT-001": {"slug": "test-board-aa-tt-001", "aliases": ["sku_001.html"]}},
            "deleted": {},
            "categories": [{"no": 1, "title": "Tabletop, Serveware & Culinary Woodcraft", "department": "kitchen", "division_id": "tabletop"}],
        }

    result = catalog_publish.publish_site(runtime, repo, products, manifest_value, timeout=10)
    assert result["status"] == "success"
    assert called == {"products": True, "manifest": True}


def test_lock_contention_returns_retryable_result(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    runtime = tmp_path / "runtime"
    monkeypatch.delenv("FAKE_BUILD_MODE", raising=False)
    assert catalog_publish.BUILD_LOCK.acquire(timeout=1)
    try:
        result = catalog_publish.publish_site(runtime, repo, [product()], manifest(), timeout=10, lock_timeout=0.05)
    finally:
        catalog_publish.BUILD_LOCK.release()
    assert result["status"] == "locked"
    assert result["retryable"] is True
    assert not (runtime / "current").exists()


def test_backup_restore_round_trips_sqlite_and_media(tmp_path):
    data = tmp_path / "data"
    data.mkdir()
    db = data / "catalog.db"
    with sqlite3.connect(db) as conn:
        conn.execute("CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT)")
        conn.execute("INSERT INTO items (name) VALUES ('before')")
    media = data / "media"
    media.mkdir()
    (media / "pic.jpg").write_bytes(b"original")

    backup = tmp_path / "backup"
    catalog_backup.backup_all(data, backup)
    assert (backup / "catalog.db").exists()
    assert (backup / "media" / "pic.jpg").read_bytes() == b"original"

    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO items (name) VALUES ('after')")
    (media / "pic.jpg").write_bytes(b"changed")

    catalog_backup.restore_all(backup, data)
    with sqlite3.connect(db) as conn:
        rows = [row[0] for row in conn.execute("SELECT name FROM items ORDER BY id")]
    assert rows == ["before"]
    assert (media / "pic.jpg").read_bytes() == b"original"
