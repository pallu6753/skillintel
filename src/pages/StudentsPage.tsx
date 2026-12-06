import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDataset } from "@/hooks/use-dataset";
import { predictJobReadiness } from "@/lib/career-engine";
import { Users, Search, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

function csvCell(val: string | number): string {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export default function StudentsPage() {
  const { data, isLoading } = useDataset();
  const [search, setSearch] = useState("");
  const [minGpa, setMinGpa] = useState<string>("all");
  const [minAttendance, setMinAttendance] = useState<string>("all");
  const [minReadiness, setMinReadiness] = useState<string>("all");
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  const perPage = 20;

  const enrichedStudents = useMemo(() => {
    if (!data?.students) return [];
    return data.students.map((s) => ({
      ...s,
      computedReadiness: predictJobReadiness(s).score,
    }));
  }, [data]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const gpaCut = minGpa === "all" ? 0 : Number(minGpa);
    const attCut = minAttendance === "all" ? 0 : Number(minAttendance);
    const readyCut = minReadiness === "all" ? 0 : Number(minReadiness);

    return enrichedStudents.filter((s) => {
      const matchesText =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      const matchesGpa = s.gpa >= gpaCut;
      const matchesAtt = s.attendance >= attCut;
      const matchesReady = Math.max(s.computedReadiness, s.jobReadyScore) >= readyCut;
      return matchesText && matchesGpa && matchesAtt && matchesReady;
    });
  }, [enrichedStudents, search, minGpa, minAttendance, minReadiness]);

  if (isLoading || !data) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96" />
        </div>
      </DashboardLayout>
    );
  }

  const { students } = data;
  const paged = filtered.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("No students match the current shortlist filters.");
      return;
    }
    const headers = [
      "Student ID",
      "Full Name",
      "Department",
      "Email",
      "GPA / CGPA",
      "Attendance (%)",
      "SkillIntel Readiness (%)",
      "Risk Status",
      "Verified Skills",
    ];
    const rows = filtered.map((s) => [
      csvCell(s.id),
      csvCell(s.name),
      csvCell(s.department),
      csvCell(s.email),
      csvCell(s.gpa.toFixed(2)),
      csvCell(s.attendance.toFixed(1)),
      csvCell(Math.max(s.computedReadiness, s.jobReadyScore)),
      csvCell(s.riskStatus),
      csvCell(s.skills.map((sk) => sk.name).join("; ")),
    ]);
    const csvContent = [headers.map(csvCell).join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `skillintel_shortlist_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} shortlisted student(s) to CSV.`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-primary" />
            <div>
              <h1 className="font-display text-2xl font-bold">Students & Placement Shortlist</h1>
              <p className="text-muted-foreground text-sm">
                {students.length} institutional records · Filter by CGPA, attendance &amp; readiness or export CSV shortlist
              </p>
            </div>
          </div>
          <Button onClick={handleExportCsv} size="sm" className="gap-2">
            <Download className="h-4 w-4" /> Export Shortlist CSV ({filtered.length})
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <CardTitle className="font-display text-lg">
                Filtered Cohort ({filtered.length}/{students.length})
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search name, ID, or dept..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
                <Select value={minGpa} onValueChange={(v) => { setMinGpa(v); setPage(0); }}>
                  <SelectTrigger className="w-[130px] h-9 text-xs">
                    <SelectValue placeholder="Min CGPA" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CGPA</SelectItem>
                    <SelectItem value="7">CGPA ≥ 7.0</SelectItem>
                    <SelectItem value="7.5">CGPA ≥ 7.5</SelectItem>
                    <SelectItem value="8">CGPA ≥ 8.0</SelectItem>
                    <SelectItem value="8.5">CGPA ≥ 8.5</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={minAttendance} onValueChange={(v) => { setMinAttendance(v); setPage(0); }}>
                  <SelectTrigger className="w-[145px] h-9 text-xs">
                    <SelectValue placeholder="Min Attendance" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Attendance</SelectItem>
                    <SelectItem value="75">Attendance ≥ 75%</SelectItem>
                    <SelectItem value="80">Attendance ≥ 80%</SelectItem>
                    <SelectItem value="85">Attendance ≥ 85%</SelectItem>
                    <SelectItem value="90">Attendance ≥ 90%</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={minReadiness} onValueChange={(v) => { setMinReadiness(v); setPage(0); }}>
                  <SelectTrigger className="w-[145px] h-9 text-xs">
                    <SelectValue placeholder="Min Readiness" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Readiness</SelectItem>
                    <SelectItem value="50">Readiness ≥ 50%</SelectItem>
                    <SelectItem value="60">Readiness ≥ 60%</SelectItem>
                    <SelectItem value="70">Readiness ≥ 70%</SelectItem>
                    <SelectItem value="80">Readiness ≥ 80%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium text-muted-foreground">ID</th>
                    <th className="text-left p-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left p-3 font-medium text-muted-foreground">Department</th>
                    <th className="text-left p-3 font-medium text-muted-foreground">GPA</th>
                    <th className="text-left p-3 font-medium text-muted-foreground">Attendance</th>
                    <th className="text-left p-3 font-medium text-muted-foreground">Readiness</th>
                    <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((s) => {
                    const readyScore = Math.max(s.computedReadiness, s.jobReadyScore);
                    return (
                      <tr
                        key={s.id}
                        onClick={() => navigate(`/student/${s.id}`)}
                        className="border-b last:border-0 hover:bg-muted/50 cursor-pointer transition-colors"
                      >
                        <td className="p-3 text-muted-foreground">{s.id}</td>
                        <td className="p-3 font-medium text-primary">{s.name}</td>
                        <td className="p-3 text-muted-foreground">{s.department}</td>
                        <td className="p-3">{s.gpa > 0 ? s.gpa.toFixed(2) : "Pending"}</td>
                        <td className="p-3">{s.attendance > 0 ? `${s.attendance.toFixed(0)}%` : "Pending"}</td>
                        <td className="p-3 font-semibold">{readyScore.toFixed(0)}%</td>
                        <td className="p-3">
                          <Badge variant={s.riskStatus === "safe" ? "default" : s.riskStatus === "moderate" ? "secondary" : "destructive"}>
                            {s.riskStatus}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                  {paged.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-sm text-muted-foreground">
                        No students match the selected CGPA, attendance, and readiness filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
              <span>
                Showing {filtered.length === 0 ? 0 : page * perPage + 1}–{Math.min((page + 1) * perPage, filtered.length)} of {filtered.length}
              </span>
              <div className="flex gap-2">
                <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} className="px-3 py-1 rounded border disabled:opacity-50">Prev</button>
                <button onClick={() => setPage(Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1} className="px-3 py-1 rounded border disabled:opacity-50">Next</button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
