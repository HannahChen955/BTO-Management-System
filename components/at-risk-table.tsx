import { atRiskOpenPOs, remainingForDisplay, Risk } from "@/lib/analytics";
import { Project, PurchaseOrder } from "@/lib/types";
import { formatDateShort } from "@/lib/utils";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

const riskLabel: Record<Risk, string> = {
  ok: "On track",
  watch: "Watch",
  critical: "Critical",
  breached: "Breached",
};

export function AtRiskTable({
  pos,
  project,
  limit = 12,
}: {
  pos: PurchaseOrder[];
  project: Project;
  limit?: number;
}) {
  const rows = atRiskOpenPOs(pos, project).slice(0, limit);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          At-Risk Open POs
        </CardTitle>
        <CardDescription>
          Sorted by severity — breached first. Showing top {rows.length}.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full border-collapse text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50/60 text-left text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40">
            <tr>
              <th className="px-5 py-2">PO</th>
              <th className="px-3 py-2">SKU</th>
              <th className="px-3 py-2">Station</th>
              <th className="px-3 py-2">Received</th>
              <th className="px-3 py-2">Target</th>
              <th className="px-3 py-2">Remaining</th>
              <th className="px-3 py-2">Risk</th>
              {project === "hypernova" && <th className="px-5 py-2">VIP</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ po, risk }) => (
              <tr
                key={po.poNumber}
                className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
              >
                <td className="px-5 py-2 font-mono text-xs">{po.poNumber}</td>
                <td className="px-3 py-2 font-mono text-xs">
                  {po.config.sku}
                </td>
                <td className="px-3 py-2 text-xs">{po.currentStation}</td>
                <td className="px-3 py-2 text-xs">
                  {formatDateShort(po.receivedAt)}
                </td>
                <td className="px-3 py-2 text-xs">
                  {formatDateShort(po.targetShipBy)}
                </td>
                <td className="px-3 py-2 text-xs">
                  {remainingForDisplay(po, project)}
                </td>
                <td className="px-3 py-2">
                  <Badge variant={risk}>{riskLabel[risk]}</Badge>
                </td>
                {project === "hypernova" && (
                  <td className="px-5 py-2">
                    {po.vip ? <Badge variant="vip">VIP</Badge> : ""}
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={project === "hypernova" ? 8 : 7}
                  className="px-5 py-6 text-center text-xs text-neutral-500"
                >
                  No at-risk POs in scope. 🎉
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
