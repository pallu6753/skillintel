import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  Building,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Linkedin,
  ExternalLink,
} from "lucide-react";
import {
  verifiedJobPool,
  calculateJobMatch,
  matchCareerProfileToJob,
  type JobOpportunity,
  type ProfileJobMatch,
} from "@/lib/job-discovery/matching-engine";
import { starterBundle } from "@/lib/ai/starter-bundle-service";
import { createApplication } from "@/lib/application-engine/api";
import { useAuth } from "@/lib/auth-context";
import { getDirectJobApplyLinks } from "@/lib/job-discovery";
import { getStudentProfile, profileToStudentFull } from "@/lib/profile/student-profile-service";
import { loadCareerProfile, type CareerProfileRecord } from "@/lib/profile/career-profile-service";
import { toast } from "sonner";

function resolveOfflineJobById(jobId: string): JobOpportunity | null {
  const poolMatch = verifiedJobPool.find((j) => j.id === jobId);
  if (poolMatch) return poolMatch;

  const starter = starterBundle.jobPostings.find((j) => j.job_id === jobId);
  if (starter) {
    return {
      id: starter.job_id,
      title: starter.title,
      company: starter.company,
      location: starter.location,
      workArrangement: "Hybrid",
      requiredSkills: starter.required_skills || ["Python", "SQL"],
      verificationStatus: "NEEDS_REVIEW",
      source: "demo",
      sourceAttribution: {
        sourceName: "Starter Bundle Sample Posting",
        trustScore: 85,
        verifiedAt: "2026-10-01",
        complianceNote: "Synthetic sample opportunity for evaluation.",
      },
      description: "Structured evaluation job record from the SkillIntel starter dataset.",
      applyUrl: starter.application_url || undefined,
    };
  }
  return null;
}

export default function JobDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id || "current";
  const isJobSeeker = user?.role === "job_seeker";

  const [job, setJob] = useState<JobOpportunity | null>(null);
  const [careerProfile, setCareerProfile] = useState<CareerProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isJobSeeker && user) {
      const stage = user.careerStage === "professional" ? "professional" : "fresher";
      loadCareerProfile(user.id, stage, user.email, user.name).then(setCareerProfile);
    }
  }, [isJobSeeker, user]);

  useEffect(() => {
    let active = true;
    async function loadJob() {
      if (!id) {
        setLoading(false);
        return;
      }

      const fallback = resolveOfflineJobById(id);

      // Query Supabase with a short timeout so offline environments fall back smoothly
      try {
        const queryPromise = supabase
          .from("raw_job_records")
          .select("*, job_cleaning_results(*), job_quality_scores(*)")
          .eq("id", id)
          .maybeSingle();

        const timeoutPromise = new Promise<{ data: null; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: null, error: new Error("timeout") }), 1200)
        );

        const { data } = await Promise.race([queryPromise, timeoutPromise]);

        if (active && data) {
          const cleaningArr = Array.isArray(data.job_cleaning_results)
            ? data.job_cleaning_results
            : data.job_cleaning_results
            ? [data.job_cleaning_results]
            : [];
          const scoreArr = Array.isArray(data.job_quality_scores)
            ? data.job_quality_scores
            : data.job_quality_scores
            ? [data.job_quality_scores]
            : [];

          const cleaned = cleaningArr[0];
          const score = scoreArr[0];
          const rawPayload =
            data.raw_payload && typeof data.raw_payload === "object"
              ? (data.raw_payload as Record<string, unknown>)
              : {};

          setJob({
            id: data.id,
            title: cleaned?.cleaned_title || data.title,
            company: cleaned?.cleaned_company || data.company || "Company Pending Verification",
            location: cleaned?.cleaned_location || data.location || "Location Not Specified",
            workArrangement: "Hybrid",
            requiredSkills: cleaned?.cleaned_skills || data.raw_skills || [],
            minExperienceYears: cleaned?.normalized_experience_min ?? undefined,
            verificationStatus: (score?.verification_status as JobOpportunity["verificationStatus"]) || "NEEDS_REVIEW",
            source: "trust_engine",
            sourceAttribution: {
              sourceName: "SkillIntel Trust Engine Database",
              trustScore: Number(score?.final_trust_score ?? 0),
              verifiedAt: score?.last_verified_at?.split("T")[0] || new Date().toISOString().split("T")[0],
            },
            description:
              typeof rawPayload.description === "string"
                ? rawPayload.description
                : "Verified opportunity retrieved from the SkillIntel database.",
            applyUrl: data.source_url || undefined,
          });
          setLoading(false);
          return;
        }
      } catch {
        // Fallback below
      }

      if (active) {
        setJob(fallback);
        setLoading(false);
      }
    }

    loadJob();
    return () => {
      active = false;
    };
  }, [id]);

  const studentProfile = useMemo(() => getStudentProfile(userId), [userId]);
  const studentFull = useMemo(() => profileToStudentFull(studentProfile), [studentProfile]);

  const matchResult: ProfileJobMatch | null = useMemo(() => {
    if (!job) return null;
    if (isJobSeeker && careerProfile) {
      return matchCareerProfileToJob(job, careerProfile);
    }
    return calculateJobMatch(job, studentFull, undefined, userId);
  }, [job, isJobSeeker, careerProfile, studentFull, userId]);

  const handleApply = async () => {
    if (!job || !matchResult) return;
    try {
      const app = await createApplication(
        job.id,
        matchResult.overallScore,
        job.sourceAttribution.trustScore
      );
      navigate(`/application-workspace/${app.id}`);
    } catch {
      navigate(`/application-workspace/${job.id}`);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-8 text-sm text-muted-foreground">Loading job details...</div>
      </DashboardLayout>
    );
  }

  if (!job) {
    return (
      <DashboardLayout>
        <div className="max-w-3xl mx-auto p-8 text-center space-y-3">
          <h2 className="text-xl font-bold">Job Record Unavailable</h2>
          <p className="text-sm text-muted-foreground">
            This opportunity may have expired or is not present in the verified registry.
          </p>
          <Button variant="outline" onClick={() => navigate("/applications")}>
            Return to Job Discovery
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const links = getDirectJobApplyLinks(job.title, job.company, job.location, job.applyUrl);

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant={job.verificationStatus === "VERIFIED" ? "default" : "secondary"} className="gap-1">
                <ShieldCheck className="h-3 w-3" />
                {job.verificationStatus || "NEEDS_REVIEW"} • Trust {job.sourceAttribution.trustScore}/100
              </Badge>
              <Badge variant="outline" className="text-xs capitalize">
                Source: {job.source.replace("_", " ")}
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-bold">{job.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-muted-foreground mt-2 text-sm">
              <span className="flex items-center gap-1"><Building className="h-4 w-4" /> {job.company}</span>
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {job.location}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {job.minExperienceYears !== undefined ? `${job.minExperienceYears}+ years exp` : job.workArrangement}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="gap-1.5 border-[#0A66C2]/40 text-[#0A66C2] hover:bg-[#0A66C2]/10"
              onClick={() => {
                window.open(links.linkedIn, "_blank", "noopener,noreferrer");
                toast.info("Opened external job search on LinkedIn. Use Assisted Apply to track outcomes.");
              }}
            >
              <Linkedin className="h-4 w-4 fill-current" /> Open LinkedIn <ExternalLink className="h-3 w-3" />
            </Button>
            <Button onClick={handleApply} className="gap-2">
              <Sparkles className="h-4 w-4" /> Assisted Apply Workspace
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Job Description & Requirements</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed">
                  {job.description || "No description provided."}
                </div>
                {job.educationRequirement && (
                  <p className="text-xs text-muted-foreground border-t pt-3">
                    <strong>Education / Qualification:</strong> {job.educationRequirement}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {matchResult && (
              <Card className="border-2 border-primary/20">
                <CardHeader className="pb-2 bg-primary/5">
                  <CardTitle className="flex justify-between items-center text-lg">
                    Profile Match
                    <span className="text-2xl font-bold text-primary">{matchResult.overallScore}%</span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                    {matchResult.eligibilityStatus}
                  </p>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500" /> Matched Skills ({matchResult.matchedSkills.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.matchedSkills.length > 0 ? (
                        matchResult.matchedSkills.map((ms) => (
                          <Badge key={ms.name} variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                            {ms.name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">No matched skills in profile yet.</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-500" /> Skill Gaps ({matchResult.missingSkills.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.missingSkills.length > 0 ? (
                        matchResult.missingSkills.map((s) => (
                          <Badge key={s} variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                            {s}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">All listed skills covered.</span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground pt-2 border-t">{matchResult.explanation}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
