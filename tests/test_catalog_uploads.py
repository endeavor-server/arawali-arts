import io

from PIL import Image
from fastapi.testclient import TestClient

from tests.test_catalog_products import admin_client, csrf, headers


def png_bytes(width=1200, height=800):
    image = Image.new("RGB", (width, height), (120, 80, 40))
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def key_for(client, scopes):
    token = csrf(client)
    return client.post(
        "/api/admin/keys",
        json={"name": "upload key", "scopes": scopes, "expires_days": 30},
        headers=headers(token),
    ).json()["secret"]


def test_admin_upload_creates_jpeg_and_webp_derivatives(tmp_path):
    with admin_client(tmp_path) as client:
        token = csrf(client)
        response = client.post(
            "/api/admin/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("board.png", png_bytes(), "image/png")},
            headers=headers(token),
        )
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["image_path"].startswith("../assets/uploads/")
        assert body["webp_path"].startswith("../assets/webp/uploads/")
        assert body["width"] == 1200
        assert body["height"] == 800
        media = client.app.state.settings.runtime_root / "media"
        image_file = media / "uploads" / body["image_path"].split("/")[-1]
        assert image_file.exists()
        webp_dir = media / "webp" / "uploads"
        stem = image_file.stem
        for name in (f"{stem}.webp", f"{stem}-480.webp", f"{stem}-960.webp", f"{stem}-1024.webp"):
            assert (webp_dir / name).exists(), name


def test_upload_rejects_corrupt_oversized_and_traversal_inputs(tmp_path):
    with admin_client(tmp_path) as client:
        token = csrf(client)
        corrupt = client.post(
            "/api/admin/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("bad.png", b"not an image", "image/png")},
            headers=headers(token),
        )
        assert corrupt.status_code == 422

        gif_buffer = io.BytesIO()
        Image.new("RGB", (20, 20), (1, 2, 3)).save(gif_buffer, format="GIF")
        gif = client.post(
            "/api/admin/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("bad.gif", gif_buffer.getvalue(), "image/gif")},
            headers=headers(token),
        )
        assert gif.status_code == 422

        huge = client.post(
            "/api/admin/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("huge.png", png_bytes(7000, 10), "image/png")},
            headers=headers(token),
        )
        assert huge.status_code == 422

        traversal = client.post(
            "/api/admin/uploads",
            data={"sku": "../../evil"},
            files={"file": ("bad.png", png_bytes(10, 10), "image/png")},
            headers=headers(token),
        )
        assert traversal.status_code == 422

        oversized = client.post(
            "/api/admin/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("large.png", b"x" * (6 * 1024 * 1024), "image/png")},
            headers=headers(token),
        )
        assert oversized.status_code == 413


def test_agent_upload_requires_write_scope(tmp_path):
    with admin_client(tmp_path) as client:
        write_key = key_for(client, ["products:write"])
        ok = client.post(
            "/api/v1/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("board.png", png_bytes(400, 300), "image/png")},
            headers={"Authorization": f"Bearer {write_key}"},
        )
        assert ok.status_code == 200

        read_key = key_for(client, ["products:read"])
        denied = client.post(
            "/api/v1/uploads",
            data={"sku": "AA-TT-001"},
            files={"file": ("board.png", png_bytes(400, 300), "image/png")},
            headers={"Authorization": f"Bearer {read_key}"},
        )
        assert denied.status_code == 403
