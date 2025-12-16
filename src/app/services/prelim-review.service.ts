import { Injectable } from '@angular/core';
import { environment } from '../../environment/environment';
import { PrelimReview } from '../models/thesis.interface';

@Injectable({
  providedIn: 'root'
})
export class PrelimReviewService {
  private apiUrl = `${environment.apiUrl}/api/v1/prelim-reviews`;

  async createReview(versionId: string, reviewerId: string): Promise<PrelimReview> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify({ version_id: versionId, reviewer_id: reviewerId })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: 'Failed to create review' }));
      throw new Error(errorData.detail || errorData.message || 'Failed to create review');
    }
    return response.json();
  }

  async submitReview(reviewId: string, decision: string, comments?: string): Promise<PrelimReview> {
    const response = await fetch(`${this.apiUrl}/${reviewId}/submit`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify({ decision, comments })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: 'Failed to submit review' }));
      throw new Error(errorData.detail || errorData.message || 'Failed to submit review');
    }
    return response.json();
  }

  async getReview(reviewId: string): Promise<PrelimReview> {
    const response = await fetch(`${this.apiUrl}/${reviewId}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get review');
    return response.json();
  }

  async getVersionReviews(versionId: string): Promise<PrelimReview[]> {
    const response = await fetch(`${this.apiUrl}/version/${versionId}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get version reviews');
    return response.json();
  }

  async getPendingReviews(reviewerId?: string, page: number = 1, pageSize: number = 10): Promise<any> {
    let url = `${this.apiUrl}/?page=${page}&page_size=${pageSize}`;
    if (reviewerId) url += `&reviewer_id=${reviewerId}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get pending reviews');
    return response.json();
  }
}
