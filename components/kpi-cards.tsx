"use client";

import { KpiSummary } from "@/lib/analytics";
import { Project } from "@/lib/types";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

function achievementVariant(rate: number): "ok" | "watch" | "critical" {
  if (rate >= 0.9) return "ok";
  if (rate >= 0.75) return "watch";
  return "critical";
}

function p90Variant(p90: number, target: number): "ok" | "watch" | "critical" {
  if (p90 === 0) return "ok"; // no data
  if (p90 <= target) return "ok";
  if (p90 <= target * 1.15) return "watch";
  return "critical";
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 dark:text-neutral-400">
      {children}
    </div>
  );
}

function formatNum(value: number, digits = 1) {
  return Number.isInteger(value) ? String(value) : value.toFixed(digits);
}

export function KpiCards({
  summary,
  project,
}: {
  summary: KpiSummary;
  project: Project;
}) {
  const goalRate = 0.9;
  const { mlt } = summary;
  const wkLabel = mlt.lastWeekLabel ?? "—";
  const hasData = mlt.lastWeekUnitsProduced > 0;
  const p90DeltaVsTarget = mlt.lastWeekP90 - mlt.target;
  const rateDeltaPP =
    mlt.prevWeekAchievementRate != null
      ? (mlt.lastWeekAchievementRate - mlt.prevWeekAchievementRate) * 100
      : null;
  const p90DeltaPrev =
    mlt.prevWeekP90 != null ? mlt.lastWeekP90 - mlt.prevWeekP90 : null;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      <Card>
        <CardContent className="space-y-1 pt-5">
          <Label>Total Received</Label>
          <div className="text-4xl font-semibold tracking-tight tabular-nums">
            {formatNumber(summary.totalReceived)}
          </div>
          <div className="text-xs text-neutral-500">All POs in window</div>
        </CardContent>
      </Card>

      <a
        href="#open-po-status"
        className="group block focus:outline-none"
        aria-label="Jump to Open PO Status section"
      >
        <Card
          className={cn(
            "h-full cursor-pointer transition-shadow",
            "group-hover:shadow-md group-hover:ring-1 group-hover:ring-sky-400 dark:group-hover:ring-sky-500/50",
            "group-focus-visible:ring-2 group-focus-visible:ring-sky-500"
          )}
        >
          <CardContent className="space-y-1 pt-5">
            <div className="flex items-center justify-between">
              <Label>Open</Label>
              <span className="text-[11px] font-medium text-sky-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-sky-400">
                Details →
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatNumber(summary.openUnits)}
              </div>
              <div className="text-xs text-neutral-500">
                units · {formatNumber(summary.open)} POs
                {project === "hypernova" && summary.vipOpen != null && (
                  <> · {summary.vipOpen} VIP</>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {summary.riskBreakdown.breached > 0 && (
                <Badge variant="breached">
                  {summary.riskBreakdown.breached} breached
                </Badge>
              )}
              {summary.riskBreakdown.critical > 0 && (
                <Badge variant="critical">
                  {summary.riskBreakdown.critical} critical
                </Badge>
              )}
              {summary.riskBreakdown.watch > 0 && (
                <Badge variant="watch">
                  {summary.riskBreakdown.watch} watch
                </Badge>
              )}
              {summary.riskBreakdown.breached === 0 &&
                summary.riskBreakdown.critical === 0 &&
                summary.riskBreakdown.watch === 0 && (
                  <Badge variant="ok">all on track</Badge>
                )}
            </div>
          </CardContent>
        </Card>
      </a>

      <Card>
        <CardContent className="space-y-1 pt-5">
          <Label>Closed (Shipped)</Label>
          <div className="text-4xl font-semibold tracking-tight tabular-nums">
            {formatNumber(summary.closed)}
          </div>
          <div className="text-xs text-neutral-500">Historical fulfilled</div>
        </CardContent>
      </Card>

      {/* KPI 1: MLT P90 — last completed week */}
      <Card>
        <CardContent className="space-y-1 pt-5">
          <div className="flex items-baseline justify-between">
            <Label>MLT P90 · Last Wk</Label>
            <span className="text-[10px] text-neutral-500">{wkLabel}</span>
          </div>
          {hasData ? (
            <>
              <div className="flex items-baseline gap-2">
                <div className="text-4xl font-semibold tracking-tight tabular-nums">
                  {formatNum(mlt.lastWeekP90)}
                </div>
                <span className="text-sm text-neutral-500">{mlt.unit}</span>
                <Badge
                  variant={p90Variant(mlt.lastWeekP90, mlt.target)}
                  className="ml-auto"
                >
                  {p90DeltaVsTarget <= 0 ? "≤ target" : "over target"}
                </Badge>
              </div>
              <div className="text-xs text-neutral-500">
                Target {mlt.target} {mlt.unit}
                {p90DeltaPrev != null && (
                  <>
                    {" · "}
                    {p90DeltaPrev >= 0 ? "↑" : "↓"} {formatNum(Math.abs(p90DeltaPrev))} {mlt.unit} vs prev
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="pt-1 text-sm text-neutral-500">No shipments</div>
          )}
        </CardContent>
      </Card>

      {/* KPI 2: Achievement rate — last completed week */}
      <Card>
        <CardContent className="space-y-1 pt-5">
          <div className="flex items-baseline justify-between">
            <Label>Achievement · Last Wk</Label>
            <span className="text-[10px] text-neutral-500">{wkLabel}</span>
          </div>
          {hasData ? (
            <>
              <div className="flex items-baseline gap-2">
                <div className="text-4xl font-semibold tracking-tight tabular-nums">
                  {formatPercent(mlt.lastWeekAchievementRate)}
                </div>
                <Badge
                  variant={achievementVariant(mlt.lastWeekAchievementRate)}
                  className="ml-auto"
                >
                  Goal {formatPercent(goalRate, 0)}
                </Badge>
              </div>
              <div className="text-xs text-neutral-500">
                {formatNumber(mlt.lastWeekUnitsOnTime)} /{" "}
                {formatNumber(mlt.lastWeekUnitsProduced)} units met target
                {rateDeltaPP != null && Math.abs(rateDeltaPP) >= 0.1 && (
                  <>
                    {" · "}
                    {rateDeltaPP >= 0 ? "↑" : "↓"} {Math.abs(rateDeltaPP).toFixed(1)}pp vs prev
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="pt-1 text-sm text-neutral-500">No shipments</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
