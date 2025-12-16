import { Injectable } from '@angular/core';
import { environment } from '../../environment/environment';

export interface User {
  id: string;
  keycloak_id?: string;
  username: string;
  email: string;
  full_name: string;
  role: string;
  active_theses_count?: number;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/api/v1/users/db/by-role`;
  private advisorsUrl = `${environment.apiUrl}/api/v1/users/db/advisors`;

  async getUsers(role?: string, search?: string, service?: string): Promise<User[]> {
    let url = `${this.apiUrl}`;
    const params = new URLSearchParams();
    
    // CID is required for the new endpoint that queries Keycloak roles
    const storedCid = localStorage.getItem('current_cid') || 'master';
    params.append('cid', storedCid);
    
    if (role) params.append('role', role);
    if (service) params.append('service', service);
    if (search) params.append('search', search);

    url += `?${params.toString()}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get users');
    return response.json();
  }

  async getAdvisors(search?: string): Promise<User[]> {
    return this.getUsers('advisor', search);
  }

  async getEvaluators(search?: string): Promise<User[]> {
    // Get users who have access to evaluations-service instead of specific role
    return this.getUsers(undefined, search, 'evaluations-service');
  }
  
  async getUsersByService(service: string, search?: string): Promise<User[]> {
    // Generic method to get users by service access
    return this.getUsers(undefined, search, service);
  }

  async getLeastLoadedAdvisor(): Promise<User> {
    const storedCid = localStorage.getItem('current_cid') || 'master';
    const response = await fetch(`${this.advisorsUrl}/least-loaded?cid=${storedCid}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get least loaded advisor');
    return response.json();
  }

  async getAdvisorsWorkload(): Promise<User[]> {
    const storedCid = localStorage.getItem('current_cid') || 'master';
    const response = await fetch(`${this.advisorsUrl}/workload?cid=${storedCid}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to get advisors workload');
    return response.json();
  }
}
