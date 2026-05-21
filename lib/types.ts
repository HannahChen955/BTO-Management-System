export type Project = "hypernova" | "modelo";

// Station names follow the user-provided Open PO Status screenshots verbatim.
export type HypernovaStation =
  | "PO received"
  | "Packing"
  | "Main Assembly"
  | "IQC"
  | "Lens Purchasing"
  | "Ready for Shipment"
  | "Testing"
  | "MDA";

export type ModeloStation =
  | "PO Received"
  | "Error PO"
  | "Laser"
  | "Lens Install"
  | "Charging Case Assy"
  | "Packout Finish"
  | "Stock In"
  | "PPS Scan Finish"
  | "Shipment Finish";

// Synthetic terminal used internally for closed (shipped) POs so they don't
// appear in the Open PO Status breakdown. Not shown to the user.
export type ShippedTerminal = "Shipped";

export type Station = HypernovaStation | ModeloStation | ShippedTerminal;

export const HYPERNOVA_STATIONS: HypernovaStation[] = [
  "PO received",
  "Packing",
  "Main Assembly",
  "IQC",
  "Lens Purchasing",
  "Ready for Shipment",
  "Testing",
  "MDA",
];

export const MODELO_STATIONS: ModeloStation[] = [
  "PO Received",
  "Error PO",
  "Laser",
  "Lens Install",
  "Charging Case Assy",
  "Packout Finish",
  "Stock In",
  "PPS Scan Finish",
  "Shipment Finish",
];

export interface StationEvent {
  station: Station;
  timestamp: string; // ISO
}

export type FrameShape = "Aviator" | "Wayfarer" | "Round" | "Square" | "Cat-Eye";
export type FrameColor = "Black" | "Tortoise" | "Clear" | "Gold" | "Rose";
export type LensColor =
  | "Clear"
  | "Smoke Gray"
  | "Brown"
  | "Blue"
  | "Green"
  | "Photochromic";

export interface SkuConfig {
  sku: string;
  frameShape: FrameShape;
  frameColor: FrameColor;
  lensColor: LensColor;
}

export interface PurchaseOrder {
  poNumber: string;
  project: Project;
  vip: boolean; // only meaningful for hypernova
  qty: number;
  config: SkuConfig;
  receivedAt: string; // ISO
  shippedAt: string | null;
  // Per-unit current station. Length = qty. The same PO can have units
  // sitting at different stations simultaneously; closed POs have every
  // entry set to "Shipped".
  units: Station[];
  // For Hypernova: target = receivedAt + 28 days (or VIP-specific shorter target)
  // For Modelo:   target = receivedAt + 48 working hours
  targetShipBy: string; // ISO
  // Hypernova-only: lens procurement tracking. Lenses are custom prescription,
  // so they have to be ordered after PO arrival; supplier has a target lead
  // time and we flag overdue lenses ("should-have-arrived-but-hasn't").
  lens?: {
    orderedAt: string | null;
    expectedBy: string;
    receivedAt: string | null;
  };
}

// Target lead time for Hypernova custom lens procurement (calendar days).
export const HYPERNOVA_LENS_TARGET_DAYS = 14;

// Risk levels are derived from two natural breakpoints, not arbitrary ratios:
//   remaining ≥ required_downstream_TARGET   → "ok"        (will meet target at target pace)
//   historic ≤ remaining < target            → "watch"     (slower than target but feasible at historic pace)
//   0 < remaining < required_downstream_HIST → "critical"  (typical pace won't make it; recovery needed)
//   remaining ≤ 0                            → "breached"  (already past target ship-by)
// "required downstream" sums the LT of the unit's current station plus every
// downstream station in the flow.

// Historic per-station lead time — placeholder values until real raw data
// lands. Hypernova in calendar days, Modelo in working hours. Used as a
// reference: "this station historically takes ~X" so you can compare against
// a unit's remaining time and judge whether recovery is realistic.
// Target LT per station — the time budget allocated for each node. Sum
// across the happy path should match the overall MLT target.
// Placeholder values; replace once ops provides the real per-node targets.
export const HYPERNOVA_TARGET_LT_DAYS: Record<HypernovaStation, number> = {
  "PO received": 1,
  "Lens Purchasing": 14,
  IQC: 2,
  MDA: 2,
  "Main Assembly": 5,
  Testing: 2,
  Packing: 1,
  "Ready for Shipment": 1,
};
// Sum = 28 days (= overall Hypernova target).

export const HYPERNOVA_HISTORIC_LT_DAYS: Record<HypernovaStation, number> = {
  "PO received": 0.5,
  "Lens Purchasing": 10,
  IQC: 1,
  MDA: 0.5,
  "Main Assembly": 3,
  Testing: 1.5,
  Packing: 0.5,
  "Ready for Shipment": 0.5,
};
// Sum = 17.5 days; global slack = 28 − 17.5 = 10.5 days.

export const MODELO_TARGET_LT_HOURS: Record<ModeloStation, number> = {
  "PO Received": 2,
  "Error PO": 4,
  Laser: 8,
  "Lens Install": 12,
  "Charging Case Assy": 8,
  "Packout Finish": 6,
  "Stock In": 4,
  "PPS Scan Finish": 2,
  "Shipment Finish": 2,
};
// Sum = 48 working hours.

export const MODELO_HISTORIC_LT_HOURS: Record<ModeloStation, number> = {
  "PO Received": 1,
  "Error PO": 4,
  Laser: 4,
  "Lens Install": 6,
  "Charging Case Assy": 3,
  "Packout Finish": 2,
  "Stock In": 1,
  "PPS Scan Finish": 1,
  "Shipment Finish": 0.5,
};

// Flow order used for downstream-slack computation. Display order
// (HYPERNOVA_STATIONS / MODELO_STATIONS) is set by the screenshot the user
// gave; this array is the *physical* sequence of stations.
// Hypernova flow order is a best guess — confirm with ops.
export const HYPERNOVA_FLOW_ORDER: HypernovaStation[] = [
  "PO received",
  "Lens Purchasing",
  "IQC",
  "MDA",
  "Main Assembly",
  "Testing",
  "Packing",
  "Ready for Shipment",
];
// Modelo screenshot order matches flow.
export const MODELO_FLOW_ORDER: ModeloStation[] = [
  "PO Received",
  "Error PO",
  "Laser",
  "Lens Install",
  "Charging Case Assy",
  "Packout Finish",
  "Stock In",
  "PPS Scan Finish",
  "Shipment Finish",
];

export interface StationLeadTime {
  target: number;
  historic: number;
  unit: "d" | "h";
}

export function leadTimeFor(station: Station): StationLeadTime | null {
  if (station === "Shipped") return null;
  if (station in HYPERNOVA_HISTORIC_LT_DAYS) {
    return {
      target: HYPERNOVA_TARGET_LT_DAYS[station as HypernovaStation],
      historic: HYPERNOVA_HISTORIC_LT_DAYS[station as HypernovaStation],
      unit: "d",
    };
  }
  if (station in MODELO_HISTORIC_LT_HOURS) {
    return {
      target: MODELO_TARGET_LT_HOURS[station as ModeloStation],
      historic: MODELO_HISTORIC_LT_HOURS[station as ModeloStation],
      unit: "h",
    };
  }
  return null;
}

export interface GbInventoryRow {
  sku: string; // GB SKU number (Modelo): 879..904
  poQty: number; // open PO demand for this GB SKU
  inventoryQty: number; // GB inventory on hand
  onHoldQty: number; // GB inventory that is on hold (problematic, can't be used)
}

export const MODELO_GB_SKUS: string[] = Array.from({ length: 26 }, (_, i) =>
  String(879 + i)
);
