import {
  FrameColor,
  FrameShape,
  GbInventoryRow,
  HYPERNOVA_LENS_TARGET_DAYS,
  HYPERNOVA_STATIONS,
  LensColor,
  MODELO_GB_SKUS,
  MODELO_STATIONS,
  Project,
  PurchaseOrder,
  SkuConfig,
  Station,
} from "./types";
import { workingHoursBetween } from "./working-hours";

// Deterministic seeded RNG so the mock dataset is stable across renders.
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20260519);
const pick = <T>(arr: readonly T[]) => arr[Math.floor(rng() * arr.length)];

const FRAME_SHAPES: FrameShape[] = [
  "Aviator",
  "Wayfarer",
  "Round",
  "Square",
  "Cat-Eye",
];
const FRAME_COLORS: FrameColor[] = [
  "Black",
  "Tortoise",
  "Clear",
  "Gold",
  "Rose",
];
const LENS_COLORS: LensColor[] = [
  "Clear",
  "Smoke Gray",
  "Brown",
  "Blue",
  "Green",
  "Photochromic",
];

function randomSku(project: Project): SkuConfig {
  const shape = pick(FRAME_SHAPES);
  const frameColor = pick(FRAME_COLORS);
  const lens = pick(LENS_COLORS);
  if (project === "modelo") {
    // Modelo GB SKUs are numeric 879..904 (26 variants). Frame attributes are
    // kept for unit detail display but are not tied to the SKU id.
    const sku = MODELO_GB_SKUS[Math.floor(rng() * MODELO_GB_SKUS.length)];
    return { sku, frameShape: shape, frameColor, lensColor: lens };
  }
  const sku = `HN-${shape.slice(0, 2).toUpperCase()}-${frameColor
    .slice(0, 2)
    .toUpperCase()}-${lens.slice(0, 2).toUpperCase()}`;
  return { sku, frameShape: shape, frameColor, lensColor: lens };
}

// "Today" anchor used everywhere so mock data is self-consistent.
export const NOW = new Date("2026-05-19T09:00:00Z");

// Distribute `qty` units across the WIP station array. Earlier stations are
// slightly more likely so the table has a realistic "long tail toward shipping"
// shape. Same PO can have multiple units at the same station — that's fine.
function distributeOpenUnits(
  stations: readonly Station[],
  qty: number,
  daysAgo: number,
  maxDays: number
): Station[] {
  // The further into the cycle a PO is, the further along units sit on
  // average. We bias the sampled index by elapsed fraction.
  const elapsedFrac = Math.min(1, Math.max(0, daysAgo / maxDays));
  const out: Station[] = [];
  for (let i = 0; i < qty; i++) {
    // Sample with elapsed-biased mean — pick around index = frac * (n-1)
    // with a triangular spread.
    const mean = elapsedFrac * (stations.length - 1);
    const spread = stations.length * 0.4;
    const raw = mean + (rng() + rng() - 1) * spread;
    const idx = Math.min(
      stations.length - 1,
      Math.max(0, Math.round(raw))
    );
    out.push(stations[idx]);
  }
  return out;
}

function makePO(
  project: Project,
  idx: number,
  receivedAt: Date,
  options: {
    shipDelayDays?: number; // calendar days past receivedAt at which shipping occurred. null = still open
    open?: boolean;
    forceVip?: boolean;
  } = {}
): PurchaseOrder {
  const cfg = randomSku(project);
  const vip =
    project === "hypernova" ? (options.forceVip ?? rng() < 0.15) : false;
  // Larger qty so unit-level distribution is interesting.
  const qty = 1 + Math.floor(rng() * 6);
  const stations =
    project === "hypernova" ? HYPERNOVA_STATIONS : MODELO_STATIONS;

  const targetMs =
    project === "hypernova"
      ? (vip ? 21 : 28) * 86_400_000
      : 0;

  let shippedAt: Date | null = null;
  let units: Station[] = [];
  const cycleDays = project === "hypernova" ? 28 : 2; // Modelo ~48h ≈ 2 days
  const daysAgo = (NOW.getTime() - receivedAt.getTime()) / 86_400_000;

  if (!options.open) {
    const shipDelayDays =
      options.shipDelayDays ??
      (project === "hypernova"
        ? 22 + rng() * 12
        : 1 + rng() * 2.5);
    shippedAt = new Date(receivedAt.getTime() + shipDelayDays * 86_400_000);
    units = Array(qty).fill("Shipped" as Station);
  } else {
    units = distributeOpenUnits(stations, qty, daysAgo, cycleDays);
  }

  const targetShipBy =
    project === "hypernova"
      ? new Date(receivedAt.getTime() + targetMs).toISOString()
      : approxModeloTarget(receivedAt).toISOString();

  const prefix = project === "hypernova" ? "HN" : "MD";
  const po: PurchaseOrder = {
    poNumber: `${prefix}-${String(20260000 + idx).slice(-6)}`,
    project,
    vip,
    qty,
    config: cfg,
    receivedAt: receivedAt.toISOString(),
    shippedAt: shippedAt ? shippedAt.toISOString() : null,
    units,
    targetShipBy,
  };
  if (project === "hypernova") {
    po.lens = buildLensState(receivedAt, shippedAt);
  }
  return po;
}

function buildLensState(
  receivedAt: Date,
  shippedAt: Date | null
): { orderedAt: string | null; expectedBy: string; receivedAt: string | null } {
  // Lens is ordered ~1 day after the PO is received.
  const orderedAt = new Date(
    receivedAt.getTime() + (0.5 + rng() * 1.5) * 86_400_000
  );
  const expectedBy = new Date(
    orderedAt.getTime() + HYPERNOVA_LENS_TARGET_DAYS * 86_400_000
  );
  let lensReceivedAt: Date | null = null;
  if (shippedAt) {
    // PO already shipped — lens was received some time before shipping,
    // potentially a little late (still arrived eventually).
    const lateBias = (rng() - 0.4) * 4 * 86_400_000; // mostly slightly early, sometimes late
    let candidate = new Date(expectedBy.getTime() + lateBias);
    // Clamp: must be after orderedAt and before shippedAt.
    const minMs = orderedAt.getTime() + 0.25 * 86_400_000;
    const maxMs = shippedAt.getTime() - 0.5 * 86_400_000;
    if (candidate.getTime() < minMs) candidate = new Date(minMs);
    if (candidate.getTime() > maxMs) candidate = new Date(maxMs);
    lensReceivedAt = candidate;
  } else if (expectedBy.getTime() < NOW.getTime()) {
    // Open PO whose lens deadline is already past.
    // ~70% received (some on-time, some late); ~30% still overdue.
    if (rng() < 0.7) {
      const arrivalMs =
        expectedBy.getTime() + (rng() - 0.45) * 4 * 86_400_000;
      const clamped = Math.min(
        NOW.getTime() - 0.1 * 86_400_000,
        Math.max(orderedAt.getTime() + 0.25 * 86_400_000, arrivalMs)
      );
      lensReceivedAt = new Date(clamped);
    } else {
      lensReceivedAt = null; // overdue
    }
  } else {
    // Open PO, lens still within target window — not received yet.
    lensReceivedAt = null;
  }
  return {
    orderedAt: orderedAt.toISOString(),
    expectedBy: expectedBy.toISOString(),
    receivedAt: lensReceivedAt ? lensReceivedAt.toISOString() : null,
  };
}

function approxModeloTarget(receivedAt: Date) {
  // Walk forward in 1-hour steps from receivedAt until working hours hit 48.
  const cursor = new Date(receivedAt);
  while (workingHoursBetween(receivedAt, cursor) < 48) {
    cursor.setUTCHours(cursor.getUTCHours() + 1);
  }
  return cursor;
}

function generateProject(project: Project): PurchaseOrder[] {
  const pos: PurchaseOrder[] = [];
  // Closed orders spread over the past ~16 weeks.
  const closedCount = project === "hypernova" ? 180 : 320;
  for (let i = 0; i < closedCount; i++) {
    const daysAgo =
      project === "hypernova"
        ? 30 + rng() * 90 // received between 30–120 days ago, plenty of time to ship
        : 5 + rng() * 110;
    const receivedAt = new Date(NOW.getTime() - daysAgo * 86_400_000);
    pos.push(makePO(project, pos.length, receivedAt, { open: false }));
  }
  // Open orders — span recent timeline so some are at-risk.
  const openCount = project === "hypernova" ? 55 : 38;
  for (let i = 0; i < openCount; i++) {
    const daysAgo =
      project === "hypernova" ? rng() * 30 : rng() * 4;
    const receivedAt = new Date(NOW.getTime() - daysAgo * 86_400_000);
    pos.push(makePO(project, pos.length, receivedAt, { open: true }));
  }
  return pos;
}

let _cache: Record<Project, PurchaseOrder[]> | null = null;
export function getAllPOs(): Record<Project, PurchaseOrder[]> {
  if (_cache) return _cache;
  _cache = {
    hypernova: generateProject("hypernova"),
    modelo: generateProject("modelo"),
  };
  return _cache;
}

// ---- GB inventory (Modelo) ----
// PO qty is aggregated from currently-open Modelo POs by GB SKU; the rest
// (inventory on hand, on hold) are mocked.
export function getGbInventory(modeloPos: PurchaseOrder[]): GbInventoryRow[] {
  const demand = new Map<string, number>();
  for (const po of modeloPos) {
    if (po.shippedAt) continue;
    demand.set(po.config.sku, (demand.get(po.config.sku) ?? 0) + po.qty);
  }
  return MODELO_GB_SKUS.map((sku) => {
    const poQty = demand.get(sku) ?? 0;
    // Inventory often covers demand with some buffer or shortfall.
    const inventoryQty = Math.max(
      0,
      Math.round(poQty * (0.4 + rng() * 1.4) + rng() * 12)
    );
    // ~30% of SKUs have some on-hold stock; usually small.
    const onHoldQty = rng() < 0.3 ? Math.round(rng() * 6) : 0;
    return { sku, poQty, inventoryQty, onHoldQty };
  });
}
