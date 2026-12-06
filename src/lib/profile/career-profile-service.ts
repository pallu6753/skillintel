/**
 * Career Profile Service for Independent Freshers & Working Professionals.
 * Persists strictly to owner-scoped career_* tables in Supabase with automatic
 * localStorage fallback when offline/demo. Never writes to institutional student tables.
 */

import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { CareerStage } from "@/lib/career-stage";
import { parseAndExtractResume } from "@/lib/profile/student-profile-service";

export interface CareerProjectItem {
  title: string;
  description: string;
  technologies: string[];
  link?: string;
}

export interface EducationRecordItem {
  id?: string;
  degree: string;
  institution: string;
  fieldOfStudy?: string;
  startYear?: number;
  endYear?: number;
  grade?: string;
  isCurrent?: boolean;
}

export interface ProfessionalExperienceItem {
  id?: string;
  company?: string;
  designation: string;
  industry?: string;
  employmentType?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  responsibilities?: string;
  achievements?: string[];
  skillsUsed?: string[];
}

export interface InternshipExperienceItem {
  role: string;
  company: string;
  duration?: string;
  description?: string;
}

export interface CareerPreferencesData {
  preferredRoles: string[];
  preferredLocations: string[];
  preferredIndustries: string[];
  employmentTypes: string[];
  workArrangements: ("Remote" | "Hybrid" | "Onsite")[];
  expectedSalaryMin?: number | null;
  expectedSalaryMax?: number | null;
  salaryCurrency?: string;
  noticePeriodDays?: number | null;
}

export interface CareerProfileRecord {
  userId: string;
  careerStage: Exclude<CareerStage, "student">;
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  headline?: string;
  // Fresher fields
  graduationDegree?: string;
  collegeOrUniversity?: string;
  graduationYear?: number | null;
  specialization?: string;
  internshipExperience: InternshipExperienceItem[];
  // Professional fields
  employmentStatus?: string;
  currentCompany?: string;
  currentDesignation?: string;
  industry?: string;
  totalExperienceYears: number;
  careerGoals?: string;
  experiences: ProfessionalExperienceItem[];
  educationRecords: EducationRecordItem[];
  // Shared career assets
  technicalSkills: string[];
  softSkills: string[];
  projects: CareerProjectItem[];
  certifications: string[];
  achievements: string[];
  resumeText?: string;
  resumeFileName?: string;
  atsScore: number | null;
  assessmentScores: {
    codingScore?: number;
    aptitudeScore?: number;
    interviewScore?: number;
    communicationScore?: number;
    leadershipScore?: number;
  };
  preferences: CareerPreferencesData;
  onboardingCompleted: boolean;
  updatedAt: string;
}

const STORAGE_PREFIX = "skillintel_career_profile_v1_";

export function createDemoFresherProfile(userId: string = "demo-fresher-id", email = "fresher@test.com", name = "Ananya Nair"): CareerProfileRecord {
  return {
    userId,
    careerStage: "fresher",
    fullName: name,
    email,
    phone: "+91 98450 11223",
    location: "Bengaluru, India",
    headline: "B.E. Computer Science Graduate | Python, SQL & Full-Stack Engineering",
    graduationDegree: "B.E. Computer Science & Engineering",
    collegeOrUniversity: "Visvesvaraya Technological University (VTU)",
    graduationYear: 2026,
    specialization: "Data Engineering & Web Systems",
    internshipExperience: [
      {
        role: "Software Engineering Intern",
        company: "CloudScale Systems",
        duration: "3 Months",
        description: "Built REST endpoints in Python/FastAPI and automated SQL validation tests.",
      },
    ],
    totalExperienceYears: 0,
    experiences: [],
    educationRecords: [
      {
        degree: "B.E. Computer Science & Engineering",
        institution: "VTU Affiliated Institute",
        fieldOfStudy: "Computer Science",
        startYear: 2022,
        endYear: 2026,
        grade: "8.4 CGPA",
        isCurrent: false,
      },
    ],
    technicalSkills: ["Python", "SQL", "JavaScript", "TypeScript", "React", "Git", "Docker"],
    softSkills: ["Communication", "Problem Solving", "Team Collaboration"],
    projects: [
      {
        title: "Real-Time Telemetry Pipeline",
        description: "Processed streaming IoT logs with Python, PostgreSQL, and Dockerized dashboards.",
        technologies: ["Python", "SQL", "Docker"],
      },
      {
        title: "Campus Placement Portal UI",
        description: "Built responsive React + TypeScript application with role-based search.",
        technologies: ["React", "TypeScript", "Git"],
      },
    ],
    certifications: [
      "AWS Cloud Practitioner Essentials",
      "SQL Advanced Problem Solving Certificate",
    ],
    achievements: ["Finalist, State Smart Hackathon 2025"],
    resumeFileName: "Ananya_Nair_Fresher_SWE_2026.pdf",
    atsScore: 84,
    assessmentScores: {
      codingScore: 78,
      aptitudeScore: 82,
      interviewScore: 76,
    },
    preferences: {
      preferredRoles: ["Graduate Software Engineer", "Junior Data Scientist", "Data Analyst"],
      preferredLocations: ["Bengaluru", "Hyderabad", "Remote"],
      preferredIndustries: ["Software & Cloud", "Analytics", "FinTech"],
      employmentTypes: ["Full-time", "Graduate Trainee", "Internship"],
      workArrangements: ["Hybrid", "Remote"],
    },
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoProfessionalProfile(userId: string = "demo-professional-id", email = "professional@test.com", name = "Vikram Kulkarni"): CareerProfileRecord {
  return {
    userId,
    careerStage: "professional",
    fullName: name,
    email,
    phone: "+91 99001 44556",
    location: "Bengaluru, India",
    headline: "Senior Data Analyst → Transitioning to ML / Data Engineering Lead",
    employmentStatus: "Currently Employed",
    currentCompany: "FinSight Analytics Pvt Ltd",
    currentDesignation: "Data Analyst II",
    industry: "FinTech & Enterprise Analytics",
    totalExperienceYears: 3.5,
    careerGoals: "Transition into a Senior Machine Learning Engineer or Lead Data Engineer role.",
    internshipExperience: [],
    educationRecords: [
      {
        degree: "B.Tech Information Technology",
        institution: "National Institute of Engineering",
        fieldOfStudy: "Information Technology",
        startYear: 2018,
        endYear: 2022,
        grade: "First Class with Distinction",
        isCurrent: false,
      },
    ],
    experiences: [
      {
        company: "FinSight Analytics Pvt Ltd",
        designation: "Data Analyst II",
        industry: "FinTech",
        employmentType: "Full-time",
        startDate: "2024-04",
        isCurrent: true,
        responsibilities: "Lead ETL automation, anomaly detection dashboards, and cohort modeling for 1.2M active accounts.",
        achievements: [
          "Reduced batch reporting latency by 58% via PostgreSQL partitioning & Python pipelines",
          "Mentored 3 junior analysts on SQL optimization and CI/CD workflows",
        ],
        skillsUsed: ["Python", "SQL", "Machine Learning", "Power BI", "Docker"],
      },
      {
        company: "RetailPulse Tech",
        designation: "Junior Business Analyst",
        industry: "Retail Analytics",
        employmentType: "Full-time",
        startDate: "2022-07",
        endDate: "2024-03",
        isCurrent: false,
        responsibilities: "Built KPI reporting suites and churn propensity models.",
        achievements: ["Improved retention campaign lift by 14% across Q4 cohorts"],
        skillsUsed: ["SQL", "Python", "Data Visualization", "Statistics"],
      },
    ],
    technicalSkills: [
      "Python",
      "SQL",
      "Machine Learning",
      "Statistics",
      "Power BI",
      "Data Visualization",
      "Docker",
      "Git",
      "AWS",
    ],
    softSkills: ["Leadership", "Stakeholder Management", "Communication", "Mentoring"],
    projects: [
      {
        title: "Credit Default Risk Scoring Service",
        description: "Productionized gradient-boosted inference API with automated drift alerts.",
        technologies: ["Python", "Machine Learning", "Docker", "AWS"],
      },
    ],
    certifications: [
      "AWS Certified Data Engineer – Associate",
      "DeepLearning.AI Machine Learning Specialization",
    ],
    achievements: [
      "Reduced enterprise ETL runtime by 58% saving 18 engineering hours/week",
      "Top Performer Award Q2 2025",
    ],
    resumeFileName: "Vikram_Kulkarni_Senior_Data_ML_Resume.pdf",
    atsScore: 91,
    assessmentScores: {
      codingScore: 86,
      interviewScore: 84,
      communicationScore: 88,
      leadershipScore: 85,
    },
    preferences: {
      preferredRoles: ["Machine Learning Engineer", "Senior Data Engineer", "Lead Data Scientist"],
      preferredLocations: ["Bengaluru", "Pune", "Remote"],
      preferredIndustries: ["AI & ML", "FinTech", "Enterprise SaaS"],
      employmentTypes: ["Full-time"],
      workArrangements: ["Hybrid", "Remote"],
      noticePeriodDays: 30,
    },
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyCareerProfile(
  userId: string,
  careerStage: Exclude<CareerStage, "student">,
  fullName = "",
  email = ""
): CareerProfileRecord {
  return {
    userId,
    careerStage,
    fullName,
    email,
    internshipExperience: [],
    totalExperienceYears: 0,
    experiences: [],
    educationRecords: [],
    technicalSkills: [],
    softSkills: [],
    projects: [],
    certifications: [],
    achievements: [],
    atsScore: null,
    assessmentScores: {},
    preferences: {
      preferredRoles: [],
      preferredLocations: [],
      preferredIndustries: [],
      employmentTypes: careerStage === "fresher" ? ["Full-time", "Internship"] : ["Full-time"],
      workArrangements: ["Hybrid", "Remote"],
    },
    onboardingCompleted: false,
    updatedAt: new Date().toISOString(),
  };
}

export function getLocalCareerProfile(
  userId: string,
  careerStage: Exclude<CareerStage, "student">,
  email = "",
  fullName = ""
): CareerProfileRecord {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as CareerProfileRecord;
      return {
        ...createEmptyCareerProfile(userId, careerStage, fullName, email),
        ...parsed,
        careerStage: parsed.careerStage || careerStage,
      };
    }
  } catch (e) {
    console.warn("Could not read local career profile", e);
  }

  if (userId === "demo-fresher-id" || email.toLowerCase() === "fresher@test.com") {
    return createDemoFresherProfile(userId, email || "fresher@test.com", fullName || "Ananya Nair");
  }
  if (userId === "demo-professional-id" || email.toLowerCase() === "professional@test.com") {
    return createDemoProfessionalProfile(userId, email || "professional@test.com", fullName || "Vikram Kulkarni");
  }

  return createEmptyCareerProfile(userId, careerStage, fullName, email);
}

export async function loadCareerProfile(
  userId: string,
  careerStage: Exclude<CareerStage, "student">,
  email = "",
  fullName = ""
): Promise<CareerProfileRecord> {
  const local = getLocalCareerProfile(userId, careerStage, email, fullName);

  // Offline demo users stay purely local
  if (userId.startsWith("demo-") || userId.startsWith("offline-")) {
    return local;
  }

  try {
    const [profileRes, prefRes, eduRes, expRes] = await Promise.all([
      supabase.from("career_profiles").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("career_preferences").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("education_records").select("*").eq("user_id", userId),
      supabase.from("professional_experience").select("*").eq("user_id", userId),
    ]);

    if (!profileRes.data) {
      return local;
    }

    const row = profileRes.data;
    const pref = prefRes.data;
    return {
      userId,
      careerStage: (row.career_stage === "professional" ? "professional" : "fresher"),
      fullName: row.full_name || fullName,
      email: email || local.email,
      phone: row.phone ?? undefined,
      location: row.location ?? undefined,
      headline: row.headline ?? undefined,
      graduationDegree: row.graduation_degree ?? undefined,
      collegeOrUniversity: row.college_or_university ?? undefined,
      graduationYear: row.graduation_year,
      specialization: row.specialization ?? undefined,
      internshipExperience: Array.isArray(row.internship_experience)
        ? (row.internship_experience as unknown as InternshipExperienceItem[])
        : [],
      employmentStatus: row.employment_status ?? undefined,
      currentCompany: row.current_company ?? undefined,
      currentDesignation: row.current_designation ?? undefined,
      industry: row.industry ?? undefined,
      totalExperienceYears: Number(row.total_experience_years ?? 0),
      careerGoals: row.career_goals ?? undefined,
      technicalSkills: row.technical_skills ?? [],
      softSkills: row.soft_skills ?? [],
      projects: Array.isArray(row.projects) ? (row.projects as unknown as CareerProjectItem[]) : [],
      certifications: row.certifications ?? [],
      achievements: row.achievements ?? [],
      resumeText: row.resume_text ?? undefined,
      resumeFileName: row.resume_file_name ?? undefined,
      atsScore: row.ats_score,
      assessmentScores:
        row.assessment_scores && typeof row.assessment_scores === "object"
          ? (row.assessment_scores as CareerProfileRecord["assessmentScores"])
          : {},
      educationRecords: (eduRes.data ?? []).map((e) => ({
        id: e.id,
        degree: e.degree,
        institution: e.institution,
        fieldOfStudy: e.field_of_study ?? undefined,
        startYear: e.start_year ?? undefined,
        endYear: e.end_year ?? undefined,
        grade: e.grade ?? undefined,
        isCurrent: e.is_current,
      })),
      experiences: (expRes.data ?? []).map((x) => ({
        id: x.id,
        company: x.company ?? undefined,
        designation: x.designation,
        industry: x.industry ?? undefined,
        employmentType: x.employment_type ?? undefined,
        startDate: x.start_date ?? undefined,
        endDate: x.end_date ?? undefined,
        isCurrent: x.is_current,
        responsibilities: x.responsibilities ?? undefined,
        achievements: x.achievements ?? [],
        skillsUsed: x.skills_used ?? [],
      })),
      preferences: {
        preferredRoles: pref?.preferred_roles ?? [],
        preferredLocations: pref?.preferred_locations ?? [],
        preferredIndustries: pref?.preferred_industries ?? [],
        employmentTypes: pref?.employment_types ?? [],
        workArrangements: ((pref?.work_arrangements as ("Remote" | "Hybrid" | "Onsite")[]) ?? ["Hybrid"]),
        expectedSalaryMin: pref?.expected_salary_min,
        expectedSalaryMax: pref?.expected_salary_max,
        salaryCurrency: pref?.salary_currency ?? "INR",
        noticePeriodDays: pref?.notice_period_days,
      },
      onboardingCompleted: row.onboarding_completed,
      updatedAt: row.updated_at,
    };
  } catch (err) {
    console.warn("Supabase career profile fetch failed, using local fallback:", err);
    return local;
  }
}

export async function saveCareerProfile(record: CareerProfileRecord): Promise<CareerProfileRecord> {
  const updated: CareerProfileRecord = {
    ...record,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(`${STORAGE_PREFIX}${updated.userId}`, JSON.stringify(updated));
  } catch (e) {
    console.warn("Failed to cache career profile locally", e);
  }

  // Persist to Supabase when authenticated with a real UUID user
  if (!updated.userId.startsWith("demo-") && !updated.userId.startsWith("offline-")) {
    try {
      await supabase.from("career_profiles").upsert(
        {
          user_id: updated.userId,
          career_stage: updated.careerStage,
          full_name: updated.fullName || "User",
          phone: updated.phone || null,
          location: updated.location || null,
          headline: updated.headline || null,
          graduation_degree: updated.graduationDegree || null,
          college_or_university: updated.collegeOrUniversity || null,
          graduation_year: updated.graduationYear ?? null,
          specialization: updated.specialization || null,
          employment_status: updated.employmentStatus || null,
          current_company: updated.currentCompany || null,
          current_designation: updated.currentDesignation || null,
          industry: updated.industry || null,
          total_experience_years: updated.totalExperienceYears ?? 0,
          career_goals: updated.careerGoals || null,
          technical_skills: updated.technicalSkills,
          soft_skills: updated.softSkills,
          projects: updated.projects as unknown as Json,
          certifications: updated.certifications,
          achievements: updated.achievements,
          internship_experience: updated.internshipExperience as unknown as Json,
          resume_text: updated.resumeText || null,
          resume_file_name: updated.resumeFileName || null,
          ats_score: updated.atsScore,
          assessment_scores: updated.assessmentScores as unknown as Json,
          onboarding_completed: updated.onboardingCompleted,
          updated_at: updated.updatedAt,
        },
        { onConflict: "user_id" }
      );

      await supabase.from("career_preferences").upsert(
        {
          user_id: updated.userId,
          preferred_roles: updated.preferences.preferredRoles,
          preferred_locations: updated.preferences.preferredLocations,
          preferred_industries: updated.preferences.preferredIndustries,
          employment_types: updated.preferences.employmentTypes,
          work_arrangements: updated.preferences.workArrangements,
          expected_salary_min: updated.preferences.expectedSalaryMin ?? null,
          expected_salary_max: updated.preferences.expectedSalaryMax ?? null,
          salary_currency: updated.preferences.salaryCurrency ?? "INR",
          notice_period_days: updated.preferences.noticePeriodDays ?? null,
          updated_at: updated.updatedAt,
        },
        { onConflict: "user_id" }
      );

      // Sync education_records idempotently (scoped by user_id to prevent duplicate rows)
      const validEducation = updated.educationRecords.filter(
        (e) => e.degree?.trim() && e.institution?.trim()
      );
      const { error: delEduErr } = await supabase
        .from("education_records")
        .delete()
        .eq("user_id", updated.userId);
      if (!delEduErr && validEducation.length > 0) {
        await supabase.from("education_records").insert(
          validEducation.map((e) => ({
            user_id: updated.userId,
            degree: e.degree.trim(),
            institution: e.institution.trim(),
            field_of_study: e.fieldOfStudy?.trim() || null,
            start_year: e.startYear ?? null,
            end_year: e.endYear ?? null,
            grade: e.grade?.trim() || null,
            is_current: Boolean(e.isCurrent),
          }))
        );
      }

      // Sync professional_experience idempotently (scoped by user_id to prevent duplicate rows)
      const validExperience = updated.experiences.filter((x) => x.designation?.trim());
      const { error: delExpErr } = await supabase
        .from("professional_experience")
        .delete()
        .eq("user_id", updated.userId);
      if (!delExpErr && validExperience.length > 0) {
        await supabase.from("professional_experience").insert(
          validExperience.map((x) => ({
            user_id: updated.userId,
            company: x.company?.trim() || null,
            designation: x.designation.trim(),
            industry: x.industry?.trim() || null,
            employment_type: x.employmentType?.trim() || null,
            start_date: x.startDate || null,
            end_date: x.endDate || null,
            is_current: Boolean(x.isCurrent),
            responsibilities: x.responsibilities?.trim() || null,
            achievements: x.achievements ?? [],
            skills_used: x.skillsUsed ?? [],
          }))
        );
      }
    } catch (err) {
      console.warn("Supabase career profile upsert skipped (offline or unauthenticated):", err);
    }
  }

  window.dispatchEvent(
    new CustomEvent("skillintel_career_profile_updated", {
      detail: { userId: updated.userId, profile: updated },
    })
  );

  return updated;
}

export function enrichCareerProfileFromResume(
  profile: CareerProfileRecord,
  resumeText: string,
  fileName = "uploaded_resume.pdf"
): CareerProfileRecord {
  const parsed = parseAndExtractResume(resumeText, fileName);
  const existingSkills = new Set(profile.technicalSkills.map((s) => s.toLowerCase()));
  const mergedSkills = [...profile.technicalSkills];
  parsed.extractedSkills.forEach((s) => {
    if (!existingSkills.has(s.canonicalName.toLowerCase())) {
      mergedSkills.push(s.canonicalName);
      existingSkills.add(s.canonicalName.toLowerCase());
    }
  });

  const existingProjects = new Set(profile.projects.map((p) => p.title.toLowerCase()));
  const mergedProjects = [...profile.projects];
  parsed.extractedProjects.forEach((p) => {
    if (!existingProjects.has(p.title.toLowerCase())) {
      mergedProjects.push({
        title: p.title,
        description: p.description || p.evidence || "Extracted from uploaded resume.",
        technologies: p.technologies,
      });
    }
  });

  return {
    ...profile,
    technicalSkills: mergedSkills,
    projects: mergedProjects,
    resumeText,
    resumeFileName: fileName,
    atsScore: parsed.atsScore,
  };
}
