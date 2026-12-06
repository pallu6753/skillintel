import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDataset } from "@/hooks/use-dataset";
import { AlertTriangle, BookOpen, User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AtRiskPage() {
  const { data, isLoading } = useDataset();

  if (isLoading || !data) {
    return (
      <DashboardLayout>
        <div className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-96" /></div>
      </DashboardLayout>
    );
  }

  const atRisk = data.students.filter((s) => s.riskStatus === "at-risk");

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <div>
              <h1 className="font-display text-2xl font-bold">At-Risk Students</h1>
              <p className="text-muted-foreground text-sm">
                {atRisk.length} student(s) flagged for early academic &amp; placement intervention
              </p>
            </div>
          </div>
          <Link to="/academic-hub">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
              <BookOpen className="h-3.5 w-3.5" /> Curate Academic Study Support
            </Button>
          </Link>
        </div>

        <div className="space-y-3">
          {atRisk.length === 0 ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">No at-risk students detected.</CardContent></Card>
          ) : (
            atRisk.map((s) => {
              const lowGpa = s.gpa > 4 ? s.gpa < 6.0 : s.gpa > 0 && s.gpa < 2.5;
              return (
                <Card key={s.id} className="border-destructive/20">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {s.department} — GPA: {s.gpa > 0 ? s.gpa.toFixed(2) : "Pending"} | Attendance: {s.attendance.toFixed(0)}% | Quiz: {s.quizScore.toFixed(0)}%
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {lowGpa && <Badge variant="destructive">Low GPA</Badge>}
                      {s.attendance < 75 && <Badge variant="destructive">Low Attendance</Badge>}
                      {s.quizScore < 40 && <Badge variant="destructive">Low Quiz</Badge>}
                      <Link to={`/student/${s.id}`}>
                        <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                          <User className="h-3 w-3" /> Inspect Profile
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
