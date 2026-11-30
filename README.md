# Arawali Arts — Master B2B Export Platform & Digital Lookbook

**Arawali Arts** (Estd. 2011, Jodhpur, Rajasthan, India) is a premier manufacturer and international exporter of solid seasoned hardwood furniture (Sheesham, Mango, Acacia) and architectural hand-forged wrought-iron decor.

* **Production URL**: [https://arawali.endeavoracademy.us](https://arawali.endeavoracademy.us)
* **Master Agent Handoff Dossier**: [`HANDOFF.md`](HANDOFF.md)
* **Digital Corporate Lookbook (88 Spreads)**: [`catalogue/arawali_arts_corporate_brochure.html`](https://arawali.endeavoracademy.us/catalogue/arawali_arts_corporate_brochure.html)
* **500 Master SKUs / 50 Categories Directory**: [`website/collections.html`](https://arawali.endeavoracademy.us/website/collections.html)
* **Wholesale Trade & FOB Mundra Terms**: [`website/trade.html`](https://arawali.endeavoracademy.us/website/trade.html)
* **Compliance Dossier (Lacey Act, VRIKSH, EUDR)**: [`website/compliance.html`](https://arawali.endeavoracademy.us/website/compliance.html)

---

## Quick Architecture Summary

* **500 Master SKUs**: 50 categories across 8 manufacturing divisions (10 SKUs each).
* **Direct Logistics**: Factory-stuffed & customs-sealed at ICD Jodhpur (Thar/Basni), rail transit to Mundra Port, India.
* **Streamlined UI**: Minimalist navbar with 2-panel Categories Explorer and clean Myntra vertical facet filtering.
* **Deployment**: Hosted on Oracle Cloud Infrastructure (`130.210.42.84`), Docker containers `arawali-web`, `arawali-lead-api`, and `arawali-catalog-api`.
* **Catalog Desk**: Staff console at `/admin/`; agent API at `/api/v1/` with scoped keys, OpenAPI, idempotency, dry-run batches, audit logs, and atomic staged releases.
* **Runtime State**: `/data/catalog.db` and `/data/site` are authoritative after first seed. Git contains code plus the initial catalog snapshot.

For complete engineering details, subagent delegation guidelines, and dataset schemas, please see [`HANDOFF.md`](HANDOFF.md). For admin/API operations, see [`docs/CATALOG_ADMIN_API.md`](docs/CATALOG_ADMIN_API.md).
