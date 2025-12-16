import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { NavigationService } from '../services/navigation.service';
import { environment } from '../../environment/environment';

@Component({
  selector: 'app-assign-modules',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assign-modules.html',
  styleUrls: ['./assign-modules.css'],
})
export class AssignModulesComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private navigation = inject(NavigationService);

  roleId: string | null = null;
  roleName: string | null = null;

  modules: any[] = [];
  selections: Record<string, { selected: boolean; permissions: Record<string, boolean> }> = {};

  loading = false;

  private apiUrl = `${environment.apiUrl}/api/v1/modules`;

  ngOnInit(): void {
    this.roleId = this.route.snapshot.queryParamMap.get('roleId');
    this.roleName = this.route.snapshot.queryParamMap.get('roleName');
    this.loadModules();
    // also load already assigned modules for this role to prefill selections
    this.loadAssigned();
  }

  private getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  loadModules() {
    const headers = { Authorization: `Bearer ${this.getAccessToken()}` };
    this.http.get<{ modules: any[]; total: number }>(`${this.apiUrl}?page=1&size=100&cid=master`, { headers })
      .subscribe({
        next: (res) => {
          this.modules = res.modules;
          for (const m of this.modules) {
            if (!this.selections[m.module]) {
              this.selections[m.module] = { selected: false, permissions: { read: false, create: false, update: false, delete: false } };
            }
          }
        },
        error: (err) => console.error('Error cargando módulos:', err)
      });
  }

  loadAssigned() {
    if (!this.roleName) return;
    const headers = { Authorization: `Bearer ${this.getAccessToken()}` };
    this.http.get<{ modules: any[] }>(`${this.apiUrl}/assigned?cid=master&role_name=${encodeURIComponent(this.roleName)}`, { headers })
      .subscribe({
        next: (res) => {
          // ensure base modules are loaded; merge assigned into selections
          for (const m of res.modules) {
            const mod = m.module;
            if (!this.selections[mod]) {
              this.selections[mod] = { selected: false, permissions: { read: false, create: false, update: false, delete: false } };
            }
            if (m.permissions && m.permissions.length) {
              this.selections[mod].selected = true;
              for (const p of Object.keys(this.selections[mod].permissions)) {
                this.selections[mod].permissions[p] = m.permissions.includes(p);
              }
            }
          }
        },
        error: (err) => console.error('Error cargando módulos asignados:', err)
      });
  }

  toggleSelect(moduleName: string) {
    this.selections[moduleName].selected = !this.selections[moduleName].selected;
  }

  submit() {
    if (!this.roleName) return;
    const payload = {
      role_name: this.roleName,
      modules: Object.keys(this.selections)
        .filter(k => this.selections[k].selected)
        .map(k => ({ module: k, permissions: Object.keys(this.selections[k].permissions).filter(p => this.selections[k].permissions[p]) }))
    };

    this.loading = true;
    const headers = { Authorization: `Bearer ${this.getAccessToken()}` };
    this.http.post(`${this.apiUrl}/assign-role?cid=master`, payload, { headers })
      .subscribe({
        next: (res) => {
          console.log('Asignación result:', res);
          this.loading = false;
          // navigate back to previous route
          this.navigation.goBack('/roles');
        },
        error: (err) => { console.error('Error asignando módulos:', err); this.loading = false; }
      });
  }

  cancel() {
    this.navigation.goBack('/roles');
  }
}
