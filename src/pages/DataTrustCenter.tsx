import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, AlertTriangle, XCircle, Database, RefreshCw } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";
import { fetchDataTrustStats, loadLocalPipelineLogs } from "@/lib/trust-engine/db-service";
import { runAndPersistPipeline } from "@/lib/trust-engine/pipeline-runner";
import type { DataTrustStats, PipelineLogEntry } from "@/lib/trust-engine/types";
import { toast } from "sonner";

export default function DataTrustCenter() {
  const [stats, setStats] = useState<DataTrustStats | null>(null);
  const [results, setResults] = useState<PipelineLogEntry[]>([]);
  const [isIngesting, setIsIngesting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchDataTrustStats().then((data) => {
      if (!active) return;
      setStats(data);
      setResults(loadLocalPipelineLogs());
    });
    return () => {
      active = false;
    };
  }, []);

  const handleIngest = async () => {
    setIsIngesting(true);
    try {
      const outcome = await runAndPersistPipeline(false);
      setResults(outcome.results);
      const newStats = await fetchDataTrustStats();
      setStats(newStats);
      toast.success(outcome.message);
    } catch (err) {
      console.error("Ingestion failed:", err);
      toast.error("Trust pipeline run encountered an error.");
    } finally {
      setIsIngesting(false);
    }
  };

  if (!stats) return <DashboardLayout><div className="p-8">Loading Trust Engine stats...</div></DashboardLayout>;

  const formatMetric = (val: number | null) => (val !== null ? `${val}%` : "Unavailable");
  const verifiedRatio =
    stats.totalRecords > 0 ? ((stats.verified / stats.totalRecords) * 100).toFixed(1) : "0.0";

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" />
            <div>
              <h1 className="font-display text-3xl font-bold">Data Trust Center</h1>
              <p className="text-muted-foreground">
                Monitor and verify the integrity of the job market data powering your career intelligence.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-xs">
              Source: {stats.source === "supabase" ? "Database" : stats.source === "local_pipeline" ? "Pipeline Telemetry" : "No Data Yet"}
            </Badge>
            <Button onClick={handleIngest} disabled={isIngesting} size="sm" className="gap-2">
              <RefreshCw className={`h-4 w-4 ${isIngesting ? "animate-spin" : ""}`} />
              {isIngesting ? "Running Pipeline..." : "Run Ingestion Pipeline"}
            </Button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Database className="h-4 w-4" /> Total Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalRecords.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-green-500" /> Verified
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.verified.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.totalRecords > 0 ? `${verifiedRatio}% of total` : "Awaiting ingestion"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" /> Needs Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{stats.needsReview.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" /> Rejected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{stats.rejected.toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Quality Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Data Quality Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Average Trust Score</span>
                  <span className="font-medium">
                    {stats.averageTrustScore !== null ? `${stats.averageTrustScore} / 100` : "Unavailable"}
                  </span>
                </div>
                <Progress value={stats.averageTrustScore ?? 0} className="h-2" />
              </div>

              <div className="space-y-3 pt-4 border-t">
                <div className="flex justify-between items-center text-sm">
                  <span>Data Completeness</span>
                  <span className="font-medium">{formatMetric(stats.qualityMetrics.completeness)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Data Validity</span>
                  <span className="font-medium">{formatMetric(stats.qualityMetrics.validity)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Source Reliability</span>
                  <span className="font-medium">{formatMetric(stats.qualityMetrics.sourceReliability)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Freshness Score</span>
                  <span className="font-medium">{formatMetric(stats.qualityMetrics.freshness)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Duplicate Rate</span>
                  <span className="font-medium">{formatMetric(stats.qualityMetrics.duplicateRate)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Anomaly Rate</span>
                  <span className="font-medium">{formatMetric(stats.qualityMetrics.anomalyRate)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pipeline Information */}
          <Card>
            <CardHeader>
              <CardTitle>Processing Pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative pl-6 space-y-6 border-l-2 border-muted ml-3">
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 h-4 w-4 rounded-full bg-primary ring-4 ring-background" />
                  <h4 className="font-semibold text-sm">1. Ingestion & Validation</h4>
                  <p className="text-sm text-muted-foreground mt-1">Filtering out structurally invalid records missing critical fields.</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 h-4 w-4 rounded-full bg-primary ring-4 ring-background" />
                  <h4 className="font-semibold text-sm">2. Cleaning & Normalization</h4>
                  <p className="text-sm text-muted-foreground mt-1">Standardizing skills, titles, and salary formats.</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 h-4 w-4 rounded-full bg-primary ring-4 ring-background" />
                  <h4 className="font-semibold text-sm">3. Duplicate & Anomaly Detection</h4>
                  <p className="text-sm text-muted-foreground mt-1">Resolving duplicates and flagging suspicious records.</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 h-4 w-4 rounded-full bg-green-500 ring-4 ring-background" />
                  <h4 className="font-semibold text-sm">4. Trusted Analytics Layer</h4>
                  <p className="text-sm text-muted-foreground mt-1">Only verified records influence career intelligence metrics.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="mt-12 space-y-4">
          <h2 className="font-display text-2xl font-bold">Processed Records Log</h2>
          {results.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                No processed pipeline logs recorded in this session yet. Click <strong>Run Ingestion Pipeline</strong> above to validate, deduplicate, and score incoming job market records.
              </CardContent>
            </Card>
          ) : (
            results.map((r, i) => (
              <Card key={r.rawJob.id || i} className={`border-l-4 ${r.status === 'VERIFIED' ? 'border-l-green-500' : r.status === 'REJECTED' ? 'border-l-red-500' : 'border-l-yellow-500'}`}>
                <CardHeader className="py-3">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg">{r.rawJob.title || 'Untitled Job'} at {r.rawJob.company || 'Unknown'}</CardTitle>
                    <Badge variant={r.status === 'VERIFIED' ? 'default' : r.status === 'REJECTED' ? 'destructive' : 'secondary'}>
                      {r.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="py-3 text-sm grid md:grid-cols-4 gap-4">
                  <div>
                    <p className="font-semibold text-muted-foreground mb-1">Trust Score</p>
                    <p className="text-2xl font-bold">{r.score?.final_trust_score ?? 'N/A'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-muted-foreground mb-1">Validation</p>
                    <p>{r.validation.status}</p>
                    {r.validation.issues.length > 0 && <p className="text-red-500 text-xs mt-1">{r.validation.issues[0].message}</p>}
                  </div>
                  <div>
                    <p className="font-semibold text-muted-foreground mb-1">Duplicates</p>
                    <p>{r.duplicateCheck?.status || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-muted-foreground mb-1">Cleaned Skills</p>
                    <p>{r.cleaned?.cleaned_skills?.join(', ') || 'None'}</p>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
