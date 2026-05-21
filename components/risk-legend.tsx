import { Project } from "@/lib/types";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

interface LevelDef {
  variant: "ok" | "watch" | "critical" | "breached";
  label: string;
  rule: string;
}

const LEVELS: LevelDef[] = [
  {
    variant: "ok",
    label: "On Track",
    rule: "Remaining time ≥ sum of target LT from current station to ship. Will meet the overall target at target pace.",
  },
  {
    variant: "watch",
    label: "Watch",
    rule: "Remaining is between historic and target downstream LT. Slower than target pace but feasible at historic pace.",
  },
  {
    variant: "critical",
    label: "Critical",
    rule: "Remaining < sum of historic LT from current station to ship. Even at typical pace the unit won't make target; recovery action needed.",
  },
  {
    variant: "breached",
    label: "Breached",
    rule: "Target ship-by date has already passed and the unit has not shipped.",
  },
];

export function RiskLegend({ project: _project }: { project: Project }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-neutral-900 dark:text-neutral-100">
          Risk Level Definitions
        </CardTitle>
        <CardDescription>
          Each unit&apos;s risk is set by comparing{" "}
          <span className="font-medium text-neutral-700 dark:text-neutral-200">
            remaining time
          </span>{" "}
          against the LT it still needs from its current station to ship. Two
          natural breakpoints — target and historic — define the bands. No
          arbitrary threshold percentages: drop below target → Watch, drop below
          historic → Critical. Hypernova in calendar days, Modelo in working
          hours.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {LEVELS.map((lvl) => (
            <li key={lvl.label} className="flex items-start gap-3">
              <Badge variant={lvl.variant} className="mt-0.5 shrink-0">
                {lvl.label}
              </Badge>
              <div className="text-sm leading-snug text-neutral-700 dark:text-neutral-300">
                {lvl.rule}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
