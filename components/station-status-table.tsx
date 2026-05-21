"use client";

import { Fragment, useState } from "react";
import { Risk, StationStatusRow, UnitDetail } from "@/lib/analytics";
import { Project } from "@/lib/types";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { cn, formatDateShort } from "@/lib/utils";

const riskLabel: Record<Risk, string> = {
  ok: "On track",
  watch: "Watch",
  critical: "Critical",
  breached: "Breached",
};

export function StationStatusTable({
  rows,
  project,
}: {
  rows: StationStatusRow[];
  project: Project;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const totals = rows.reduce(
    (acc, r) => {
      acc.total += r.total;
      acc.onTrack += r.onTrack;
      acc.atRisk += r.atRisk;
      acc.targetLt += r.leadTime?.target ?? 0;
      acc.historicLt += r.leadTime?.historic ?? 0;
      return acc;
    },
    { total: 0, onTrack: 0, atRisk: 0, targetLt: 0, historicLt: 0 }
  );
  const ltUnit = rows.find((r) => r.leadTime)?.leadTime?.unit ?? "d";

  return (
    <Card id="open-po-status" className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          Open PO Status — Units by Station
        </CardTitle>
        <CardDescription>
          Each row is a node from the {project === "hypernova" ? "Hypernova" : "Modelo"} flow.
          Units (not POs) are counted because a single PO may have units sitting
          at multiple stations. Click an At-risk number to see the underlying
          SKUs.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50/60 text-left text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40">
              <tr>
                <th className="px-5 py-2">Station</th>
                <th className="px-3 py-2 text-right">Units</th>
                <th className="px-3 py-2 text-right">On-track</th>
                <th className="px-3 py-2 text-right">Target LT</th>
                <th className="px-3 py-2 text-right">Historic LT</th>
                <th className="px-5 py-2 text-right">At-risk</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isOpen = expanded === row.station;
                const hasRisk = row.atRisk > 0;
                return (
                  <Fragment key={row.station}>
                    <tr
                      className={cn(
                        "border-b border-neutral-100 dark:border-neutral-800",
                        isOpen && "bg-neutral-50/70 dark:bg-neutral-900/50"
                      )}
                    >
                      <td className="px-5 py-2.5 font-medium">{row.station}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {row.total}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        {row.onTrack}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {row.leadTime ? (
                          <>
                            {formatLt(row.leadTime.target)}
                            <span className="ml-0.5 text-xs text-neutral-500">
                              {row.leadTime.unit}
                            </span>
                          </>
                        ) : (
                          <span className="text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {row.leadTime ? (
                          <>
                            {formatLt(row.leadTime.historic)}
                            <span className="ml-0.5 text-xs text-neutral-500">
                              {row.leadTime.unit}
                            </span>
                          </>
                        ) : (
                          <span className="text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums">
                        {hasRisk ? (
                          <button
                            onClick={() =>
                              setExpanded(isOpen ? null : row.station)
                            }
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold transition-colors",
                              "text-orange-700 hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-orange-500/15"
                            )}
                            aria-expanded={isOpen}
                            aria-controls={`details-${row.station}`}
                          >
                            <span>{row.atRisk}</span>
                            <Chevron open={isOpen} />
                          </button>
                        ) : (
                          <span className="text-neutral-400">0</span>
                        )}
                      </td>
                    </tr>
                    {isOpen && hasRisk && (
                      <tr id={`details-${row.station}`}>
                        <td
                          colSpan={6}
                          className="border-b border-neutral-100 bg-neutral-50/40 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/30"
                        >
                          <AtRiskUnitList units={row.atRiskUnits} project={project} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
            <tfoot className="border-t border-neutral-200 dark:border-neutral-800">
              <tr className="text-sm font-semibold">
                <td className="px-5 py-2.5">Total</td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {totals.total}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                  {totals.onTrack}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {formatLt(totals.targetLt)}
                  <span className="ml-0.5 text-xs font-normal text-neutral-500">
                    {ltUnit}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {formatLt(totals.historicLt)}
                  <span className="ml-0.5 text-xs font-normal text-neutral-500">
                    {ltUnit}
                  </span>
                </td>
                <td className="px-5 py-2.5 text-right tabular-nums text-orange-700 dark:text-orange-300">
                  {totals.atRisk}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function AtRiskUnitList({
  units,
  project,
}: {
  units: UnitDetail[];
  project: Project;
}) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">
        {units.length} at-risk unit{units.length === 1 ? "" : "s"}
      </div>
      <table className="w-full border-collapse text-xs">
        <thead className="text-neutral-500">
          <tr className="text-left">
            <th className="py-1.5 pr-3">Unit</th>
            <th className="py-1.5 pr-3">PO</th>
            <th className="py-1.5 pr-3">SKU</th>
            <th className="py-1.5 pr-3">Frame</th>
            <th className="py-1.5 pr-3">Lens</th>
            {project === "hypernova" && (
              <th className="py-1.5 pr-3">VIP</th>
            )}
            <th className="py-1.5 pr-3">Received</th>
            <th className="py-1.5 pr-3">Target</th>
            <th className="py-1.5 pr-3">Remaining</th>
            <th className="py-1.5 pr-3">Risk</th>
          </tr>
        </thead>
        <tbody>
          {units.map((u) => (
            <tr
              key={u.unitId}
              className="border-t border-neutral-200/70 dark:border-neutral-800/70"
            >
              <td className="py-1.5 pr-3 font-mono">{u.unitId}</td>
              <td className="py-1.5 pr-3 font-mono">{u.poNumber}</td>
              <td className="py-1.5 pr-3 font-mono">{u.sku}</td>
              <td className="py-1.5 pr-3">
                {u.frameShape} · {u.frameColor}
              </td>
              <td className="py-1.5 pr-3">{u.lensColor}</td>
              {project === "hypernova" && (
                <td className="py-1.5 pr-3">
                  {u.vip ? <Badge variant="vip">VIP</Badge> : ""}
                </td>
              )}
              <td className="py-1.5 pr-3">{formatDateShort(u.receivedAt)}</td>
              <td className="py-1.5 pr-3">{formatDateShort(u.targetShipBy)}</td>
              <td className="py-1.5 pr-3">{u.remaining}</td>
              <td className="py-1.5 pr-3">
                <Badge variant={u.risk}>{riskLabel[u.risk]}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatLt(value: number): string {
  // Drop trailing .0 for whole-number values; keep one decimal otherwise.
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      className={cn("transition-transform", open && "rotate-180")}
    >
      <path
        d="M2.5 4.5L6 8L9.5 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
