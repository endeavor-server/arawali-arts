/**
 * Arawali Arts B2B Export Portal — Product Engineering Architecture
 * State Management, Interactive Container Dock, Quick Spec Modal & RFQ Engine
 */

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escapeHtml = escapeHtml;

// Global Master Product Catalog Store (Export Specifications & Compliance Metadata)
const PRODUCT_CATALOG = {
  'AA-WB-101': {
    sku: 'AA-WB-101',
    title: 'Artisanal Book Keepsake Box',
    category: 'Tabletop & Desk Accents (Naturehood)',
    species: 'Dalbergia sissoo (Indian Rosewood / Sheesham)',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '7.5" x 5.0" x 2.2"',
    dimCm: '19.0 x 12.7 x 5.6 cm',
    cbm: 0.003,
    moq: 100,
    fobTier: '$6.50 - $8.20 / pc',
    masterPack: '24 pcs / carton (5-ply export corrugate)',
    image: '../assets/00000036-PHOTO-2026-11-18-12-01-58.jpg',
    desc: 'Solid Sheesham hardwood box hand-carved in an antique book silhouette with fluted page ridges. Dual-tone contrasting heartwood with a silky satin lacquer. High velocity Amazon retail & luxury corporate gifting favorite.'
  },
  'AA-CST-201': {
    sku: 'AA-CST-201',
    title: 'Round Hardwood Coaster Set (4-Pc)',
    category: 'Tabletop & Bar Accents (Naturehood)',
    species: 'Mangifera indica (Seasoned Mango Wood)',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: 'Dia 4.0" x 0.4"',
    dimCm: 'Dia 10.2 x 1.0 cm',
    cbm: 0.001,
    moq: 200,
    fobTier: '$2.80 - $3.60 / set',
    masterPack: '48 sets / carton with custom gift sleeve',
    image: '../assets/00000037-PHOTO-2026-11-18-12-01-59.jpg',
    desc: 'Turned solid hardwood coasters with beveled edges and moisture-repellent food-safe seal. Available with custom laser-engraved buyer logos or Naturehood branding.'
  },
  'AA-CST-202': {
    sku: 'AA-CST-202',
    title: 'Square Hardwood Coaster Set (4-Pc)',
    category: 'Tabletop & Bar Accents (Naturehood)',
    species: 'Dalbergia sissoo / Acacia nilotica',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '3.9" x 3.9" x 0.4"',
    dimCm: '10.0 x 10.0 x 1.0 cm',
    cbm: 0.001,
    moq: 200,
    fobTier: '$2.90 - $3.75 / set',
    masterPack: '48 sets / carton',
    image: '../assets/00000042-PHOTO-2026-11-18-12-02-01.jpg',
    desc: 'Modern geometric coasters with softened edges, deep grain character, and scratch-resistant base pads for hospitality and home bar use.'
  },
  'AA-PBL-301': {
    sku: 'AA-PBL-301',
    title: 'Sculptural Pebble Paperweight',
    category: 'Desk & Tactile Decor',
    species: 'Dalbergia sissoo (Indian Rosewood)',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '4.5" x 3.2" x 1.4"',
    dimCm: '11.4 x 8.1 x 3.6 cm',
    cbm: 0.001,
    moq: 150,
    fobTier: '$2.20 - $2.90 / pc',
    masterPack: '60 pcs / carton',
    image: '../assets/00000039-PHOTO-2026-11-18-12-02-00.jpg',
    desc: 'Turned single-block solid timber organic paperweight. Smooth ergonomic contours popular in Scandinavian and Japandi interior stylings.'
  },
  'AA-SPX-401': {
    sku: 'AA-SPX-401',
    title: 'Heritage 4-Compartment Storage Chest',
    category: 'Kitchen, Tea & Keepsakes',
    species: 'Dalbergia sissoo / Acacia nilotica',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '8.5" x 8.5" x 3.0"',
    dimCm: '21.6 x 21.6 x 7.6 cm',
    cbm: 0.006,
    moq: 80,
    fobTier: '$8.50 - $11.00 / pc',
    masterPack: '12 pcs / carton',
    image: '../assets/00000040-PHOTO-2026-11-18-12-02-00.jpg',
    desc: 'Four-partition solid wood organizer box with antique brass finish quadrant hinges and top finial knob. Multipurpose tea sachet, spice, or jewelry organizer.'
  },
  'AA-BM-501': {
    sku: 'AA-BM-501',
    title: 'Precision Veneer Wooden Bookmark',
    category: 'Gifts & Book Lovers Accents',
    species: 'Natural Hardwood Veneer',
    moisture: '6% - 8% Conditioned',
    dimInches: '5.8" x 1.2" x 0.08"',
    dimCm: '14.7 x 3.0 x 0.2 cm',
    cbm: 0.0001,
    moq: 500,
    fobTier: '$0.85 - $1.25 / pc',
    masterPack: '250 pcs / carton',
    image: '../assets/00000044-PHOTO-2026-11-18-12-02-02.jpg',
    desc: 'Ultra-slim flexible hardwood veneer bookmark with silk tassel and laser filigree cutouts. Perfect for bookstore chains, museum shops, and subscription gift boxes.'
  },
  'AA-WSC-601': {
    sku: 'AA-WSC-601',
    title: 'Jodhpur Iron Jaali Wall Sconce',
    category: 'Architectural Wall Decor',
    species: 'Solid Sheesham & Hand-Pierced Wrought Iron',
    moisture: 'Anti-Rust Powder-Coated Metal + 8-10% Kiln Timber',
    dimInches: '18.0" x 7.5" x 4.5"',
    dimCm: '45.7 x 19.0 x 11.4 cm',
    cbm: 0.015,
    moq: 100,
    fobTier: '$12.50 - $16.00 / pc',
    masterPack: '8 pcs / carton with high-density EPE foam',
    image: '../assets/00000048-PHOTO-2026-11-18-12-02-03.jpg',
    desc: 'Classic distressed solid timber frame enclosing an intricately hand-forged wrought iron lattice screen with cantilevered tea-light dish.'
  },
  'AA-WMR-602': {
    sku: 'AA-WMR-602',
    title: 'Rajasthani Jharokha Arch Wall Mirror',
    category: 'Architectural Wall Decor',
    species: 'Solid Mango Hardwood & Forged Iron Grille',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '36.0" x 24.0" x 2.0"',
    dimCm: '91.4 x 61.0 x 5.1 cm',
    cbm: 0.045,
    moq: 50,
    fobTier: '$34.00 - $44.00 / pc',
    masterPack: '2 pcs / ISTA-1A drop-test certified carton',
    image: '../assets/hero_jharokha_mirror.jpg',
    desc: 'Cathedral arch solid mango wood frame with intricate hand-forged iron lattice grille overlaying premium float mirror glass, engineered for boutique hospitality and residential collections.'
  },
  'AA-LTN-603': {
    sku: 'AA-LTN-603',
    title: 'Jodhpur Pierced Metal Lantern Sconce',
    category: 'Architectural Wall Decor',
    species: 'Hand-Forged Wrought Iron & Sandstone Accents',
    moisture: 'Electrostatically Treated Matte Black',
    dimInches: '16.0" x 7.0" x 6.0"',
    dimCm: '40.6 x 17.8 x 15.2 cm',
    cbm: 0.018,
    moq: 80,
    fobTier: '$15.00 - $19.50 / pc',
    masterPack: '6 pcs / carton',
    image: '../assets/iron_jaali_wall_sconce.jpg',
    desc: 'Perforated wrought iron lantern with traditional Moorish lattice cutouts casting intricate warm shadows for boutique hotels and luxury verandas.'
  },
  'AA-CT-701': {
    sku: 'AA-CT-701',
    title: 'Live-Edge Sheesham Coffee Table',
    category: 'Living & Dining Furniture',
    species: 'Dalbergia sissoo (Indian Rosewood)',
    moisture: '8% - 10% Kiln-Dried & Stabilized',
    dimInches: '48.0" x 24.0" x 18.0"',
    dimCm: '121.9 x 61.0 x 45.7 cm',
    cbm: 0.150,
    moq: 30,
    fobTier: '$75.00 - $95.00 / pc',
    masterPack: '1 pc / Knock-Down (KD) flat carton (hardware enclosed)',
    image: '../assets/hero_live_edge_table.jpg',
    desc: 'Natural organic edge solid Sheesham slab mounted on heavy-gauge matte black iron trapezoid legs. KD flat-pack engineered for high container density.'
  },
  'AA-CN-702': {
    sku: 'AA-CN-702',
    title: 'Minimalist Iron Hallway Console Table',
    category: 'Entryway & Living Accents',
    species: 'Solid Acacia nilotica & Black Structural Iron',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '42.0" x 12.0" x 32.0"',
    dimCm: '106.7 x 30.5 x 81.3 cm',
    cbm: 0.080,
    moq: 40,
    fobTier: '$52.00 - $68.00 / pc',
    masterPack: '1 pc / flat pack KD export carton',
    image: '../assets/console_table_iron.jpg',
    desc: 'Slim-profile entry console table featuring solid Acacia plank top, middle mesh storage shelf, and structural hand-welded iron uprights.'
  },
  'AA-DT-901': {
    sku: 'AA-DT-901',
    title: 'Heritage Trestle Dining Table (78")',
    category: 'Dining Centerpieces',
    species: 'Solid Sheesham (Indian Rosewood) & Forged Iron',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '78.0" x 38.0" x 30.0"',
    dimCm: '198.1 x 96.5 x 76.2 cm',
    cbm: 0.350,
    moq: 15,
    fobTier: '$195.00 - $240.00 / pc',
    masterPack: '1 table in 2 KD cartons (top slab + iron trestle base)',
    image: '../assets/dining_table_trestle.jpg',
    desc: 'Heavyweight solid Sheesham plank dining table with hand-hewn iron trestle base and exposed mortise-and-tenon breadboard joinery. Seats 8 comfortably.'
  },
  'AA-SB-801': {
    sku: 'AA-SB-801',
    title: 'Jodhpur Jaali Metal & Wood Credenza',
    category: 'Case Goods, Buffets & Storage',
    species: 'Solid Seasoned Mango Hardwood & Black Iron Jaali',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '58.0" x 18.0" x 34.0"',
    dimCm: '147.3 x 45.7 x 86.4 cm',
    cbm: 0.650,
    moq: 20,
    fobTier: '$175.00 - $220.00 / pc',
    masterPack: '1 pc / reinforced export carton with bottom wooden skid',
    image: '../assets/hero_jaali_sideboard.jpg',
    desc: 'Solid Mango wood 3-door sideboard with hand-forged black iron jaali inserts, internal fixed shelves, and magnetic latches, crafted for container-scale retail and hospitality programs.'
  },
  'AA-BK-802': {
    sku: 'AA-BK-802',
    title: 'Industrial Mango & Iron Library Bookcase',
    category: 'Case Goods, Buffets & Storage',
    species: 'Seasoned Solid Mango Hardwood & Riveted Steel',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '40.0" x 16.0" x 76.0"',
    dimCm: '101.6 x 40.6 x 193.0 cm',
    cbm: 0.580,
    moq: 15,
    fobTier: '$165.00 - $210.00 / pc',
    masterPack: '1 pc / heavy export crate with edge corner guards',
    image: '../assets/reclaimed_wood_bookcase.jpg',
    desc: 'Tall multi-tier open shelving unit featuring solid Mango hardwood shelves and an industrial black iron frame with vintage rivets and decorative caster wheels.'
  },
  'AA-TV-802': {
    sku: 'AA-TV-802',
    title: 'Solid Timber Slatted Media Console',
    category: 'Case Goods, Buffets & Storage',
    species: 'Solid Mango & Sheesham Hardwood',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '64.0" x 16.0" x 20.0"',
    dimCm: '162.6 x 40.6 x 50.8 cm',
    cbm: 0.450,
    moq: 25,
    fobTier: '$120.00 - $155.00 / pc',
    masterPack: '1 pc / flat KD carton with honeycomb buffers',
    image: '../assets/media_console_slatted.jpg',
    desc: 'Solid Sheesham and Mango cabinet with tambour acoustic bypass sliding doors, central open media bay, and slender matte black tapered iron legs.'
  },
  'AA-AP-803': {
    sku: 'AA-AP-803',
    title: 'Industrial Multi-Drawer Apothecary Chest',
    category: 'Case Goods, Buffets & Storage',
    species: 'Solid Sheesham Hardwood & Riveted Steel Frame',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '36.0" x 16.0" x 38.0"',
    dimCm: '91.4 x 40.6 x 96.5 cm',
    cbm: 0.400,
    moq: 20,
    fobTier: '$135.00 - $175.00 / pc',
    masterPack: '1 pc / export crate with foam edge corner guards',
    image: '../assets/apothecary_chest_industrial.jpg',
    desc: 'Benchmark vintage industrial statement chest featuring 12 compact facade drawers, solid brass label cup pull handles, and heavy riveted metal framing.'
  },
  'AA-NST-703': {
    sku: 'AA-NST-703',
    title: 'Round Nesting Side Tables (2-Pc Set)',
    category: 'Living & Dining Furniture',
    species: 'Solid Natural Acacia & Powder-Coated Iron Rings',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: 'Dia 20" x 22" H / Dia 16" x 19" H',
    dimCm: 'Dia 50.8 x 55.9 cm / Dia 40.6 x 48.3 cm',
    cbm: 0.090,
    moq: 50,
    fobTier: '$48.00 - $62.00 / set',
    masterPack: '1 set nested / 5-ply export carton',
    image: '../assets/nesting_side_tables_round.jpg',
    desc: '2-piece nesting occasional table set with solid Acacia wood tray tops with raised spill rims, supported by slender matte black circular iron frames.'
  },
  'AA-BN-903': {
    sku: 'AA-BN-903',
    title: 'Rustic Solid Hardwood Dining Bench',
    category: 'Living & Dining Furniture',
    species: 'Solid Indian Sheesham (Rosewood) & Iron',
    moisture: '8% - 10% Kiln-Dried',
    dimInches: '60.0" x 14.0" x 18.0"',
    dimCm: '152.4 x 35.6 x 45.7 cm',
    cbm: 0.120,
    moq: 25,
    fobTier: '$68.00 - $88.00 / pc',
    masterPack: '1 pc / KD flat pack carton',
    image: '../assets/dining_bench_live_edge.jpg',
    desc: 'Engineered to slide under the Heritage Trestle Dining Table. Solid Sheesham slab with natural live-edge contour and heavy black iron U-channel legs.'
  },
  'AA-CB-102': {
    sku: 'AA-CB-102',
    title: 'Deluxe Acacia End-Grain Charcuterie Board',
    category: 'Tabletop & Entertaining (Naturehood / Amazon)',
    species: 'End-Grain Acacia Hardwood & Stainless Steel',
    moisture: '8% - 10% Food-Grade Mineral Oil Conditioned',
    dimInches: '18.0" x 12.0" x 1.8"',
    dimCm: '45.7 x 30.5 x 4.6 cm',
    cbm: 0.006,
    moq: 60,
    fobTier: '$12.50 - $16.50 / pc',
    masterPack: '6 pcs / gift box display carton',
    image: '../assets/charcuterie_board_deluxe.jpg',
    desc: 'End-grain solid Acacia carving slab with perimeter juice groove and concealed slide drawer holding 3 brass-riveted stainless cheese knives. Top-ranking Amazon holiday gift line.'
  }
};

// Automatically sync ALL 333 SKUs into PRODUCT_CATALOG if products-data.js is loaded
function syncAllProductsToCatalog() {
  if (typeof window !== 'undefined' && window.ALL_PRODUCTS_500 && Array.isArray(window.ALL_PRODUCTS_500)) {
    window.ALL_PRODUCTS_500.forEach(item => {
      if (!PRODUCT_CATALOG[item.SKU]) {
        const dimParts = item.Dimensions ? item.Dimensions.split('/') : ['20" x 10" x 10"', '50 x 25 x 25 cm'];
        PRODUCT_CATALOG[item.SKU] = {
          sku: item.SKU,
          title: item.Product_Name,
          category: item.Category,
          department: item.Department || 'furniture',
          species: item.Material_Construction,
          moisture: '8% – 10% Kiln-Dried (Equilibrium)',
          dimInches: dimParts[0]?.trim() || item.Dimensions,
          dimCm: dimParts[1]?.trim() || '',
          cbm: parseFloat(item.CBM) || 0.01,
          moq: parseInt(item.MOQ) || 50,
          fobTier: item.FOB_Mundra_USD,
          retailEst: item.Western_Retail_USD || '$45 – $60',
          style: item.Style_Trend || 'Japandi Two-Tone',
          targetBuyers: item.Target_Buyers || 'Crate & Barrel, Zara Home',
          leadTime: item.LeadTime || '45–60 Days (FOB Mundra)',
          masterPack: 'Export 5-ply Corrugated Carton with Corner Buffers',
          image: item.Image,
          desc: item.Description
        };
      }
    });
  }
}
syncAllProductsToCatalog();

// Client-Side Container & RFQ Cart State (Cookie + localStorage Synced)
const RFQCart = {
  STORAGE_KEY: 'arawali_rfq_cart_v2',
  COOKIE_KEY: 'arawali_rfq_cart_v2',
  USER_ADDED_COOKIE: 'arawali_cart_user_added',

  _setCookie(name, value, days = 30) {
    try {
      const maxAge = days > 0 ? days * 86400 : 0;
      document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
    } catch (e) {}
  },

  _getCookie(name) {
    try {
      const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'));
      return match ? decodeURIComponent(match[1]) : null;
    } catch (e) {
      return null;
    }
  },

  hasUserAdded() {
    try {
      return this._getCookie(this.USER_ADDED_COOKIE) === '1' || localStorage.getItem(this.USER_ADDED_COOKIE) === '1';
    } catch (e) {
      return this._getCookie(this.USER_ADDED_COOKIE) === '1';
    }
  },

  _markUserAdded(active) {
    try {
      if (active) {
        this._setCookie(this.USER_ADDED_COOKIE, '1', 30);
        localStorage.setItem(this.USER_ADDED_COOKIE, '1');
      } else {
        this._setCookie(this.USER_ADDED_COOKIE, '', 0);
        localStorage.removeItem(this.USER_ADDED_COOKIE);
      }
    } catch (e) {}
  },

  get() {
    try {
      const cookieRaw = this._getCookie(this.COOKIE_KEY);
      if (cookieRaw) {
        const parsedCookie = JSON.parse(cookieRaw);
        if (parsedCookie && typeof parsedCookie === 'object') {
          // Hydrate compact cookie payload with catalog metadata if needed
          const hydrated = {};
          Object.keys(parsedCookie).forEach(sku => {
            const entry = parsedCookie[sku];
            const qty = typeof entry === 'number' ? entry : (entry && entry.qty) || 0;
            if (qty > 0) {
              const catItem = PRODUCT_CATALOG[sku] || {};
              hydrated[sku] = {
                sku,
                title: (entry && entry.title) || catItem.title || sku,
                cbm: (entry && entry.cbm) || catItem.cbm || 0.01,
                moq: (entry && entry.moq) || catItem.moq || 20,
                fobTier: (entry && entry.fobTier) || catItem.fobTier || '',
                qty
              };
            }
          });
          return hydrated;
        }
      }
      const data = localStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      return {};
    }
  },

  save(cart, markAdded = false) {
    try {
      const keys = Object.keys(cart).filter(k => cart[k] && cart[k].qty > 0);
      if (keys.length === 0) {
        localStorage.removeItem(this.STORAGE_KEY);
        this._setCookie(this.COOKIE_KEY, '', 0);
        this._markUserAdded(false);
      } else {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cart));
        // Store compact { sku: qty } map in cookie to stay well within 4KB cookie limit
        const compact = {};
        keys.forEach(k => { compact[k] = cart[k].qty; });
        this._setCookie(this.COOKIE_KEY, JSON.stringify(compact), 30);
        if (markAdded) this._markUserAdded(true);
      }
      window.dispatchEvent(new CustomEvent('rfq-cart-updated', { detail: cart }));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  },

  add(sku, qty = null) {
    const item = PRODUCT_CATALOG[sku];
    if (!item) return;

    const cart = this.get();
    const currentQty = cart[sku] ? cart[sku].qty : 0;
    const addQty = qty !== null ? qty : (cart[sku] ? 20 : item.moq);

    cart[sku] = {
      sku: item.sku,
      title: item.title,
      cbm: item.cbm,
      moq: item.moq,
      fobTier: item.fobTier,
      qty: (currentQty + addQty)
    };

    this.save(cart, true);
    showToast(`&#10003; Added ${sku}: ${item.title} (${cart[sku].qty} pcs)`);
  },

  setQty(sku, qty, markAdded = true) {
    const cart = this.get();
    if (qty <= 0) {
      if (cart[sku]) {
        delete cart[sku];
        this.save(cart, false);
      }
      return;
    }
    const item = PRODUCT_CATALOG[sku] || cart[sku] || { title: sku, cbm: 0.01, moq: 20, fobTier: '' };
    cart[sku] = {
      sku: sku,
      title: item.title || sku,
      cbm: item.cbm || 0.01,
      moq: item.moq || (cart[sku] && cart[sku].moq) || 20,
      fobTier: item.fobTier || (cart[sku] && cart[sku].fobTier) || '',
      qty: qty
    };
    this.save(cart, markAdded);
  },

  remove(sku) {
    const cart = this.get();
    if (cart[sku]) {
      delete cart[sku];
      this.save(cart, false);
    }
  },

  getTotalCBM() {
    const cart = this.get();
    return Object.values(cart).reduce((acc, it) => acc + (it.qty * it.cbm), 0);
  },

  getTotalUnits() {
    const cart = this.get();
    return Object.values(cart).reduce((acc, it) => acc + it.qty, 0);
  },

  getSKUCount() {
    return Object.keys(this.get()).length;
  }
};
window.RFQCart = RFQCart;
window.PRODUCT_CATALOG = PRODUCT_CATALOG;

// Web Audio API Acoustic Synthesizer (Endeavor Architecture Parity - Zero Network Calls)
const soundFX = {
  ctx: null,
  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },
  playTick(pitch = 1100) {
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.018, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.025);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.025);
    } catch (e) {}
  },
  playChime(pitch = 780) {
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.5, this.ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.035, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.14);
    } catch (e) {}
  }
};
window.soundFX = soundFX;


// ---- Responsive imagery helpers (WebP derivatives built by tools/build-images.py) ----
function webpBase(path) {
  if (!path) return '';
  return String(path)
    .replace('../assets/', '../assets/webp/')
    .replace(/\.(jpe?g|png)$/i, '');
}
function webpSrcset(path, widths) {
  if (!path) return '';
  const base = webpBase(path);
  if (!base) return '';
  return (widths || [480, 960, 1024]).map(w => `${base}${w === 1024 ? '' : '-' + w}.webp ${w}w`).join(', ');
}
function upgradeBackgrounds() {
  if (!window.CSS || !CSS.supports || !CSS.supports('background-image', 'image-set(url("x") type("image/webp"))')) return;
  document.querySelectorAll('[style*="background"]').forEach(el => {
    const bg = el.getAttribute('style') || '';
    const m = bg.match(/url\(['"]?(\.\.\/assets\/[^'")]+\.(?:jpe?g|png))['"]?\)/i);
    if (!m) return;
    const jpg = m[1];
    const webp = webpBase(jpg) + '.webp';
    const next = bg.replace(m[0], `image-set(url('${webp}') type('image/webp'), url('${jpg}') type('image/jpeg'))`);
    el.setAttribute('style', next);
  });
}
window.webpSrcset = webpSrcset;
window.upgradeBackgrounds = upgradeBackgrounds;

// DOM Initialization
document.addEventListener('DOMContentLoaded', () => {
  if (typeof syncAllProductsToCatalog === 'function') {
    syncAllProductsToCatalog();
  }
  initLenisSmoothScroll();
  initScrollReveals();
  initUIComponents();
  initContainerDock();
  initQuickSpecModal();
  initRFQPageIntegration();
  initContainerCalculator();
  initCommandPalette();
  upgradeBackgrounds();
});

// 2026 Luxury Inertial Smooth Scroll (Lenis)
function initLenisSmoothScroll() {
  if (typeof Lenis !== 'undefined') {
    try {
      const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.5,
        infinite: false,
      });

      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
      window.lenisInstance = lenis;
    } catch (e) {
      console.warn('Lenis smooth scroll failed to initialize:', e);
    }
  }
}

// 2026 Scroll-Triggered Reveal Animations
function initScrollReveals() {
  const targets = document.querySelectorAll(
    '.cat-tile, .card, .collection-card, .stat-item, .feature-item, .section-header, .highlight-image-box'
  );
  
  targets.forEach((el, index) => {
    el.classList.add('reveal-fade-up');
    el.style.transitionDelay = `${(index % 4) * 0.08}s`;
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -30px 0px'
    });

    targets.forEach(el => observer.observe(el));
  } else {
    targets.forEach(el => el.classList.add('is-visible'));
  }
}

// Setup General UI Interactions (Lakkadhaara-Grade Mobile Drawer & Desktop Nav)
function initUIComponents() {
  const navContainer = document.querySelector('.nav-container');
  const navLinks = document.querySelector('.nav-links');
  
  // Navbar scroll elevation
  const navbarEl = document.querySelector('.navbar');
  if (navbarEl) {
    const onNavScroll = () => navbarEl.classList.toggle('scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onNavScroll, { passive: true });
    onNavScroll();
  }

  // 1. Ensure Mobile Toggle Button Exists (Pinned left on mobile)
  let toggleBtn = document.querySelector('.nav-mobile-toggle');
  if (navContainer && !toggleBtn) {
    toggleBtn = document.createElement('button');
    toggleBtn.className = 'nav-mobile-toggle';
    toggleBtn.setAttribute('aria-label', 'Open Navigation Menu');
    toggleBtn.innerHTML = '☰';
    navContainer.insertBefore(toggleBtn, navContainer.firstChild);
  }

  // 2. Ensure Mobile Header Actions (Search & Cart) Exist on mobile
  let mobileActions = document.querySelector('.nav-mobile-actions');
  if (navContainer && !mobileActions) {
    mobileActions = document.createElement('div');
    mobileActions.className = 'nav-mobile-actions';
    mobileActions.innerHTML = `
      <button type="button" class="nav-mobile-action-btn" id="mobileSearchTrigger" aria-label="Search Catalog">🔍</button>
      <a href="rfq.html" class="nav-mobile-action-btn" id="mobileCartTrigger" aria-label="RFQ Cart">
        <span>📦</span>
        <span class="lkh-cart-badge nav-rfq-count">0</span>
      </a>
    `;
    navContainer.appendChild(mobileActions);
  }

  // 3. Mount Lakkadhaara-Grade Fullscreen Drawer (#lkhMobileDrawer)
  let drawer = document.getElementById('lkhMobileDrawer');
  if (!drawer) {
    drawer = document.createElement('div');
    drawer.className = 'lkh-mobile-drawer';
    drawer.id = 'lkhMobileDrawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `
      <div class="lkh-drawer-header">
        <button type="button" class="lkh-drawer-close" id="lkhDrawerClose" aria-label="Close navigation">✕</button>
        <a href="index.html" class="lkh-drawer-brand">
          <span class="lkh-brand-sub">ESTD. 2011 • JODHPUR</span>
          <span class="lkh-brand-title">ARAWALI ARTS</span>
        </a>
        <div class="lkh-drawer-actions">
          <button type="button" class="lkh-action-btn" id="lkhDrawerSearchBtn" aria-label="Search Catalog"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg></button>
          <a href="rfq.html" class="lkh-action-btn lkh-cart-btn" id="lkhDrawerCartBtn" aria-label="Container Load Cart">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
            <span class="lkh-cart-badge nav-rfq-count">0</span>
          </a>
        </div>
      </div>

      <nav class="lkh-nav-list" aria-label="Mobile Navigation Categories">
        <a href="living-dining.html" class="lkh-nav-item">
          <span>Living Room & Accents</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="living-dining.html" class="lkh-nav-item">
          <span>Dining Tables & Seating</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="case-goods.html" class="lkh-nav-item">
          <span>Cabinetry & Storage</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="tabletop.html" class="lkh-nav-item">
          <span>Kitchenware & Entertaining</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="wall-decor.html" class="lkh-nav-item">
          <span>Architectural Wall Decor</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="lighting-hearth.html" class="lkh-nav-item">
          <span>Lighting &amp; Fireplace Hearthcraft</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="garden-outdoor.html" class="lkh-nav-item">
          <span>Garden, Patio &amp; Outdoor Living</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="office-vanity.html" class="lkh-nav-item">
          <span>Home Office, Keepsakes &amp; Vanity</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="kids-leisure.html" class="lkh-nav-item">
          <span>Kids, Pets, Leisure &amp; Heritage</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="collections.html" class="lkh-nav-item lkh-nav-featured">
          <span>All 50 Product Lines</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="trade.html" class="lkh-nav-item lkh-nav-featured">
          <span>Wholesale &amp; Trade Program</span>
          <span class="lkh-arrow">→</span>
        </a>
        <a href="../catalogue/arawali_arts_corporate_brochure.html" target="_blank" class="lkh-nav-item lkh-nav-featured">
          <span>Export Catalogue & Brochure ↗</span>
          <span class="lkh-arrow">→</span>
        </a>
      </nav>

      <div class="lkh-drawer-bottom">
        <div class="lkh-utility-links">
          <a href="compliance.html" class="lkh-util-link">Export Compliance & Certifications</a>
          <a href="rfq.html" class="lkh-util-link">Container CBM Estimator</a>
        </div>
        <a href="rfq.html" class="lkh-rfq-cta">Request an RFQ / Wholesale Price List</a>
        <div class="lkh-footer-desk">
          <span>✦ Jodhpur Artisanal Export Guild • Mundra Port Direct</span>
          <span>Solid Sheesham, Mango & Acacia • Lacey Act & VRIKSH Certified</span>
          <a href="mailto:export@arawaliarts.com" class="lkh-desk-email">export@arawaliarts.com</a>
        </div>
      </div>
    `;
    document.body.appendChild(drawer);
  }

  // Drawer Open/Close Controllers
  function openLkhDrawer() {
    const d = drawer || document.getElementById('lkhMobileDrawer');
    if (d) {
      d.classList.add('is-open');
      d.setAttribute('aria-hidden', 'false');
    }
    document.body.style.overflow = 'hidden';
  }

  function closeLkhDrawer() {
    const d = drawer || document.getElementById('lkhMobileDrawer');
    if (d) {
      d.classList.remove('is-open');
      d.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }

  window.openLkhDrawer = openLkhDrawer;
  window.closeLkhDrawer = closeLkhDrawer;

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLkhDrawer();
    });
  }

  // Document-level delegation for hamburger toggle so it NEVER fails regardless of re-render or click target
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#nav-mobile-btn, .nav-mobile-toggle');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      openLkhDrawer();
    }
  });

  const drawerCloseBtn = document.getElementById('lkhDrawerClose');
  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener('click', closeLkhDrawer);
  }

  // Close drawer on clicking any nav item inside drawer
  drawer.querySelectorAll('.lkh-nav-item, .lkh-util-link, .lkh-rfq-cta').forEach(link => {
    link.addEventListener('click', closeLkhDrawer);
  });

  // Wire search triggers to open Cmd+K search modal
  const openSearchModal = () => {
    closeLkhDrawer();
    if (window.openCommandPalette) {
      window.openCommandPalette();
    }
  };

  const lkhSearchBtn = document.getElementById('lkhDrawerSearchBtn');
  if (lkhSearchBtn) lkhSearchBtn.addEventListener('click', openSearchModal);

  const mobileSearchTrigger = document.getElementById('mobileSearchTrigger');
  if (mobileSearchTrigger) mobileSearchTrigger.addEventListener('click', openSearchModal);

  // Close drawer on ESC key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      closeLkhDrawer();
    }
  });

  // Auto-close on viewport resize back to desktop
  window.addEventListener('resize', () => {
    if (window.innerWidth > 992 && drawer.classList.contains('is-open')) {
      closeLkhDrawer();
    }
  });

  // Sync RFQ item counter across all badges
  function updateAllCartBadges() {
    let count = 0;
    try {
      if (typeof RFQCart !== 'undefined' && RFQCart.getSKUCount) {
        count = RFQCart.getSKUCount();
      }
    } catch(e) {}
    document.querySelectorAll('.nav-rfq-count').forEach(el => {
      el.textContent = count;
      if (el.classList.contains('lkh-cart-badge')) {
        el.style.display = count > 0 ? 'inline-flex' : 'none';
      }
    });
  }
  updateAllCartBadges();
  window.addEventListener('rfq-cart-updated', updateAllCartBadges);

  // Desktop Mega Dropdown Controller (Click-to-Toggle — Zero Accidental Hover Popups)
  const dropdown = navLinks ? navLinks.querySelector('.dropdown') : null;
  if (dropdown) {
    const dropbtn = dropdown.querySelector('.dropbtn');
    if (dropbtn) {
      dropbtn.addEventListener('click', (e) => {
        e.preventDefault();
        dropdown.classList.toggle('is-open');
      });
    }

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('is-open');
      }
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.classList.remove('is-open');
      }
    });
  }

  // Bind all "+ Add to Container" buttons
  document.querySelectorAll('.card-btn-add').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const sku = btn.dataset.sku;
      if (sku) {
        RFQCart.add(sku);
        btn.classList.add('added');
        btn.innerHTML = '&#10003; Added to Container';
        setTimeout(() => {
          btn.classList.remove('added');
          btn.innerHTML = '+ Add to RFQ';
        }, 1500);
      }
    });
  });

  // Category Filtering
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.product-card-item');
  if (filterBtns.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        cards.forEach(card => {
          if (filter === 'all' || card.dataset.category === filter) {
            card.style.display = 'flex';
            setTimeout(() => card.style.opacity = '1', 50);
          } else {
            card.style.opacity = '0';
            setTimeout(() => card.style.display = 'none', 200);
          }
        });
      });
    });
  }
}

// Global Sticky Container Dock
function initContainerDock() {
  let dock = document.querySelector('.container-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.className = 'container-dock';
    dock.style.display = 'none'; // Hidden by default when empty
    dock.innerHTML = `
      <div class="dock-inner">
        <div class="dock-info">
          <div class="dock-title-row">
            <span class="dock-icon">&#128230;</span>
            <strong class="dock-heading">Container Load:</strong>
            <span id="dock-cbm-val" class="dock-cbm-val">0.00 CBM</span>
            <span id="dock-sku-count" class="dock-sku-count">(0 SKUs)</span>
          </div>
          <div class="dock-meter-wrap" title="Loading Volume against 20ft FCL Capacity (28 CBM)">
            <div id="dock-meter-fill" class="dock-meter-fill"></div>
          </div>
          <span id="dock-fcl-pct" class="dock-fcl-pct">0% of 20ft FCL</span>
        </div>
        <div class="dock-actions">
          <a href="rfq.html" class="dock-btn">Review RFQ →</a>
          <button type="button" class="dock-minimize-btn" title="Dismiss Dock" aria-label="Dismiss container dock">✕</button>
        </div>
      </div>
    `;
    document.body.appendChild(dock);

    const minBtn = dock.querySelector('.dock-minimize-btn');
    if (minBtn) {
      minBtn.onclick = (e) => {
        e.stopPropagation();
        dock.classList.toggle('minimized');
      };
    }
  }

  function updateDock() {
    const totalCbm = RFQCart.getTotalCBM();
    const skuCount = RFQCart.getSKUCount();
    const cbmValEl = document.getElementById('dock-cbm-val');
    const skuCountEl = document.getElementById('dock-sku-count');
    const meterEl = document.getElementById('dock-meter-fill');
    const fclPctEl = document.getElementById('dock-fcl-pct');

    if (!cbmValEl) return;

    cbmValEl.textContent = `${totalCbm.toFixed(2)} CBM`;
    skuCountEl.textContent = `(${skuCount} SKU${skuCount === 1 ? '' : 's'})`;

    const pct20 = Math.min(Math.round((totalCbm / 28) * 100), 100);
    if (meterEl) meterEl.style.width = `${pct20}%`;
    if (fclPctEl) fclPctEl.textContent = `${pct20}% of 20ft FCL (28 CBM)`;

    if (skuCount > 0 && RFQCart.hasUserAdded()) {
      dock.style.display = 'flex';
      dock.classList.add('active');
    } else {
      dock.style.display = 'none';
      dock.classList.remove('active');
    }
  }

  window.addEventListener('rfq-cart-updated', updateDock);
  updateDock();
}

// Quick View Spec Sheet Modal (Endeavor Architecture Parity)
function initQuickSpecModal() {
  let modal = document.querySelector('.modal-overlay');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-dialog" data-lenis-prevent="true">
        <button class="modal-close-btn" aria-label="Close dialog">✕</button>
        
        <!-- LEFT: STUDIO VISUAL & COMPLIANCE DOSSIER -->
        <div class="modal-image-col">
          <div class="modal-img-wrapper">
            <img id="modal-img" src="" alt="Product Specification Preview">
            <div class="modal-img-origin-badge">📍 Jodhpur Guild • Estd. 2011</div>
            <div class="modal-zoom-hint">&#10022; 100% Commercial Studio Master</div>
          </div>

          <!-- Official Export Compliance & Quality Audit Dossier -->
          <div class="modal-compliance-card">
            <div class="comp-card-header">
              <span class="comp-card-dot"></span>
              <span class="comp-card-title">EXPORT QUALITY &amp; COMPLIANCE AUDIT</span>
            </div>
            <div class="comp-card-rows">
              <div class="comp-item">
                <div class="comp-item-icon">&#127807;</div>
                <div class="comp-item-content">
                  <div class="comp-item-title-row">
                    <span class="comp-name">VRIKSH Legal Timber</span>
                    <span class="comp-status-tag green">VERIFIED</span>
                  </div>
                  <p class="comp-desc">Lacey Act &amp; EUDR Deforestation Geolocation pre-cleared for US &amp; EU customs.</p>
                </div>
              </div>

              <div class="comp-item">
                <div class="comp-item-icon">&#129717;</div>
                <div class="comp-item-content">
                  <div class="comp-item-title-row">
                    <span class="comp-name" id="modal-moisture-badge">8%–10% Kiln Moisture</span>
                    <span class="comp-status-tag gold">ANTI-WARP SLA</span>
                  </div>
                  <p class="comp-desc">Automated sensor vacuum kiln seasoning; zero acclimatization warping guaranteed.</p>
                </div>
              </div>

              <div class="comp-item">
                <div class="comp-item-icon">&#128230;</div>
                <div class="comp-item-content">
                  <div class="comp-item-title-row">
                    <span class="comp-name">ISTA-1A Drop-Tested Carton</span>
                    <span class="comp-status-tag blue">TESTED PASS</span>
                  </div>
                  <p class="comp-desc">5-ply master export pack with high-density EPS edge buffers engineered for ocean freight.</p>
                </div>
              </div>
            </div>
            <div class="comp-card-footer">
              <span>Port: Mundra (INMUN)</span>
              <span>•</span>
              <span id="modal-lead-time">Lead Time: 45–60 Days</span>
            </div>
          </div>
        </div>

        <!-- RIGHT: COMMERCIAL EXPORT SPECIFICATIONS & PINNED ACTION DOCK -->
        <div class="modal-info-col">
          
          <!-- Top Scrollable Specs Container -->
          <div class="modal-info-scroll" data-lenis-prevent="true">
            <!-- Metadata Bar -->
            <div class="modal-header-meta">
              <div class="modal-badge-group">
                <span id="modal-sku" class="modal-sku-tag">SKU</span>
                <span id="modal-cat-tag" class="modal-cat-tag">Category</span>
                <span id="modal-benchmark-tag" class="modal-benchmark-tag">Retail Est: $45–$60</span>
              </div>
              <span class="modal-verified-pill">&#10003; Export Verified</span>
            </div>

            <!-- Title & Executive Summary -->
            <h2 id="modal-title" class="modal-title">Product Name</h2>
            <p id="modal-desc" class="modal-desc"></p>

            <!-- Commercial 3-Up Metric Cards (Endeavor Parity) -->
            <div class="modal-metrics-card">
              <div class="modal-metric-cell">
                <span class="metric-label">FOB Mundra Tier</span>
                <span class="metric-val" id="modal-fob">--</span>
                <span class="metric-sub">Port of Lading (FCL)</span>
              </div>
              <div class="modal-metric-cell">
                <span class="metric-label">Unit Volume</span>
                <span class="metric-val" id="modal-cbm">--</span>
                <span class="metric-sub">Shipping Density</span>
              </div>
              <div class="modal-metric-cell">
                <span class="metric-label">Minimum Order</span>
                <span class="metric-val" id="modal-moq">--</span>
                <span class="metric-sub">Master Pack MOQ</span>
              </div>
            </div>

            <!-- Technical Specifications Dossier (Clean 2-Column Grid) -->
            <div class="modal-spec-section-header">
              <span class="spec-sec-title">Commercial Specifications &amp; Yield</span>
              <span class="spec-sec-tag">Standard Export Grade</span>
            </div>

            <div class="modal-specs-dossier-grid">
              <div class="dossier-cell">
                <span class="dossier-label">Timber / Species</span>
                <span class="dossier-val" id="modal-species">Solid Mango Wood</span>
              </div>
              <div class="dossier-cell">
                <span class="dossier-label">Style / Trend</span>
                <span class="dossier-val" id="modal-style">Japandi Two-Tone</span>
              </div>
              <div class="dossier-cell">
                <span class="dossier-label">Dimensions (US)</span>
                <span class="dossier-val" id="modal-dim-in">Dia 12" x 5.5"</span>
              </div>
              <div class="dossier-cell">
                <span class="dossier-label">Dimensions (Metric)</span>
                <span class="dossier-val" id="modal-dim-cm">Dia 30 x 14 cm</span>
              </div>
              <div class="dossier-cell">
                <span class="dossier-label">Master Packaging</span>
                <span class="dossier-val" id="modal-pack">5-Ply Carton + EPS</span>
              </div>
              <div class="dossier-cell">
                <span class="dossier-label">Target Retail Benchmark</span>
                <span class="dossier-val" id="modal-target-retail">Crate &amp; Barrel, Zara Home</span>
              </div>
              <div class="dossier-cell full-width">
                <span class="dossier-label">Container Yield (Est.)</span>
                <span class="dossier-val highlight" id="modal-yield">~1,860 pcs (20ft FCL) • ~4,530 pcs (40ft HQ)</span>
              </div>
              <div class="dossier-cell full-width">
                <span class="dossier-label">Trade Regulatory Compliance</span>
                <span class="dossier-val">US Lacey Act • EUDR Geolocation • ISPM-15 Heat Treated</span>
              </div>
            </div>
          </div>

          <!-- Pinned Sticky Action Footer (Always 100% visible immediately!) -->
          <div class="modal-action-dock">
            <div class="modal-qty-controls">
              <div class="modal-qty-left">
                <span class="modal-qty-label">Order Volume:</span>
                <div class="modal-stepper">
                  <button type="button" class="stepper-btn" id="modal-qty-minus" aria-label="Decrease quantity">−</button>
                  <input type="number" id="modal-qty-input" class="modal-qty-input" value="50" min="10" step="10">
                  <button type="button" class="stepper-btn" id="modal-qty-plus" aria-label="Increase quantity">+</button>
                </div>
              </div>
              <div class="modal-live-cbm-badge">
                <span id="modal-live-cbm">0.75 CBM • 180 kg payload</span>
              </div>
            </div>

            <div class="modal-btn-group">
              <button id="modal-add-btn" class="modal-btn-primary">+ Add to Container RFQ</button>
              <a href="rfq.html" class="modal-btn-secondary" id="modal-direct-rfq">Review Container →</a>
            </div>
          </div>

        </div>
      </div>
    `;
    document.body.appendChild(modal);

    function closeModal() {
      modal.classList.remove('open');
      document.body.classList.remove('modal-open');
      if (window.lenis && typeof window.lenis.start === 'function') {
        window.lenis.start();
      }
    }

    modal.querySelector('.modal-close-btn').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });

    // Stepper buttons
    const qtyInput = document.getElementById('modal-qty-input');
    const minusBtn = document.getElementById('modal-qty-minus');
    const plusBtn = document.getElementById('modal-qty-plus');
    const liveCbmEl = document.getElementById('modal-live-cbm');

    function updateLiveMath(item) {
      if (!item) return;
      const q = Math.max(parseInt(qtyInput.value, 10) || item.moq, 10);
      const cbmVal = parseFloat(item.cbm) || 0.015;
      const totalCbm = (q * cbmVal).toFixed(3);
      const totalKg = Math.round(totalCbm * 240);
      liveCbmEl.textContent = `${totalCbm} CBM • ${totalKg} kg payload`;
    }

    minusBtn.onclick = () => {
      let v = parseInt(qtyInput.value, 10) || 50;
      if (v > 10) {
        qtyInput.value = v - 10;
        if (window.currentModalItem) updateLiveMath(window.currentModalItem);
      }
    };
    plusBtn.onclick = () => {
      let v = parseInt(qtyInput.value, 10) || 50;
      qtyInput.value = v + 10;
      if (window.currentModalItem) updateLiveMath(window.currentModalItem);
    };
    qtyInput.oninput = () => {
      if (window.currentModalItem) updateLiveMath(window.currentModalItem);
    };
  }

  function bindSpecTriggers() {
    document.querySelectorAll('.btn-spec, [data-action="spec"]').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const sku = btn.dataset.sku || btn.getAttribute('data-sku');
        openModal(sku);
      };
    });
  }
  bindSpecTriggers();
  window.bindSpecTriggers = bindSpecTriggers;

  function openModal(sku) {
    syncAllProductsToCatalog();
    const item = PRODUCT_CATALOG[sku];
    if (!item) return;
    window.currentModalItem = item;

    document.getElementById('modal-img').src = item.image;
    document.getElementById('modal-sku').textContent = item.sku;
    document.getElementById('modal-cat-tag').textContent = item.category?.split(':')[1]?.trim() || item.category || 'Export Collection';
    
    const benchmarkEl = document.getElementById('modal-benchmark-tag');
    if (benchmarkEl) {
      benchmarkEl.textContent = `Retail Est: ${item.retailEst || '$45 – $60'}`;
    }

    document.getElementById('modal-title').textContent = item.title;

    // Clean concise description (crisp commercial summary)
    let cleanDesc = (item.desc || '').trim();
    if (cleanDesc.includes('. ')) {
      const sentences = cleanDesc.split('. ').filter(Boolean);
      cleanDesc = sentences[0];
      if (!cleanDesc.endsWith('.')) cleanDesc += '.';
    }
    document.getElementById('modal-desc').textContent = cleanDesc;

    document.getElementById('modal-species').textContent = item.species || 'Solid Hardwood (Sheesham / Mango / Acacia)';
    
    const styleEl = document.getElementById('modal-style');
    if (styleEl) {
      styleEl.textContent = item.style || 'Artisanal Contemporary';
    }

    const targetEl = document.getElementById('modal-target-retail');
    if (targetEl) {
      targetEl.textContent = item.targetBuyers || 'Crate & Barrel, Zara Home, RH';
    }

    const leadEl = document.getElementById('modal-lead-time');
    if (leadEl) {
      leadEl.textContent = `Lead Time: ${item.leadTime || '45–60 Days'}`;
    }

    document.getElementById('modal-moisture-badge').textContent = item.moisture || '8%–10% Kiln Moisture (Anti-Warp)';
    document.getElementById('modal-dim-in').textContent = item.dimInches;
    document.getElementById('modal-dim-cm').textContent = item.dimCm || 'Standard Export Metric';
    document.getElementById('modal-cbm').textContent = `${item.cbm} CBM`;
    document.getElementById('modal-moq').textContent = `${item.moq} Pcs`;
    document.getElementById('modal-fob').textContent = item.fobTier;
    document.getElementById('modal-pack').textContent = item.masterPack;

    // Calculate approximate container yields
    const cbmVal = parseFloat(item.cbm) || 0.015;
    const yield20 = Math.floor(28 / cbmVal);
    const yield40 = Math.floor(68 / cbmVal);
    document.getElementById('modal-yield').textContent = `~${yield20.toLocaleString()} pcs (20ft FCL) • ~${yield40.toLocaleString()} pcs (40ft HQ)`;

    const qtyInput = document.getElementById('modal-qty-input');
    qtyInput.value = item.moq || 50;

    // Update live math
    const totalCbm = ((item.moq || 50) * cbmVal).toFixed(3);
    const totalKg = Math.round(totalCbm * 240);
    document.getElementById('modal-live-cbm').textContent = `${totalCbm} CBM • ${totalKg} kg payload`;

    const addBtn = document.getElementById('modal-add-btn');
    addBtn.textContent = '+ Add to Container RFQ';
    addBtn.style.background = '';
    addBtn.onclick = () => {
      const q = parseInt(qtyInput.value, 10) || item.moq;
      RFQCart.add(sku, q);
      if (window.soundFX) window.soundFX.playTick(1200);
      addBtn.textContent = `✓ Added ${q} Units to RFQ!`;
      addBtn.style.background = 'linear-gradient(135deg, #2E7D32 0%, #388E3C 100%)';
      setTimeout(() => {
        closeModal();
      }, 700);
    };

    modal.classList.add('open');
    document.body.classList.add('modal-open');
    const scrollPane = modal.querySelector('.modal-info-scroll');
    if (scrollPane) {
      scrollPane.scrollTop = 0;
    }
    if (window.lenis && typeof window.lenis.stop === 'function') {
      window.lenis.stop();
    }
  }
  window.openProductSpec = openModal;
}

// Toast Feedback Notification
function showToast(message) {
  let toast = document.querySelector('.toast-notice');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast-notice';
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add('visible');
  setTimeout(() => {
    toast.classList.remove('visible');
  }, 2800);
}

// Interactive Container Loading Calculator on rfq.html
function initContainerCalculator() {
  const containerList = document.getElementById('calculator-items-list') || document.querySelector('.calculator-card > div > div:first-child > div');
  const usedCbmDisplay = document.getElementById('used-cbm');
  const usedWeightDisplay = document.getElementById('used-weight');
  const fcl20Progress = document.getElementById('fcl-20-progress');
  const fcl20Text = document.getElementById('fcl-20-text');
  const fcl40Progress = document.getElementById('fcl-40-progress');
  const fcl40Text = document.getElementById('fcl-40-text');
  const weightProgress = document.getElementById('weight-progress');
  const weightLimitText = document.getElementById('weight-limit-text');
  const skuSelect = document.getElementById('catalog-sku-select');
  const addSkuBtn = document.getElementById('btn-add-sku-to-cbm');

  if (!usedCbmDisplay) return;

  function bindRowEvents(row) {
    const input = row.querySelector('.cbm-qty-input');
    const minusBtn = row.querySelector('.btn-minus');
    const plusBtn = row.querySelector('.btn-plus');
    const removeBtn = row.querySelector('.calc-remove-btn');

    if (input) {
      input.addEventListener('input', () => {
        soundFX.playTick(1000);
        recalculate();
      });
    }
    if (minusBtn && input) {
      minusBtn.onclick = () => {
        const step = parseInt(input.step, 10) || 10;
        const current = parseInt(input.value, 10) || 0;
        input.value = Math.max(0, current - step);
        soundFX.playTick(850);
        recalculate();
      };
    }
    if (plusBtn && input) {
      plusBtn.onclick = () => {
        const step = parseInt(input.step, 10) || 10;
        const current = parseInt(input.value, 10) || 0;
        input.value = current + step;
        soundFX.playTick(1250);
        recalculate();
      };
    }
    if (removeBtn) {
      removeBtn.onclick = () => {
        const sku = removeBtn.dataset.sku;
        if (sku) {
          RFQCart.remove(sku);
        }
        soundFX.playTick(700);
        row.remove();
        recalculate();
      };
    }
  }

  function createRow(item, qty) {
    const row = document.createElement('div');
    row.className = 'calc-item-row';
    row.dataset.sku = item.sku;
    row.innerHTML = `
      <div class="calc-item-info">
        <strong class="calc-item-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</strong>
        <span class="calc-item-meta">${escapeHtml(item.sku)} • ${escapeHtml(item.cbm)} CBM/pc • MOQ ${escapeHtml(item.moq || 20)}</span>
      </div>
      <div class="calc-qty-control">
        <button type="button" class="calc-qty-btn btn-minus" data-sku="${escapeHtml(item.sku)}" aria-label="Decrease quantity">−</button>
        <input type="number" class="cbm-qty-input" data-sku="${escapeHtml(item.sku)}" data-cbm="${escapeHtml(item.cbm)}" value="${escapeHtml(qty)}" min="0" step="10">
        <button type="button" class="calc-qty-btn btn-plus" data-sku="${escapeHtml(item.sku)}" aria-label="Increase quantity">+</button>
        <button type="button" class="calc-remove-btn" data-sku="${escapeHtml(item.sku)}" title="Remove SKU" aria-label="Remove SKU">✕</button>
      </div>
    `;
    bindRowEvents(row);
    return row;
  }

  // Bind existing static rows
  if (containerList) {
    containerList.querySelectorAll('.calc-item-row').forEach(bindRowEvents);
  }

  // Dynamically insert any items from cart that aren't already listed in calculator
  const cart = RFQCart.get();
  if (containerList && Object.keys(cart).length > 0) {
    Object.keys(cart).forEach(sku => {
      const existingInput = containerList.querySelector(`input[data-sku="${sku}"]`);
      if (existingInput) {
        existingInput.value = cart[sku].qty;
      } else {
        const item = PRODUCT_CATALOG[sku];
        if (item) {
          const row = createRow(item, cart[sku].qty);
          containerList.insertBefore(row, containerList.firstChild);
        }
      }
    });
  }

  // Populate the 333-SKU Master Catalog Quick Add Dropdown with cleanly truncated option labels
  if (skuSelect && window.ALL_PRODUCTS_500) {
    if (skuSelect.options.length <= 1) {
      const sortedItems = [...window.ALL_PRODUCTS_500].sort((a,b) => a.SKU.localeCompare(b.SKU));
      sortedItems.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.SKU;
        const title = item.Product_Name || item.Title || item.title || item.SKU;
        const cleanTitle = title.length > 30 ? title.slice(0, 28) + '…' : title;
        opt.textContent = `${item.SKU} — ${cleanTitle} (${item.CBM} CBM | MOQ ${item.MOQ})`;
        skuSelect.appendChild(opt);
      });
    }

    if (addSkuBtn) {
      addSkuBtn.onclick = function() {
        const selectedSku = skuSelect.value;
        if (!selectedSku) return;
        const item = PRODUCT_CATALOG[selectedSku];
        if (!item) return;

        let existingInput = containerList.querySelector(`input[data-sku="${selectedSku}"]`);
        if (existingInput) {
          existingInput.value = (parseInt(existingInput.value, 10) || 0) + (parseInt(item.moq, 10) || 20);
          existingInput.focus();
        } else {
          const row = createRow(item, item.moq || 20);
          containerList.insertBefore(row, containerList.firstChild);
          const newInput = row.querySelector('.cbm-qty-input');
          if (newInput) newInput.focus();
        }
        soundFX.playChime(880);
        recalculate();
      };
    }
  }

  function recalculate(syncCart = true) {
    const calcInputs = document.querySelectorAll('.cbm-qty-input');
    let totalCbm = 0;
    calcInputs.forEach(input => {
      const qty = parseInt(input.value, 10) || 0;
      const cbmPerUnit = parseFloat(input.dataset.cbm) || 0;
      totalCbm += qty * cbmPerUnit;

      const sku = input.dataset.sku;
      if (syncCart && sku) {
        if (qty > 0) {
          RFQCart.setQty(sku, qty, true);
        } else {
          RFQCart.remove(sku);
        }
      }
    });

    const roundedCbm = totalCbm.toFixed(2);
    usedCbmDisplay.textContent = roundedCbm + ' CBM';

    // Volume progress (20ft FCL = 28 CBM, 40ft HQ = 68 CBM)
    const pct20 = Math.min(Math.round((totalCbm / 28) * 100), 100);
    if (fcl20Progress) fcl20Progress.style.width = pct20 + '%';
    if (fcl20Text) fcl20Text.textContent = `${pct20}% of 20ft FCL (28 CBM)`;

    const pct40 = Math.min(Math.round((totalCbm / 68) * 100), 100);
    if (fcl40Progress) fcl40Progress.style.width = pct40 + '%';
    if (fcl40Text) fcl40Text.textContent = `${pct40}% of 40ft HQ (68 CBM)`;

    // Weight progress (Average export packaged density = 240 kg / CBM, 20ft legal payload ceiling = 21.8 MT)
    const totalWeightKg = Math.round(totalCbm * 240);
    const totalWeightMt = (totalWeightKg / 1000).toFixed(2);
    if (usedWeightDisplay) {
      usedWeightDisplay.innerHTML = `${totalWeightMt} MT <span class="sub-weight">(${totalWeightKg.toLocaleString()} kg)</span>`;
    }
    const maxPayloadKg = 21800; // 21.8 Metric Tonnes
    const pctWeight = Math.min(Math.round((totalWeightKg / maxPayloadKg) * 100), 100);
    if (weightProgress) weightProgress.style.width = pctWeight + '%';
    if (weightLimitText) weightLimitText.textContent = `${pctWeight}% of Max Payload (21.8 MT)`;

    updateRFQSummary(totalWeightMt);
  }

  function updateRFQSummary(totalWeightMt) {
    const rfqTextarea = document.getElementById('message');
    if (!rfqTextarea) return;
    const currentCart = RFQCart.get();
    const skus = Object.keys(currentCart).filter(s => currentCart[s].qty > 0);
    if (skus.length > 0) {
      let lines = ['I would like to request an official FOB Mundra quotation and container packing proposal for:'];
      skus.forEach(s => {
        const it = currentCart[s];
        lines.push(`• ${it.sku}: ${it.title} — Qty: ${it.qty} pcs (Total: ${(it.qty * it.cbm).toFixed(3)} CBM)`);
      });
      const cbm = RFQCart.getTotalCBM().toFixed(2);
      lines.push(`\nCalculated Total Container Volume: ${cbm} CBM`);
      if (totalWeightMt) {
        lines.push(`Estimated Gross Cargo Weight: ${totalWeightMt} Metric Tonnes`);
      }
      rfqTextarea.value = lines.join('\n');
    }
  }

  recalculate(false);
}

// Deep Integration on rfq.html (Syncs cart into container items and message box)
function initRFQPageIntegration() {
  const urlParams = new URLSearchParams(window.location.search);
  const paramSku = urlParams.get('sku');
  if (paramSku && PRODUCT_CATALOG[paramSku]) {
    RFQCart.add(paramSku);
  }
}

// Global 2026 Department Dynamic Grid Renderer
function initDepartmentPage(config) {
  const { department, gridId, filterContainerId, counterId, categories, searchInputId } = config;
  const grid = document.getElementById(gridId);
  if (!grid || !window.ALL_PRODUCTS_500) return;

  // Ensure catalog data is loaded into PRODUCT_CATALOG
  if (typeof syncAllProductsToCatalog === 'function') {
    syncAllProductsToCatalog();
  }

  // Filter department items
  let deptItems = window.ALL_PRODUCTS_500.filter(item => {
    if (categories && Array.isArray(categories)) {
      return categories.some(cat => item.Category.toLowerCase().includes(cat.toLowerCase()));
    }
    if (department) {
      return item.Department === department;
    }
    return true;
  });

  let activeSubcat = 'ALL';
  let searchQuery = '';

  function render() {
    let items = deptItems.filter(item => {
      const matchCat = activeSubcat === 'ALL' || item.Category.toLowerCase().includes(activeSubcat.toLowerCase());
      const matchSearch = !searchQuery || 
        item.SKU.toLowerCase().includes(searchQuery) ||
        item.Product_Name.toLowerCase().includes(searchQuery) ||
        item.Material_Construction.toLowerCase().includes(searchQuery) ||
        (item.Target_Buyers && item.Target_Buyers.toLowerCase().includes(searchQuery));
      return matchCat && matchSearch;
    });

    if (counterId) {
      const counterEl = document.getElementById(counterId);
      if (counterEl) counterEl.innerHTML = `${items.length} of ${deptItems.length} SKUs`;
    }

    grid.innerHTML = '';
    if (items.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
        <h3>No matching products found</h3>
        <p>Try resetting the category filter or search term.</p>
      </div>`;
      return;
    }

    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-image-wrapper" onclick="window.openProductSpec && window.openProductSpec('${escapeHtml(item.SKU)}')" style="cursor: pointer;">
          <span class="card-badge">SKU: ${escapeHtml(item.SKU)}</span>
          <img src="${escapeHtml(item.Image)}" srcset="${escapeHtml(webpSrcset(item.Image))}" sizes="(max-width: 640px) 92vw, (max-width: 1100px) 45vw, 300px" alt="${escapeHtml(item.Product_Name)}" loading="lazy" decoding="async">
        </div>
        <div class="card-content">
          <span class="card-category">${escapeHtml(item.Category.split(':')[1]?.trim() || item.Category)}</span>
          <h3 class="card-title" onclick="window.openProductSpec && window.openProductSpec('${escapeHtml(item.SKU)}')" style="cursor: pointer;">${escapeHtml(item.Product_Name)}</h3>
          <p class="card-description">${escapeHtml(item.Material_Construction)}</p>
          <div class="card-specs">
            <span><strong>Dim:</strong> ${escapeHtml(item.Dimensions.split('/')[0])}</span>
            <span><strong>CBM:</strong> ${escapeHtml(item.CBM)}</span>
            <span><strong>FOB:</strong> ${escapeHtml(item.FOB_Mundra_USD)}</span>
          </div>
          <div style="font-size: 0.8rem; color: #665C54; margin-top: 6px; display: flex; justify-content: space-between;">
            <span><strong>Retail:</strong> ${escapeHtml(item.Western_Retail_USD)}</span>
            <span><strong>MOQ:</strong> ${escapeHtml(item.MOQ || '25 Pcs')}</span>
          </div>
          <div class="target-buyer-tag" style="margin-top: 6px;">Target: ${escapeHtml(item.Target_Buyers)}</div>
          <div class="card-actions">
            <button class="card-btn-add" data-sku="${escapeHtml(item.SKU)}">+ Add to RFQ</button>
            <button class="btn-spec" data-sku="${escapeHtml(item.SKU)}" title="View Full Export Spec Sheet">Specs ℹ</button>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    // Re-bind actions
    if (window.bindSpecTriggers) window.bindSpecTriggers();
    grid.querySelectorAll('.card-btn-add').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const sku = btn.getAttribute('data-sku');
        const prod = PRODUCT_CATALOG[sku];
        if (prod && window.RFQCart) {
          window.RFQCart.add(sku);
          btn.textContent = '&#10003; Added to Load';
          btn.style.background = '#2E7D32';
          setTimeout(() => {
            btn.textContent = '+ Add to RFQ';
            btn.style.background = '';
          }, 1200);
        }
      };
    });
  }

  // Populate subcategory filter pills if container provided
  const filterBox = document.getElementById(filterContainerId);
  if (filterBox) {
    const cats = [...new Set(deptItems.map(i => i.Category))].filter(Boolean);
    filterBox.innerHTML = '';
    
    const allBtn = document.createElement('button');
    allBtn.className = 'filter-tag-btn active';
    allBtn.innerHTML = `<span>All</span> <span class="badge-pill">${deptItems.length}</span>`;
    allBtn.onclick = () => {
      filterBox.querySelectorAll('.filter-tag-btn').forEach(b => b.classList.remove('active'));
      allBtn.classList.add('active');
      activeSubcat = 'ALL';
      render();
    };
    filterBox.appendChild(allBtn);

    cats.forEach(c => {
      const cName = c.split(':')[1]?.trim() || c;
      const cCount = deptItems.filter(i => i.Category === c).length;
      const btn = document.createElement('button');
      btn.className = 'filter-tag-btn';
      btn.innerHTML = `<span>${cName}</span> <span class="badge-pill">${cCount}</span>`;
      btn.onclick = () => {
        filterBox.querySelectorAll('.filter-tag-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSubcat = c;
        render();
      };
      filterBox.appendChild(btn);
    });
  }

  // Search input binding if present
  if (searchInputId) {
    const searchEl = document.getElementById(searchInputId);
    if (searchEl) {
      const parentWrap = searchEl.closest('.console-search-wrap');
      const clearBtn = parentWrap ? parentWrap.querySelector('.search-clear-btn') : null;

      searchEl.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        if (parentWrap) {
          if (searchQuery.length > 0) parentWrap.classList.add('has-value');
          else parentWrap.classList.remove('has-value');
        }
        render();
      });

      if (clearBtn) {
        clearBtn.onclick = () => {
          searchEl.value = '';
          searchQuery = '';
          if (parentWrap) parentWrap.classList.remove('has-value');
          searchEl.focus();
          render();
        };
      }
    }
  }

  render();
}
window.initDepartmentPage = initDepartmentPage;

// ==========================================================================
// ==========================================================================
// 333-SKU GLOBAL COMMAND PALETTE (Cmd+K / Ctrl+K) — Full Virtual Scroll
// ==========================================================================
function initCommandPalette() {
  const navBtn = document.getElementById('nav-cmd-k-btn');

  // Build Palette Modal DOM if not present
  let backdrop = document.getElementById('cmd-palette-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'cmd-palette-backdrop';
    backdrop.className = 'cmd-palette-backdrop';
    backdrop.innerHTML = `
      <div class="cmd-palette-modal" role="dialog" aria-modal="true" aria-label="Command Search" data-lenis-prevent="true">
        <div class="cmd-palette-header">
          <span class="cmd-palette-search-icon">🔍</span>
          <input type="text" id="cmd-palette-input" class="cmd-palette-input" placeholder="Search 333 SKUs by name, wood species, jaali, or CBM..." autocomplete="off">
          <button type="button" id="cmd-palette-close" class="cmd-palette-close" aria-label="Close Search">✕</button>
        </div>
        <div id="cmd-palette-results" class="cmd-palette-results" data-lenis-prevent="true"></div>
        <div class="cmd-palette-footer">
          <div class="cmd-palette-keys">
            <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
            <span><kbd>Enter</kbd> Open Specs</span>
            <span><kbd>Esc</kbd> Close</span>
          </div>
          <span id="cmd-palette-count">333 SKUs indexed</span>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }

  const input = document.getElementById('cmd-palette-input');
  const resultsBox = document.getElementById('cmd-palette-results');
  const closeBtn = document.getElementById('cmd-palette-close');
  const countLabel = document.getElementById('cmd-palette-count');

  let currentFilteredList = [];
  let displayedCount = 0;
  const BATCH_SIZE = 35;
  let selectedIndex = -1;

  // Prevent wheel events from propagating to Lenis
  resultsBox.addEventListener('wheel', (e) => {
    e.stopPropagation();
  }, { passive: true });

  function openPalette() {
    backdrop.classList.add('open');
    if (window.lenis && typeof window.lenis.stop === 'function') {
      window.lenis.stop();
    }
    if (window.soundFX) soundFX.playTick(1200);
    setTimeout(() => {
      if (input) {
        input.focus();
        input.select();
        renderResults(input.value.trim());
      }
    }, 50);
  }

  function closePalette() {
    backdrop.classList.remove('open');
    if (window.lenis && typeof window.lenis.start === 'function') {
      window.lenis.start();
    }
    if (window.soundFX) soundFX.playTick(800);
  }

  window.openCommandPalette = openPalette;
  if (navBtn) {
    navBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openPalette();
    });
  }

  if (closeBtn) closeBtn.onclick = closePalette;
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closePalette();
  });

  // Global Keyboard Shortcuts (Cmd+K, Ctrl+K, Escape, Arrows, Enter)
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (backdrop.classList.contains('open')) closePalette();
      else openPalette();
      return;
    }

    if (!backdrop.classList.contains('open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateSelectedItem(selectedIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateSelectedItem(selectedIndex - 1);
    } else if (e.key === 'Enter') {
      const items = resultsBox.querySelectorAll('.cmd-result-item');
      if (selectedIndex >= 0 && selectedIndex < items.length) {
        e.preventDefault();
        items[selectedIndex].click();
      }
    }
  });

  function updateSelectedItem(newIndex) {
    const items = resultsBox.querySelectorAll('.cmd-result-item');
    if (!items.length) return;
    if (selectedIndex >= 0 && selectedIndex < items.length) {
      items[selectedIndex].classList.remove('selected');
    }
    selectedIndex = Math.max(0, Math.min(newIndex, items.length - 1));
    const activeItem = items[selectedIndex];
    if (activeItem) {
      activeItem.classList.add('selected');
      activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function renderBatch() {
    const nextItems = currentFilteredList.slice(displayedCount, displayedCount + BATCH_SIZE);
    if (!nextItems.length) return;

    nextItems.forEach((it, idx) => {
      const globalIndex = displayedCount + idx;
      const sku = it.SKU || it.sku;
      const title = it.Product_Name || it.Title || it.title;
      const cbm = it.CBM || it.cbm;
      const moq = it.MOQ || it.moq || 20;
      const species = it.Material_Species || it.species || it.Material_Construction || 'Seasoned Hardwood';
      const img = it.Image || it.Image_File || it.image || `../assets/sku_${sku.toLowerCase().replace(/-/g, '_')}.jpg`;

      const row = document.createElement('div');
      row.className = 'cmd-result-item';
      row.dataset.index = globalIndex;
      row.dataset.sku = sku;
      row.innerHTML = `
        <img class="cmd-result-thumb" src="${escapeHtml(img)}" alt="${escapeHtml(title)}" onerror="this.src='../assets/hero_live_edge_table.jpg'">
        <div class="cmd-result-info">
          <div class="cmd-result-top">
            <span class="cmd-result-sku">${escapeHtml(sku)}</span>
            <span class="cmd-result-title">${escapeHtml(title)}</span>
          </div>
          <div class="cmd-result-meta">${escapeHtml(species)} • ${escapeHtml(cbm)} CBM/pc • MOQ ${escapeHtml(moq)} Pcs</div>
        </div>
        <div class="cmd-result-actions-group">
          <button type="button" class="cmd-result-spec-btn" data-sku="${escapeHtml(sku)}" title="View Full Export Spec Sheet">Specs ℹ</button>
          <button type="button" class="cmd-result-action" data-sku="${escapeHtml(sku)}">+ Add RFQ</button>
        </div>
      `;

      row.onclick = (e) => {
        if (e.target.classList.contains('cmd-result-action')) {
          e.stopPropagation();
          if (window.RFQCart) {
            RFQCart.add(sku, moq, cbm);
            if (window.soundFX) soundFX.playChime();
            e.target.textContent = '✓ Added!';
            e.target.style.background = '#2E7D32';
            e.target.style.color = '#FFF';
            setTimeout(() => {
              e.target.textContent = '+ Add RFQ';
              e.target.style.background = '';
              e.target.style.color = '';
            }, 1200);
          }
          return;
        }

        // Clicking Specs ℹ button or row opens Quick Spec modal directly
        closePalette();
        if (window.openProductSpec) {
          window.openProductSpec(sku);
        }
      };

      resultsBox.appendChild(row);
    });

    displayedCount += nextItems.length;
    countLabel.textContent = `Showing ${displayedCount} of ${currentFilteredList.length} SKUs`;
  }

  // Infinite scroll on resultsBox
  resultsBox.addEventListener('scroll', () => {
    if (resultsBox.scrollTop + resultsBox.clientHeight >= resultsBox.scrollHeight - 120) {
      if (displayedCount < currentFilteredList.length) {
        renderBatch();
      }
    }
  });

  function renderResults(q) {
    if (typeof syncAllProductsToCatalog === 'function') {
      syncAllProductsToCatalog();
    }
    const items = window.ALL_PRODUCTS_500 || Object.values(window.PRODUCT_CATALOG || {});
    const query = q.toLowerCase();

    currentFilteredList = query
      ? items.filter(it => {
          const sku = (it.SKU || it.sku || '').toLowerCase();
          const name = (it.Product_Name || it.Title || it.title || '').toLowerCase();
          const spec = (it.Material_Species || it.species || it.Material_Construction || '').toLowerCase();
          const cat = (it.Category || it.category || '').toLowerCase();
          return sku.includes(query) || name.includes(query) || spec.includes(query) || cat.includes(query);
        })
      : items;

    resultsBox.innerHTML = '';
    displayedCount = 0;
    selectedIndex = -1;

    if (currentFilteredList.length === 0) {
      resultsBox.innerHTML = '<div style="padding: 28px; text-align: center; color: var(--text-muted); font-size: 0.9rem;">No matching export SKUs found. Try searching by timber species (Sheesham, Mango, Acacia), iron jaali, or product title.</div>';
      countLabel.textContent = `0 of ${items.length} SKUs`;
      return;
    }

    renderBatch();
  }

  if (input) {
    input.addEventListener('input', (e) => {
      renderResults(e.target.value.trim());
    });
  }
}
window.initCommandPalette = initCommandPalette;


// ==========================================================================
// INTERACTIVE SLIDE-OVER RFQ CONTAINER CART DRAWER (ENDEAVOR / MYNTRA STANDARD)
// ==========================================================================
function initRFQDrawer() {
  if (document.getElementById('rfqCartDrawer')) return;

  const drawerHTML = `
    <div class="rfq-drawer-backdrop" id="rfqDrawerBackdrop"></div>
    <aside class="rfq-cart-drawer" id="rfqCartDrawer" aria-label="RFQ Cart Drawer">
      <div class="drawer-header">
        <div class="drawer-header-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
          <h3>Container RFQ Load</h3>
          <span class="drawer-header-badge" id="drawerItemCount">0 SKUs</span>
        </div>
        <button type="button" class="drawer-close-btn" id="closeDrawerBtn" aria-label="Close cart">✕</button>
      </div>

      <!-- Container Loading Meter -->
      <div class="drawer-meter-box">
        <div class="meter-header-row">
          <span class="meter-label">Container Capacity Meter</span>
          <div class="container-type-pills">
            <button type="button" class="container-pill-btn active" id="meterBtn20ft">20ft (28 CBM)</button>
            <button type="button" class="container-pill-btn" id="meterBtn40ft">40ft HQ (68 CBM)</button>
          </div>
        </div>
        <div class="meter-progress-track">
          <div class="meter-progress-fill" id="drawerMeterFill" style="width: 0%;"></div>
        </div>
        <div class="meter-sub-info">
          <span id="drawerCbmText">0.00 / 28.00 CBM (0%)</span>
          <span id="drawerUnitsText">0 total units</span>
        </div>
      </div>

      <!-- Items List -->
      <div class="drawer-items-list" id="drawerItemsList">
        <!-- Rendered dynamically -->
      </div>

      <!-- Drawer Footer -->
      <div class="drawer-footer">
        <div class="drawer-totals-row">
          <span>Total Packed Volume:</span>
          <strong id="drawerTotalCbm">0.00 CBM</strong>
        </div>
        <div class="drawer-totals-row">
          <span>Estimated FOB Value:</span>
          <strong id="drawerTotalFob">$0.00 USD</strong>
        </div>
        <a href="rfq.html" class="drawer-btn-checkout" id="drawerCheckoutBtn">
          <span>Review & Submit RFQ</span>
          <span>→</span>
        </a>
        <button type="button" class="drawer-btn-continue" id="drawerContinueBtn">Continue Sourcing</button>
      </div>
    </aside>
  `;

  document.body.insertAdjacentHTML('beforeend', drawerHTML);

  let activeContainer = '20ft'; // '20ft' (28 CBM) or '40ft' (68 CBM)

  const backdrop = document.getElementById('rfqDrawerBackdrop');
  const drawer = document.getElementById('rfqCartDrawer');
  const closeBtn = document.getElementById('closeDrawerBtn');
  const continueBtn = document.getElementById('drawerContinueBtn');
  const btn20ft = document.getElementById('meterBtn20ft');
  const btn40ft = document.getElementById('meterBtn40ft');

  window.openRFQDrawer = function() {
    renderDrawerItems();
    drawer.classList.add('open');
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('drawer-open');
  };

  window.closeRFQDrawer = function() {
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    document.body.style.overflow = '';
    document.body.classList.remove('drawer-open');
  };

  if (closeBtn) closeBtn.onclick = window.closeRFQDrawer;
  if (backdrop) backdrop.onclick = window.closeRFQDrawer;
  if (continueBtn) continueBtn.onclick = window.closeRFQDrawer;

  if (btn20ft) {
    btn20ft.onclick = () => {
      activeContainer = '20ft';
      btn20ft.classList.add('active');
      btn40ft.classList.remove('active');
      updateMeter();
    };
  }
  if (btn40ft) {
    btn40ft.onclick = () => {
      activeContainer = '40ft';
      btn40ft.classList.add('active');
      btn20ft.classList.remove('active');
      updateMeter();
    };
  }

  function updateMeter() {
    const totalCbm = RFQCart.getTotalCBM ? RFQCart.getTotalCBM() : 0;
    const totalUnits = RFQCart.getTotalUnits ? RFQCart.getTotalUnits() : 0;
    const maxCbm = activeContainer === '20ft' ? 28.0 : 68.0;
    const pct = Math.min(100, Math.round((totalCbm / maxCbm) * 100));

    const fill = document.getElementById('drawerMeterFill');
    const cbmText = document.getElementById('drawerCbmText');
    const unitsText = document.getElementById('drawerUnitsText');
    const totalCbmEl = document.getElementById('drawerTotalCbm');
    const totalFobEl = document.getElementById('drawerTotalFob');

    if (fill) fill.style.width = `${pct}%`;
    if (cbmText) cbmText.textContent = `${totalCbm.toFixed(2)} / ${maxCbm.toFixed(2)} CBM (${pct}%)`;
    if (unitsText) unitsText.textContent = `${totalUnits} total units`;
    if (totalCbmEl) totalCbmEl.textContent = `${totalCbm.toFixed(2)} CBM`;

    // Estimate FOB total
    const cart = RFQCart.get();
    let totalFob = 0;
    Object.values(cart).forEach(it => {
      const prod = window.PRODUCT_CATALOG ? PRODUCT_CATALOG[it.sku] : null;
      if (prod && prod.priceFOB) {
        totalFob += (prod.priceFOB * it.qty);
      } else if (it.fobTier) {
        const num = parseFloat(String(it.fobTier).replace(/[^0-9.]/g, '')) || 35;
        totalFob += (num * it.qty);
      }
    });
    if (totalFobEl) totalFobEl.textContent = `$${totalFob.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} USD`;
  }

  function renderDrawerItems() {
    const list = document.getElementById('drawerItemsList');
    const countBadge = document.getElementById('drawerItemCount');
    if (!list) return;

    const cart = RFQCart.get();
    const skus = Object.keys(cart);

    if (countBadge) countBadge.textContent = `${skus.length} SKU${skus.length === 1 ? '' : 's'}`;

    if (skus.length === 0) {
      list.innerHTML = `
        <div class="drawer-empty-state">
          <div style="font-size: 2.5rem; margin-bottom: 12px;">📦</div>
          <h4 style="font-family: var(--font-cinzel, serif); margin-bottom: 6px; color: #1A1410;">Your RFQ Load is Empty</h4>
          <p style="font-size: 0.82rem; color: #7A6C5F;">Explore our 500 export SKUs and click <strong>+ Add to RFQ</strong> to begin estimating container cubic meters and volume pricing.</p>
        </div>
      `;
      updateMeter();
      return;
    }

    list.innerHTML = '';
    skus.forEach(sku => {
      const it = cart[sku];
      const prod = (window.PRODUCT_CATALOG && PRODUCT_CATALOG[sku]) || {};
      const img = prod.image || `../assets/sku_${sku.toLowerCase().replace(/-/g, '_')}.jpg`;
      const title = it.title || prod.title || sku;
      const unitCbm = it.cbm || prod.cbm || 0.04;
      const fob = prod.priceFOB ? `$${prod.priceFOB.toFixed(2)}` : (it.fobTier || '$45.00');

      const card = document.createElement('div');
      card.className = 'drawer-item-card';
      card.innerHTML = `
        <img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" class="drawer-item-img" onerror="this.src='../assets/charcuterie_board_deluxe.jpg'">
        <div class="drawer-item-details">
          <span class="drawer-item-sku">${escapeHtml(sku)}</span>
          <div class="drawer-item-title" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
          <div class="drawer-item-specs">
            <span>FOB: ${escapeHtml(fob)}</span> • <span>${escapeHtml(unitCbm)} CBM/pc</span>
          </div>
          <div class="drawer-item-stepper-row">
            <div class="qty-stepper">
              <button type="button" class="qty-stepper-btn btn-dec" data-sku="${escapeHtml(sku)}">−</button>
              <span class="qty-stepper-val">${escapeHtml(it.qty)}</span>
              <button type="button" class="qty-stepper-btn btn-inc" data-sku="${escapeHtml(sku)}">+</button>
            </div>
            <button type="button" class="drawer-item-remove" data-sku="${escapeHtml(sku)}">Remove ✕</button>
          </div>
        </div>
      `;
      list.appendChild(card);
    });

    // Bind steppers
    list.querySelectorAll('.btn-dec').forEach(b => {
      b.onclick = () => {
        const s = b.dataset.sku;
        const cur = cart[s]?.qty || 0;
        const step = 10;
        const next = Math.max(0, cur - step);
        RFQCart.setQty(s, next);
        renderDrawerItems();
      };
    });
    list.querySelectorAll('.btn-inc').forEach(b => {
      b.onclick = () => {
        const s = b.dataset.sku;
        const cur = cart[s]?.qty || 0;
        const step = 10;
        RFQCart.setQty(s, cur + step);
        renderDrawerItems();
      };
    });
    list.querySelectorAll('.drawer-item-remove').forEach(b => {
      b.onclick = () => {
        const s = b.dataset.sku;
        RFQCart.remove(s);
        renderDrawerItems();
      };
    });

    updateMeter();
  }

  // Intercept nav cart triggers to open drawer instead of page jump
  document.querySelectorAll('.nav-cart-trigger, #mobileCartTrigger, .lkh-cart-btn').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      window.openRFQDrawer();
    });
  });

  // Re-render when cart updates
  window.addEventListener('rfq-cart-updated', () => {
    if (drawer.classList.contains('open')) {
      renderDrawerItems();
    }
  });
}

// Hook into RFQCart.add to open drawer automatically
if (typeof RFQCart !== 'undefined') {
  const originalCartAdd = RFQCart.add.bind(RFQCart);
  RFQCart.add = function(sku, qty = null) {
    originalCartAdd(sku, qty);
    if (window.openRFQDrawer) {
      window.openRFQDrawer();
    }
  };
}

// Auto initialize cart drawer on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRFQDrawer);
} else {
  initRFQDrawer();
}

// ==========================================================================
// MYNTRA-GRADE E-COMMERCE CATALOG ENGINE WITH LEFT VERTICAL SIDEBAR & PAGINATION
// ==========================================================================
function initMyntraCatalogPage(config) {
  const {
    department,
    categories,
    gridId,
    counterId,
    searchInputId,
    paginationId = 'deptPagination',
    pageSize = 24
  } = config;

  const grid = document.getElementById(gridId);
  if (!grid || !window.ALL_PRODUCTS_500) return;

  if (typeof syncAllProductsToCatalog === 'function') {
    syncAllProductsToCatalog();
  }

  // Filter department base items
  let baseItems = window.ALL_PRODUCTS_500.filter(item => {
    if (categories && Array.isArray(categories)) {
      return categories.some(cat => (item.Category || '').toLowerCase().includes(cat.toLowerCase()));
    }
    if (department) {
      return (item.Department || '').toLowerCase() === department.toLowerCase();
    }
    return true;
  });

  // Extract facets
  const allSubcats = [...new Set(baseItems.map(i => i.Category))].filter(Boolean).sort();

  // State
  let selectedCategories = new Set();
  
  // URL Pre-selection
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const catParam = urlParams.get('cat') || window.location.hash.replace('#', '');
    if (catParam) {
      const pLow = catParam.toLowerCase().trim();
      const matched = allSubcats.find(c => {
        const cLow = c.toLowerCase();
        if (cLow.includes(pLow)) return true;
        if (pLow.startsWith('cat-')) {
          const num = parseInt(pLow.replace('cat-', ''), 10);
          if (num && cLow.startsWith(`cat ${num}:`) || cLow.startsWith(`cat 0${num}:`)) return true;
        }
        return false;
      });
      if (matched) {
        selectedCategories.add(matched);
      }
    }
  } catch (e) {}
  let selectedMaterials = new Set();
  let selectedPriceTiers = new Set();
  let searchQuery = '';
  let currentSort = 'recommended';
  let currentPage = 1;
  
  // Materials definitions
  const materialMatchers = [
    { id: 'sheesham', label: 'Solid Sheesham (Rosewood)', match: p => /sheesham|rosewood/i.test(p.Material_Construction || '') },
    { id: 'mango', label: 'Seasoned Mango Wood', match: p => /mango/i.test(p.Material_Construction || '') },
    { id: 'acacia', label: 'Kiln-Dried Acacia', match: p => /acacia/i.test(p.Material_Construction || '') },
    { id: 'iron', label: 'Hand-Forged Wrought Iron', match: p => /iron|wrought/i.test(p.Material_Construction || '') },
    { id: 'brass', label: 'Brass & Cast Hardware', match: p => /brass|cast/i.test(p.Material_Construction || '') }
  ];

  // Price tier definitions
  const priceTiers = [
    { id: 'under25', label: 'Under $25.00 FOB', min: 0, max: 25 },
    { id: '25to50', label: '$25.00 – $50.00 FOB', min: 25, max: 50 },
    { id: '50to100', label: '$50.00 – $100.00 FOB', min: 50, max: 100 },
    { id: 'above100', label: '$100.00+ FOB', min: 100, max: Infinity }
  ];

  function getFobValue(item) {
    if (item.FOB_Mundra_USD) {
      const match = String(item.FOB_Mundra_USD).match(/\$?([0-9.]+)/);
      if (match) return parseFloat(match[1]);
    }
    const catProd = window.PRODUCT_CATALOG ? PRODUCT_CATALOG[item.SKU] : null;
    if (catProd && catProd.priceFOB) return catProd.priceFOB;
    return 35;
  }

  function getCbmValue(item) {
    return parseFloat(item.CBM) || 0.04;
  }

  function filterAndSortItems() {
    let result = baseItems.filter(item => {
      // Category match
      if (selectedCategories.size > 0 && !selectedCategories.has(item.Category)) {
        return false;
      }
      // Material match
      if (selectedMaterials.size > 0) {
        const hasMat = [...selectedMaterials].some(matId => {
          const matcher = materialMatchers.find(m => m.id === matId);
          return matcher ? matcher.match(item) : false;
        });
        if (!hasMat) return false;
      }
      // Price match
      if (selectedPriceTiers.size > 0) {
        const val = getFobValue(item);
        const hasPrice = [...selectedPriceTiers].some(tierId => {
          const t = priceTiers.find(p => p.id === tierId);
          return t ? (val >= t.min && val < t.max) : false;
        });
        if (!hasPrice) return false;
      }
      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const sku = (item.SKU || '').toLowerCase();
        const name = (item.Product_Name || '').toLowerCase();
        const mat = (item.Material_Construction || '').toLowerCase();
        const cat = (item.Category || '').toLowerCase();
        if (!sku.includes(q) && !name.includes(q) && !mat.includes(q) && !cat.includes(q)) {
          return false;
        }
      }
      return true;
    });

    // Sort
    result.sort((a, b) => {
      if (currentSort === 'price-asc') return getFobValue(a) - getFobValue(b);
      if (currentSort === 'price-desc') return getFobValue(b) - getFobValue(a);
      if (currentSort === 'cbm-asc') return getCbmValue(a) - getCbmValue(b);
      if (currentSort === 'moq-asc') return (parseInt(a.MOQ) || 25) - (parseInt(b.MOQ) || 25);
      return (a.SKU || '').localeCompare(b.SKU || ''); // Recommended: default SKU order
    });

    return result;
  }

  function renderSidebar() {
    // Categories facet
    const catList = document.getElementById('deptCategoryFacets');
    if (catList) {
      catList.innerHTML = '';
      allSubcats.forEach(c => {
        const count = baseItems.filter(i => i.Category === c).length;
        const cName = c.split(':')[1]?.trim() || c;
        const label = document.createElement('label');
        label.className = 'myntra-facet-item';
        label.innerHTML = `
          <input type="checkbox" value="${escapeHtml(c)}" ${selectedCategories.has(c) ? 'checked' : ''}>
          <span class="facet-name">${escapeHtml(cName)}</span>
          <span class="facet-count">(${count})</span>
        `;
        const cb = label.querySelector('input');
        cb.onchange = () => {
          if (cb.checked) selectedCategories.add(c);
          else selectedCategories.delete(c);
          currentPage = 1;
          render();
        };
        catList.appendChild(label);
      });
    }

    // Material facet
    const matList = document.getElementById('deptMaterialFacets');
    if (matList) {
      matList.innerHTML = '';
      materialMatchers.forEach(m => {
        const count = baseItems.filter(m.match).length;
        if (count === 0) return;
        const label = document.createElement('label');
        label.className = 'myntra-facet-item';
        label.innerHTML = `
          <input type="checkbox" value="${m.id}" ${selectedMaterials.has(m.id) ? 'checked' : ''}>
          <span class="facet-name">${m.label}</span>
          <span class="facet-count">(${count})</span>
        `;
        const cb = label.querySelector('input');
        cb.onchange = () => {
          if (cb.checked) selectedMaterials.add(m.id);
          else selectedMaterials.delete(m.id);
          currentPage = 1;
          render();
        };
        matList.appendChild(label);
      });
    }

    // Price facet
    const priceList = document.getElementById('deptPriceFacets');
    if (priceList) {
      priceList.innerHTML = '';
      priceTiers.forEach(t => {
        const count = baseItems.filter(i => {
          const v = getFobValue(i);
          return v >= t.min && v < t.max;
        }).length;
        const label = document.createElement('label');
        label.className = 'myntra-facet-item';
        label.innerHTML = `
          <input type="checkbox" value="${t.id}" ${selectedPriceTiers.has(t.id) ? 'checked' : ''}>
          <span class="facet-name">${t.label}</span>
          <span class="facet-count">(${count})</span>
        `;
        const cb = label.querySelector('input');
        cb.onchange = () => {
          if (cb.checked) selectedPriceTiers.add(t.id);
          else selectedPriceTiers.delete(t.id);
          currentPage = 1;
          render();
        };
        priceList.appendChild(label);
      });
    }

    // Clear all filters button
    const clearBtn = document.getElementById('clearAllFiltersBtn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        selectedCategories.clear();
        selectedMaterials.clear();
        selectedPriceTiers.clear();
        searchQuery = '';
        const searchInput = document.getElementById(searchInputId) || document.getElementById('deptSearchInput');
        if (searchInput) searchInput.value = '';
        const topSearch = document.getElementById('deptTopSearch');
        if (topSearch) topSearch.value = '';
        currentPage = 1;
        renderSidebar();
        render();
      };
    }
  }

  function renderSubcatChips() {
    const chipsContainer = document.getElementById('deptSubcatChips');
    if (!chipsContainer) return;

    const totalCount = baseItems.length;
    const isAllActive = selectedCategories.size === 0;

    let html = `
      <div class="subcat-chip ${isAllActive ? 'active' : ''}" data-cat="all">
        <span>All</span>
        <span class="chip-count">${totalCount}</span>
      </div>
    `;

    allSubcats.forEach(c => {
      const count = baseItems.filter(i => i.Category === c).length;
      const cName = c.split(':')[1]?.trim() || c;
      const isActive = selectedCategories.has(c);
      html += `
        <div class="subcat-chip ${isActive ? 'active' : ''}" data-cat="${escapeHtml(encodeURIComponent(c))}">
          <span>${escapeHtml(cName)}</span>
          <span class="chip-count">${count}</span>
        </div>
      `;
    });

    chipsContainer.innerHTML = html;

    chipsContainer.querySelectorAll('.subcat-chip').forEach(chip => {
      chip.onclick = () => {
        const cat = chip.getAttribute('data-cat');
        if (cat === 'all') {
          selectedCategories.clear();
        } else {
          const decoded = decodeURIComponent(cat);
          if (selectedCategories.has(decoded) && selectedCategories.size === 1) {
            selectedCategories.clear();
          } else {
            selectedCategories.clear();
            selectedCategories.add(decoded);
          }
        }
        currentPage = 1;
        renderSidebar();
        render();
      };
    });
  }

  function renderPagination(totalItems) {
    const pagWrap = document.getElementById(paginationId);
    if (!pagWrap) return;

    const totalPages = Math.ceil(totalItems / pageSize) || 1;
    pagWrap.innerHTML = '';

    if (totalPages <= 1) return; // No pagination needed for single page

    // << Page 1
    const firstBtn = document.createElement('button');
    firstBtn.className = 'myntra-page-btn';
    firstBtn.innerHTML = '&laquo; Page 1';
    firstBtn.disabled = currentPage === 1;
    firstBtn.onclick = () => {
      currentPage = 1;
      render();
      scrollToCatalogTop();
    };
    pagWrap.appendChild(firstBtn);

    // < Previous
    const prevBtn = document.createElement('button');
    prevBtn.className = 'myntra-page-btn';
    prevBtn.innerHTML = '&lsaquo; Previous';
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => {
      currentPage = Math.max(1, currentPage - 1);
      render();
      scrollToCatalogTop();
    };
    pagWrap.appendChild(prevBtn);

    // Page indicator: Page X of Y
    const ind = document.createElement('span');
    ind.className = 'myntra-page-indicator';
    ind.textContent = `Page ${currentPage} of ${totalPages}`;
    pagWrap.appendChild(ind);

    // Next >
    const nextBtn = document.createElement('button');
    nextBtn.className = 'myntra-page-btn';
    nextBtn.innerHTML = 'Next &rsaquo;';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => {
      currentPage = Math.min(totalPages, currentPage + 1);
      render();
      scrollToCatalogTop();
    };
    pagWrap.appendChild(nextBtn);

    // Page Y >>
    if (totalPages > 2) {
      const lastBtn = document.createElement('button');
      lastBtn.className = 'myntra-page-btn';
      lastBtn.innerHTML = `Page ${totalPages} &raquo;`;
      lastBtn.disabled = currentPage === totalPages;
      lastBtn.onclick = () => {
        currentPage = totalPages;
        render();
        scrollToCatalogTop();
      };
      pagWrap.appendChild(lastBtn);
    }
  }

  function scrollToCatalogTop() {
    const el = document.getElementById('catalogTop') || grid;
    if (el) {
      const topOffset = el.getBoundingClientRect().top + window.pageYOffset - 90;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  }

  function render() {
    const filtered = filterAndSortItems();
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / pageSize) || 1;
    if (currentPage > totalPages) currentPage = 1;

    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, totalItems);
    const pageItems = filtered.slice(startIdx, endIdx);

    // Update text metadata
    const showingText = document.getElementById('deptShowingText');
    if (showingText) {
      showingText.textContent = totalItems === 0
        ? 'Showing 0 items'
        : `Showing ${startIdx + 1}–${endIdx} of ${totalItems} SKUs`;
    }
    const showingSubcats = document.getElementById('deptShowingSubcatsText');
    if (showingSubcats) {
      showingSubcats.textContent = `Showing ${totalItems} of ${baseItems.length} SKUs in ${department || 'Collection'}`;
    }
    if (counterId) {
      const cEl = document.getElementById(counterId);
      if (cEl) cEl.textContent = `${totalItems} of ${baseItems.length} SKUs`;
    }
    const deptItemCount = document.getElementById('deptItemCount');
    if (deptItemCount) {
      deptItemCount.textContent = `- ${totalItems} items`;
    }

    renderSubcatChips();

    grid.innerHTML = '';
    if (totalItems === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; background: #FFFFFF; border-radius: 12px; border: 1px solid #E5DCD0;">
          <h3 style="font-family: var(--font-cinzel, serif); color: #1A1410; margin-bottom: 8px;">No matching export products</h3>
          <p style="color: #7A6C5F; font-size: 0.88rem; margin-bottom: 16px;">Try adjusting your filters or resetting timber and category selections.</p>
          <button type="button" class="myntra-page-btn" id="emptyResetBtn">Reset All Filters</button>
        </div>
      `;
      const btn = document.getElementById('emptyResetBtn');
      if (btn) {
        btn.onclick = () => {
          selectedCategories.clear();
          selectedMaterials.clear();
          selectedPriceTiers.clear();
          searchQuery = '';
          currentPage = 1;
          renderSidebar();
          render();
        };
      }
      renderPagination(0);
      return;
    }

    // Render cards
    pageItems.forEach(item => {
      const card = document.createElement('div');
      card.className = 'card';
      const cbm = item.CBM || '0.04';
      const fob = item.FOB_Mundra_USD || '$45.00';
      const moq = item.MOQ || '25 Pcs';
      const catName = item.Category.split(':')[1]?.trim() || item.Category;
      const img = item.Image || `../assets/sku_${item.SKU.toLowerCase().replace(/-/g, '_')}.jpg`;

      card.innerHTML = `
        <div class="card-image-wrapper" onclick="window.openProductSpec && window.openProductSpec('${escapeHtml(item.SKU)}')" style="cursor: pointer;">
          <span class="card-badge">SKU: ${escapeHtml(item.SKU)}</span>
          <img src="${escapeHtml(img)}" alt="${escapeHtml(item.Product_Name)}" loading="lazy" decoding="async" onerror="this.src='../assets/charcuterie_board_deluxe.jpg'">
        </div>
        <div class="card-content">
          <span class="card-category">${escapeHtml(catName)}</span>
          <h3 class="card-title" onclick="window.openProductSpec && window.openProductSpec('${escapeHtml(item.SKU)}')" style="cursor: pointer;" title="${escapeHtml(item.Product_Name)}">${escapeHtml(item.Product_Name)}</h3>
          <p class="card-description">${escapeHtml(item.Material_Construction)}</p>
          <div class="card-specs">
            <span><strong>Dim:</strong> ${escapeHtml(item.Dimensions.split('/')[0])}</span>
            <span><strong>CBM:</strong> ${escapeHtml(cbm)}</span>
            <span><strong>FOB:</strong> ${escapeHtml(fob)}</span>
          </div>
          <div style="font-size: 0.8rem; color: #665C54; margin-top: 6px; display: flex; justify-content: space-between;">
            <span><strong>Retail:</strong> ${escapeHtml(item.Western_Retail_USD)}</span>
            <span><strong>MOQ:</strong> ${escapeHtml(moq)}</span>
          </div>
          <div class="card-actions">
            <button class="card-btn-add" data-sku="${escapeHtml(item.SKU)}">+ Add to RFQ</button>
            <button class="btn-spec" data-sku="${escapeHtml(item.SKU)}" title="View Full Export Spec Sheet">Specs ℹ</button>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    // Re-bind actions
    if (window.bindSpecTriggers) window.bindSpecTriggers();
    grid.querySelectorAll('.card-btn-add').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const sku = btn.getAttribute('data-sku');
        const prod = (window.PRODUCT_CATALOG && PRODUCT_CATALOG[sku]) || {};
        if (window.RFQCart) {
          window.RFQCart.add(sku);
          btn.textContent = '✓ Added to Load';
          btn.style.background = '#2E7D32';
          setTimeout(() => {
            btn.textContent = '+ Add to RFQ';
            btn.style.background = '';
          }, 1200);
          if (window.openRFQDrawer) window.openRFQDrawer();
        }
      };
    });

    renderPagination(totalItems);
  }

  // Bind Search input
  const searchEl = document.getElementById(searchInputId) || document.getElementById('deptSearchInput');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      const topSearch = document.getElementById('deptTopSearch');
      if (topSearch && topSearch.value !== e.target.value) topSearch.value = e.target.value;
      currentPage = 1;
      render();
    });
  }

  const topSearchEl = document.getElementById('deptTopSearch');
  if (topSearchEl) {
    topSearchEl.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      if (searchEl && searchEl.value !== e.target.value) searchEl.value = e.target.value;
      currentPage = 1;
      render();
    });
  }

  // Bind Sort dropdowns (desktop + mobile)
  const sortSelect = document.getElementById('deptSortSelect');
  if (sortSelect) {
    sortSelect.onchange = (e) => {
      currentSort = e.target.value;
      currentPage = 1;
      render();
    };
  }
  const sortSelectMobile = document.getElementById('deptSortSelectMobile');
  if (sortSelectMobile) {
    sortSelectMobile.onchange = (e) => {
      currentSort = e.target.value;
      if (sortSelect) sortSelect.value = currentSort;
      currentPage = 1;
      render();
    };
  }

  // Mobile drawer controls
  const openMobileBtn = document.getElementById('openMobileFiltersBtn');
  const closeMobileBtn = document.getElementById('closeMobileFiltersBtn');
  const applyMobileBtn = document.getElementById('applyMobileFiltersBtn');
  const sidebarEl = document.getElementById('myntraSidebar');
  const backdropEl = document.getElementById('myntraDrawerBackdrop');

  function openMobileDrawer() {
    if (sidebarEl) sidebarEl.classList.add('open');
    if (backdropEl) backdropEl.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeMobileDrawer() {
    if (sidebarEl) sidebarEl.classList.remove('open');
    if (backdropEl) backdropEl.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (openMobileBtn) openMobileBtn.onclick = openMobileDrawer;
  if (closeMobileBtn) closeMobileBtn.onclick = closeMobileDrawer;
  if (backdropEl) backdropEl.onclick = closeMobileDrawer;
  if (applyMobileBtn) applyMobileBtn.onclick = closeMobileDrawer;

  // Initialize
  renderSidebar();
  render();
}
window.initMyntraCatalogPage = initMyntraCatalogPage;
window.initDepartmentPage = initMyntraCatalogPage; // Automatic backward compatibility upgrade

/* ==========================================================================
   MASTER 8 EXPORT DIVISIONS TAXONOMY & INTERACTIVE ENDEAVOR MEGA-MENU
   ========================================================================== */
window.EXPORT_DIVISIONS_DATA = [
  {
    id: "living-dining",
    name: "Living & Dining Furniture",
    icon: "🪑",
    badge: "Kiln-Dried 8-10% MC",
    skuCount: "39 SKUs",
    sla: "Mortise & Tenon Joinery • SLA 8-10% MC",
    tagline: "Solid Sheesham, Mango & Acacia dining & accent tables",
    description: "Architectural live-edge dining slabs, trestle tables, occasional coffee tables, hospitality benches, and bar seating engineered with traditional mortise-and-tenon joinery for North American and European climates.",
    targetUrl: "living-dining.html",
    heroBg: "../assets/hero_live_edge_table.jpg",
    specs: ["Kiln Moisture: 8%–10% SLA", "Mortise & Tenon Joinery", "FOB Mundra Direct"],
    categories: [
      { name: "Cat 03: Coffee, Accent & Occasional Tables", title: "Coffee, Accent & Occasional Tables", url: "living-dining.html?cat=cat-03", count: 8 },
      { name: "Cat 05: Dining Tables & Hospitality Seating", title: "Dining Tables & Hospitality Seating", url: "living-dining.html?cat=cat-05", count: 8 },
      { name: "Cat 47: Bar Stools, Counter Chairs & Island Seating", title: "Bar Stools & Island Counter Chairs", url: "living-dining.html?cat=cat-47", count: 8 },
      { name: "Cat 14: Luxury Bedroom Accents & Headboards", title: "Luxury Headboards & Bedroom Accents", url: "living-dining.html?cat=cat-14", count: 6 },
      { name: "Cat 33: Hospitality Luggage Racks & Bedroom Valets", title: "Hospitality Luggage Racks & Valets", url: "living-dining.html?cat=cat-33", count: 9 }
    ]
  },
  {
    id: "case-goods",
    name: "Case Goods & Storage",
    icon: "🗄️",
    badge: "ISTA-1A Drop Tested",
    skuCount: "47 SKUs",
    sla: "European Soft-Close Hardware • Flat-Pack KD",
    tagline: "Credenzas, sideboards, bookcases & apothecary chests",
    description: "Jodhpur Moorish jaali credenzas, fluted timber media consoles, industrial library étagères, and apothecary file chests fitted with European soft-close hardware and flat-pack KD export packaging.",
    targetUrl: "case-goods.html",
    heroBg: "../assets/hero_jaali_sideboard.jpg",
    specs: ["European Soft-Close Hardware", "ISTA-1A Drop Tested", "Flat-Pack KD Engineering"],
    categories: [
      { name: "Cat 04: Case Goods, Credenzas & Storage Buffets", title: "Credenzas, Buffets & Media Consoles", url: "case-goods.html?cat=cat-04", count: 10 },
      { name: "Cat 07: Home Organization, Shelving & Bookcases", title: "Home Organization & Wall Shelving", url: "case-goods.html?cat=cat-07", count: 4 },
      { name: "Cat 28: Bookshelves, Bookcases & Étagère Towers", title: "Bookshelves & Étagère Towers", url: "case-goods.html?cat=cat-28", count: 9 },
      { name: "Cat 13: Entryway, Mudroom & Foyer Utility", title: "Entryway Hall Trees & Mudroom Utility", url: "case-goods.html?cat=cat-13", count: 5 },
      { name: "Cat 25: Music, Audio & Vinyl Record Storage", title: "Vinyl Audio & Turntable Consoles", url: "case-goods.html?cat=cat-25", count: 8 },
      { name: "Cat 32: Laundry, Utility & Mudroom Organizers", title: "Laundry & Mudroom Utility Organizers", url: "case-goods.html?cat=cat-32", count: 5 },
      { name: "Cat 44: Kitchen Island Carts, Baker’s Racks & Butcher Blocks", title: "Rolling Island Carts & Baker’s Racks", url: "case-goods.html?cat=cat-44", count: 6 }
    ]
  },
  {
    id: "tabletop",
    name: "Kitchen, Tabletop & Entertaining",
    icon: "🍷",
    badge: "FDA/LFGB Food-Safe",
    skuCount: "35 SKUs",
    sla: "Food-Safe Lacquer • Retail Gift-Box Ready",
    tagline: "End-grain blocks, charcuterie boards & barware",
    description: "High-velocity culinary woodcraft including organic live-edge charcuterie boards, hand-turned salad bowls, marble & acacia barware, and wine cellar furnishings. Optimized for Amazon FBA and boutique gift retail.",
    targetUrl: "tabletop.html",
    heroBg: "../assets/charcuterie_board_deluxe.jpg",
    specs: ["Food-Safe Certified Lacquer", "Gift-Box Ready Packaging", "Amazon Proven Velocity"],
    categories: [
      { name: "Cat 01: Tabletop, Serveware & Culinary Woodcraft", title: "Charcuterie Boards & Serving Platters", url: "tabletop.html?cat=cat-01", count: 9 },
      { name: "Cat 09: Barware, Wine Storage & Entertaining Essentials", title: "Barware, Wine Racks & Mobile Carts", url: "tabletop.html?cat=cat-09", count: 5 },
      { name: "Cat 22: Home Barista, Coffee Bar & Tea Stations", title: "Pour-Over Stands & Barista Stations", url: "tabletop.html?cat=cat-22", count: 4 },
      { name: "Cat 31: Wine Cellar & Vineyard Estate Furnishings", title: "Wine Riddling Racks & Estate Furnishings", url: "tabletop.html?cat=cat-31", count: 3 },
      { name: "Cat 37: Table Linens, Charger Plates & Dining Accents", title: "Turned Charger Plates & Table Accents", url: "tabletop.html?cat=cat-37", count: 6 },
      { name: "Cat 40: Trays, Platters & Ottoman Serving Boards", title: "Ottoman Serving Trays & Bed Lap Desks", url: "tabletop.html?cat=cat-40", count: 8 }
    ]
  },
  {
    id: "wall-decor",
    name: "Architectural Wall Decor & Mirrors",
    icon: "🪞",
    badge: "Silvered Float Glass",
    skuCount: "33 SKUs",
    sla: "Rust-Proof Matte Coat • Distortion-Free Glass",
    tagline: "Jharokha arch mirrors, jaali panels & wall clocks",
    description: "Hand-forged pierced iron jaali panels, Rajasthani cathedral Jharokha mirrors, oversized floor leaners, kinetic gear wall clocks, and architectural carved wooden transoms with rust-proof powder coats.",
    targetUrl: "wall-decor.html",
    heroBg: "../assets/hero_jharokha_mirror.jpg",
    specs: ["Commercial Float Mirror Glass", "Rust-Proof Matte Finish", "VRIKSH Legal Timber"],
    categories: [
      { name: "Cat 02: Architectural Wall Decor & Wrought Iron Art", title: "Pierced Iron Jaali Wall Panels & Sconces", url: "wall-decor.html?cat=cat-02", count: 5 },
      { name: "Cat 16: Clocks, Timepieces & Kinetic Wall Art", title: "Industrial Skeleton & Sunburst Clocks", url: "wall-decor.html?cat=cat-16", count: 3 },
      { name: "Cat 38: Wall Hooks, Coat Racks & Hanging Storage", title: "Cast Iron Wall Hooks & Coat Racks", url: "wall-decor.html?cat=cat-38", count: 6 },
      { name: "Cat 39: Mirrors, Jharokha Art & Dressing Glasses", title: "Jharokha Arch Mirrors & Leaners", url: "wall-decor.html?cat=cat-39", count: 3 },
      { name: "Cat 45: Picture Frames, Gallery Rails & Photo Displays", title: "Solid Hardwood Gallery Frame Sets", url: "wall-decor.html?cat=cat-45", count: 8 },
      { name: "Cat 48: Architectural Accents, Brackets & Carved Corbels", title: "Carved Island Corbels & Transom Grilles", url: "wall-decor.html?cat=cat-48", count: 8 }
    ]
  },
  {
    id: "lighting-hearth",
    name: "Lighting & Fireplace Hearthcraft",
    icon: "🕯️",
    badge: "CE / UL Compatible",
    skuCount: "43 SKUs",
    sla: "CE/UL Wireways • Heat-Resistant Black Patina",
    tagline: "Ambient Moroccan lanterns, pendants & fire tools",
    description: "Pierced wrought iron ambient lanterns, draped wood bead chandeliers, linear table candelabras, heavy 5-piece fireplace tool sets, and crescent firewood log hoops designed for luxury mountain and estate living.",
    targetUrl: "lighting-hearth.html",
    heroBg: "../assets/fireplace_tool_set_iron.jpg",
    specs: ["CE / UL Compatible Wireways", "Hand-Hammered Wrought Iron", "Heat-Resistant Patina"],
    categories: [
      { name: "Cat 06: Decorative Lighting, Lanterns & Ambient Accents", title: "Pierced Metal Ambient Lanterns & Lamps", url: "lighting-hearth.html?cat=cat-06", count: 9 },
      { name: "Cat 12: Fireplace, Hearth & Mantle Ironcraft", title: "5-Piece Hand-Forged Fireplace Tool Sets", url: "lighting-hearth.html?cat=cat-12", count: 7 },
      { name: "Cat 26: Luxury Lighting Pendants & Chandeliers", title: "Wood Bead & Wagon Wheel Chandeliers", url: "lighting-hearth.html?cat=cat-26", count: 9 },
      { name: "Cat 35: Candle Holders, Candelabras & Votive Lanterns", title: "Linear Table Candelabras & Lanterns", url: "lighting-hearth.html?cat=cat-35", count: 10 },
      { name: "Cat 41: Fireplace Accessories, Mantels & Wood Storage", title: "Fireplace Screens, Hoppers & Mantels", url: "lighting-hearth.html?cat=cat-41", count: 8 }
    ]
  },
  {
    id: "garden-outdoor",
    name: "Garden, Patio & Outdoor Living",
    icon: "🌿",
    badge: "Weather-Resistant Seal",
    skuCount: "46 SKUs",
    sla: "Exterior Marine Coating • UV-Stabilized Seal",
    tagline: "Iron arbors, trellises, bistro sets & fire vessels",
    description: "Hand-hammered iron garden arbors, French diamond trellises, foldable acacia bistro sets, raised iron planter ladders, glass Wardian greenhouse terrariums, and outdoor bioethanol fire bowls.",
    targetUrl: "garden-outdoor.html",
    heroBg: "../assets/iron_garden_trellis_arbor.jpg",
    specs: ["Weather-Resistant Outdoor Seal", "Hand-Forged Architectural Iron", "High-Margin Density"],
    categories: [
      { name: "Cat 10: Planters, Botanical Stands & Garden Ironcraft", title: "Raised Wood & Iron Plant Stands", url: "garden-outdoor.html?cat=cat-10", count: 8 },
      { name: "Cat 24: Outdoor Cooking, BBQ & Grill Accessories", title: "End-Grain BBQ Meat Carving Blocks", url: "garden-outdoor.html?cat=cat-24", count: 8 },
      { name: "Cat 30: Outdoor Patio Furniture & Balcony Living", title: "Folding Acacia Patio Sets & Garden Benches", url: "garden-outdoor.html?cat=cat-30", count: 9 },
      { name: "Cat 34: Garden Trellises, Arbors & Landscape Structures", title: "Arched Iron Garden Arbors & Trellises", url: "garden-outdoor.html?cat=cat-34", count: 3 },
      { name: "Cat 43: Planters, Terrariums & Miniature Greenhouses", title: "Glass & Iron Greenhouse Terrariums", url: "garden-outdoor.html?cat=cat-43", count: 9 },
      { name: "Cat 50: Outdoor Lighting, Torches & Fire Vessels", title: "Tabletop Bioethanol Fire Bowls & Torches", url: "garden-outdoor.html?cat=cat-50", count: 9 }
    ]
  },
  {
    id: "office-vanity",
    name: "Home Office, Keepsakes & Vanity",
    icon: "✒️",
    badge: "Velvet Lined & Brass Inlay",
    skuCount: "33 SKUs",
    sla: "Precision CNC Veneers • Anti-Tarnish Velvet",
    tagline: "Desk risers, locking jewelry chests & hardware",
    description: "Dual-monitor ergonomic desk risers, turned wooden cable boxes, multi-tier locking jewelry chests, watch display boxes, hand-carved memory keepsake urns, and hand-forged architectural ironmongery pulls.",
    targetUrl: "office-vanity.html",
    heroBg: "../assets/book_keepsake_box.jpg",
    specs: ["Solid Brass Inlays & Hinges", "Anti-Tarnish Velvet Lining", "Artisanal Hand Joinery"],
    categories: [
      { name: "Cat 08: Desk Accessories, Keepsakes & Luxury Stationery", title: "Book Keepsakes & Sculptural Paperweights", url: "office-vanity.html?cat=cat-08", count: 5 },
      { name: "Cat 23: Hardware, Knobs, Pulls & Architectural Ironmongery", title: "Hand-Forged Cabinet Pulls & Barn Handles", url: "office-vanity.html?cat=cat-23", count: 5 },
      { name: "Cat 27: Sewing, Knitting & Haberdashery Woodcraft", title: "Turned Yarn Bowls & Sewing Chests", url: "office-vanity.html?cat=cat-27", count: 6 },
      { name: "Cat 29: Jewelry Boxes, Vanity Organizers & Caskets", title: "Locking Hardwood Jewelry & Watch Chests", url: "office-vanity.html?cat=cat-29", count: 8 },
      { name: "Cat 36: Desk Organizers, Tech Accessories & Home Office", title: "Dual-Monitor Wood Risers & Wrist Rests", url: "office-vanity.html?cat=cat-36", count: 9 },
      { name: "Cat 42: Decorative Boxes, Urns & Memory Keepsakes", title: "Carved Memory Urns & Puzzle Boxes", url: "office-vanity.html?cat=cat-42", count: 7 }
    ]
  },
  {
    id: "kids-leisure",
    name: "Kids, Pets, Leisure & Heritage",
    icon: "♟️",
    badge: "ASTM F963 Non-Toxic",
    skuCount: "57 SKUs",
    sla: "ASTM F963 Toy Safety • Lead-Free Eco Seal",
    tagline: "Montessori toys, elevated pet diners & game sets",
    description: "Montessori curved balance boards, children activity desks, elevated acacia dog feeding stations, luxury pet daybeds, heirloom solid Sheesham chess sets, spa bathtub caddies, and cultural sacred chowkis.",
    targetUrl: "kids-leisure.html",
    heroBg: "../assets/hardwood_chess_board.jpg",
    specs: ["ASTM F963 Safety Compliant", "Lead-Free Non-Toxic Stains", "Heirloom Quality Joinery"],
    categories: [
      { name: "Cat 11: Bathroom, Spa & Wellness Woodcraft", title: "Expandable Bathtub Caddies & Floor Mats", url: "kids-leisure.html?cat=cat-11", count: 6 },
      { name: "Cat 17: Children, Nursery & Montessori Wooden Toys", title: "Montessori Balance Boards & Rainbow Arches", url: "kids-leisure.html?cat=cat-17", count: 7 },
      { name: "Cat 18: Luxury Pet Furniture & Elevated Feeders", title: "Elevated Dog Feeders & Pet Daybeds", url: "kids-leisure.html?cat=cat-18", count: 10 },
      { name: "Cat 20: Sacred, Meditation & Altar Crafts", title: "Jharokha Altars & Meditation Chowkis", url: "kids-leisure.html?cat=cat-20", count: 6 },
      { name: "Cat 21: Games, Pastimes & Handcrafted Leisure", title: "Handcrafted Sheesham & Boxwood Chess", url: "kids-leisure.html?cat=cat-21", count: 4 },
      { name: "Cat 46: Children's Furniture, Study Desks & Activity Tables", title: "Children's Desks & Front-Facing Book Slings", url: "kids-leisure.html?cat=cat-46", count: 7 },
      { name: "Cat 49: Religious, Cultural & Global Ethnic Statuary", title: "Hand-Carved Statuary & Garden Pagodas", url: "kids-leisure.html?cat=cat-49", count: 10 }
    ]
  }
];

// Keep navigation taxonomy/counts aligned with the runtime catalog manifest.
(function syncCatalogTaxonomy() {
  const meta = window.ARAWALI_CATALOG_META;
  if (!meta || !Array.isArray(meta.divisions)) return;
  meta.divisions.forEach((division) => {
    const target = window.EXPORT_DIVISIONS_DATA.find((item) => item.id === division.id);
    if (!target) return;
    target.skuCount = `${division.skuCount} SKUs`;
    target.categories = (division.categories || []).map((cat) => ({
      name: `Cat ${String(cat.no).padStart(2, '0')}: ${cat.title}`,
      title: cat.title,
      url: cat.url,
      count: cat.count
    }));
  });
})();

function initCategoriesMegaMenu() {
  const dropdown = document.querySelector(".navbar .dropdown-categories");
  if (!dropdown) return;

  const divisions = window.EXPORT_DIVISIONS_DATA || [];
  if (divisions.length === 0) return;

  // Build Endeavor 2-Panel + Myntra 5-Column Popover
  const menuHTML = `
    <a href="collections.html" class="dropbtn nav-item" id="navCategoriesBtn">Categories <svg class="nav-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></a>
    <div class="dropdown-content dropdown-two-panel">
      <!-- Mega Tabs Header -->
      <div class="mega-tabs-header">
        <div class="mega-view-switch">
          <button type="button" class="mega-tab-btn active" id="megaTabInteractive">✦ Interactive Explorer</button>
          <button type="button" class="mega-tab-btn" id="megaTabMyntra">▦ Full 48-Category Taxonomy</button>
        </div>
        <span class="mega-tag-right">333 SKUs • 8 Master Divisions • FOB Mundra</span>
      </div>

      <!-- Tab 1: Endeavor 2-Panel View (Image 8) -->
      <div class="mega-tab-view active" id="megaInteractivePane">
        <div class="mega-two-panel-body">
          <div class="mega-panel-left">
            <div class="mega-panel-title">Major Export Divisions</div>
            <div class="mega-divisions-list" id="megaNavDivisionList"></div>
          </div>
          <div class="mega-panel-right" id="megaNavPreviewRight"></div>
        </div>
      </div>

      <!-- Tab 2: Myntra 5-Column Taxonomy View (Image 9) -->
      <div class="mega-tab-view" id="megaMyntraPane" style="display: none; padding: 22px 28px;">
        <div class="myntra-mega-menu" style="position: static; transform: none; width: 100%; box-shadow: none; border: none; padding: 0;">
          <!-- Col 1: Living/Dining & Storage -->
          <div class="myntra-mega-col">
            <h4 class="mega-heading"><a href="living-dining.html">Living &amp; Dining (39)</a></h4>
            <ul class="mega-links-list">
              <li><a href="living-dining.html?cat=cat-03">Coffee &amp; Accent Tables</a></li>
              <li><a href="living-dining.html?cat=cat-05">Dining Tables &amp; Seating</a></li>
              <li><a href="living-dining.html?cat=cat-47">Bar Stools &amp; Counter Chairs</a></li>
              <li><a href="living-dining.html?cat=cat-14">Luxury Bedroom Accents</a></li>
              <li><a href="living-dining.html?cat=cat-33">Hospitality Luggage Racks</a></li>
            </ul>
            <h4 class="mega-heading"><a href="case-goods.html">Case Goods &amp; Storage (47)</a></h4>
            <ul class="mega-links-list">
              <li><a href="case-goods.html?cat=cat-04">Credenzas &amp; Media Buffets</a></li>
              <li><a href="case-goods.html?cat=cat-07">Wall Shelves &amp; Organizers</a></li>
              <li><a href="case-goods.html?cat=cat-28">Bookshelves &amp; Étagères</a></li>
              <li><a href="case-goods.html?cat=cat-13">Entryway Mudroom Utility</a></li>
              <li><a href="case-goods.html?cat=cat-25">Vinyl Record Storage Crates</a></li>
              <li><a href="case-goods.html?cat=cat-32">Laundry &amp; Mudroom Utility</a></li>
              <li><a href="case-goods.html?cat=cat-44">Kitchen Island Butcher Blocks</a></li>
            </ul>
          </div>

          <!-- Col 2: Kitchen, Tabletop & Culinary -->
          <div class="myntra-mega-col">
            <h4 class="mega-heading"><a href="tabletop.html">Kitchen &amp; Culinary (35)</a></h4>
            <ul class="mega-links-list">
              <li><a href="tabletop.html?cat=cat-01">Charcuterie &amp; Salad Bowls</a></li>
              <li><a href="tabletop.html?cat=cat-09">Barware &amp; Mobile Bar Carts</a></li>
              <li><a href="tabletop.html?cat=cat-22">Pour-Over Barista Stations</a></li>
              <li><a href="tabletop.html?cat=cat-31">Wine Riddling Racks &amp; Cellars</a></li>
              <li><a href="tabletop.html?cat=cat-37">Charger Plates &amp; Table Accents</a></li>
              <li><a href="tabletop.html?cat=cat-40">Ottoman Serving Boards</a></li>
            </ul>
          </div>

          <!-- Col 3: Wall Decor, Mirrors & Clocks -->
          <div class="myntra-mega-col">
            <h4 class="mega-heading"><a href="wall-decor.html">Wall Decor &amp; Mirrors (33)</a></h4>
            <ul class="mega-links-list">
              <li><a href="wall-decor.html?cat=cat-02">Pierced Iron Jaali Sconces</a></li>
              <li><a href="wall-decor.html?cat=cat-16">Kinetic Gear &amp; Sunburst Clocks</a></li>
              <li><a href="wall-decor.html?cat=cat-38">Stag Antler &amp; Railroad Hooks</a></li>
              <li><a href="wall-decor.html?cat=cat-39">Jharokha Arch Floor Leaners</a></li>
              <li><a href="wall-decor.html?cat=cat-45">Solid Wood Gallery Rails</a></li>
              <li><a href="wall-decor.html?cat=cat-48">Carved Island Corbels &amp; Grilles</a></li>
            </ul>
          </div>

          <!-- Col 4: Lighting, Hearth & Outdoor -->
          <div class="myntra-mega-col">
            <h4 class="mega-heading"><a href="lighting-hearth.html">Lighting &amp; Hearth (43)</a></h4>
            <ul class="mega-links-list">
              <li><a href="lighting-hearth.html?cat=cat-06">Pierced Ambient Lanterns</a></li>
              <li><a href="lighting-hearth.html?cat=cat-12">5-Piece Fireplace Tool Sets</a></li>
              <li><a href="lighting-hearth.html?cat=cat-26">Wood Bead Chandeliers</a></li>
              <li><a href="lighting-hearth.html?cat=cat-35">Linear Table Candelabras</a></li>
              <li><a href="lighting-hearth.html?cat=cat-41">Fireplace Screens &amp; Hoppers</a></li>
            </ul>
            <h4 class="mega-heading"><a href="garden-outdoor.html">Garden &amp; Outdoor (46)</a></h4>
            <ul class="mega-links-list">
              <li><a href="garden-outdoor.html?cat=cat-10">Botanical Stands &amp; Planters</a></li>
              <li><a href="garden-outdoor.html?cat=cat-24">BBQ Meat Carving Blocks</a></li>
              <li><a href="garden-outdoor.html?cat=cat-30">Folding Bistro Sets &amp; Benches</a></li>
              <li><a href="garden-outdoor.html?cat=cat-34">Arched Iron Garden Arbors</a></li>
              <li><a href="garden-outdoor.html?cat=cat-43">Glass Wardian Terrariums</a></li>
              <li><a href="garden-outdoor.html?cat=cat-50">Bioethanol Fire Bowls &amp; Torches</a></li>
            </ul>
          </div>

          <!-- Col 5: Office, Kids & Cultural -->
          <div class="myntra-mega-col">
            <h4 class="mega-heading"><a href="office-vanity.html">Office &amp; Keepsakes (33)</a></h4>
            <ul class="mega-links-list">
              <li><a href="office-vanity.html?cat=cat-08">Book Keepsakes &amp; Paperweights</a></li>
              <li><a href="office-vanity.html?cat=cat-23">Architectural Ironmongery Pulls</a></li>
              <li><a href="office-vanity.html?cat=cat-27">Turned Hardwood Yarn Bowls</a></li>
              <li><a href="office-vanity.html?cat=cat-29">Locking Hardwood Jewelry Chests</a></li>
              <li><a href="office-vanity.html?cat=cat-36">Ergonomic Monitor Desk Risers</a></li>
              <li><a href="office-vanity.html?cat=cat-42">Carved Memory Keepsake Urns</a></li>
            </ul>
            <h4 class="mega-heading"><a href="kids-leisure.html">Kids, Pets &amp; Heritage (57)</a></h4>
            <ul class="mega-links-list">
              <li><a href="kids-leisure.html?cat=cat-11">Spa Bathtub Caddies &amp; Mats</a></li>
              <li><a href="kids-leisure.html?cat=cat-17">Montessori Balance Boards</a></li>
              <li><a href="kids-leisure.html?cat=cat-18">Elevated Acacia Pet Feeders</a></li>
              <li><a href="kids-leisure.html?cat=cat-20">Jharokha Home Altars &amp; Chowkis</a></li>
              <li><a href="kids-leisure.html?cat=cat-21">Sheesham &amp; Boxwood Chess</a></li>
              <li><a href="kids-leisure.html?cat=cat-46">Children Activity Study Desks</a></li>
              <li><a href="kids-leisure.html?cat=cat-49">Hand-Carved Statuary &amp; Pagodas</a></li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Mega Footer -->
      <div class="mega-footer-bar">
        <div class="mega-footer-sla">
          <span style="width: 8px; height: 8px; border-radius: 50%; background: #22C55E; display: inline-block;"></span>
          <span>✦ Direct Jodhpur Factory Consolidation • FOB Mundra • VRIKSH &amp; US Lacey Act Pre-Cleared</span>
        </div>
        <a href="collections.html" class="mega-footer-link">Browse Complete 48-Category Directory (333 SKUs) →</a>
      </div>
    </div>
  `;

  dropdown.innerHTML = menuHTML;

  // Elements
  const tabInteractive = document.getElementById("megaTabInteractive");
  const tabMyntra = document.getElementById("megaTabMyntra");
  const paneInteractive = document.getElementById("megaInteractivePane");
  const paneMyntra = document.getElementById("megaMyntraPane");
  const listContainer = document.getElementById("megaNavDivisionList");
  const previewContainer = document.getElementById("megaNavPreviewRight");

  if (tabInteractive && tabMyntra) {
    tabInteractive.onclick = (e) => {
      e.preventDefault();
      tabInteractive.classList.add("active");
      tabMyntra.classList.remove("active");
      if (paneInteractive) paneInteractive.style.display = "block";
      if (paneMyntra) paneMyntra.style.display = "none";
    };
    tabMyntra.onclick = (e) => {
      e.preventDefault();
      tabMyntra.classList.add("active");
      tabInteractive.classList.remove("active");
      if (paneInteractive) paneInteractive.style.display = "none";
      if (paneMyntra) paneMyntra.style.display = "block";
    };
  }

  function renderPreview(d) {
    if (!previewContainer) return;
    previewContainer.innerHTML = `
      <div class="panel-preview-card">
        <span class="preview-pill">${escapeHtml(d.badge)}</span>
        <h3 class="preview-title">${escapeHtml(d.name)}</h3>
        <p class="preview-text">${escapeHtml(d.description)}</p>
      </div>

      <div class="subcat-list-wrap">
        <div class="subcat-list-title">Subcategories &amp; Specialized Lines</div>
        <div class="preview-subcat-links">
          ${d.categories.map(c => `
            <a href="${escapeHtml(c.url)}" class="preview-subcat-row">
              <span>${escapeHtml(c.title)}</span>
              <span class="count">${escapeHtml(c.count)} SKUs &rsaquo;</span>
            </a>
          `).join("")}
        </div>
      </div>

      <a href="${escapeHtml(d.targetUrl)}" class="mega-explore-btn">
        <span>Explore ${escapeHtml(d.name)} (${escapeHtml(d.skuCount)})</span>
        <span>&rarr;</span>
      </a>
    `;
  }

  if (listContainer) {
    listContainer.innerHTML = "";
    divisions.forEach((d, idx) => {
      const item = document.createElement("div");
      item.className = "mega-division-item" + (idx === 0 ? " active" : "");
      item.innerHTML = `
        <div class="division-icon-box">${escapeHtml(d.icon)}</div>
        <div class="division-meta">
          <div class="division-header-row">
            <span class="division-name">${escapeHtml(d.name)}</span>
            <span class="division-badge">${escapeHtml(d.skuCount)}</span>
          </div>
          <div class="division-desc">${escapeHtml(d.tagline)}</div>
        </div>
      `;

      item.onmouseenter = () => {
        document.querySelectorAll(".mega-division-item").forEach(el => el.classList.remove("active"));
        item.classList.add("active");
        renderPreview(d);
      };

      item.onclick = (e) => {
        if (e.target.closest("a")) return;
        window.location.href = d.targetUrl;
      };

      listContainer.appendChild(item);
    });

    // Initial render
    renderPreview(divisions[0]);
  }

  const catBtn = dropdown.querySelector(".dropbtn");
  if (catBtn) {
    catBtn.onclick = (e) => {
      e.preventDefault();
      dropdown.classList.toggle("is-open");
    };
  }

  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target)) {
      dropdown.classList.remove("is-open");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      dropdown.classList.remove("is-open");
    }
  });
}

function initHomeDivisionsShowcase() {
  const showcaseEl = document.getElementById("homeDivisionsShowcase");
  if (!showcaseEl) return;

  const divisions = window.EXPORT_DIVISIONS_DATA || [];
  if (divisions.length === 0) return;

  showcaseEl.innerHTML = `
    <div class="home-showcase-sidebar" id="homeShowcaseSidebar"></div>
    <div class="home-showcase-preview" id="homeShowcasePreview"></div>
  `;

  const sidebar = document.getElementById("homeShowcaseSidebar");
  const preview = document.getElementById("homeShowcasePreview");

  function renderShowcasePreview(d) {
    if (!preview) return;
    preview.innerHTML = `
      <div>
        <span class="showcase-preview-pill">${escapeHtml(d.badge)} • ${escapeHtml(d.sla)}</span>
        <h3 class="showcase-preview-title">${escapeHtml(d.name)}</h3>
        <p class="showcase-preview-desc">${escapeHtml(d.description)}</p>

        <div class="showcase-subcats-title">Specialized Export Subcategories &amp; Lines</div>
        <div class="showcase-subcats-grid">
          ${d.categories.map(c => `
            <a href="${escapeHtml(c.url)}" class="showcase-subcat-row">
              <span>${escapeHtml(c.title)}</span>
              <span class="chevron">&rsaquo;</span>
            </a>
          `).join("")}
        </div>

        <div class="showcase-specs-row">
          ${d.specs.map(s => `<span class="showcase-spec-pill">${escapeHtml(s)}</span>`).join("")}
        </div>
      </div>

      <div class="showcase-actions-row">
        <a href="${escapeHtml(d.targetUrl)}" class="showcase-cta-btn">
          <span>Explore ${escapeHtml(d.name)} (${escapeHtml(d.skuCount)})</span>
          <span>&rarr;</span>
        </a>
        <a href="collections.html" class="btn btn-outline" style="padding: 12px 22px; font-size: 0.88rem;">All ${escapeHtml((window.ARAWALI_CATALOG_META && window.ARAWALI_CATALOG_META.categories.reduce((n, c) => n + c.count, 0)) || 500)} SKUs &rarr;</a>
      </div>
    `;
  }

  sidebar.innerHTML = "";
  divisions.forEach((d, idx) => {
    const item = document.createElement("div");
    item.className = "home-showcase-item" + (idx === 0 ? " active" : "");
    item.innerHTML = `
      <div class="item-icon">${escapeHtml(d.icon)}</div>
      <div class="item-meta">
        <div class="item-header-row">
          <span class="item-title">${escapeHtml(d.name)}</span>
          <span class="item-badge">${escapeHtml(d.skuCount)}</span>
        </div>
        <div class="item-tagline">${escapeHtml(d.tagline)}</div>
      </div>
    `;

    item.onmouseenter = () => {
      document.querySelectorAll(".home-showcase-item").forEach(el => el.classList.remove("active"));
      item.classList.add("active");
      renderShowcasePreview(d);
    };

    item.onclick = () => {
      document.querySelectorAll(".home-showcase-item").forEach(el => el.classList.remove("active"));
      item.classList.add("active");
      renderShowcasePreview(d);
    };

    sidebar.appendChild(item);
  });

  renderShowcasePreview(divisions[0]);
}

// Auto-run on load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initCategoriesMegaMenu();
    initHomeDivisionsShowcase();
  });
} else {
  initCategoriesMegaMenu();
  initHomeDivisionsShowcase();
}
window.initCategoriesMegaMenu = initCategoriesMegaMenu;
window.initHomeDivisionsShowcase = initHomeDivisionsShowcase;
