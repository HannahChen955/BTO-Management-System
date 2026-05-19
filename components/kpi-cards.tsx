import { KpiSummary } from "@/lib/analytics";
import { Project } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { formatNumber, formatPercent } from "@/lib/utils";

function ratingVariant(rate: number): "ok" | "watch" | "critical" {
  if (rate >= 0.9) return "ok";
  if (rate >= 0.75) return "watch";
  return "critical";
}

export function KpiCards({
  summary,
  project,
}: {
  summary: KpiSummary;
  project: Project;
}) {
  const targetLabel =
    project === "hypernova" ? "≤ 28 days" : "≤ 48 working hrs";
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <Card>
        <CardHeader>
          <CardTitle>Total Received</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-semibold tracking-tight">
            {formatNumber(summary.totalReceived)}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            All POs in window
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Open</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-semibold tracking-tight">
            {formatNumber(summary.open)}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            {project === "hypernova" && summary.vipOpen != null
              ? `${summary.vipOpen} VIP in flight`
              : "WIP across stations"}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Closed (Shipped)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-semibold tracking-tight">
            {formatNumber(summary.closed)}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            Historical fulfilled
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>MLT Achievement</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-semibold tracking-tight">
              {formatPercent(summary.achievementRate)}
            </div>
            <Badge variant={ratingVariant(summary.achievementRate)}>
              {targetLabel}
            </Badge>
          </div>
          {project === "hypernova" &&
            summary.vipAchievementRate != null && (
              <div className="mt-1 text-xs text-neutral-500">
                VIP (≤ 21 days):{" "}
                <span className="font-medium text-neutral-700 dark:text-neutral-200">
                  {formatPercent(summary.vipAchievementRate)}
                </span>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
