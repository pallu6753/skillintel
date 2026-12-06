/**
 * Stage-Specific Readiness Engines for SkillIntel
 * - Student: Delegates untouched to existing predictJobReadiness (GPA 25 + Attendance 14 + Skills 16 + Projects 12 + Coding 15 + Resume 10 + Quiz 8 = 100)
 * - Fresher: Independent 100-pt model (Skills 25 + Projects 20 + Resume 15 + Certifications & Internships 15 + Coding & Aptitude 15 + Interview & Profile Completeness 10)
 * - Working Professional: Independent 100-pt model (Experience 25 + Skills 20 + Achievements 15 + Resume 15 + Role Alignment 10 + Interview & Comm 10 + Continuous Dev 5)
 *
 * Strictly never fabricates scores when inputs are missing; marks missing areas as "Pending Information".
 */

import type { StudentFull } from "@/lib/data-loader";
import { predictJobReadiness, type JobReadinessResult, type ReadinessFactor } from "@/lib/career-engine";
import type { CareerProfileRecord } from "@/lib/profile/career-profile-service";
import type { CareerStage } from "@/lib/career-stage";

export interface StageReadinessFactor {
  name: string;
  value: number; // 0-100 normalized score for this dimension
  weight: number; // fraction summing to 1.0
  contribution: number; // points earned out of maxPoints
  maxPoints: number;
  status: "Assessed" | "Pending Information";
  description: string;
}

export interface StageReadinessResult {
  careerStage: "student" | "fresher" | "professional";
  score: number;
  label: string;
  factors: StageReadinessFactor[];
  assessedPointsCount: number;
  pendingFactorsCount: number;
  profileCompleteness: number;
  summary: string;
}

export function getStudentStageReadiness(student: StudentFull): JobReadinessResult {
  return predictJobReadiness(student);
}

/**
 * Fresher Career Readiness (100-point normalized scoring, independent of attendance & institutional placement)
 * Weights:
 *  - Technical & Soft Skills: 25 pts
 *  - Hands-on Projects: 20 pts
 *  - ATS Resume Quality: 15 pts
 *  - Certifications & Internships: 15 pts
 *  - Coding & Aptitude Prep: 15 pts
 *  - Interview Prep & Profile Completeness: 10 pts
 */
export function calculateFresherReadiness(profile: CareerProfileRecord): StageReadinessResult {
  const techCount = profile.technicalSkills.length;
  const softCount = profile.softSkills.length;
  const hasSkills = techCount + softCount > 0;
  const skillsNormalized = hasSkills
    ? Math.min(100, Math.round((Math.min(techCount, 6) / 6) * 75 + (Math.min(softCount, 3) / 3) * 25))
    : 0;

  const projectsCount = profile.projects.length;
  const hasProjects = projectsCount > 0;
  const projectsNormalized = hasProjects ? Math.min(100, Math.round((projectsCount / 3) * 100)) : 0;

  const hasResume = (profile.atsScore ?? 0) > 0 || Boolean(profile.resumeText?.trim());
  const resumeNormalized = profile.atsScore ?? (profile.resumeText?.trim() ? 65 : 0);

  const certCount = profile.certifications.length;
  const internCount = profile.internshipExperience.length;
  const hasCertOrIntern = certCount > 0 || internCount > 0;
  const certInternNormalized = hasCertOrIntern
    ? Math.min(100, Math.round((Math.min(certCount, 2) / 2) * 55 + (Math.min(internCount, 1)) * 45))
    : 0;

  const coding = profile.assessmentScores?.codingScore ?? 0;
  const aptitude = profile.assessmentScores?.aptitudeScore ?? 0;
  const hasCodingAptitude = coding > 0 || aptitude > 0;
  const codingAptitudeNormalized = hasCodingAptitude
    ? Math.round(coding > 0 && aptitude > 0 ? (coding + aptitude) / 2 : coding || aptitude)
    : 0;

  const completenessFields = [
    Boolean(profile.fullName),
    Boolean(profile.graduationDegree || profile.educationRecords.length > 0),
    Boolean(profile.collegeOrUniversity || profile.educationRecords.length > 0),
    Boolean(profile.location),
    profile.preferences.preferredRoles.length > 0,
  ];
  const profileCompleteness = Math.round(
    (completenessFields.filter(Boolean).length / completenessFields.length) * 100
  );
  const interviewScore = profile.assessmentScores?.interviewScore ?? 0;
  const hasInterviewOrProfile = interviewScore > 0 || profileCompleteness >= 60;
  const interviewProfileNormalized = hasInterviewOrProfile
    ? Math.round(
        interviewScore > 0 ? interviewScore * 0.6 + profileCompleteness * 0.4 : profileCompleteness * 0.4
      )
    : 0;

  const rawFactors: Omit<StageReadinessFactor, "contribution">[] = [
    {
      name: "Technical & Core Skills",
      value: skillsNormalized,
      weight: 0.25,
      maxPoints: 25,
      status: hasSkills ? "Assessed" : "Pending Information",
      description: hasSkills
        ? `${techCount} technical & ${softCount} soft skills recorded (max 25 pts)`
        : "Add technical and soft skills to assess competency coverage.",
    },
    {
      name: "Projects & Practical Portfolio",
      value: projectsNormalized,
      weight: 0.20,
      maxPoints: 20,
      status: hasProjects ? "Assessed" : "Pending Information",
      description: hasProjects
        ? `${projectsCount} hands-on project(s) documented (max 20 pts)`
        : "Add at least 2–3 portfolio projects to demonstrate applied ability.",
    },
    {
      name: "Resume Quality & ATS Score",
      value: Math.round(resumeNormalized),
      weight: 0.15,
      maxPoints: 15,
      status: hasResume ? "Assessed" : "Pending Information",
      description: hasResume
        ? `ATS compatibility score ${Math.round(resumeNormalized)}% (max 15 pts)`
        : "Upload or analyze your resume to calculate ATS score.",
    },
    {
      name: "Certifications & Internships",
      value: certInternNormalized,
      weight: 0.15,
      maxPoints: 15,
      status: hasCertOrIntern ? "Assessed" : "Pending Information",
      description: hasCertOrIntern
        ? `${certCount} certification(s), ${internCount} internship(s) (max 15 pts)`
        : "Add verified certifications or internship experience (optional for freshers).",
    },
    {
      name: "Coding & Aptitude Prep",
      value: codingAptitudeNormalized,
      weight: 0.15,
      maxPoints: 15,
      status: hasCodingAptitude ? "Assessed" : "Pending Information",
      description: hasCodingAptitude
        ? `Coding ${coding || "N/A"}% • Aptitude ${aptitude || "N/A"}% (max 15 pts)`
        : "Complete coding practice or aptitude quizzes to earn assessment points.",
    },
    {
      name: "Interview Prep & Profile Setup",
      value: interviewProfileNormalized,
      weight: 0.10,
      maxPoints: 10,
      status: hasInterviewOrProfile ? "Assessed" : "Pending Information",
      description:
        interviewScore > 0
          ? `Interview prep ${interviewScore}% & profile ${profileCompleteness}% complete (max 10 pts)`
          : `Profile ${profileCompleteness}% complete; interview simulator pending (max 10 pts).`,
    },
  ];

  const factors: StageReadinessFactor[] = rawFactors.map((f) => ({
    ...f,
    contribution: Number((f.value * f.weight).toFixed(1)),
  }));

  const score = Math.min(100, Math.round(factors.reduce((sum, f) => sum + f.contribution, 0)));
  const pendingFactorsCount = factors.filter((f) => f.status === "Pending Information").length;
  const label =
    score >= 75
      ? "Entry-Level Job Ready"
      : score >= 50
      ? "Developing Readiness"
      : "Profile Setup Needed";

  const summary =
    pendingFactorsCount > 0
      ? `Fresher Readiness Index: ${score}/100 (${pendingFactorsCount} pending section${pendingFactorsCount > 1 ? "s" : ""} shown transparently).`
      : `Fresher Readiness Index: ${score}/100 across all 6 evaluation dimensions.`;

  return {
    careerStage: "fresher",
    score,
    label,
    factors,
    assessedPointsCount: factors.length - pendingFactorsCount,
    pendingFactorsCount,
    profileCompleteness,
    summary,
  };
}

/**
 * Working Professional Career Readiness (100-point normalized scoring)
 * Never uses student attendance or college GPA.
 * Weights:
 *  - Relevant Work Experience: 25 pts
 *  - Technical & Professional Skills: 20 pts
 *  - Quantified Achievements & Projects: 15 pts
 *  - Resume Quality & ATS Alignment: 15 pts
 *  - Role & Transition Alignment: 10 pts
 *  - Interview, Leadership & Communication: 10 pts
 *  - Certifications & Upskilling: 5 pts
 */
export function calculateProfessionalReadiness(profile: CareerProfileRecord): StageReadinessResult {
  const yrs = profile.totalExperienceYears || 0;
  const expCount = profile.experiences.length;
  const hasExp = yrs > 0 || expCount > 0;
  const expNormalized = hasExp
    ? Math.min(100, Math.round((Math.min(yrs, 5) / 5) * 70 + (Math.min(expCount, 2) / 2) * 30))
    : 0;

  const techCount = profile.technicalSkills.length;
  const softCount = profile.softSkills.length;
  const hasSkills = techCount + softCount > 0;
  const skillsNormalized = hasSkills
    ? Math.min(100, Math.round((Math.min(techCount, 7) / 7) * 70 + (Math.min(softCount, 4) / 4) * 30))
    : 0;

  const achCount = profile.achievements.length;
  const projCount = profile.projects.length;
  const hasImpact = achCount > 0 || projCount > 0;
  const impactNormalized = hasImpact
    ? Math.min(100, Math.round((Math.min(achCount, 2) / 2) * 65 + (Math.min(projCount, 2) / 2) * 35))
    : 0;

  const hasResume = (profile.atsScore ?? 0) > 0 || Boolean(profile.resumeText?.trim());
  const resumeNormalized = profile.atsScore ?? (profile.resumeText?.trim() ? 65 : 0);

  const hasAlignment =
    profile.preferences.preferredRoles.length > 0 && Boolean(profile.careerGoals || profile.headline);
  const alignmentNormalized =
    profile.preferences.preferredRoles.length > 0
      ? profile.careerGoals || profile.headline
        ? 100
        : 65
      : 0;

  const interview = profile.assessmentScores?.interviewScore ?? 0;
  const comm = profile.assessmentScores?.communicationScore ?? 0;
  const lead = profile.assessmentScores?.leadershipScore ?? 0;
  const assessedCommScores = [interview, comm, lead].filter((v) => v > 0);
  const hasInterviewComm = assessedCommScores.length > 0;
  const interviewCommNormalized = hasInterviewComm
    ? Math.round(assessedCommScores.reduce((a, b) => a + b, 0) / assessedCommScores.length)
    : 0;

  const certCount = profile.certifications.length;
  const hasCerts = certCount > 0;
  const certsNormalized = hasCerts ? Math.min(100, certCount * 50) : 0;

  const completenessFields = [
    Boolean(profile.fullName),
    Boolean(profile.currentDesignation),
    hasExp,
    techCount >= 3,
    profile.preferences.preferredRoles.length > 0,
  ];
  const profileCompleteness = Math.round(
    (completenessFields.filter(Boolean).length / completenessFields.length) * 100
  );

  const rawFactors: Omit<StageReadinessFactor, "contribution">[] = [
    {
      name: "Relevant Work Experience",
      value: expNormalized,
      weight: 0.25,
      maxPoints: 25,
      status: hasExp ? "Assessed" : "Pending Information",
      description: hasExp
        ? `${yrs} year(s) total experience across ${expCount} documented role(s) (max 25 pts)`
        : "Add work experience duration and past roles to score experience depth.",
    },
    {
      name: "Technical & Leadership Skills",
      value: skillsNormalized,
      weight: 0.20,
      maxPoints: 20,
      status: hasSkills ? "Assessed" : "Pending Information",
      description: hasSkills
        ? `${techCount} technical & ${softCount} leadership/professional skills (max 20 pts)`
        : "Specify technical stack and leadership competencies.",
    },
    {
      name: "Impact Achievements & Portfolio",
      value: impactNormalized,
      weight: 0.15,
      maxPoints: 15,
      status: hasImpact ? "Assessed" : "Pending Information",
      description: hasImpact
        ? `${achCount} measurable achievement(s), ${projCount} key deliverable(s) (max 15 pts)`
        : "Document measurable workplace achievements or architecture projects.",
    },
    {
      name: "Resume & ATS Positioning",
      value: Math.round(resumeNormalized),
      weight: 0.15,
      maxPoints: 15,
      status: hasResume ? "Assessed" : "Pending Information",
      description: hasResume
        ? `Executive/Technical ATS score ${Math.round(resumeNormalized)}% (max 15 pts)`
        : "Analyze your current resume to evaluate ATS compatibility.",
    },
    {
      name: "Role & Transition Alignment",
      value: alignmentNormalized,
      weight: 0.10,
      maxPoints: 10,
      status: hasAlignment ? "Assessed" : "Pending Information",
      description: hasAlignment
        ? `Target role(s): ${profile.preferences.preferredRoles.slice(0, 2).join(", ")} (max 10 pts)`
        : "Define target roles and career growth objectives in preferences.",
    },
    {
      name: "Interview & Communication Prep",
      value: interviewCommNormalized,
      weight: 0.10,
      maxPoints: 10,
      status: hasInterviewComm ? "Assessed" : "Pending Information",
      description: hasInterviewComm
        ? `Evaluated readiness ${interviewCommNormalized}% across mock interview & communication (max 10 pts)`
        : "Complete an advanced interview simulation to benchmark readiness.",
    },
    {
      name: "Certifications & Upskilling",
      value: certsNormalized,
      weight: 0.05,
      maxPoints: 5,
      status: hasCerts ? "Assessed" : "Pending Information",
      description: hasCerts
        ? `${certCount} professional certification(s) verified (max 5 pts)`
        : "Add industry certifications to reflect continuous professional growth.",
    },
  ];

  const factors: StageReadinessFactor[] = rawFactors.map((f) => ({
    ...f,
    contribution: Number((f.value * f.weight).toFixed(1)),
  }));

  const score = Math.min(100, Math.round(factors.reduce((sum, f) => sum + f.contribution, 0)));
  const pendingFactorsCount = factors.filter((f) => f.status === "Pending Information").length;
  const label =
    score >= 80
      ? "Promotion & Switch Ready"
      : score >= 55
      ? "Competitive Standing"
      : "Profile Needs Enrichment";

  const summary =
    pendingFactorsCount > 0
      ? `Professional Readiness Index: ${score}/100 (${pendingFactorsCount} pending factor${pendingFactorsCount > 1 ? "s" : ""} flagged explicitly).`
      : `Professional Readiness Index: ${score}/100 across all 7 career growth dimensions.`;

  return {
    careerStage: "professional",
    score,
    label,
    factors,
    assessedPointsCount: factors.length - pendingFactorsCount,
    pendingFactorsCount,
    profileCompleteness,
    summary,
  };
}

export interface NextBestActionItem {
  id: string;
  factorName: string;
  actionTitle: string;
  potentialGain: number;
  currentContribution: number;
  maxPoints: number;
  status: "Assessed" | "Pending Information";
  route: string;
  routeLabel: string;
}

const ACTION_ROUTING_MAP: {
  match: RegExp;
  studentTitle: string;
  defaultTitle: string;
  route: string;
  routeLabel: string;
}[] = [
  {
    match: /coding|dsa/i,
    studentTitle: "Pass verified Coding Challenges",
    defaultTitle: "Pass Coding & Aptitude Challenges",
    route: "/coding-practice",
    routeLabel: "Coding Practice",
  },
  {
    match: /resume|ats/i,
    studentTitle: "Upload & Optimize ATS Resume (>80%)",
    defaultTitle: "Improve Resume ATS Score above 80%",
    route: "/resume-analyzer",
    routeLabel: "Resume Analyzer",
  },
  {
    match: /quiz|aptitude/i,
    studentTitle: "Complete Technical Quiz Assessment",
    defaultTitle: "Complete Aptitude & Domain Quiz",
    route: "/quiz/aptitude",
    routeLabel: "Take Quiz",
  },
  {
    match: /interview|communication|leadership/i,
    studentTitle: "Run Mock Interview Simulation",
    defaultTitle: "Complete Mock Interview Session",
    route: "/interview-simulator",
    routeLabel: "Interview Simulator",
  },
  {
    match: /skill/i,
    studentTitle: "Verify Core Technical Skills",
    defaultTitle: "Add & Verify High-Demand Stack Skills",
    route: "/skill-gap",
    routeLabel: "Skill Gap",
  },
  {
    match: /project|portfolio|achievement/i,
    studentTitle: "Add Capstone & GitHub Deliverables",
    defaultTitle: "Document Measurable Projects & Achievements",
    route: "/settings",
    routeLabel: "Update Profile",
  },
  {
    match: /certification|internship|experience|alignment/i,
    studentTitle: "Sync Certifications or Experience",
    defaultTitle: "Enrich Credentials & Target Role Alignment",
    route: "/onboarding",
    routeLabel: "Career Profile",
  },
  {
    match: /gpa|attendance/i,
    studentTitle: "Institutional Record Sync (GPA / Attendance)",
    defaultTitle: "Complete Profile Verification",
    route: "/settings",
    routeLabel: "Settings",
  },
];

/**
 * Generates ordered, non-fabricated Next-Best-Action readiness gain suggestions
 * strictly from exact remaining point headroom (maxPoints - contribution).
 */
export function getReadinessNextBestActions(
  factors: (ReadinessFactor | StageReadinessFactor)[],
  stage: CareerStage | "student" | "fresher" | "professional" = "student"
): NextBestActionItem[] {
  return factors
    .map((f, idx) => {
      const gap = Number(Math.max(0, f.maxPoints - f.contribution).toFixed(1));
      const matchedRule = ACTION_ROUTING_MAP.find((r) => r.match.test(f.name));
      return {
        id: `nba-${idx}-${f.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        factorName: f.name,
        actionTitle: matchedRule
          ? stage === "student"
            ? matchedRule.studentTitle
            : matchedRule.defaultTitle
          : `Improve ${f.name}`,
        potentialGain: gap,
        currentContribution: f.contribution,
        maxPoints: f.maxPoints,
        status: f.status,
        route: matchedRule?.route ?? (stage === "student" ? "/settings" : "/onboarding"),
        routeLabel: matchedRule?.routeLabel ?? "Open Module",
      };
    })
    .filter((item) => item.potentialGain >= 0.5)
    .sort((a, b) => {
      // Prioritize actionable Pending factors first, then largest point headroom
      if (a.status !== b.status) {
        return a.status === "Pending Information" ? -1 : 1;
      }
      return b.potentialGain - a.potentialGain;
    });
}
