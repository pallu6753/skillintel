import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardBanner } from "@/components/DashboardBanner";
import { StatCard } from "@/components/StatCard";
import { ReadinessSimulatorCard } from "@/components/ReadinessSimulatorCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import {
  loadCareerProfile,
  type CareerProfileRecord,
} from "@/lib/profile/career-profile-service";
import { calculateFresherReadiness } from "@/lib/readiness-engines";
import { discoverJobsForCareerProfile } from "@/lib/job-discovery/matching-engine";
import { recommendCareers } from "@/lib/career-engine";
import {
  UserCheck,
  Target,
  FileText,
  Brain,
  Code2,
  Mic,
  BookOpen,
  Briefcase,
  ClipboardList,
  Bot,
  ShieldCheck,
  ArrowRight,
  GraduationCap,
  Award,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

export default function FresherDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<CareerProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadCareerProfile(user.id, "fresher", user.email, user.name).then((res) => {
      if (active) {
        setProfile(res);
        setLoading(false);
      }
    });

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.userId === user.id && detail?.profile) {
        setProfile(detail.profile);
      }
    };
    window.addEventListener("skillintel_career_profile_updated", onUpdated);
    return () => {
      active = false;
      window.removeEventListener("skillintel_career_profile_updated", onUpdated);
    };
  }, [user]);

  const readiness = useMemo(
    () => (profile ? calculateFresherReadiness(profile) : null),
    [profile]
  );

  const recommendedJobs = useMemo(
    () => (profile ? discoverJobsForCareerProfile(profile) : []),
    [profile]
  );

  const careerPaths = useMemo(() => {
    if (!profile) return [];
    const allSkills = [...profile.technicalSkills, ...profile.softSkills];
    return recommendCareers(allSkills).slice(0, 3);
  }, [profile]);

  if (loading || !profile || !readiness) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const allMissingSkills = Array.from(
    new Set(recommendedJobs.flatMap((j) => j.match.missingSkills))
  ).slice(0, 6);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <DashboardBanner
          icon={UserCheck}
          title={`Welcome, ${profile.fullName || user?.name}`}
          description={
            profile.headline ||
            `${profile.graduationDegree || "Recent Graduate"} • Fresher Career Pathway`
          }
          actions={
            <div className="flex flex-wrap gap-2">
              <Link to="/onboarding?stage=fresher&mode=edit&reason=update">
                <Button variant="outline" size="sm">
                  Edit Career Profile
                </Button>
              </Link>
              <Link to="/ai-copilot">
                <Button size="sm" className="gap-1.5">
                  <Bot className="h-4 w-4" /> AI Career Assistant
                </Button>
              </Link>
            </div>
          }
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Fresher Readiness"
            value={`${readiness.score}/100`}
            subtitle={readiness.label}
            icon={Target}
          />
          <StatCard
            title="Profile Completion"
            value={`${readiness.profileCompleteness}%`}
            subtitle={`${profile.projects.length} project(s) • ${profile.certifications.length} cert(s)`}
            icon={GraduationCap}
          />
          <StatCard
            title="Resume ATS Score"
            value={profile.atsScore !== null ? `${profile.atsScore}%` : "Pending"}
            subtitle={profile.resumeFileName || "Upload resume to score"}
            icon={FileText}
          />
          <StatCard
            title="Matched Roles"
            value={recommendedJobs.filter((j) => j.match.overallScore >= 60).length}
            subtitle={`${recommendedJobs.length} fresher opportunities evaluated`}
            icon={Briefcase}
          />
        </div>

        {/* Readiness Breakdown + Career Paths / Learning Roadmap */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Explainable Fresher Readiness Breakdown</CardTitle>
                  <CardDescription className="text-xs">{readiness.summary}</CardDescription>
                </div>
                <Badge variant={readiness.score >= 70 ? "default" : "secondary"}>
                  {readiness.score}/100
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {readiness.factors.map((f) => (
                <div key={f.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium flex items-center gap-1.5">
                      {f.status === "Assessed" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                      )}
                      {f.name}
                    </span>
                    <span className="text-muted-foreground">
                      <strong className="text-foreground">{f.contribution}</strong>/{f.maxPoints} pts{" "}
                      <Badge variant="outline" className="ml-1 text-[10px] py-0">
                        {f.status}
                      </Badge>
                    </span>
                  </div>
                  <Progress value={f.value} className="h-1.5" />
                  <p className="text-[11px] text-muted-foreground">{f.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> Skill Gap & Roadmap
              </CardTitle>
              <CardDescription className="text-xs">
                Focus areas based on entry-level market demand
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-semibold mb-2">Your Skills ({profile.technicalSkills.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.technicalSkills.length > 0 ? (
                    profile.technicalSkills.map((s) => (
                      <Badge key={s} variant="secondary" className="text-[11px]">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No technical skills added yet.</span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-2">Priority Skills to Close Gaps</p>
                <div className="flex flex-wrap gap-1.5">
                  {allMissingSkills.length > 0 ? (
                    allMissingSkills.map((s) => (
                      <Badge key={s} variant="outline" className="text-[11px] border-amber-500/40 text-amber-600 dark:text-amber-400">
                        + {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">All target skills covered!</span>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t space-y-2">
                <p className="text-xs font-semibold">Top Aligned Career Tracks</p>
                {careerPaths.map((cp) => (
                  <div key={cp.role} className="flex items-center justify-between text-xs p-2 rounded bg-muted/40">
                    <span>{cp.icon} {cp.role}</span>
                    <Badge variant="secondary" className="text-[10px]">{cp.matchScore}%</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* What-If Readiness Simulator */}
        <ReadinessSimulatorCard
          currentScore={readiness.score}
          careerStage="fresher"
          factors={readiness.factors}
        />

        {/* Fresher Opportunities: Entry-Level, Graduate Trainee & Internships */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Recommended Entry-Level, Graduate Trainee & Internship Roles</CardTitle>
              <CardDescription className="text-xs">
                Ranked deterministically for freshers with verified trust status
              </CardDescription>
            </div>
            <Link to="/applications">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <ClipboardList className="h-3.5 w-3.5" /> Application Tracker
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              {recommendedJobs.slice(0, 4).map((job) => (
                <div key={job.id} className="p-4 rounded-xl border bg-card/50 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm">{job.title}</h4>
                        <p className="text-xs text-muted-foreground">
                          {job.company} • {job.location} • {job.employmentType || job.workArrangement}
                        </p>
                      </div>
                      <Badge variant={job.match.overallScore >= 75 ? "default" : "secondary"}>
                        {job.match.overallScore}% Fit
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{job.match.explanation}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      <Badge variant="outline" className="text-[10px] gap-1">
                        <ShieldCheck className="h-3 w-3 text-primary" />
                        {job.verificationStatus || "VERIFIED"} ({job.sourceAttribution.trustScore}/100)
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {job.match.eligibilityStatus}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-[11px] text-muted-foreground">
                      {job.match.missingSkills.length > 0
                        ? `Missing: ${job.match.missingSkills.slice(0, 2).join(", ")}`
                        : "All required skills matched"}
                    </span>
                    <Link to={`/application-workspace/${job.id}`}>
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1">
                        Prepare & Apply <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Preparation & Assessment Shortcuts */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Resume Analyzer", to: "/resume-analyzer", icon: FileText },
            { label: "Skill Assessment", to: "/skills-db", icon: Brain },
            { label: "Coding Practice", to: "/coding-practice", icon: Code2 },
            { label: "Aptitude Prep", to: "/quiz/aptitude", icon: BookOpen },
            { label: "Interview Simulator", to: "/interview-simulator", icon: Mic },
            { label: "Career Intel", to: "/career", icon: Award },
          ].map((item) => (
            <Link key={item.to} to={item.to}>
              <Card className="hover:border-primary/40 transition-colors h-full">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  <item.icon className="h-5 w-5 text-primary" />
                  <span className="text-xs font-medium">{item.label}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
