import type { ElementType } from "react";
import type { UserRole } from "@/lib/auth-context";
import {
  LayoutDashboard,
  BookOpen,
  Brain,
  Users,
  Bell,
  Settings,
  GraduationCap,
  BarChart3,
  FileText,
  Target,
  TrendingUp,
  AlertTriangle,
  Briefcase,
  Trophy,
  ClipboardList,
  Bot,
  Code2,
  Mic,
  Server,
  Clock,
  Activity,
  Eye,
  Gauge,
} from "lucide-react";

export interface NavDirect {
  label: string;
  path: string;
  icon: ElementType;
}

export interface NavSection {
  label: string;
  icon: ElementType;
  items: NavDirect[];
}

export type NavEntry = NavDirect | NavSection;

export function isNavSection(entry: NavEntry): entry is NavSection {
  return "items" in entry;
}

export const studentNav: NavEntry[] = [
  { label: "Dashboard", path: "/student-dashboard", icon: LayoutDashboard },
  { label: "AI Copilot", path: "/ai-copilot", icon: Bot },
  {
    label: "Academics & Study",
    icon: BookOpen,
    items: [
      { label: "Academic Study Hub", path: "/academic-hub", icon: BookOpen },
      { label: "Study Habits", path: "/study-habits", icon: Clock },
    ],
  },
  {
    label: "Skills & Prep",
    icon: Brain,
    items: [
      { label: "Skills Hub", path: "/skills-db", icon: Brain },
      { label: "Skill Gap", path: "/skill-gap", icon: Target },
      { label: "Coding Practice", path: "/coding-practice", icon: Code2 },
      { label: "Technical Quiz", path: "/quiz/technical", icon: GraduationCap },
    ],
  },
  {
    label: "Career & Placement",
    icon: TrendingUp,
    items: [
      { label: "Placement Drives", path: "/placement-drives", icon: Briefcase },
      { label: "Career Intelligence", path: "/career", icon: TrendingUp },
      { label: "Interview Prep", path: "/interview-simulator", icon: Mic },
      { label: "Resume Analyzer", path: "/resume-analyzer", icon: FileText },
      { label: "Applications", path: "/applications", icon: ClipboardList },
      { label: "Data Trust Center", path: "/trust-center", icon: Activity },
    ],
  },
  {
    label: "Campus & Activity",
    icon: Trophy,
    items: [
      { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
      { label: "Activity", path: "/activity", icon: Clock },
    ],
  },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: Settings },
];

export const facultyNav: NavEntry[] = [
  { label: "Dashboard", path: "/faculty-dashboard", icon: LayoutDashboard },
  { label: "AI Copilot", path: "/ai-copilot", icon: Bot },
  {
    label: "Academics & Cohort",
    icon: Users,
    items: [
      { label: "Academic Study Hub", path: "/academic-hub", icon: BookOpen },
      { label: "Students", path: "/students", icon: Users },
      { label: "At-Risk Students", path: "/at-risk", icon: AlertTriangle },
    ],
  },
  {
    label: "Placement & Insights",
    icon: BarChart3,
    items: [
      { label: "Placement Intelligence", path: "/placement-intelligence", icon: Briefcase },
      { label: "Analytics", path: "/analytics", icon: BarChart3 },
      { label: "Performance", path: "/performance", icon: Gauge },
      { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
    ],
  },
  { label: "Activity", path: "/activity", icon: Clock },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: Settings },
];

export const placementNav: NavEntry[] = [
  { label: "Dashboard", path: "/placement-dashboard", icon: LayoutDashboard },
  { label: "AI Copilot", path: "/ai-copilot", icon: Bot },
  {
    label: "Drives & Cohort",
    icon: Briefcase,
    items: [
      { label: "Placement Drives", path: "/placement-drives", icon: Briefcase },
      { label: "Students", path: "/students", icon: Users },
      { label: "At-Risk Students", path: "/at-risk", icon: AlertTriangle },
      { label: "Academic Study Hub", path: "/academic-hub", icon: BookOpen },
    ],
  },
  {
    label: "Placement & Insights",
    icon: BarChart3,
    items: [
      { label: "Placement Intelligence", path: "/placement-intelligence", icon: Target },
      { label: "Analytics", path: "/analytics", icon: BarChart3 },
      { label: "Performance", path: "/performance", icon: Gauge },
      { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
    ],
  },
  { label: "Activity", path: "/activity", icon: Clock },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: Settings },
];

export const adminNav: NavEntry[] = [
  { label: "Dashboard", path: "/admin-dashboard", icon: LayoutDashboard },
  { label: "AI Copilot", path: "/ai-copilot", icon: Bot },
  {
    label: "Platform & Governance",
    icon: Server,
    items: [
      { label: "System Overview", path: "/system-overview", icon: Eye },
      { label: "System Architecture", path: "/system-architecture", icon: Server },
      { label: "Model Metrics", path: "/model-metrics", icon: Activity },
      { label: "Access Logs", path: "/activity", icon: Clock },
      { label: "Documentation", path: "/documentation", icon: BookOpen },
    ],
  },
  {
    label: "Cohort & Placement",
    icon: Users,
    items: [
      { label: "Students", path: "/students", icon: Users },
      { label: "At-Risk Students", path: "/at-risk", icon: AlertTriangle },
      { label: "Academic Study Hub", path: "/academic-hub", icon: BookOpen },
      { label: "Skills Hub", path: "/skills-db", icon: Brain },
      { label: "Placement Drives", path: "/placement-drives", icon: Briefcase },
      { label: "Placement Intelligence", path: "/placement-intelligence", icon: Target },
      { label: "Analytics", path: "/analytics", icon: BarChart3 },
      { label: "Performance", path: "/performance", icon: Gauge },
      { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
    ],
  },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: Settings },
];

export const fresherNav: NavEntry[] = [
  { label: "Dashboard", path: "/fresher-dashboard", icon: LayoutDashboard },
  { label: "AI Copilot", path: "/ai-copilot", icon: Bot },
  {
    label: "Skills & Prep",
    icon: Brain,
    items: [
      { label: "Skills Hub", path: "/skills-db", icon: Brain },
      { label: "Skill Gap", path: "/skill-gap", icon: Target },
      { label: "Coding Practice", path: "/coding-practice", icon: Code2 },
      { label: "Aptitude Prep", path: "/quiz/aptitude", icon: BookOpen },
    ],
  },
  {
    label: "Career & Jobs",
    icon: TrendingUp,
    items: [
      { label: "Career Intelligence", path: "/career", icon: TrendingUp },
      { label: "Interview Prep", path: "/interview-simulator", icon: Mic },
      { label: "Resume Analyzer", path: "/resume-analyzer", icon: FileText },
      { label: "Applications", path: "/applications", icon: ClipboardList },
      { label: "Data Trust Center", path: "/trust-center", icon: Briefcase },
    ],
  },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: Settings },
];

export const professionalNav: NavEntry[] = [
  { label: "Dashboard", path: "/professional-dashboard", icon: LayoutDashboard },
  { label: "AI Copilot", path: "/ai-copilot", icon: Bot },
  {
    label: "Skills & Upskilling",
    icon: Brain,
    items: [
      { label: "Skills Hub", path: "/skills-db", icon: Brain },
      { label: "Skill Gap", path: "/skill-gap", icon: Target },
    ],
  },
  {
    label: "Career & Switch",
    icon: TrendingUp,
    items: [
      { label: "Career Intelligence", path: "/career", icon: TrendingUp },
      { label: "Interview Prep", path: "/interview-simulator", icon: Mic },
      { label: "Resume Analyzer", path: "/resume-analyzer", icon: FileText },
      { label: "Applications", path: "/applications", icon: ClipboardList },
      { label: "Data Trust Center", path: "/trust-center", icon: Briefcase },
    ],
  },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: Settings },
];

const navConfig: Record<UserRole, NavEntry[]> = {
  student: studentNav,
  faculty: facultyNav,
  placement: placementNav,
  admin: adminNav,
  job_seeker: fresherNav,
};

export function getNavEntries(
  role: UserRole,
  careerStage?: string | null,
  onboardingCompleted: boolean = true
): NavEntry[] {
  if (role === "job_seeker") {
    const isPro = careerStage === "professional";
    const base = isPro ? professionalNav : fresherNav;
    // Career Profile / Onboarding never returns in the sidebar by default;
    // only surface it when onboarding is explicitly incomplete.
    if (onboardingCompleted === false) {
      const setupEntry: NavDirect = isPro
        ? { label: "Complete Career Profile", path: "/onboarding?stage=professional&reason=incomplete", icon: Briefcase }
        : { label: "Complete Onboarding", path: "/onboarding?stage=fresher&reason=incomplete", icon: GraduationCap };
      return [base[0], setupEntry, ...base.slice(1)];
    }
    return base;
  }
  return navConfig[role] ?? studentNav;
}

const roleLabels: Record<UserRole, string> = {
  student: "Student",
  faculty: "Faculty",
  placement: "Placement",
  admin: "Administrator",
  job_seeker: "Job Seeker",
};

export function getRoleSubtitle(role: UserRole, careerStage?: string | null): string {
  if (role === "job_seeker") {
    return careerStage === "professional" ? "Working Professional" : "Fresher / Graduate";
  }
  return roleLabels[role];
}
