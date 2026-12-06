import { describe, it, expect, beforeEach } from "vitest";
import { codingChallenges } from "@/lib/coding-challenges";
import { evaluateCodingSubmission } from "@/lib/coding-evaluator";
import {
  createEmptyCareerProfile,
  saveCareerProfile,
  loadCareerProfile,
  enrichCareerProfileFromResume,
} from "@/lib/profile/career-profile-service";
import { syncAssessmentResult } from "@/lib/assessment-sync";
import {
  calculateFresherReadiness,
  calculateProfessionalReadiness,
  getReadinessNextBestActions,
} from "@/lib/readiness-engines";
import { predictJobReadiness } from "@/lib/career-engine";
import { starterBundle } from "@/lib/ai/starter-bundle-service";
import { verifiedJobPool, matchCareerProfileToJob } from "@/lib/job-discovery/matching-engine";
import {
  extractTextFromResumeFile,
  evaluateResumeImpact,
  analyzeResumeLayout,
} from "@/lib/pdf-parser";
import { computeStatsFromLogs } from "@/lib/trust-engine/db-service";
import { runAndPersistPipeline } from "@/lib/trust-engine/pipeline-runner";
import { processJobRecord } from "@/lib/trust-engine/pipeline";
import { cleanAndNormalizeJob } from "@/lib/trust-engine/cleaning";
import { getSamples, clearSamples } from "@/lib/perf";
import {
  extractGitHubUsername,
  extractHackerRankUsername,
  extractLeetCodeUsername,
} from "@/lib/integrations/platform-integrations";
import { canAccessCareerStage, isInstitutionalRole, getDashboardPathForUser } from "@/lib/career-stage";
import { getNavEntries, isNavSection, type NavEntry } from "@/lib/nav-config";
import { generateResponse, generateProgressiveCopilotResponse } from "@/lib/copilot-engine";
import type { StudentFull } from "@/lib/data-loader";

describe("Phase 1-4 Repaired Workflows & Integration Tests", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("CodingPractice evaluator rejects unmodified starter code and awards scores only on passing tests", async () => {
    const twoSum = codingChallenges.find((c) => c.id === "arr1")!;
    const starterRes = await evaluateCodingSubmission(twoSum, twoSum.starterCode);
    expect(starterRes.passedAll).toBe(false);
    expect(starterRes.scorePercent).toBe(0);

    const wrongCode = `def two_sum(nums, target):\n    return [9, 9]`;
    const wrongRes = await evaluateCodingSubmission(twoSum, wrongCode);
    expect(wrongRes.passedAll).toBe(false);
    expect(wrongRes.passedCount).toBe(0);

    const validSolution = `def two_sum(nums, target):\n    for i in range(0, len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target:\n                return [i, j]\n    return []`;
    const passRes = await evaluateCodingSubmission(twoSum, validSolution);
    expect(passRes.passedAll).toBe(true);
    expect(passRes.scorePercent).toBe(100);
    expect(passRes.passedCount).toBe(passRes.totalCount);
  });

  it("CodingPractice SQL evaluator rejects unsafe DDL and verifies analytical queries", async () => {
    const sqlChallenge = codingChallenges.find((c) => c.id === "sql1")!;
    const unsafe = "DROP TABLE employees;";
    const unsafeRes = await evaluateCodingSubmission(sqlChallenge, unsafe);
    expect(unsafeRes.passedAll).toBe(false);

    const validSql = `
      SELECT MAX(Salary) AS SecondHighestSalary
      FROM Employee
      WHERE Salary < (SELECT MAX(Salary) FROM Employee);
    `;
    const validRes = await evaluateCodingSubmission(sqlChallenge, validSql);
    expect(validRes.passedAll).toBe(true);
    expect(validRes.scorePercent).toBe(100);
  });

  it("Assessment sync persists scores by career stage and prevents duplicate attemptId submissions", async () => {
    const userId = "demo-fresher-sync-test";
    await saveCareerProfile(createEmptyCareerProfile(userId, "fresher", "fresher@test.com", "Test Fresher"));

    const firstQuiz = await syncAssessmentResult({
      userId,
      role: "job_seeker",
      careerStage: "fresher",
      domain: "quiz",
      score: 85,
      attemptId: "quiz-attempt-001",
    });
    expect(firstQuiz.synced).toBe(true);
    expect(firstQuiz.duplicate).toBe(false);

    // Same attemptId must be rejected as duplicate
    const dupQuiz = await syncAssessmentResult({
      userId,
      role: "job_seeker",
      careerStage: "fresher",
      domain: "quiz",
      score: 100,
      attemptId: "quiz-attempt-001",
    });
    expect(dupQuiz.synced).toBe(false);
    expect(dupQuiz.duplicate).toBe(true);

    // Coding & interview scores also synchronize independently
    await syncAssessmentResult({
      userId,
      role: "job_seeker",
      careerStage: "fresher",
      domain: "coding",
      score: 90,
      attemptId: "coding-arr1-1",
    });
    await syncAssessmentResult({
      userId,
      role: "job_seeker",
      careerStage: "fresher",
      domain: "interview",
      score: 78,
      attemptId: "sess-interview-1",
    });

    const loaded = await loadCareerProfile(userId, "fresher");
    expect(loaded.assessmentScores.aptitudeScore).toBe(85);
    expect(loaded.assessmentScores.codingScore).toBe(90);
    expect(loaded.assessmentScores.interviewScore).toBe(78);
  });

  it("Career profile persistence retains edits for Freshers and Working Professionals without mutating user identity", async () => {
    const userId = "offline-prof-1";
    const base = createEmptyCareerProfile(userId, "professional", "pro@example.com", "Aarav Nair");
    base.currentCompany = "CloudScale Labs";
    base.currentDesignation = "Senior Data Engineer";
    base.totalExperienceYears = 5;
    base.technicalSkills = ["Python", "SQL", "Docker"];

    await saveCareerProfile(base);
    const reloaded = await loadCareerProfile(userId, "professional", "pro@example.com", "Aarav Nair");
    expect(reloaded.currentCompany).toBe("CloudScale Labs");
    expect(reloaded.totalExperienceYears).toBe(5);

    const enriched = enrichCareerProfileFromResume(
      reloaded,
      "Experienced Data Engineer proficient in Python, SQL, Machine Learning, AWS, and Kubernetes. Built pipelines improving ETL throughput by 40%.",
      "aarav_resume.pdf"
    );
    expect(enriched.currentCompany).toBe("CloudScale Labs");
    expect(enriched.totalExperienceYears).toBe(5);
    expect(enriched.technicalSkills).toContain("Python");
    expect(enriched.technicalSkills).toContain("AWS");
    expect(enriched.atsScore).toBeGreaterThan(0);
  });

  it("Local resume parser handles text resumes cleanly and rejects empty or corrupt PDFs", async () => {
    const txtFile = new File(
      ["Python SQL Machine Learning Data Visualization Experience in building analytics dashboards."],
      "resume.txt",
      { type: "text/plain" }
    );
    const parsed = await extractTextFromResumeFile(txtFile);
    expect(parsed.text).toContain("Machine Learning");
    expect(parsed.pageCount).toBe(1);

    const badPdf = new File(["NOT_A_PDF_HEADER"], "fake.pdf", { type: "application/pdf" });
    await expect(extractTextFromResumeFile(badPdf)).rejects.toThrow(/corrupted|PDF/i);

    const emptyFile = new File([""], "empty.txt", { type: "text/plain" });
    await expect(extractTextFromResumeFile(emptyFile)).rejects.toThrow(/empty/i);
  });

  it("JobDetails fallback matching uses verifiedJobPool and dynamic career profiles instead of hardcoded scores", () => {
    expect(verifiedJobPool.length).toBeGreaterThan(0);
    const targetJob = verifiedJobPool[0];
    const strongProfile = createEmptyCareerProfile("demo-fresher-id", "fresher", "f@test.com", "Fresher");
    strongProfile.technicalSkills = [...targetJob.requiredSkills];
    const emptyProfile = createEmptyCareerProfile("demo-fresher-empty", "fresher", "e@test.com", "Empty");

    const highMatch = matchCareerProfileToJob(targetJob, strongProfile);
    const lowMatch = matchCareerProfileToJob(targetJob, emptyProfile);
    expect(highMatch.overallScore).toBeGreaterThan(lowMatch.overallScore);
    expect(highMatch.matchedSkills.length).toBe(targetJob.requiredSkills.length);
    expect(lowMatch.matchedSkills.length).toBe(0);
  });

  it("Readiness engines keep Student 100pt formula deterministic with missing data shown as Pending Information", () => {
    const sparseStudent: StudentFull = {
      id: "csv-test-sparse",
      name: "Test Student",
      email: "t@college.edu",
      department: "DS",
      semester: 6,
      yearOfStudy: 3,
      attendance: 0,
      assignmentScore: 0,
      quizScore: 0,
      examScore: 0,
      gpa: 0,
      skills: [],
      projectsCompleted: 0,
      internshipsCompleted: 0,
      codingScore: 0,
      communicationScore: 0,
      resumeScore: 0,
      jobReadyScore: 0,
      riskStatus: "at-risk",
    };

    const run1 = predictJobReadiness(sparseStudent);
    const run2 = predictJobReadiness(sparseStudent);
    expect(run1.score).toBe(0);
    expect(run1.score).toBe(run2.score);
    expect(run1.factors.every((f) => f.status === "Pending Information")).toBe(true);
    expect(starterBundle.students.length).toBe(30);

    // Distinct stage readiness engines behave independently
    const fresherProf = createEmptyCareerProfile("u-f", "fresher");
    fresherProf.technicalSkills = ["Python", "SQL", "React"];
    const proProf = createEmptyCareerProfile("u-p", "professional");
    proProf.totalExperienceYears = 4;
    proProf.currentDesignation = "Backend Lead";
    const fresherRes = calculateFresherReadiness(fresherProf);
    const proRes = calculateProfessionalReadiness(proProf);
    expect(fresherRes.careerStage).toBe("fresher");
    expect(proRes.careerStage).toBe("professional");
    expect(fresherRes.factors.some((f) => f.name.includes("Certifications"))).toBe(true);
    expect(proRes.factors.some((f) => f.name.includes("Experience"))).toBe(true);
  });

  it("DataTrustCenter returns Unavailable when unpopulated and real metrics after pipeline execution", async () => {
    const emptyStats = computeStatsFromLogs([]);
    expect(emptyStats.source).toBe("unavailable");
    expect(emptyStats.totalRecords).toBe(0);
    expect(emptyStats.averageTrustScore).toBeNull();
    expect(emptyStats.qualityMetrics.completeness).toBeNull();
    expect(emptyStats.qualityMetrics.validity).toBeNull();

    const runOutcome = await runAndPersistPipeline(false);
    expect(runOutcome.processedCount).toBeGreaterThan(0);

    const computedStats = computeStatsFromLogs(runOutcome.results);
    expect(computedStats.source).toBe("local_pipeline");
    expect(computedStats.totalRecords).toBe(runOutcome.processedCount);
    expect(computedStats.qualityMetrics.completeness).not.toBeNull();
    expect(computedStats.qualityMetrics.validity).not.toBeNull();
  });

  it("Enforces strict Role and Career-Stage boundary isolation", () => {
    expect(isInstitutionalRole("student")).toBe(true);
    expect(isInstitutionalRole("faculty")).toBe(true);
    expect(isInstitutionalRole("placement")).toBe(true);
    expect(isInstitutionalRole("admin")).toBe(true);
    expect(isInstitutionalRole("job_seeker")).toBe(false);

    expect(canAccessCareerStage({ role: "job_seeker", careerStage: "fresher" }, "fresher")).toBe(true);
    expect(canAccessCareerStage({ role: "job_seeker", careerStage: "fresher" }, "student")).toBe(false);
    expect(canAccessCareerStage({ role: "job_seeker", careerStage: "professional" }, "fresher")).toBe(false);
    expect(getDashboardPathForUser({ role: "job_seeker", careerStage: "professional" })).toBe("/professional-dashboard");
    expect(getDashboardPathForUser({ role: "job_seeker", careerStage: "fresher" })).toBe("/fresher-dashboard");
    expect(getDashboardPathForUser({ role: "student", careerStage: "student" })).toBe("/student-dashboard");
  });

  it("Evaluates ATS Action-Verb Impact, PDF layout diagnostics, and records parser/sandbox perf telemetry", async () => {
    clearSamples();
    const weakText = "Responsible for Python tasks. Worked on database.";
    const strongText = [
      "Engineered automated ETL pipeline using Python and SQL reducing latency by 45% across 10000+ records.",
      "Deployed Machine Learning churn classifier achieving 94% ROC-AUC accuracy for 5000+ users.",
      "Optimized React analytics dashboard cutting load time by 60%.",
      "Education: B.E. Computer Science | Experience: Data Intern | Skills: Python, SQL | Contact: dev@example.com",
    ].join("\n");

    const weakImpact = evaluateResumeImpact(weakText, ["Python", "SQL"]);
    const strongImpact = evaluateResumeImpact(strongText, ["Python", "SQL", "Machine Learning", "React"]);
    expect(strongImpact.impactScore).toBeGreaterThan(weakImpact.impactScore);
    expect(strongImpact.impactBulletsCount).toBeGreaterThanOrEqual(2);
    expect(strongImpact.strongActionVerbsFound).toContain("engineered");

    const layoutDiag = analyzeResumeLayout("Only 10 words with missing section structure.", 1);
    expect(layoutDiag.missingSections.length).toBeGreaterThan(0);
    expect(layoutDiag.warnings.length).toBeGreaterThan(0);

    // Confirm PDF parser & Coding sandbox record measured execution latencies
    const txtFile = new File([strongText], "impact.txt", { type: "text/plain" });
    await extractTextFromResumeFile(txtFile);
    const twoSum = codingChallenges.find((c) => c.id === "arr1")!;
    await evaluateCodingSubmission(twoSum, twoSum.starterCode);

    const names = getSamples().map((s) => s.name);
    expect(names).toContain("PDF Resume Parse");
    expect(names).toContain("Coding Sandbox Eval");
  });

  it("Caps readiness scores at 100 pts and generates ordered What-If Next-Best-Actions", () => {
    const overMaxStudent: StudentFull = {
      id: "max-stu",
      name: "Top Student",
      email: "top@college.edu",
      department: "DS",
      semester: 6,
      yearOfStudy: 3,
      attendance: 120,
      assignmentScore: 100,
      quizScore: 120,
      examScore: 100,
      gpa: 12,
      skills: [
        { name: "Python", level: "Advanced" },
        { name: "SQL", level: "Advanced" },
      ],
      projectsCompleted: 10,
      internshipsCompleted: 4,
      codingScore: 120,
      communicationScore: 100,
      resumeScore: 120,
      jobReadyScore: 100,
      riskStatus: "safe",
    };
    const stuRes = predictJobReadiness(overMaxStudent);
    expect(stuRes.score).toBeLessThanOrEqual(100);

    const partialFresher = createEmptyCareerProfile("nba-fresher", "fresher");
    partialFresher.technicalSkills = ["Python", "SQL"];
    const fresherRes = calculateFresherReadiness(partialFresher);
    expect(fresherRes.score).toBeLessThanOrEqual(100);
    const fresherActions = getReadinessNextBestActions(fresherRes.factors, "fresher");
    expect(fresherActions.length).toBeGreaterThan(0);
    expect(fresherActions[0].potentialGain).toBeGreaterThan(0);
    expect(fresherActions[0].route.startsWith("/")).toBe(true);

    const maxedPro = createEmptyCareerProfile("nba-pro-max", "professional");
    maxedPro.totalExperienceYears = 12;
    maxedPro.experiences = [{ designation: "Principal Architect", isCurrent: true }];
    maxedPro.technicalSkills = ["Python", "SQL", "AWS", "Docker", "Kubernetes", "React", "Go"];
    maxedPro.softSkills = ["Leadership", "Strategy", "Mentoring", "Communication"];
    maxedPro.achievements = ["Cut cloud spend 40%", "Scaled API 10x"];
    maxedPro.projects = [{ title: "Platform v2", description: "Core rewrite", technologies: ["Go"] }];
    maxedPro.certifications = ["AWS SA Pro", "CKA"];
    maxedPro.atsScore = 100;
    maxedPro.preferences.preferredRoles = ["Staff Engineer"];
    maxedPro.careerGoals = "Lead platform teams";
    maxedPro.assessmentScores = { interviewScore: 100, communicationScore: 100, leadershipScore: 100 };
    const proRes = calculateProfessionalReadiness(maxedPro);
    expect(proRes.score).toBeLessThanOrEqual(100);
  });

  it("Data Trust Engine detects duplicate job listings and rejects invalid/anomalous postings", async () => {
    const validRaw = {
      id: "job-trust-1",
      title: "Data Scientist",
      company: "Acme AI Labs",
      location: "Bengaluru, India",
      salary_min: 800000,
      salary_max: 1200000,
      raw_skills: ["Python", "SQL"],
      collected_at: new Date().toISOString(),
    };
    const cleanedExisting = cleanAndNormalizeJob(validRaw);
    const dupCandidate = { ...validRaw, id: "job-trust-2" };
    const dupResult = await processJobRecord(dupCandidate, [cleanedExisting], 80, 50, 0);
    expect(["CONFIRMED_DUPLICATE", "POSSIBLE_DUPLICATE"]).toContain(dupResult.duplicateCheck?.status);

    const invalidMissingTitle = {
      id: "job-invalid-1",
      title: "",
      company: "",
      collected_at: new Date().toISOString(),
    };
    const invalidRes = await processJobRecord(invalidMissingTitle, [], 50, 0, 0);
    expect(invalidRes.status).toBe("REJECTED");
  });

  it("normalizes GitHub, HackerRank, and LeetCode URLs and handles cleanly", () => {
    expect(extractGitHubUsername("https://github.com/pallu6753/git")).toBe("pallu6753");
    expect(extractGitHubUsername("https://github.com/pallu6753/")).toBe("pallu6753");
    expect(extractGitHubUsername("http://www.github.com/pallu6753?tab=repositories")).toBe("pallu6753");
    expect(extractGitHubUsername("github.com/pallu6753/skillintel.git")).toBe("pallu6753");
    expect(extractGitHubUsername("@pallu6753")).toBe("pallu6753");
    expect(extractGitHubUsername("pallu6753")).toBe("pallu6753");

    expect(extractHackerRankUsername("https://www.hackerrank.com/profile/pallu6753")).toBe("pallu6753");
    expect(extractHackerRankUsername("https://hackerrank.com/pallu6753")).toBe("pallu6753");
    expect(extractHackerRankUsername("@pallu6753")).toBe("pallu6753");

    expect(extractLeetCodeUsername("https://leetcode.com/u/pallu6753/")).toBe("pallu6753");
    expect(extractLeetCodeUsername("https://leetcode.com/pallu6753")).toBe("pallu6753");
    expect(extractLeetCodeUsername("@pallu6753")).toBe("pallu6753");
  });

  it("Separates role-specific sidebar navigation cleanly without leaking institutional routes or staff roster access", () => {
    const flattenPaths = (entries: NavEntry[]) =>
      entries.flatMap((entry) => (isNavSection(entry) ? entry.items.map((i) => i.path) : [entry.path]));

    const studentEntries = getNavEntries("student");
    const studentPaths = flattenPaths(studentEntries);
    const aiSection = studentEntries.find((e) => e.label === "AI Assistant");
    expect(aiSection).toBeUndefined();
    expect(studentPaths).toContain("/ai-copilot");
    expect(studentPaths).toContain("/academic-hub");
    expect(studentPaths).toContain("/study-habits");
    expect(studentPaths).toContain("/placement-drives");
    expect(studentPaths).not.toContain("/students");
    expect(studentPaths).not.toContain("/at-risk");

    const fresherPaths = flattenPaths(getNavEntries("job_seeker", "fresher", true));
    expect(fresherPaths).toContain("/fresher-dashboard");
    expect(fresherPaths).toContain("/quiz/aptitude");
    expect(fresherPaths.some((p) => p.startsWith("/onboarding"))).toBe(false);
    expect(fresherPaths).not.toContain("/academic-hub");
    expect(fresherPaths).not.toContain("/study-habits");
    expect(fresherPaths).not.toContain("/placement-drives");

    const incompleteFresherPaths = flattenPaths(getNavEntries("job_seeker", "fresher", false));
    expect(incompleteFresherPaths).toContain("/onboarding?stage=fresher&reason=incomplete");

    const proPaths = flattenPaths(getNavEntries("job_seeker", "professional", true));
    expect(proPaths).toContain("/professional-dashboard");
    expect(proPaths.some((p) => p.startsWith("/onboarding"))).toBe(false);
    expect(proPaths).not.toContain("/coding-practice");
    expect(proPaths).not.toContain("/quiz/aptitude");
    expect(proPaths).not.toContain("/academic-hub");

    const incompleteProPaths = flattenPaths(getNavEntries("job_seeker", "professional", false));
    expect(incompleteProPaths).toContain("/onboarding?stage=professional&reason=incomplete");

    const sampleStudent: StudentFull = {
      id: "1TJ23DS001",
      name: "Abhijit Sagar",
      email: "student@test.com",
      department: "DS",
      semester: 6,
      yearOfStudy: 3,
      attendance: 85,
      assignmentScore: 80,
      quizScore: 78,
      examScore: 82,
      gpa: 8.2,
      skills: [{ name: "Python", level: "Intermediate" }],
      projectsCompleted: 2,
      internshipsCompleted: 0,
      codingScore: 72,
      communicationScore: 75,
      resumeScore: 70,
      jobReadyScore: 74,
      riskStatus: "safe",
    };

    const studentRosterReply = generateResponse("Show verified student roster", sampleStudent, ["Python", "SQL"], "student");
    expect(studentRosterReply).toContain("Institutional Roster Access Restricted");

    const facultyRosterReply = generateResponse("Show verified student roster", sampleStudent, ["Python", "SQL"], "faculty");
    expect(facultyRosterReply).toContain("SkillIntel Verified Student Roster");
  });

  it("AI Copilot falls back deterministically when live LLM is unconfigured", async () => {
    const res = await generateProgressiveCopilotResponse({
      message: "What is my readiness score?",
      role: "job_seeker",
      careerStage: "professional",
      contextSummary: "Test context",
      fallbackContent: "Fallback readiness breakdown",
      allowCloudInvoke: false,
    });
    expect(res.mode).toBe("verified_deterministic");
    expect(res.content).toBe("Fallback readiness breakdown");
  });
});
