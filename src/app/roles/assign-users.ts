import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { NavigationService } from '../services/navigation.service';
import { environment } from '../../environment/environment';

@Component({
  selector: 'app-assign-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assign-users.html',
  styleUrls: ['./assign-users.css'],
})
export class AssignUsersComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private navigation = inject(NavigationService);

  roleId: string | null = null;
  roleName: string | null = null;

  users: any[] = [];
  selections: Record<string, boolean> = {};

  currentPage = 1;
  totalPages = 1;
  pageSize = 10;
  loading = false;

  private usersApi = `${environment.apiUrl}/api/v1/users`;
  private rolesApi = `${environment.apiUrl}/api/v1/roles`;

  ngOnInit(): void {
    this.roleId = this.route.snapshot.queryParamMap.get('roleId');
    this.roleName = this.route.snapshot.queryParamMap.get('roleName');
    this.loadUsers();
    this.loadAssigned();
  }

  private getAccessToken(): string | null { return localStorage.getItem('access_token'); }

  loadUsers(page: number = 1) {
    this.currentPage = page;
    const headers = { Authorization: `Bearer ${this.getAccessToken()}` };
    this.http.get<{ users: any[]; total: number }>(`${this.usersApi}?page=${page}&size=${this.pageSize}&cid=master`, { headers })
      .subscribe({
        next: (res) => {
          this.users = res.users;
          // initialize selections for visible users
          for (const u of this.users) {
            if (!this.selections[u.uid]) this.selections[u.uid] = false;
          }
          this.totalPages = Math.ceil(res.total / this.pageSize) || 1;
        },
        error: (err) => console.error('Error cargando usuarios:', err)
      });
  }

  loadAssigned() {
    if (!this.roleId) return;
    const headers = { Authorization: `Bearer ${this.getAccessToken()}` };
    this.http.get<{ users: string[] }>(`${this.rolesApi}/${this.roleId}/users?cid=master`, { headers })
      .subscribe({
        next: (res) => {
          for (const uid of res.users) this.selections[uid] = true;
        },
        error: (err) => console.error('Error cargando usuarios asignados:', err)
      });
  }

  toggleUser(uid: string) {
    this.selections[uid] = !this.selections[uid];
  }

  submit() {
    if (!this.roleId) return;
    const selected = Object.keys(this.selections).filter(k => this.selections[k]);
    this.loading = true;
    const headers = { Authorization: `Bearer ${this.getAccessToken()}` };
    this.http.post(`${this.rolesApi}/${this.roleId}/users?cid=master`, { users: selected }, { headers })
      .subscribe({
        next: (res) => {
          console.log('Asignar usuarios result:', res);
          this.loading = false;
          this.navigation.goBack('/roles');
        },
        error: (err) => { console.error('Error asignando usuarios:', err); this.loading = false; }
      });
  }

  cancel() { this.navigation.goBack('/roles'); }

  prevPage() { if (this.currentPage > 1) this.loadUsers(this.currentPage - 1); }
  nextPage() { if (this.currentPage < this.totalPages) this.loadUsers(this.currentPage + 1); }
}
