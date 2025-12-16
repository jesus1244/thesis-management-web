import { Component, inject, OnInit } from '@angular/core';
import { environment } from '../../environment/environment';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { Role } from '../models/role.interface';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClickOutsideDirective } from '../directives/click-outside.directive';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective],
  templateUrl: './roles.html',
  styleUrl: './roles.css',
})
export class RolesComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/api/v1/roles`;

  roles: Role[] = [];
  currentPage: number = 1;
  totalPages: number = 1
  pageSize: number = 5;

  ngOnInit(): void {
    this.loadRoles();
  }

  private getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  loadRoles(page: number = 1) {
    this.currentPage = page;
    
    const token = this.getAccessToken();
    const headers = {
      Authorization: `Bearer ${token}`
    };

    this.http.get<{ roles: Role[], total: number }>(`${this.apiUrl}?page=${page}&size=${this.pageSize}&cid=master`,
      { headers }
    )
      .subscribe({
        next: (res: { roles: Role[]; total: number; }) => {
          console.log('Roles cargados:', res);
          this.roles = res.roles;
          this.totalPages = Math.ceil(res.total / this.pageSize);
        },
        error: (err: any) => console.error('Error cargando roles:', err)
      });
    }

  prevPage() {
    if (this.currentPage > 1) this.loadRoles(this.currentPage - 1);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) this.loadRoles(this.currentPage + 1);
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadRoles();
  }

  modalOpen = false;
newRole = {
  role_name: '',
  description: ''
};
 
  // dropdown menu state per role
  openMenuId: string | null = null;

  // edit modal state
  editModalOpen = false;
  selectedRole: Role | null = null;

openModal() {
  this.modalOpen = true;
}

closeModal() {
  this.modalOpen = false;
  this.newRole = { role_name: '', description: '' };
}

createRole() {
  this.http.post(`${this.apiUrl}?cid=master`, this.newRole, {
    headers: { Authorization: `Bearer ${this.getAccessToken()}` }
  }).subscribe({
    next: (res) => {
      console.log('Rol creado', res);
      this.loadRoles();
      this.closeModal();
    },
    error: (err) => console.error(err)
  });
}

openEditModal(roleId: string) {
  // close dropdown first
  this.openMenuId = null;
  const token = this.getAccessToken();
  const headers = { Authorization: `Bearer ${token}` };
  this.http.get<Role>(`${this.apiUrl}/${roleId}?cid=master`, { headers })
    .subscribe({
      next: (res) => {
        console.log('openEditModal: role loaded', res);
        this.selectedRole = res;
        this.editModalOpen = true;
      },
      error: (err) => console.error('Error cargando rol:', err)
    });
}

closeEditModal() {
  this.editModalOpen = false;
  this.selectedRole = null;
}

updateRole() {
  if (!this.selectedRole) return;

  const token = this.getAccessToken();
  const headers = { Authorization: `Bearer ${token}` };
  const body = {
    role_name: this.selectedRole.role_name,
    description: this.selectedRole.description
  };

  this.http.put(`${this.apiUrl}/${this.selectedRole.id}?cid=master`, body, { headers })
    .subscribe({
      next: (res) => {
        console.log('Rol actualizado', res);
        this.loadRoles();
        this.closeEditModal();
      },
      error: (err) => console.error('Error actualizando rol:', err)
    });
}

  toggleRowMenu(roleId: string) {
    this.openMenuId = this.openMenuId === roleId ? null : roleId;
  }

  openAssignModules(role: Role) {
    // close dropdown then navigate to the assign modules screen with role info
    this.openMenuId = null;
    console.log('openAssignModules: navigate to assign modules for', role);
    this.router.navigate(['/roles', 'assign-modules'], { queryParams: { roleId: role.id, roleName: role.role_name } });
  }

  // Assign Users modal state
  assignUsersOpen = false;
  assignRoleId: string | null = null;
  assignRoleName: string | null = null;
  users: any[] = [];
  selections: Record<string, boolean> = {};
  usersPage = 1;
  usersTotalPages = 1;
  usersPageSize = 10;
  assigning = false;
  // helpers
  loadingAssignedUsers = false;
  pendingOps: Record<string, boolean> = {};

  openAssignUsers(role: Role) {
    this.openMenuId = null;
    this.assignRoleId = role.id;
    this.assignRoleName = role.role_name;
    this.assignUsersOpen = true;
    // load first page and assigned
    this.loadUsers(1);
    this.loadAssignedUsers();
  }

  closeAssignUsers() {
    this.assignUsersOpen = false;
    this.assignRoleId = null;
    this.assignRoleName = null;
    this.users = [];
    this.selections = {};
    this.assigning = false;
  }

  loadUsers(page: number = 1) {
    this.usersPage = page;
    const token = this.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };
    this.http.get<{ users: any[]; total: number }>(`${this.apiUrl.replace('/roles','/users')}?page=${page}&size=${this.usersPageSize}&cid=master`, { headers })
      .subscribe({
        next: (res) => {
          this.users = res.users;
          for (const u of this.users) {
            if (!this.selections[u.uid]) this.selections[u.uid] = false;
          }
          this.usersTotalPages = Math.max(1, Math.ceil(res.total / this.usersPageSize));
        },
        error: (err) => console.error('Error cargando usuarios:', err)
      });
  }

  loadAssignedUsers() {
    if (!this.assignRoleId) return;
    const token = this.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };
    this.loadingAssignedUsers = true;
    this.http.get<{ users: string[] }>(`${this.apiUrl}/${this.assignRoleId}/users?cid=master`, { headers })
      .subscribe({
        next: (res) => {
          for (const uid of res.users) this.selections[uid] = true;
          this.loadingAssignedUsers = false;
        },
        error: (err) => { console.error('Error cargando usuarios asignados:', err); this.loadingAssignedUsers = false; }
      });
  }

  toggleUserSelection(uid: string) {
    if (this.loadingAssignedUsers) return; // ignore toggles during init
    if (this.pendingOps[uid]) return; // avoid duplicate ops

    const willBeSelected = !this.selections[uid];
    // optimistic UI
    this.selections[uid] = willBeSelected;
    this.pendingOps[uid] = true;

    const token = this.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };
    const url = `${this.apiUrl}/${this.assignRoleId}/users?cid=master`;

    if (willBeSelected) {
      // assign role to single user
      this.http.post(url, { users: [uid] }, { headers })
        .subscribe({
          next: () => { this.pendingOps[uid] = false; },
          error: (err) => { console.error('Error asignando usuario:', err); this.selections[uid] = false; this.pendingOps[uid] = false; }
        });
    } else {
      // remove role from user
      this.http.request('DELETE', url, { body: { users: [uid] }, headers })
        .subscribe({
          next: () => { this.pendingOps[uid] = false; },
          error: (err) => { console.error('Error eliminando usuario del role:', err); this.selections[uid] = true; this.pendingOps[uid] = false; }
        });
    }
  }

  submitAssignUsers() {
    if (!this.assignRoleId) return;
    const selected = Object.keys(this.selections).filter(k => this.selections[k]);
    this.assigning = true;
    const token = this.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };
    this.http.post(`${this.apiUrl}/${this.assignRoleId}/users?cid=master`, { users: selected }, { headers })
      .subscribe({
        next: (res) => {
          console.log('Asignar usuarios result:', res);
          this.assigning = false;
          this.closeAssignUsers();
          this.loadRoles();
        },
        error: (err) => { console.error('Error asignando usuarios:', err); this.assigning = false; }
      });
  }

  
}
