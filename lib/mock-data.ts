import {
  FrameColor,
  FrameShape,
  GbInventoryRow,
  HYPERNOVA_STATIONS,
  LensColor,
  MODELO_STATIONS,
  Project,
  PurchaseOrder,
  SkuConfig,
  Station,
  StationEvent,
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
  const prefix = project === "hypernova" ? "HN" : "MD";
  const sku = `${prefix}-${shape.slice(0, 2).toUpperCase()}-${frameColor
    .slice(0, 2)
    .toUpperCase()}-${lens.slice(0, 2).toUpperCase()}`;
  return { sku, frameShape: shape, frameColor, lensColor: lens };
}

// "Today" anchor used everywhere so mock data is self-consistent.
export const NOW = new Date("2026-05-19T09:00:00Z");

function isoFrom(base: Date, offsetMs: number) {
  return new Date(base.getTime() + offsetMs).toISOString();
}

// Linear-ish station event timeline. `stations` is the screenshot-order array;
// timestamps spread across `totalHours` with `jitterHours` random wobble.
function buildEvents(
  stations: readonly Station[],
  receivedAt: Date,
  shippedAt: Date | null,
  finalStation: Station,
  totalHours: number,
  jitterHours: number
): StationEvent[] {
  // For closed POs (finalStation === "Shipped"), emit events through every
  // station in screenshot order. For open POs, stop at the current station.
  const targetIndex =
    finalStation === "Shipped"
      ? stations.length - 1
      : stations.indexOf(finalStation);
  const events: StationEvent[] = [];
  for (let i = 0; i <= targetIndex; i++) {
    const frac = stations.length === 1 ? 0 : i / (stations.length - 1);
    let offset = frac * totalHours;
    offset += (rng() - 0.5) * jitterHours;
    events.push({
      station: stations[i],
      timestamp: isoFrom(receivedAt, Math.max(0, offset * 3_600_000)),
    });
  }
  if (shippedAt) {
    events.push({ station: "Shipped", timestamp: shippedAt.toISOString() });
  }
  return events;
}

function makePO(
  project: Project,
  idx: number,
  receivedAt: Date,
  options: {
    shipDelayDays?: number; // calendar days past receivedAt at which shipping occurred. null = still open
    open?: boolean;
    forceVip?: boolean;
    currentStation?: Station;
  } = {}
): PurchaseOrder {
  const cfg = randomSku(project);
  const vip = project === "hypernova" ? (options.forceVip ?? rng() < 0.15) : false;
  const qty = Math.max(1, Math.round(rng() * 4));
  const stations = project === "hypernova" ? HYPERNOVA_STATIONS : MODELO_STATIONS;

  // Targets
  const targetMs =
    project === "hypernova"
      ? (vip ? 21 : 28) * 86_400_000 // VIP gets a tighter 21-day target
      : 0;

  let shippedAt: Date | null = null;
  let currentStation: Station =
    project === "hypernova" ? "PO received" : "PO Received";
  if (!options.open) {
    const shipDelayDays =
      options.shipDelayDays ??
      (project === "hypernova"
        ? 22 + rng() * 12 // some early, some late
        : 1 + rng() * 2.5);
    shippedAt = new Date(receivedAt.getTime() + shipDelayDays * 86_400_000);
    currentStation = "Shipped";
  } else {
    // Open PO sits somewhere along the WIP stations from the screenshot.
    currentStation =
      options.currentStation ?? stations[Math.floor(rng() * stations.length)];
  }

  const totalHours = project === "hypernova" ? 24 * 28 : 48;
  const jitter = project === "hypernova" ? 24 : 6;
  const events = buildEvents(
    stations,
    receivedAt,
    shippedAt,
    currentStation,
    totalHours,
    jitter
  );

  const targetShipBy =
    project === "hypernova"
      ? new Date(receivedAt.getTime() + targetMs).toISOString()
      : // For Modelo we approximate by walking forward calendar days until 48 working hours have elapsed.
        approxModeloTarget(receivedAt).toISOString();

  const prefix = project === "hypernova" ? "HN" : "MD";
  return {
    poNumber: `${prefix}-${String(20260000 + idx).slice(-6)}`,
    project,
    vip,
    qty,
    config: cfg,
    receivedAt: receivedAt.toISOString(),
    shippedAt: shippedAt ? shippedAt.toISOString() : null,
    currentStation,
    events,
    targetShipBy,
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
export function getGbInventory(): GbInventoryRow[] {
  const rows: GbInventoryRow[] = [];
  for (const shape of FRAME_SHAPES) {
    for (const color of FRAME_COLORS) {
      const weeklyDemand = Math.round(20 + rng() * 80);
      const onHand = Math.round(weeklyDemand * (0.4 + rng() * 1.8));
      rows.push({ frameShape: shape, frameColor: color, onHand, weeklyDemand });
    }
  }
  return rows;
}
