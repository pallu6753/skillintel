import { useAuth } from "@/lib/auth-context";
import { DashboardBanner } from "@/components/DashboardBanner";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/StatCard";
import { ExternalIntegrations } from "@/components/ExternalIntegrations";
import { ReadinessSimulatorCard } from "@/components/ReadinessSimulatorCard";
import { AcademicPlacementBridgeCard } from "@/components/AcademicPlacementBridgeCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useDataset } from "@/hooks/use-dataset";
import { useNotificationStore } from "@/lib/notification-store";
import { useApplicationStore } from "@/lib/application-store";
import { usePlacementStore } from "@/lib/placement-store";
import { recommendCareers, predictJobReadiness } from "@/lib/career-engine";
import { getStudentProfile } from "@/lib/profile/student-profile-service";
import { computeStudyHubMetrics } from "@/lib/academic/study-hub-service";
import { GraduationCap, Target, Brain, BookOpen, Bell, TrendingUp, Briefcase, CheckCircle, XCircle, Clock, Send, Award, Mail, FileBadge, Rocket } from "lucide-react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";

const statusIcons: Record<string, React.ElementType> = {
  applied: Send,
  shortlisted: Clock,
  interview: Target,
  selected: CheckCircle,
  rejected: XCircle,
};

const statusColors: Record<string, BadgeProps["variant"]> = {
  applied: "default",
  shortlisted: "secondary",
  interview: "outline",
  selected: "default",
  rejected: "destructive",
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useDataset();
  const { notifications } = useNotificationStore();
  const { applications } = useApplicationStore();
  const { drives } = usePlacementStore();

  if (isLoading || !data) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const student =
    (user?.profileId ? data.students.find((s) => s.id === user.profileId) : null) ||
    data.students.find((s) => s.email?.toLowerCase() === user?.email?.toLowerCase()) ||
    data.students[0] ||
    null;

  const storedProfile = getStudentProfile(user?.id);

  // Derive genuine recent activity from applications, assessments, and notifications
  const recentActivity: { icon: React.ElementType; text: string; time: string }[] = [];
  if (applications.length > 0) {
    applications.slice(0, 2).forEach((app) => {
      recentActivity.push({
        icon: statusIcons[app.status] || Send,
        text: `${app.status.charAt(0).toUpperCase() + app.status.slice(1)} for ${app.role} at ${app.company}`,
        time: app.appliedDate || "Recent",
      });
    });
  }
  if ((student?.quizScore ?? 0) > 0) {
    recentActivity.push({
      icon: CheckCircle,
      text: `Recorded quiz readiness score — ${student!.quizScore}%`,
      time: "Assessment record",
    });
  }
  if ((student?.resumeScore ?? 0) > 0) {
    recentActivity.push({
      icon: Award,
      text: `Resume ATS check recorded — ${student!.resumeScore}%`,
      time: storedProfile?.resumeAnalysis?.fileName || "Resume record",
    });
  }
  if ((student?.codingScore ?? 0) > 0) {
    recentActivity.push({
      icon: BookOpen,
      text: `Coding evaluation score — ${student!.codingScore}%`,
      time: "Practice record",
    });
  }

  // Derive upcoming opportunities / events from open placement drives and student notifications
  const upcomingEvents: { title: string; date: string; type: string }[] = [
    ...drives
      .filter((d) => d.status === "open")
      .slice(0, 3)
      .map((d) => ({
        title: `${d.company} — ${d.role}`,
        date: d.deadline || "Open Application",
        type: "Hiring Drive",
      })),
    ...notifications
      .filter((n) => n.targetRole === "all" || n.targetRole === "student")
      .slice(0, 2)
      .map((n) => ({
        title: n.title,
        date: n.date,
        type: "Notice",
      })),
  ].slice(0, 4);

  // If no matching student profile found, show empty state with add data option
  if (!student) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <DashboardBanner
            icon={GraduationCap}
            title={`Welcome, ${user?.name}`}
            description="Your profile is being set up. Add your data to get started."
          />
          <Card>
            <CardContent className="p-8 text-center">
              <GraduationCap className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-display text-lg font-semibold">No Data Available</h3>
              <p className="text-sm text-muted-foreground mt-2 mb-4">
                Your academic performance, skills, and job readiness data will appear here once recorded.
              </p>
              <Link to="/settings">
                <Button>Add Profile Data</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const visibleNotifications = notifications.filter(
    (n) => n.targetRole === "all" || n.targetRole === "student"
  );
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;

  const levelToScore: Record<string, number> = { Beginner: 33, Intermediate: 66, Advanced: 100 };
  const skillRadarData = student.skills.map((s) => ({ skill: s.name, score: levelToScore[s.level] }));

  const academicData = [
    { metric: "Attendance", value: student.attendance },
    { metric: "Assignment", value: student.assignmentScore },
    { metric: "Quiz", value: student.quizScore },
    { metric: "Exam", value: student.examScore },
  ];

  const studentSkillNames = student.skills.map((s) => s.name);
  const careers = recommendCareers(studentSkillNames).slice(0, 3);
  const prediction = predictJobReadiness(student);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <DashboardBanner
          icon={GraduationCap}
          title={`Welcome back, ${student.name}`}
          description="Your profile is up to date — track your skills, readiness score, and career applications."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="My GPA" value={student.gpa > 0 ? student.gpa.toFixed(2) : "Pending"} icon={GraduationCap} />
          <StatCard title="AI Readiness" value={`${prediction.score}%`} icon={TrendingUp} />
          <StatCard title="My Skills" value={student.skills.length} icon={Brain} />
          <StatCard title="My Attendance" value={student.attendance > 0 ? `${student.attendance.toFixed(0)}%` : "Pending"} icon={BookOpen} />
        </div>

        {/* ML Prediction Card */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="text-center">
              <p className="text-4xl font-display font-bold text-primary">{prediction.score}%</p>
              <Badge variant={prediction.label === "Ready for Placement" ? "default" : "destructive"} className="mt-1">
                {prediction.label}
              </Badge>
              <p className="text-xs text-muted-foreground mt-1">AI Job Readiness</p>
            </div>
            <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {prediction.factors.slice(0, 4).map((f) => (
                <div key={f.name} className="text-center p-2 rounded-lg bg-background border">
                  <p className="text-sm font-bold">{f.contribution}</p>
                  <p className="text-xs text-muted-foreground">{f.name}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <ReadinessSimulatorCard
          currentScore={prediction.score}
          careerStage="student"
          factors={prediction.factors}
        />

        <AcademicPlacementBridgeCard
          activeRole="student"
          metrics={{
            totalStudents: data.students.length,
            atRiskStudents: data.students.filter((s) => s.riskStatus === "at-risk").length,
            placementReadyStudents: data.students.filter((s) => s.jobReadyScore >= 70).length,
            openDrives: drives.filter((d) => d.status === "open").length,
            studyConsistencyPercent: computeStudyHubMetrics(user?.id || "current").consistencyPercent,
            studentReadinessScore: prediction.score,
          }}
        />

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="font-display text-lg">My Academic Scores</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={academicData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="metric" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Score" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-display text-lg">My Skill Proficiency</CardTitle></CardHeader>
            <CardContent>
              {skillRadarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={skillRadarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar name="Score" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground">No skills recorded yet.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader><CardTitle className="font-display text-lg">My Skills</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {student.skills.map((s) => (
                <div key={s.name} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{s.name}</span>
                  <Badge variant={s.level === "Advanced" ? "default" : s.level === "Intermediate" ? "secondary" : "outline"}>
                    {s.level}
                  </Badge>
                </div>
              ))}
              {student.skills.length === 0 && <p className="text-sm text-muted-foreground">No skills recorded.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-display text-lg">Career Matches</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {careers.map((c) => (
                <div key={c.role}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{c.icon} {c.role}</span>
                    <span className="text-muted-foreground">{c.matchScore}%</span>
                  </div>
                  <Progress value={c.matchScore} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Job Applications instead of just notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Briefcase className="h-4 w-4" /> My Applications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {applications.length === 0 ? (
                <p className="text-sm text-muted-foreground">No applications yet.</p>
              ) : (
                applications.slice(0, 4).map((app) => {
                  const Icon = statusIcons[app.status] || Send;
                  return (
                    <div key={app.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{app.company}</p>
                          <p className="text-xs text-muted-foreground">{app.role}</p>
                        </div>
                      </div>
                      <Badge variant={statusColors[app.status] ?? "outline"}>{app.status}</Badge>
                    </div>
                  );
                })
              )}
              {applications.length > 0 && (
                <Link to="/applications" className="block">
                  <Button variant="ghost" size="sm" className="w-full text-xs">View All Applications</Button>
                </Link>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Notifications row */}
        {visibleNotifications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Bell className="h-4 w-4" /> Notifications
                {unreadCount > 0 && <Badge variant="destructive" className="text-xs">{unreadCount}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {visibleNotifications.slice(0, 4).map((n) => (
                  <div key={n.id} className={`p-3 rounded-lg border text-sm ${!n.read ? "bg-primary/5 border-primary/20" : ""}`}>
                    <p className="font-medium">{n.title}</p>
                    <p className="text-muted-foreground text-xs mt-1">{n.date}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Activity & Upcoming Events */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Clock className="h-4 w-4" /> Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recent activity recorded yet. Complete a quiz, coding problem, or upload your resume to start logging verified progress.
                </p>
              ) : (
                recentActivity.map((a) => {
                  const Icon = a.icon;
                  return (
                    <div key={a.text} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/40">
                      <Icon className="h-4 w-4 text-primary mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm">{a.text}</p>
                        <p className="text-xs text-muted-foreground">{a.time}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Target className="h-4 w-4" /> Upcoming Opportunities & Notices
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No active hiring drives or upcoming placement notices are scheduled right now.
                </p>
              ) : (
                upcomingEvents.map((e) => (
                  <div key={e.title} className="flex items-center justify-between p-3 rounded-lg border">
                    <div>
                      <p className="text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.date}</p>
                    </div>
                    <Badge variant="outline">{e.type}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dynamic Profile & Resume Highlights */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <FileBadge className="h-4 w-4" /> Profile & Resume Highlights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm font-medium text-primary">
                {student.department} Student (Semester {student.semester || "N/A"}) •{" "}
                {student.riskStatus === "safe"
                  ? "Placement Ready Track"
                  : student.riskStatus === "moderate"
                  ? "Progressing Toward Readiness"
                  : "Priority Academic Support Track"}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {storedProfile?.resumeAnalysis?.extractedTextSnippet
                  ? storedProfile.resumeAnalysis.extractedTextSnippet
                  : student.gpa > 0
                  ? `Academic CGPA: ${student.gpa.toFixed(2)} • ${student.projectsCompleted} Projects • ${student.internshipsCompleted} Internships`
                  : "Upload your resume in Resume Analyzer to sync verified highlights, projects, and ATS score."}
              </p>
              <div className="flex flex-wrap gap-3 mt-3 text-xs text-muted-foreground">
                {student.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {student.email}
                  </span>
                )}
                {storedProfile?.resumeAnalysis?.fileName && (
                  <span className="flex items-center gap-1">
                    <FileBadge className="h-3 w-3" />
                    {storedProfile.resumeAnalysis.fileName} (ATS {storedProfile.resumeAnalysis.atsScore}%)
                  </span>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" /> Academic Record
                </h4>
                <div className="space-y-2">
                  <div className="text-sm border-l-2 border-primary/40 pl-3">
                    <p className="font-medium">{student.department || "Department Pending"}</p>
                    <p className="text-xs text-muted-foreground">
                      Semester {student.semester || "N/A"} • GPA: {student.gpa > 0 ? student.gpa.toFixed(2) : "Pending"}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Briefcase className="h-4 w-4" /> Internships ({student.internshipsCompleted})
                </h4>
                <div className="space-y-2">
                  {storedProfile?.internships && storedProfile.internships.length > 0 ? (
                    storedProfile.internships.map((i, idx) => (
                      <div key={`${i.role}-${idx}`} className="text-sm border-l-2 border-primary/40 pl-3">
                        <p className="font-medium">{i.role}</p>
                        <p className="text-xs text-muted-foreground">
                          {i.company} {i.duration ? `• ${i.duration}` : ""}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {student.internshipsCompleted > 0
                        ? `${student.internshipsCompleted} internship(s) recorded on roster. Upload resume for detailed role breakdown.`
                        : "Pending / No internships recorded yet."}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Rocket className="h-4 w-4" /> Key Projects ({student.projectsCompleted})
                </h4>
                {storedProfile?.projects && storedProfile.projects.length > 0 ? (
                  <ul className="space-y-1 text-sm">
                    {storedProfile.projects.map((p, idx) => (
                      <li key={`${p.title}-${idx}`} className="text-muted-foreground">
                        • {p.title}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {student.projectsCompleted > 0
                      ? `${student.projectsCompleted} project(s) recorded on roster. Upload resume to list project titles.`
                      : "Pending / Add projects via Resume Analyzer or Settings."}
                  </p>
                )}
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Award className="h-4 w-4" /> Assessment Readiness
                </h4>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  <li>• Coding Assessment: {student.codingScore > 0 ? `${student.codingScore}%` : "Not Assessed"}</li>
                  <li>• Quiz Score: {student.quizScore > 0 ? `${student.quizScore}%` : "Not Assessed"}</li>
                  <li>• Resume ATS Score: {student.resumeScore > 0 ? `${student.resumeScore}%` : "Not Uploaded"}</li>
                </ul>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <FileBadge className="h-4 w-4" /> Certifications
              </h4>
              {storedProfile?.certifications && storedProfile.certifications.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {storedProfile.certifications.map((c) => (
                    <Badge key={c} variant="secondary" className="text-xs">
                      {c}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No certifications uploaded yet. Sync your resume or complete credentials in Settings.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <ExternalIntegrations />
      </div>
    </DashboardLayout>
  );
}

