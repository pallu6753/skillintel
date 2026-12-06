import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import {
  CAREER_STAGE_LABELS,
  CAREER_STAGE_DESCRIPTIONS,
  getDashboardPathForUser,
  isStaffRole,
  type CareerStage,
} from "@/lib/career-stage";
import {
  loadCareerProfile,
  saveCareerProfile,
  createEmptyCareerProfile,
  enrichCareerProfileFromResume,
  type CareerProfileRecord,
} from "@/lib/profile/career-profile-service";
import {
  calculateFresherReadiness,
  calculateProfessionalReadiness,
} from "@/lib/readiness-engines";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SkillIntelLogo } from "@/components/SkillIntelLogo";
import {
  GraduationCap,
  Briefcase,
  UserCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Plus,
  X,
  FileText,
  Sparkles,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { extractTextFromResumeFile } from "@/lib/pdf-parser";
import { syncAssessmentResult } from "@/lib/assessment-sync";

const DIAGNOSTIC_QUESTIONS: Record<
  "fresher" | "professional",
  { prompt: string; options: string[]; correctIndex: number }[]
> = {
  fresher: [
    {
      prompt: "Which metric best measures class imbalance resilience in a classification model?",
      options: ["Accuracy alone", "F1-Score / PR-AUC", "Mean Squared Error", "Training epochs"],
      correctIndex: 1,
    },
    {
      prompt: "What is the average lookup time complexity of a well-distributed Hash Map?",
      options: ["O(n)", "O(n log n)", "O(1)", "O(log n)"],
      correctIndex: 2,
    },
    {
      prompt: "In SQL, which clause filters grouped aggregate rows (e.g., COUNT(*) > 3)?",
      options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
      correctIndex: 1,
    },
  ],
  professional: [
    {
      prompt: "When designing a high-throughput read-heavy API, which pattern cuts database load most directly?",
      options: ["Synchronous N+1 joins", "Distributed cache-aside with TTL", "Single-threaded polling", "Unindexed table scans"],
      correctIndex: 1,
    },
    {
      prompt: "In STAR behavioral interviewing, what should represent at least half of your explanation?",
      options: ["Team background context", "Concrete Action & measurable Result", "Repeating the prompt", "Generic buzzwords"],
      correctIndex: 1,
    },
    {
      prompt: "What ensures zero-downtime database schema rollouts in production?",
      options: ["Expand-and-contract migrations", "Dropping columns directly", "Restarting all pods together", "Skipping staging validation"],
      correctIndex: 0,
    },
  ],
};

function getStepTitles(stage: Exclude<CareerStage, "student">): string[] {
  return stage === "professional"
    ? [
        "1. Career Stage",
        "2. Account & Profile",
        "3. Experience & Pivot",
        "4. Stack & Impact",
        "5. Resume & Preferences",
        "6. Baseline Diagnostic",
        "7. Readiness & Launch",
      ]
    : [
        "1. Career Stage",
        "2. Account & Profile",
        "3. Education & Internships",
        "4. Skills & Projects",
        "5. Resume & Preferences",
        "6. Baseline Diagnostic",
        "7. Readiness & Launch",
      ];
}

export default function Onboarding() {
  const { user, signup, updateAuthUserMetadata } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialStageParam = searchParams.get("stage") as CareerStage | null;
  const modeParam = searchParams.get("mode");
  const reasonParam = searchParams.get("reason");
  const isExplicitEdit = modeParam === "edit" || reasonParam === "update";

  const [step, setStep] = useState(() =>
    user && user.role === "job_seeker" && isExplicitEdit ? 1 : 0
  );
  const [selectedStage, setSelectedStage] = useState<CareerStage>(
    initialStageParam && ["student", "fresher", "professional"].includes(initialStageParam)
      ? initialStageParam
      : user?.careerStage === "professional"
      ? "professional"
      : "fresher"
  );

  // Account fields (if unauthenticated)
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [creatingAccount, setCreatingAccount] = useState(false);

  // Profile State
  const effectiveStage: Exclude<CareerStage, "student"> =
    selectedStage === "professional" ? "professional" : "fresher";
  const stepTitles = getStepTitles(effectiveStage);

  const [profile, setProfile] = useState<CareerProfileRecord>(() =>
    createEmptyCareerProfile(user?.id || "pending-user", effectiveStage, user?.name || "", user?.email || "")
  );

  // Temp inputs for adding tags/items
  const [techSkillInput, setTechSkillInput] = useState("");
  const [softSkillInput, setSoftSkillInput] = useState("");
  const [certInput, setCertInput] = useState("");
  const [achInput, setAchInput] = useState("");
  const [rolePrefInput, setRolePrefInput] = useState("");
  const [locPrefInput, setLocPrefInput] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [projectTech, setProjectTech] = useState("");

  // Optional work experience item for professionals
  const [expDesignation, setExpDesignation] = useState("");
  const [expCompany, setExpCompany] = useState("");
  const [expDuration, setExpDuration] = useState("");
  const [expResp, setExpResp] = useState("");

  // Optional internship item for freshers
  const [internRole, setInternRole] = useState("");
  const [internCompany, setInternCompany] = useState("");
  const [internDuration, setInternDuration] = useState("");

  const [parsingResume, setParsingResume] = useState(false);
  const [savingFinal, setSavingFinal] = useState(false);
  const [diagnosticAnswers, setDiagnosticAnswers] = useState<Record<number, number>>({});
  const [diagnosticScored, setDiagnosticScored] = useState(false);

  useEffect(() => {
    if (user && isStaffRole(user.role)) {
      navigate(getDashboardPathForUser(user), { replace: true });
      return;
    }
    if (user && user.role === "job_seeker") {
      const stage = user.careerStage === "professional" ? "professional" : "fresher";
      setSelectedStage(stage);
      loadCareerProfile(user.id, stage, user.email, user.name).then((loaded) => {
        const alreadyCompleted =
          user.onboardingCompleted !== false && loaded.onboardingCompleted !== false;
        // Never re-open Career Profile onboarding by default for completed users without an explicit edit reason
        if (alreadyCompleted && !isExplicitEdit) {
          navigate(getDashboardPathForUser(user), { replace: true });
          return;
        }
        setProfile(loaded);
        if (isExplicitEdit) {
          setStep((prev) => (prev === 0 ? 1 : prev));
        }
      });
    }
  }, [user, navigate, isExplicitEdit]);

  const handleStageSelect = (stage: CareerStage) => {
    setSelectedStage(stage);
    if (stage !== "student") {
      setProfile((prev) => ({
        ...prev,
        careerStage: stage,
      }));
    }
  };

  const readinessPreview = useMemo(() => {
    return effectiveStage === "professional"
      ? calculateProfessionalReadiness(profile)
      : calculateFresherReadiness(profile);
  }, [effectiveStage, profile]);

  const handleNext = async () => {
    if (step === 0 && selectedStage === "student") {
      if (user?.role === "student") {
        navigate("/student-dashboard");
      } else {
        toast.info("Redirecting to institutional Student Sign-Up / Login.");
        navigate("/login");
      }
      return;
    }

    if (step === 1) {
      if (!profile.fullName.trim()) {
        toast.error("Please enter your full name.");
        return;
      }
      if (!user) {
        if (!email.trim() || !password || password.length < 6) {
          toast.error("Please provide a valid email and a password (min 6 characters).");
          return;
        }
        setCreatingAccount(true);
        const res = await signup(email.trim(), password, profile.fullName.trim(), "job_seeker", {
          careerStage: effectiveStage,
        });
        setCreatingAccount(false);
        if (res.error) {
          toast.error(res.error);
          return;
        }
        const newId = res.userId || `offline-job_seeker-${Date.now()}`;
        const updatedProfile = {
          ...profile,
          userId: newId,
          email: email.trim(),
          careerStage: effectiveStage,
        };
        setProfile(updatedProfile);
        await saveCareerProfile(updatedProfile);
        toast.success(
          res.isOfflineDemo
            ? "Account created in local mode! Continue setting up your profile."
            : "Account created! Continue setting up your career profile."
        );
      }
    }

    setStep((s) => Math.min(stepTitles.length - 1, s + 1));
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingResume(true);
    try {
      const parsed = await extractTextFromResumeFile(file);
      const enriched = enrichCareerProfileFromResume(profile, parsed.text, parsed.fileName);
      setProfile(enriched);
      toast.success(`Resume analyzed! ATS Score: ${enriched.atsScore}% • Skills synced.`);
    } catch (err) {
      console.error("Resume parse error", err);
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not parse PDF locally. You can paste your resume text directly."
      );
    } finally {
      setParsingResume(false);
    }
  };

  const handleAnalyzePastedResume = () => {
    if (!profile.resumeText?.trim()) {
      toast.error("Paste your resume text first.");
      return;
    }
    const enriched = enrichCareerProfileFromResume(
      profile,
      profile.resumeText,
      profile.resumeFileName || "Pasted_Resume.txt"
    );
    setProfile(enriched);
    toast.success(`ATS Score computed: ${enriched.atsScore}% • Extracted ${enriched.technicalSkills.length} technical skills.`);
  };

  const handleEvaluateDiagnostic = () => {
    const stageQuestions = DIAGNOSTIC_QUESTIONS[effectiveStage];
    const answeredCount = Object.keys(diagnosticAnswers).length;
    if (answeredCount < stageQuestions.length) {
      toast.error(`Please answer all ${stageQuestions.length} quick diagnostic questions first.`);
      return;
    }
    const correct = stageQuestions.reduce(
      (sum, q, idx) => sum + (diagnosticAnswers[idx] === q.correctIndex ? 1 : 0),
      0
    );
    const score = Math.round((correct / stageQuestions.length) * 100);
    setProfile((prev) => ({
      ...prev,
      assessmentScores: {
        ...prev.assessmentScores,
        aptitudeScore: Math.max(prev.assessmentScores?.aptitudeScore ?? 0, score),
        ...(effectiveStage === "professional"
          ? { communicationScore: Math.max(prev.assessmentScores?.communicationScore ?? 0, score) }
          : {}),
      },
    }));
    setDiagnosticScored(true);
    toast.success(`Initial baseline diagnostic scored ${score}% (${correct}/${stageQuestions.length})!`);
  };

  const handleFinish = async () => {
    setSavingFinal(true);
    try {
      const targetUserId = user?.id || profile.userId;
      const finalRecord: CareerProfileRecord = {
        ...profile,
        userId: targetUserId,
        careerStage: effectiveStage,
        onboardingCompleted: true,
      };
      await saveCareerProfile(finalRecord);
      if (diagnosticScored && (finalRecord.assessmentScores?.aptitudeScore ?? 0) > 0) {
        await syncAssessmentResult({
          userId: targetUserId,
          role: "job_seeker",
          careerStage: effectiveStage,
          email: finalRecord.email,
          name: finalRecord.fullName,
          domain: "quiz",
          score: finalRecord.assessmentScores?.aptitudeScore ?? 0,
          attemptId: `onboarding-diagnostic-${targetUserId}-${effectiveStage}`,
          breakdown: { source: "onboarding_diagnostic", stage: effectiveStage },
        }).catch((err) => console.warn("Onboarding assessment sync skipped:", err));
      }
      updateAuthUserMetadata({
        name: finalRecord.fullName,
        careerStage: effectiveStage,
        onboardingCompleted: true,
      });
      toast.success(
        `${effectiveStage === "professional" ? "Professional" : "Fresher"} dashboard ready!`
      );
      navigate(effectiveStage === "professional" ? "/professional-dashboard" : "/fresher-dashboard");
    } finally {
      setSavingFinal(false);
    }
  };

  const addTag = (
    value: string,
    setter: (v: string) => void,
    list: string[],
    onUpdate: (next: string[]) => void
  ) => {
    const clean = value.trim();
    if (!clean) return;
    if (!list.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      onUpdate([...list, clean]);
    }
    setter("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center">
            <SkillIntelLogo variant="full" size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
              </Button>
            </Link>
            {user ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(getDashboardPathForUser(user))}
              >
                Back to Dashboard
              </Button>
            ) : (
              <Link to="/login">
                <Button variant="ghost" size="sm">Already registered? Sign In</Button>
              </Link>
            )}
          </div>
        </div>

        {/* Clear reason banner explaining why Career Profile / Onboarding is active */}
        <div className="rounded-lg border border-primary/25 bg-primary/[0.04] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
            <span>
              {isExplicitEdit ? (
                <>
                  <strong className="font-semibold text-foreground">Updating Career Profile:</strong>{" "}
                  <span className="text-muted-foreground">
                    Opened because you selected Edit/Update Profile. Changes sync directly to your readiness score.
                  </span>
                </>
              ) : user && (user.onboardingCompleted === false || reasonParam === "incomplete") ? (
                <>
                  <strong className="font-semibold text-foreground">Profile Setup Required:</strong>{" "}
                  <span className="text-muted-foreground">
                    Your onboarding is still incomplete—finish these steps to unlock calibrated job matches.
                  </span>
                </>
              ) : (
                <>
                  <strong className="font-semibold text-foreground">New Career Account Setup:</strong>{" "}
                  <span className="text-muted-foreground">
                    Select your stage and create your baseline career profile.
                  </span>
                </>
              )}
            </span>
          </div>
          <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
            {isExplicitEdit ? "Update Mode" : user ? "Incomplete Profile" : "New Setup"}
          </Badge>
        </div>

        {/* Step Progress */}
        <Card>
          <CardContent className="pt-5 pb-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-primary">{stepTitles[step]}</span>
              <span className="text-muted-foreground">Step {step + 1} of {stepTitles.length}</span>
            </div>
            <Progress value={((step + 1) / stepTitles.length) * 100} className="h-2" />
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 pt-1">
              {stepTitles.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    if (i <= step || user) setStep(i);
                  }}
                  className={`text-[10px] py-1 px-2 rounded text-left truncate transition-colors ${
                    i === step
                      ? "bg-primary text-primary-foreground font-semibold"
                      : i < step
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main Wizard Card */}
        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">{stepTitles[step]}</CardTitle>
            <CardDescription>
              {step === 0 && "Choose your current career journey stage to personalize your experience."}
              {step === 1 && "Create your independent SkillIntel account and basic contact details."}
              {step === 2 &&
                (effectiveStage === "professional"
                  ? "Document your current designation, total tenure, industry, and role-transition target."
                  : "Enter your graduation qualification, institution, and any internships.")}
              {step === 3 &&
                (effectiveStage === "professional"
                  ? "Highlight your production tech stack, leadership skills, architecture deliverables, and quantified outcomes."
                  : "Add your technical & soft skills, hands-on projects, and certifications.")}
              {step === 4 &&
                (effectiveStage === "professional"
                  ? "Upload/paste your resume for executive ATS impact scoring and set target role, notice period, and compensation preferences."
                  : "Upload or paste your resume for ATS scoring and set your target job preferences.")}
              {step === 5 &&
                (effectiveStage === "professional"
                  ? "Complete an optional 3-question systems & leadership baseline diagnostic (or continue directly to Readiness)."
                  : "Complete an optional 3-question foundational diagnostic to calibrate your initial score (or continue directly).")}
              {step === 6 &&
                (effectiveStage === "professional"
                  ? "Review your Working Professional Readiness & Promotion breakdown before launching your dashboard."
                  : "Review your stage-specific readiness snapshot before launching your dashboard.")}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* STEP 0: CAREER STAGE */}
            {step === 0 && (
              <div className="grid md:grid-cols-3 gap-4">
                {(
                  [
                    { stage: "student" as CareerStage, icon: GraduationCap, badge: "Institutional" },
                    { stage: "fresher" as CareerStage, icon: UserCheck, badge: "Independent Account" },
                    { stage: "professional" as CareerStage, icon: Briefcase, badge: "Independent Account" },
                  ] as const
                ).map((item) => {
                  const active = selectedStage === item.stage;
                  const disabled = Boolean(user?.role === "job_seeker" && item.stage === "student");
                  return (
                    <button
                      key={item.stage}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleStageSelect(item.stage)}
                      className={`p-5 rounded-xl border text-left transition-all flex flex-col justify-between gap-4 ${
                        active
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-border hover:border-primary/40"
                      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                            <item.icon className="h-5 w-5" />
                          </div>
                          <Badge variant={active ? "default" : "secondary"} className="text-[10px]">
                            {item.badge}
                          </Badge>
                        </div>
                        <h3 className="font-semibold text-base">{CAREER_STAGE_LABELS[item.stage]}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {CAREER_STAGE_DESCRIPTIONS[item.stage]}
                        </p>
                      </div>
                      {active && (
                        <div className="flex items-center gap-1.5 text-xs text-primary font-medium">
                          <CheckCircle2 className="h-4 w-4" /> Selected Pathway
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 1: ACCOUNT & BASIC PROFILE */}
            {step === 1 && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="onb-name">Full Name *</Label>
                  <Input
                    id="onb-name"
                    placeholder="e.g., Ananya Nair"
                    value={profile.fullName}
                    onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="onb-email">Email Address *</Label>
                  <Input
                    id="onb-email"
                    type="email"
                    placeholder="you@example.com"
                    disabled={Boolean(user)}
                    value={user ? user.email : email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {!user && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="onb-password">Password (min 6 characters) *</Label>
                    <Input
                      id="onb-password"
                      type="password"
                      placeholder="Create a secure password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="onb-phone">Contact Phone (optional)</Label>
                  <Input
                    id="onb-phone"
                    placeholder="+91 98XXXXXXXX"
                    value={profile.phone || ""}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="onb-location">Current Location</Label>
                  <Input
                    id="onb-location"
                    placeholder="e.g., Bengaluru, India"
                    value={profile.location || ""}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="onb-headline">Career Headline</Label>
                  <Input
                    id="onb-headline"
                    placeholder={
                      effectiveStage === "professional"
                        ? "e.g., Data Analyst (3 yrs) transitioning to ML Engineering"
                        : "e.g., 2026 B.E. Graduate | Python, SQL & Analytics"
                    }
                    value={profile.headline || ""}
                    onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* STEP 2: EDUCATION OR EXPERIENCE */}
            {step === 2 && effectiveStage === "fresher" && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Graduation Qualification</Label>
                    <Input
                      placeholder="e.g., B.E. / B.Tech / B.Sc / MCA"
                      value={profile.graduationDegree || ""}
                      onChange={(e) => setProfile({ ...profile, graduationDegree: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>College or University</Label>
                    <Input
                      placeholder="e.g., VTU / Bangalore University"
                      value={profile.collegeOrUniversity || ""}
                      onChange={(e) => setProfile({ ...profile, collegeOrUniversity: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Graduation Year</Label>
                    <Input
                      type="number"
                      placeholder="2026"
                      value={profile.graduationYear || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          graduationYear: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Specialization</Label>
                    <Input
                      placeholder="e.g., Computer Science / Data Science"
                      value={profile.specialization || ""}
                      onChange={(e) => setProfile({ ...profile, specialization: e.target.value })}
                    />
                  </div>
                </div>

                {/* Optional Internship Experience */}
                <div className="p-4 rounded-lg border bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Internship Experience (Optional)</Label>
                    <span className="text-[11px] text-muted-foreground">Not mandatory for freshers</span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <Input
                      placeholder="Role (e.g. Data Intern)"
                      value={internRole}
                      onChange={(e) => setInternRole(e.target.value)}
                    />
                    <Input
                      placeholder="Company"
                      value={internCompany}
                      onChange={(e) => setInternCompany(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Duration"
                        value={internDuration}
                        onChange={(e) => setInternDuration(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!internRole.trim()) return;
                          setProfile({
                            ...profile,
                            internshipExperience: [
                              ...profile.internshipExperience,
                              {
                                role: internRole.trim(),
                                company: internCompany.trim() || "Independent / Startup",
                                duration: internDuration.trim() || "2 Months",
                              },
                            ],
                          });
                          setInternRole("");
                          setInternCompany("");
                          setInternDuration("");
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {profile.internshipExperience.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {profile.internshipExperience.map((it, idx) => (
                        <Badge key={idx} variant="secondary" className="gap-1.5 py-1">
                          {it.role} @ {it.company} ({it.duration})
                          <X
                            className="h-3 w-3 cursor-pointer"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                internshipExperience: profile.internshipExperience.filter((_, i) => i !== idx),
                              })
                            }
                          />
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 2 && effectiveStage === "professional" && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Current Employment Status</Label>
                    <Select
                      value={profile.employmentStatus || "Currently Employed"}
                      onValueChange={(v) => setProfile({ ...profile, employmentStatus: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Currently Employed">Currently Employed</SelectItem>
                        <SelectItem value="Serving Notice Period">Serving Notice Period</SelectItem>
                        <SelectItem value="Between Roles / Career Break">Between Roles / Career Break</SelectItem>
                        <SelectItem value="Freelance / Consultant">Freelance / Consultant</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Current Designation</Label>
                    <Input
                      placeholder="e.g., Software Engineer / Data Analyst"
                      value={profile.currentDesignation || ""}
                      onChange={(e) => setProfile({ ...profile, currentDesignation: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Current Company (Optional)</Label>
                    <Input
                      placeholder="Optional — leave blank if confidential"
                      value={profile.currentCompany || ""}
                      onChange={(e) => setProfile({ ...profile, currentCompany: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Industry</Label>
                    <Input
                      placeholder="e.g., FinTech, SaaS, Healthcare"
                      value={profile.industry || ""}
                      onChange={(e) => setProfile({ ...profile, industry: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Total Years of Experience</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      placeholder="e.g., 3.5"
                      value={profile.totalExperienceYears ?? 0}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          totalExperienceYears: Number(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Career Growth Goals</Label>
                    <Input
                      placeholder="e.g., Transition into Senior ML Engineer"
                      value={profile.careerGoals || ""}
                      onChange={(e) => setProfile({ ...profile, careerGoals: e.target.value })}
                    />
                  </div>
                </div>

                {/* Add Experience History */}
                <div className="p-4 rounded-lg border bg-muted/20 space-y-3">
                  <Label className="text-sm font-semibold">Previous / Current Role History</Label>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <Input
                      placeholder="Designation *"
                      value={expDesignation}
                      onChange={(e) => setExpDesignation(e.target.value)}
                    />
                    <Input
                      placeholder="Company (optional)"
                      value={expCompany}
                      onChange={(e) => setExpCompany(e.target.value)}
                    />
                    <Input
                      placeholder="Duration (e.g. 2022–2024)"
                      value={expDuration}
                      onChange={(e) => setExpDuration(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Key responsibilities or impact"
                      value={expResp}
                      onChange={(e) => setExpResp(e.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (!expDesignation.trim()) return;
                        setProfile({
                          ...profile,
                          experiences: [
                            ...profile.experiences,
                            {
                              designation: expDesignation.trim(),
                              company: expCompany.trim() || undefined,
                              startDate: expDuration.trim() || undefined,
                              responsibilities: expResp.trim() || undefined,
                            },
                          ],
                        });
                        setExpDesignation("");
                        setExpCompany("");
                        setExpDuration("");
                        setExpResp("");
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                  {profile.experiences.length > 0 && (
                    <div className="space-y-1.5">
                      {profile.experiences.map((ex, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-background border text-xs">
                          <div>
                            <span className="font-semibold">{ex.designation}</span>
                            {ex.company && <span className="text-muted-foreground"> @ {ex.company}</span>}
                            {ex.startDate && <span className="text-muted-foreground"> ({ex.startDate})</span>}
                          </div>
                          <X
                            className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                experiences: profile.experiences.filter((_, i) => i !== idx),
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: SKILLS, PROJECTS & CERTIFICATIONS */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Technical Skills</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., Python, SQL, AWS"
                        value={techSkillInput}
                        onChange={(e) => setTechSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTag(techSkillInput, setTechSkillInput, profile.technicalSkills, (next) =>
                              setProfile({ ...profile, technicalSkills: next })
                            );
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          addTag(techSkillInput, setTechSkillInput, profile.technicalSkills, (next) =>
                            setProfile({ ...profile, technicalSkills: next })
                          )
                        }
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.technicalSkills.map((s) => (
                        <Badge key={s} variant="secondary" className="gap-1">
                          {s}
                          <X
                            className="h-3 w-3 cursor-pointer"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                technicalSkills: profile.technicalSkills.filter((x) => x !== s),
                              })
                            }
                          />
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>
                      {effectiveStage === "professional"
                        ? "Leadership & Cross-Functional Skills"
                        : "Professional / Soft Skills"}
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., Communication, Leadership"
                        value={softSkillInput}
                        onChange={(e) => setSoftSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTag(softSkillInput, setSoftSkillInput, profile.softSkills, (next) =>
                              setProfile({ ...profile, softSkills: next })
                            );
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          addTag(softSkillInput, setSoftSkillInput, profile.softSkills, (next) =>
                            setProfile({ ...profile, softSkills: next })
                          )
                        }
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.softSkills.map((s) => (
                        <Badge key={s} variant="outline" className="gap-1">
                          {s}
                          <X
                            className="h-3 w-3 cursor-pointer"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                softSkills: profile.softSkills.filter((x) => x !== s),
                              })
                            }
                          />
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Projects / Deliverables */}
                <div className="p-4 rounded-lg border bg-muted/20 space-y-3">
                  <Label className="text-sm font-semibold">
                    {effectiveStage === "professional"
                      ? "Architecture & Ownership Deliverables"
                      : "Projects & Portfolio"}
                  </Label>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <Input
                      placeholder="Project Title"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                    />
                    <Input
                      placeholder="Technologies (comma-separated)"
                      value={projectTech}
                      onChange={(e) => setProjectTech(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Brief outcome or description"
                      value={projectDesc}
                      onChange={(e) => setProjectDesc(e.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (!projectTitle.trim()) return;
                        setProfile({
                          ...profile,
                          projects: [
                            ...profile.projects,
                            {
                              title: projectTitle.trim(),
                              description: projectDesc.trim() || "Portfolio implementation",
                              technologies: projectTech
                                .split(",")
                                .map((t) => t.trim())
                                .filter(Boolean),
                            },
                          ],
                        });
                        setProjectTitle("");
                        setProjectDesc("");
                        setProjectTech("");
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                  {profile.projects.length > 0 && (
                    <div className="space-y-1.5">
                      {profile.projects.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-background border text-xs">
                          <div>
                            <span className="font-semibold">{p.title}</span>
                            <span className="text-muted-foreground ml-2">{p.description}</span>
                          </div>
                          <X
                            className="h-3.5 w-3.5 cursor-pointer text-muted-foreground"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                projects: profile.projects.filter((_, i) => i !== idx),
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Certifications & Achievements */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Certifications</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., AWS Certified Data Engineer"
                        value={certInput}
                        onChange={(e) => setCertInput(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          addTag(certInput, setCertInput, profile.certifications, (next) =>
                            setProfile({ ...profile, certifications: next })
                          )
                        }
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.certifications.map((c) => (
                        <Badge key={c} variant="secondary" className="gap-1 text-xs">
                          {c}
                          <X
                            className="h-3 w-3 cursor-pointer"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                certifications: profile.certifications.filter((x) => x !== c),
                              })
                            }
                          />
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {effectiveStage === "professional" && (
                    <div className="space-y-2">
                      <Label>Key Achievements</Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="e.g., Cut ETL runtime by 50%"
                          value={achInput}
                          onChange={(e) => setAchInput(e.target.value)}
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            addTag(achInput, setAchInput, profile.achievements, (next) =>
                              setProfile({ ...profile, achievements: next })
                            )
                          }
                        >
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.achievements.map((a) => (
                          <Badge key={a} variant="outline" className="gap-1 text-xs">
                            {a}
                            <X
                              className="h-3 w-3 cursor-pointer"
                              onClick={() =>
                                setProfile({
                                  ...profile,
                                  achievements: profile.achievements.filter((x) => x !== a),
                                })
                              }
                            />
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 4: RESUME & PREFERENCES */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="p-4 rounded-lg border bg-primary/5 border-primary/20 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm font-semibold">Resume Upload & ATS Check</p>
                        <p className="text-xs text-muted-foreground">
                          {profile.resumeFileName
                            ? `Active: ${profile.resumeFileName} (ATS ${profile.atsScore ?? "Pending"}%)`
                            : "Upload PDF/TXT or paste resume text below"}
                        </p>
                      </div>
                    </div>
                    <Input
                      type="file"
                      accept=".pdf,.txt,.md"
                      onChange={handleResumeUpload}
                      disabled={parsingResume}
                      className="max-w-xs text-xs"
                    />
                  </div>
                  <Textarea
                    rows={5}
                    placeholder="Or paste your resume text here to auto-extract skills and calculate ATS score..."
                    value={profile.resumeText || ""}
                    onChange={(e) => setProfile({ ...profile, resumeText: e.target.value })}
                    className="text-xs"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAnalyzePastedResume}>
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Analyze Resume & Extract Skills
                  </Button>
                </div>

                {/* Preferences */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Preferred Job Roles</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., Data Analyst, Software Engineer"
                        value={rolePrefInput}
                        onChange={(e) => setRolePrefInput(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          addTag(rolePrefInput, setRolePrefInput, profile.preferences.preferredRoles, (next) =>
                            setProfile({
                              ...profile,
                              preferences: { ...profile.preferences, preferredRoles: next },
                            })
                          )
                        }
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.preferences.preferredRoles.map((r) => (
                        <Badge key={r} variant="secondary" className="gap-1">
                          {r}
                          <X
                            className="h-3 w-3 cursor-pointer"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                preferences: {
                                  ...profile.preferences,
                                  preferredRoles: profile.preferences.preferredRoles.filter((x) => x !== r),
                                },
                              })
                            }
                          />
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Preferred Locations</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., Bengaluru, Remote"
                        value={locPrefInput}
                        onChange={(e) => setLocPrefInput(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          addTag(locPrefInput, setLocPrefInput, profile.preferences.preferredLocations, (next) =>
                            setProfile({
                              ...profile,
                              preferences: { ...profile.preferences, preferredLocations: next },
                            })
                          )
                        }
                      >
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.preferences.preferredLocations.map((l) => (
                        <Badge key={l} variant="outline" className="gap-1">
                          {l}
                          <X
                            className="h-3 w-3 cursor-pointer"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                preferences: {
                                  ...profile.preferences,
                                  preferredLocations: profile.preferences.preferredLocations.filter((x) => x !== l),
                                },
                              })
                            }
                          />
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {effectiveStage === "professional" && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Notice Period (Days, optional)</Label>
                      <Input
                        type="number"
                        placeholder="e.g., 30"
                        value={profile.preferences.noticePeriodDays ?? ""}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            preferences: {
                              ...profile.preferences,
                              noticePeriodDays: e.target.value ? Number(e.target.value) : null,
                            },
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Expected Compensation Min (Annual, optional)</Label>
                      <Input
                        type="number"
                        placeholder="Optional"
                        value={profile.preferences.expectedSalaryMin ?? ""}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            preferences: {
                              ...profile.preferences,
                              expectedSalaryMin: e.target.value ? Number(e.target.value) : null,
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 5 (index 5): STAGE-SPECIFIC BASELINE DIAGNOSTIC */}
            {step === 5 && (
              <div className="space-y-5">
                {/* Quick Stage-Specific Baseline Assessment */}
                <div className="p-4 rounded-xl border bg-muted/20 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Quick Baseline Check ({effectiveStage === "professional" ? "Systems & Leadership" : "Fresher / Graduate"})
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Answer 3 quick questions to calibrate your initial readiness score, or click Continue to review your Readiness Snapshot.
                      </p>
                    </div>
                    {diagnosticScored && (
                      <Badge variant="secondary" className="text-xs self-start">
                        Baseline Recorded: {profile.assessmentScores?.aptitudeScore ?? 0}%
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-3">
                    {DIAGNOSTIC_QUESTIONS[effectiveStage].map((q, qIdx) => (
                      <div key={qIdx} className="p-3 rounded-lg border bg-background/60 space-y-2">
                        <p className="text-xs font-medium">
                          {qIdx + 1}. {q.prompt}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {q.options.map((opt, optIdx) => {
                            const selected = diagnosticAnswers[qIdx] === optIdx;
                            return (
                              <Button
                                key={optIdx}
                                type="button"
                                size="sm"
                                variant={selected ? "default" : "outline"}
                                className="justify-start h-auto py-1.5 px-2.5 text-left text-xs font-normal whitespace-normal"
                                onClick={() =>
                                  setDiagnosticAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                }
                              >
                                {opt}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-end">
                    <Button type="button" size="sm" variant="secondary" onClick={handleEvaluateDiagnostic}>
                      {diagnosticScored ? "Re-score Diagnostic" : "Score Baseline Check"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 6 (index 6): FINAL READINESS SNAPSHOT & LAUNCH */}
            {step === 6 && (
              <div className="space-y-5">
                <div className="p-5 rounded-xl border bg-primary/5 border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-base">
                        {effectiveStage === "professional"
                          ? "Working Professional Readiness"
                          : "Fresher Readiness Snapshot"}
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{readinessPreview.summary}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-3xl font-bold text-primary">{readinessPreview.score}/100</div>
                    <Badge variant="secondary" className="text-xs mt-1">{readinessPreview.label}</Badge>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {readinessPreview.factors.map((f) => (
                    <div key={f.name} className="p-3 rounded-lg border text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{f.name}</span>
                        <Badge
                          variant={f.status === "Assessed" ? "secondary" : "outline"}
                          className="text-[10px]"
                        >
                          {f.contribution}/{f.maxPoints} pts • {f.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex justify-between border-t pt-4">
            <Button
              type="button"
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
            </Button>

            {step < stepTitles.length - 1 ? (
              <Button type="button" onClick={handleNext} disabled={creatingAccount}>
                {creatingAccount ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : null}
                Continue <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            ) : (
              <Button type="button" onClick={handleFinish} disabled={savingFinal}>
                {savingFinal ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                Launch {effectiveStage === "professional" ? "Professional" : "Fresher"} Dashboard{" "}
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
