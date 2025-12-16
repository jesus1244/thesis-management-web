import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environment/environment';

export interface EvaluatorAssignment {
  id: string;
  thesis_id: string;
  evaluator_id: string;
  assigned_at: string;
  metadata?: any;
}

export interface EvaluatorUser {
  id: string;
  full_name: string;
  email: string;
  username: string;
  role: string;
}

export interface MultipleAssignmentRequest {
  thesis_id: string;
  evaluator_ids: string[];
  assigned_by: string;
}

@Injectable({
  providedIn: 'root'
})
export class EvaluatorAssignmentService {
  private apiUrl = `${environment.apiUrl}/api/v1/evaluator-assignments`;
  private usersUrl = `${environment.apiUrl}/api/v1/users`;

  constructor(private http: HttpClient) {}

  getAssignmentsByThesis(thesisId: string): Observable<EvaluatorAssignment[]> {
    return this.http.get<EvaluatorAssignment[]>(`${this.apiUrl}/thesis/${thesisId}`);
  }

  getEvaluators(): Observable<EvaluatorUser[]> {
    // Get users who have access to evaluations-service
    // This is more flexible than filtering by specific role
    const storedCid = localStorage.getItem('current_cid') || 'master';
    const params = new HttpParams()
      .set('service', 'evaluations-service')
      .set('cid', storedCid);
    return this.http.get<EvaluatorUser[]>(`${this.usersUrl}/db/by-role`, { params });
  }

  assignMultipleEvaluators(request: MultipleAssignmentRequest): Observable<EvaluatorAssignment[]> {
    return this.http.post<EvaluatorAssignment[]>(`${this.apiUrl}/multiple`, request);
  }

  deleteAssignment(assignmentId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${assignmentId}`);
  }
}
