import { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth, UserRole, type CareerStage } from "@/lib/auth-context";
import { getDashboardPathForUser } from "@/lib/career-stage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { SkillIntelLogo } from "@/components/SkillIntelLogo";
import {
  GraduationCap,
  BookOpen,
  Shield,
  BarChart3,
  Loader2,
  Zap,
  UserCheck,
  Briefcase,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type LoginSelection =
  | { kind: "student"; role: "student"; stage: "student"; label: string; icon: React.ElementType }
  | { kind: "fresher"; role: "job_seeker"; stage: "fresher"; label: string; icon: React.ElementType }
  | { kind: "professional"; role: "job_seeker"; stage: "professional"; label: string; icon: React.ElementType }
  | { kind: "faculty"; role: "faculty"; stage: null; label: string; icon: React.ElementType }
  | { kind: "placement"; role: "placement"; stage: null; label: string; icon: React.ElementType }
  | { kind: "admin"; role: "admin"; stage: null; label: string; icon: React.ElementType };

const ACCOUNT_SELECTORS: LoginSelection[] = [
  { kind: "student", role: "student", stage: "student", label: "Student", icon: GraduationCap },
  { kind: "fresher", role: "job_seeker", stage: "fresher", label: "Fresher", icon: UserCheck },
  { kind: "professional", role: "job_seeker", stage: "professional", label: "Pro", icon: Briefcase },
  { kind: "faculty", role: "faculty", stage: null, label: "Faculty", icon: BookOpen },
  { kind: "placement", role: "placement", stage: null, label: "Placement", icon: BarChart3 },
  { kind: "admin", role: "admin", stage: null, label: "Admin", icon: Shield },
];

const DEMO_ACCOUNTS: {
  key: "student" | "fresher" | "professional" | "faculty" | "admin" | "placement";
  email: string;
  password: string;
  role: UserRole;
  careerStage?: CareerStage;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "student", email: "student@test.com", password: "password123", role: "student", careerStage: "student", label: "Student", icon: GraduationCap },
  { key: "fresher", email: "fresher@test.com", password: "password123", role: "job_seeker", careerStage: "fresher", label: "Fresher", icon: UserCheck },
  { key: "professional", email: "professional@test.com", password: "password123", role: "job_seeker", careerStage: "professional", label: "Professional", icon: Briefcase },
  { key: "faculty", email: "faculty@test.com", password: "password123", role: "faculty", label: "Faculty", icon: BookOpen },
  { key: "placement", email: "placement@test.com", password: "password123", role: "placement", label: "Placement", icon: BarChart3 },
  { key: "admin", email: "admin@test.com", password: "password123", role: "admin", label: "Admin", icon: Shield },
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedKey, setSelectedKey] = useState<LoginSelection["kind"]>("student");
  const [isSignup, setIsSignup] = useState(false);
  const [fullName, setFullName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  const { login, signup, loginOfflineDemo, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const currentSelector =
    ACCOUNT_SELECTORS.find((a) => a.kind === selectedKey) ?? ACCOUNT_SELECTORS[0];

  // Auto-trigger demo login from landing page (?demo=student|fresher|professional|faculty|placement|admin)
  useEffect(() => {
    const demoKey = searchParams.get("demo");
    if (demoKey) {
      const demo = DEMO_ACCOUNTS.find((d) => d.key === demoKey);
      if (demo) handleDemoLogin(demo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once the authenticated user (with role + careerStage) is resolved, go to their dashboard
  useEffect(() => {
    if (user) {
      navigate(getDashboardPathForUser(user), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }
    setSubmitting(true);

    const role = currentSelector.role;
    const stage = currentSelector.stage ?? undefined;

    if (isSignup) {
      // Independent signups create 'student' or 'job_seeker' only — staff roles must be assigned by admin
      const signupRole: UserRole = role === "job_seeker" ? "job_seeker" : "student";
      const signupStage: CareerStage =
        stage ?? (signupRole === "job_seeker" ? "fresher" : "student");

      const { error, isOfflineDemo } = await signup(
        email,
        password,
        fullName || email.split("@")[0],
        signupRole,
        { careerStage: signupStage }
      );
      if (error) {
        toast.error(error);
      } else {
        toast.success(
          isOfflineDemo ? "Signed in (Offline Mode)" : "Account created! Signing in..."
        );
        if (signupRole === "job_seeker") {
          navigate(`/onboarding?stage=${signupStage}&reason=incomplete`);
        } else {
          navigate(getDashboardPathForUser({ role: signupRole, careerStage: signupStage }));
        }
      }
    } else {
      const { error, isOfflineDemo } = await login(email, password, role, stage);
      if (error) {
        toast.error(error);
      } else {
        toast.success(isOfflineDemo ? "Signed in (Offline Mode)" : "Signed in successfully");
        navigate(getDashboardPathForUser({ role, careerStage: stage }));
      }
    }
    setSubmitting(false);
  };

  const handleDemoLogin = async (demo: (typeof DEMO_ACCOUNTS)[0]) => {
    setDemoLoading(demo.key);

    try {
      const res = await login(demo.email, demo.password, demo.role, demo.careerStage);
      if (res?.error) {
        const signupRes = await signup(
          demo.email,
          demo.password,
          `Demo ${demo.label}`,
          demo.role,
          { careerStage: demo.careerStage }
        );
        if (signupRes?.error) {
          loginOfflineDemo(demo.role, demo.email, `Demo ${demo.label}`, demo.careerStage);
          toast.success(`Logged in as Demo ${demo.label}`);
          navigate(getDashboardPathForUser({ role: demo.role, careerStage: demo.careerStage }), { replace: true });
          setDemoLoading(null);
          return;
        }
        await login(demo.email, demo.password, demo.role, demo.careerStage);
      }

      toast.success(`Logged in as Demo ${demo.label}`);
      navigate(getDashboardPathForUser({ role: demo.role, careerStage: demo.careerStage }), { replace: true });
    } catch {
      loginOfflineDemo(demo.role, demo.email, `Demo ${demo.label}`, demo.careerStage);
      toast.success(`Logged in as Demo ${demo.label}`);
      navigate(getDashboardPathForUser({ role: demo.role, careerStage: demo.careerStage }), { replace: true });
    } finally {
      setDemoLoading(null);
    }
  };

  const visibleSelectors = isSignup
    ? ACCOUNT_SELECTORS.filter((s) => s.role === "student" || s.role === "job_seeker")
    : ACCOUNT_SELECTORS;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(210,50%,4%)] text-[hsl(195,20%,92%)] relative overflow-hidden p-4">
      <AnimatedBackground />

      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-[400px] h-[400px] bg-[hsl(192,80%,50%/0.06)] rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/3 w-[300px] h-[300px] bg-[hsl(172,66%,45%/0.05)] rounded-full blur-[80px]" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="mb-3">
          <Link to="/">
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-[hsl(195,20%,80%)] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Button>
          </Link>
        </div>
        <Link to="/" className="flex justify-center mb-6">
          <SkillIntelLogo variant="full" size="xl" />
        </Link>

        <div className="rounded-2xl border border-[hsl(210,30%,14%)] bg-[hsl(210,45%,7%/0.85)] backdrop-blur-xl p-7 shadow-[0_0_50px_hsl(192,80%,50%/0.05)]">
          <div className="text-center mb-5">
            <h1 className="font-display text-2xl font-bold text-[hsl(195,20%,92%)]">
              {isSignup ? "Create Career Account" : "Welcome Back"}
            </h1>
            <p className="text-[hsl(210,15%,50%)] text-sm mt-1">
              {isSignup
                ? "Select your career stage to get started"
                : "Select your pathway or institutional role"}
            </p>
          </div>

          {/* Role / Career Stage Selection */}
          <div className={cn("grid gap-2 mb-5", isSignup ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-6")}>
            {visibleSelectors.map((r) => (
              <button
                key={r.kind}
                type="button"
                onClick={() => setSelectedKey(r.kind)}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg border transition-all text-center",
                  selectedKey === r.kind
                    ? "border-[hsl(192,80%,50%/0.5)] bg-[hsl(192,80%,50%/0.1)] shadow-[0_0_15px_hsl(192,80%,50%/0.1)]"
                    : "border-[hsl(210,30%,14%)] hover:border-[hsl(210,30%,22%)] bg-transparent"
                )}
              >
                <r.icon
                  className={cn(
                    "h-4 w-4",
                    selectedKey === r.kind ? "text-[hsl(192,80%,55%)]" : "text-[hsl(210,15%,45%)]"
                  )}
                />
                <span className="text-[10px] font-medium">{r.label}</span>
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isSignup && (
              <div className="space-y-1.5">
                <Label htmlFor="fullName" className="text-[hsl(210,15%,60%)] text-xs">
                  Full Name
                </Label>
                <Input
                  id="fullName"
                  placeholder="Ananya Nair"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-[hsl(210,40%,8%)] border-[hsl(210,30%,16%)] text-[hsl(195,20%,90%)] placeholder:text-[hsl(210,15%,35%)]"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[hsl(210,15%,60%)] text-xs">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[hsl(210,40%,8%)] border-[hsl(210,30%,16%)] text-[hsl(195,20%,90%)] placeholder:text-[hsl(210,15%,35%)]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-[hsl(210,15%,60%)] text-xs">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-[hsl(210,40%,8%)] border-[hsl(210,30%,16%)] text-[hsl(195,20%,90%)] placeholder:text-[hsl(210,15%,35%)]"
              />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-[hsl(192,80%,45%)] to-[hsl(172,66%,42%)] text-white border-0 hover:opacity-90"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isSignup ? (
                `Create ${currentSelector.label} Account`
              ) : (
                `Sign In as ${currentSelector.label}`
              )}
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                const next = !isSignup;
                setIsSignup(next);
                if (next && currentSelector.role !== "student" && currentSelector.role !== "job_seeker") {
                  setSelectedKey("fresher");
                }
              }}
              className="text-[hsl(192,80%,55%)] hover:underline"
            >
              {isSignup ? "Already have an account? Sign in" : "New user? Sign up"}
            </button>

            <Link
              to="/onboarding"
              className="inline-flex items-center gap-1 text-[hsl(172,66%,55%)] hover:underline font-medium"
            >
              Guided Onboarding <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {/* Demo Login Section (All 6 Account Types) */}
          <div className="mt-5 pt-4 border-t border-[hsl(210,30%,14%)]">
            <div className="flex items-center gap-2 mb-3 justify-center">
              <Zap className="h-3.5 w-3.5 text-[hsl(45,90%,55%)]" />
              <span className="text-xs font-semibold text-[hsl(210,15%,55%)] uppercase tracking-wider">
                Quick Demo Login (All 6 Accounts)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.key}
                  type="button"
                  onClick={() => handleDemoLogin(demo)}
                  disabled={demoLoading !== null}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all",
                    "border-[hsl(210,30%,16%)] bg-[hsl(210,40%,8%)] hover:border-[hsl(192,80%,50%/0.4)] hover:bg-[hsl(192,80%,50%/0.05)]",
                    "text-[hsl(195,20%,80%)] disabled:opacity-50"
                  )}
                >
                  {demoLoading === demo.key ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[hsl(192,80%,55%)]" />
                  ) : (
                    <demo.icon className="h-3.5 w-3.5 text-[hsl(192,80%,55%)]" />
                  )}
                  <span className="truncate">{demo.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[9px] text-[hsl(210,15%,40%)] text-center mt-2">
              Instant Demo Access • Preserves 30 S6 DS Seel institutional student records separately
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
