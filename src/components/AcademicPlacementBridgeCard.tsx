import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  BookOpen,
  Briefcase,
  Shield,
  ArrowRight,
  GitMerge,
} from "lucide-react";

export interface BridgeMetricsSummary {
  totalStudents: number;
  atRiskStudents: number;
  placementReadyStudents: number;
  openDrives: number;
  studyConsistencyPercent?: number;
  studentReadinessScore?: number;
}

export interface AcademicPlacementBridgeCardProps {
  activeRole: "student" | "faculty" | "placement" | "admin";
  metrics: BridgeMetricsSummary;
}

export function AcademicPlacementBridgeCard({
  activeRole,
  metrics,
}: AcademicPlacementBridgeCardProps) {
  const stages = [
    {
      role: "student" as const,
      step: "1. Student Academic & Readiness",
      icon: GraduationCap,
      summary:
        metrics.studentReadinessScore !== undefined
          ? `Readiness ${metrics.studentReadinessScore}/100 • Study Hub ${metrics.studyConsistencyPercent ?? 0}% reviewed`
          : `Links Academics, Study Hub & Prep assessments`,
      primaryLink: { label: "Academic Study Hub", to: "/academic-hub" },
      secondaryLink: { label: "Skill Gap & Prep", to: "/skill-gap" },
    },
    {
      role: "faculty" as const,
      step: "2. Faculty Early Intervention",
      icon: BookOpen,
      summary: `${metrics.atRiskStudents} at-risk flagged of ${metrics.totalStudents} cohort students`,
      primaryLink: { label: "At-Risk Triage", to: "/at-risk" },
      secondaryLink: { label: "Curate Study Notes", to: "/academic-hub" },
    },
    {
      role: "placement" as const,
      step: "3. Placement Drive Shortlisting",
      icon: Briefcase,
      summary: `${metrics.placementReadyStudents} ready candidates • ${metrics.openDrives} active drive(s)`,
      primaryLink: { label: "Shortlist & Export CSV", to: "/students" },
      secondaryLink: { label: "Placement Drives", to: "/placement-drives" },
    },
    {
      role: "admin" as const,
      step: "4. Admin Governance & Audit",
      icon: Shield,
      summary: "Enforces RoleRoute boundaries & telemetry validation",
      primaryLink: { label: "Model Validation", to: "/model-metrics" },
      secondaryLink: { label: "Audit Logs", to: "/activity" },
    },
  ];

  return (
    <Card className="border-primary/20 bg-gradient-to-r from-primary/[0.03] via-transparent to-accent/[0.03]">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="font-display text-base flex items-center gap-2">
              <GitMerge className="h-4 w-4 text-primary" /> Academic-to-Placement Bridge Workflow
            </CardTitle>
            <CardDescription className="text-xs">
              Connected institutional pipeline uniting coursework preparation, faculty intervention, placement shortlisting, and governance.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-[11px] capitalize">
            Active Stage: {activeRole}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stages.map((st) => {
            const isActive = st.role === activeRole;
            const canFollowFacultyOrStaff =
              activeRole === "faculty" || activeRole === "placement" || activeRole === "admin";
            const linkAllowed =
              st.role === "student"
                ? true
                : st.role === "faculty"
                ? canFollowFacultyOrStaff
                : st.role === "placement"
                ? activeRole === "placement" || activeRole === "admin" || st.secondaryLink.to === "/placement-drives"
                : activeRole === "admin";

            const targetTo =
              linkAllowed
                ? st.primaryLink.to
                : activeRole === "student" && st.role === "placement"
                ? "/placement-drives"
                : "/academic-hub";
            const targetLabel =
              linkAllowed
                ? st.primaryLink.label
                : activeRole === "student" && st.role === "placement"
                ? "View Open Drives"
                : "Study Hub";

            return (
              <div
                key={st.role}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                  isActive
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "bg-background/70"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold flex items-center gap-1.5">
                      <st.icon className="h-3.5 w-3.5 text-primary shrink-0" />
                      {st.step}
                    </span>
                    {isActive && (
                      <Badge variant="default" className="text-[9px] px-1.5 py-0">
                        You
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {st.summary}
                  </p>
                </div>
                <Link to={targetTo}>
                  <Button variant={isActive ? "default" : "ghost"} size="sm" className="w-full h-7 text-[11px] justify-between px-2">
                    <span>{targetLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
