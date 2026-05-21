"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { WeeklyAchievement } from "@/lib/analytics";
import { Project } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

const GREEN = "#10b981";
const ORANGE = "#f59e0b";

interface Enriched {
  label: string;
  p90: number | null;
  within: number | null;
  over: number | null;
}

function buildSeries(
  data: WeeklyAchievement[],
  target: number
): Enriched[] {
  return data.map((d, i) => {
    if (d.unitsProduced === 0 || !d.p90Mlt) {
      return { label: d.label, p90: null, within: null, over: null };
    }
    const isOver = d.p90Mlt > target;
    const next = data[i + 1];
    const nextHasData = next && next.unitsProduced > 0 && next.p90Mlt > 0;
    const nextOver = nextHasData ? next.p90Mlt > target : isOver;
    // A point belongs to series S if (its own value is in S) OR (the next
    // point is in S — bridges the transition segment, painted in S's color).
    const within = !isOver || (nextHasData && !nextOver) ? d.p90Mlt : null;
    const over = isOver || (nextHasData && nextOver) ? d.p90Mlt : null;
    return { label: d.label, p90: d.p90Mlt, within, over };
  });
}

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: Enriched;
}

function makeDot(target: number) {
  function P90Dot({ cx, cy, payload }: DotProps) {
    if (cx == null || cy == null || !payload || payload.p90 == null) {
      return <g />;
    }
    const color = payload.p90 > target ? ORANGE : GREEN;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={3}
        fill="#fff"
        stroke={color}
        strokeWidth={2}
      />
    );
  }
  P90Dot.displayName = "P90Dot";
  return P90Dot;
}

export function MltP90Trend({
  data,
  project,
  mltTarget,
}: {
  data: WeeklyAchievement[];
  project: Project;
  mltTarget?: number;
}) {
  const targetVal = mltTarget ?? (project === "hypernova" ? 28 : 48);
  const unitLabel = project === "hypernova" ? "days" : "working hrs";
  const enriched = buildSeries(data, targetVal);
  const Dot = makeDot(targetVal);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          Weekly MLT P90
        </CardTitle>
        <CardDescription>
          <span className="font-medium text-neutral-700 dark:text-neutral-200">
            MLT = main line input → packout (ready to ship), measured per unit.
            P90 = 90% of MLT across units shipped that week.
          </span>{" "}
          Target {targetVal} {unitLabel}. Below the line = better. Line turns
          orange when the week&apos;s P90 exceeds target.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={enriched}
              margin={{ top: 10, right: 10, bottom: 0, left: -10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value, name) => {
                  if (name !== "P90 MLT") return null;
                  if (value == null) return ["—", "P90 MLT"];
                  return [`${(value as number).toFixed(1)} ${unitLabel}`, "P90 MLT"];
                }}
              />
              <ReferenceLine
                y={targetVal}
                stroke={GREEN}
                strokeDasharray="4 4"
                label={{
                  value: `Target ${targetVal}`,
                  fontSize: 11,
                  fill: GREEN,
                  position: "right",
                }}
              />
              {/* Within line (green) — rendered first so the orange line
                  on top wins for transition segments. */}
              <Line
                type="monotone"
                dataKey="within"
                name="P90 MLT"
                stroke={GREEN}
                strokeWidth={2}
                dot={<Dot />}
                connectNulls={false}
                isAnimationActive={false}
              />
              {/* Over line (orange) — rendered last so transition segments
                  show in destination color. */}
              <Line
                type="monotone"
                dataKey="over"
                name="P90 MLT"
                stroke={ORANGE}
                strokeWidth={2}
                dot={<Dot />}
                connectNulls={false}
                isAnimationActive={false}
                legendType="none"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
