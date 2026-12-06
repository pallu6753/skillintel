/**
 * Career-Stage Architecture Model
 * Strictly separates Authentication Role (permissions) from Career Stage (user journey).
 */

export type AuthRole = "student" | "faculty" | "placement" | "admin" | "job_seeker";

export type CareerStage = "student" | "fresher" | "professional";

export type InstitutionalRole = "student" | "faculty" | "placement" | "admin";

export type StaffRole = "faculty" | "placement" | "admin";

export interface CareerStageUserIdentity {
  role: AuthRole;
  careerStage?: CareerStage | null;
}

export const CAREER_STAGE_LABELS: Record<CareerStage, string> = {
  student: "College Student",
  fresher: "Fresher / Recent Graduate",
  professional: "Working Professional",
};

export const CAREER_STAGE_DESCRIPTIONS: Record<CareerStage, string> = {
  student: "Enrolled college students preparing for internships and campus placements.",
  fresher: "Graduates & entry-level job seekers looking for their first full-time role.",
  professional: "Employed professionals targeting career growth, switches, or senior roles.",
};

export function isInstitutionalRole(role?: AuthRole | null): role is InstitutionalRole {
  return role === "student" || role === "faculty" || role === "placement" || role === "admin";
}

export function isStaffRole(role?: AuthRole | null): role is StaffRole {
  return role === "faculty" || role === "placement" || role === "admin";
}

export function isJobSeekerRole(role?: AuthRole | null): boolean {
  return role === "job_seeker";
}

/**
 * Resolves the effective career stage for a given user identity.
 * Staff roles (faculty/placement/admin) do not have a candidate career stage.
 */
export function resolveCareerStage(user?: CareerStageUserIdentity | null): CareerStage | null {
  if (!user) return null;
  if (isStaffRole(user.role)) return null;
  if (user.role === "student") return "student";
  if (user.careerStage === "professional") return "professional";
  return "fresher";
}

/**
 * Resolves the primary home dashboard route for any authenticated user.
 */
export function getDashboardPathForUser(user?: CareerStageUserIdentity | null): string {
  if (!user) return "/login";
  switch (user.role) {
    case "faculty":
      return "/faculty-dashboard";
    case "placement":
      return "/placement-dashboard";
    case "admin":
      return "/admin-dashboard";
    case "student":
      return "/student-dashboard";
    case "job_seeker":
      return user.careerStage === "professional"
        ? "/professional-dashboard"
        : "/fresher-dashboard";
    default:
      return "/login";
  }
}

/**
 * Checks whether a user is authorized to access a career-stage-specific route.
 * Public job_seeker users cannot access institutional student/staff dashboards.
 * Institutional staff (faculty/placement/admin) cannot be converted into job seekers.
 */
export function canAccessCareerStage(
  user: CareerStageUserIdentity | null | undefined,
  requiredStage: CareerStage
): boolean {
  if (!user) return false;
  if (isStaffRole(user.role)) return false;
  const effectiveStage = resolveCareerStage(user);
  if (requiredStage === "student") {
    return user.role === "student";
  }
  return user.role === "job_seeker" && effectiveStage === requiredStage;
}
