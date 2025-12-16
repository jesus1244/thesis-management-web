import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environment/environment';
import { Evaluation, EvaluationResponse } from '../models/thesis.interface';

@Injectable({
  providedIn: 'root'
})
export class EvaluationService {
  private apiUrl = `${environment.apiUrl}/api/v1/evaluations`;
  private assignmentsUrl = `${environment.apiUrl}/api/v1/evaluator-assignments`;
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  private getAuthHeader(): string {
    if (!this.isBrowser) return '';
    const token = localStorage.getItem('access_token');
    return token ? `Bearer ${token}` : '';
  }

  // Evaluator Assignments
  async assignEvaluator(data: {
    thesis_id: string;
    evaluator_id: string;
    assigned_by: string;
    metadata?: any;
  }): Promise<any> {
    const response = await fetch(this.assignmentsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthHeader()
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to assign evaluator');
    return response.json();
  }

  async getThesisAssignments(thesisId: string): Promise<any[]> {
    const response = await fetch(`${this.assignmentsUrl}thesis/${thesisId}`, {
      headers: {
        'Authorization': this.getAuthHeader()
      }
    });

    if (!response.ok) throw new Error('Failed to get assignments');
    return response.json();
  }

  async getEvaluatorAssignments(evaluatorId: string, page: number = 1, pageSize: number = 10): Promise<any> {
    const response = await fetch(
      `${this.assignmentsUrl}/evaluator/${evaluatorId}?page=${page}&page_size=${pageSize}`,
      {
        headers: {
          'Authorization': this.getAuthHeader()
        }
      }
    );

    if (!response.ok) throw new Error('Failed to get evaluator assignments');
    return response.json();
  }

  async removeAssignment(assignmentId: string): Promise<void> {
    const response = await fetch(`${this.assignmentsUrl}${assignmentId}/`, {
      method: 'DELETE',
      headers: {
        'Authorization': this.getAuthHeader()
      }
    });

    if (!response.ok) throw new Error('Failed to remove assignment');
  }

  // Evaluations
  async createEvaluation(data: {
    assignment_id: string;
    version_id: string;
    responses?: any[];
  }): Promise<Evaluation> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthHeader()
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to create evaluation');
    return response.json();
  }

  async addResponse(evaluationId: string, data: {
    criterion_id: string;
    score?: number;
    boolean_value?: boolean;
    text_value?: string;
    comments?: string;
  }): Promise<EvaluationResponse> {
    const response = await fetch(`${this.apiUrl}/${evaluationId}/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthHeader()
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to add response');
    return response.json();
  }

  async submitEvaluation(evaluationId: string, data: {
    overall_score?: number;
    comments?: string;
    recommendation?: string;
  }): Promise<Evaluation> {
    const response = await fetch(`${this.apiUrl}/${evaluationId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.getAuthHeader()
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to submit evaluation');
    return response.json();
  }

  async getEvaluation(evaluationId: string): Promise<Evaluation> {
    const response = await fetch(`${this.apiUrl}/${evaluationId}`, {
      headers: {
        'Authorization': this.getAuthHeader()
      }
    });

    if (!response.ok) throw new Error('Failed to get evaluation');
    return response.json();
  }

  async getAssignmentEvaluations(assignmentId: string): Promise<Evaluation[]> {
    const response = await fetch(`${this.apiUrl}/assignment/${assignmentId}`, {
      headers: {
        'Authorization': this.getAuthHeader()
      }
    });

    if (!response.ok) throw new Error('Failed to get assignment evaluations');
    return response.json();
  }

  async getThesisEvaluations(thesisId: string): Promise<Evaluation[]> {
    const response = await fetch(`${this.apiUrl}thesis/${thesisId}/`, {
      headers: {
        'Authorization': this.getAuthHeader()
      }
    });

    if (!response.ok) throw new Error('Failed to get thesis evaluations');
    return response.json();
  }
}
