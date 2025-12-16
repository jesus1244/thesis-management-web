import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../services/auth';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../components/sidebar/sidebar';
import { UserInfoComponent } from '../components/user-info/user-info';
import { UsersComponent } from '../users/users';
import { RolesComponent } from '../roles/roles';
import { NavbarComponent } from '../components/navbar/navbar';
import { ModulesComponent } from '../modules/modules';
import { ThesesComponent } from '../theses/theses';
import { AdvisorMeetingsComponent } from '../advisor-meetings/advisor-meetings';
import { PrelimReviewsComponent } from '../prelim-reviews/prelim-reviews';
import { CriteriaComponent } from '../criteria/criteria';
import { EvaluatorAssignmentsComponent } from '../evaluator-assignments/evaluator-assignments';
import { EvaluationsComponent } from '../evaluations/evaluations';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule, 
    SidebarComponent, 
    NavbarComponent,
    UsersComponent,
    RolesComponent,
    ModulesComponent,
    ThesesComponent,
    AdvisorMeetingsComponent,
    PrelimReviewsComponent,
    CriteriaComponent,
    EvaluatorAssignmentsComponent,
    EvaluationsComponent
  ],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class HomeComponent implements OnInit {
  selectedModule: string = 'users';
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  ngOnInit(): void {
    // Leer el parámetro 'module' de la URL al iniciar
    this.route.queryParams.subscribe(params => {
      const moduleFromUrl = params['module'];
      if (moduleFromUrl) {
        // Validar acceso y actualizar módulo seleccionado
        if (this.authService.isAdmin() || this.authService.hasModuleAccess(moduleFromUrl)) {
          this.selectedModule = moduleFromUrl;
        } else {
          this.selectedModule = 'no-access';
        }
      } else {
        // Si no hay módulo en URL, usar el primero al que tenga acceso
        this.selectedModule = this.getDefaultModule();
      }
    });
  }

  private getDefaultModule(): string {
    // Determinar el primer módulo al que el usuario tiene acceso
    const modules = ['users', 'roles', 'modules', 'theses', 'advisor-meetings', 'prelim-reviews', 'criteria', 'evaluator-assignments', 'evaluations'];
    for (const module of modules) {
      if (this.authService.isAdmin() || this.authService.hasModuleAccess(module)) {
        return module;
      }
    }
    return 'users'; // fallback
  }

  onModuleSelect(module: string): void {
    // allow only if admin or token resource access includes the module
    if (this.authService.isAdmin() || this.authService.hasModuleAccess(module)) {
      this.selectedModule = module;
    } else {
      this.selectedModule = 'no-access';
    }
  }

  getModuleTitle(module: string): string {
    const titles: { [key: string]: string } = {
      'users': 'Usuarios',
      'roles': 'Roles',
      'modules': 'Módulos',
      'theses': 'Tesis',
      'advisor-meetings': 'Reuniones de Asesoría',
      'prelim-reviews': 'Revisiones Preliminares',
      'criteria': 'Criterios de Evaluación',
      'evaluator-assignments': 'Asignaciones de Evaluadores',
      'evaluations': 'Evaluaciones',
      'dashboard': 'Dashboard',
      'no-access': 'Acceso Denegado',
      'reports': 'Reportes'
    };
    return titles[module] || module;
  }
}