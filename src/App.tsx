import { Component, Suspense, lazy, type ErrorInfo, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import {
  canAccessCareerStage,
  getDashboardPathForUser,
  isInstitutionalRole,
  type AuthRole,
  type CareerStage,
} from "@/lib/career-stage";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

const Onboarding = lazy(() => import("./pages/Onboarding"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const FresherDashboard = lazy(() => import("./pages/FresherDashboard"));
const ProfessionalDashboard = lazy(() => import("./pages/ProfessionalDashboard"));
const FacultyDashboard = lazy(() => import("./pages/FacultyDashboard"));
const PlacementDashboard = lazy(() => import("./pages/PlacementDashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const QuizPage = lazy(() => import("./pages/QuizPage"));
const CodingPractice = lazy(() => import("./pages/CodingPractice"));
const InterviewSimulator = lazy(() => import("./pages/InterviewSimulator"));
const SkillGap = lazy(() => import("./pages/SkillGap"));
const CareerIntelligence = lazy(() => import("./pages/CareerIntelligence"));
const DataTrustCenter = lazy(() => import("./pages/DataTrustCenter"));
const StudyHabits = lazy(() => import("./pages/StudyHabits"));
const Notifications = lazy(() => import("./pages/Notifications"));
const StudentsPage = lazy(() => import("./pages/StudentsPage"));
const StudentProfile = lazy(() => import("./pages/StudentProfile"));
const AtRiskPage = lazy(() => import("./pages/AtRiskPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const SkillsDBPage = lazy(() => import("./pages/SkillsDBPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const PlacementDrives = lazy(() => import("./pages/PlacementDrives"));
const LeaderboardPage = lazy(() => import("./pages/LeaderboardPage"));
const ApplicationTracker = lazy(() => import("./pages/ApplicationTracker"));
const ResumeAnalyzer = lazy(() => import("./pages/ResumeAnalyzer"));
const AICopilot = lazy(() => import("./pages/AICopilot"));
const PlacementIntelligence = lazy(() => import("./pages/PlacementIntelligence"));
const SystemArchitecture = lazy(() => import("./pages/SystemArchitecture"));
const ModelMetrics = lazy(() => import("./pages/ModelMetrics"));
const ActivityLog = lazy(() => import("./pages/ActivityLog"));
const Documentation = lazy(() => import("./pages/Documentation"));
const SystemOverview = lazy(() => import("./pages/SystemOverview"));
const PerformancePage = lazy(() => import("./pages/PerformancePage"));
const JobDetails = lazy(() => import("./pages/JobDetails"));
const ApplicationWorkspace = lazy(() => import("./pages/ApplicationWorkspace"));
const AcademicStudyHub = lazy(() => import("./pages/AcademicStudyHub"));

const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      <p className="text-xs text-muted-foreground">Loading SkillIntel workspace...</p>
    </div>
  </div>
);

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || "Unexpected application error." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("AppErrorBoundary caught render error:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <div className="max-w-md w-full rounded-xl border bg-card p-6 space-y-4 text-center shadow-sm">
            <h1 className="text-lg font-bold text-destructive">Something went wrong loading this view</h1>
            <p className="text-xs text-muted-foreground break-words">{this.state.errorMessage}</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.assign("/")}
                className="px-4 py-2 rounded-lg border text-xs font-medium hover:bg-muted"
              >
                Back to Landing
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRoute({
  role,
  roles,
  children,
}: {
  role?: AuthRole;
  roles?: AuthRole[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const allowed = roles ?? (role ? [role] : []);
  if (allowed.length > 0 && !allowed.includes(user.role)) {
    return <Navigate to={getDashboardPathForUser(user)} replace />;
  }
  return <>{children}</>;
}

function InstitutionalOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!isInstitutionalRole(user.role)) {
    return <Navigate to={getDashboardPathForUser(user)} replace />;
  }
  return <>{children}</>;
}

function CareerStageRoute({
  stage,
  children,
}: {
  stage: CareerStage;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!canAccessCareerStage(user, stage)) {
    return <Navigate to={getDashboardPathForUser(user)} replace />;
  }
  return <>{children}</>;
}

const AppRoutes = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Login />} />
    <Route path="/onboarding" element={<Onboarding />} />

    {/* Role & stage-based home redirect */}
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      }
    />

    {/* Career-stage & institutional dashboards */}
    <Route
      path="/student-dashboard"
      element={
        <ProtectedRoute>
          <RoleRoute role="student">
            <StudentDashboard />
          </RoleRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/fresher-dashboard"
      element={
        <ProtectedRoute>
          <CareerStageRoute stage="fresher">
            <FresherDashboard />
          </CareerStageRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/professional-dashboard"
      element={
        <ProtectedRoute>
          <CareerStageRoute stage="professional">
            <ProfessionalDashboard />
          </CareerStageRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/faculty-dashboard"
      element={
        <ProtectedRoute>
          <RoleRoute role="faculty">
            <FacultyDashboard />
          </RoleRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/placement-dashboard"
      element={
        <ProtectedRoute>
          <RoleRoute role="placement">
            <PlacementDashboard />
          </RoleRoute>
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin-dashboard"
      element={
        <ProtectedRoute>
          <RoleRoute role="admin">
            <AdminDashboard />
          </RoleRoute>
        </ProtectedRoute>
      }
    />

    {/* Shared Career, Learning & Application Modules */}
    <Route path="/quiz/:type" element={<ProtectedRoute><QuizPage /></ProtectedRoute>} />
    <Route path="/coding-practice" element={<ProtectedRoute><CodingPractice /></ProtectedRoute>} />
    <Route path="/interview-simulator" element={<ProtectedRoute><InterviewSimulator /></ProtectedRoute>} />
    <Route path="/skill-gap" element={<ProtectedRoute><SkillGap /></ProtectedRoute>} />
    <Route path="/career" element={<ProtectedRoute><CareerIntelligence /></ProtectedRoute>} />
    <Route path="/trust-center" element={<ProtectedRoute><DataTrustCenter /></ProtectedRoute>} />
    <Route path="/job/:id" element={<ProtectedRoute><JobDetails /></ProtectedRoute>} />
    <Route path="/application-workspace/:id" element={<ProtectedRoute><ApplicationWorkspace /></ProtectedRoute>} />
    <Route path="/applications" element={<ProtectedRoute><ApplicationTracker /></ProtectedRoute>} />
    <Route path="/resume-analyzer" element={<ProtectedRoute><ResumeAnalyzer /></ProtectedRoute>} />
    <Route path="/ai-copilot" element={<ProtectedRoute><AICopilot /></ProtectedRoute>} />
    <Route path="/skills-db" element={<ProtectedRoute><SkillsDBPage /></ProtectedRoute>} />
    <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

    {/* Institutional-only routes (blocked for independent job_seeker accounts) */}
    <Route path="/academic-hub" element={<ProtectedRoute><InstitutionalOnlyRoute><AcademicStudyHub /></InstitutionalOnlyRoute></ProtectedRoute>} />
    <Route path="/study-habits" element={<ProtectedRoute><RoleRoute role="student"><StudyHabits /></RoleRoute></ProtectedRoute>} />
    <Route path="/students" element={<ProtectedRoute><RoleRoute roles={["faculty", "placement", "admin"]}><StudentsPage /></RoleRoute></ProtectedRoute>} />
    <Route path="/student/:id" element={<ProtectedRoute><RoleRoute roles={["faculty", "placement", "admin"]}><StudentProfile /></RoleRoute></ProtectedRoute>} />
    <Route path="/at-risk" element={<ProtectedRoute><RoleRoute roles={["faculty", "placement", "admin"]}><AtRiskPage /></RoleRoute></ProtectedRoute>} />
    <Route path="/analytics" element={<ProtectedRoute><RoleRoute roles={["faculty", "placement", "admin"]}><AnalyticsPage /></RoleRoute></ProtectedRoute>} />
    <Route path="/placement-drives" element={<ProtectedRoute><RoleRoute roles={["student", "placement", "admin"]}><PlacementDrives /></RoleRoute></ProtectedRoute>} />
    <Route path="/placement-intelligence" element={<ProtectedRoute><RoleRoute roles={["faculty", "placement", "admin"]}><PlacementIntelligence /></RoleRoute></ProtectedRoute>} />
    <Route path="/leaderboard" element={<ProtectedRoute><InstitutionalOnlyRoute><LeaderboardPage /></InstitutionalOnlyRoute></ProtectedRoute>} />
    <Route path="/system-architecture" element={<ProtectedRoute><RoleRoute role="admin"><SystemArchitecture /></RoleRoute></ProtectedRoute>} />
    <Route path="/model-metrics" element={<ProtectedRoute><RoleRoute role="admin"><ModelMetrics /></RoleRoute></ProtectedRoute>} />
    <Route path="/activity" element={<ProtectedRoute><InstitutionalOnlyRoute><ActivityLog /></InstitutionalOnlyRoute></ProtectedRoute>} />
    <Route path="/documentation" element={<ProtectedRoute><RoleRoute role="admin"><Documentation /></RoleRoute></ProtectedRoute>} />
    <Route path="/system-overview" element={<ProtectedRoute><RoleRoute role="admin"><SystemOverview /></RoleRoute></ProtectedRoute>} />
    <Route path="/performance" element={<ProtectedRoute><RoleRoute roles={["faculty", "placement", "admin"]}><PerformancePage /></RoleRoute></ProtectedRoute>} />

    <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;
