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
import { calculateProfessionalReadiness } from "@/lib/readiness-engines";
import { discoverJobsForCareerProfile } from "@/lib/job-discovery/matching-engine";
import {
  Briefcase,
  Target,
  FileText,
  TrendingUp,
  Award,
  Mic,
  ClipboardList,
  Bot,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Brain,
  Clock,
  Sparkles,
} from "lucide-react";

export default function ProfessionalDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<CareerProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadCareerProfile(user.id, "professional", user.email, user.name).then((res) => {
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
    () => (profile ? calculateProfessionalReadiness(profile) : null),
    [profile]
  );

  const recommendedJobs = useMemo(
    () => (profile ? discoverJobsForCareerProfile(profile) : []),
    [profile]
  );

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

  const missingUpskilling = Array.from(
    new Set(recommendedJobs.flatMap((j) => j.match.missingSkills))
  ).slice(0, 6);
  const safeExperienceYears = Number.isFinite(profile.totalExperienceYears)
    ? profile.totalExperienceYears
    : 0;
  const preferredRolesList = profile.preferences.preferredRoles;
  const workModesText =
    profile.preferences.workArrangements.length > 0
      ? profile.preferences.workArrangements.join(", ")
      : "Pending Information";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <DashboardBanner
          icon={Briefcase}
          title={`Welcome, ${profile.fullName || user?.name}`}
          description={
            profile.headline ||
            `${profile.currentDesignation || "Working Professional"}${
              profile.currentCompany ? ` @ ${profile.currentCompany}` : ""
            } • ${safeExperienceYears} yrs experience`
          }
          actions={
            <div className="flex flex-wrap gap-2">
              <Link to="/onboarding?stage=professional&mode=edit&reason=update">
                <Button variant="outline" size="sm">
                  Update Career Profile
                </Button>
              </Link>
              <Link to="/ai-copilot">
                <Button size="sm" className="gap-1.5">
                  <Bot className="h-4 w-4" /> AI Career Strategist
                </Button>
              </Link>
            </div>
          }
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Career Growth Index"
            value={`${readiness.score}/100`}
            subtitle={readiness.label}
            icon={TrendingUp}
          />
          <StatCard
            title="Total Experience"
            value={`${safeExperienceYears} yrs`}
            subtitle={profile.industry || "Pending Industry Details"}
            icon={Briefcase}
          />
          <StatCard
            title="Resume & ATS"
            value={profile.atsScore !== null ? `${profile.atsScore}%` : "Pending Information"}
            subtitle={profile.resumeFileName || "Upload resume to scan impact"}
            icon={FileText}
          />
          <StatCard
            title="Switch / Senior Matches"
            value={recommendedJobs.filter((j) => j.match.overallScore >= 60).length}
            subtitle={`${profile.achievements.length} quantified outcome(s)`}
            icon={Target}
          />
        </div>

        {/* Career Transition & Compensation Alignment */}
        <Card className="border-primary/20 bg-primary/[0.02]">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Role Transition &amp; Executive Alignment</CardTitle>
                <CardDescription className="text-xs">
                  {profile.careerGoals || "Define your target promotion or domain pivot direction in profile onboarding."}
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs">
                {profile.employmentStatus || "Currently Employed"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2">
            <div className="p-2.5 rounded-lg border bg-background/70">
              <p className="text-muted-foreground">Target Pivot Role(s)</p>
              <p className="font-semibold mt-0.5 truncate">
                {preferredRolesList.length > 0 ? preferredRolesList.join(", ") : "Pending Information"}
              </p>
            </div>
            <div className="p-2.5 rounded-lg border bg-background/70">
              <p className="text-muted-foreground">Notice Period</p>
              <p className="font-semibold mt-0.5">
                {profile.preferences.noticePeriodDays !== undefined && profile.preferences.noticePeriodDays !== null
                  ? `${profile.preferences.noticePeriodDays} days`
                  : "Pending Information"}
              </p>
            </div>
            <div className="p-2.5 rounded-lg border bg-background/70">
              <p className="text-muted-foreground">Work Arrangement</p>
              <p className="font-semibold mt-0.5">{workModesText}</p>
            </div>
            <div className="p-2.5 rounded-lg border bg-background/70">
              <p className="text-muted-foreground">Expected Compensation</p>
              <p className="font-semibold mt-0.5">
                {profile.preferences.expectedSalaryMin
                  ? `${profile.preferences.salaryCurrency || "INR"} ${profile.preferences.expectedSalaryMin.toLocaleString()}+`
                  : "Pending Information"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Readiness Breakdown + Experience Timeline */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Professional Readiness & Promotion Model</CardTitle>
                  <CardDescription className="text-xs">{readiness.summary}</CardDescription>
                </div>
                <Badge variant={readiness.score >= 75 ? "default" : "secondary"}>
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
                <Clock className="h-4 w-4 text-primary" /> Experience & Upskilling
              </CardTitle>
              <CardDescription className="text-xs">
                {profile.careerGoals || "Role transition & leadership trajectory"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2.5">
                {profile.experiences.length > 0 ? (
                  profile.experiences.map((exp, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border bg-muted/30 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{exp.designation}</span>
                        {exp.isCurrent && (
                          <Badge variant="default" className="text-[10px] py-0">
                            Current
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground">
                        {exp.company || "Confidential"} {exp.startDate ? `• ${exp.startDate}${exp.endDate ? ` – ${exp.endDate}` : " – Present"}` : ""}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No roles added yet.</p>
                )}
              </div>

              <div className="pt-2 border-t space-y-2">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" /> Upskilling Priorities
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingUpskilling.length > 0 ? (
                    missingUpskilling.map((s) => (
                      <Badge key={s} variant="outline" className="text-[11px] border-amber-500/40 text-amber-600 dark:text-amber-400">
                        + {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">Your stack meets all listed role requirements.</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* What-If Readiness Simulator */}
        <ReadinessSimulatorCard
          currentScore={readiness.score}
          careerStage="professional"
          factors={readiness.factors}
        />

        {/* Experienced / Senior / Switch Opportunities */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Job-Switch, Senior & Career-Transition Opportunities</CardTitle>
              <CardDescription className="text-xs">
                Evaluated against your experience depth, skills, and role transition preferences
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
              {recommendedJobs.map((job) => (
                <div key={job.id} className="p-4 rounded-xl border bg-card/50 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm">{job.title}</h4>
                        <p className="text-xs text-muted-foreground">
                          {job.company} • {job.location} • {job.minExperienceYears ? `${job.minExperienceYears}+ yrs exp` : job.workArrangement}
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
                        ? `Upskill: ${job.match.missingSkills.slice(0, 2).join(", ")}`
                        : "Ready for transition"}
                    </span>
                    <Link to={`/application-workspace/${job.id}`}>
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1">
                        Prepare Application <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Tools */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Resume & ATS Analyzer", to: "/resume-analyzer", icon: FileText },
            { label: "Skill Gap Analysis", to: "/skill-gap", icon: Target },
            { label: "Skills Assessment", to: "/skills-db", icon: Brain },
            { label: "Leadership & Mock Prep", to: "/interview-simulator", icon: Mic },
            { label: "Career Intelligence", to: "/career", icon: Award },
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
