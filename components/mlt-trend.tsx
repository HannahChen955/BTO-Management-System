"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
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

export function MltTrend({
  data,
  project,
  mltTarget,
}: {
  data: WeeklyAchievement[];
  project: Project;
  mltTarget?: number;
}) {
  const targetVal = mltTarget ?? (project === "hypernova" ? 28 : 48);
  const target =
    project === "hypernova" ? `${targetVal} days` : `${targetVal} working hours`;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          Weekly MLT Achievement Rate
        </CardTitle>
        <CardDescription>
          <span className="font-medium text-neutral-700 dark:text-neutral-200">
            Achievement = units produced within committed lead time ÷ total
            units produced (weekly).
          </span>{" "}
          Target {target}; goal 90%. Bars show unit volume; line shows the
          weekly rate.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data.map((d) => ({ ...d, ratePct: d.rate * 100 }))}
              margin={{ top: 10, right: 10, bottom: 0, left: -10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis
                yAxisId="count"
                tick={{ fontSize: 12 }}
                allowDecimals={false}
              />
              <YAxis
                yAxisId="rate"
                orientation="right"
                tick={{ fontSize: 12 }}
                domain={[0, 100]}
                unit="%"
              />
              <Tooltip
                formatter={(value, name) => {
                  if (name === "Achievement %")
                    return [`${(value as number).toFixed(1)}%`, name];
                  return [value, name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine
                yAxisId="rate"
                y={90}
                stroke="#10b981"
                strokeDasharray="4 4"
                label={{ value: "Goal 90%", fontSize: 11, fill: "#10b981" }}
              />
              <Bar
                yAxisId="count"
                dataKey="unitsProduced"
                name="Units produced"
                fill="#94a3b8"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                yAxisId="count"
                dataKey="unitsOnTime"
                name="Units on-time"
                fill="#0ea5e9"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="rate"
                type="monotone"
                dataKey="ratePct"
                name="Achievement %"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
