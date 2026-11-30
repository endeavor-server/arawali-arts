"""Staged, atomic publication for the Arawali Arts catalog site."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import threading
import time
import uuid
from pathlib import Path
from typing import Any

BUILD_LOCK = threading.Lock()
DEFAULT_TIMEOUT = 120
DEFAULT_LOCK_TIMEOUT = 10


class PublishError(RuntimeError):
    """Raised when a staged build cannot be published."""


def _write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def _copy_uploads(source: Path, destination: Path) -> None:
    for name in ("uploads",):
        src = source / "assets" / name
        dst = destination / "assets" / name
        if src.is_dir():
            shutil.copytree(src, dst, dirs_exist_ok=True)
    src_webp = source / "assets" / "webp" / "uploads"
    dst_webp = destination / "assets" / "webp" / "uploads"
    if src_webp.is_dir():
        shutil.copytree(src_webp, dst_webp, dirs_exist_ok=True)


def _seed_release(runtime_root: Path, repo_root: Path, release: Path) -> None:
    current = runtime_root / "current"
    if current.exists():
        shutil.copytree(current / "website", release / "website", dirs_exist_ok=True)
        _copy_uploads(current, release)
    else:
        shutil.copytree(repo_root / "website", release / "website", dirs_exist_ok=True)
    for name in ("uploads",):
        source = runtime_root / "media" / name
        if source.is_dir():
            shutil.copytree(source, release / "assets" / name, dirs_exist_ok=True)
    webp_media = runtime_root / "media" / "webp" / "uploads"
    if webp_media.is_dir():
        shutil.copytree(webp_media, release / "assets" / "webp" / "uploads", dirs_exist_ok=True)
    (release / "assets" / "uploads").mkdir(parents=True, exist_ok=True)
    (release / "assets" / "webp" / "uploads").mkdir(parents=True, exist_ok=True)


def _build_asset_view(repo_root: Path, release: Path, view: Path) -> None:
    """Expose repository assets plus this release's uploads without copying media."""
    view.mkdir(parents=True, exist_ok=True)
    (view / "webp").mkdir(exist_ok=True)
    repo_assets = repo_root / "assets"
    if repo_assets.is_dir():
        for entry in repo_assets.iterdir():
            if entry.name in {"uploads", "webp"}:
                continue
            os.symlink(entry, view / entry.name, target_is_directory=entry.is_dir())
        repo_webp = repo_assets / "webp"
        if repo_webp.is_dir():
            (view / "webp").mkdir(exist_ok=True)
            for entry in repo_webp.iterdir():
                if entry.name == "uploads":
                    continue
                os.symlink(entry, view / "webp" / entry.name, target_is_directory=entry.is_dir())
    uploads = release / "assets" / "uploads"
    webp_uploads = release / "assets" / "webp" / "uploads"
    os.symlink(uploads, view / "uploads", target_is_directory=True)
    os.symlink(webp_uploads, view / "webp" / "uploads", target_is_directory=True)


def validate_staged_site(release: Path) -> None:
    website = release / "website"
    required = ["products_500.json", "catalog_manifest.json", "products-data.js"]
    missing = [name for name in required if not (website / name).is_file()]
    if missing:
        raise PublishError("staged build is missing: " + ", ".join(missing))
    if not (website / "p").is_dir():
        raise PublishError("staged build is missing product pages")


def _resolve(value: Any) -> Any:
    return value() if callable(value) else value


def _prune_releases(runtime: Path, keep: int = 5) -> None:
    releases_dir = runtime / "releases"
    if not releases_dir.is_dir():
        return
    current = runtime / "current"
    current_target = current.resolve() if current.exists() else None
    releases = sorted(
        [path for path in releases_dir.iterdir() if path.is_dir()],
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    for release in releases[keep:]:
        if current_target is None or release.resolve() != current_target:
            shutil.rmtree(release, ignore_errors=True)


def publish_site(
    runtime_root: str | Path,
    repo_root: str | Path,
    products: list[dict[str, Any]] | Any,
    manifest: dict[str, Any] | Any,
    *,
    timeout: float = DEFAULT_TIMEOUT,
    lock_timeout: float = DEFAULT_LOCK_TIMEOUT,
) -> dict[str, Any]:
    """Build into a new release and atomically point current at it.

    ``products`` and ``manifest`` may be callables. They are evaluated only
    after the build lock is held, so concurrent writers cannot publish an
    older snapshot after a newer one.
    """
    runtime = Path(runtime_root).resolve()
    repo = Path(repo_root).resolve()
    started = time.monotonic()
    if not BUILD_LOCK.acquire(timeout=max(0.0, float(lock_timeout))):
        return {
            "status": "locked",
            "retryable": True,
            "error": "another catalog build is already running",
            "duration_ms": int((time.monotonic() - started) * 1000),
        }

    release_id = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()) + "-" + uuid.uuid4().hex[:8]
    release = runtime / "releases" / release_id
    try:
        products_value = _resolve(products)
        manifest_value = _resolve(manifest)
        (runtime / "releases").mkdir(parents=True, exist_ok=True)
        release.mkdir()
        _seed_release(runtime, repo, release)
        _write_json(release / "website" / "products_500.json", products_value)
        _write_json(release / "website" / "catalog_manifest.json", manifest_value)
        asset_view = release / ".asset-view"
        _build_asset_view(repo, release, asset_view)

        env = os.environ.copy()
        env["ARAWALI_BUILD_ROOT"] = str(release)
        env["ARAWALI_ASSET_ROOT"] = str(asset_view)
        proc = subprocess.run(
            ["node", str(repo / "tools" / "build.js")],
            cwd=str(repo),
            env=env,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )
        output = (proc.stdout or "") + (proc.stderr or "")
        if proc.returncode != 0:
            raise PublishError(output.strip() or f"builder exited {proc.returncode}")
        validate_staged_site(release)

        tmp_link = runtime / (".current-" + uuid.uuid4().hex)
        os.symlink(os.path.join("releases", release_id), tmp_link, target_is_directory=True)
        os.replace(tmp_link, runtime / "current")
        _prune_releases(runtime)
        return {
            "status": "success",
            "release": release_id,
            "output": output.strip(),
            "duration_ms": int((time.monotonic() - started) * 1000),
        }
    except subprocess.TimeoutExpired:
        shutil.rmtree(release, ignore_errors=True)
        return {
            "status": "failed",
            "retryable": True,
            "error": f"build timed out after {timeout}s",
            "duration_ms": int((time.monotonic() - started) * 1000),
        }
    except Exception as exc:  # keep the previous release live on any failure
        shutil.rmtree(release, ignore_errors=True)
        return {
            "status": "failed",
            "retryable": False,
            "error": str(exc),
            "duration_ms": int((time.monotonic() - started) * 1000),
        }
    finally:
        BUILD_LOCK.release()
