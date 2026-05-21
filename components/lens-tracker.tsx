"use client";

import { Fragment, useState } from "react";
import { LensTrackerRow } from "@/lib/analytics";
import { HYPERNOVA_LENS_TARGET_DAYS } from "@/lib/types";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { cn } from "@/lib/utils";

export function LensTracker({ rows }: { rows: LensTrackerRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const totals = rows.reduce(
    (acc, r) => {
      acc.openPOs += r.openPOs;
      acc.ordered += r.lensOrdered;
      acc.received += r.lensReceived;
      acc.overdue += r.lensOverdue;
      return acc;
    },
    { openPOs: 0, ordered: 0, received: 0, overdue: 0 }
  );

  // Active = something to act on: overdue lens OR not all lenses ordered yet
  // OR lenses ordered but not yet received.
  const allWithOpenPO = rows.filter((r) => r.openPOs > 0);
  const activeRows = allWithOpenPO.filter(
    (r) =>
      r.lensOverdue > 0 ||
      r.lensOrdered < r.openPOs ||
      r.lensReceived < r.lensOrdered
  );
  const visible = showAll ? allWithOpenPO : activeRows;
  const hiddenCount = allWithOpenPO.length - activeRows.length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
              Lens Tracker (Hypernova) — by SKU
            </CardTitle>
            <CardDescription className="mt-1">
              Hypernova lenses are custom (prescription) — ordered after PO
              receipt with a target lead time of {HYPERNOVA_LENS_TARGET_DAYS}{" "}
              days. The Overdue column flags lens orders that should have
              arrived but haven&apos;t. Click an Overdue number to see which
              POs.
            </CardDescription>
          </div>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="shrink-0 rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              {showAll
                ? `Hide ${hiddenCount} fully-completed SKU${hiddenCount === 1 ? "" : "s"}`
                : `Show all (${allWithOpenPO.length} SKUs)`}
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50/60 text-left text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40">
              <tr>
                <th className="px-5 py-2">SKU</th>
                <th className="px-3 py-2 text-right">Open POs</th>
                <th className="px-3 py-2 text-right">Lens Ordered</th>
                <th className="px-3 py-2 text-right">Lens Received</th>
                <th className="px-5 py-2 text-right">Overdue</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const isOpen = expanded === r.sku;
                const hasOverdue = r.lensOverdue > 0;
                return (
                  <Fragment key={r.sku}>
                    <tr
                      className={cn(
                        "border-b border-neutral-100 dark:border-neutral-800",
                        isOpen && "bg-neutral-50/70 dark:bg-neutral-900/50"
                      )}
                    >
                      <td className="px-5 py-2 font-mono text-xs">{r.sku}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.openPOs}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.lensOrdered}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.lensReceived}
                      </td>
                      <td className="px-5 py-2 text-right tabular-nums">
                        {hasOverdue ? (
                          <button
                            onClick={() => setExpanded(isOpen ? null : r.sku)}
                            aria-expanded={isOpen}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold text-red-700 transition-colors hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-500/15"
                          >
                            <span>{r.lensOverdue}</span>
                            <Chevron open={isOpen} />
                          </button>
                        ) : (
                          <span className="text-neutral-400">0</span>
                        )}
                      </td>
                    </tr>
                    {isOpen && hasOverdue && (
                      <tr>
                        <td
                          colSpan={5}
                          className="border-b border-neutral-100 bg-neutral-50/40 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/30"
                        >
                          <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                            {r.lensOverdue} overdue lens order
                            {r.lensOverdue === 1 ? "" : "s"}
                          </div>
                          <table className="mt-2 w-full text-xs">
                            <thead className="text-neutral-500">
                              <tr className="text-left">
                                <th className="py-1.5 pr-3">PO</th>
                                <th className="py-1.5 pr-3">VIP</th>
                                <th className="py-1.5 pr-3 text-right">
                                  Days overdue
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.overduePOs.map((p) => (
                                <tr
                                  key={p.poNumber}
                                  className="border-t border-neutral-200/70 dark:border-neutral-800/70"
                                >
                                  <td className="py-1.5 pr-3 font-mono">
                                    {p.poNumber}
                                  </td>
                                  <td className="py-1.5 pr-3">
                                    {p.vip ? (
                                      <Badge variant="vip">VIP</Badge>
                                    ) : (
                                      ""
                                    )}
                                  </td>
                                  <td className="py-1.5 pr-3 text-right font-semibold text-red-600 dark:text-red-400">
                                    {p.daysOverdue.toFixed(1)}d
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {visible.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-6 text-center text-xs text-neutral-500"
                  >
                    {allWithOpenPO.length === 0
                      ? "No open Hypernova lens orders in scope."
                      : `All ${allWithOpenPO.length} active lens orders are fully ordered and on schedule.`}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="border-t border-neutral-200 dark:border-neutral-800">
              <tr className="text-sm font-semibold">
                <td className="px-5 py-2.5">Total</td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {totals.openPOs}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {totals.ordered}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {totals.received}
                </td>
                <td className="px-5 py-2.5 text-right tabular-nums text-red-700 dark:text-red-300">
                  {totals.overdue}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </CardContent>
    </Card>
  );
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
