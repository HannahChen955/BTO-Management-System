import { NOW } from "./mock-data";
import { Project, PurchaseOrder, Station } from "./types";
import {
  calendarDaysBetween,
  workingHoursBetween,
} from "./working-hours";

export interface KpiSummary {
  totalReceived: number;
  open: number;
  closed: number;
  achievementRate: number; // among closed POs
  vipOpen?: number;
  vipAchievementRate?: number;
}

export function computeKpis(
  pos: PurchaseOrder[],
  project: Project
): KpiSummary {
  const total = pos.length;
  const closed = pos.filter((p) => p.shippedAt);
  const open = pos.filter((p) => !p.shippedAt);
  const hit = closed.filter((p) => isOnTime(p, project)).length;
  const achievementRate = closed.length ? hit / closed.length : 0;
  const summary: KpiSummary = {
    totalReceived: total,
    open: open.length,
    closed: closed.length,
    achievementRate,
  };
  if (project === "hypernova") {
    const vipClosed = closed.filter((p) => p.vip);
    const vipHit = vipClosed.filter((p) => isOnTime(p, project)).length;
    summary.vipOpen = open.filter((p) => p.vip).length;
    summary.vipAchievementRate = vipClosed.length
      ? vipHit / vipClosed.length
      : 0;
  }
  return summary;
}

export function isOnTime(po: PurchaseOrder, project: Project): boolean {
  if (!po.shippedAt) return false;
  const received = new Date(po.receivedAt);
  const shipped = new Date(po.shippedAt);
  if (project === "hypernova") {
    const target = po.vip ? 21 : 28;
    return calendarDaysBetween(received, shipped) <= target;
  }
  return workingHoursBetween(received, shipped) <= 48;
}

export interface WeeklyAchievement {
  weekStart: string; // ISO yyyy-mm-dd
  label: string;
  shipped: number;
  onTime: number;
  rate: number; // 0..1
}

export function weeklyAchievement(
  pos: PurchaseOrder[],
  project: Project,
  weeks = 12
): WeeklyAchievement[] {
  const buckets = new Map<string, { shipped: number; onTime: number }>();
  // Anchor weeks on Sunday for consistency with the "skip Sunday" rule.
  const endRef = new Date(NOW);
  endRef.setUTCHours(0, 0, 0, 0);
  // Build week list backwards.
  const weekStarts: Date[] = [];
  for (let i = 0; i < weeks; i++) {
    const d = new Date(endRef);
    d.setUTCDate(d.getUTCDate() - d.getUTCDay() - 7 * i);
    weekStarts.push(d);
  }
  weekStarts.reverse();
  for (const ws of weekStarts) {
    buckets.set(ws.toISOString().slice(0, 10), { shipped: 0, onTime: 0 });
  }
  for (const po of pos) {
    if (!po.shippedAt) continue;
    const shipped = new Date(po.shippedAt);
    const weekStart = new Date(shipped);
    weekStart.setUTCHours(0, 0, 0, 0);
    weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay());
    const key = weekStart.toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue; // out of window
    bucket.shipped += 1;
    if (isOnTime(po, project)) bucket.onTime += 1;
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
      shipped: b.shipped,
      onTime: b.onTime,
      rate: b.shipped ? b.onTime / b.shipped : 0,
    };
  });
}

export interface StationDistribution {
  station: Station;
  total: number;
  atRisk: number;
}

export function openByStation(
  pos: PurchaseOrder[],
  project: Project,
  stations: readonly Station[]
): StationDistribution[] {
  const open = pos.filter((p) => !p.shippedAt);
  return stations.map((station) => {
    const inStation = open.filter((p) => p.currentStation === station);
    const atRisk = inStation.filter((p) => riskLevel(p, project) !== "ok");
    return {
      station,
      total: inStation.length,
      atRisk: atRisk.length,
    };
  });
}

export type Risk = "ok" | "watch" | "critical" | "breached";

export function riskLevel(po: PurchaseOrder, project: Project): Risk {
  if (po.shippedAt) return "ok";
  const target = new Date(po.targetShipBy).getTime();
  const now = NOW.getTime();
  if (now > target) return "breached";
  if (project === "hypernova") {
    const remainingDays = (target - now) / 86_400_000;
    if (remainingDays <= 2) return "critical";
    if (remainingDays <= 5) return "watch";
    return "ok";
  }
  // Modelo — track remaining working hours.
  const remaining = workingHoursBetween(new Date(NOW), new Date(target));
  if (remaining <= 6) return "critical";
  if (remaining <= 12) return "watch";
  return "ok";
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

export function atRiskOpenPOs(pos: PurchaseOrder[], project: Project) {
  return pos
    .filter((p) => !p.shippedAt)
    .map((p) => ({ po: p, risk: riskLevel(p, project) }))
    .filter((r) => r.risk !== "ok")
    .sort((a, b) => {
      const order: Record<Risk, number> = {
        breached: 0,
        critical: 1,
        watch: 2,
        ok: 3,
      };
      if (order[a.risk] !== order[b.risk])
        return order[a.risk] - order[b.risk];
      return (
        new Date(a.po.targetShipBy).getTime() -
        new Date(b.po.targetShipBy).getTime()
      );
    });
}
