"use client";

import { useMemo, useState } from "react";
import {
  computeKpis,
  lensTrackerBySku,
  openStationStatus,
  weeklyAchievement,
} from "@/lib/analytics";
import {
  HYPERNOVA_STATIONS,
  MODELO_STATIONS,
  Project,
  PurchaseOrder,
  GbInventoryRow,
} from "@/lib/types";
import { KpiCards } from "./kpi-cards";
import { MltTrend } from "./mlt-trend";
import { MltP90Trend } from "./mlt-p90-trend";
import { StationStatusTable } from "./station-status-table";
import { GbInventoryPanel } from "./gb-inventory";
import { LensTracker } from "./lens-tracker";
import { RiskLegend } from "./risk-legend";
import { SectionHeader } from "./section-header";
import { cn } from "@/lib/utils";

type VipFilter = "all" | "vip" | "non-vip";

export function ProjectView({
  project,
  pos,
  gbInventory,
}: {
  project: Project;
  pos: PurchaseOrder[];
  gbInventory?: GbInventoryRow[];
}) {
  const [vip, setVip] = useState<VipFilter>("all");

  const filteredPos = useMemo(() => {
    if (project !== "hypernova" || vip === "all") return pos;
    return pos.filter((p) => (vip === "vip" ? p.vip : !p.vip));
  }, [project, vip, pos]);

  const stations =
    project === "hypernova" ? HYPERNOVA_STATIONS : MODELO_STATIONS;
  // Hypernova VIP filter tightens the target to 21 days; All / Non-VIP keep 28.
  const mltTarget =
    project === "hypernova" ? (vip === "vip" ? 21 : 28) : 48;
  const weekly = useMemo(
    () => weeklyAchievement(filteredPos, project, 12, mltTarget),
    [filteredPos, project, mltTarget]
  );
  const kpis = useMemo(
    () => computeKpis(filteredPos, project, weekly, mltTarget),
    [filteredPos, project, weekly, mltTarget]
  );
  const stationRows = useMemo(
    () => openStationStatus(filteredPos, project, stations),
    [filteredPos, project, stations]
  );
  const lensRows = useMemo(
    () => (project === "hypernova" ? lensTrackerBySku(filteredPos) : []),
    [filteredPos, project]
  );
  return (
    <div className="space-y-4">
      {project === "hypernova" && (
        <VipFilterBar value={vip} onChange={setVip} />
      )}

      <SectionHeader>Performance</SectionHeader>
      <KpiCards summary={kpis} project={project} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MltTrend data={weekly} project={project} mltTarget={mltTarget} />
        <MltP90Trend data={weekly} project={project} mltTarget={mltTarget} />
      </div>

      <SectionHeader className="pt-4">Open Orders</SectionHeader>
      <RiskLegend project={project} />
      <StationStatusTable rows={stationRows} project={project} />

      <SectionHeader className="pt-4">Supply & Fulfillment</SectionHeader>
      {project === "hypernova" && <LensTracker rows={lensRows} />}
      {project === "modelo" && gbInventory && (
        <GbInventoryPanel rows={gbInventory} />
      )}
    </div>
  );
}

function VipFilterBar({
  value,
  onChange,
}: {
  value: VipFilter;
  onChange: (v: VipFilter) => void;
}) {
  const options: { label: string; value: VipFilter }[] = [
    { label: "All Orders", value: "all" },
    { label: "VIP Only", value: "vip" },
    { label: "Non-VIP", value: "non-vip" },
  ];
  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/50 px-4 py-2.5 text-sm dark:border-amber-500/20 dark:bg-amber-500/5">
      <div className="text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-300">
        VIP Filter
      </div>
      <div className="flex gap-1">
        {options.map((o) => (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              value === o.value
                ? "bg-amber-500 text-white"
                : "text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-500/15"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="ml-auto text-xs text-amber-700/80 dark:text-amber-300/80">
        VIP target: 21 days (vs. 28 days standard)
      </div>
    </div>
  );
}
