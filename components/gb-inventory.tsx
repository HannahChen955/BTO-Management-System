"use client";

import { useState } from "react";
import { GbInventoryRow } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { cn } from "@/lib/utils";

interface Computed extends GbInventoryRow {
  invVsPo: number;
  availableQty: number;
  availableVsPo: number;
}

function computeRow(r: GbInventoryRow): Computed {
  const invVsPo = r.inventoryQty - r.poQty;
  const availableQty = r.inventoryQty - r.onHoldQty;
  const availableVsPo = availableQty - r.poQty;
  return { ...r, invVsPo, availableQty, availableVsPo };
}

type MetricKey = Exclude<keyof Computed, "sku">;

interface Column {
  key: MetricKey;
  label: string;
  isGap?: boolean;
}

const COLUMNS: Column[] = [
  { key: "poQty", label: "PO qty" },
  { key: "inventoryQty", label: "GB Inventory qty" },
  { key: "invVsPo", label: "GB Inventory vs PO qty", isGap: true },
  { key: "onHoldQty", label: "GB On hold qty" },
  { key: "availableQty", label: "GB Available qty" },
  { key: "availableVsPo", label: "GB Available vs PO", isGap: true },
];

function renderCell(value: number, isGap?: boolean) {
  const negative = isGap && value < 0;
  const positive = isGap && value > 0;
  return {
    cls: cn(
      "tabular-nums",
      negative && "font-semibold text-red-600 dark:text-red-400",
      positive && "text-emerald-700 dark:text-emerald-400",
      !isGap && value === 0 && "text-neutral-400"
    ),
    text: isGap && value > 0 ? `+${value}` : String(value),
  };
}

export function GbInventoryPanel({ rows }: { rows: GbInventoryRow[] }) {
  const [showAll, setShowAll] = useState(false);
  const computed = rows.map(computeRow);

  // Totals over ALL SKUs (not just visible ones).
  const totalPo = computed.reduce((s, r) => s + r.poQty, 0);
  const totalInv = computed.reduce((s, r) => s + r.inventoryQty, 0);
  const totalOnHold = computed.reduce((s, r) => s + r.onHoldQty, 0);
  const totalAvail = totalInv - totalOnHold;
  const totals: Record<MetricKey, number> = {
    poQty: totalPo,
    inventoryQty: totalInv,
    invVsPo: totalInv - totalPo,
    onHoldQty: totalOnHold,
    availableQty: totalAvail,
    availableVsPo: totalAvail - totalPo,
  };

  const shortages = computed.filter((r) => r.availableVsPo < 0).length;
  // Active = SKUs with open-PO demand or with on-hold (something to action).
  const activeRows = computed.filter(
    (r) => r.poQty > 0 || r.onHoldQty > 0
  );
  const visibleRows = showAll ? computed : activeRows;
  const hiddenCount = computed.length - activeRows.length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
              GB Inventory (Modelo) — by GB SKU
            </CardTitle>
            <CardDescription className="mt-1">
              Open-PO demand vs. on-hand GB inventory by GB SKU (879–904). Gap
              columns are highlighted red when negative.{" "}
              <span className="font-medium text-red-600 dark:text-red-400">
                {shortages}
              </span>{" "}
              SKU{shortages === 1 ? "" : "s"} short on availability vs. open PO.
              Totals row covers all {computed.length} SKUs regardless of filter.
            </CardDescription>
          </div>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="shrink-0 rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              {showAll
                ? `Hide ${hiddenCount} idle SKU${hiddenCount === 1 ? "" : "s"}`
                : `Show all (${computed.length} SKUs)`}
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-900/40">
              <tr>
                <th className="sticky left-0 z-10 bg-neutral-50/95 px-4 py-2 text-left text-xs font-semibold text-neutral-700 dark:bg-neutral-900/95 dark:text-neutral-200">
                  SKU
                </th>
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    className={cn(
                      "px-3 py-2 text-right text-xs font-semibold text-neutral-700 dark:text-neutral-200",
                      c.isGap && "italic"
                    )}
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr
                  key={r.sku}
                  className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
                >
                  <td className="sticky left-0 z-10 bg-white px-4 py-2 font-mono text-xs font-medium text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                    {r.sku}
                  </td>
                  {COLUMNS.map((c) => {
                    const v = r[c.key] as number;
                    const { cls, text } = renderCell(v, c.isGap);
                    return (
                      <td
                        key={c.key}
                        className={cn("px-3 py-2 text-right text-sm", cls)}
                      >
                        {text}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-neutral-300 bg-neutral-50/80 dark:border-neutral-700 dark:bg-neutral-900/60">
              <tr>
                <td className="sticky left-0 z-10 bg-neutral-50/95 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-700 dark:bg-neutral-900/95 dark:text-neutral-200">
                  Total
                </td>
                {COLUMNS.map((c) => {
                  const v = totals[c.key];
                  const { cls, text } = renderCell(v, c.isGap);
                  return (
                    <td
                      key={c.key}
                      className={cn(
                        "px-3 py-2.5 text-right text-sm font-semibold",
                        cls
                      )}
                    >
                      {text}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
