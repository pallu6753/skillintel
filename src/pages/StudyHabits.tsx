import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { computeStudyHubMetrics, type StudyHubMetrics } from "@/lib/academic/study-hub-service";
import { studyHabits } from "@/lib/mock-data";
import { FileText, Clock, Moon, Smartphone, Monitor, ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";

const habits = [
  { label: "Daily Study Hours", value: studyHabits.dailyStudyHours, max: 10, icon: Clock, unit: "hrs" },
  { label: "Sleep Hours", value: studyHabits.sleepHours, max: 10, icon: Moon, unit: "hrs" },
  { label: "Social Media", value: studyHabits.socialMediaUsage, max: 8, icon: Smartphone, unit: "hrs" },
  { label: "Online Learning", value: studyHabits.onlineLearningHours, max: 6, icon: Monitor, unit: "hrs" },
];

const recommendations = [
  { condition: studyHabits.dailyStudyHours < 5, message: "Increase daily study hours to at least 5 hours for better performance." },
  { condition: studyHabits.sleepHours < 7, message: "Aim for 7-8 hours of sleep for better cognitive function." },
  { condition: studyHabits.socialMediaUsage > 2, message: "Reduce social media usage to under 2 hours to improve focus." },
  { condition: studyHabits.onlineLearningHours < 2, message: "Dedicate at least 2 hours to structured online learning." },
];

export default function StudyHabits() {
  const { user } = useAuth();
  const userId = user?.id || "current";
  const [hubMetrics, setHubMetrics] = useState<StudyHubMetrics>(() =>
    computeStudyHubMetrics(userId)
  );

  useEffect(() => {
    const sync = () => setHubMetrics(computeStudyHubMetrics(userId));
    sync();
    window.addEventListener("skillintel_study_hub_updated", sync);
    return () => window.removeEventListener("skillintel_study_hub_updated", sync);
  }, [userId]);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-primary" />
            <div>
              <h1 className="font-display text-2xl font-bold">Study Habits &amp; Consistency</h1>
              <p className="text-muted-foreground text-sm">
                Track daily study patterns alongside Academic Study Hub subject &amp; PYQ reviews
              </p>
            </div>
          </div>
          <Link to="/academic-hub">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
              <BookOpen className="h-3.5 w-3.5" /> Open Academic Study Hub
            </Button>
          </Link>
        </div>

        {/* Live Academic Study Hub Sync Card */}
        <Card className="border-primary/25 bg-primary/[0.03]">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" /> Academic Study Hub Consistency
            </CardTitle>
            <CardDescription className="text-xs">
              Live progress across Subjects, PYQs, and Study Guides marked reviewed in the hub
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span>
                <strong>{hubMetrics.subjectsReviewed}/{hubMetrics.totalSubjects}</strong> Subjects •{" "}
                <strong>{hubMetrics.pyqsReviewed}/{hubMetrics.totalPyqs}</strong> PYQs •{" "}
                <strong>{hubMetrics.notesReviewed}/{hubMetrics.totalNotes}</strong> Notes
              </span>
              <span className="font-bold text-primary">{hubMetrics.consistencyPercent}%</span>
            </div>
            <Progress value={hubMetrics.consistencyPercent} className="h-2" />
          </CardContent>
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          {habits.map((h) => (
            <Card key={h.label}>
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <h.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{h.label}</p>
                    <p className="text-2xl font-display font-bold">{h.value} <span className="text-sm text-muted-foreground font-normal">{h.unit}</span></p>
                  </div>
                </div>
                <Progress value={(h.value / h.max) * 100} className="h-2" />
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Personalized Recommendations</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {recommendations.filter((r) => r.condition).map((r, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-lg border border-warning/20 bg-warning/5">
                <ArrowRight className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <p className="text-sm">{r.message}</p>
              </div>
            ))}
            {recommendations.filter((r) => r.condition).length === 0 && (
              <p className="text-sm text-muted-foreground">Great job! Your study habits look well-balanced.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
