import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PrelimReviewService } from '../services/prelim-review.service';
import { ThesisService } from '../services/thesis.service';
import { AuthService } from '../services/auth';
import { Thesis } from '../models/thesis.interface';

@Component({
  selector: 'app-prelim-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './prelim-reviews.html',
  styleUrls: ['./prelim-reviews.css']
})
export class PrelimReviewsComponent implements OnInit {
  theses: Thesis[] = [];
  loading = false;
  error: string | null = null;

  showReviewModal = false;
  selectedThesis: Thesis | null = null;
  
  reviewDecision: 'approved' | 'needs_revision' | 'rejected' = 'approved';
  reviewComments = '';
  submitting = false;

  currentPage = 1;
  pageSize = 10;
  total = 0;

  Math = Math;

  constructor(
    private prelimReviewService: PrelimReviewService,
    private thesisService: ThesisService,
    private authService: AuthService
  ) {}

  async ngOnInit() {
    await this.loadPendingTheses();
  }

  async loadPendingTheses() {
    try {
      this.loading = true;
      this.error = null;

      const result = await this.thesisService.getTheses(
        this.currentPage,
        this.pageSize,
        'pending_prelim_review'
      );
      
      this.theses = result.theses;
      this.total = result.total;
    } catch (err: any) {
      this.error = err.message || 'Error loading theses';
      console.error('Error loading pending theses:', err);
    } finally {
      this.loading = false;
    }
  }

  openReviewModal(thesis: Thesis) {
    if (!thesis.current_version) {
      this.error = 'Esta tesis no tiene una versión actual';
      return;
    }
    
    this.selectedThesis = thesis;
    this.reviewDecision = 'approved';
    this.reviewComments = '';
    this.error = null;
    this.showReviewModal = true;
  }

  closeReviewModal() {
    this.showReviewModal = false;
    this.selectedThesis = null;
    this.reviewDecision = 'approved';
    this.reviewComments = '';
    this.error = null;
  }

  async submitReview() {
    if (!this.selectedThesis || !this.selectedThesis.current_version) {
      this.error = 'No se puede enviar la revisión';
      return;
    }

    if (!this.reviewComments.trim()) {
      this.error = 'Por favor proporciona comentarios para tu revisión';
      return;
    }

    const userId = this.authService.getUserId();
    if (!userId) {
      this.error = 'Usuario no autenticado';
      return;
    }

    try {
      this.submitting = true;
      this.error = null;

      console.log('Submitting review:', {
        versionId: this.selectedThesis.current_version.id,
        userId,
        decision: this.reviewDecision,
        comments: this.reviewComments
      });

      // First create the review
      const review = await this.prelimReviewService.createReview(
        this.selectedThesis.current_version.id,
        userId
      );

      console.log('Review created:', review);

      // Then submit the decision
      const submittedReview = await this.prelimReviewService.submitReview(
        review.id,
        this.reviewDecision,
        this.reviewComments
      );

      console.log('Review submitted:', submittedReview);

      alert('Revisión enviada exitosamente');
      this.closeReviewModal();
      await this.loadPendingTheses();
    } catch (err: any) {
      console.error('Error submitting review:', err);
      this.error = err.message || 'Error al enviar la revisión';
      
      // Show more detailed error information
      if (err.response) {
        try {
          const errorData = await err.response.json();
          this.error = errorData.detail || errorData.message || this.error;
        } catch (e) {
          // If response is not JSON, use status text
          this.error = `Error ${err.response.status}: ${err.response.statusText}`;
        }
      }
    } finally {
      this.submitting = false;
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadPendingTheses();
    }
  }

  nextPage() {
    const totalPages = Math.ceil(this.total / this.pageSize);
    if (this.currentPage < totalPages) {
      this.currentPage++;
      this.loadPendingTheses();
    }
  }

  getDecisionLabel(decision: string): string {
    const labels: Record<string, string> = {
      approved: 'Aprobar',
      rejected: 'Rechazar',
      needs_revision: 'Necesita Revisión'
    };
    return labels[decision] || decision;
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
