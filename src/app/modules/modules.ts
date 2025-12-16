import { Component, inject, OnInit } from '@angular/core';
import { environment } from '../../environment/environment';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClickOutsideDirective } from '../directives/click-outside.directive';

@Component({
  selector: 'app-modules',
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective],
  templateUrl: './modules.html',
  styleUrls: ['./modules.css'],
})
export class ModulesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/modules`;

  modules: any[] = [];
  currentPage: number = 1;
  totalPages: number = 1;
  pageSize: number = 5;

  modalOpen = false;
  newModule = { module: '' };
  editing: boolean = false;
  selectedModule: any = null;

  ngOnInit(): void {
    this.loadModules();
  }

  private getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  loadModules(page: number = 1) {
    this.currentPage = page;
    const token = this.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<{ modules: any[]; total: number }>(`${this.apiUrl}?page=${page}&size=${this.pageSize}&cid=master`, { headers })
      .subscribe({
        next: (res) => {
          this.modules = res.modules;
          this.totalPages = Math.max(1, Math.ceil(res.total / this.pageSize));
        },
        error: (err) => console.error('Error cargando módulos:', err)
      });
  }

  prevPage() { if (this.currentPage > 1) this.loadModules(this.currentPage - 1); }
  nextPage() { if (this.currentPage < this.totalPages) this.loadModules(this.currentPage + 1); }

  openModal() { this.modalOpen = true; }
  closeModal() { this.modalOpen = false; this.newModule = { module: '' }; this.editing = false; this.selectedModule = null; }

  createModule() {
    const token = this.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };
    this.http.post(`${this.apiUrl}?cid=master`, this.newModule, { headers })
      .subscribe({
        next: (res) => { console.log('Módulo creado', res); this.loadModules(); this.closeModal(); },
        error: (err) => console.error('Error creando módulo:', err)
      });
  }

  openEdit(m: any) {
    // Minimal edit UX: open the create modal pre-filled. Full update endpoint not implemented here.
    this.editing = true;
    this.selectedModule = m;
    this.newModule = { module: m.module };
    this.modalOpen = true;
  }
}
