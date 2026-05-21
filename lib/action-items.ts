export type ActionStatus = "Open" | "In Progress" | "Blocked" | "Done";
export type ActionCategory =
  | "Data Integration"
  | "Process & Governance"
  | "Tooling & Visibility";

export interface ActionItem {
  id: string;
  title: string;
  category: ActionCategory;
  project: "Hypernova" | "Modelo" | "Both";
  status: ActionStatus;
  owner: string;
  due: string; // free text for now
  detail: string;
  why: string;
}

export const ACTION_ITEMS: ActionItem[] = [
  {
    id: "A-01",
    title: "VIP order labelling — system integration",
    category: "Data Integration",
    project: "Hypernova",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Today VIP orders are passed manually out-of-band. Add a VIP attribute to the PO record so suppliers can identify VIP at the moment the PO is received and prioritize accordingly.",
    why: "VIP orders have a tighter MLT target than standard 28 days. Manual labelling causes latency and risk of missed prioritization at the supplier side.",
  },
  {
    id: "A-02",
    title: "Raw PO data feed integration",
    category: "Data Integration",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Wire a real raw-data feed (replacing the mock data layer) covering: PO number, receive timestamp, SKU & config (frame shape / color, lens color), quantity, ship timestamp, VIP flag (after A-01), and per-station event timestamps.",
    why: "Dashboard KPIs, MLT achievement, and at-risk visibility all depend on a complete and timely raw-data source.",
  },
  {
    id: "A-03",
    title: "Station-level event capture",
    category: "Data Integration",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Capture entry / exit timestamps at each Open-PO status node. Hypernova: PO received → Packing → Main Assembly → IQC → Lens Purchasing → Ready for Shipment → Testing → MDA. Modelo: PO Received → Error PO → Laser → Lens Install → Charging Case Assy → Packout Finish → Stock In → PPS Scan Finish → Shipment Finish.",
    why: "Open-PO distribution and at-risk identification require knowing exactly where each PO sits on the line in (near) real time.",
  },
  {
    id: "A-04",
    title: "Public holiday calendar source (Modelo)",
    category: "Data Integration",
    project: "Modelo",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Maintain a single source of truth for public holidays (and Sundays) to exclude from the 48-working-hour MLT calculation. Hard-coded values today live in lib/working-hours.ts.",
    why: "Modelo MLT is measured in working hours, excluding Sundays and public holidays. Without a maintained calendar the achievement rate is incorrect.",
  },
  {
    id: "A-05",
    title: "GB inventory data feed (Modelo)",
    category: "Data Integration",
    project: "Modelo",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Feed real GB (General Build) inventory by frame variant — on-hand quantity, planned build, consumption — so coverage can be evaluated against expected BTO demand.",
    why: "Modelo's 48-hour MLT is only achievable when GB stock plus lens plus charging case are all available at PO receipt. Visibility on GB inventory is the leading indicator.",
  },
  {
    id: "A-06",
    title: "Lens & charging case availability tracking (Modelo)",
    category: "Data Integration",
    project: "Modelo",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Surface lens and charging case on-hand vs. open-PO demand so material shortages that would break the 48h target are flagged before they bite.",
    why: "Even with GB available, missing lenses or charging cases will breach the 48-hour target. These are the next constraints behind GB inventory.",
  },
  {
    id: "A-07",
    title: "Confirm Hypernova VIP MLT target",
    category: "Process & Governance",
    project: "Hypernova",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Confirm with stakeholders the exact MLT commitment for VIP orders. Prototype currently uses 21 days as a placeholder vs. 28 days standard.",
    why: "Drives the at-risk thresholds and achievement-rate calculations on the VIP-filtered Hypernova view.",
  },
  {
    id: "A-08",
    title: "At-risk thresholds and alerting policy",
    category: "Process & Governance",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Codify the thresholds for Watch / Critical / Breached, plus who gets notified at each level and through which channel (email, Slack, ops dashboard).",
    why: "The dashboard currently uses dev-defined thresholds (Hypernova: 5d / 2d; Modelo: 12h / 6h working). These should be set by the operations team and tied to a notification path.",
  },
  {
    id: "A-09",
    title: "Define closed-PO definition and shipped-time source",
    category: "Process & Governance",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Agree on the canonical timestamp used as 'shipped' (Shipment Finish vs. carrier handoff vs. logistics scan). This drives MLT measurement.",
    why: "Different teams may use different ship-time definitions; the chosen one materially affects MLT achievement %.",
  },
  {
    id: "A-10",
    title: "Backfill historical raw data window",
    category: "Tooling & Visibility",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Decide the history window to load (e.g., trailing 16 weeks) and backfill once the raw data feed is live so the weekly trend chart has real history from day one.",
    why: "Weekly MLT achievement trend is only meaningful with several weeks of data behind it.",
  },
  {
    id: "A-11",
    title: "PO drill-down view",
    category: "Tooling & Visibility",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "From the at-risk table, allow click-through to a PO detail page with the full station event timeline, SKU config, qty, target, and predicted ship date.",
    why: "When something is at risk, the next question is always 'why' — drill-down avoids exporting raw data manually.",
  },
  {
    id: "A-12",
    title: "Per-node target timeline (both projects)",
    category: "Process & Governance",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Define a target entry / exit time (or elapsed duration) for every Open PO Status node, for both Hypernova and Modelo. Once raw data flows, the dashboard can compare actual vs. target per node — not just end-to-end MLT.",
    why: "End-to-end MLT alone doesn't tell us which station is the bottleneck. Per-node targets let us pinpoint where slippage starts and where to focus improvement.",
  },
  {
    id: "A-14",
    title: "Risk-level thresholds — formalize per project",
    category: "Process & Governance",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "The Open PO Status table buckets units into On Track / Watch / Critical / Breached. Today the thresholds are mock-up placeholders (Hypernova: ≤2d critical / ≤5d watch; Modelo: ≤6h critical / ≤12h watch of remaining working time). Operations team to confirm or adjust.",
    why: "These thresholds drive the at-risk callouts, the risk badges on the Open card, and the Executive Summary status. They need to match ops's escalation policy or alerts will mismatch reality.",
  },
  {
    id: "A-17",
    title: "Provide main_line_input_ts and packout_ts per unit",
    category: "Data Integration",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "The canonical MLT KPI is measured per unit, from main line input to packout (ready to ship). Raw data should expose two unit-level timestamps: main_line_input_ts (when the unit physically enters the main assembly line) and packout_ts (when packout finishes / ready-to-ship). Today the prototype approximates MLT with PO receivedAt → shippedAt, which over-counts because it includes pre-main-line stages (Lens Purchasing for Hypernova, PO Received intake for Modelo).",
    why: "Without these timestamps, MLT KPI numbers don't match the operational definition and may diverge from ops's own reporting. P90 MLT and Achievement Rate both depend on this measurement window.",
  },
  {
    id: "A-16",
    title: "Confirm Hypernova physical flow order",
    category: "Process & Governance",
    project: "Hypernova",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "The screenshot column order (PO received → Packing → Main Assembly → IQC → Lens Purchasing → Ready for Shipment → Testing → MDA) is display order, not physical flow. Risk computation uses HYPERNOVA_FLOW_ORDER in lib/types.ts to sum target/historic LT 'from current station to ship' (currently a best guess: PO received → Lens Purchasing → IQC → MDA → Main Assembly → Testing → Packing → Ready for Shipment). Confirm with the factory and adjust.",
    why: "Risk bands compare remaining time against the sum of target/historic LT from each unit's current station onwards. If the flow order is wrong, that sum is wrong and units get bucketed into the wrong risk level.",
  },
  {
    id: "A-15",
    title: "Historic lead time per node (per project)",
    category: "Data Integration",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Produce the historic lead time (median or P50) for every node in the Open PO Status flow. Hypernova in calendar days, Modelo in working hours. Today these are placeholder constants in lib/types.ts (HYPERNOVA_HISTORIC_LT_DAYS / MODELO_HISTORIC_LT_HOURS).",
    why: "Used as the reference number in the at-risk drill-down ('Historic LT' column) and in the Historic Lead Time per Node table. Lets a reader compare a unit's remaining time against the typical time at the current station to judge whether recovery is realistic.",
  },
  {
    id: "A-13",
    title: "Unit-level tracking in raw data",
    category: "Data Integration",
    project: "Both",
    status: "Open",
    owner: "TBD",
    due: "TBD",
    detail:
      "Raw data must track each unit (not just each PO) — same PO can have qty=N units sitting at N different stations at the same time. Minimum schema: unit_id, po_number, current_station, station_entry_ts.",
    why: "The Open PO Status table counts units, not POs, because units of one PO move through stations independently. PO-level state would mask reality on the floor.",
  },
];
