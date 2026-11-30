"""SQLite catalog store with stable URLs, taxonomy, audit, and exports."""

from __future__ import annotations

import json
import os
import re
import sqlite3
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator, Literal

from pydantic import BaseModel, ConfigDict, field_validator

from .catalog_config import Settings

CATEGORY_RE = re.compile(r"^Cat\s*(\d{2}):\s*(.+)$")
SKU_RE = re.compile(r"^[A-Z0-9][A-Z0-9-]{2,31}$")
IMAGE_RE = re.compile(r"^\.\./assets/(?:uploads/)?[A-Za-z0-9._/-]+\.(?:jpg|jpeg|png|webp)$")
DEPARTMENTS = ("furniture", "kitchen", "decor", "lifestyle")
DIVISIONS = {
    "living-dining", "case-goods", "tabletop", "wall-decor",
    "lighting-hearth", "garden-outdoor", "office-vanity", "kids-leisure",
}
DIVISION_BY_CAT = {
    3: "living-dining", 5: "living-dining", 14: "living-dining", 33: "living-dining", 47: "living-dining",
    4: "case-goods", 7: "case-goods", 13: "case-goods", 25: "case-goods", 28: "case-goods", 31: "case-goods", 44: "case-goods",
    1: "tabletop", 9: "tabletop", 15: "tabletop", 22: "tabletop", 24: "tabletop", 37: "tabletop", 40: "tabletop",
    2: "wall-decor", 16: "wall-decor", 38: "wall-decor", 39: "wall-decor", 45: "wall-decor", 48: "wall-decor",
    6: "lighting-hearth", 12: "lighting-hearth", 26: "lighting-hearth", 35: "lighting-hearth", 41: "lighting-hearth",
    10: "garden-outdoor", 23: "garden-outdoor", 30: "garden-outdoor", 34: "garden-outdoor", 43: "garden-outdoor", 50: "garden-outdoor",
    8: "office-vanity", 11: "office-vanity", 29: "office-vanity", 32: "office-vanity", 36: "office-vanity", 42: "office-vanity",
    17: "kids-leisure", 18: "kids-leisure", 19: "kids-leisure", 20: "kids-leisure", 21: "kids-leisure", 27: "kids-leisure", 46: "kids-leisure", 49: "kids-leisure",
}
DEPT_FALLBACK_DIVISION = {
    "furniture": "living-dining",
    "kitchen": "tabletop",
    "decor": "wall-decor",
    "lifestyle": "office-vanity",
}


class StoreError(RuntimeError):
    pass


class ValidationError(StoreError):
    pass


class ConflictError(StoreError):
    pass


class NotFoundError(StoreError):
    pass


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def slugify(value: str) -> str:
    text = str(value or "").lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text[:70] or "product"


def parse_category(value: str) -> tuple[int, str]:
    match = CATEGORY_RE.match(str(value or ""))
    if not match:
        raise ValidationError("Category must look like 'Cat 01: Tabletop, Serveware & Culinary Woodcraft'")
    return int(match.group(1)), match.group(2).strip()


class Product(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    SKU: str
    Product_Name: str
    Category: str
    Material_Construction: str
    Style_Trend: str
    Dimensions: str
    CBM: str
    FOB_Mundra_USD: str
    Western_Retail_USD: str
    Target_Buyers: str
    Image: str
    Department: Literal["furniture", "kitchen", "decor", "lifestyle"]
    MOQ: str
    LeadTime: str
    Description: str

    @field_validator("SKU")
    @classmethod
    def valid_sku(cls, value: str) -> str:
        value = value.strip().upper()
        if not SKU_RE.match(value):
            raise ValueError("SKU must be 3–32 uppercase letters, digits, or hyphens")
        return value

    @field_validator("Product_Name")
    @classmethod
    def product_name(cls, value: str) -> str:
        if not 3 <= len(value) <= 160:
            raise ValueError("Product_Name must be 3–160 characters")
        if "\x00" in value:
            raise ValueError("text cannot contain NUL")
        return value

    @field_validator("Material_Construction", "Style_Trend", "Dimensions", "LeadTime", "Description")
    @classmethod
    def nonempty_text(cls, value: str) -> str:
        if not value or len(value) > 2000:
            raise ValueError("text must be non-empty and at most 2000 characters")
        if "\x00" in value:
            raise ValueError("text cannot contain NUL")
        return value

    @field_validator("Target_Buyers")
    @classmethod
    def buyers(cls, value: str) -> str:
        if not value or len(value) > 300:
            raise ValueError("Target_Buyers must be 1–300 characters")
        return value

    @field_validator("Category")
    @classmethod
    def category(cls, value: str) -> str:
        no, title = parse_category(value)
        if no < 1 or no > 99 or len(title) > 160:
            raise ValueError("Category number/title is out of range")
        return f"Cat {no:02d}: {title}"

    @field_validator("CBM")
    @classmethod
    def cbm(cls, value: str) -> str:
        try:
            number = float(value)
        except (TypeError, ValueError):
            raise ValueError("CBM must be numeric")
        if not 0 < number <= 100:
            raise ValueError("CBM must be greater than 0 and at most 100")
        return str(value)

    @field_validator("FOB_Mundra_USD", "Western_Retail_USD")
    @classmethod
    def money_range(cls, value: str) -> str:
        if not value or len(value) > 100 or not re.search(r"\d", value):
            raise ValueError("price fields must contain a numeric value")
        return value

    @field_validator("MOQ")
    @classmethod
    def moq(cls, value: str) -> str:
        match = re.search(r"\d+", value or "")
        if not match or int(match.group()) <= 0:
            raise ValueError("MOQ must contain a positive integer")
        return value

    @field_validator("Image")
    @classmethod
    def image(cls, value: str) -> str:
        if not IMAGE_RE.match(value) or ".." in value.replace("../", "", 1):
            raise ValueError("Image must be a safe relative path under ../assets/")
        return value


SCHEMA = """
CREATE TABLE IF NOT EXISTS products (
  sku TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  data_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','deleted')),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS categories (
  no INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  division_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_aliases (
  alias TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('legacy','canonical','positional')),
  FOREIGN KEY(sku) REFERENCES products(sku)
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  csrf_token TEXT NOT NULL,
  auth_version TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,
  secret_hash TEXT NOT NULL,
  scopes_json TEXT NOT NULL,
  expires_at INTEGER,
  last_used_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  detail_json TEXT NOT NULL,
  request_id TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS builds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  status TEXT NOT NULL,
  trigger TEXT NOT NULL,
  actor TEXT NOT NULL,
  output TEXT NOT NULL,
  duration_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS idempotency (
  actor TEXT NOT NULL,
  key TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('in_progress','complete')),
  status INTEGER,
  response_json TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(actor, key)
);
"""


class Database:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.path = settings.db_path

    @contextmanager
    def connection(self) -> Iterator[sqlite3.Connection]:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.path, timeout=5)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA busy_timeout=5000")
        conn.execute("PRAGMA foreign_keys=ON")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def initialize(self) -> None:
        with self.connection() as conn:
            conn.executescript(SCHEMA)

    def seed_if_empty(self) -> bool:
        with self.connection() as conn:
            if conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]:
                return False
            source = self.settings.project_root / "website" / "products_500.json"
            rows = json.loads(source.read_text(encoding="utf-8"))
            products = [Product.model_validate(row) for row in rows]
            category_rows: dict[int, dict[str, Any]] = {}
            for item in products:
                no, title = parse_category(item.Category)
                existing = category_rows.get(no)
                if existing and (existing["title"] != title or existing["department"] != item.Department):
                    raise ConflictError(f"Category {no} has conflicting title or department")
                category_rows[no] = {
                    "title": title,
                    "department": item.Department,
                    "division_id": DIVISION_BY_CAT.get(no, DEPT_FALLBACK_DIVISION[item.Department]),
                }
            stamp = now()
            for no, category in sorted(category_rows.items()):
                conn.execute(
                    "INSERT INTO categories (no,title,department,division_id,created_at) VALUES (?,?,?,?,?)",
                    (no, category["title"], category["department"], category["division_id"], stamp),
                )
            for index, item in enumerate(products, start=1):
                slug = self._unique_slug(conn, f"{slugify(item.Product_Name)}-{item.SKU.lower()}")
                conn.execute(
                    "INSERT INTO products (sku,slug,data_json,status,version,created_at,updated_at) VALUES (?,?,?,?,1,?,?)",
                    (item.SKU, slug, item.model_dump_json(), "active", stamp, stamp),
                )
                sku_slug = item.SKU.lower()
                aliases = [
                    (f"sku_{index:03d}.html", "positional"),
                    (f"{sku_slug}.html", "legacy"),
                    (f"sku_{sku_slug.replace('-', '_')}.html", "legacy"),
                ]
                self._insert_aliases(conn, item.SKU, aliases)
            self._audit(conn, "system", "seed", "catalog", None, {"products": len(products), "categories": len(category_rows)})
            return True

    def _unique_slug(self, conn: sqlite3.Connection, base: str) -> str:
        candidate = base
        counter = 2
        while conn.execute("SELECT 1 FROM products WHERE slug=?", (candidate,)).fetchone():
            candidate = f"{base}-{counter}"
            counter += 1
        return candidate

    def _insert_aliases(self, conn: sqlite3.Connection, sku: str, aliases: list[tuple[str, str]]) -> None:
        for alias, kind in aliases:
            if not re.match(r"^[a-z0-9][a-z0-9._-]*\.html$", alias) or ".." in alias:
                raise ValidationError(f"Unsafe alias: {alias}")
            existing = conn.execute("SELECT sku FROM product_aliases WHERE alias=?", (alias,)).fetchone()
            if existing and existing["sku"] != sku:
                raise ConflictError(f"Alias {alias} already belongs to {existing['sku']}")
            conn.execute(
                "INSERT OR IGNORE INTO product_aliases (alias,sku,kind) VALUES (?,?,?)",
                (alias, sku, kind),
            )

    def _category(self, conn: sqlite3.Connection, category: str, department: str) -> sqlite3.Row:
        no, title = parse_category(category)
        row = conn.execute("SELECT * FROM categories WHERE no=?", (no,)).fetchone()
        if not row:
            raise ValidationError(f"Category {no} is not registered")
        if row["title"] != title or row["department"] != department:
            raise ConflictError(f"Category {no} does not match the registered title/department")
        return row

    def _record(self, row: sqlite3.Row, aliases: list[str] | None = None) -> dict[str, Any]:
        return {
            "sku": row["sku"],
            "slug": row["slug"],
            "status": row["status"],
            "version": row["version"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
            "deleted_at": row["deleted_at"],
            "data": json.loads(row["data_json"]),
            "aliases": aliases or [],
        }

    def _aliases(self, conn: sqlite3.Connection, sku: str) -> list[str]:
        return [row["alias"] for row in conn.execute("SELECT alias FROM product_aliases WHERE sku=? ORDER BY alias", (sku,))]

    def count_products(self, status: str = "active") -> int:
        with self.connection() as conn:
            if status == "all":
                return conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
            return conn.execute("SELECT COUNT(*) FROM products WHERE status=?", (status,)).fetchone()[0]

    def list_categories(self) -> list[dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT * FROM categories ORDER BY no").fetchall()
            return [dict(row) for row in rows]

    def create_category(self, no: int, title: str, department: str, division_id: str, actor: str = "admin") -> dict[str, Any]:
        if no < 1 or no > 99 or len(title) > 160 or department not in DEPARTMENTS or division_id not in DIVISIONS:
            raise ValidationError("invalid category metadata")
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM categories WHERE no=?", (no,)).fetchone()
            if row:
                if row["title"] == title and row["department"] == department and row["division_id"] == division_id:
                    return dict(row)
                raise ConflictError(f"Category {no} already has different metadata")
            conn.execute(
                "INSERT INTO categories (no,title,department,division_id,created_at) VALUES (?,?,?,?,?)",
                (no, title, department, division_id, now()),
            )
            self._audit(conn, actor, "category.create", "category", str(no), {"title": title, "department": department, "division_id": division_id})
            return dict(conn.execute("SELECT * FROM categories WHERE no=?", (no,)).fetchone())

    def create_product(self, data: dict[str, Any], actor: str = "admin") -> dict[str, Any]:
        item = Product.model_validate(data)
        with self.connection() as conn:
            if conn.execute("SELECT 1 FROM products WHERE sku=?", (item.SKU,)).fetchone():
                raise ConflictError(f"SKU {item.SKU} already exists")
            self._category(conn, item.Category, item.Department)
            slug = self._unique_slug(conn, f"{slugify(item.Product_Name)}-{item.SKU.lower()}")
            stamp = now()
            conn.execute(
                "INSERT INTO products (sku,slug,data_json,status,version,created_at,updated_at) VALUES (?,?,?,?,1,?,?)",
                (item.SKU, slug, item.model_dump_json(), "active", stamp, stamp),
            )
            sku_slug = item.SKU.lower()
            self._insert_aliases(conn, item.SKU, [
                (f"{sku_slug}.html", "legacy"),
                (f"sku_{sku_slug.replace('-', '_')}.html", "legacy"),
            ])
            self._audit(conn, actor, "product.create", "product", item.SKU, {"slug": slug})
            return self._record(conn.execute("SELECT * FROM products WHERE sku=?", (item.SKU,)).fetchone(), self._aliases(conn, item.SKU))

    def get_product(self, sku: str, include_deleted: bool = False) -> dict[str, Any]:
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM products WHERE sku=?", (sku.upper(),)).fetchone()
            if not row or (row["status"] == "deleted" and not include_deleted):
                raise NotFoundError(f"Product {sku} not found")
            return self._record(row, self._aliases(conn, row["sku"]))

    def update_product(self, sku: str, patch: dict[str, Any], expected_version: int, actor: str = "admin") -> dict[str, Any]:
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM products WHERE sku=?", (sku.upper(),)).fetchone()
            if not row:
                raise NotFoundError(f"Product {sku} not found")
            if row["version"] != expected_version:
                raise ConflictError(f"Version conflict: expected {expected_version}, current {row['version']}")
            if "SKU" in patch and patch["SKU"].upper() != row["sku"]:
                raise ValidationError("SKU is immutable")
            current = json.loads(row["data_json"])
            merged = {**current, **patch, "SKU": row["sku"]}
            item = Product.model_validate(merged)
            self._category(conn, item.Category, item.Department)
            cursor = conn.execute(
                "UPDATE products SET data_json=?, version=version+1, updated_at=? WHERE sku=? AND version=?",
                (item.model_dump_json(), now(), row["sku"], expected_version),
            )
            if cursor.rowcount != 1:
                raise ConflictError(f"Version conflict while updating {row['sku']}")
            self._audit(conn, actor, "product.update", "product", row["sku"], {"from_version": expected_version, "fields": sorted(patch)})
            updated = conn.execute("SELECT * FROM products WHERE sku=?", (row["sku"],)).fetchone()
            return self._record(updated, self._aliases(conn, row["sku"]))

    def delete_product(self, sku: str, expected_version: int, actor: str = "admin") -> dict[str, Any]:
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM products WHERE sku=?", (sku.upper(),)).fetchone()
            if not row:
                raise NotFoundError(f"Product {sku} not found")
            if row["version"] != expected_version:
                raise ConflictError(f"Version conflict: expected {expected_version}, current {row['version']}")
            stamp = now()
            cursor = conn.execute(
                "UPDATE products SET status='deleted', deleted_at=?, updated_at=?, version=version+1 WHERE sku=? AND version=?",
                (stamp, stamp, row["sku"], expected_version),
            )
            if cursor.rowcount != 1:
                raise ConflictError(f"Version conflict while deleting {row['sku']}")
            self._audit(conn, actor, "product.delete", "product", row["sku"], {"from_version": expected_version})
            updated = conn.execute("SELECT * FROM products WHERE sku=?", (row["sku"],)).fetchone()
            return self._record(updated, self._aliases(conn, row["sku"]))

    def restore_product(self, sku: str, actor: str = "admin") -> dict[str, Any]:
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM products WHERE sku=?", (sku.upper(),)).fetchone()
            if not row:
                raise NotFoundError(f"Product {sku} not found")
            if row["status"] == "active":
                return self._record(row, self._aliases(conn, row["sku"]))
            conn.execute(
                "UPDATE products SET status='active', deleted_at=NULL, updated_at=?, version=version+1 WHERE sku=?",
                (now(), row["sku"]),
            )
            self._audit(conn, actor, "product.restore", "product", row["sku"], {})
            updated = conn.execute("SELECT * FROM products WHERE sku=?", (row["sku"],)).fetchone()
            return self._record(updated, self._aliases(conn, row["sku"]))

    def apply_batch(self, items: list[dict[str, Any]], actor: str = "admin", dry_run: bool = False) -> list[dict[str, Any]]:
        """Validate every operation first, then apply all of them in one transaction."""
        if not items or len(items) > 100:
            raise ValidationError("batch must contain 1–100 items")
        with self.connection() as conn:
            conn.execute("BEGIN IMMEDIATE")
            rows = {row["sku"]: row for row in conn.execute("SELECT * FROM products").fetchall()}
            staged_slugs = {row["slug"] for row in rows.values()}
            prepared: list[dict[str, Any]] = []
            for index, item in enumerate(items):
                op = str(item.get("op") or "").lower()
                data = item.get("data") if isinstance(item.get("data"), dict) else None
                sku = str((data or {}).get("SKU") or item.get("sku") or "").upper()
                if not sku:
                    raise ValidationError(f"item {index} is missing SKU")
                row = rows.get(sku)
                if op == "create":
                    if row:
                        raise ConflictError(f"item {index}: SKU {sku} already exists")
                    product = Product.model_validate(data or {})
                    self._category(conn, product.Category, product.Department)
                    base = f"{slugify(product.Product_Name)}-{product.SKU.lower()}"
                    slug = base
                    counter = 2
                    while slug in staged_slugs:
                        slug = f"{base}-{counter}"
                        counter += 1
                    staged_slugs.add(slug)
                    prepared.append({"op": op, "product": product, "slug": slug, "index": index})
                    rows[sku] = {"sku": sku, "slug": slug, "data_json": product.model_dump_json(), "status": "active", "version": 1}
                elif op == "update":
                    if not row:
                        raise NotFoundError(f"item {index}: SKU {sku} not found")
                    expected = int(item.get("expected_version") or 0)
                    if expected != row["version"]:
                        raise ConflictError(f"item {index}: version conflict for {sku}")
                    merged = {**json.loads(row["data_json"]), **(data or {}), "SKU": sku}
                    product = Product.model_validate(merged)
                    self._category(conn, product.Category, product.Department)
                    prepared.append({"op": op, "product": product, "index": index, "expected": expected})
                    rows[sku] = {**row, "data_json": product.model_dump_json(), "version": expected + 1}
                elif op == "delete":
                    if not row:
                        raise NotFoundError(f"item {index}: SKU {sku} not found")
                    expected = int(item.get("expected_version") or 0)
                    if expected != row["version"]:
                        raise ConflictError(f"item {index}: version conflict for {sku}")
                    prepared.append({"op": op, "index": index, "expected": expected, "sku": sku})
                    rows[sku] = {**row, "status": "deleted", "version": expected + 1}
                elif op == "restore":
                    if not row:
                        raise NotFoundError(f"item {index}: SKU {sku} not found")
                    prepared.append({"op": op, "index": index, "sku": sku})
                    rows[sku] = {**row, "status": "active", "version": row["version"] + 1}
                else:
                    raise ValidationError(f"item {index}: unsupported op {op!r}")

            if dry_run:
                return [{"index": item["index"], "op": item["op"], "sku": (item.get("product").SKU if item.get("product") else item.get("sku")), "status": "valid"} for item in prepared]

            results = []
            for item in prepared:
                op = item["op"]
                if op == "create":
                    product = item["product"]
                    stamp = now()
                    conn.execute(
                        "INSERT INTO products (sku,slug,data_json,status,version,created_at,updated_at) VALUES (?,?,?,?,1,?,?)",
                        (product.SKU, item["slug"], product.model_dump_json(), "active", stamp, stamp),
                    )
                    sku_slug = product.SKU.lower()
                    self._insert_aliases(conn, product.SKU, [
                        (f"{sku_slug}.html", "legacy"),
                        (f"sku_{sku_slug.replace('-', '_')}.html", "legacy"),
                    ])
                    self._audit(conn, actor, "product.create", "product", product.SKU, {"slug": item["slug"]})
                    results.append({"index": item["index"], "op": op, "sku": product.SKU, "status": "created"})
                elif op == "update":
                    product = item["product"]
                    cursor = conn.execute(
                        "UPDATE products SET data_json=?, version=version+1, updated_at=? WHERE sku=? AND version=?",
                        (product.model_dump_json(), now(), product.SKU, item["expected"]),
                    )
                    if cursor.rowcount != 1:
                        raise ConflictError(f"Version conflict while updating {product.SKU}")
                    self._audit(conn, actor, "product.update", "product", product.SKU, {"from_version": item["expected"]})
                    results.append({"index": item["index"], "op": op, "sku": product.SKU, "status": "updated"})
                elif op == "delete":
                    stamp = now()
                    cursor = conn.execute(
                        "UPDATE products SET status='deleted', deleted_at=?, updated_at=?, version=version+1 WHERE sku=? AND version=?",
                        (stamp, stamp, item["sku"], item["expected"]),
                    )
                    if cursor.rowcount != 1:
                        raise ConflictError(f"Version conflict while deleting {item['sku']}")
                    self._audit(conn, actor, "product.delete", "product", item["sku"], {"from_version": item["expected"]})
                    results.append({"index": item["index"], "op": op, "sku": item["sku"], "status": "deleted"})
                else:
                    conn.execute(
                        "UPDATE products SET status='active', deleted_at=NULL, updated_at=?, version=version+1 WHERE sku=?",
                        (now(), item["sku"]),
                    )
                    self._audit(conn, actor, "product.restore", "product", item["sku"], {})
                    results.append({"index": item["index"], "op": op, "sku": item["sku"], "status": "restored"})
            return results

    def list_products(
        self,
        *,
        q: str = "",
        department: str | None = None,
        category_no: int | None = None,
        status: str = "active",
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[dict[str, Any]], int]:
        clauses = []
        params: list[Any] = []
        if status != "all":
            clauses.append("status=?")
            params.append(status)
        if department:
            clauses.append("json_extract(data_json,'$.Department')=?")
            params.append(department)
        if category_no is not None:
            clauses.append("json_extract(data_json,'$.Category') LIKE ?")
            params.append(f"Cat {category_no:02d}:%")
        if q:
            clauses.append("(sku LIKE ? OR data_json LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%"])
        where = " WHERE " + " AND ".join(clauses) if clauses else ""
        with self.connection() as conn:
            total = conn.execute(f"SELECT COUNT(*) FROM products{where}", params).fetchone()[0]
            rows = conn.execute(
                f"SELECT * FROM products{where} ORDER BY sku LIMIT ? OFFSET ?",
                [*params, max(1, min(limit, 200)), max(0, offset)],
            ).fetchall()
            return [self._record(row, self._aliases(conn, row["sku"])) for row in rows], total

    def export_products(self) -> list[dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT data_json FROM products WHERE status='active' ORDER BY sku").fetchall()
            return [json.loads(row["data_json"]) for row in rows]

    def manifest(self) -> dict[str, Any]:
        with self.connection() as conn:
            active = conn.execute("SELECT sku,slug FROM products WHERE status='active' ORDER BY sku").fetchall()
            deleted = conn.execute("SELECT sku,slug FROM products WHERE status='deleted' ORDER BY sku").fetchall()
            categories = [dict(row) for row in conn.execute("SELECT no,title,department,division_id FROM categories ORDER BY no")]
            return {
                "generated": now(),
                "products": {row["sku"]: {"slug": row["slug"], "aliases": self._aliases(conn, row["sku"])} for row in active},
                "deleted": {row["sku"]: {"slug": row["slug"], "aliases": self._aliases(conn, row["sku"])} for row in deleted},
                "categories": categories,
            }

    def export_to(self, website_dir: str | Path) -> None:
        website = Path(website_dir)
        website.mkdir(parents=True, exist_ok=True)
        for name, value in (
            ("products_500.json", self.export_products()),
            ("catalog_manifest.json", self.manifest()),
        ):
            target = website / name
            tmp = target.with_name(target.name + ".tmp")
            tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            os.replace(tmp, target)

    def _audit(self, conn: sqlite3.Connection, actor: str, action: str, entity: str, entity_id: str | None, detail: dict[str, Any]) -> None:
        conn.execute(
            "INSERT INTO audit_log (at,actor,action,entity,entity_id,detail_json,request_id) VALUES (?,?,?,?,?,?,?)",
            (now(), actor, action, entity, entity_id, json.dumps(detail, ensure_ascii=False), uuid.uuid4().hex[:12]),
        )

    def idempotency_begin(self, actor: str, key: str, payload_hash: str) -> dict[str, Any] | None:
        if not key:
            return None
        current = int(time.time())
        with self.connection() as conn:
            conn.execute(
                "DELETE FROM idempotency WHERE created_at < ? OR (state='in_progress' AND created_at < ?)",
                (current - 86400, current - 900),
            )
            try:
                conn.execute(
                    "INSERT INTO idempotency (actor,key,payload_hash,state,created_at) VALUES (?,?,?,'in_progress',?)",
                    (actor, key, payload_hash, int(time.time())),
                )
                return {"state": "new"}
            except sqlite3.IntegrityError:
                row = conn.execute("SELECT * FROM idempotency WHERE actor=? AND key=?", (actor, key)).fetchone()
                if not row or row["payload_hash"] != payload_hash:
                    raise ConflictError("idempotency key was reused with a different payload")
                if row["state"] == "in_progress":
                    raise ConflictError("idempotency key is already in progress")
                return {"state": "replay", "status": row["status"], "response": json.loads(row["response_json"])}

    def idempotency_complete(self, actor: str, key: str, status: int, response: dict[str, Any]) -> None:
        if not key:
            return
        with self.connection() as conn:
            conn.execute(
                "UPDATE idempotency SET state='complete', status=?, response_json=? WHERE actor=? AND key=?",
                (status, json.dumps(response, ensure_ascii=False), actor, key),
            )

    def idempotency_abort(self, actor: str, key: str) -> None:
        if not key:
            return
        with self.connection() as conn:
            conn.execute("DELETE FROM idempotency WHERE actor=? AND key=? AND state='in_progress'", (actor, key))

    def record_build(self, status: str, trigger: str, actor: str, output: str, duration_ms: int) -> None:
        with self.connection() as conn:
            conn.execute(
                "INSERT INTO builds (at,status,trigger,actor,output,duration_ms) VALUES (?,?,?,?,?,?)",
                (now(), status, trigger, actor, output[:8000], duration_ms),
            )

    def list_builds(self, limit: int = 20) -> list[dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT * FROM builds ORDER BY id DESC LIMIT ?", (max(1, min(limit, 100)),)).fetchall()
            return [dict(row) for row in rows]
