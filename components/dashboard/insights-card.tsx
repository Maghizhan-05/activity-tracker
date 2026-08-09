import { Lightbulb, Sparkles } from "lucide-react";
import type { Insight } from "@/types";
import { cn } from "@/lib/utils/cn";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const toneDot: Record<Insight["tone"], string> = {
  positive: "bg-success",
  info: "bg-primary",
  neutral: "bg-muted-foreground",
};

export function InsightsCard({ insights }: { insights: Insight[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          Insights
        </CardTitle>
        <CardDescription>
          Observations generated from your activity data.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <Lightbulb className="size-6 opacity-40" />
            <p className="font-medium text-foreground">Not enough data yet.</p>
            <p className="text-xs">
              Add more activity entries to generate useful insights.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {insights.map((insight) => (
              <li
                key={insight.id}
                className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3"
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    toneDot[insight.tone],
                  )}
                />
                <p className="text-sm">{insight.text}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
