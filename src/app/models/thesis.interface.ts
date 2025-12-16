export interface Thesis {
  id: string;
  student_id: string;
  advisor_id: string; // Deprecated, usar methodological_advisor_id
  methodological_advisor_id?: string;
  disciplinary_advisor_id?: string;
  title: string;
  status: ThesisStatus;
  current_version_id?: string;
  created_at: string;
  updated_at: string;
  metadata: any;
  // Additional fields from joins
  abstract?: string;
  version_number?: number;
  author_id?: string; // Alias for student_id from some endpoints
  current_progress?: number; // Latest meeting progress percentage
  // Related objects
  current_version?: ThesisVersion;
  student?: {
    id: string;
    full_name: string;
    email: string;
  };
  advisor?: {
    id: string;
    full_name: string;
    email: string;
  };
  methodological_advisor?: {
    id: string;
    full_name: string;
    email: string;
  };
  disciplinary_advisor?: {
    id: string;
    full_name: string;
    email: string;
  };
}

export interface ThesisVersion {
  id: string;
  thesis_id: string;
  version_number: number;
  title: string;
  abstract: string;
  document_url: string;
  uploaded_at: string;
  metadata: any;
}

export type ThesisStatus =
  | 'draft'
  | 'pending_prelim_review'
  | 'prelim_rejected'
  | 'pending_evaluation'
  | 'in_evaluation'
  | 'approved'
  | 'rejected'
  | 'archived';

export interface PrelimReview {
  id: string;
  version_id: string;
  reviewer_id: string;
  decision: PrelimDecision;
  comments?: string;
  reviewed_at?: string;
  created_at: string;
  metadata?: any;
}

export type PrelimDecision = 'pending' | 'approved' | 'rejected' | 'needs_revision';

export interface Criterion {
  id: string;
  name: string;
  description?: string;
  score_type: ScoreType;
  max_score?: number;
  weight: number;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  metadata: any;
}

export type ScoreType = 'numeric' | 'boolean' | 'text';

export interface CriterionHistory {
  id: string;
  criterion_id: string;
  snapshot: any;
  changed_at: string;
  changed_by: string;
}

export interface EvaluatorAssignment {
  id: string;
  thesis_id: string;
  evaluator_id: string;
  assigned_at: string;
  assigned_by: string;
  metadata: any;
}

export interface Evaluation {
  id: string;
  assignment_id: string;
  version_id: string;
  overall_score?: number;
  comments?: string;
  recommendation?: string;
  submitted_at?: string;
  created_at: string;
  updated_at: string;
  criteria_snapshot?: any;
  responses: EvaluationResponse[];
}

export interface EvaluationResponse {
  id: string;
  evaluation_id: string;
  criterion_id: string;
  score?: number;
  boolean_value?: boolean;
  text_value?: string;
  comments?: string;
}

export interface AdvisorMeeting {
  id: string;
  thesis_id: string;
  advisor_id: string;
  meeting_date: string;
  notes: string;
  attachments: string[];  // Array of URLs
  progress_percentage: number;
  created_at: string;
  updated_at: string;
  metadata: any;
  advisor?: {
    id: string;
    full_name: string;
    email: string;
  };
  thesis?: {
    id: string;
    title: string;
    student_id: string;
    student_name?: string;
  };
}

export interface ThesisProgressSummary {
  thesis_id: string;
  thesis_title: string;
  student_id: string;
  student_name: string;
  current_progress: number;
  total_meetings: number;
  last_meeting_date?: string;
  methodological_advisor?: {
    id: string;
    full_name: string;
    email: string;
  };
  disciplinary_advisor?: {
    id: string;
    full_name: string;
    email: string;
  };
}
