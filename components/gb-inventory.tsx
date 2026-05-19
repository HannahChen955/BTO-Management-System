import { GbInventoryRow } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Badge } from "./ui/badge";

function coverage(row: GbInventoryRow) {
  return row.weeklyDemand > 0 ? row.onHand / row.weeklyDemand : 0;
}

function coverageVariant(weeks: number): "critical" | "watch" | "ok" {
  if (weeks < 0.7) return "critical";
  if (weeks < 1.2) return "watch";
  return "ok";
}

export function GbInventoryPanel({ rows }: { rows: GbInventoryRow[] }) {
  const totalOnHand = rows.reduce((s, r) => s + r.onHand, 0);
  const totalDemand = rows.reduce((s, r) => s + r.weeklyDemand, 0);
  const lowSku = rows.filter((r) => coverage(r) < 0.7).length;
  const sorted = [...rows].sort((a, b) => coverage(a) - coverage(b));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          GB Inventory (Modelo)
        </CardTitle>
        <CardDescription>
          Pre-built frames waiting for lens insertion. Coverage shown in weeks
          of demand.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-xs text-neutral-500">On hand</div>
            <div className="text-xl font-semibold">{totalOnHand}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Weekly demand</div>
            <div className="text-xl font-semibold">{totalDemand}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">SKUs &lt; 0.7w</div>
            <div className="text-xl font-semibold text-red-600">{lowSku}</div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 text-left text-xs font-medium text-neutral-500 dark:border-neutral-800">
              <tr>
                <th className="py-2">Frame</th>
                <th className="py-2">Color</th>
                <th className="py-2 text-right">On hand</th>
                <th className="py-2 text-right">Weekly demand</th>
                <th className="py-2 text-right">Coverage</th>
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, 10).map((row) => {
                const cov = coverage(row);
                return (
                  <tr
                    key={`${row.frameShape}-${row.frameColor}`}
                    className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
                  >
                    <td className="py-2">{row.frameShape}</td>
                    <td className="py-2">{row.frameColor}</td>
                    <td className="py-2 text-right tabular-nums">
                      {row.onHand}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {row.weeklyDemand}
                    </td>
                    <td className="py-2 text-right">
                      <Badge variant={coverageVariant(cov)}>
                        {cov.toFixed(2)}w
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
