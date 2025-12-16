import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdvisorMeetingService, AdvisorMeetingCreate } from '../services/advisor-meeting.service';
import { ThesisService } from '../services/thesis.service';
import { AuthService } from '../services/auth';
import { AdvisorMeeting, ThesisProgressSummary, Thesis } from '../models/thesis.interface';

@Component({
  selector: 'app-advisor-meetings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './advisor-meetings.html',
  styleUrls: ['./advisor-meetings.css']
})
export class AdvisorMeetingsComponent implements OnInit {
  meetings: AdvisorMeeting[] = [];
  myTheses: Thesis[] = [];
  loading = false;
  loadingTheses = false;
  error: string | null = null;

  showCreateModal = false;
  selectedThesisId = '';
  meetingDate: string = '';
  meetingNotes = '';
  progressPercentage = 0;
  attachmentUrl = '';
  attachments: string[] = [];

  currentPage = 1;
  pageSize = 20;
  total = 0;

  Math = Math;

  constructor(
    private meetingService: AdvisorMeetingService,
    private thesisService: ThesisService,
    private authService: AuthService
  ) {}

  async ngOnInit() {
    await this.loadMyTheses();
    await this.loadMyMeetings();
  }

  async loadMyTheses() {
    try {
      this.loadingTheses = true;
      const userInfo = this.authService.getUserInfo();
      const userId = userInfo?.id || '';

      if (!userId) {
        return;
      }

      // Usar el endpoint combinado que ya incluye tesis como asesor y evaluador
      const result = await this.thesisService.getUserAssignedTheses(userId, 1, 100);
      this.myTheses = result.theses;
      this.loadingTheses = false;
    } catch (err: any) {
      console.error('Error loading assigned theses:', err);
      this.myTheses = [];
      this.loadingTheses = false;
    }
  }

  async loadMyMeetings() {
    try {
      this.loading = true;
      this.error = null;

      const userInfo = this.authService.getUserInfo();
      const advisorId = userInfo?.id || '';

      if (!advisorId) {
        this.error = 'No se pudo obtener el ID del usuario';
        return;
      }

      this.meetingService.getAdvisorMeetings(advisorId, this.currentPage, this.pageSize).subscribe({
        next: (result) => {
          this.meetings = result.meetings;
          this.total = result.total;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading meetings:', err);
          this.error = 'Error al cargar reuniones';
          this.loading = false;
        }
      });
    } catch (err: any) {
      console.error('Error loading meetings:', err);
      this.error = 'Error al cargar reuniones';
      this.loading = false;
    }
  }

  openCreateModal(thesisId?: string) {
    this.selectedThesisId = thesisId || '';
    this.showCreateModal = true;
    this.meetingDate = new Date().toISOString().slice(0, 16);
    this.meetingNotes = '';
    this.progressPercentage = 0;
    this.attachmentUrl = '';
    this.attachments = [];
  }

  closeCreateModal() {
    this.showCreateModal = false;
    this.selectedThesisId = '';
  }

  addAttachment() {
    if (this.attachmentUrl.trim()) {
      this.attachments.push(this.attachmentUrl.trim());
      this.attachmentUrl = '';
    }
  }

  removeAttachment(index: number) {
    this.attachments.splice(index, 1);
  }

  async createMeeting() {
    if (!this.selectedThesisId || !this.meetingNotes.trim()) {
      this.error = 'Por favor complete todos los campos requeridos';
      return;
    }

    const userInfo = this.authService.getUserInfo();
    const advisorId = userInfo?.id || '';

    if (!advisorId) {
      this.error = 'No se pudo obtener el ID del usuario';
      return;
    }

    try {
      this.loading = true;
      this.error = null;

      const meetingData: AdvisorMeetingCreate = {
        thesis_id: this.selectedThesisId,
        advisor_id: advisorId,
        meeting_date: new Date(this.meetingDate).toISOString(),
        notes: this.meetingNotes,
        attachments: this.attachments,
        progress_percentage: this.progressPercentage,
        metadata: {}
      };

      this.meetingService.createMeeting(meetingData).subscribe({
        next: () => {
          this.closeCreateModal();
          this.loadMyMeetings();
        },
        error: (err) => {
          console.error('Error creating meeting:', err);
          this.error = 'Error al crear reunión';
          this.loading = false;
        }
      });
    } catch (err: any) {
      console.error('Error creating meeting:', err);
      this.error = 'Error al crear reunión';
      this.loading = false;
    }
  }

  nextPage() {
    const totalPages = Math.ceil(this.total / this.pageSize);
    if (this.currentPage < totalPages) {
      this.currentPage++;
      this.loadMyMeetings();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadMyMeetings();
    }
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
