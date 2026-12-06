export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      academic_performance: {
        Row: {
          assignment_score: number | null
          attendance: number | null
          created_at: string
          exam_score: number | null
          gpa: number | null
          id: string
          quiz_score: number | null
          student_id: string
          updated_at: string
        }
        Insert: {
          assignment_score?: number | null
          attendance?: number | null
          created_at?: string
          exam_score?: number | null
          gpa?: number | null
          id?: string
          quiz_score?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          assignment_score?: number | null
          attendance?: number | null
          created_at?: string
          exam_score?: number | null
          gpa?: number | null
          id?: string
          quiz_score?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academic_performance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      career_assessments: {
        Row: {
          assessed_at: string
          assessment_type: string
          breakdown: Json
          career_stage: Database["public"]["Enums"]["career_stage"]
          id: string
          max_score: number
          score: number
          user_id: string
        }
        Insert: {
          assessed_at?: string
          assessment_type?: string
          breakdown?: Json
          career_stage: Database["public"]["Enums"]["career_stage"]
          id?: string
          max_score?: number
          score?: number
          user_id: string
        }
        Update: {
          assessed_at?: string
          assessment_type?: string
          breakdown?: Json
          career_stage?: Database["public"]["Enums"]["career_stage"]
          id?: string
          max_score?: number
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      career_preferences: {
        Row: {
          created_at: string
          employment_types: string[]
          expected_salary_max: number | null
          expected_salary_min: number | null
          id: string
          notice_period_days: number | null
          preferred_industries: string[]
          preferred_locations: string[]
          preferred_roles: string[]
          salary_currency: string | null
          updated_at: string
          user_id: string
          work_arrangements: string[]
        }
        Insert: {
          created_at?: string
          employment_types?: string[]
          expected_salary_max?: number | null
          expected_salary_min?: number | null
          id?: string
          notice_period_days?: number | null
          preferred_industries?: string[]
          preferred_locations?: string[]
          preferred_roles?: string[]
          salary_currency?: string | null
          updated_at?: string
          user_id: string
          work_arrangements?: string[]
        }
        Update: {
          created_at?: string
          employment_types?: string[]
          expected_salary_max?: number | null
          expected_salary_min?: number | null
          id?: string
          notice_period_days?: number | null
          preferred_industries?: string[]
          preferred_locations?: string[]
          preferred_roles?: string[]
          salary_currency?: string | null
          updated_at?: string
          user_id?: string
          work_arrangements?: string[]
        }
        Relationships: []
      }
      career_profiles: {
        Row: {
          achievements: string[]
          assessment_scores: Json
          ats_score: number | null
          career_goals: string | null
          career_stage: Database["public"]["Enums"]["career_stage"]
          certifications: string[]
          college_or_university: string | null
          created_at: string
          current_company: string | null
          current_designation: string | null
          employment_status: string | null
          full_name: string
          graduation_degree: string | null
          graduation_year: number | null
          headline: string | null
          id: string
          industry: string | null
          internship_experience: Json
          location: string | null
          onboarding_completed: boolean
          phone: string | null
          projects: Json
          resume_file_name: string | null
          resume_text: string | null
          soft_skills: string[]
          specialization: string | null
          technical_skills: string[]
          total_experience_years: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          achievements?: string[]
          assessment_scores?: Json
          ats_score?: number | null
          career_goals?: string | null
          career_stage?: Database["public"]["Enums"]["career_stage"]
          certifications?: string[]
          college_or_university?: string | null
          created_at?: string
          current_company?: string | null
          current_designation?: string | null
          employment_status?: string | null
          full_name: string
          graduation_degree?: string | null
          graduation_year?: number | null
          headline?: string | null
          id?: string
          industry?: string | null
          internship_experience?: Json
          location?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          projects?: Json
          resume_file_name?: string | null
          resume_text?: string | null
          soft_skills?: string[]
          specialization?: string | null
          technical_skills?: string[]
          total_experience_years?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          achievements?: string[]
          assessment_scores?: Json
          ats_score?: number | null
          career_goals?: string | null
          career_stage?: Database["public"]["Enums"]["career_stage"]
          certifications?: string[]
          college_or_university?: string | null
          created_at?: string
          current_company?: string | null
          current_designation?: string | null
          employment_status?: string | null
          full_name?: string
          graduation_degree?: string | null
          graduation_year?: number | null
          headline?: string | null
          id?: string
          industry?: string | null
          internship_experience?: Json
          location?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          projects?: Json
          resume_file_name?: string | null
          resume_text?: string | null
          soft_skills?: string[]
          specialization?: string | null
          technical_skills?: string[]
          total_experience_years?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      education_records: {
        Row: {
          created_at: string
          degree: string
          end_year: number | null
          field_of_study: string | null
          grade: string | null
          id: string
          institution: string
          is_current: boolean
          start_year: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          degree: string
          end_year?: number | null
          field_of_study?: string | null
          grade?: string | null
          id?: string
          institution: string
          is_current?: boolean
          start_year?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          degree?: string
          end_year?: number | null
          field_of_study?: string | null
          grade?: string | null
          id?: string
          institution?: string
          is_current?: boolean
          start_year?: number | null
          user_id?: string
        }
        Relationships: []
      }
      learning_roadmaps: {
        Row: {
          career_stage: Database["public"]["Enums"]["career_stage"]
          created_at: string
          id: string
          milestones: Json
          missing_skills: string[]
          target_role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          career_stage: Database["public"]["Enums"]["career_stage"]
          created_at?: string
          id?: string
          milestones?: Json
          missing_skills?: string[]
          target_role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          career_stage?: Database["public"]["Enums"]["career_stage"]
          created_at?: string
          id?: string
          milestones?: Json
          missing_skills?: string[]
          target_role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      professional_experience: {
        Row: {
          achievements: string[]
          company: string | null
          created_at: string
          designation: string
          employment_type: string | null
          end_date: string | null
          id: string
          industry: string | null
          is_current: boolean
          responsibilities: string | null
          skills_used: string[]
          start_date: string | null
          user_id: string
        }
        Insert: {
          achievements?: string[]
          company?: string | null
          created_at?: string
          designation: string
          employment_type?: string | null
          end_date?: string | null
          id?: string
          industry?: string | null
          is_current?: boolean
          responsibilities?: string | null
          skills_used?: string[]
          start_date?: string | null
          user_id: string
        }
        Update: {
          achievements?: string[]
          company?: string | null
          created_at?: string
          designation?: string
          employment_type?: string | null
          end_date?: string | null
          id?: string
          industry?: string | null
          is_current?: boolean
          responsibilities?: string | null
          skills_used?: string[]
          start_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      coding_scores: {
        Row: {
          created_at: string
          easy_solved: number | null
          hard_solved: number | null
          id: string
          medium_solved: number | null
          problems_solved: number | null
          streak_days: number | null
          student_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          easy_solved?: number | null
          hard_solved?: number | null
          id?: string
          medium_solved?: number | null
          problems_solved?: number | null
          streak_days?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          easy_solved?: number | null
          hard_solved?: number | null
          id?: string
          medium_solved?: number | null
          problems_solved?: number | null
          streak_days?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coding_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      internships: {
        Row: {
          company: string | null
          created_at: string
          id: string
          internships_completed: number | null
          student_id: string
        }
        Insert: {
          company?: string | null
          created_at?: string
          id?: string
          internships_completed?: number | null
          student_id: string
        }
        Update: {
          company?: string | null
          created_at?: string
          id?: string
          internships_completed?: number | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "internships_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_readiness: {
        Row: {
          coding_score: number | null
          communication_score: number | null
          created_at: string
          id: string
          job_ready_score: number | null
          resume_score: number | null
          student_id: string
          updated_at: string
        }
        Insert: {
          coding_score?: number | null
          communication_score?: number | null
          created_at?: string
          id?: string
          job_ready_score?: number | null
          resume_score?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          coding_score?: number | null
          communication_score?: number | null
          created_at?: string
          id?: string
          job_ready_score?: number | null
          resume_score?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_readiness_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      placement_readiness: {
        Row: {
          classification: string | null
          coding_weight: number | null
          created_at: string
          gpa_weight: number | null
          id: string
          projects_weight: number | null
          readiness_score: number | null
          resume_weight: number | null
          skills_weight: number | null
          student_id: string
          updated_at: string
        }
        Insert: {
          classification?: string | null
          coding_weight?: number | null
          created_at?: string
          gpa_weight?: number | null
          id?: string
          projects_weight?: number | null
          readiness_score?: number | null
          resume_weight?: number | null
          skills_weight?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          classification?: string | null
          coding_weight?: number | null
          created_at?: string
          gpa_weight?: number | null
          id?: string
          projects_weight?: number | null
          readiness_score?: number | null
          resume_weight?: number | null
          skills_weight?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "placement_readiness_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          department: string | null
          full_name: string
          id: string
          semester: number | null
          updated_at: string
          user_id: string
          year_of_study: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          full_name: string
          id?: string
          semester?: number | null
          updated_at?: string
          user_id: string
          year_of_study?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          full_name?: string
          id?: string
          semester?: number | null
          updated_at?: string
          user_id?: string
          year_of_study?: number | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          id: string
          projects_completed: number | null
          student_id: string
          tech_stack: string[] | null
          title: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          projects_completed?: number | null
          student_id: string
          tech_stack?: string[] | null
          title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          projects_completed?: number | null
          student_id?: string
          tech_stack?: string[] | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_analyses: {
        Row: {
          ats_score: number
          created_at: string
          detected_skills: string[]
          file_name: string | null
          id: string
          keywords: string[]
          missing_skills: string[]
          overall_score: number
          recommendations: string[]
          sections: Json
          student_id: string
          user_id: string
          word_count: number
        }
        Insert: {
          ats_score?: number
          created_at?: string
          detected_skills?: string[]
          file_name?: string | null
          id?: string
          keywords?: string[]
          missing_skills?: string[]
          overall_score?: number
          recommendations?: string[]
          sections?: Json
          student_id: string
          user_id: string
          word_count?: number
        }
        Update: {
          ats_score?: number
          created_at?: string
          detected_skills?: string[]
          file_name?: string | null
          id?: string
          keywords?: string[]
          missing_skills?: string[]
          overall_score?: number
          recommendations?: string[]
          sections?: Json
          student_id?: string
          user_id?: string
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "resume_analyses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_scores: {
        Row: {
          ats_score: number | null
          created_at: string
          experience_score: number | null
          formatting_score: number | null
          id: string
          projects_score: number | null
          skills_score: number | null
          student_id: string
        }
        Insert: {
          ats_score?: number | null
          created_at?: string
          experience_score?: number | null
          formatting_score?: number | null
          id?: string
          projects_score?: number | null
          skills_score?: number | null
          student_id: string
        }
        Update: {
          ats_score?: number | null
          created_at?: string
          experience_score?: number | null
          formatting_score?: number | null
          id?: string
          projects_score?: number | null
          skills_score?: number | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resume_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_log: {
        Row: {
          action: string
          actor_role: string | null
          created_at: string
          id: string
          metadata: Json
          resource: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          actor_role?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          resource?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          actor_role?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          resource?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      skill_progress: {
        Row: {
          action_type: string
          analysis_id: string | null
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          skill: string
          status: string
          student_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          action_type?: string
          analysis_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          skill: string
          status?: string
          student_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_type?: string
          analysis_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          skill?: string
          status?: string
          student_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_progress_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "resume_analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          category: string | null
          id: string
          name: string
        }
        Insert: {
          category?: string | null
          id?: string
          name: string
        }
        Update: {
          category?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      student_skills: {
        Row: {
          created_at: string
          id: string
          proficiency: string | null
          score: number | null
          skill_id: string
          student_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          proficiency?: string | null
          score?: number | null
          skill_id: string
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          proficiency?: string | null
          score?: number | null
          skill_id?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_skills_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      application_answers: {
        Row: {
          application_id: string
          approved: boolean | null
          created_at: string
          final_answer: string | null
          id: string
          question: string
          suggested_answer: string | null
        }
        Insert: {
          application_id: string
          approved?: boolean | null
          created_at?: string
          final_answer?: string | null
          id?: string
          question: string
          suggested_answer?: string | null
        }
        Update: {
          application_id?: string
          approved?: boolean | null
          created_at?: string
          final_answer?: string | null
          id?: string
          question?: string
          suggested_answer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "application_answers_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      application_events: {
        Row: {
          application_id: string
          event_time: string
          event_type: string
          id: string
          metadata: Json | null
          notes: string | null
          source: string
        }
        Insert: {
          application_id: string
          event_time?: string
          event_type: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          source: string
        }
        Update: {
          application_id?: string
          event_time?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_events_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      application_evidence: {
        Row: {
          application_id: string
          application_url: string | null
          confirmation_id: string | null
          confirmation_text: string | null
          created_at: string
          evidence_type: string
          id: string
          metadata: Json | null
          source: string | null
        }
        Insert: {
          application_id: string
          application_url?: string | null
          confirmation_id?: string | null
          confirmation_text?: string | null
          created_at?: string
          evidence_type: string
          id?: string
          metadata?: Json | null
          source?: string | null
        }
        Update: {
          application_id?: string
          application_url?: string | null
          confirmation_id?: string | null
          confirmation_text?: string | null
          created_at?: string
          evidence_type?: string
          id?: string
          metadata?: Json | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "application_evidence_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      application_sessions: {
        Row: {
          application_id: string
          created_at: string
          current_step: string | null
          id: string
          last_activity: string
          metadata: Json | null
          state: string
          updated_at: string
        }
        Insert: {
          application_id: string
          created_at?: string
          current_step?: string | null
          id?: string
          last_activity?: string
          metadata?: Json | null
          state?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          current_step?: string | null
          id?: string
          last_activity?: string
          metadata?: Json | null
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_sessions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          application_url: string | null
          created_at: string
          eligibility_status: string | null
          id: string
          job_id: string
          match_score: number | null
          opportunity_score: number | null
          readiness_score: number | null
          resume_version_id: string | null
          status: string
          submission_status: string | null
          submitted_at: string | null
          trust_score: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          application_url?: string | null
          created_at?: string
          eligibility_status?: string | null
          id?: string
          job_id: string
          match_score?: number | null
          opportunity_score?: number | null
          readiness_score?: number | null
          resume_version_id?: string | null
          status?: string
          submission_status?: string | null
          submitted_at?: string | null
          trust_score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          application_url?: string | null
          created_at?: string
          eligibility_status?: string | null
          id?: string
          job_id?: string
          match_score?: number | null
          opportunity_score?: number | null
          readiness_score?: number | null
          resume_version_id?: string | null
          status?: string
          submission_status?: string | null
          submitted_at?: string | null
          trust_score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_resume_version_id_fkey"
            columns: ["resume_version_id"]
            isOneToOne: false
            referencedRelation: "resume_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      data_sources: {
        Row: {
          created_at: string
          id: string
          name: string
          reliability_score: number
          type: string
          url: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          reliability_score?: number
          type: string
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          reliability_score?: number
          type?: string
          url?: string | null
        }
        Relationships: []
      }
      job_anomalies: {
        Row: {
          anomaly_type: string
          detected_at: string
          expected_range: Json | null
          id: string
          job_id: string | null
          metric_value: number | null
          severity: string
        }
        Insert: {
          anomaly_type: string
          detected_at?: string
          expected_range?: Json | null
          id?: string
          job_id?: string | null
          metric_value?: number | null
          severity: string
        }
        Update: {
          anomaly_type?: string
          detected_at?: string
          expected_range?: Json | null
          id?: string
          job_id?: string | null
          metric_value?: number | null
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_anomalies_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
        ]
      }
      job_cleaning_results: {
        Row: {
          cleaned_at: string
          cleaned_company: string | null
          cleaned_location: string | null
          cleaned_skills: string[] | null
          cleaned_title: string | null
          job_id: string
          normalized_experience_max: number | null
          normalized_experience_min: number | null
          normalized_salary_max: number | null
          normalized_salary_min: number | null
          processed_at: string | null
        }
        Insert: {
          cleaned_at?: string
          cleaned_company?: string | null
          cleaned_location?: string | null
          cleaned_skills?: string[] | null
          cleaned_title?: string | null
          job_id: string
          normalized_experience_max?: number | null
          normalized_experience_min?: number | null
          normalized_salary_max?: number | null
          normalized_salary_min?: number | null
          processed_at?: string | null
        }
        Update: {
          cleaned_at?: string
          cleaned_company?: string | null
          cleaned_location?: string | null
          cleaned_skills?: string[] | null
          cleaned_title?: string | null
          job_id?: string
          normalized_experience_max?: number | null
          normalized_experience_min?: number | null
          normalized_salary_max?: number | null
          normalized_salary_min?: number | null
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_cleaning_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
        ]
      }
      job_duplicates: {
        Row: {
          canonical_job_id: string | null
          checked_at: string | null
          detected_at: string
          duplicate_confidence: number | null
          duplicate_score: number
          id: string
          is_duplicate: boolean | null
          job_id: string | null
          job_id_1: string | null
          job_id_2: string | null
          resolved_canonical_id: string | null
          status: string
        }
        Insert: {
          canonical_job_id?: string | null
          checked_at?: string | null
          detected_at?: string
          duplicate_confidence?: number | null
          duplicate_score?: number
          id?: string
          is_duplicate?: boolean | null
          job_id?: string | null
          job_id_1?: string | null
          job_id_2?: string | null
          resolved_canonical_id?: string | null
          status?: string
        }
        Update: {
          canonical_job_id?: string | null
          checked_at?: string | null
          detected_at?: string
          duplicate_confidence?: number | null
          duplicate_score?: number
          id?: string
          is_duplicate?: boolean | null
          job_id?: string | null
          job_id_1?: string | null
          job_id_2?: string | null
          resolved_canonical_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_duplicates_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_duplicates_job_id_1_fkey"
            columns: ["job_id_1"]
            isOneToOne: false
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
        ]
      }
      job_evidence: {
        Row: {
          confidence_boost: number | null
          evidence_source: string | null
          evidence_url: string | null
          found_at: string
          id: string
          job_id: string | null
        }
        Insert: {
          confidence_boost?: number | null
          evidence_source?: string | null
          evidence_url?: string | null
          found_at?: string
          id?: string
          job_id?: string | null
        }
        Update: {
          confidence_boost?: number | null
          evidence_source?: string | null
          evidence_url?: string | null
          found_at?: string
          id?: string
          job_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_evidence_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
        ]
      }
      job_quality_scores: {
        Row: {
          anomaly_score: number
          calculated_at: string | null
          completeness_score: number
          consistency_score: number
          duplicate_score: number
          evidence_score: number
          final_trust_score: number
          freshness_score: number
          job_id: string
          last_verified_at: string
          source_score: number
          verification_status: string
        }
        Insert: {
          anomaly_score?: number
          calculated_at?: string | null
          completeness_score?: number
          consistency_score?: number
          duplicate_score?: number
          evidence_score?: number
          final_trust_score?: number
          freshness_score?: number
          job_id: string
          last_verified_at?: string
          source_score?: number
          verification_status?: string
        }
        Update: {
          anomaly_score?: number
          calculated_at?: string | null
          completeness_score?: number
          consistency_score?: number
          duplicate_score?: number
          evidence_score?: number
          final_trust_score?: number
          freshness_score?: number
          job_id?: string
          last_verified_at?: string
          source_score?: number
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_quality_scores_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
        ]
      }
      job_validation_results: {
        Row: {
          is_valid: boolean | null
          issues: Json | null
          job_id: string
          processed_at: string | null
          status: string
          validated_at: string
          validation_errors: Json | null
        }
        Insert: {
          is_valid?: boolean | null
          issues?: Json | null
          job_id: string
          processed_at?: string | null
          status?: string
          validated_at?: string
          validation_errors?: Json | null
        }
        Update: {
          is_valid?: boolean | null
          issues?: Json | null
          job_id?: string
          processed_at?: string | null
          status?: string
          validated_at?: string
          validation_errors?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "job_validation_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "raw_job_records"
            referencedColumns: ["id"]
          },
        ]
      }
      raw_job_records: {
        Row: {
          collected_at: string
          company: string | null
          currency: string | null
          date_posted: string | null
          experience_max: number | null
          experience_min: number | null
          id: string
          ingestion_status: string | null
          location: string | null
          raw_payload: Json | null
          raw_skills: string[] | null
          salary_max: number | null
          salary_min: number | null
          source_id: string | null
          source_url: string | null
          title: string
        }
        Insert: {
          collected_at?: string
          company?: string | null
          currency?: string | null
          date_posted?: string | null
          experience_max?: number | null
          experience_min?: number | null
          id?: string
          ingestion_status?: string | null
          location?: string | null
          raw_payload?: Json | null
          raw_skills?: string[] | null
          salary_max?: number | null
          salary_min?: number | null
          source_id?: string | null
          source_url?: string | null
          title: string
        }
        Update: {
          collected_at?: string
          company?: string | null
          currency?: string | null
          date_posted?: string | null
          experience_max?: number | null
          experience_min?: number | null
          id?: string
          ingestion_status?: string | null
          location?: string | null
          raw_payload?: Json | null
          raw_skills?: string[] | null
          salary_max?: number | null
          salary_min?: number | null
          source_id?: string | null
          source_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "raw_job_records_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "data_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_versions: {
        Row: {
          content: Json
          created_at: string
          id: string
          job_id: string | null
          user_id: string
          version_name: string
        }
        Insert: {
          content?: Json
          created_at?: string
          id?: string
          job_id?: string | null
          user_id: string
          version_name: string
        }
        Update: {
          content?: Json
          created_at?: string
          id?: string
          job_id?: string | null
          user_id?: string
          version_name?: string
        }
        Relationships: []
      }
      skill_aliases: {
        Row: {
          canonical_name: string
          id: string
          name: string
        }
        Insert: {
          canonical_name: string
          id?: string
          name: string
        }
        Update: {
          canonical_name?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      trusted_jobs: {
        Row: {
          collected_at: string | null
          company: string | null
          currency: string | null
          date_posted: string | null
          experience_max: number | null
          experience_min: number | null
          id: string | null
          last_verified_at: string | null
          location: string | null
          salary_max: number | null
          salary_min: number | null
          skills: string[] | null
          source_name: string | null
          source_url: string | null
          title: string | null
          trust_score: number | null
          verification_status: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      assign_role_on_signup: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "student" | "faculty" | "placement" | "admin" | "job_seeker"
      career_stage: "student" | "fresher" | "professional"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["student", "faculty", "placement", "admin", "job_seeker"],
      career_stage: ["student", "fresher", "professional"],
    },
  },
} as const
