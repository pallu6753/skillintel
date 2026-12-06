/**
 * Centralized, idempotent Assessment Synchronization Service.
 * Synchronizes completed Quiz, Coding, and Interview assessments to:
 *  - career_profiles & career_assessments (for Fresher / Recent Graduate / Working Professional)
 *  - student-profile-service (for College Students)
 */

import { supabase } from "@/integrations/supabase/client";
import type { AuthRole, CareerStage } from "@/lib/career-stage";
import {
  getStudentProfile,
  saveStudentProfile,
} from "@/lib/profile/student-profile-service";
import {
  loadCareerProfile,
  saveCareerProfile,
} from "@/lib/profile/career-profile-service";

export type AssessmentDomain = "quiz" | "coding" | "interview";

export interface AssessmentSyncPayload {
  userId: string;
  role: AuthRole;
  careerStage?: CareerStage | null;
  email?: string;
  name?: string;
  domain: AssessmentDomain;
  score: number; // 0-100 normalized
  attemptId: string;
  breakdown?: Record<string, unknown>;
}

const SUBMITTED_ATTEMPTS_KEY = "skillintel_submitted_assessment_attempts_v1";

function hasSubmittedAttempt(userId: string, attemptId: string): boolean {
  try {
    const raw = localStorage.getItem(SUBMITTED_ATTEMPTS_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string[]>;
    return Array.isArray(map[userId]) && map[userId].includes(attemptId);
  } catch {
    return false;
  }
}

function markAttemptSubmitted(userId: string, attemptId: string): void {
  try {
    const raw = localStorage.getItem(SUBMITTED_ATTEMPTS_KEY);
    const map: Record<string, string[]> = raw ? JSON.parse(raw) : {};
    const list = Array.isArray(map[userId]) ? map[userId] : [];
    if (!list.includes(attemptId)) {
      map[userId] = [attemptId, ...list].slice(0, 100);
      localStorage.setItem(SUBMITTED_ATTEMPTS_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore storage errors
  }
}

export async function syncAssessmentResult(payload: AssessmentSyncPayload): Promise<{
  synced: boolean;
  duplicate: boolean;
  persistedToCloud: boolean;
}> {
  const { userId, role, careerStage, email, name, domain, score, attemptId, breakdown } = payload;

  if (!userId || !attemptId) {
    return { synced: false, duplicate: false, persistedToCloud: false };
  }

  if (hasSubmittedAttempt(userId, attemptId)) {
    return { synced: false, duplicate: true, persistedToCloud: false };
  }

  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));
  let persistedToCloud = false;

  if (role === "job_seeker") {
    const stage = careerStage === "professional" ? "professional" : "fresher";
    const profile = await loadCareerProfile(userId, stage, email || "", name || "");
    const nextScores = { ...profile.assessmentScores };

    if (domain === "quiz") {
      nextScores.aptitudeScore = normalizedScore;
    } else if (domain === "coding") {
      nextScores.codingScore = Math.max(nextScores.codingScore ?? 0, normalizedScore);
    } else if (domain === "interview") {
      nextScores.interviewScore = normalizedScore;
    }

    await saveCareerProfile({
      ...profile,
      assessmentScores: nextScores,
    });

    if (!userId.startsWith("demo-") && !userId.startsWith("offline-")) {
      try {
        const { error } = await supabase.from("career_assessments").insert({
          user_id: userId,
          career_stage: stage,
          assessment_type: domain,
          score: normalizedScore,
          max_score: 100,
          breakdown: (breakdown || { attemptId }) as unknown as never,
        });
        if (!error) persistedToCloud = true;
      } catch {
        persistedToCloud = false;
      }
    }
  } else if (role === "student") {
    const studentProfile = getStudentProfile(userId);
    const nextScores = { ...studentProfile.assessmentScores };

    if (domain === "quiz") {
      nextScores.quizScore = normalizedScore;
    } else if (domain === "coding") {
      nextScores.codingScore = Math.max(nextScores.codingScore ?? 0, normalizedScore);
    } else if (domain === "interview") {
      nextScores.communicationScore = normalizedScore;
    }
    nextScores.lastAssessedAt = new Date().toISOString();

    await saveStudentProfile({
      ...studentProfile,
      assessmentScores: nextScores,
    });
  }

  markAttemptSubmitted(userId, attemptId);
  return { synced: true, duplicate: false, persistedToCloud };
}
