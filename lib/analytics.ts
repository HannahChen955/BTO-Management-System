import { NOW } from "./mock-data";
import {
  HYPERNOVA_FLOW_ORDER,
  HYPERNOVA_HISTORIC_LT_DAYS,
  HYPERNOVA_TARGET_LT_DAYS,
  MODELO_FLOW_ORDER,
  MODELO_HISTORIC_LT_HOURS,
  MODELO_TARGET_LT_HOURS,
  Project,
  PurchaseOrder,
  Station,
  StationLeadTime,
  leadTimeFor,
} from "./types";
import {
  calendarDaysBetween,
  workingHoursBetween,
} from "./working-hours";

export interface KpiSummary {
  totalReceived: number;
  open: number; // open POs
  openUnits: number; // sum of units across open POs (aligns with Open PO Status table total)
  closed: number;
  riskBreakdown: { breached: number; critical: number; watch: number }; // unit counts
  vipOpen?: number;
  // MLT KPIs are reported on a per-completed-week, per-unit basis (matches
  // ops definition: P90 MLT and units-met-target / units-produced for the
  // most recently completed week).
  mlt: {
    lastWeekLabel: string | null; // e.g. "May 10" — null if no shipments in window
    lastWeekP90: number; // P90 MLT for units shipped in the last completed week
    lastWeekAchievementRate: number; // unitsOnTime / unitsProduced (last week)
    lastWeekUnitsProduced: number;
    lastWeekUnitsOnTime: number;
    prevWeekP90: number | null;
    prevWeekAchievementRate: number | null;
    target: number; // 28 (days) for Hypernova, 48 (working hrs) for Modelo
    unit: "days" | "working hrs";
  };
}

function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = p * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (rank - lo);
}

export interface LensTrackerRow {
  sku: string;
  openPOs: number;
  lensOrdered: number;
  lensReceived: number;
  lensOverdue: number; // expected past but not received
  overduePOs: { poNumber: string; daysOverdue: number; vip: boolean }[];
}

export function lensTrackerBySku(
  hypernovaPos: PurchaseOrder[]
): LensTrackerRow[] {
  const map = new Map<string, LensTrackerRow>();
  for (const po of hypernovaPos) {
    if (po.shippedAt) continue; // open POs only
    if (!po.lens) continue;
    const key = po.config.sku;
    let row = map.get(key);
    if (!row) {
      row = {
        sku: key,
        openPOs: 0,
        lensOrdered: 0,
        lensReceived: 0,
        lensOverdue: 0,
        overduePOs: [],
      };
      map.set(key, row);
    }
    row.openPOs += 1;
    if (po.lens.orderedAt) row.lensOrdered += 1;
    if (po.lens.receivedAt) row.lensReceived += 1;
    const expectedMs = new Date(po.lens.expectedBy).getTime();
    if (!po.lens.receivedAt && expectedMs < NOW.getTime()) {
      row.lensOverdue += 1;
      row.overduePOs.push({
        poNumber: po.poNumber,
        daysOverdue: (NOW.getTime() - expectedMs) / 86_400_000,
        vip: po.vip,
      });
    }
  }
  const rows = Array.from(map.values());
  rows.sort((a, b) => {
    if (b.lensOverdue !== a.lensOverdue) return b.lensOverdue - a.lensOverdue;
    return b.openPOs - a.openPOs;
  });
  for (const r of rows) {
    r.overduePOs.sort((a, b) => b.daysOverdue - a.daysOverdue);
  }
  return rows;
}

function actualMlt(po: PurchaseOrder, project: Project): number {
  if (!po.shippedAt) return 0;
  const start = new Date(po.receivedAt);
  const end = new Date(po.shippedAt);
  return project === "hypernova"
    ? calendarDaysBetween(start, end)
    : workingHoursBetween(start, end);
}

export function computeKpis(
  pos: PurchaseOrder[],
  project: Project,
  weekly: WeeklyAchievement[],
  mltTarget?: number
): KpiSummary {
  const total = pos.length;
  const closed = pos.filter((p) => p.shippedAt);
  const open = pos.filter((p) => !p.shippedAt);

  // Risk breakdown — per-unit so it lines up with the Open PO Status table.
  // Each unit's risk depends on its current station (because "required
  // downstream historic LT" varies by station). Each unit is counted at
  // exactly one station, so no double counting.
  const riskBreakdown = { breached: 0, critical: 0, watch: 0 };
  let openUnits = 0;
  for (const po of open) {
    openUnits += po.units.length;
    for (const unitStation of po.units) {
      const r = unitRiskLevel(po, project, unitStation);
      if (r === "breached") riskBreakdown.breached += 1;
      else if (r === "critical") riskBreakdown.critical += 1;
      else if (r === "watch") riskBreakdown.watch += 1;
    }
  }

  // MLT KPIs — use the most recently completed week with units produced.
  const weeksWithData = weekly.filter((w) => w.unitsProduced > 0);
  const lastWk = weeksWithData[weeksWithData.length - 1];
  const prevWk = weeksWithData[weeksWithData.length - 2];
  const mltUnit: "days" | "working hrs" =
    project === "hypernova" ? "days" : "working hrs";
  const effectiveTarget =
    mltTarget ?? (project === "hypernova" ? 28 : 48);

  const summary: KpiSummary = {
    totalReceived: total,
    open: open.length,
    openUnits,
    closed: closed.length,
    riskBreakdown,
    mlt: {
      lastWeekLabel: lastWk?.label ?? null,
      lastWeekP90: lastWk?.p90Mlt ?? 0,
      lastWeekAchievementRate: lastWk?.rate ?? 0,
      lastWeekUnitsProduced: lastWk?.unitsProduced ?? 0,
      lastWeekUnitsOnTime: lastWk?.unitsOnTime ?? 0,
      prevWeekP90: prevWk?.p90Mlt ?? null,
      prevWeekAchievementRate: prevWk?.rate ?? null,
      target: effectiveTarget,
      unit: mltUnit,
    },
  };
  if (project === "hypernova") {
    summary.vipOpen = open.filter((p) => p.vip).length;
  }
  return summary;
}

export function isOnTime(
  po: PurchaseOrder,
  project: Project,
  mltTarget?: number
): boolean {
  if (!po.shippedAt) return false;
  const received = new Date(po.receivedAt);
  const shipped = new Date(po.shippedAt);
  if (project === "hypernova") {
    // When a target is supplied (e.g. via VIP filter), apply it uniformly to
    // every PO in the view. Otherwise fall back to per-PO target (21 VIP / 28).
    const target = mltTarget ?? (po.vip ? 21 : 28);
    return calendarDaysBetween(received, shipped) <= target;
  }
  return workingHoursBetween(received, shipped) <= (mltTarget ?? 48);
}

export interface WeeklyAchievement {
  weekStart: string; // ISO yyyy-mm-dd
  label: string;
  unitsProduced: number; // total units shipped this week (qty-weighted)
  unitsOnTime: number; // units whose PO MLT ≤ target
  rate: number; // unitsOnTime / unitsProduced, 0..1
  p90Mlt: number; // P90 MLT across units shipped this week (0 when no shipments)
}

export function weeklyAchievement(
  pos: PurchaseOrder[],
  project: Project,
  weeks = 12,
  mltTarget?: number
): WeeklyAchievement[] {
  interface Bucket {
    unitsProduced: number;
    unitsOnTime: number;
    mlts: number[]; // per-unit MLT values (one entry per shipped unit)
  }
  const buckets = new Map<string, Bucket>();
  const endRef = new Date(NOW);
  endRef.setUTCHours(0, 0, 0, 0);
  const weekStarts: Date[] = [];
  for (let i = 0; i < weeks; i++) {
    const d = new Date(endRef);
    d.setUTCDate(d.getUTCDate() - d.getUTCDay() - 7 * i);
    weekStarts.push(d);
  }
  weekStarts.reverse();
  for (const ws of weekStarts) {
    buckets.set(ws.toISOString().slice(0, 10), {
      unitsProduced: 0,
      unitsOnTime: 0,
      mlts: [],
    });
  }
  for (const po of pos) {
    if (!po.shippedAt) continue;
    const shipped = new Date(po.shippedAt);
    const weekStart = new Date(shipped);
    weekStart.setUTCHours(0, 0, 0, 0);
    weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay());
    const key = weekStart.toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const onTime = isOnTime(po, project, mltTarget);
    const mlt = actualMlt(po, project);
    // Count per unit (all units of a PO share the same ship/MLT).
    for (let i = 0; i < po.qty; i++) {
      bucket.unitsProduced += 1;
      if (onTime) bucket.unitsOnTime += 1;
      bucket.mlts.push(mlt);
    }
  }
  return weekStarts.map((ws) => {
    const key = ws.toISOString().slice(0, 10);
    const b = buckets.get(key)!;
    return {
      weekStart: key,
      label: ws.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
      }),
      unitsProduced: b.unitsProduced,
      unitsOnTime: b.unitsOnTime,
      rate: b.unitsProduced ? b.unitsOnTime / b.unitsProduced : 0,
      p90Mlt: percentile(b.mlts, 0.9),
    };
  });
}

export interface UnitDetail {
  unitId: string;
  poNumber: string;
  vip: boolean;
  sku: string;
  frameShape: string;
  frameColor: string;
  lensColor: string;
  receivedAt: string;
  targetShipBy: string;
  remaining: string;
  risk: Risk;
}

export interface StationStatusRow {
  station: Station;
  total: number;
  onTrack: number;
  atRisk: number;
  atRiskUnits: UnitDetail[];
  leadTime: StationLeadTime | null;
}

export function openStationStatus(
  pos: PurchaseOrder[],
  project: Project,
  stations: readonly Station[]
): StationStatusRow[] {
  const openPos = pos.filter((p) => !p.shippedAt);
  return stations.map((station) => {
    let total = 0;
    let onTrack = 0;
    const atRiskUnits: UnitDetail[] = [];
    for (const po of openPos) {
      po.units.forEach((unitStation, idx) => {
        if (unitStation !== station) return;
        const risk = unitRiskLevel(po, project, unitStation);
        total += 1;
        if (risk === "ok") {
          onTrack += 1;
        } else {
          atRiskUnits.push({
            unitId: `${po.poNumber}-U${String(idx + 1).padStart(2, "0")}`,
            poNumber: po.poNumber,
            vip: po.vip,
            sku: po.config.sku,
            frameShape: po.config.frameShape,
            frameColor: po.config.frameColor,
            lensColor: po.config.lensColor,
            receivedAt: po.receivedAt,
            targetShipBy: po.targetShipBy,
            remaining: remainingForDisplay(po, project),
            risk,
          });
        }
      });
    }
    // Sort at-risk units worst-first.
    const sev: Record<Risk, number> = {
      breached: 0,
      critical: 1,
      watch: 2,
      ok: 3,
    };
    atRiskUnits.sort((a, b) => {
      if (sev[a.risk] !== sev[b.risk]) return sev[a.risk] - sev[b.risk];
      return (
        new Date(a.targetShipBy).getTime() -
        new Date(b.targetShipBy).getTime()
      );
    });
    return {
      station,
      total,
      onTrack,
      atRisk: total - onTrack,
      atRiskUnits,
      leadTime: leadTimeFor(station),
    };
  });
}

export type Risk = "ok" | "watch" | "critical" | "breached";

// Sum of LT from a unit's current station through the end of the flow.
// Includes the current station because we don't track how much of it is
// already complete (conservative estimate).
export function requiredDownstreamLT(
  currentStation: Station,
  project: Project
): { target: number; historic: number } {
  const flowOrder =
    project === "hypernova" ? HYPERNOVA_FLOW_ORDER : MODELO_FLOW_ORDER;
  const targetMap =
    project === "hypernova"
      ? HYPERNOVA_TARGET_LT_DAYS
      : MODELO_TARGET_LT_HOURS;
  const historicMap =
    project === "hypernova"
      ? HYPERNOVA_HISTORIC_LT_DAYS
      : MODELO_HISTORIC_LT_HOURS;
  const idx = (flowOrder as readonly Station[]).indexOf(currentStation);
  if (idx === -1) return { target: 0, historic: 0 };
  let target = 0;
  let historic = 0;
  for (let i = idx; i < flowOrder.length; i++) {
    target += (targetMap as Record<string, number>)[flowOrder[i]];
    historic += (historicMap as Record<string, number>)[flowOrder[i]];
  }
  return { target, historic };
}

// Risk for a single unit. Target downstream LT is the "On Track" boundary;
// historic downstream LT is the "Critical" boundary. Same PO can have units
// at different stations and therefore at different risk levels.
export function unitRiskLevel(
  po: PurchaseOrder,
  project: Project,
  currentStation: Station
): Risk {
  if (currentStation === "Shipped" || po.shippedAt) return "ok";
  const target = new Date(po.targetShipBy).getTime();
  const now = NOW.getTime();
  if (now >= target) return "breached";

  const { target: reqTarget, historic: reqHistoric } = requiredDownstreamLT(
    currentStation,
    project
  );
  if (reqTarget <= 0) return "ok";

  const remaining =
    project === "hypernova"
      ? (target - now) / 86_400_000
      : workingHoursBetween(new Date(NOW), new Date(target));

  if (remaining >= reqTarget) return "ok";
  if (remaining >= reqHistoric) return "watch";
  return "critical";
}

export function remainingForDisplay(
  po: PurchaseOrder,
  project: Project
): string {
  if (po.shippedAt) return "—";
  const target = new Date(po.targetShipBy);
  if (project === "hypernova") {
    const days = (target.getTime() - NOW.getTime()) / 86_400_000;
    if (days < 0) return `${Math.abs(days).toFixed(1)}d overdue`;
    return `${days.toFixed(1)}d left`;
  }
  if (target.getTime() < NOW.getTime()) {
    const overdue = workingHoursBetween(target, new Date(NOW));
    return `${overdue.toFixed(1)}h overdue`;
  }
  const remaining = workingHoursBetween(new Date(NOW), target);
  return `${remaining.toFixed(1)}h left`;
}

