import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CriteriaService } from '../services/criteria.service';
import { AuthService } from '../services/auth';
import { Criterion } from '../models/thesis.interface';

@Component({
  selector: 'app-criteria',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './criteria.html',
  styleUrls: ['./criteria.css']
})
export class CriteriaComponent implements OnInit {
  criteria: Criterion[] = [];
  total: number = 0;
  page: number = 1;
  pageSize: number = 20;
  loading: boolean = false;
  activeOnly: boolean = false;
  currentUserId: string = '';

  // Create/Edit modal
  modalOpen: boolean = false;
  editMode: boolean = false;
  selectedCriterionId: string = '';
  
  criterionName: string = '';
  criterionDescription: string = '';
  criterionScoreType: string = 'numeric';
  criterionMaxScore: number | null = null;
  criterionWeight: number = 1.0;
  criterionDisplayOrder: number = 0;

  constructor(
    private criteriaService: CriteriaService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const userInfo = this.authService.getUserInfo();
    this.currentUserId = userInfo?.id || '';
    this.loadCriteria();
  }

  async loadCriteria(): Promise<void> {
    this.loading = true;
    try {
      const result = await this.criteriaService.getCriteria(this.page, this.pageSize, this.activeOnly);
      this.criteria = result.criteria;
      this.total = result.total;
    } catch (error) {
      console.error('Error loading criteria:', error);
      alert('Error al cargar criterios');
    } finally {
      this.loading = false;
    }
  }

  openCreateModal(): void {
    this.editMode = false;
    this.modalOpen = true;
    this.resetForm();
  }

  openEditModal(criterion: Criterion): void {
    this.editMode = true;
    this.modalOpen = true;
    this.selectedCriterionId = criterion.id;
    this.criterionName = criterion.name;
    this.criterionDescription = criterion.description || '';
    this.criterionScoreType = criterion.score_type;
    this.criterionMaxScore = criterion.max_score || null;
    this.criterionWeight = criterion.weight;
    this.criterionDisplayOrder = criterion.display_order;
  }

  closeModal(): void {
    this.modalOpen = false;
    this.resetForm();
  }

  resetForm(): void {
    this.criterionName = '';
    this.criterionDescription = '';
    this.criterionScoreType = 'numeric';
    this.criterionMaxScore = null;
    this.criterionWeight = 1.0;
    this.criterionDisplayOrder = 0;
  }

  async saveCriterion(): Promise<void> {
    if (!this.criterionName.trim()) {
      alert('El nombre es requerido');
      return;
    }

    try {
      const data = {
        name: this.criterionName,
        description: this.criterionDescription || undefined,
        score_type: this.criterionScoreType,
        max_score: this.criterionMaxScore ?? undefined,
        weight: this.criterionWeight,
        display_order: this.criterionDisplayOrder
      };

      if (this.editMode) {
        await this.criteriaService.updateCriterion(this.selectedCriterionId, data, this.currentUserId);
      } else {
        await this.criteriaService.createCriterion(data, this.currentUserId);
      }

      this.closeModal();
      await this.loadCriteria();
    } catch (error) {
      console.error('Error saving criterion:', error);
      alert('Error al guardar criterio');
    }
  }

  async toggleActive(criterion: Criterion): Promise<void> {
    try {
      await this.criteriaService.toggleCriterion(criterion.id, !criterion.is_active, this.currentUserId);
      await this.loadCriteria();
    } catch (error) {
      console.error('Error toggling criterion:', error);
      alert('Error al cambiar estado');
    }
  }

  getScoreTypeLabel(type: string): string {
    const labels: { [key: string]: string } = {
      numeric: 'Numérico',
      boolean: 'Sí/No',
      text: 'Texto'
    };
    return labels[type] || type;
  }

  nextPage(): void {
    if (this.page * this.pageSize < this.total) {
      this.page++;
      this.loadCriteria();
    }
  }

  prevPage(): void {
    if (this.page > 1) {
      this.page--;
      this.loadCriteria();
    }
  }
}
