"use client";

import { useState } from "react";
import { Project, PurchaseOrder, GbInventoryRow } from "@/lib/types";
import { ProjectView } from "./project-view";
import { cn } from "@/lib/utils";

const TABS: { id: Project; label: string; meta: string }[] = [
  { id: "hypernova", label: "Hypernova", meta: "Target MLT 28 days" },
  {
    id: "modelo",
    label: "Modelo",
    meta: "Target MLT 48 working hours (excl. Sun/holiday)",
  },
];

export function DashboardShell({
  data,
  gb,
}: {
  data: Record<Project, PurchaseOrder[]>;
  gb: GbInventoryRow[];
}) {
  const [active, setActive] = useState<Project>("hypernova");
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
          BTO Operations
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Build-to-Order Management Dashboard
        </h1>
        <p className="max-w-3xl text-sm text-neutral-500">
          Customer-configured smart eyewear orders. Track receipts, WIP, MLT
          achievement, and at-risk POs across Hypernova and Modelo programs.
        </p>
      </header>
      <div className="flex items-end gap-1 border-b border-neutral-200 dark:border-neutral-800">
        {TABS.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={cn(
                "group relative -mb-px flex flex-col items-start gap-0.5 rounded-t-md px-4 py-2.5 text-left transition-colors",
                isActive
                  ? "bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              )}
            >
              <span className="text-sm font-semibold">{tab.label}</span>
              <span className="text-[11px] text-neutral-500">{tab.meta}</span>
              <span
                className={cn(
                  "absolute inset-x-2 bottom-0 h-[2px] rounded-full",
                  isActive ? "bg-sky-500" : "bg-transparent"
                )}
              />
            </button>
          );
        })}
      </div>
      <ProjectView
        project={active}
        pos={data[active]}
        gbInventory={active === "modelo" ? gb : undefined}
      />
    </div>
  );
}
