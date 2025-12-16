import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThesisService } from '../services/thesis.service';
import { EvaluatorAssignmentService, EvaluatorUser } from '../services/evaluator-assignment.service';
import { AuthService } from '../services/auth';
import { Thesis } from '../models/thesis.interface';

@Component({
  selector: 'app-evaluator-assignments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './evaluator-assignments.html',
  styleUrls: ['./evaluator-assignments.css']
})
export class EvaluatorAssignmentsComponent implements OnInit {
  theses: Thesis[] = [];
  evaluators: EvaluatorUser[] = [];
  loading = false;
  error: string | null = null;
  currentUserId: string = '';

  showAssignModal = false;
  selectedThesis: Thesis | null = null;
  selectedEvaluatorIds: string[] = [];
  currentAssignments: any[] = [];

  currentPage = 1;
  pageSize = 10;
  totalPages = 1;

  constructor(
    private thesisService: ThesisService,
    private evaluatorAssignmentService: EvaluatorAssignmentService,
    private authService: AuthService
  ) {}

  async ngOnInit() {
    this.currentUserId = this.authService.getUserId() || '';
    
    if (!this.currentUserId) {
      this.error = 'No se pudo obtener el ID del usuario';
      return;
    }
    
    await this.loadPendingTheses();
    await this.loadEvaluators();
  }

  async loadPendingTheses() {
    try {
      this.loading = true;
      this.error = null;

      const response = await this.thesisService.getTheses(
        this.currentPage,
        this.pageSize,
        'pending_evaluation'
      );

      this.theses = response.theses || [];
      this.totalPages = response.total_pages || 1;
    } catch (err: any) {
      this.error = err.message || 'Error loading theses';
    } finally {
      this.loading = false;
    }
  }

  async loadEvaluators() {
    try {
      const response = await this.evaluatorAssignmentService.getEvaluators().toPromise();
      this.evaluators = response || [];
    } catch (err: any) {
      this.error = err.message || 'Error loading evaluators';
    }
  }

  async openAssignModal(thesis: Thesis) {
    this.selectedThesis = thesis;
    this.selectedEvaluatorIds = [];
    this.showAssignModal = true;

    // Load current assignments
    try {
      this.currentAssignments = await this.evaluatorAssignmentService
        .getAssignmentsByThesis(thesis.id)
        .toPromise() || [];
      
      // Pre-select already assigned evaluators
      this.selectedEvaluatorIds = this.currentAssignments.map(a => a.evaluator_id);
    } catch (err: any) {
      this.currentAssignments = [];
    }
  }

  closeAssignModal() {
    this.showAssignModal = false;
    this.selectedThesis = null;
    this.selectedEvaluatorIds = [];
    this.currentAssignments = [];
  }

  toggleEvaluator(evaluatorId: string) {
    const index = this.selectedEvaluatorIds.indexOf(evaluatorId);
    if (index > -1) {
      this.selectedEvaluatorIds.splice(index, 1);
    } else {
      this.selectedEvaluatorIds.push(evaluatorId);
    }
  }

  isEvaluatorSelected(evaluatorId: string): boolean {
    return this.selectedEvaluatorIds.includes(evaluatorId);
  }

  async assignEvaluators() {
    if (!this.selectedThesis || this.selectedEvaluatorIds.length === 0) {
      this.error = 'Debe seleccionar al menos un evaluador';
      return;
    }

    if (!this.currentUserId) {
      this.error = 'No se pudo obtener el ID del usuario';
      return;
    }

    try {
      this.loading = true;
      this.error = null;

      await this.evaluatorAssignmentService.assignMultipleEvaluators({
        thesis_id: this.selectedThesis.id,
        evaluator_ids: this.selectedEvaluatorIds,
        assigned_by: this.currentUserId
      }).toPromise();

      this.closeAssignModal();
      await this.loadPendingTheses();
    } catch (err: any) {
      this.error = err.message || 'Error assigning evaluators';
    } finally {
      this.loading = false;
    }
  }

  getAssignedEvaluatorsCount(thesis: Thesis): number {
    // This could be enhanced with real data
    return 0;
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadPendingTheses();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadPendingTheses();
    }
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}
