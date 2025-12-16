import { Injectable } from '@angular/core';
import { environment } from '../../environment/environment';
import { Criterion, CriterionHistory } from '../models/thesis.interface';

@Injectable({
  providedIn: 'root'
})
export class CriteriaService {
  private apiUrl = `${environment.apiUrl}/api/v1/criteria`;

  async createCriterion(data: {
    name: string;
    description?: string;
    score_type: string;
    max_score?: number;
    weight?: number;
    display_order?: number;
    metadata?: any;
  }, createdBy: string): Promise<Criterion> {
    const response = await fetch(`${this.apiUrl}/?created_by=${createdBy}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to create criterion');
    return response.json();
  }

  async getCriteria(page: number = 1, pageSize: number = 10, activeOnly: boolean = false): Promise<any> {
    const response = await fetch(
      `${this.apiUrl}/?page=${page}&page_size=${pageSize}&active_only=${activeOnly}`,
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      }
    );

    if (!response.ok) throw new Error('Failed to get criteria');
    return response.json();
  }

  async getCriterion(criterionId: string): Promise<Criterion> {
    const response = await fetch(`${this.apiUrl}/${criterionId}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get criterion');
    return response.json();
  }

  async updateCriterion(criterionId: string, data: any, updatedBy: string): Promise<Criterion> {
    const response = await fetch(`${this.apiUrl}/${criterionId}?updated_by=${updatedBy}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to update criterion');
    return response.json();
  }

  async toggleCriterion(criterionId: string, isActive: boolean, updatedBy: string): Promise<Criterion> {
    const response = await fetch(
      `${this.apiUrl}/${criterionId}/toggle?is_active=${isActive}&updated_by=${updatedBy}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      }
    );

    if (!response.ok) throw new Error('Failed to toggle criterion');
    return response.json();
  }

  async getHistory(criterionId: string): Promise<CriterionHistory[]> {
    const response = await fetch(`${this.apiUrl}/${criterionId}/history`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get history');
    return response.json();
  }
}
