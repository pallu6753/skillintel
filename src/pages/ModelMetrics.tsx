import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDataset } from "@/hooks/use-dataset";
import { predictJobReadiness } from "@/lib/career-engine";
import {
  calculateFresherReadiness,
  calculateProfessionalReadiness,
} from "@/lib/readiness-engines";
import { createEmptyCareerProfile } from "@/lib/profile/career-profile-service";
import { fetchDataTrustStats } from "@/lib/trust-engine/db-service";
import { runAndPersistPipeline } from "@/lib/trust-engine/pipeline-runner";
import type { DataTrustStats } from "@/lib/trust-engine/types";
import {
  getSamples,
  summarize,
  subscribePerf,
  type PerfSummaryRow,
} from "@/lib/perf";
import {
  Brain,
  ShieldCheck,
  Gauge,
  RefreshCw,
  CheckCircle2,
  Database,
  Activity,
  Users,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { toast } from "sonner";

const STAGE_RUBRICS = {
  student: [
    { factor: "GPA / CGPA", maxPoints: 25, category: "Academic" },
    { factor: "Skills Proficiency", maxPoints: 16, category: "Technical" },
    { factor: "Coding Assessment", maxPoints: 15, category: "Technical" },
    { factor: "Attendance", maxPoints: 14, category: "Academic" },
    { factor: "Capstone Projects", maxPoints: 12, category: "Practical" },
    { factor: "ATS Resume Score", maxPoints: 10, category: "Evaluative" },
    { factor: "Technical Quiz", maxPoints: 8, category: "Evaluative" },
  ],
  fresher: [
    { factor: "Technical & Core Skills", maxPoints: 25, category: "Technical" },
    { factor: "Projects & Portfolio", maxPoints: 20, category: "Practical" },
    { factor: "Resume Quality & ATS", maxPoints: 15, category: "Evaluative" },
    { factor: "Certs & Internships", maxPoints: 15, category: "Credentials" },
    { factor: "Coding & Aptitude", maxPoints: 15, category: "Evaluative" },
    { factor: "Interview & Profile", maxPoints: 10, category: "Readiness" },
  ],
  professional: [
    { factor: "Work Experience", maxPoints: 25, category: "Tenure" },
    { factor: "Tech & Leadership Skills", maxPoints: 20, category: "Technical" },
    { factor: "Impact & Deliverables", maxPoints: 15, category: "Outcomes" },
    { factor: "Resume & ATS Positioning", maxPoints: 15, category: "Evaluative" },
    { factor: "Role Alignment", maxPoints: 10, category: "Strategy" },
    { factor: "Interview & Comm", maxPoints: 10, category: "Readiness" },
    { factor: "Certifications", maxPoints: 5, category: "Upskilling" },
  ],
};

export default function ModelMetrics() {
  const { data } = useDataset();
  const [trustStats, setTrustStats] = useState<DataTrustStats | null>(null);
  const [runningPipeline, setRunningPipeline] = useState(false);
  const [perfRows, setPerfRows] = useState<PerfSummaryRow[]>(() =>
    summarize(getSamples())
  );
  const [activeRubric, setActiveRubric] = useState<"student" | "fresher" | "professional">("student");

  useEffect(() => {
    let active = true;
    fetchDataTrustStats().then((stats) => {
      if (active) setTrustStats(stats);
    });
    const unsub = subscribePerf((samples) => {
      setPerfRows(summarize(samples));
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleBenchmarkTrustPipeline = async () => {
    setRunningPipeline(true);
    try {
      const outcome = await runAndPersistPipeline(false);
      const updated = await fetchDataTrustStats();
      setTrustStats(updated);
      toast.success(outcome.message);
    } catch {
      toast.error("Trust pipeline execution failed.");
    } finally {
      setRunningPipeline(false);
    }
  };

  // Compute empirical cohort metrics using deterministic 100-pt student rubric
  const cohortValidation = useMemo(() => {
    const students = data?.students ?? [];
    if (students.length === 0) {
      return {
        total: 0,
        readyCount: 0,
        needsImprovementCount: 0,
        avgScore: 0,
        distribution: [] as { name: string; value: number; color: string }[],
        sampleExplained: null as { name: string; result: ReturnType<typeof predictJobReadiness> } | null,
      };
    }

    const evaluated = students.map((s) => ({
      student: s,
      result: predictJobReadiness(s),
    }));
    const readyCount = evaluated.filter((e) => e.result.label === "Ready for Placement").length;
    const needsImprovementCount = evaluated.length - readyCount;
    const avgScore = Math.round(
      evaluated.reduce((sum, e) => sum + e.result.score, 0) / evaluated.length
    );

    const distribution = [
      { name: "Ready for Placement", value: readyCount, color: "hsl(var(--primary))" },
      { name: "Needs Improvement", value: needsImprovementCount, color: "hsl(var(--destructive))" },
    ];

    const topStudent = [...evaluated].sort((a, b) => b.result.score - a.result.score)[0];

    return {
      total: evaluated.length,
      readyCount,
      needsImprovementCount,
      avgScore,
      distribution,
      sampleExplained: topStudent
        ? { name: topStudent.student.name, result: topStudent.result }
        : null,
    };
  }, [data]);

  // Verify empty-profile boundary consistency across Fresher & Professional engines
  const boundarySanity = useMemo(() => {
    const emptyFresher = calculateFresherReadiness(createEmptyCareerProfile("audit-f", "fresher"));
    const emptyPro = calculateProfessionalReadiness(createEmptyCareerProfile("audit-p", "professional"));
    return {
      fresherEmptyScore: emptyFresher.score,
      fresherPendingCount: emptyFresher.pendingFactorsCount,
      proEmptyScore: emptyPro.score,
      proPendingCount: emptyPro.pendingFactorsCount,
    };
  }, []);

  const workerRows = useMemo(() => {
    return perfRows.filter(
      (r) =>
        r.name === "PDF Resume Parse" ||
        r.name === "Coding Sandbox Eval" ||
        r.category === "analysis" ||
        r.category === "recommendation"
    );
  }, [perfRows]);

  const rubricData = STAGE_RUBRICS[activeRubric];
  const rubricSum = rubricData.reduce((s, r) => s + r.maxPoints, 0);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              <Brain className="h-6 w-6 text-primary" /> Model Validation &amp; Scoring Transparency
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Empirical rubric weights, live institutional cohort validation, Trust Engine deduplication, and client worker latency
            </p>
          </div>
          <Link to="/trust-center">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ShieldCheck className="h-4 w-4 text-primary" /> Open Data Trust Center
            </Button>
          </Link>
        </div>

        {/* Top Summary KPIs (Real Observed Counts & Measurements) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-4 text-center space-y-1">
              <Users className="h-5 w-5 mx-auto text-primary" />
              <p className="text-2xl font-display font-bold">{cohortValidation.total}</p>
              <p className="text-xs text-muted-foreground">Institutional Roster Evaluated</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center space-y-1">
              <Activity className="h-5 w-5 mx-auto text-primary" />
              <p className="text-2xl font-display font-bold">
                {cohortValidation.total > 0 ? `${cohortValidation.avgScore}/100` : "Loading"}
              </p>
              <p className="text-xs text-muted-foreground">Cohort Mean Readiness</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center space-y-1">
              <Database className="h-5 w-5 mx-auto text-primary" />
              <p className="text-2xl font-display font-bold">
                {trustStats && trustStats.totalRecords > 0
                  ? `${trustStats.verified}/${trustStats.totalRecords}`
                  : "Unavailable"}
              </p>
              <p className="text-xs text-muted-foreground">Trust Engine Verified Jobs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center space-y-1">
              <Gauge className="h-5 w-5 mx-auto text-primary" />
              <p className="text-2xl font-display font-bold">{workerRows.length}</p>
              <p className="text-xs text-muted-foreground">Measured Engine Operations</p>
            </CardContent>
          </Card>
        </div>

        {/* Deterministic 100-Point Rubrics Across All 3 Career Stages */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-display text-lg">Deterministic 100-Pt Stage Rubrics</CardTitle>
                  <CardDescription className="text-xs">
                    Exact point allocations summing strictly to {rubricSum}/100 pts (zero synthetic weights)
                  </CardDescription>
                </div>
                <Badge variant="outline">Total: {rubricSum} pts</Badge>
              </div>
              <Tabs value={activeRubric} onValueChange={(v) => setActiveRubric(v as "student" | "fresher" | "professional")} className="pt-2">
                <TabsList className="grid grid-cols-3 w-full">
                  <TabsTrigger value="student" className="text-xs">Student</TabsTrigger>
                  <TabsTrigger value="fresher" className="text-xs">Fresher</TabsTrigger>
                  <TabsTrigger value="professional" className="text-xs">Professional</TabsTrigger>
                </TabsList>
                <TabsContent value={activeRubric} className="mt-4">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={rubricData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" domain={[0, 30]} tick={{ fontSize: 11 }} />
                      <YAxis dataKey="factor" type="category" width={145} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="maxPoints" name="Max Points" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </TabsContent>
              </Tabs>
            </CardHeader>
            <CardContent className="pt-0 text-xs text-muted-foreground border-t mt-2 pt-3">
              Empty-profile zero-fabrication audit: Fresher blank score = <strong>{boundarySanity.fresherEmptyScore}/100</strong> ({boundarySanity.fresherPendingCount} pending) • Professional blank score = <strong>{boundarySanity.proEmptyScore}/100</strong> ({boundarySanity.proPendingCount} pending).
            </CardContent>
          </Card>

          {/* Real Dataset Cohort Readiness Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Live Institutional Cohort Classification</CardTitle>
              <CardDescription className="text-xs">
                Computed dynamically across {cohortValidation.total} approved institutional records via predictJobReadiness()
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {cohortValidation.distribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={cohortValidation.distribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={82}
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {cohortValidation.distribution.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground">Loading institutional cohort data...</p>
              )}

              {cohortValidation.sampleExplained && (
                <div className="p-3 rounded-lg border bg-muted/20 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      Top Roster Sample: {cohortValidation.sampleExplained.name}
                    </span>
                    <Badge>{cohortValidation.sampleExplained.result.score}/100</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {cohortValidation.sampleExplained.result.factors.slice(0, 4).map((f) => (
                      <div key={f.name} className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="truncate mr-1">{f.name}</span>
                        <span className="font-mono text-foreground">{f.contribution}/{f.maxPoints}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live Data Trust Pipeline & Client Worker Telemetry */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-display text-lg">Data Trust Pipeline Validation</CardTitle>
                  <CardDescription className="text-xs">
                    Live deduplication, validation &amp; anomaly metrics from Trust Engine telemetry
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs gap-1.5"
                  onClick={handleBenchmarkTrustPipeline}
                  disabled={runningPipeline}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${runningPipeline ? "animate-spin" : ""}`} />
                  {runningPipeline ? "Running..." : "Run Pipeline"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {!trustStats || trustStats.totalRecords === 0 ? (
                <div className="p-4 rounded-lg border bg-muted/20 text-xs text-muted-foreground space-y-2">
                  <p>
                    Trust Engine metrics are currently <strong>Unavailable</strong> (0 processed pipeline records in DB or local telemetry).
                  </p>
                  <p>Click <strong>Run Pipeline</strong> above to benchmark ingestion, duplicate detection, and trust scoring live.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Average Trust Score ({trustStats.source})</span>
                      <span className="font-semibold">
                        {trustStats.averageTrustScore !== null ? `${trustStats.averageTrustScore}/100` : "Unavailable"}
                      </span>
                    </div>
                    <Progress value={trustStats.averageTrustScore ?? 0} className="h-2" />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-xs">
                    <div className="p-2.5 rounded border">
                      <p className="text-muted-foreground">Completeness</p>
                      <p className="font-semibold text-sm">
                        {trustStats.qualityMetrics.completeness !== null ? `${trustStats.qualityMetrics.completeness}%` : "Unavailable"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded border">
                      <p className="text-muted-foreground">Validity</p>
                      <p className="font-semibold text-sm">
                        {trustStats.qualityMetrics.validity !== null ? `${trustStats.qualityMetrics.validity}%` : "Unavailable"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded border">
                      <p className="text-muted-foreground">Duplicates</p>
                      <p className="font-semibold text-sm">
                        {trustStats.duplicates} ({trustStats.qualityMetrics.duplicateRate ?? 0}%)
                      </p>
                    </div>
                    <div className="p-2.5 rounded border">
                      <p className="text-muted-foreground">Anomaly Rate</p>
                      <p className="font-semibold text-sm">
                        {trustStats.qualityMetrics.anomalyRate !== null ? `${trustStats.qualityMetrics.anomalyRate}%` : "Unavailable"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded border">
                      <p className="text-muted-foreground">Needs Review</p>
                      <p className="font-semibold text-sm">{trustStats.needsReview}</p>
                    </div>
                    <div className="p-2.5 rounded border">
                      <p className="text-muted-foreground">Rejected</p>
                      <p className="font-semibold text-sm">{trustStats.rejected}</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Worker &amp; Parser Execution Latency</CardTitle>
              <CardDescription className="text-xs">
                Measured client-side runtime for local PDF parsing and isolated Coding Sandbox workers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {workerRows.length === 0 ? (
                <div className="p-4 rounded-lg border bg-muted/20 text-xs text-muted-foreground space-y-3">
                  <p>No PDF parser or Coding Sandbox latency samples recorded in this browser session yet.</p>
                  <div className="flex flex-wrap gap-2">
                    <Link to="/resume-analyzer">
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                        Test PDF Parser <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                    <Link to="/coding-practice">
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                        Test Coding Sandbox <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {workerRows.map((row) => (
                    <div key={row.name} className="p-3 rounded-lg border flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                          {row.name}
                        </p>
                        <p className="text-muted-foreground">
                          {row.count} run(s) • Min {row.min}ms • P95 {row.p95}ms • Failures {row.failures}
                        </p>
                      </div>
                      <Badge variant={row.status === "fast" ? "default" : "secondary"}>
                        Avg {row.avg}ms
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
