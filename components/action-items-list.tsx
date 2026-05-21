"use client";

import { useMemo, useState } from "react";
import {
  ACTION_ITEMS,
  ActionCategory,
  ActionItem,
  ActionStatus,
} from "@/lib/action-items";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { cn } from "@/lib/utils";

const STATUS_VARIANT: Record<
  ActionStatus,
  "muted" | "watch" | "critical" | "ok"
> = {
  Open: "watch",
  "In Progress": "critical",
  Blocked: "critical",
  Done: "ok",
};

const PROJECT_VARIANT: Record<ActionItem["project"], "default" | "vip"> = {
  Hypernova: "default",
  Modelo: "default",
  Both: "default",
};

const CATEGORIES: (ActionCategory | "All")[] = [
  "All",
  "Data Integration",
  "Process & Governance",
  "Tooling & Visibility",
];

export function ActionItemsList() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [project, setProject] = useState<"All" | ActionItem["project"]>("All");

  const items = useMemo(() => {
    return ACTION_ITEMS.filter((i) => {
      if (cat !== "All" && i.category !== cat) return false;
      if (project !== "All" && i.project !== project && i.project !== "Both")
        return false;
      return true;
    });
  }, [cat, project]);

  const byStatus: Record<ActionStatus, number> = {
    Open: 0,
    "In Progress": 0,
    Blocked: 0,
    Done: 0,
  };
  for (const i of ACTION_ITEMS) byStatus[i.status]++;

  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-neutral-500">
        Cross-cutting work needed to take this dashboard from prototype to
        production — data integration, governance, and visibility enhancements.
      </p>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {(Object.keys(byStatus) as ActionStatus[]).map((s) => (
          <Card key={s}>
            <CardHeader>
              <CardTitle>{s}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold tracking-tight">
                {byStatus[s]}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterRow
          label="Category"
          options={CATEGORIES}
          value={cat}
          onChange={setCat}
        />
        <FilterRow
          label="Project"
          options={["All", "Hypernova", "Modelo", "Both"] as const}
          value={project}
          onChange={setProject}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
            Open & in-flight actions
          </CardTitle>
          <CardDescription>
            {items.length} of {ACTION_ITEMS.length} items shown
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {items.map((item) => (
              <ActionRow key={item.id} item={item} />
            ))}
            {items.length === 0 && (
              <div className="px-5 py-6 text-center text-sm text-neutral-500">
                No items match the current filters.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ActionRow({ item }: { item: ActionItem }) {
  return (
    <div className="grid grid-cols-12 gap-3 px-5 py-4">
      <div className="col-span-1">
        <div className="font-mono text-xs text-neutral-500">{item.id}</div>
      </div>
      <div className="col-span-7">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {item.title}
          </h3>
          <Badge variant={PROJECT_VARIANT[item.project]}>{item.project}</Badge>
          <Badge variant="muted">{item.category}</Badge>
        </div>
        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
          {item.detail}
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          <span className="font-medium">Why: </span>
          {item.why}
        </p>
      </div>
      <div className="col-span-4 flex flex-col items-end justify-start gap-1.5 text-xs">
        <Badge variant={STATUS_VARIANT[item.status]}>{item.status}</Badge>
        <div className="text-neutral-500">
          Owner: <span className="text-neutral-700 dark:text-neutral-200">{item.owner}</span>
        </div>
        <div className="text-neutral-500">
          Due: <span className="text-neutral-700 dark:text-neutral-200">{item.due}</span>
        </div>
      </div>
    </div>
  );
}

function FilterRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
        {label}
      </span>
      <div className="flex gap-1">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              value === o
                ? "bg-sky-500 text-white"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
