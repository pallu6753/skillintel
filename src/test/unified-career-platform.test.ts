import { describe, it, expect } from "vitest";
import {
  resolveCareerStage,
  getDashboardPathForUser,
  canAccessCareerStage,
  isInstitutionalRole,
  isStaffRole,
} from "@/lib/career-stage";
import {
  createDemoFresherProfile,
  createDemoProfessionalProfile,
  createEmptyCareerProfile,
} from "@/lib/profile/career-profile-service";
import {
  calculateFresherReadiness,
  calculateProfessionalReadiness,
} from "@/lib/readiness-engines";
import { predictJobReadiness } from "@/lib/career-engine";
import {
  discoverJobsForCareerProfile,
  analyzeCustomJobForCareerProfile,
} from "@/lib/job-discovery/matching-engine";
import { generateStageAwareResponse } from "@/lib/copilot-engine";
import { starterBundle } from "@/lib/ai/starter-bundle-service";

describe("Career-Stage Architecture & Role Separation", () => {
  it("separates authentication roles from career journey stages", () => {
    expect(resolveCareerStage({ role: "student" })).toBe("student");
    expect(resolveCareerStage({ role: "job_seeker", careerStage: "fresher" })).toBe("fresher");
    expect(resolveCareerStage({ role: "job_seeker", careerStage: "professional" })).toBe("professional");
    expect(resolveCareerStage({ role: "faculty" })).toBeNull();
    expect(resolveCareerStage({ role: "placement" })).toBeNull();
    expect(resolveCareerStage({ role: "admin" })).toBeNull();
  });

  it("routes all 6 user archetypes to their exact isolated dashboards", () => {
    expect(getDashboardPathForUser({ role: "student", careerStage: "student" })).toBe("/student-dashboard");
    expect(getDashboardPathForUser({ role: "job_seeker", careerStage: "fresher" })).toBe("/fresher-dashboard");
    expect(getDashboardPathForUser({ role: "job_seeker", careerStage: "professional" })).toBe("/professional-dashboard");
    expect(getDashboardPathForUser({ role: "faculty" })).toBe("/faculty-dashboard");
    expect(getDashboardPathForUser({ role: "placement" })).toBe("/placement-dashboard");
    expect(getDashboardPathForUser({ role: "admin" })).toBe("/admin-dashboard");
  });

  it("prevents public job seekers from accessing institutional roles/stages and keeps staff out of job-seeker stages", () => {
    expect(isInstitutionalRole("job_seeker")).toBe(false);
    expect(isStaffRole("job_seeker")).toBe(false);

    expect(canAccessCareerStage({ role: "job_seeker", careerStage: "fresher" }, "student")).toBe(false);
    expect(canAccessCareerStage({ role: "job_seeker", careerStage: "fresher" }, "fresher")).toBe(true);
    expect(canAccessCareerStage({ role: "job_seeker", careerStage: "fresher" }, "professional")).toBe(false);
    expect(canAccessCareerStage({ role: "faculty" }, "fresher")).toBe(false);
    expect(canAccessCareerStage({ role: "student" }, "student")).toBe(true);
  });
});

describe("Independent 100-Point Career-Stage Readiness Engines", () => {
  it("calculates Fresher 100-pt readiness without college attendance or institutional GPA", () => {
    const fresher = createDemoFresherProfile();
    const res = calculateFresherReadiness(fresher);

    expect(res.careerStage).toBe("fresher");
    expect(res.score).toBeGreaterThan(60);
    expect(res.score).toBeLessThanOrEqual(100);
    expect(res.factors.some((f) => f.name.toLowerCase().includes("attendance"))).toBe(false);
    expect(res.factors.reduce((sum, f) => sum + f.maxPoints, 0)).toBe(100);
  });

  it("calculates Professional 100-pt readiness grounded in experience, impact, and upskilling", () => {
    const pro = createDemoProfessionalProfile();
    const res = calculateProfessionalReadiness(pro);

    expect(res.careerStage).toBe("professional");
    expect(res.score).toBeGreaterThan(70);
    expect(res.score).toBeLessThanOrEqual(100);
    expect(res.factors.some((f) => f.name.toLowerCase().includes("gpa"))).toBe(false);
    expect(res.factors.some((f) => f.name.toLowerCase().includes("attendance"))).toBe(false);
    expect(res.factors.reduce((sum, f) => sum + f.maxPoints, 0)).toBe(100);
  });

  it("explicitly marks missing information as Pending Information without fabricating scores", () => {
    const emptyFresher = createEmptyCareerProfile("u-1", "fresher", "New Graduate", "grad@example.com");
    const res = calculateFresherReadiness(emptyFresher);

    expect(res.score).toBe(0);
    expect(res.pendingFactorsCount).toBe(res.factors.length);
    expect(res.factors.every((f) => f.status === "Pending Information")).toBe(true);
  });

  it("preserves the existing Student 100-point rubric (67 specified + 33 defined)", () => {
    const result = predictJobReadiness({
      id: "s-1",
      name: "Abhijit Sagar",
      email: "abhijit@example.edu",
      department: "Data Science",
      semester: 6,
      yearOfStudy: 3,
      attendance: 90,
      assignmentScore: 85,
      quizScore: 85,
      examScore: 85,
      gpa: 8.5,
      skills: [{ name: "Python", level: "Advanced" }],
      projectsCompleted: 3,
      internshipsCompleted: 1,
      codingScore: 85,
      communicationScore: 80,
      resumeScore: 85,
      jobReadyScore: 85,
      riskStatus: "safe",
    });

    expect(result.factors.reduce((s, f) => s + f.maxPoints, 0)).toBe(100);
    expect(result.specifiedSubtotal67).toBeGreaterThan(0);
    expect(result.remainingDefined33).toBeGreaterThan(0);
  });
});

describe("Unified Job Intelligence & Stage-Aware AI Assistant", () => {
  it("discovers stage-appropriate roles for Freshers vs Working Professionals", () => {
    const fresherJobs = discoverJobsForCareerProfile(createDemoFresherProfile());
    const proJobs = discoverJobsForCareerProfile(createDemoProfessionalProfile());

    expect(fresherJobs.some((j) => j.id === "JOB-TE-201")).toBe(true);
    expect(fresherJobs.some((j) => j.id === "JOB-TE-301")).toBe(false);
    expect(proJobs.some((j) => j.id === "JOB-TE-301")).toBe(true);
    expect(proJobs.some((j) => j.id === "JOB-TE-201")).toBe(false);
  });

  it("analyzes pasted external job postings for professionals without college GPA checks", () => {
    const pro = createDemoProfessionalProfile();
    const custom = analyzeCustomJobForCareerProfile(
      "Senior Data Engineer\nCloudScale\nRequirements: Python, SQL, Docker, AWS, 3+ years experience",
      pro
    );

    expect(custom.match.careerStage).toBe("professional");
    expect(custom.match.overallScore).toBeGreaterThanOrEqual(75);
    expect(custom.match.eligibilityStatus).toBe("Eligible");
  });

  it("blocks public job_seeker accounts from querying the 30-student institutional roster in AI Copilot", () => {
    const fresher = createDemoFresherProfile();
    const response = generateStageAwareResponse("Show verified student roster", fresher);
    expect(response).toContain("restricted to authorized campus staff and students");
  });

  it("preserves the exact 30 verified students in the institutional S6 DS Seel roster", () => {
    expect(starterBundle.students.length).toBe(30);
    expect(starterBundle.students[0].usn).toBe("1TJ23DS001");
    expect(starterBundle.students[29].usn).toBe("1TJ23DS031");
  });
});
