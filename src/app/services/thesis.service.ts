import { Injectable } from '@angular/core';
import { environment } from '../../environment/environment';
import { Thesis, ThesisVersion } from '../models/thesis.interface';

@Injectable({
  providedIn: 'root'
})
export class ThesisService {
  private apiUrl = `${environment.apiUrl}/api/v1/theses`;

  async createThesis(
    studentId: string, 
    title: string, 
    advisorId: string, // Deprecated, for backward compatibility
    methodologicalAdvisorId?: string,
    disciplinaryAdvisorId?: string
  ): Promise<Thesis> {
    const body: any = { 
      title,
      advisor_id: advisorId // Backward compatibility
    };
    
    // Add new fields if provided
    if (methodologicalAdvisorId) {
      body.methodological_advisor_id = methodologicalAdvisorId;
    }
    if (disciplinaryAdvisorId) {
      body.disciplinary_advisor_id = disciplinaryAdvisorId;
    }
    
    const response = await fetch(`${this.apiUrl}/?student_id=${studentId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) throw new Error('Failed to create thesis');
    return response.json();
  }

  async getStudentTheses(studentId: string, page: number = 1, pageSize: number = 10): Promise<any> {
    const response = await fetch(
      `${this.apiUrl}/student/${studentId}?page=${page}&page_size=${pageSize}`,
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      }
    );

    if (!response.ok) throw new Error('Failed to get theses');
    return response.json();
  }

  async getAllTheses(page: number = 1, pageSize: number = 10, status?: string): Promise<any> {
    let url = `${this.apiUrl}/?page=${page}&page_size=${pageSize}`;
    if (status) url += `&status=${status}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get theses');
    return response.json();
  }

  async getUserAssignedTheses(userId: string, page: number = 1, pageSize: number = 10): Promise<any> {
    const response = await fetch(
      `${this.apiUrl}/user/${userId}/assigned?page=${page}&page_size=${pageSize}`,
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      }
    );

    if (!response.ok) throw new Error('Failed to get assigned theses');
    return response.json();
  }

  // Alias para compatibilidad
  async getTheses(page: number = 1, pageSize: number = 10, status?: string): Promise<any> {
    return this.getAllTheses(page, pageSize, status);
  }

  async getThesisById(thesisId: string): Promise<Thesis> {
    const response = await fetch(`${this.apiUrl}/${thesisId}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get thesis');
    return response.json();
  }

  async createVersion(thesisId: string, data: {
    title: string;
    abstract: string;
    document_url: string;
    metadata?: any;
  }): Promise<ThesisVersion> {
    const response = await fetch(`${this.apiUrl}/${thesisId}/versions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to create version');
    return response.json();
  }

  async getVersions(thesisId: string): Promise<ThesisVersion[]> {
    const response = await fetch(`${this.apiUrl}/${thesisId}/versions`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get versions');
    return response.json();
  }

  async getVersion(thesisId: string, versionId: string): Promise<ThesisVersion> {
    const versions = await this.getVersions(thesisId);
    const version = versions.find(v => v.id === versionId);
    if (!version) throw new Error('Version not found');
    return version;
  }

  async updateStatus(thesisId: string, status: string): Promise<Thesis> {
    const response = await fetch(`${this.apiUrl}/${thesisId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify({ status })
    });

    if (!response.ok) throw new Error('Failed to update status');
    return response.json();
  }
}
