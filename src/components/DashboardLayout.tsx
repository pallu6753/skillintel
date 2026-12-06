import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { getDashboardPathForUser } from "@/lib/career-stage";
import {
  getNavEntries,
  getRoleSubtitle,
  isNavSection,
  type NavDirect,
  type NavSection,
} from "@/lib/nav-config";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ChevronDown,
  ArrowLeft,
  Home,
  LogOut,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SkillIntelLogo } from "@/components/SkillIntelLogo";
import { Button } from "@/components/ui/button";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isRouteMatch = (itemPath: string) =>
    location.pathname === itemPath.split("?")[0];

  const [openSections, setOpenSections] = useState<Set<string>>(() => {
    // Auto-open the section containing the current route
    const s = new Set<string>();
    if (user) {
      const entries = getNavEntries(user.role, user.careerStage, user.onboardingCompleted !== false);
      for (const entry of entries) {
        if (isNavSection(entry) && entry.items.some((i) => location.pathname === i.path.split("?")[0])) {
          s.add(entry.label);
        }
      }
    }
    return s;
  });

  useEffect(() => {
    if (!user) return;
    const activeEntries = getNavEntries(user.role, user.careerStage, user.onboardingCompleted !== false);
    const matchingLabels = activeEntries
      .filter((entry): entry is NavSection =>
        isNavSection(entry) && entry.items.some((i) => location.pathname === i.path.split("?")[0])
      )
      .map((entry) => entry.label);
    if (matchingLabels.length === 0) return;
    setOpenSections((prev) => {
      if (matchingLabels.every((label) => prev.has(label))) return prev;
      const next = new Set(prev);
      matchingLabels.forEach((label) => next.add(label));
      return next;
    });
  }, [location.pathname, user]);

  if (!user) return null;

  const entries = getNavEntries(user.role, user.careerStage, user.onboardingCompleted !== false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const homeDashboardPath = getDashboardPathForUser(user);
  const isHomeDashboard = location.pathname === homeDashboardPath;

  const handleBackNavigation = () => {
    if (isHomeDashboard) {
      navigate("/");
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(homeDashboardPath);
    }
  };

  const toggleSection = (label: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const renderDirectLink = (item: NavDirect) => {
    const active = isRouteMatch(item.path);
    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
          active
            ? "bg-sidebar-primary text-sidebar-primary-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        {!collapsed && <span>{item.label}</span>}
      </Link>
    );
  };

  const renderSection = (section: NavSection) => {
    const isOpen = openSections.has(section.label);
    const hasActive = section.items.some((i) => isRouteMatch(i.path));

    if (collapsed) {
      // In collapsed mode, show sub-items as individual icon links
      return section.items.map((item) => {
        const active = isRouteMatch(item.path);
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center justify-center rounded-lg px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
          </Link>
        );
      });
    }

    return (
      <div key={section.label}>
        <button
          onClick={() => toggleSection(section.label)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors w-full text-left",
            hasActive
              ? "text-sidebar-foreground font-medium"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          )}
        >
          <section.icon className="h-4 w-4 shrink-0" />
          <span className="flex-1">{section.label}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
              isOpen && "rotate-180"
            )}
          />
        </button>
        <div
          className={cn(
            "overflow-hidden transition-all duration-200",
            isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
          )}
        >
          <div className="ml-4 pl-3 border-l border-sidebar-border/50 space-y-0.5 py-1">
            {section.items.map((item) => {
              const active = isRouteMatch(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const SidebarContent = () => (
    <>
      {/* Official SkillIntel Logo */}
      <div className={cn("flex items-center border-b border-sidebar-border px-3 py-4", collapsed ? "justify-center" : "justify-between gap-2")}>
        {collapsed ? (
          <Link to="/dashboard" title="SkillIntel">
            <SkillIntelLogo variant="symbol" size="md" />
          </Link>
        ) : (
          <div className="flex flex-col gap-1.5 min-w-0 flex-1">
            <Link to="/dashboard" className="inline-flex">
              <SkillIntelLogo variant="full" size="sm" className="max-w-full" />
            </Link>
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-sidebar-foreground/70 truncate">
                {getRoleSubtitle(user.role, user.careerStage)}
              </span>
              <ThemeToggle />
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {entries.map((entry) =>
          isNavSection(entry) ? renderSection(entry) : renderDirectLink(entry)
        )}
      </nav>

      {/* User + Logout */}
      <div className="p-3 border-t border-sidebar-border space-y-2">
        <div className={cn("flex items-center gap-3 px-3 py-2", collapsed && "justify-center")}>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground text-xs font-bold shrink-0">
            {user.name.charAt(0)}
          </div>
          {!collapsed && (
            <div className="overflow-hidden flex-1">
              <p className="text-sm font-medium text-sidebar-foreground truncate">{user.name}</p>
              <p className="text-xs text-sidebar-foreground/60 truncate">{user.email}</p>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn(
            "w-full text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent",
            collapsed && "px-0"
          )}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span className="ml-2">Logout</span>}
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-foreground/20 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300 z-50",
          collapsed ? "w-16" : "w-64",
          "fixed md:relative h-full",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <SidebarContent />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-7 hidden md:flex h-6 w-6 rounded-full border bg-card shadow-sm"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </Button>
      </aside>

      {/* Main content with persistent top navigation header */}
      <main className="flex-1 overflow-auto flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/60 bg-background/95 backdrop-blur px-4 py-2.5 md:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-9 w-9"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleBackNavigation}
              className="h-8 px-2.5 text-xs gap-1.5"
              title={isHomeDashboard ? "Return to Landing Page" : "Go back to previous page"}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isHomeDashboard ? "Back to Landing" : "Back"}</span>
            </Button>
            <Link to="/dashboard" className="inline-flex items-center">
              <SkillIntelLogo
                variant="lockup"
                size="sm"
                subtitle={getRoleSubtitle(user.role, user.careerStage)}
              />
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/">
              <Button variant="ghost" size="sm" className="h-8 px-2.5 text-xs gap-1.5 text-muted-foreground hover:text-foreground">
                <Home className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Landing</span>
              </Button>
            </Link>
            <span className="hidden md:inline-block text-xs text-muted-foreground">
              {user.name}
            </span>
            <ThemeToggle />
          </div>
        </header>
        <div className="p-4 md:p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}
