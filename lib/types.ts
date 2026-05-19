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
  currentStation: Station;
  events: StationEvent[];
  // For Hypernova: target = receivedAt + 28 days (or VIP-specific shorter target)
  // For Modelo:   target = receivedAt + 48 working hours
  targetShipBy: string; // ISO
}

export interface GbInventoryRow {
  frameShape: FrameShape;
  frameColor: FrameColor;
  onHand: number;
  weeklyDemand: number;
}
