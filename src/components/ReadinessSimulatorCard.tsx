import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, ArrowRight, RotateCcw, TrendingUp } from "lucide-react";
import type { ReadinessFactor } from "@/lib/career-engine";
import {
  getReadinessNextBestActions,
  type StageReadinessFactor,
} from "@/lib/readiness-engines";

export interface ReadinessSimulatorCardProps {
  currentScore: number;
  careerStage: "student" | "fresher" | "professional";
  factors: (ReadinessFactor | StageReadinessFactor)[];
}

export function ReadinessSimulatorCard({
  currentScore,
  careerStage,
  factors,
}: ReadinessSimulatorCardProps) {
  const actions = useMemo(
    () => getReadinessNextBestActions(factors, careerStage).slice(0, 5),
    [factors, careerStage]
  );

  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  const simulatedGain = useMemo(() => {
    return actions.reduce(
      (sum, a) => (selectedIds[a.id] ? sum + a.potentialGain : sum),
      0
    );
  }, [actions, selectedIds]);

  const projectedScore = Math.min(100, Math.round(currentScore + simulatedGain));
  const netDelta = Math.max(0, projectedScore - currentScore);

  const toggleAction = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (actions.length === 0) {
    return (
      <Card className="border-green-500/30 bg-green-500/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-green-600" /> Maximum Readiness Achieved
          </CardTitle>
          <CardDescription className="text-xs">
            Every readiness rubric dimension is currently at full capacity ({currentScore}/100).
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/[0.03] to-transparent">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> What-If Readiness Simulator & Next Best Actions
            </CardTitle>
            <CardDescription className="text-xs">
              Toggle improvements below to preview your projected 100-point readiness gain and jump directly to each module.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className="flex items-center gap-1.5 justify-end">
                <span className="text-sm text-muted-foreground">{currentScore}</span>
                <span className="text-xs text-muted-foreground">→</span>
                <span className="text-xl font-display font-bold text-primary">{projectedScore}/100</span>
              </div>
              <Badge variant={netDelta > 0 ? "default" : "secondary"} className="text-[10px]">
                {netDelta > 0 ? `+${netDelta} simulated pts` : "Select actions to simulate"}
              </Badge>
            </div>
            {netDelta > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Reset Simulation"
                onClick={() => setSelectedIds({})}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
        <Progress value={projectedScore} className="h-2 mt-2" />
      </CardHeader>
      <CardContent className="space-y-2.5">
        {actions.map((action) => {
          const checked = Boolean(selectedIds[action.id]);
          return (
            <div
              key={action.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border transition-colors ${
                checked ? "border-primary/50 bg-primary/5" : "bg-background/60"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id={action.id}
                  checked={checked}
                  onCheckedChange={() => toggleAction(action.id)}
                  className="mt-0.5"
                />
                <label htmlFor={action.id} className="cursor-pointer space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold">{action.actionTitle}</span>
                    <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
                      +{action.potentialGain} pts max
                    </Badge>
                    {action.status === "Pending Information" && (
                      <Badge variant="secondary" className="text-[10px]">
                        Pending
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {action.factorName}: currently {action.currentContribution}/{action.maxPoints} pts
                  </p>
                </label>
              </div>
              <Link to={action.route} className="shrink-0 self-end sm:self-center">
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                  {action.routeLabel} <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
