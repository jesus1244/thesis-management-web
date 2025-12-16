import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EvaluationService } from '../services/evaluation.service';
import { CriteriaService } from '../services/criteria.service';
import { ThesisService } from '../services/thesis.service';
import { AuthService } from '../services/auth';
import { Thesis, Criterion } from '../models/thesis.interface';

interface EvaluationScore {
  criterion_id: string;
  score: number | string | boolean;
  comments?: string;
}

@Component({
  selector: 'app-evaluations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './evaluations.html',
  styleUrls: ['./evaluations.css']
})
export class EvaluationsComponent implements OnInit {
  theses: Thesis[] = [];
  assignments: any[] = []; // Store assignments with thesis data
  loading = false;
  error: string | null = null;

  showEvaluationModal = false;
  showHistoryModal = false;
  selectedThesis: Thesis | null = null;
  selectedAssignment: any = null; // Store current assignment
  currentEvaluationId: string | null = null;
  evaluationHistory: any[] = []; // Store all evaluations for history view
  
  criteria: Criterion[] = [];
  scores: Map<string, EvaluationScore> = new Map();
  overallComments = '';
  overallScore: number | null = null;

  currentPage = 1;
  pageSize = 10;
  totalPages = 1;
  total = 0;

  constructor(
    private evaluationService: EvaluationService,
    private criteriaService: CriteriaService,
    private thesisService: ThesisService,
    private authService: AuthService
  ) {}

  async ngOnInit() {
    await this.loadCriteria();
    await this.loadMyTheses();
  }

  async loadCriteria() {
    try {
      const result = await this.criteriaService.getCriteria(1, 100, true);
      this.criteria = result.criteria || [];
    } catch (err: any) {
      console.error('Error loading criteria:', err);
      this.error = 'Error al cargar criterios';
    }
  }

  async loadMyTheses() {
    try {
      this.loading = true;
      this.error = null;

      // Get evaluator assignments with thesis data
      const userInfo = this.authService.getUserInfo();
      const userId = userInfo?.id || '';
      
      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Get assignments for this evaluator
      const response = await this.evaluationService.getEvaluatorAssignments(
        userId,
        this.currentPage,
        this.pageSize
      );

      this.assignments = response.assignments || [];
      this.theses = this.assignments.map((a: any) => a.thesis).filter((t: any) => t);
      this.total = response.total || 0;
      this.totalPages = response.total_pages || 1;
    } catch (err: any) {
      this.error = err.message || 'Error loading theses';
      console.error('Error:', err);
    } finally {
      this.loading = false;
    }
  }

  async openEvaluationModal(thesis: Thesis) {
    try {
      this.loading = true;
      this.selectedThesis = thesis;
      this.showEvaluationModal = true;

      // Clear existing data
      this.scores.clear();
      this.overallComments = '';
      this.overallScore = null;
      this.currentEvaluationId = null;

      // Find the assignment for this thesis
      const userInfo = this.authService.getUserInfo();
      const evaluatorId = userInfo?.id || '';

      this.selectedAssignment = this.assignments.find(
        (a: any) => a.thesis_id === thesis.id && a.evaluator_id === evaluatorId
      );

      if (!this.selectedAssignment) {
        throw new Error('No se encontró asignación para esta tesis');
      }

      // Try to load existing evaluation
      try {
        const existingEvaluations = await this.evaluationService.getAssignmentEvaluations(this.selectedAssignment.id);
        
        if (existingEvaluations.length > 0) {
          const evaluation = existingEvaluations[0];
          this.currentEvaluationId = evaluation.id;
          this.overallScore = evaluation.overall_score ?? null;
          this.overallComments = evaluation.comments || '';

          // Load responses if available
          if (evaluation.responses && Array.isArray(evaluation.responses)) {
            evaluation.responses.forEach((response: any) => {
              const value = response.score ?? response.boolean_value ?? response.text_value;
              this.scores.set(response.criterion_id, {
                criterion_id: response.criterion_id,
                score: value,
                comments: response.comments || ''
              });
            });
          }

          console.log('Evaluación existente cargada:', evaluation.id);
        }
      } catch (err) {
        // No existing evaluation, that's fine
        console.log('No se encontró evaluación existente');
      }

    } catch (err: any) {
      this.error = err.message || 'Error opening evaluation';
      console.error('Error:', err);
    } finally {
      this.loading = false;
    }
  }

  closeEvaluationModal() {
    this.showEvaluationModal = false;
    this.selectedThesis = null;
    this.selectedAssignment = null;
    this.currentEvaluationId = null;
    this.scores.clear();
    this.overallComments = '';
    this.overallScore = null;
  }

  async openHistoryModal(thesis: Thesis) {
    try {
      this.loading = true;
      this.selectedThesis = thesis;
      this.evaluationHistory = [];

      // Find the assignment for this thesis
      const userInfo = this.authService.getUserInfo();
      const evaluatorId = userInfo?.id || '';

      this.selectedAssignment = this.assignments.find(
        (a: any) => a.thesis_id === thesis.id && a.evaluator_id === evaluatorId
      );

      if (!this.selectedAssignment) {
        throw new Error('No se encontró asignación para esta tesis');
      }

      // Load ALL evaluations for this assignment (history)
      const evaluations = await this.evaluationService.getAssignmentEvaluations(this.selectedAssignment.id);
      
      // Sort by submitted_at descending (most recent first)
      this.evaluationHistory = evaluations
        .filter((e: any) => e.submitted_at) // Only show submitted evaluations
        .sort((a: any, b: any) => {
          const dateA = new Date(a.submitted_at).getTime();
          const dateB = new Date(b.submitted_at).getTime();
          return dateB - dateA; // Most recent first
        });

      this.showHistoryModal = true;
    } catch (err: any) {
      this.error = err.message || 'Error loading evaluation history';
      console.error('Error:', err);
    } finally {
      this.loading = false;
    }
  }

  closeHistoryModal() {
    this.showHistoryModal = false;
    this.evaluationHistory = [];
    this.selectedThesis = null;
    this.selectedAssignment = null;
  }

  getScore(criterionId: string): any {
    return this.scores.get(criterionId)?.score || null;
  }

  getScoreComments(criterionId: string): string {
    return this.scores.get(criterionId)?.comments || '';
  }

  async updateScore(criterion: Criterion, value: any) {
    // Convert to appropriate type based on score_type
    let processedValue = value;
    
    if (criterion.score_type === 'numeric') {
      // Convert string to number for numeric scores
      processedValue = value === '' || value === null ? null : parseFloat(value);
    } else if (criterion.score_type === 'boolean') {
      // Ensure boolean type
      processedValue = Boolean(value);
    }
    // For 'text' type, keep as string

    // Update local scores map
    this.scores.set(criterion.id, {
      criterion_id: criterion.id,
      score: processedValue,
      comments: this.scores.get(criterion.id)?.comments || ''
    });

    console.log('Updated score:', {
      criterion: criterion.name,
      type: criterion.score_type,
      originalValue: value,
      processedValue,
      weight: criterion.weight
    });
  }

  async updateScoreComments(criterionId: string, comments: string) {
    const scoreData = this.scores.get(criterionId);
    if (scoreData) {
      scoreData.comments = comments;
    }
  }

  async submitEvaluation() {
    if (!this.selectedThesis || !this.selectedAssignment) {
      alert('No hay tesis o asignación seleccionada');
      return;
    }

    // Check all criteria have scores
    const missingScores = this.criteria.filter(c => !this.scores.has(c.id));
    if (missingScores.length > 0) {
      alert(`Faltan calificar ${missingScores.length} criterio(s)`);
      return;
    }

    if (!confirm('¿Está seguro de enviar esta evaluación? No podrá modificarla después.')) {
      return;
    }

    try {
      this.loading = true;

      // Prepare responses for each criterion
      const responses = Array.from(this.scores.values()).map(score => {
        const criterion = this.criteria.find(c => c.id === score.criterion_id);
        const response: any = {
          criterion_id: score.criterion_id,
          comments: score.comments || ''
        };

        // Set score based on criterion type
        if (criterion?.score_type === 'numeric') {
          response.score = Number(score.score);
        } else if (criterion?.score_type === 'boolean') {
          response.boolean_value = Boolean(score.score);
        } else if (criterion?.score_type === 'text') {
          response.text_value = String(score.score);
        }

        return response;
      });

      // Always create a new evaluation (historical record)
      // Even if one exists, we create a new one to maintain history
      console.log('Creating new evaluation for submission');
      const evaluation = await this.evaluationService.createEvaluation({
        assignment_id: this.selectedAssignment.id,
        version_id: this.selectedThesis.current_version_id || '',
        responses: responses
      });

      // Submit the new evaluation
      await this.evaluationService.submitEvaluation(evaluation.id, {
        overall_score: this.overallScore || undefined,
        comments: this.overallComments
      });

      alert('Evaluación enviada exitosamente');
      this.closeEvaluationModal();
      await this.loadMyTheses();
    } catch (err: any) {
      this.error = err.message || 'Error al enviar evaluación';
      alert(this.error);
      console.error('Error submitting evaluation:', err);
    } finally {
      this.loading = false;
    }
  }

  calculateOverallScore(): number {
    if (this.scores.size === 0) {
      console.log('No scores available');
      return 0;
    }
    
    let totalWeightedScore = 0;
    let totalWeight = 0;
    const debugInfo: any[] = [];

    this.criteria.forEach(criterion => {
      const scoreData = this.scores.get(criterion.id);
      
      if (scoreData) {
        let normalizedScore: number | null = null;
        
        // Convert score to numeric value based on type
        if (criterion.score_type === 'numeric') {
          normalizedScore = typeof scoreData.score === 'number' ? scoreData.score : parseFloat(scoreData.score as string);
        } else if (criterion.score_type === 'boolean') {
          // Boolean: true = max_score, false = 0
          const maxScore = typeof criterion.max_score === 'number' ? criterion.max_score : parseFloat(criterion.max_score as any) || 100;
          normalizedScore = scoreData.score === true ? maxScore : 0;
        }
        // Text scores are not included in calculation
        
        if (normalizedScore !== null && !isNaN(normalizedScore)) {
          // Ensure weight and maxScore are numbers
          const weight = typeof criterion.weight === 'number' ? criterion.weight : parseFloat(criterion.weight as any) || 1;
          const maxScore = typeof criterion.max_score === 'number' ? criterion.max_score : parseFloat(criterion.max_score as any) || 100;
          
          // Normalize to 0-100 scale
          const normalizedToHundred = (normalizedScore / maxScore) * 100;
          
          totalWeightedScore += normalizedToHundred * weight;
          totalWeight += weight;
          
          debugInfo.push({
            criterion: criterion.name,
            type: criterion.score_type,
            rawScore: scoreData.score,
            normalizedScore,
            maxScore,
            weight,
            normalizedToHundred: parseFloat(normalizedToHundred.toFixed(2)),
            contribution: parseFloat((normalizedToHundred * weight).toFixed(2))
          });
        }
      }
    });

    const finalScore = totalWeight > 0 ? totalWeightedScore / totalWeight : 0;
    
    console.log('Overall Score Calculation:', {
      totalScores: this.scores.size,
      totalCriteria: this.criteria.length,
      totalWeightedScore: parseFloat(totalWeightedScore.toFixed(2)),
      totalWeight: parseFloat(totalWeight.toFixed(2)),
      finalScore: parseFloat(finalScore.toFixed(2)),
      details: debugInfo
    });

    return parseFloat(finalScore.toFixed(2));
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadMyTheses();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadMyTheses();
    }
  }

  formatDate(date: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getScoreTypeLabel(scoreType: string): string {
    const labels: Record<string, string> = {
      numeric: 'Numérico',
      boolean: 'Sí/No',
      text: 'Texto'
    };
    return labels[scoreType] || scoreType;
  }

  getCriterionName(criterionId: string): string {
    const criterion = this.criteria.find(c => c.id === criterionId);
    return criterion?.name || 'Criterio desconocido';
  }
}
