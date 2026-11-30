import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def text(path):
    return (ROOT / path).read_text(encoding="utf-8")


def test_compose_has_catalog_service_and_persistent_runtime():
    compose = text("docker-compose.yml")
    assert "catalog-api:" in compose
    assert "Dockerfile.catalog" in compose
    assert "ARAWALI_ADMIN_PASSWORD" in compose
    assert "DATA_DIR=/data" in compose
    assert "./catalog-data:/data" in compose
    assert "./admin:/usr/share/nginx/html/admin:ro" in compose
    assert "./assets:/usr/share/nginx/html/assets:ro" in compose
    assert "./:/usr/share/nginx/html:ro" not in compose
    assert "condition: service_healthy" in compose
    assert "healthcheck:" in compose


def test_nginx_routes_catalog_and_serves_runtime_release():
    nginx = text("server/nginx.conf")
    assert "catalog-api:8081" in nginx
    assert "location /api/admin/" in nginx
    assert "location /api/v1/" in nginx
    assert "lead-api:8080" in nginx
    assert "proxy_read_timeout 180s" in nginx
    assert "/usr/share/nginx/html/runtime/current" in nginx
    assert "/assets/uploads/" in nginx
    assert 'Cache-Control "no-cache"' in nginx
    assert "X-Robots-Tag" in nginx
    assert "client_max_body_size 10m" in nginx
    assert "Content-Security-Policy" in nginx
    assert "location = /api/admin" in nginx


def test_root_robots_disallows_admin_and_api():
    robots = text("robots.txt")
    assert "Disallow: /admin/" in robots
    assert "Disallow: /api/" in robots


def test_compose_config_is_valid():
    env = os.environ.copy()
    env["ARAWALI_ADMIN_PASSWORD"] = "a-strong-compose-test-password"
    result = subprocess.run(
        ["docker", "compose", "config", "--quiet"],
        cwd=ROOT,
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert result.returncode == 0, result.stderr
