import json
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUILDER = ROOT / "tools" / "build.js"


def product(**overrides):
    row = {
        "SKU": "AA-TT-001",
        "Product_Name": "Unsafe <img src=x onerror=alert(1)> </script><script>alert(1)</script>",
        "Category": "Cat 01: Tabletop & <b>Decor</b>",
        "Material_Construction": "Solid <svg onload=alert(1)> wood",
        "Style_Trend": "Organic Modern",
        "Dimensions": "22\" x 10\" x 0.8\" / 56 x 25 x 2 cm",
        "CBM": "0.003",
        "FOB_Mundra_USD": "$4.80 – $6.20",
        "Western_Retail_USD": "$38 – $48",
        "Target_Buyers": "=HYPERLINK(\"https://evil.example\",\"click\")",
        "Image": "../assets/sku_aa_tt_001.jpg",
        "Department": "kitchen",
        "MOQ": "100 Pcs",
        "LeadTime": "45–60 Days (FOB Mundra)",
        "Description": "Handcrafted </script><script>alert(1)</script> tabletop piece.",
    }
    row.update(overrides)
    return row


def make_project(tmp_path: Path, rows, manifest=None):
    project = tmp_path / "project"
    harness = tmp_path / "harness"
    (project / "website").mkdir(parents=True)
    (project / "assets" / "webp").mkdir(parents=True)
    (harness / "tools").mkdir(parents=True)
    shutil.copy2(BUILDER, harness / "tools" / "build.js")
    (project / "website" / "products_500.json").write_text(json.dumps(rows), encoding="utf-8")
    (project / "website" / "collections.html").write_text(
        '<!doctype html><html><body><div class="lux-collection-grid" id="curatedCollectionsGrid"></div>\n'
        '<!-- VIEW 2: COMPLETE 500-SKU MASTER CATALOG DIRECTORY -->\n'
        '<script src="products-data.js?v=old"></script><script src="app.js?v=old"></script></body></html>',
        encoding="utf-8",
    )
    if manifest is not None:
        (project / "website" / "catalog_manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    return project, harness


def run_builder(project: Path, harness: Path):
    env = os.environ.copy()
    env["ARAWALI_BUILD_ROOT"] = str(project)
    env["ARAWALI_ASSET_ROOT"] = str(project / "assets")
    return subprocess.run(
        ["node", str(harness / "tools" / "build.js")],
        cwd=harness,
        env=env,
        text=True,
        capture_output=True,
        timeout=30,
    )


def test_builder_can_run_twice_against_its_own_taxonomy_output(tmp_path):
    project, harness = make_project(tmp_path, [product()])
    (project / "website" / "catalog.html").write_text(
        "<script>\n      const divisions = [\n"
        "        { id: 'tabletop', name: 'Old', prefixes: ['Cat 01'] }\n"
        "      ];\n</script>",
        encoding="utf-8",
    )
    assert run_builder(project, harness).returncode == 0
    second = run_builder(project, harness)
    assert second.returncode == 0, second.stderr


def test_builder_uses_runtime_root_and_neutralizes_hostile_output(tmp_path):
    manifest = {
        "products": {
            "AA-TT-001": {
                "slug": "stable-tabletop-aa-tt-001",
                "aliases": ["sku_001.html", "aa-tt-001.html"],
            }
        },
        "deleted": {
            "AA-OLD-001": {
                "slug": "retired-product-aa-old-001",
                "aliases": ["sku_002.html"],
            }
        },
        "categories": [
            {"no": 1, "title": "Tabletop & <b>Decor</b>", "department": "kitchen"}
        ],
    }
    project, harness = make_project(tmp_path, [product()], manifest)

    result = run_builder(project, harness)

    assert result.returncode == 0, result.stderr
    page = project / "website" / "p" / "stable-tabletop-aa-tt-001.html"
    assert page.exists(), "manifest slug was not used for the canonical product URL"
    html = page.read_text(encoding="utf-8")
    assert "<img src=x onerror=alert(1)>" not in html
    assert "<script>alert(1)</script>" not in html
    assert "&lt;img src=x onerror=alert(1)&gt;" in html
    assert "&lt;svg onload=alert(1)&gt;" in html

    alias = (project / "website" / "p" / "sku_001.html").read_text(encoding="utf-8")
    assert "stable-tabletop-aa-tt-001.html" in alias
    deleted_alias = (project / "website" / "p" / "sku_002.html").read_text(encoding="utf-8")
    assert "removed=AA-OLD-001" in deleted_alias
    assert "stable-tabletop-aa-tt-001.html" not in deleted_alias

    csv = (project / "website" / "downloads" / "arawali-wholesale-price-list-2026.csv").read_text(
        encoding="utf-8-sig"
    )
    assert "'=HYPERLINK" in csv

    collections = (project / "website" / "collections.html").read_text(encoding="utf-8")
    assert "1 SKUs" in collections
    assert "Tabletop &amp; &lt;b&gt;Decor&lt;/b&gt;" in collections
    assert "Tabletop & <b>Decor</b>" not in collections
    assert "v=old" not in collections
    assert "products-data.js?v=" in collections
    assert "app.js?v=" in collections

    robots = (project / "website" / "robots.txt").read_text(encoding="utf-8")
    assert "Disallow: /admin/" in robots
    assert "Disallow: /api/" in robots
