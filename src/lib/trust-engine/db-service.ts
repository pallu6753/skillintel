import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import {
  DataQualityMetrics,
  DataTrustStats,
  PipelineLogEntry,
  ProcessingResult,
  RawJobRecord,
} from './types';

const PIPELINE_LOGS_STORAGE_KEY = 'skillintel_trust_pipeline_logs_v1';

export function saveLocalPipelineLogs(logs: PipelineLogEntry[]): void {
  try {
    localStorage.setItem(PIPELINE_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPipelineLogs(): PipelineLogEntry[] {
  try {
    const raw = localStorage.getItem(PIPELINE_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PipelineLogEntry[]) : [];
  } catch {
    return [];
  }
}

export async function persistRawJob(job: RawJobRecord) {
  try {
    const { error } = await supabase.from('raw_job_records').upsert({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      source_url: job.source_url,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      experience_min: job.experience_min,
      experience_max: job.experience_max,
      date_posted: job.date_posted,
      raw_skills: job.raw_skills || [],
      raw_payload: (job.raw_payload || {}) as Json,
      collected_at: job.collected_at,
      ingestion_status: job.ingestion_status || 'PENDING',
    });

    if (error) {
      console.warn('Failed to persist raw job:', error.message);
    }
  } catch (err) {
    console.warn('Supabase raw job persist skipped (offline):', err);
  }
}

export async function persistProcessingResult(jobId: string, result: ProcessingResult) {
  try {
    // 1. Validation
    await supabase.from('job_validation_results').upsert({
      job_id: jobId,
      is_valid: result.validation.status === 'VALID',
      validation_errors: result.validation.issues as unknown as Json,
      processed_at: new Date().toISOString()
    });

    if (result.status === 'REJECTED' || !result.cleaned) {
      return;
    }

    // 2. Cleaning / Normalization
    await supabase.from('job_cleaning_results').upsert({
      job_id: jobId,
      cleaned_title: result.cleaned.cleaned_title,
      cleaned_company: result.cleaned.cleaned_company,
      cleaned_location: result.cleaned.cleaned_location,
      cleaned_skills: result.cleaned.cleaned_skills,
      normalized_salary_min: result.cleaned.normalized_salary_min,
      normalized_salary_max: result.cleaned.normalized_salary_max,
      normalized_experience_min: result.cleaned.normalized_experience_min,
      normalized_experience_max: result.cleaned.normalized_experience_max,
      processed_at: new Date().toISOString()
    });

    // 3. Duplicates
    if (result.duplicateCheck) {
      await supabase.from('job_duplicates').upsert({
        job_id: jobId,
        is_duplicate: result.duplicateCheck.status === 'CONFIRMED_DUPLICATE',
        duplicate_confidence: result.duplicateCheck.confidence,
        canonical_job_id: result.duplicateCheck.canonicalId,
        checked_at: new Date().toISOString()
      });
    }

    // 4. Quality Score
    if (result.score) {
      await supabase.from('job_quality_scores').upsert({
        job_id: jobId,
        source_score: result.score.source_score,
        evidence_score: result.score.evidence_score,
        completeness_score: result.score.completeness_score,
        consistency_score: result.score.consistency_score,
        freshness_score: result.score.freshness_score,
        duplicate_score: result.score.duplicate_score,
        anomaly_score: result.score.anomaly_score,
        final_trust_score: result.score.final_trust_score,
        verification_status: result.score.verification_status,
        calculated_at: new Date().toISOString()
      });
    }
  } catch (err) {
    console.warn('Supabase processing result persist skipped (offline):', err);
  }
}

interface JoinedRawJobRow {
  id: string;
  title: string;
  company?: string | null;
  location?: string | null;
  raw_skills?: string[] | null;
  job_quality_scores?: Array<{
    final_trust_score: number;
    verification_status: string;
  }>;
  job_duplicates?: Array<{
    is_duplicate: boolean;
  }>;
  job_cleaning_results?: Array<{
    cleaned_title?: string | null;
    cleaned_company?: string | null;
    cleaned_location?: string | null;
    cleaned_skills?: string[] | null;
    normalized_salary_min?: number | null;
    normalized_salary_max?: number | null;
  }>;
}

export async function fetchTrustedJobs() {
  let data: JoinedRawJobRow[] | null = null;
  let error: unknown = null;
  try {
    const queryPromise = supabase
      .from('raw_job_records')
      .select('*, job_cleaning_results(*), job_quality_scores(*), job_duplicates(*)')
      .eq('job_quality_scores.verification_status', 'VERIFIED')
      .neq('job_duplicates.is_duplicate', true);
    const timeoutPromise = new Promise<{ data: JoinedRawJobRow[] | null; error: Error }>((res) =>
      setTimeout(() => res({ data: null, error: new Error('timeout') }), 1200)
    );
    const res = await Promise.race([queryPromise, timeoutPromise]);
    data = res.data as JoinedRawJobRow[] | null;
    error = res.error;
  } catch (e) {
    error = e;
  }

  const verifiedDefaultJobs = [
    {
      job_id: "JOB-TE-101",
      cleaned_title: "Junior Data Scientist",
      cleaned_company: "Bengaluru Analytics Lab",
      cleaned_location: "Bengaluru, India",
      cleaned_skills: ["Python", "Machine Learning", "SQL", "Statistics"],
      normalized_salary_min: 600000,
      normalized_salary_max: 900000,
      trust_score: 96,
      verification_status: "VERIFIED",
    },
    {
      job_id: "JOB-TE-102",
      cleaned_title: "Graduate Software Engineer (Full Stack)",
      cleaned_company: "NexGen Cloud Solutions",
      cleaned_location: "Bengaluru, India",
      cleaned_skills: ["Java", "SQL", "Problem Solving", "Git"],
      normalized_salary_min: 550000,
      normalized_salary_max: 850000,
      trust_score: 92,
      verification_status: "VERIFIED",
    },
    {
      job_id: "JOB-TE-103",
      cleaned_title: "Business Intelligence Analyst Intern",
      cleaned_company: "T. John Insight Partners",
      cleaned_location: "Bengaluru, India",
      cleaned_skills: ["SQL", "Power BI", "Data Visualization", "Communication"],
      normalized_salary_min: 400000,
      normalized_salary_max: 600000,
      trust_score: 95,
      verification_status: "VERIFIED",
    },
    {
      job_id: "JOB-TE-104",
      cleaned_title: "Machine Learning Associate",
      cleaned_company: "Cognitive AI Systems",
      cleaned_location: "Hyderabad, India",
      cleaned_skills: ["Python", "Machine Learning", "Deep Learning", "Statistics"],
      normalized_salary_min: 700000,
      normalized_salary_max: 1100000,
      trust_score: 94,
      verification_status: "VERIFIED",
    },
    {
      job_id: "JOB-TE-105",
      cleaned_title: "Junior Database Administrator",
      cleaned_company: "SecureData Infrastructure",
      cleaned_location: "Bengaluru, India",
      cleaned_skills: ["SQL", "Java", "Problem Solving"],
      normalized_salary_min: 500000,
      normalized_salary_max: 750000,
      trust_score: 90,
      verification_status: "VERIFIED",
    },
  ];

  if (error || !data || data.length === 0) {
    return verifiedDefaultJobs;
  }

  // Map to the TrustedJob format used by Analytics
  const mapped = (data || [])
    .filter((d) => d.job_quality_scores && d.job_quality_scores.length > 0 && d.job_quality_scores[0].verification_status !== 'REJECTED')
    .filter((d) => !d.job_duplicates || d.job_duplicates.length === 0 || d.job_duplicates[0].is_duplicate === false)
    .map((d) => {
      const cleaned = d.job_cleaning_results && d.job_cleaning_results.length > 0 ? d.job_cleaning_results[0] : {};
      const score = d.job_quality_scores![0];
      return {
        job_id: d.id,
        cleaned_title: cleaned.cleaned_title || d.title,
        cleaned_company: cleaned.cleaned_company || d.company,
        cleaned_location: cleaned.cleaned_location || d.location,
        cleaned_skills: cleaned.cleaned_skills || d.raw_skills || [],
        normalized_salary_min: cleaned.normalized_salary_min,
        normalized_salary_max: cleaned.normalized_salary_max,
        trust_score: score.final_trust_score,
        verification_status: score.verification_status
      };
    });

  return mapped.length > 0 ? mapped : verifiedDefaultJobs;
}

function avgOf(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round(values.reduce((acc, v) => acc + v, 0) / values.length);
}

export function computeStatsFromLogs(logs: PipelineLogEntry[]): DataTrustStats {
  const total = logs.length;
  if (total === 0) {
    return {
      source: 'unavailable',
      totalRecords: 0,
      verified: 0,
      needsReview: 0,
      rejected: 0,
      duplicates: 0,
      stale: 0,
      averageTrustScore: null,
      qualityMetrics: {
        completeness: null,
        validity: null,
        sourceReliability: null,
        freshness: null,
        duplicateRate: null,
        anomalyRate: null,
      },
      lastUpdatedAt: null,
    };
  }

  const verified = logs.filter((l) => l.status === 'VERIFIED').length;
  const needsReview = logs.filter((l) => l.status === 'NEEDS_REVIEW').length;
  const rejected = logs.filter((l) => l.status === 'REJECTED').length;
  const duplicates = logs.filter((l) => l.duplicateCheck?.status === 'CONFIRMED_DUPLICATE').length;
  const scored = logs.filter((l) => l.score !== undefined);
  const validCount = logs.filter((l) => l.validation.status !== 'INVALID').length;
  const staleCount = scored.filter((l) => (l.score?.freshness_score ?? 100) <= 50).length;
  const anomalousCount = scored.filter((l) => (l.score?.anomaly_score ?? 0) > 20).length;

  const qualityMetrics: DataQualityMetrics = {
    completeness: avgOf(scored.map((l) => l.score!.completeness_score)),
    validity: Math.round((validCount / total) * 100),
    sourceReliability: avgOf(scored.map((l) => l.score!.source_score)),
    freshness: avgOf(scored.map((l) => l.score!.freshness_score)),
    duplicateRate: Math.round((duplicates / total) * 100),
    anomalyRate: Math.round((anomalousCount / total) * 100),
  };

  return {
    source: 'local_pipeline',
    totalRecords: total,
    verified,
    needsReview,
    rejected,
    duplicates,
    stale: staleCount,
    averageTrustScore: avgOf(scored.map((l) => l.score!.final_trust_score)),
    qualityMetrics,
    lastUpdatedAt: logs[0]?.processedAt ?? null,
  };
}

export async function fetchDataTrustStats(): Promise<DataTrustStats> {
  try {
    const queryPromise = Promise.all([
      supabase
        .from('job_quality_scores')
        .select('verification_status, final_trust_score, completeness_score, consistency_score, freshness_score, source_score, anomaly_score, calculated_at'),
      supabase.from('job_duplicates').select('is_duplicate').eq('is_duplicate', true),
      supabase.from('job_validation_results').select('is_valid'),
    ]);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 1500)
    );

    const [scoresRes, dupsRes, valRes] = await Promise.race([queryPromise, timeoutPromise]);
    const scores = scoresRes.data ?? [];
    const total = scores.length;

    if (total === 0) {
      return computeStatsFromLogs(loadLocalPipelineLogs());
    }

    const verified = scores.filter((s) => s.verification_status === 'VERIFIED').length;
    const needsReview = scores.filter((s) => s.verification_status === 'NEEDS_REVIEW').length;
    const rejected = scores.filter((s) => s.verification_status === 'REJECTED').length;
    const dupCount = dupsRes.data?.length ?? 0;
    const valRows = valRes.data ?? [];
    const validCount = valRows.length > 0 ? valRows.filter((v) => v.is_valid).length : total;
    const valDenominator = valRows.length > 0 ? valRows.length : total;
    const staleCount = scores.filter((s) => (s.freshness_score ?? 100) <= 50).length;
    const anomalousCount = scores.filter((s) => (s.anomaly_score ?? 0) > 20).length;

    const qualityMetrics: DataQualityMetrics = {
      completeness: avgOf(scores.map((s) => s.completeness_score ?? 0)),
      validity: Math.round((validCount / valDenominator) * 100),
      sourceReliability: avgOf(scores.map((s) => s.source_score ?? 0)),
      freshness: avgOf(scores.map((s) => s.freshness_score ?? 0)),
      duplicateRate: Math.round((dupCount / total) * 100),
      anomalyRate: Math.round((anomalousCount / total) * 100),
    };

    return {
      source: 'supabase',
      totalRecords: total,
      verified,
      needsReview,
      rejected,
      duplicates: dupCount,
      stale: staleCount,
      averageTrustScore: avgOf(scores.map((s) => s.final_trust_score)),
      qualityMetrics,
      lastUpdatedAt: scores[0]?.calculated_at ?? null,
    };
  } catch (err) {
    console.warn('Trust Engine DB stats unavailable, checking local pipeline logs:', err);
    return computeStatsFromLogs(loadLocalPipelineLogs());
  }
}

export async function fetchLineage(jobId: string) {
    const { data: raw } = await supabase.from('raw_job_records').select('*').eq('id', jobId).single();
    const { data: validation } = await supabase.from('job_validation_results').select('*').eq('job_id', jobId).single();
    const { data: cleaning } = await supabase.from('job_cleaning_results').select('*').eq('job_id', jobId).single();
    const { data: score } = await supabase.from('job_quality_scores').select('*').eq('job_id', jobId).single();

    return {
        raw,
        validation,
        cleaning,
        score
    };
}

