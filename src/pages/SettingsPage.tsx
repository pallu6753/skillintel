import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { checkSupabaseHealth, type SupabaseHealthReport } from "@/integrations/supabase/health";
import { CAREER_STAGE_LABELS, resolveCareerStage } from "@/lib/career-stage";
import { getStudentProfile, saveStudentProfile } from "@/lib/profile/student-profile-service";
import { loadCareerProfile, saveCareerProfile } from "@/lib/profile/career-profile-service";
import { Settings, Save, RefreshCw } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";

export default function SettingsPage() {
  const { user, session, updateAuthUserMetadata } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name || "");
  const [location, setLocation] = useState("");
  const [headline, setHeadline] = useState("");
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState<SupabaseHealthReport | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const runHealthCheck = async () => {
    setCheckingHealth(true);
    const report = await checkSupabaseHealth();
    setHealth(report);
    setCheckingHealth(false);
  };

  const effectiveStage = resolveCareerStage(user);
  const isJobSeeker = user?.role === "job_seeker";
  const isOfflineSession =
    !session || Boolean(user?.id?.startsWith("demo-") || user?.id?.startsWith("offline-"));

  useEffect(() => {
    setName(user?.name || "");
    if (!user) return;

    if (isJobSeeker) {
      const stage = user.careerStage === "professional" ? "professional" : "fresher";
      loadCareerProfile(user.id, stage, user.email, user.name).then((cp) => {
        setName(cp.fullName || user.name);
        setLocation(cp.location || "");
        setHeadline(cp.headline || "");
      });
    } else if (user.role === "student") {
      const sp = getStudentProfile(user.id);
      if (sp.name && sp.name !== "Student") {
        setName(sp.name);
      }
    }
  }, [user, isJobSeeker]);

  const handleSave = async () => {
    if (!user) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast({ title: "Validation error", description: "Full name cannot be empty.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      if (isJobSeeker) {
        const stage = user.careerStage === "professional" ? "professional" : "fresher";
        const current = await loadCareerProfile(user.id, stage, user.email, trimmedName);
        await saveCareerProfile({
          ...current,
          fullName: trimmedName,
          location: location.trim() || current.location,
          headline: headline.trim() || current.headline,
        });
        updateAuthUserMetadata({ name: trimmedName });
        toast({ title: "Saved", description: "Career profile settings updated successfully." });
      } else if (user.role === "student") {
        const sp = getStudentProfile(user.id);
        await saveStudentProfile({ ...sp, name: trimmedName });
        if (user.profileId && !isOfflineSession) {
          const { error } = await supabase
            .from("profiles")
            .update({ full_name: trimmedName })
            .eq("id", user.profileId);
          if (error) throw error;
        }
        updateAuthUserMetadata({ name: trimmedName });
        toast({ title: "Saved", description: "Student profile updated successfully." });
      } else {
        if (user.profileId && !isOfflineSession) {
          const { error } = await supabase
            .from("profiles")
            .update({ full_name: trimmedName })
            .eq("id", user.profileId);
          if (error) throw error;
        }
        updateAuthUserMetadata({ name: trimmedName });
        toast({ title: "Saved", description: "Account preferences saved successfully." });
      }
    } catch (err) {
      toast({
        title: "Error saving settings",
        description: err instanceof Error ? err.message : "Could not save profile changes.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Settings className="h-6 w-6 text-primary" />
          <div>
            <h1 className="font-display text-2xl font-bold">Settings</h1>
            <p className="text-muted-foreground text-sm">Manage your account, career profile, and system preferences</p>
          </div>
        </div>

        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Edit Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="settings-name">Full Name</Label>
              <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            {isJobSeeker && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="settings-location">Preferred / Current Location</Label>
                  <Input
                    id="settings-location"
                    placeholder="e.g., Bengaluru, India"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-headline">Career Headline</Label>
                  <Input
                    id="settings-headline"
                    placeholder="e.g., Graduate Python & SQL Developer"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-muted-foreground text-xs">Email</Label>
                <p className="font-medium text-sm mt-1 truncate">{user?.email}</p>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Auth Role</Label>
                <p className="font-medium text-sm mt-1 capitalize">{user?.role}</p>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Career Stage</Label>
                <p className="font-medium text-sm mt-1">
                  {effectiveStage ? CAREER_STAGE_LABELS[effectiveStage] : "Institutional Staff"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                {saving ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </Button>
              {isJobSeeker && (
                <Link to={`/onboarding?stage=${user?.careerStage || "fresher"}&mode=edit&reason=update`}>
                  <Button variant="outline" type="button">
                    Edit Full Career Profile & Experience
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Appearance</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Dark / Light Mode</p>
                <p className="text-xs text-muted-foreground">Toggle the application theme</p>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="font-display text-lg">Platform Configuration</CardTitle>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={runHealthCheck}
              disabled={checkingHealth}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? "animate-spin" : ""}`} />
              Check Cloud Sync
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Platform:</span> SkillIntel Unified Career Intelligence</p>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Session Mode:</span>
              <Badge variant="outline" className="text-xs">
                {isOfflineSession ? "Local / Offline Demo Persistence" : "Supabase Cloud Sync"}
              </Badge>
            </div>
            {health && (
              <div className="rounded-lg border p-3 bg-muted/30 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">Cloud Diagnostic:</span>
                  <Badge variant={health.reachable ? "default" : "secondary"} className="text-[10px]">
                    {health.statusLabel}
                  </Badge>
                </div>
                <p className="text-muted-foreground">{health.detail}</p>
              </div>
            )}
            <p><span className="text-muted-foreground">Auth Roles:</span> student, faculty, placement, admin, job_seeker</p>
            <p><span className="text-muted-foreground">Career Stages:</span> Student, Fresher, Working Professional</p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
