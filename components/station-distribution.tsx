"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StationDistribution } from "@/lib/analytics";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

export function StationDistributionChart({
  data,
}: {
  data: StationDistribution[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          Open POs by Station
        </CardTitle>
        <CardDescription>
          Where work-in-progress is sitting right now — at-risk POs highlighted
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.map((d) => ({
                ...d,
                onTrack: d.total - d.atRisk,
              }))}
              margin={{ top: 10, right: 10, bottom: 0, left: -10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="station" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                stackId="a"
                dataKey="onTrack"
                name="On-track"
                fill="#0ea5e9"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                stackId="a"
                dataKey="atRisk"
                name="At-risk"
                fill="#f97316"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
