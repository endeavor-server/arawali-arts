"""SQLite and media backup helpers for the Arawali Arts catalog service."""

from __future__ import annotations

import argparse
import shutil
import sqlite3
from pathlib import Path


def _sqlite_backup(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(source) as src, sqlite3.connect(destination) as dst:
        src.backup(dst)


def backup_all(data_dir: str | Path, backup_dir: str | Path) -> None:
    """Copy the live SQLite database and runtime media/site into a backup folder."""
    data = Path(data_dir)
    backup = Path(backup_dir)
    backup.mkdir(parents=True, exist_ok=True)
    db = data / "catalog.db"
    if db.is_file():
        _sqlite_backup(db, backup / "catalog.db")
    for name in ("media", "site"):
        source = data / name
        if source.is_dir():
            shutil.copytree(source, backup / name, dirs_exist_ok=True, symlinks=True)


def restore_all(backup_dir: str | Path, data_dir: str | Path) -> None:
    """Restore a backup created by backup_all. Stop the service before calling."""
    backup = Path(backup_dir)
    data = Path(data_dir)
    data.mkdir(parents=True, exist_ok=True)
    db = backup / "catalog.db"
    if db.is_file():
        _sqlite_backup(db, data / "catalog.db")
    for name in ("media", "site"):
        source = backup / name
        if source.is_dir():
            shutil.copytree(source, data / name, dirs_exist_ok=True, symlinks=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Back up or restore Arawali catalog data")
    parser.add_argument("action", choices=["backup", "restore"])
    parser.add_argument("--data", default="/data", help="runtime data directory")
    parser.add_argument("--backup", required=True, help="backup directory")
    args = parser.parse_args()
    if args.action == "backup":
        backup_all(args.data, args.backup)
    else:
        restore_all(args.backup, args.data)


if __name__ == "__main__":
    main()
