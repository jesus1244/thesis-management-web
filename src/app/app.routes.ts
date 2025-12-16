import { Routes } from '@angular/router';
import { AuthComponent } from './auth/auth';
import { HomeComponent } from './home/home';
import { authGuard } from './guards/auth.guard';
import { UserInfoComponent } from './components/user-info/user-info';
import { ModulesComponent } from './modules/modules';
import { AssignModulesComponent } from './roles/assign-modules';
import { RolesComponent } from './roles/roles';
import { UsersComponent } from './users/users';
import { ThesesComponent } from './theses/theses';
import { PrelimReviewsComponent } from './prelim-reviews/prelim-reviews';
import { CriteriaComponent } from './criteria/criteria';
import { EvaluatorAssignmentsComponent } from './evaluator-assignments/evaluator-assignments';
import { EvaluationsComponent } from './evaluations/evaluations';
import { AdvisorMeetingsComponent } from './advisor-meetings/advisor-meetings';

export const routes: Routes = [
  { path: '', component: AuthComponent },
  { path: 'home', component: HomeComponent, canActivate: [authGuard] },
  { path: 'perfil', component: UserInfoComponent, canActivate: [authGuard] },
  { path: 'roles', component: RolesComponent, canActivate: [authGuard] },
  { path: 'roles/assign-modules', component: AssignModulesComponent, canActivate: [authGuard] },
  { path: 'users', component: UsersComponent, canActivate: [authGuard] },
  { path: 'modules', component: ModulesComponent, canActivate: [authGuard] },
  { path: 'theses', component: ThesesComponent, canActivate: [authGuard] },
  { path: 'prelim-reviews', component: PrelimReviewsComponent, canActivate: [authGuard] },
  { path: 'criteria', component: CriteriaComponent, canActivate: [authGuard] },
  { path: 'evaluator-assignments', component: EvaluatorAssignmentsComponent, canActivate: [authGuard] },
  { path: 'evaluations', component: EvaluationsComponent, canActivate: [authGuard] },
  { path: 'advisor-meetings', component: AdvisorMeetingsComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];