import { Component, EventEmitter, Output, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth';
import { NavigationService } from '../../services/navigation.service';

interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  route?: string;
  roles?: string[]; 
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.css']
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Output() moduleSelected = new EventEmitter<string>();

  selectedItem: string = 'users';

  menuItems: MenuItem[] = [
    { id: 'users', label: 'Usuarios', route: '/users', roles: ['admin'] },
    { id: 'roles', label: 'Roles', route: '/roles', roles: ['admin'] },
    { id: 'modules', label: 'Módulos', route: '/modules', roles: ['admin'] },
    { id: 'theses', label: 'Mis Tesis', route: '/theses', roles: ['admin', 'coordinator', 'student', 'advisor', 'evaluator'] },
    { id: 'advisor-meetings', label: 'Reuniones de Asesoría', route: '/advisor-meetings', roles: ['admin', 'advisor', 'student'] },
    { id: 'prelim-reviews', label: 'Revisiones Preliminares', route: '/prelim-reviews', roles: ['admin', 'coordinator'] },
    { id: 'criteria', label: 'Criterios de Evaluación', route: '/criteria', roles: ['admin', 'coordinator'] },
    { id: 'evaluator-assignments', label: 'Asignar Evaluadores', route: '/evaluator-assignments', roles: ['admin', 'coordinator'] },
    { id: 'evaluations', label: 'Evaluaciones', route: '/evaluations', roles: ['admin', 'evaluator', 'coordinator'] }
  ];

  constructor(
    private authService: AuthService,
    private router: Router,
    private navigation: NavigationService,
    private route: ActivatedRoute
  ) {}

  private querySub: any;

  ngOnInit(): void {
    // initialize from current URL
    const moduleFromUrl = this.route.snapshot.queryParamMap.get('module');
    if (moduleFromUrl) {
      // only set and emit if user has access to this module
      if (this.authService.isAdmin() || this.authService.hasModuleAccess(moduleFromUrl)) {
        this.selectedItem = moduleFromUrl;
        this.moduleSelected.emit(this.selectedItem);
      } else {
        // if no access, keep default selectedItem but do not emit unauthorized modules
        console.warn('User does not have access to module from URL:', moduleFromUrl);
      }
    }

    // subscribe to future query param changes (e.g. browser back/forward)
    this.querySub = this.route.queryParamMap.subscribe(params => {
      const m = params.get('module');
      if (m && m !== this.selectedItem) {
        // only reflect and emit if allowed
        if (this.authService.isAdmin() || this.authService.hasModuleAccess(m)) {
          this.selectedItem = m;
          this.moduleSelected.emit(m);
        } else {
          console.warn('Blocked module change from URL to', m);
        }
      }
    });
  }

  get visibleMenuItems(): MenuItem[] {
    if (this.authService.isAdmin()) {
      return this.menuItems; // Admin ve todo
    }

    // Filtrar basado en hasModuleAccess que verifica resource_access
    return this.menuItems.filter(item => {
      return this.authService.hasModuleAccess(item.id);
    });
  }



  ngOnDestroy(): void {
    if (this.querySub && typeof this.querySub.unsubscribe === 'function') {
      this.querySub.unsubscribe();
    }
  }

  selectItem(item: MenuItem): void {
    this.selectedItem = item.id;
    this.moduleSelected.emit(item.id);
    // do not perform full navigation; update URL query param so module is reflected
    try {
      this.router.navigate([], { queryParams: { module: item.id }, queryParamsHandling: 'merge' });
    } catch (e) {
      // ignore navigation errors
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  getUserInitials(): string {
    const user = this.authService.getUser();
    const name = user?.name || user?.email || 'Usuario';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  getUserName(): string {
    const user = this.authService.getUser();
    const name = user?.name || user?.email || 'Usuario';
    // Limitar a 20 caracteres
    return name.length > 20 ? name.substring(0, 20) + '...' : name;
  }

  getUserRole(): string {
    const claims = this.authService.getClaims();
    const realmRoles = claims?.realm_access?.roles || [];
    
    if (realmRoles.includes('role.admin') || realmRoles.includes('admin')) {
      return 'Administrador';
    }
    if (realmRoles.includes('role.coordinator') || realmRoles.includes('coordinator')) {
      return 'Coordinador';
    }
    if (realmRoles.includes('role.evaluator') || realmRoles.includes('evaluator')) {
      return 'Evaluador';
    }
    if (realmRoles.includes('role.advisor') || realmRoles.includes('advisor')) {
      return 'Asesor';
    }
    if (realmRoles.includes('role.student') || realmRoles.includes('student')) {
      return 'Estudiante';
    }
    
    return 'Usuario';
  }
}