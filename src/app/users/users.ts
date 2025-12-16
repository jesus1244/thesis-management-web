import { Component, inject, OnInit } from '@angular/core';
import { User } from '../models/user.interface';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { environment } from '../../environment/environment';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-users',
  imports: [CommonModule],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class UsersComponent implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/api/v1/users`;

  users: User[] = [];
  currentPage: number = 1;
  totalPages: number = 1;
  pageSize: number = 5;

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(page: number = 1) {
    this.currentPage = page;

    const token = this.authService.getAccessToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.http.get<{ users: User[], total: number }>(`${this.apiUrl}?page=${page}&size=${this.pageSize}&cid=master`,
      { headers }
    )
      .subscribe({
        next: (res: { users: User[]; total: number; }) => {
          console.log('Usuarios cargados:', res);
          this.users = res.users;
          this.totalPages = Math.ceil(res.total / this.pageSize);
        },
        error: (err: any) => console.error('Error cargando usuarios:', err)
      });
    }

  prevPage() {
    if (this.currentPage > 1) this.loadUsers(this.currentPage - 1);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) this.loadUsers(this.currentPage + 1);
  }

}
