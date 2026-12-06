import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { measure } from "@/lib/perf";
import type { AuthRole, CareerStage } from "@/lib/career-stage";

export type UserRole = AuthRole;
export type { CareerStage };

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  careerStage?: CareerStage | null;
  profileId?: string;
  onboardingCompleted?: boolean;
}

export const DEMO_USERS: Record<"student" | "faculty" | "placement" | "admin" | "fresher" | "professional", AuthUser> = {
  student: {
    id: "demo-student-id",
    name: "Abhijit Sagar",
    email: "student@test.com",
    role: "student",
    careerStage: "student",
    profileId: "csv-1",
    onboardingCompleted: true,
  },
  fresher: {
    id: "demo-fresher-id",
    name: "Ananya Nair (Demo Fresher)",
    email: "fresher@test.com",
    role: "job_seeker",
    careerStage: "fresher",
    onboardingCompleted: true,
  },
  professional: {
    id: "demo-professional-id",
    name: "Vikram Kulkarni (Demo Professional)",
    email: "professional@test.com",
    role: "job_seeker",
    careerStage: "professional",
    onboardingCompleted: true,
  },
  faculty: {
    id: "demo-faculty-id",
    name: "Dr. Sarah Jenkins",
    email: "faculty@test.com",
    role: "faculty",
    careerStage: null,
  },
  placement: {
    id: "demo-placement-id",
    name: "Placement Director",
    email: "placement@test.com",
    role: "placement",
    careerStage: null,
  },
  admin: {
    id: "demo-admin-id",
    name: "System Administrator",
    email: "admin@test.com",
    role: "admin",
    careerStage: null,
  },
};

export interface SignupOptions {
  careerStage?: CareerStage;
}

interface AuthContextType {
  user: AuthUser | null;
  session: Session | null;
  login: (
    email: string,
    password: string,
    role: UserRole,
    careerStage?: CareerStage
  ) => Promise<{ error: string | null; isOfflineDemo?: boolean }>;
  signup: (
    email: string,
    password: string,
    fullName: string,
    role: UserRole,
    options?: SignupOptions
  ) => Promise<{ error: string | null; isOfflineDemo?: boolean; userId?: string }>;
  loginOfflineDemo: (
    role: UserRole,
    email?: string,
    name?: string,
    careerStage?: CareerStage | null
  ) => AuthUser;
  updateAuthUserMetadata: (patch: Partial<AuthUser>) => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

async function fetchUserRole(userId: string): Promise<UserRole> {
  try {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    return (data?.role as UserRole) ?? "student";
  } catch {
    return "student";
  }
}

async function fetchInstitutionalProfile(userId: string) {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("user_id", userId)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
}

async function fetchCareerProfile(userId: string) {
  try {
    const { data } = await supabase
      .from("career_profiles")
      .select("id, full_name, career_stage, onboarding_completed")
      .eq("user_id", userId)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
}

async function buildAuthUser(supaUser: User): Promise<AuthUser> {
  const role = await fetchUserRole(supaUser.id);
  const metaStage = supaUser.user_metadata?.career_stage as CareerStage | undefined;

  if (role === "job_seeker") {
    const careerProfile = await fetchCareerProfile(supaUser.id);
    const stage: CareerStage =
      (careerProfile?.career_stage as CareerStage) ??
      (metaStage === "professional" ? "professional" : "fresher");
    return {
      id: supaUser.id,
      name:
        careerProfile?.full_name ??
        supaUser.user_metadata?.full_name ??
        supaUser.email?.split("@")[0] ??
        "Job Seeker",
      email: supaUser.email ?? "",
      role: "job_seeker",
      careerStage: stage,
      onboardingCompleted: careerProfile?.onboarding_completed ?? false,
    };
  }

  const profile = await fetchInstitutionalProfile(supaUser.id);
  const careerStage: CareerStage | null = role === "student" ? "student" : null;

  return {
    id: supaUser.id,
    name: profile?.full_name ?? supaUser.email?.split("@")[0] ?? "User",
    email: supaUser.email ?? "",
    role,
    careerStage,
    profileId: profile?.id,
    onboardingCompleted: true,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const persistOfflineUser = useCallback((authUser: AuthUser) => {
    try {
      localStorage.setItem("skillintel_offline_user", JSON.stringify(authUser));
    } catch (e) {
      console.warn("Could not save offline user to localStorage", e);
    }
  }, []);

  const clearSharedSessionArtifacts = useCallback(() => {
    try {
      [
        "skillintel_student_profile_current",
        "skillintel_integrations_v1_current",
        "skillintel_user_apps_current",
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage availability issues
    }
  }, []);

  const loginOfflineDemo = useCallback(
    (
      role: UserRole,
      email?: string,
      name?: string,
      careerStage?: CareerStage | null
    ): AuthUser => {
      clearSharedSessionArtifacts();
      let baseDemo: AuthUser;
      if (role === "job_seeker") {
        baseDemo =
          careerStage === "professional" ? DEMO_USERS.professional : DEMO_USERS.fresher;
      } else {
        baseDemo = DEMO_USERS[role] ?? DEMO_USERS.student;
      }

      const resolvedStage: CareerStage | null =
        role === "job_seeker"
          ? careerStage ?? baseDemo.careerStage ?? "fresher"
          : role === "student"
          ? "student"
          : null;

      const offlineUser: AuthUser = {
        id:
          email && email !== baseDemo.email
            ? `offline-${role}-${email.toLowerCase().replace(/[^a-z0-9]/g, "-")}`
            : baseDemo.id,
        name: name || (email && email !== baseDemo.email ? email.split("@")[0] : baseDemo.name),
        email: email || baseDemo.email,
        role,
        careerStage: resolvedStage,
        profileId: role === "student" ? "csv-1" : undefined,
        onboardingCompleted:
          email && email !== baseDemo.email ? false : baseDemo.onboardingCompleted ?? true,
      };
      setUser(offlineUser);
      persistOfflineUser(offlineUser);
      return offlineUser;
    },
    [clearSharedSessionArtifacts, persistOfflineUser]
  );

  const updateAuthUserMetadata = useCallback(
    (patch: Partial<AuthUser>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        try {
          if (localStorage.getItem("skillintel_offline_user")) {
            localStorage.setItem("skillintel_offline_user", JSON.stringify(next));
          }
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    // 1. Restore local offline user if available
    try {
      const saved = localStorage.getItem("skillintel_offline_user");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.id && parsed?.role) {
          setUser(parsed);
          setLoading(false);
        }
      }
    } catch (e) {
      console.warn("Failed to parse saved offline user", e);
    }

    // 2. Subscribe to Supabase auth state changes
    let subscription: { unsubscribe: () => void } | null = null;
    try {
      const res = supabase.auth.onAuthStateChange((_event, newSession) => {
        setSession(newSession);
        if (newSession?.user) {
          setLoading(true);
          setTimeout(async () => {
            try {
              const authUser = await buildAuthUser(newSession.user);
              setUser(authUser);
              localStorage.removeItem("skillintel_offline_user");
            } catch (err) {
              console.warn("Could not build auth user from Supabase session:", err);
            } finally {
              setLoading(false);
            }
          }, 0);
        } else {
          const hasOffline = localStorage.getItem("skillintel_offline_user");
          if (!hasOffline) {
            setUser(null);
          }
          setLoading(false);
        }
      });
      subscription = res.data.subscription;
    } catch (err) {
      console.warn("Supabase auth subscription failed:", err);
      setLoading(false);
    }

    // 3. Check existing Supabase session
    try {
      supabase.auth
        .getSession()
        .then(async ({ data: { session: s } }) => {
          setSession(s);
          if (s?.user) {
            try {
              const authUser = await buildAuthUser(s.user);
              setUser(authUser);
              localStorage.removeItem("skillintel_offline_user");
            } catch (err) {
              console.warn("Failed to load user profile:", err);
            }
          }
          setLoading(false);
        })
        .catch((err) => {
          console.warn("Supabase getSession failed (offline/paused):", err);
          setLoading(false);
        });
    } catch (err) {
      console.warn("Supabase getSession threw:", err);
      setLoading(false);
    }

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      role: UserRole,
      careerStage?: CareerStage
    ) => {
      const isDemoEmail =
        email.toLowerCase().includes("@test.com") ||
        email.toLowerCase().includes("demo");

      try {
        const { error } = await measure("Email sign-in", "auth", () =>
          supabase.auth.signInWithPassword({ email, password })
        );

        if (error) {
          const errorMsg = error.message || "";
          const isNetworkFailure =
            errorMsg.toLowerCase().includes("fetch") ||
            errorMsg.toLowerCase().includes("network") ||
            errorMsg.toLowerCase().includes("connection") ||
            errorMsg.toLowerCase().includes("failed");

          if (isDemoEmail || isNetworkFailure) {
            loginOfflineDemo(role, email, undefined, careerStage);
            return { error: null, isOfflineDemo: true };
          }
          return { error: errorMsg };
        }

        localStorage.removeItem("skillintel_offline_user");
        return { error: null };
      } catch (err: unknown) {
        console.warn(
          "Sign in encountered network exception, falling back to demo session:",
          err
        );
        loginOfflineDemo(role, email, undefined, careerStage);
        return { error: null, isOfflineDemo: true };
      }
    },
    [loginOfflineDemo]
  );

  const signup = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      role: UserRole,
      options?: SignupOptions
    ) => {
      const isDemoEmail =
        email.toLowerCase().includes("@test.com") ||
        email.toLowerCase().includes("demo");

      // Never allow client-side self-signup into elevated staff roles (faculty/placement/admin)
      const safeSignupRole: UserRole =
        role === "job_seeker" ? "job_seeker" : "student";
      const safeStage: CareerStage =
        options?.careerStage ??
        (safeSignupRole === "job_seeker" ? "fresher" : "student");

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              account_type: safeSignupRole === "job_seeker" ? "job_seeker" : "institutional",
              career_stage: safeStage,
            },
          },
        });

        if (error) {
          const errorMsg = error.message || "";
          const isNetworkFailure =
            errorMsg.toLowerCase().includes("fetch") ||
            errorMsg.toLowerCase().includes("network");

          if (isDemoEmail || isNetworkFailure) {
            const offline = loginOfflineDemo(safeSignupRole, email, fullName, safeStage);
            return { error: null, isOfflineDemo: true, userId: offline.id };
          }
          return { error: errorMsg };
        }

        localStorage.removeItem("skillintel_offline_user");
        return { error: null, userId: data?.user?.id };
      } catch (err) {
        console.warn(
          "Sign up encountered network exception, falling back to demo session:",
          err
        );
        const offline = loginOfflineDemo(safeSignupRole, email, fullName, safeStage);
        return { error: null, isOfflineDemo: true, userId: offline.id };
      }
    },
    [loginOfflineDemo]
  );

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Supabase signOut error:", e);
    }
    try {
      localStorage.removeItem("skillintel_offline_user");
    } catch {
      // ignore
    }
    clearSharedSessionArtifacts();
    setUser(null);
    setSession(null);
  }, [clearSharedSessionArtifacts]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        login,
        signup,
        loginOfflineDemo,
        updateAuthUserMetadata,
        logout,
        isAuthenticated: !!user,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
