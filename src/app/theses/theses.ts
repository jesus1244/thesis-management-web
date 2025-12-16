import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThesisService } from '../services/thesis.service';
import { AuthService } from '../services/auth';
import { UserService, User } from '../services/user.service';
import { Thesis, ThesisVersion } from '../models/thesis.interface';

@Component({
  selector: 'app-theses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './theses.html',
  styleUrls: ['./theses.css']
})
export class ThesesComponent implements OnInit {
    Math = Math;

    theses: Thesis[] = [];
    total: number = 0;
    page: number = 1;
    pageSize: number = 10;
    loading: boolean = false;
    isAdmin: boolean = false;
    currentUserId: string = '';
    showAllTheses: boolean = false; // Admin toggle to show all theses or just their own

    // Create thesis modal
    createModalOpen: boolean = false;
    newThesisTitle: string = '';
    selectedMethodologicalAdvisorId: string = '';
    selectedDisciplinaryAdvisorId: string = '';
    methodologicalAdvisors: User[] = [];
    disciplinaryAdvisors: User[] = [];
    advisors: User[] = [];
    methodologicalAdvisorSearchTerm: string = '';
    disciplinaryAdvisorSearchTerm: string = '';
    advisorSearchTerm: string = '';
    searchingMethodologicalAdvisors: boolean = false;
    searchingDisciplinaryAdvisors: boolean = false;
    searchingAdvisors: boolean = false;
    showAdvisorWorkload: boolean = true;
    autoAssignMode: boolean = true; // Por defecto asignación automática para ambos

    // Upload version modal
    uploadModalOpen: boolean = false;
    selectedThesisId: string = '';
    versionTitle: string = '';
    versionAbstract: string = '';
    versionDocumentUrl: string = '';

    // View versions modal
    versionsModalOpen: boolean = false;
    versions: ThesisVersion[] = [];

    // Filter
    statusFilter: string = '';

    constructor(
        private thesisService: ThesisService,
        private authService: AuthService,
        private userService: UserService
    ) {}

    ngOnInit(): void {
        this.isAdmin = this.authService.isAdmin();
        this.currentUserId = this.authService.getUserId() || '';
        
        if (!this.currentUserId) {
            console.error('No user ID found - cannot load theses');
            alert('Error: No se pudo obtener el ID del usuario');
            return;
        }
        
        this.loadTheses();
    }

    async loadTheses(): Promise<void> {
        this.loading = true;
        try {
        let result;
        if (this.isAdmin && this.showAllTheses) {
            // Admin viewing ALL theses in the system
            result = await this.thesisService.getAllTheses(this.page, this.pageSize, this.statusFilter || undefined);
        } else {
            // Student or admin viewing their own theses
            result = await this.thesisService.getStudentTheses(this.currentUserId, this.page, this.pageSize);
        }
        
        this.theses = result.theses;
        this.total = result.total;
        } catch (error) {
        console.error('Error loading theses:', error);
        alert('Error al cargar tesis');
        } finally {
        this.loading = false;
        }
    }

    openCreateModal(): void {
        this.createModalOpen = true;
        this.newThesisTitle = '';
        this.selectedMethodologicalAdvisorId = '';
        this.selectedDisciplinaryAdvisorId = '';
        this.methodologicalAdvisorSearchTerm = '';
        this.disciplinaryAdvisorSearchTerm = '';
        this.advisorSearchTerm = '';
        this.autoAssignMode = true;
        this.loadAdvisorsWithWorkload();
    }

    async loadAdvisorsWithWorkload(): Promise<void> {
        try {
            this.searchingAdvisors = true;
            this.advisors = await this.userService.getAdvisorsWorkload();
            this.methodologicalAdvisors = [...this.advisors];
            this.disciplinaryAdvisors = [...this.advisors];
        } catch (error) {
            console.error('Error loading advisors:', error);
        } finally {
            this.searchingAdvisors = false;
        }
    }

    async loadAdvisors(search?: string): Promise<void> {
        try {
            this.searchingAdvisors = true;
            if (this.showAdvisorWorkload && !search) {
                this.advisors = await this.userService.getAdvisorsWorkload();
            } else {
                this.advisors = await this.userService.getAdvisors(search);
            }
        } catch (error) {
            console.error('Error loading advisors:', error);
        } finally {
            this.searchingAdvisors = false;
        }
    }

    async onMethodologicalAdvisorSearch(): Promise<void> {
        if (this.methodologicalAdvisorSearchTerm.length < 2) {
            this.methodologicalAdvisors = [];
            return;
        }
        
        try {
            this.searchingMethodologicalAdvisors = true;
            this.methodologicalAdvisors = await this.userService.getAdvisors(this.methodologicalAdvisorSearchTerm);
        } catch (error) {
            console.error('Error searching methodological advisors:', error);
        } finally {
            this.searchingMethodologicalAdvisors = false;
        }
    }

    async onDisciplinaryAdvisorSearch(): Promise<void> {
        if (this.disciplinaryAdvisorSearchTerm.length < 2) {
            this.disciplinaryAdvisors = [];
            return;
        }
        
        try {
            this.searchingDisciplinaryAdvisors = true;
            this.disciplinaryAdvisors = await this.userService.getAdvisors(this.disciplinaryAdvisorSearchTerm);
        } catch (error) {
            console.error('Error searching disciplinary advisors:', error);
        } finally {
            this.searchingDisciplinaryAdvisors = false;
        }
    }

    async onAdvisorSearch(): Promise<void> {
        await this.loadAdvisors(this.advisorSearchTerm);
    }

    toggleAssignMode(): void {
        this.autoAssignMode = !this.autoAssignMode;
        if (!this.autoAssignMode) {
            this.selectedMethodologicalAdvisorId = '';
            this.selectedDisciplinaryAdvisorId = '';
        }
    }

    closeCreateModal(): void {
        this.createModalOpen = false;
    }

    async createThesis(): Promise<void> {
        if (!this.newThesisTitle.trim()) {
            alert('Por favor ingresa un título para la tesis');
            return;
        }

        this.loading = true;
        try {
            let methodologicalAdvisorId = this.selectedMethodologicalAdvisorId;
            let disciplinaryAdvisorId = this.selectedDisciplinaryAdvisorId;
            
            // Si está en modo automático, obtener asesores con menos carga
            if (this.autoAssignMode) {
                const leastLoadedAdvisor = await this.userService.getLeastLoadedAdvisor();
                methodologicalAdvisorId = leastLoadedAdvisor.id;
                // Por defecto usar el mismo para ambos si no se especifica
                // En producción, podrías querer asignar dos diferentes
                disciplinaryAdvisorId = leastLoadedAdvisor.id;
                console.log(`Asignados automáticamente a: ${leastLoadedAdvisor.full_name} (${leastLoadedAdvisor.active_theses_count} tesis activas)`);
            } else {
                // En modo manual, verificar que al menos se seleccione un asesor
                if (!methodologicalAdvisorId && !disciplinaryAdvisorId) {
                    alert('Por favor selecciona al menos un asesor');
                    return;
                }
            }

            await this.thesisService.createThesis(
                this.currentUserId,
                this.newThesisTitle,
                methodologicalAdvisorId || disciplinaryAdvisorId || '', // Backward compatibility
                methodologicalAdvisorId,
                disciplinaryAdvisorId
            );
            this.closeCreateModal();
            await this.loadTheses();
        } catch (error) {
            console.error('Error creating thesis:', error);
            alert('Error al crear la tesis');
        } finally {
            this.loading = false;
        }
    }

    openUploadModal(thesisId: string): void {
        this.selectedThesisId = thesisId;
        this.uploadModalOpen = true;
        this.versionTitle = '';
        this.versionAbstract = '';
        this.versionDocumentUrl = '';
    }

    closeUploadModal(): void {
        this.uploadModalOpen = false;
    }

    async uploadVersion(): Promise<void> {
        if (!this.versionTitle.trim() || !this.versionAbstract.trim() || !this.versionDocumentUrl.trim()) {
        alert('Todos los campos son requeridos');
        return;
        }

        try {
        await this.thesisService.createVersion(this.selectedThesisId, {
            title: this.versionTitle,
            abstract: this.versionAbstract,
            document_url: this.versionDocumentUrl
        });
        
        this.closeUploadModal();
        await this.loadTheses();
        alert('Versión subida exitosamente');
        } catch (error) {
        console.error('Error uploading version:', error);
        alert('Error al subir versión');
        }
    }

    async openVersionsModal(thesisId: string): Promise<void> {
        try {
        this.versions = await this.thesisService.getVersions(thesisId);
        this.versionsModalOpen = true;
        } catch (error) {
        console.error('Error loading versions:', error);
        alert('Error al cargar versiones');
        }
    }

    closeVersionsModal(): void {
        this.versionsModalOpen = false;
    }

    async changeStatus(thesisId: string, newStatus: string): Promise<void> {
        try {
        await this.thesisService.updateStatus(thesisId, newStatus);
        await this.loadTheses();
        } catch (error) {
        console.error('Error changing status:', error);
        alert('Error al cambiar estado');
        }
    }

    getStatusBadgeClass(status: string): string {
        const statusClasses: { [key: string]: string } = {
        'draft': 'badge-draft',
        'pending_prelim_review': 'badge-pending',
        'prelim_rejected': 'badge-rejected',
        'pending_evaluation': 'badge-pending',
        'in_evaluation': 'badge-in-progress',
        'approved': 'badge-approved',
        'rejected': 'badge-rejected',
        'archived': 'badge-archived'
        };
        return statusClasses[status] || 'badge-default';
    }

    getStatusLabel(status: string): string {
        const labels: { [key: string]: string } = {
        'draft': 'Borrador',
        'pending_prelim_review': 'Revisión Preliminar Pendiente',
        'prelim_rejected': 'Rechazada (Preliminar)',
        'pending_evaluation': 'Evaluación Pendiente',
        'in_evaluation': 'En Evaluación',
        'approved': 'Aprobada',
        'rejected': 'Rechazada',
        'archived': 'Archivada'
        };
        return labels[status] || status;
    }

    nextPage(): void {
        if (this.page * this.pageSize < this.total) {
        this.page++;
        this.loadTheses();
        }
    }

    prevPage(): void {
        if (this.page > 1) {
        this.page--;
        this.loadTheses();
        }
    }
}
