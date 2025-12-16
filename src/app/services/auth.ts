import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environment/environment';
import { HttpClient } from '@angular/common/http';
import { UserInfo } from '../models/user.interface';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private userSubject = new BehaviorSubject<UserInfo | null>(null);
  public user$: Observable<UserInfo | null> = this.userSubject.asObservable();
  private platformId = inject(PLATFORM_ID);
  private isBrowser: boolean;
  private apiUrl = `${environment.apiUrl}/api/auth`;


  constructor(private http: HttpClient) {
    this.isBrowser = isPlatformBrowser(this.platformId);
    
    if (this.isBrowser) {
      const savedUser = localStorage.getItem('user_info');
      if (savedUser) {
        this.userSubject.next(JSON.parse(savedUser));
      }
    }
  }

  setUser(user: UserInfo): void {
    this.userSubject.next(user);
    if (this.isBrowser) {
      localStorage.setItem('user_info', JSON.stringify(user));
    }
  }

  getUser(): UserInfo | null {
    return this.userSubject.value;
  }

  getUserInfo(): UserInfo | null {
    return this.userSubject.value;
  }

  getUserId(): string | null {
    const user = this.getUserInfo();
    if (user?.id) return user.id;
    
    const claims = this.getClaims();
    return claims?.db_user_id || claims?.sub || null;
  }

  getAccessToken(): string | null {
    if (!this.isBrowser) return null;
    return localStorage.getItem('access_token');
  }

  setAccessToken(token: string): void {
    if (this.isBrowser) {
      localStorage.setItem('access_token', token);
    }
  }

  getRefreshToken(): string | null {
    if (!this.isBrowser) return null;
    return localStorage.getItem('refresh_token');
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  private decodeToken(token: string | null): any | null {
    if (!token) return null;
    try {
      const parts = token.split('.');
      if (parts.length < 2) return null;
      const payload = parts[1];
      const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decodeURIComponent(escape(decoded)));
    } catch (e) {
      console.warn('Failed to decode token', e);
      return null;
    }
  }

  getClaims(): any | null {
    if (this.isBrowser) {
      const saved = localStorage.getItem('user_claims');
      if (saved) {
        try { return JSON.parse(saved); } catch {}
      }
    }
    const token = this.getAccessToken();
    return this.decodeToken(token);
  }

  setClaims(claims: any): void {
    if (this.isBrowser) {
      try {
        localStorage.setItem('user_claims', JSON.stringify(claims));
      } catch (e) {
        console.warn('Failed to persist user claims', e);
      }
    }
  }

  clearClaims(): void {
    if (this.isBrowser) {
      localStorage.removeItem('user_claims');
    }
  }

  getResourceAccess(): Record<string, any> {
    const claims = this.getClaims();
    return (claims && claims.resource_access) ? claims.resource_access : {};
  }

  isAdmin(): boolean {
    const claims = this.getClaims();
    const realm = claims?.realm_access?.roles || [];
    for (const r of realm) {
      const normalized = (r || '').toLowerCase();
      if (normalized === 'role.admin'
        //  || normalized.endsWith('admin')
        ) return true;
    }
    return false;
  }

  hasModuleAccess(moduleId: string): boolean {
    if (!moduleId) return false;
    if (this.isAdmin()) return true;
    
    const resourceAccess = this.getResourceAccess();
    
    // DEBUG: Log temporal
    if (moduleId === 'advisor-meetings') {
      console.log('Checking access for advisor-meetings');
      console.log('Available services:', Object.keys(resourceAccess));
    }

    // Mapeo directo: módulo frontend -> posibles nombres de servicios en Keycloak
    const MODULE_SERVICE_MAPPING: Record<string, string[]> = {
      'users': ['Usuarios-service', 'usuarios-service', 'users-service', 'Users-service'],
      'roles': ['Roles-service', 'roles-service'],
      'modules': ['Modules-service', 'modules-service'],
      'theses': ['Tesis-service', 'tesis-service', 'theses-service', 'Theses-service'],
      'advisor-meetings': ['advisor-meetings-service', 'advisor_meetings-service', 'AdvisorMeetings-service'],
      'prelim-reviews': ['prelim-reviews-service', 'prelimreviews-service'],
      'criteria': ['criteria-service', 'Criteria-service'],
      'evaluator-assignments': ['evaluator_assignments-service', 'evaluator-assignments-service'],
      'evaluations': ['evaluations-service', 'Evaluations-service']
    };

    // Obtener servicios posibles para este módulo
    const possibleServices = MODULE_SERVICE_MAPPING[moduleId.toLowerCase()] || [moduleId];

    // Buscar en resource_access si alguno de los servicios tiene roles
    for (const serviceName of possibleServices) {
      // Búsqueda exacta (case-sensitive)
      if (resourceAccess[serviceName]) {
        const roles = resourceAccess[serviceName]?.roles || [];
        if (roles && roles.length > 0) {
          return true;
        }
      }

      // Búsqueda case-insensitive
      const serviceNameLower = serviceName.toLowerCase();
      for (const key of Object.keys(resourceAccess)) {
        if (key.toLowerCase() === serviceNameLower) {
          const roles = resourceAccess[key]?.roles || [];
          if (roles && roles.length > 0) {
            return true;
          }
        }
      }
    }

    // Búsqueda flexible como fallback: si el nombre del servicio contiene el módulo o viceversa
    const moduleLower = moduleId.toLowerCase().replace(/[-_]/g, '');
    for (const key of Object.keys(resourceAccess)) {
      const keyClean = key.toLowerCase().replace(/[-_]/g, '');
      // Verificar si hay coincidencia parcial significativa (al menos 4 caracteres)
      if (moduleLower.length >= 4 && keyClean.includes(moduleLower)) {
        const roles = resourceAccess[key]?.roles || [];
        if (roles && roles.length > 0) {
          return true;
        }
      }
    }

    return false;
  }

  saveTokens(tokens: { access_token: string; refresh_token: string }) {
    if (this.isBrowser) {
      localStorage.setItem('access_token', tokens.access_token);
      localStorage.setItem('refresh_token', tokens.refresh_token);
    }
  }

  refreshToken(refreshToken: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/refresh?cid=master`, { refresh_token: refreshToken });
  }

  logoutFromKeycloak(idToken: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, { id_token: idToken });
  }

  logout(): void {
    // Intentar cerrar sesión en Keycloak si tenemos el id_token
    const claims = this.getClaims();
    const idToken = this.isBrowser ? localStorage.getItem('id_token') : null;
    
    if (idToken) {
      this.logoutFromKeycloak(idToken).subscribe({
        next: () => console.log('Sesión cerrada en Keycloak'),
        error: (err) => console.error('Error al cerrar sesión en Keycloak:', err)
      });
    }

    // Limpiar localStorage
    if (this.isBrowser) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('id_token');
      localStorage.removeItem('user_info');
      localStorage.removeItem('user_claims');
    }
    this.userSubject.next(null);
  }
}