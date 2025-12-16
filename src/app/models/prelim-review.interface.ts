export interface PrelimReview {
  id: string;
  version_id: string;
  reviewer_id: string;
  decision: 'pending' | 'approved' | 'rejected' | 'needs_revision';
  comments?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface PrelimReviewCreate {
  version_id: string;
  reviewer_id: string;
}

export interface PrelimReviewSubmit {
  decision: 'approved' | 'rejected' | 'needs_revision';
  comments?: string;
}
