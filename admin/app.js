(() => {
  "use strict";

  const state = {
    csrf: "",
    view: "dashboard",
    products: [],
    stats: null,
    keys: [],
    builds: [],
    audit: [],
    query: "",
    status: "active",
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (className) node.className = className;
    return node;
  }

  function showLogin() {
    $("#app").hidden = true;
    $("#login-view").hidden = false;
    $("#password").focus();
  }

  function showApp() {
    $("#login-view").hidden = true;
    $("#app").hidden = false;
    loadDashboard();
  }

  function toast(message) {
    const node = $("#toast");
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { node.hidden = true; }, 4200);
  }

  function reportBuild(build, successMessage) {
    if (build && build.status !== "success") {
      toast(`${successMessage} Site build ${build.status}: ${build.error || "retry from Builds"}.`);
    } else {
      toast(successMessage);
    }
  }

  async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});
    let body = options.body;
    if (body && !(body instanceof FormData) && typeof body !== "string") {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(body);
    }
    if (options.method && options.method !== "GET" && state.csrf) {
      headers.set("X-CSRF-Token", state.csrf);
    }
    const response = await fetch(path, { ...options, headers, body, credentials: "same-origin" });
    const payload = await response.json().catch(() => ({}));
    if (response.status === 401) {
      state.csrf = "";
      showLogin();
      throw new Error("Session expired. Sign in again.");
    }
    if (!response.ok) throw new Error(payload.error || payload.detail || "Request failed.");
    return payload;
  }

  function setView(view) {
    state.view = view;
    const panels = { dashboard: "dashboard-view", keys: "api-keys-panel", builds: "builds-panel", audit: "audit-panel" };
    $$(".view").forEach((section) => { section.hidden = section.id !== panels[view]; });
    $$(".navlink").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
    if (view === "dashboard") loadDashboard();
    if (view === "keys") loadKeys();
    if (view === "builds") loadBuilds();
    if (view === "audit") loadAudit();
  }

  function renderStats() {
    const stats = state.stats || {};
    $("#stat-active").textContent = stats.products ? stats.products.active : "—";
    $("#stat-deleted").textContent = stats.products ? stats.products.deleted : "—";
    $("#stat-categories").textContent = stats.categories ?? "—";
    const latest = (stats.builds || [])[0];
    $("#stat-build").textContent = latest ? `${latest.status} · ${formatTime(latest.at)}` : "No build yet";
  }

  function formatTime(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  }

  function visibleProducts() {
    const q = state.query.trim().toLowerCase();
    if (!q) return state.products;
    return state.products.filter((record) => {
      const data = record.data || {};
      return [record.sku, data.Product_Name, data.Category, data.Material_Construction, data.Style_Trend]
        .some((value) => String(value || "").toLowerCase().includes(q));
    });
  }

  function renderProducts() {
    const body = $("#products-body");
    body.replaceChildren();
    const items = visibleProducts();
    $("#product-count").textContent = `${items.length} of ${state.products.length} products`;
    $("#products-empty").hidden = items.length > 0;
    for (const record of items) {
      const data = record.data || {};
      const row = el("tr");
      const skuCell = el("td");
      skuCell.append(el("span", record.sku, "sku"), el("span", record.slug, "muted"));
      row.append(skuCell);
      const titleCell = el("td");
      titleCell.append(el("span", data.Product_Name, "title"), el("span", data.Material_Construction, "muted"));
      row.append(titleCell);
      row.append(el("td", data.Category));
      row.append(el("td", data.FOB_Mundra_USD));
      row.append(el("td", record.version));
      const statusCell = el("td");
      statusCell.append(el("span", record.status, `status ${record.status}`));
      row.append(statusCell);
      const actions = el("td");
      const actionWrap = el("div", null, "row-actions");
      const edit = el("button", "Edit");
      edit.type = "button";
      edit.addEventListener("click", () => openDrawer(record));
      actionWrap.append(edit);
      if (record.status === "active") {
        const remove = el("button", "Delete", "btn-danger");
        remove.type = "button";
        remove.addEventListener("click", () => deleteProduct(record));
        actionWrap.append(remove);
      } else {
        const restore = el("button", "Restore");
        restore.type = "button";
        restore.addEventListener("click", () => restoreProduct(record));
        actionWrap.append(restore);
      }
      actions.append(actionWrap);
      row.append(actions);
      body.append(row);
    }
  }

  async function loadAllProducts(status) {
    const all = [];
    let offset = 0;
    for (;;) {
      const page = await api(`/api/admin/products?status=${encodeURIComponent(status)}&limit=200&offset=${offset}`);
      all.push(...(page.products || []));
      if (!page.products || !page.products.length || all.length >= page.total) return all;
      offset += page.products.length;
    }
  }

  async function loadDashboard() {
    try {
      const [stats, products, builds] = await Promise.all([
        api("/api/admin/stats"),
        loadAllProducts(state.status),
        api("/api/admin/builds"),
      ]);
      state.stats = stats;
      state.products = products;
      state.builds = builds.builds || [];
      renderStats();
      renderProducts();
    } catch (error) {
      toast(error.message);
    }
  }

  function field(name) {
    return $('#product-form [name="' + name + '"]');
  }

  function openDrawer(record) {
    const form = $("#product-form");
    form.reset();
    const data = record ? record.data : {};
    $("#drawer-mode").textContent = record ? "Edit product" : "New product";
    $("#drawer-title").textContent = record ? record.data.Product_Name : "Add product";
    form.elements.mode.value = record ? "edit" : "create";
    form.elements.expected_version.value = record ? record.version : "";
    for (const name of ["SKU", "Product_Name", "Category", "Department", "Style_Trend", "Material_Construction", "Dimensions", "CBM", "FOB_Mundra_USD", "Western_Retail_USD", "MOQ", "LeadTime", "Target_Buyers", "Image", "Description"]) {
      if (field(name)) field(name).value = data[name] || "";
    }
    field("SKU").readOnly = Boolean(record);
    $("#product-error").hidden = true;
    $("#image-file").value = "";
    const preview = $("#image-preview");
    if (data.Image) {
      preview.hidden = false;
      preview.querySelector("img").src = data.Image.replace(/^\.\.\//, "../");
    } else {
      preview.hidden = true;
    }
    $("#product-drawer").hidden = false;
    $("#drawer-backdrop").hidden = false;
    field("Product_Name").focus();
  }

  function closeDrawer() {
    $("#product-drawer").hidden = true;
    $("#drawer-backdrop").hidden = true;
  }

  async function deleteProduct(record) {
    if (!window.confirm(`Delete ${record.sku}? It can be restored later.`)) return;
    try {
      const response = await api(`/api/admin/products/${encodeURIComponent(record.sku)}?expected_version=${record.version}`, { method: "DELETE" });
      reportBuild(response.build, "Product deleted.");
      await loadDashboard();
    } catch (error) { toast(error.message); }
  }

  async function restoreProduct(record) {
    try {
      const response = await api(`/api/admin/products/${encodeURIComponent(record.sku)}/restore`, { method: "POST" });
      reportBuild(response.build, "Product restored.");
      await loadDashboard();
    } catch (error) { toast(error.message); }
  }

  async function uploadImage(sku) {
    const file = $("#image-file").files[0];
    if (!file) return null;
    const data = new FormData();
    data.append("sku", sku);
    data.append("file", file);
    return api("/api/admin/uploads", { method: "POST", body: data });
  }

  async function saveProduct(event) {
    event.preventDefault();
    const form = $("#product-form");
    const error = $("#product-error");
    error.hidden = true;
    const mode = form.elements.mode.value;
    const payload = {};
    for (const name of ["SKU", "Product_Name", "Category", "Department", "Style_Trend", "Material_Construction", "Dimensions", "CBM", "FOB_Mundra_USD", "Western_Retail_USD", "MOQ", "LeadTime", "Target_Buyers", "Image", "Description"]) {
      payload[name] = field(name).value.trim();
    }
    try {
      const upload = await uploadImage(payload.SKU);
      if (upload) payload.Image = upload.image_path;
      let response;
      if (mode === "edit") {
        const version = Number(form.elements.expected_version.value);
        response = await api(`/api/admin/products/${encodeURIComponent(payload.SKU)}`, { method: "PATCH", body: { expected_version: version, ...payload } });
      } else {
        response = await api("/api/admin/products", { method: "POST", body: payload });
      }
      closeDrawer();
      reportBuild(response.build, mode === "edit" ? "Product updated." : "Product added.");
      await loadDashboard();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  }

  async function loadKeys() {
    try {
      const response = await api("/api/admin/keys");
      state.keys = response.keys || [];
      const body = $("#keys-body");
      body.replaceChildren();
      for (const key of state.keys) {
        const row = el("tr");
        row.append(el("td", key.name));
        row.append(el("td", (key.scopes || []).join(", ")));
        row.append(el("td", key.last_used_at ? formatTime(key.last_used_at) : "Never"));
        const actions = el("td");
        if (!key.revoked_at) {
          const revoke = el("button", "Revoke");
          revoke.type = "button";
          revoke.addEventListener("click", async () => {
            if (!window.confirm(`Revoke ${key.name}?`)) return;
            try {
              await api(`/api/admin/keys/${key.id}`, { method: "DELETE" });
              toast("API key revoked.");
              await loadKeys();
            } catch (error) { toast(error.message); }
          });
          actions.append(revoke);
        } else {
          actions.append(el("span", "Revoked", "muted"));
        }
        row.append(actions);
        body.append(row);
      }
    } catch (error) { toast(error.message); }
  }

  async function createKey(event) {
    event.preventDefault();
    const form = $("#create-key-form");
    const scopes = $$('input[name="scopes"]:checked', form).map((input) => input.value);
    if (!scopes.length) { toast("Select at least one scope."); return; }
    try {
      const response = await api("/api/admin/keys", {
        method: "POST",
        body: { name: form.elements.name.value.trim(), scopes, expires_days: Number(form.elements.expires_days.value) || 90 },
      });
      $("#key-secret-value").textContent = response.secret;
      $("#key-secret").hidden = false;
      toast("API key created. Copy the secret now.");
      await loadKeys();
    } catch (error) { toast(error.message); }
  }

  async function loadBuilds() {
    try {
      const response = await api("/api/admin/builds");
      state.builds = response.builds || [];
      const body = $("#builds-body");
      body.replaceChildren();
      for (const build of state.builds) {
        const row = el("tr");
        row.append(el("td", formatTime(build.at)));
        row.append(el("td", build.status));
        row.append(el("td", build.trigger));
        row.append(el("td", `${build.duration_ms} ms`));
        row.append(el("td", build.output || "—"));
        body.append(row);
      }
    } catch (error) { toast(error.message); }
  }

  async function rebuild() {
    try {
      toast("Rebuilding the static site…");
      const response = await api("/api/admin/rebuild", { method: "POST" });
      toast(`Build ${response.build.status}.`);
      await loadBuilds();
      await loadDashboard();
    } catch (error) { toast(error.message); }
  }

  async function loadAudit() {
    try {
      const response = await api("/api/admin/audit");
      state.audit = response.entries || [];
      const body = $("#audit-body");
      body.replaceChildren();
      for (const entry of state.audit) {
        const row = el("tr");
        row.append(el("td", formatTime(entry.at)));
        row.append(el("td", entry.actor));
        row.append(el("td", entry.action));
        row.append(el("td", entry.entity_id || entry.entity));
        row.append(el("td", JSON.stringify(entry.detail || {})));
        body.append(row);
      }
    } catch (error) { toast(error.message); }
  }

  async function boot() {
    try {
      const response = await fetch("/api/admin/me", { credentials: "same-origin" });
      if (!response.ok) { showLogin(); return; }
      const payload = await response.json();
      state.csrf = payload.csrf;
      showApp();
    } catch {
      showLogin();
    }
  }

  $("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = $("#login-error");
    error.hidden = true;
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: $("#password").value }),
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || payload.detail || "Sign-in failed.");
      state.csrf = payload.csrf;
      $("#password").value = "";
      showApp();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  $("#logout-btn").addEventListener("click", async () => {
    try { await api("/api/admin/logout", { method: "POST" }); } catch {}
    state.csrf = "";
    showLogin();
  });
  $$(".navlink").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  $("#product-search").addEventListener("input", (event) => { state.query = event.target.value; renderProducts(); });
  $("#product-status").addEventListener("change", (event) => { state.status = event.target.value; loadDashboard(); });
  $("#add-product-btn").addEventListener("click", () => openDrawer(null));
  $("#close-product-drawer").addEventListener("click", closeDrawer);
  $("#cancel-product").addEventListener("click", closeDrawer);
  $("#drawer-backdrop").addEventListener("click", closeDrawer);
  $("#product-form").addEventListener("submit", saveProduct);
  $("#create-key-form").addEventListener("submit", createKey);
  $("#rebuild-btn").addEventListener("click", rebuild);
  $("#image-file").addEventListener("change", () => {
    const file = $("#image-file").files[0];
    if (!file) return;
    const preview = $("#image-preview");
    preview.hidden = false;
    preview.querySelector("img").src = URL.createObjectURL(file);
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeDrawer(); });

  boot();
})();
