export type RawJobRecord = {
  id: string;
  source_id?: string;
  raw_payload?: Record<string, unknown>;
  title: string;
  company?: string;
  location?: string;
  source_url?: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  experience_min?: number;
  experience_max?: number;
  date_posted?: string;
  collected_at: string;
  raw_skills?: string[];
  ingestion_status?: string;
};

export type ValidationIssue = {
  field: string;
  message: string;
  severity: 'error' | 'warning';
};

export type ValidationResult = {
  status: 'VALID' | 'WARNING' | 'INVALID';
  issues: ValidationIssue[];
};

export type CleanedJobRecord = {
  job_id: string;
  cleaned_title: string;
  cleaned_company: string;
  cleaned_location: string;
  cleaned_skills: string[];
  normalized_salary_min?: number;
  normalized_salary_max?: number;
  normalized_experience_min?: number;
  normalized_experience_max?: number;
};

export type DuplicateCheckSummary = {
  status: 'UNIQUE' | 'POSSIBLE_DUPLICATE' | 'CONFIRMED_DUPLICATE';
  canonicalId?: string;
  confidence?: number;
};

export type QualityScoreSummary = {
  source_score: number;
  evidence_score: number;
  completeness_score: number;
  consistency_score: number;
  freshness_score: number;
  duplicate_score: number;
  anomaly_score: number;
  final_trust_score: number;
  verification_status: 'VERIFIED' | 'NEEDS_REVIEW' | 'REJECTED';
};

export type ProcessingResult = {
  status: 'VERIFIED' | 'NEEDS_REVIEW' | 'REJECTED';
  reason?: string;
  validation: ValidationResult;
  cleaned?: CleanedJobRecord;
  duplicateCheck?: DuplicateCheckSummary;
  score?: QualityScoreSummary;
};

export type PipelineLogEntry = ProcessingResult & {
  rawJob: RawJobRecord;
  processedAt: string;
};

export type DataQualityMetrics = {
  completeness: number | null;
  validity: number | null;
  sourceReliability: number | null;
  freshness: number | null;
  duplicateRate: number | null;
  anomalyRate: number | null;
};

export type DataTrustStats = {
  source: 'supabase' | 'local_pipeline' | 'unavailable';
  totalRecords: number;
  verified: number;
  needsReview: number;
  rejected: number;
  duplicates: number;
  stale: number;
  averageTrustScore: number | null;
  qualityMetrics: DataQualityMetrics;
  lastUpdatedAt?: string | null;
};
