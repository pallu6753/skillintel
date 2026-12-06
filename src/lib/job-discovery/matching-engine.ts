/**
 * SkillIntel Unified Job Discovery & Profile Matching Engine
 * Supports College Students, Independent Freshers, and Working Professionals
 * with documented stage-aware mathematical weighting, trust verification statuses,
 * and strict anti-scraping compliance.
 */

import type { StudentFull } from "@/lib/data-loader";
import type { CareerStage } from "@/lib/career-stage";
import type { CareerProfileRecord } from "@/lib/profile/career-profile-service";
import { starterBundle } from "@/lib/ai/starter-bundle-service";
import { getAllConnectedSkills } from "@/lib/integrations/platform-integrations";

export type JobSourceType = "trust_engine" | "partner_feed" | "curated_drive" | "user_import" | "demo";

export type OpportunityCategory =
  | "internship"
  | "campus_placement"
  | "graduate_trainee"
  | "entry_level"
  | "fresher"
  | "experienced"
  | "senior"
  | "career_transition";

export type VerificationStatus = "VERIFIED" | "NEEDS_REVIEW" | "REJECTED";

export interface JobOpportunity {
  id: string;
  title: string;
  company: string;
  location: string;
  workArrangement: "Remote" | "Hybrid" | "Onsite";
  employmentType?: "Full-time" | "Internship" | "Graduate Trainee" | "Contract";
  opportunityCategory?: OpportunityCategory;
  targetStages?: CareerStage[];
  departmentTarget?: string;
  requiredSkills: string[];
  optionalSkills?: string[];
  minGpa?: number;
  minProjects?: number;
  minInternships?: number;
  minExperienceYears?: number;
  maxExperienceYears?: number;
  educationRequirement?: string;
  verificationStatus?: VerificationStatus;
  source: JobSourceType;
  sourceAttribution: {
    sourceName: string;
    sourceUrl?: string;
    trustScore: number;
    verifiedAt: string;
    complianceNote?: string;
  };
  description: string;
  applyUrl?: string;
}

export interface MatchedSkillDetail {
  name: string;
  isVerified: boolean;
  evidenceSource?: string;
}

export interface ProfileJobMatch {
  jobId: string;
  overallScore: number;
  eligibilityStatus: "Eligible" | "Borderline" | "Skill Gap";
  careerStage?: CareerStage;
  factors: {
    skillScore: number;
    academicScore: number; // for students/freshers
    experienceScore?: number; // for professionals
    projectScore: number;
    preferenceScore: number;
  };
  matchedSkills: MatchedSkillDetail[];
  missingSkills: string[];
  optionalMatchedSkills: string[];
  unmetRequirements: string[];
  actionablePrepSteps: string[];
  explanation: string;
}

export interface StudentPreferences {
  targetRoles: string[];
  preferredLocations: string[];
  preferredArrangements: ("Remote" | "Hybrid" | "Onsite")[];
}

/**
 * Curated pool of verified jobs aligned across Students, Freshers, and Working Professionals.
 * Existing JOB-TE-101..105 preserved for backward compatibility.
 */
export const verifiedJobPool: JobOpportunity[] = [
  {
    id: "JOB-TE-101",
    title: "Junior Data Scientist",
    company: "Bengaluru Analytics Lab",
    location: "Bengaluru, India",
    workArrangement: "Hybrid",
    employmentType: "Full-time",
    opportunityCategory: "entry_level",
    targetStages: ["student", "fresher"],
    departmentTarget: "Data Science",
    requiredSkills: ["Python", "Machine Learning", "SQL", "Statistics"],
    optionalSkills: ["Deep Learning", "Power BI", "Git"],
    minGpa: 3.0,
    minProjects: 2,
    minInternships: 0,
    minExperienceYears: 0,
    maxExperienceYears: 2,
    educationRequirement: "Bachelor's in Data Science, CS, or Quantitative field",
    verificationStatus: "VERIFIED",
    source: "trust_engine",
    sourceAttribution: {
      sourceName: "SkillIntel Trust Engine Verified Pipeline",
      trustScore: 96,
      verifiedAt: new Date(Date.now() - 2 * 86400000).toISOString().split("T")[0],
      complianceNote: "Verified via cross-source institutional employer roster.",
    },
    description: "Build predictive models, clean and analyze relational datasets, and communicate data findings to stakeholders.",
    applyUrl: "https://example.com/careers/junior-data-scientist",
  },
  {
    id: "JOB-TE-102",
    title: "Graduate Software Engineer (Full Stack)",
    company: "NexGen Cloud Solutions",
    location: "Bengaluru, India",
    workArrangement: "Remote",
    employmentType: "Graduate Trainee",
    opportunityCategory: "graduate_trainee",
    targetStages: ["student", "fresher"],
    departmentTarget: "Computer Science",
    requiredSkills: ["Java", "SQL", "Problem Solving", "Git"],
    optionalSkills: ["TypeScript", "Python"],
    minGpa: 2.8,
    minProjects: 2,
    minInternships: 0,
    minExperienceYears: 0,
    maxExperienceYears: 1,
    educationRequirement: "B.E. / B.Tech / MCA Graduate",
    verificationStatus: "VERIFIED",
    source: "partner_feed",
    sourceAttribution: {
      sourceName: "VTU Placement Partner Feed",
      trustScore: 92,
      verifiedAt: new Date(Date.now() - 3 * 86400000).toISOString().split("T")[0],
      complianceNote: "Authorized campus & graduate recruitment listing.",
    },
    description: "Develop enterprise web microservices, design relational schemas, and participate in peer code reviews.",
    applyUrl: "https://example.com/careers/graduate-swe",
  },
  {
    id: "JOB-TE-103",
    title: "Business Intelligence Analyst Intern",
    company: "T. John Insight Partners",
    location: "Bengaluru, India",
    workArrangement: "Hybrid",
    employmentType: "Internship",
    opportunityCategory: "internship",
    targetStages: ["student", "fresher"],
    departmentTarget: "Data Science",
    requiredSkills: ["SQL", "Power BI", "Data Visualization", "Communication"],
    optionalSkills: ["Python", "Statistics"],
    minGpa: 2.5,
    minProjects: 1,
    minInternships: 0,
    minExperienceYears: 0,
    educationRequirement: "Enrolled or recent graduate in Engineering/Analytics",
    verificationStatus: "VERIFIED",
    source: "curated_drive",
    sourceAttribution: {
      sourceName: "Institutional Internship Board",
      trustScore: 95,
      verifiedAt: new Date(Date.now() - 1 * 86400000).toISOString().split("T")[0],
      complianceNote: "Official T. John Group placement coordinator verified.",
    },
    description: "Design executive dashboards in Power BI, write complex aggregation SQL queries, and deliver weekly metrics briefings.",
    applyUrl: "https://example.com/careers/bi-intern",
  },
  {
    id: "JOB-TE-104",
    title: "Machine Learning Associate",
    company: "Cognitive AI Systems",
    location: "Hyderabad, India",
    workArrangement: "Remote",
    employmentType: "Full-time",
    opportunityCategory: "fresher",
    targetStages: ["student", "fresher", "professional"],
    departmentTarget: "Data Science",
    requiredSkills: ["Python", "Machine Learning", "Deep Learning", "Statistics"],
    optionalSkills: ["Git", "Java"],
    minGpa: 3.2,
    minProjects: 3,
    minInternships: 1,
    minExperienceYears: 0,
    maxExperienceYears: 3,
    educationRequirement: "Engineering / Quantitative degree or equivalent project portfolio",
    verificationStatus: "VERIFIED",
    source: "trust_engine",
    sourceAttribution: {
      sourceName: "SkillIntel Trust Engine Verified Pipeline",
      trustScore: 94,
      verifiedAt: new Date(Date.now() - 4 * 86400000).toISOString().split("T")[0],
      complianceNote: "Multi-factor corporate registration and vacancy verification.",
    },
    description: "Train and evaluate deep learning pipelines for computer vision and NLP domains.",
    applyUrl: "https://example.com/careers/ml-associate",
  },
  {
    id: "JOB-TE-105",
    title: "Junior Database Administrator",
    company: "SecureData Infrastructure",
    location: "Bengaluru, India",
    workArrangement: "Onsite",
    employmentType: "Full-time",
    opportunityCategory: "campus_placement",
    targetStages: ["student", "fresher"],
    departmentTarget: "Information Science",
    requiredSkills: ["SQL", "Java", "Problem Solving"],
    optionalSkills: ["Python", "Git"],
    minGpa: 2.7,
    minProjects: 1,
    minInternships: 0,
    minExperienceYears: 0,
    maxExperienceYears: 2,
    educationRequirement: "B.E. / B.Tech in CS/IS/IT",
    verificationStatus: "VERIFIED",
    source: "trust_engine",
    sourceAttribution: {
      sourceName: "SkillIntel Trust Engine Verified Pipeline",
      trustScore: 90,
      verifiedAt: new Date(Date.now() - 5 * 86400000).toISOString().split("T")[0],
      complianceNote: "Verified with IT services sector registry.",
    },
    description: "Monitor database query plans, maintain integrity constraints, and optimize index performance.",
    applyUrl: "https://example.com/careers/junior-dba",
  },
  {
    id: "JOB-TE-201",
    title: "Fresher Full-Stack Developer Trainee",
    company: "OrbitCloud Technologies",
    location: "Bengaluru, India",
    workArrangement: "Hybrid",
    employmentType: "Graduate Trainee",
    opportunityCategory: "graduate_trainee",
    targetStages: ["fresher"],
    requiredSkills: ["Python", "SQL", "JavaScript", "React", "Git"],
    optionalSkills: ["TypeScript", "Docker"],
    minProjects: 2,
    minExperienceYears: 0,
    maxExperienceYears: 1,
    educationRequirement: "Recent B.E. / B.Tech / B.Sc / MCA graduate (2024–2026)",
    verificationStatus: "VERIFIED",
    source: "trust_engine",
    sourceAttribution: {
      sourceName: "SkillIntel Graduate Program Registry",
      trustScore: 91,
      verifiedAt: new Date(Date.now() - 2 * 86400000).toISOString().split("T")[0],
      complianceNote: "Verified graduate hiring program; no institutional placement fee.",
    },
    description: "Structured 6-month engineering onboarding building TypeScript, React, and PostgreSQL production services.",
  },
  {
    id: "JOB-TE-301",
    title: "Senior Machine Learning Engineer",
    company: "VertexAI FinTech Labs",
    location: "Bengaluru, India",
    workArrangement: "Hybrid",
    employmentType: "Full-time",
    opportunityCategory: "senior",
    targetStages: ["professional"],
    requiredSkills: ["Python", "Machine Learning", "SQL", "Docker", "AWS"],
    optionalSkills: ["Deep Learning", "Statistics", "Leadership"],
    minExperienceYears: 3,
    educationRequirement: "Bachelor's/Master's in STEM or 3+ yrs production ML experience",
    verificationStatus: "VERIFIED",
    source: "trust_engine",
    sourceAttribution: {
      sourceName: "SkillIntel Trust Engine Verified Pipeline",
      trustScore: 95,
      verifiedAt: new Date(Date.now() - 1 * 86400000).toISOString().split("T")[0],
      complianceNote: "Verified corporate hiring requisition.",
    },
    description: "Architect production ML scoring microservices, lead feature stores, and mentor mid-level analysts.",
  },
  {
    id: "JOB-TE-302",
    title: "Lead Data Engineer (Career Transition Track)",
    company: "StrataScale Cloud",
    location: "Remote",
    workArrangement: "Remote",
    employmentType: "Full-time",
    opportunityCategory: "career_transition",
    targetStages: ["professional"],
    requiredSkills: ["Python", "SQL", "Docker", "Git", "AWS"],
    optionalSkills: ["Power BI", "Stakeholder Management"],
    minExperienceYears: 2.5,
    educationRequirement: "2.5+ years in Analytics, BI, or Software Engineering",
    verificationStatus: "VERIFIED",
    source: "partner_feed",
    sourceAttribution: {
      sourceName: "Enterprise Engineering Partner Network",
      trustScore: 93,
      verifiedAt: new Date(Date.now() - 2 * 86400000).toISOString().split("T")[0],
      complianceNote: "Open to experienced Data Analysts transitioning into Data Engineering.",
    },
    description: "Design distributed ETL pipelines, automate warehouse governance, and collaborate across product teams.",
  },
  {
    id: "JOB-TE-303",
    title: "Analytics Engineering Manager",
    company: "PulseMetric Enterprise",
    location: "Pune, India",
    workArrangement: "Hybrid",
    employmentType: "Full-time",
    opportunityCategory: "experienced",
    targetStages: ["professional"],
    requiredSkills: ["SQL", "Python", "Power BI", "Data Visualization", "Leadership"],
    optionalSkills: ["Statistics", "AWS"],
    minExperienceYears: 3,
    educationRequirement: "3+ years production analytics experience",
    verificationStatus: "NEEDS_REVIEW",
    source: "partner_feed",
    sourceAttribution: {
      sourceName: "External Partner Feed (Pending Secondary Check)",
      trustScore: 76,
      verifiedAt: new Date(Date.now() - 6 * 86400000).toISOString().split("T")[0],
      complianceNote: "External partner listing awaiting secondary employer domain confirmation.",
    },
    description: "Own executive BI modeling, lead analytics engineers, and standardize KPI definitions.",
  },
];

/**
 * Evaluates a candidate skill map against required & optional job skills
 */
function evaluateSkillAlignment(
  job: JobOpportunity,
  skillMap: Map<string, { level: string; verified: boolean; evidence?: string }>
) {
  const matchedSkills: MatchedSkillDetail[] = [];
  const missingSkills: string[] = [];

  job.requiredSkills.forEach((req) => {
    const match = skillMap.get(req.toLowerCase());
    if (match) {
      matchedSkills.push({
        name: req,
        isVerified: match.verified,
        evidenceSource: match.evidence,
      });
    } else {
      missingSkills.push(req);
    }
  });

  const optionalMatchedSkills: string[] = [];
  if (job.optionalSkills) {
    job.optionalSkills.forEach((opt) => {
      if (skillMap.has(opt.toLowerCase())) {
        optionalMatchedSkills.push(opt);
      }
    });
  }

  const baseSkillScore =
    job.requiredSkills.length > 0
      ? (matchedSkills.length / job.requiredSkills.length) * 100
      : 100;

  const optionalBonus =
    job.optionalSkills && job.optionalSkills.length > 0
      ? (optionalMatchedSkills.length / job.optionalSkills.length) * 10
      : 0;

  const skillScore = Math.min(Math.round(baseSkillScore + optionalBonus), 100);
  return { matchedSkills, missingSkills, optionalMatchedSkills, skillScore };
}

/**
 * Calculates deterministic student profile match against a job posting (preserved for existing students)
 */
export function calculateJobMatch(
  job: JobOpportunity,
  student: StudentFull,
  preferences?: StudentPreferences,
  userId: string = "current"
): ProfileJobMatch {
  const connectedSkills = getAllConnectedSkills(userId);
  const studentSkillMap = new Map<string, { level: string; verified: boolean; evidence?: string }>();

  student.skills.forEach((s) => {
    studentSkillMap.set(s.name.toLowerCase(), {
      level: s.level,
      verified: true,
      evidence: "Verified via Academic Coursework & Department Assessments",
    });
  });

  connectedSkills.forEach((cs) => {
    const key = cs.name.toLowerCase();
    const existing = studentSkillMap.get(key);
    studentSkillMap.set(key, {
      level: cs.level || existing?.level || "Intermediate",
      verified: true,
      evidence: cs.evidence || cs.source,
    });
  });

  const { matchedSkills, missingSkills, optionalMatchedSkills, skillScore } =
    evaluateSkillAlignment(job, studentSkillMap);

  let academicScore = 100;
  const unmetRequirements: string[] = [];

  const normalizedGpa = student.gpa > 4 ? student.gpa / 2.5 : student.gpa;
  const requiredGpa = job.minGpa || 2.5;

  if (normalizedGpa < requiredGpa) {
    const deficit = requiredGpa - normalizedGpa;
    academicScore = Math.max(0, Math.round(100 - deficit * 40));
    unmetRequirements.push(
      `CGPA / GPA threshold: requires ${requiredGpa} (current: ${normalizedGpa.toFixed(1)})`
    );
  }

  let projectScore = 100;
  const minProjects = job.minProjects ?? 1;
  if (student.projectsCompleted < minProjects) {
    projectScore = Math.round((student.projectsCompleted / minProjects) * 100);
    unmetRequirements.push(
      `Requires at least ${minProjects} portfolio project(s) (completed: ${student.projectsCompleted})`
    );
  }

  let preferenceScore = 80;
  if (preferences) {
    const roleMatch = preferences.targetRoles.some(
      (r) =>
        job.title.toLowerCase().includes(r.toLowerCase()) ||
        r.toLowerCase().includes(job.title.toLowerCase())
    );
    const locationMatch = preferences.preferredLocations.some(
      (loc) => job.location.toLowerCase().includes(loc.toLowerCase()) || loc.toLowerCase() === "all"
    );
    const arrangementMatch = preferences.preferredArrangements.includes(job.workArrangement);

    let prefAcc = 40;
    if (roleMatch) prefAcc += 30;
    if (locationMatch) prefAcc += 15;
    if (arrangementMatch) prefAcc += 15;
    preferenceScore = Math.min(prefAcc, 100);
  }

  const overallScore = Math.round(
    skillScore * 0.45 +
      academicScore * 0.25 +
      projectScore * 0.15 +
      preferenceScore * 0.15
  );

  let eligibilityStatus: "Eligible" | "Borderline" | "Skill Gap";
  if (overallScore >= 75 && missingSkills.length <= 1 && unmetRequirements.length === 0) {
    eligibilityStatus = "Eligible";
  } else if (overallScore >= 55) {
    eligibilityStatus = "Borderline";
  } else {
    eligibilityStatus = "Skill Gap";
  }

  const actionablePrepSteps: string[] = [];
  if (missingSkills.length > 0) {
    actionablePrepSteps.push(
      `Complete skill quiz assessments or learning modules for: ${missingSkills.join(", ")}.`
    );
  }
  if (student.projectsCompleted < minProjects) {
    actionablePrepSteps.push(
      `Build a verified portfolio project demonstrating ${job.requiredSkills.slice(0, 2).join(" and ")}.`
    );
  }
  if (connectedSkills.length === 0) {
    actionablePrepSteps.push(
      "Connect your GitHub profile in Platform Integrations to provide automated verification evidence for your coding languages."
    );
  }
  if (actionablePrepSteps.length === 0) {
    actionablePrepSteps.push(
      "Your profile strongly aligns with this opportunity. Prepare tailored interview talking points focusing on your project achievements."
    );
  }

  const explanation = `Matched ${matchedSkills.length}/${job.requiredSkills.length} required skills (${skillScore}% skill fit). Academic eligibility: ${academicScore}%. Project readiness: ${projectScore}%. Overall match score: ${overallScore}%.`;

  return {
    jobId: job.id,
    overallScore,
    eligibilityStatus,
    careerStage: "student",
    factors: {
      skillScore,
      academicScore,
      projectScore,
      preferenceScore,
    },
    matchedSkills,
    missingSkills,
    optionalMatchedSkills,
    unmetRequirements,
    actionablePrepSteps,
    explanation,
  };
}

/**
 * Calculates explainable, career-stage-appropriate match for independent Freshers and Working Professionals.
 * Never enforces college attendance or institutional campus GPA formulas.
 */
export function matchCareerProfileToJob(
  job: JobOpportunity,
  profile: CareerProfileRecord
): ProfileJobMatch {
  const skillMap = new Map<string, { level: string; verified: boolean; evidence?: string }>();

  profile.technicalSkills.forEach((skill) => {
    skillMap.set(skill.toLowerCase(), {
      level: "Intermediate",
      verified: true,
      evidence: "Recorded in Technical Skills Profile",
    });
  });

  profile.softSkills.forEach((skill) => {
    skillMap.set(skill.toLowerCase(), {
      level: "Intermediate",
      verified: true,
      evidence: "Recorded in Professional / Soft Skills",
    });
  });

  profile.experiences.forEach((exp) => {
    (exp.skillsUsed || []).forEach((skill) => {
      skillMap.set(skill.toLowerCase(), {
        level: "Advanced",
        verified: true,
        evidence: `Applied in role: ${exp.designation}`,
      });
    });
  });

  const { matchedSkills, missingSkills, optionalMatchedSkills, skillScore } =
    evaluateSkillAlignment(job, skillMap);

  const unmetRequirements: string[] = [];
  const isPro = profile.careerStage === "professional";

  // Experience & Education Eligibility
  let qualificationScore = 100;
  const reqExp = job.minExperienceYears ?? 0;

  if (isPro) {
    const userExp = profile.totalExperienceYears ?? 0;
    if (reqExp > 0 && userExp < reqExp) {
      qualificationScore = Math.max(25, Math.round((userExp / reqExp) * 100));
      unmetRequirements.push(
        `Experience threshold: role prefers ${reqExp}+ yrs (current: ${userExp} yrs)`
      );
    }
  } else {
    // Fresher: check degree/education presence & maxExperience cap
    const hasDegree = Boolean(profile.graduationDegree || profile.educationRecords.length > 0);
    if (!hasDegree) {
      qualificationScore = 70;
      unmetRequirements.push("Education qualification missing from profile (add graduation degree).");
    }
    if (reqExp >= 2) {
      qualificationScore = Math.min(qualificationScore, 45);
      unmetRequirements.push(`Requires ${reqExp}+ years of industry experience (beyond fresher scope).`);
    }
  }

  // Portfolio / Projects / Achievements
  const portfolioCount = profile.projects.length + (isPro ? profile.achievements.length : profile.internshipExperience.length);
  const minProjects = job.minProjects ?? 1;
  let projectScore = 100;
  if (portfolioCount < minProjects) {
    projectScore = Math.round((portfolioCount / Math.max(1, minProjects)) * 100);
    unmetRequirements.push(
      `Portfolio depth: recommends at least ${minProjects} project/deliverable (current: ${portfolioCount})`
    );
  }

  // Preferences Alignment
  let preferenceScore = 70;
  if (profile.preferences.preferredRoles.length > 0 || profile.preferences.preferredLocations.length > 0) {
    const roleMatch = profile.preferences.preferredRoles.some(
      (r) =>
        job.title.toLowerCase().includes(r.toLowerCase()) ||
        r.toLowerCase().includes(job.title.toLowerCase())
    );
    const locationMatch = profile.preferences.preferredLocations.some(
      (loc) => job.location.toLowerCase().includes(loc.toLowerCase()) || loc.toLowerCase() === "remote"
    );
    const arrangementMatch = profile.preferences.workArrangements.includes(job.workArrangement);

    let acc = 45;
    if (roleMatch) acc += 30;
    if (locationMatch) acc += 15;
    if (arrangementMatch) acc += 10;
    preferenceScore = Math.min(acc, 100);
  }

  const overallScore = isPro
    ? Math.round(skillScore * 0.40 + qualificationScore * 0.30 + projectScore * 0.15 + preferenceScore * 0.15)
    : Math.round(skillScore * 0.45 + qualificationScore * 0.20 + projectScore * 0.20 + preferenceScore * 0.15);

  let eligibilityStatus: "Eligible" | "Borderline" | "Skill Gap";
  if (overallScore >= 75 && missingSkills.length <= 1 && unmetRequirements.length === 0) {
    eligibilityStatus = "Eligible";
  } else if (overallScore >= 55) {
    eligibilityStatus = "Borderline";
  } else {
    eligibilityStatus = "Skill Gap";
  }

  const actionablePrepSteps: string[] = [];
  if (missingSkills.length > 0) {
    actionablePrepSteps.push(`Bridge missing skills for this role: ${missingSkills.join(", ")}.`);
  }
  if (unmetRequirements.length > 0) {
    actionablePrepSteps.push(unmetRequirements[0]);
  }
  if ((profile.atsScore ?? 0) < 75) {
    actionablePrepSteps.push("Run your resume through the ATS Analyzer with keywords from this posting.");
  }
  if (actionablePrepSteps.length === 0) {
    actionablePrepSteps.push(
      isPro
        ? "Strong alignment for a career switch or promotion. Highlight quantified achievements in your tailored resume."
        : "Strong match for an entry-level opportunity. Tailor your resume and practice role-specific interview questions."
    );
  }

  const explanation = isPro
    ? `Matched ${matchedSkills.length}/${job.requiredSkills.length} skills (${skillScore}%), Experience fit: ${qualificationScore}%, Impact portfolio: ${projectScore}%.`
    : `Matched ${matchedSkills.length}/${job.requiredSkills.length} skills (${skillScore}%), Education fit: ${qualificationScore}%, Projects: ${projectScore}%.`;

  return {
    jobId: job.id,
    overallScore,
    eligibilityStatus,
    careerStage: profile.careerStage,
    factors: {
      skillScore,
      academicScore: qualificationScore,
      experienceScore: isPro ? qualificationScore : undefined,
      projectScore,
      preferenceScore,
    },
    matchedSkills,
    missingSkills,
    optionalMatchedSkills,
    unmetRequirements,
    actionablePrepSteps,
    explanation,
  };
}

/**
 * Discovers and ranks all available jobs against a student profile (preserved signature)
 */
export function discoverAndMatchJobs(
  student: StudentFull,
  preferences?: StudentPreferences,
  userId: string = "current"
): (JobOpportunity & { match: ProfileJobMatch })[] {
  const combinedJobs: JobOpportunity[] = [...verifiedJobPool].filter(
    (j) => !j.targetStages || j.targetStages.includes("student")
  );

  starterBundle.jobPostings.forEach((dj) => {
    if (!combinedJobs.some((j) => j.id === dj.job_id)) {
      combinedJobs.push({
        id: dj.job_id,
        title: dj.title,
        company: dj.company,
        location: dj.location,
        workArrangement: "Hybrid",
        employmentType: "Full-time",
        opportunityCategory: "campus_placement",
        targetStages: ["student", "fresher"],
        requiredSkills: dj.required_skills || [],
        minGpa: 2.5,
        minProjects: 1,
        verificationStatus: "NEEDS_REVIEW",
        source: "demo",
        sourceAttribution: {
          sourceName: "Starter Bundle Sample Job",
          trustScore: 85,
          verifiedAt: "2026-10-01",
          complianceNote: "Synthetic sample vacancy provided for system evaluation.",
        },
        description: "Sample position for readiness evaluation.",
      });
    }
  });

  return combinedJobs
    .map((job) => ({
      ...job,
      match: calculateJobMatch(job, student, preferences, userId),
    }))
    .sort((a, b) => b.match.overallScore - a.match.overallScore);
}

/**
 * Discovers and ranks opportunities tailored to a Fresher or Working Professional profile.
 */
export function discoverJobsForCareerProfile(
  profile: CareerProfileRecord
): (JobOpportunity & { match: ProfileJobMatch })[] {
  const stageJobs = verifiedJobPool.filter(
    (j) => !j.targetStages || j.targetStages.includes(profile.careerStage)
  );

  return stageJobs
    .map((job) => ({
      ...job,
      match: matchCareerProfileToJob(job, profile),
    }))
    .sort((a, b) => b.match.overallScore - a.match.overallScore);
}

/**
 * Parses and analyzes a user-pasted external job description (e.g. from LinkedIn or company sites)
 * Adheres strictly to anti-scraping policy: user provides the text voluntarily for matching.
 */
export function analyzeCustomJobPosting(
  rawText: string,
  student: StudentFull,
  preferences?: StudentPreferences,
  userId: string = "current"
): JobOpportunity & { match: ProfileJobMatch } {
  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
  const title = lines[0] || "Custom Target Role";
  const company = lines[1] || "Target Company (User Provided)";

  const knownSkills = [
    "Python", "SQL", "Java", "Machine Learning", "Deep Learning", "Statistics",
    "Power BI", "Data Visualization", "Git", "TypeScript", "JavaScript", "C++",
    "Communication", "Problem Solving", "Excel", "Docker", "AWS", "Linux",
    "React", "Leadership", "Stakeholder Management",
  ];

  const lowerText = rawText.toLowerCase();
  const detectedSkills = knownSkills.filter((s) => lowerText.includes(s.toLowerCase()));

  const customJob: JobOpportunity = {
    id: `CUSTOM-${Date.now()}`,
    title,
    company,
    location: "Target Location (User Provided)",
    workArrangement: lowerText.includes("remote")
      ? "Remote"
      : lowerText.includes("hybrid")
      ? "Hybrid"
      : "Onsite",
    requiredSkills: detectedSkills.length > 0 ? detectedSkills : ["Problem Solving", "Communication"],
    minGpa: lowerText.includes("cgpa") || lowerText.includes("gpa") ? 3.0 : 2.5,
    minProjects: 2,
    verificationStatus: "NEEDS_REVIEW",
    source: "user_import",
    sourceAttribution: {
      sourceName: "User-Provided Job Description (Direct Paste)",
      trustScore: 100,
      verifiedAt: new Date().toISOString().split("T")[0],
      complianceNote: "Analyzed via user direct input. Complies with LinkedIn terms by avoiding automated scraping.",
    },
    description: rawText.slice(0, 500) + (rawText.length > 500 ? "..." : ""),
  };

  const match = calculateJobMatch(customJob, student, preferences, userId);

  return {
    ...customJob,
    match,
  };
}

export function analyzeCustomJobForCareerProfile(
  rawText: string,
  profile: CareerProfileRecord
): JobOpportunity & { match: ProfileJobMatch } {
  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
  const title = lines[0] || "Custom Target Role";
  const company = lines[1] || "Target Company (User Provided)";

  const knownSkills = [
    "Python", "SQL", "Java", "Machine Learning", "Deep Learning", "Statistics",
    "Power BI", "Data Visualization", "Git", "TypeScript", "JavaScript", "C++",
    "Communication", "Problem Solving", "Excel", "Docker", "AWS", "Linux",
    "React", "Leadership", "Stakeholder Management",
  ];

  const lowerText = rawText.toLowerCase();
  const detectedSkills = knownSkills.filter((s) => lowerText.includes(s.toLowerCase()));
  const expMatch = lowerText.match(/(\d+)\+?\s*years?/);

  const customJob: JobOpportunity = {
    id: `CUSTOM-${Date.now()}`,
    title,
    company,
    location: "Target Location (User Provided)",
    workArrangement: lowerText.includes("remote")
      ? "Remote"
      : lowerText.includes("hybrid")
      ? "Hybrid"
      : "Onsite",
    requiredSkills: detectedSkills.length > 0 ? detectedSkills : ["Problem Solving", "Communication"],
    minExperienceYears: expMatch ? Number(expMatch[1]) : 0,
    minProjects: 1,
    verificationStatus: "NEEDS_REVIEW",
    source: "user_import",
    sourceAttribution: {
      sourceName: "User-Provided Job Description (Direct Paste)",
      trustScore: 100,
      verifiedAt: new Date().toISOString().split("T")[0],
      complianceNote: "Analyzed via user direct input without scraping.",
    },
    description: rawText.slice(0, 500) + (rawText.length > 500 ? "..." : ""),
  };

  return {
    ...customJob,
    match: matchCareerProfileToJob(customJob, profile),
  };
}
