import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import assert from "node:assert/strict";

const root = new URL("../../admin/", import.meta.url).pathname;
const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const server = createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url.split("?")[0];
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;

const products = [
  {
    sku: "AA-TT-001", slug: "test-board-aa-tt-001", status: "active", version: 1,
    data: {
      SKU: "AA-TT-001", Product_Name: "Test Board", Category: "Cat 01: Tabletop, Serveware & Culinary Woodcraft",
      Material_Construction: "Acacia", Style_Trend: "Modern", Dimensions: "10 x 5 in", CBM: "0.003",
      FOB_Mundra_USD: "$4.80 – $6.20", Western_Retail_USD: "$38 – $48", Target_Buyers: "Amazon",
      Image: "../assets/uploads/test.jpg", Department: "kitchen", MOQ: "100 Pcs", LeadTime: "45–60 Days",
      Description: "Test product.",
    },
  },
  {
    sku: "AA-WD-002", slug: "test-wall-aa-wd-002", status: "active", version: 1,
    data: {
      SKU: "AA-WD-002", Product_Name: "Test Wall Art", Category: "Cat 02: Architectural Wall Decor & Wrought Iron Art",
      Material_Construction: "Iron", Style_Trend: "Rustic", Dimensions: "20 x 10 in", CBM: "0.01",
      FOB_Mundra_USD: "$12 – $18", Western_Retail_USD: "$80 – $120", Target_Buyers: "RH",
      Image: "../assets/uploads/wall.jpg", Department: "decor", MOQ: "50 Pcs", LeadTime: "45–60 Days",
      Description: "Test wall art.",
    },
  },
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
let keySecretShown = false;

await page.route("**/api/admin/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname;
  const method = request.method();
  const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (path === "/api/admin/login" && method === "POST") {
    const body = request.postDataJSON();
    return body.password === "correct-password"
      ? json(200, { ok: true, csrf: "csrf-test", expires_at: 9999999999 })
      : json(401, { ok: false, error: "invalid credentials" });
  }
  if (path === "/api/admin/me") return json(401, { ok: false, error: "admin session required" });
  if (path === "/api/admin/stats") return json(200, { ok: true, products: { active: 2, deleted: 1 }, categories: 50, builds: [] });
  if (path === "/api/admin/products" && method === "GET") return json(200, { ok: true, products, total: 2 });
  if (path === "/api/admin/products" && method === "POST") return json(200, { ok: true, product: { ...products[0], sku: "AA-TT-003", version: 1 }, build: { status: "success" } });
  if (path === "/api/admin/keys" && method === "GET") return json(200, { ok: true, keys: [] });
  if (path === "/api/admin/keys" && method === "POST") {
    keySecretShown = true;
    return json(200, { ok: true, id: "key1", name: "AI", prefix: "arawali_key1", scopes: ["products:read"], secret: "arawali_key1_secret" });
  }
  if (path === "/api/admin/builds") return json(200, { ok: true, builds: [] });
  if (path === "/api/admin/audit") return json(200, { ok: true, entries: [] });
  return json(404, { ok: false, error: "not found" });
});

try {
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("#login-form").waitFor();
  await page.locator("#password").fill("wrong-password");
  await page.locator("#login-btn").click();
  await page.locator("#login-error").waitFor();
  assert.match(await page.locator("#login-error").textContent(), /invalid/i);

  await page.locator("#password").fill("correct-password");
  await page.locator("#login-btn").click();
  await page.locator("#app").waitFor({ state: "visible" });
  assert.match(await page.locator("#stat-active").textContent(), /2/);
  assert.equal(await page.locator("#products-body tr").count(), 2);

  await page.locator("#product-search").fill("Wall");
  assert.equal(await page.locator("#products-body tr").count(), 1);
  await page.locator("#product-search").fill("");

  await page.locator("#add-product-btn").click();
  await page.locator("#product-drawer").waitFor({ state: "visible" });
  assert.ok(await page.locator('#product-form [name="Product_Name"]').count());
  await page.locator("#close-product-drawer").click();

  await page.locator('[data-view="keys"]').click();
  await page.locator("#api-keys-panel").waitFor({ state: "visible" });
  await page.locator('#create-key-form [name="name"]').fill("AI");
  await page.locator('#create-key-form [name="scopes"][value="products:read"]').check();
  await page.locator("#create-key-btn").click();
  await page.locator("#key-secret").waitFor({ state: "visible" });
  assert.ok(keySecretShown);

  await page.setViewportSize({ width: 375, height: 900 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, `horizontal overflow: ${overflow}px`);
  console.log("admin UI smoke passed");
} finally {
  await browser.close();
  server.close();
}
