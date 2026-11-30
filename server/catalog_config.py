"""Configuration for the Arawali Arts catalog service."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


class ConfigError(ValueError):
    """Configuration is missing or unsafe."""


@dataclass(frozen=True)
class Settings:
    project_root: Path
    data_dir: Path
    admin_password: str
    public_origin: str
    build_timeout: int = 120
    lock_timeout: int = 10
    session_hours: int = 12
    max_body_bytes: int = 6 * 1024 * 1024

    @property
    def runtime_root(self) -> Path:
        return self.data_dir / "site"

    @property
    def db_path(self) -> Path:
        return self.data_dir / "catalog.db"


def load_settings(env: dict[str, str] | None = None) -> Settings:
    source = os.environ if env is None else env
    project_root = Path(source.get("PROJECT_ROOT") or Path(__file__).resolve().parents[1]).resolve()
    data_dir = Path(source.get("DATA_DIR") or "/data").resolve()
    password = (source.get("ARAWALI_ADMIN_PASSWORD") or "").strip()
    if len(password) < 11:
        raise ConfigError("ARAWALI_ADMIN_PASSWORD must be set to a dedicated value of at least 11 characters")
    public_origin = (source.get("ARAWALI_PUBLIC_ORIGIN") or "https://arawali.endeavoracademy.us").rstrip("/")
    if not public_origin.startswith(("https://", "http://")):
        raise ConfigError("ARAWALI_PUBLIC_ORIGIN must be an http(s) origin")
    return Settings(
        project_root=project_root,
        data_dir=data_dir,
        admin_password=password,
        public_origin=public_origin,
        build_timeout=int(source.get("ARAWALI_BUILD_TIMEOUT") or 120),
        lock_timeout=int(source.get("ARAWALI_LOCK_TIMEOUT") or 10),
        session_hours=int(source.get("ARAWALI_SESSION_HOURS") or 12),
        max_body_bytes=int(source.get("ARAWALI_MAX_BODY_BYTES") or 6 * 1024 * 1024),
    )
