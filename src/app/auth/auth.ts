import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth';
import { environment } from '../../environment/environment';
import { take } from 'rxjs/operators';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.html',
  styleUrls: ['./auth.css']
})
export class AuthComponent implements OnInit {
  output: string = '';
  private apiUrl = `${environment.apiUrl}/api/auth`;
  private callbackProcessed = false;

  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

  ngOnInit(): void {
    if (typeof window === 'undefined') return;
    
    // Si el usuario ya está autenticado, redirigir a home o returnUrl
    if (this.authService.isAuthenticated()) {
      const returnUrl = localStorage.getItem('returnUrl') || '/home';
      localStorage.removeItem('returnUrl');
      this.router.navigateByUrl(returnUrl, { replaceUrl: true });
      return;
    }
    
    // Only process the first emission of queryParams to avoid duplicate callbacks
    this.route.queryParams.pipe(take(1)).subscribe(params => {
      if (params['code'] && params['state']) {
        if (this.callbackProcessed) {
          console.log('Callback already processed - ignoring duplicate');
          return;
        }
        this.callbackProcessed = true;
        this.handleCallback(params['code'], params['state']);
      }
    });
  }

  async login(): Promise<void> {
    try {
      // Enviamos un username por defecto ya que Keycloak maneja la autenticación
      const defaultUsername = 'user';
      
      this.http.get<any>(
        `${this.apiUrl}/login?username=${encodeURIComponent(defaultUsername)}`
      ).subscribe({
        next: (response) => {
          console.log('Respuesta del backend:', response);

          if (response.auth_url) {
            window.location.href = response.auth_url;
          } else {
            this.output = 'No se recibió auth_url del backend';
          }
        },
        error: (error) => {
          console.error('Error en login:', error);
          this.output = 'Error al iniciar sesión.';
        }
      });
    } catch (error) {
      console.error('Error en login:', error);
      this.output = 'Error al iniciar sesión.';
    }
  }

  async home(): Promise<void> {
    this.router.navigate(['/home'], {
      queryParams: {},
      replaceUrl: true
    });
  }

  private handleCallback(code: string, state: string): void {
    console.log('Ejecutando callback con:', { code, state });
 
    this.http.get<any>(
      `${this.apiUrl}/callback?code=${code}&state=${state}`
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend /callback:', response);

        if (response.access_token) {
        this.authService.saveTokens({ access_token: response.access_token, refresh_token: response.refresh_token });
        
        // Guardar el id_token para el logout
        if (response.id_token) {
          localStorage.setItem('id_token', response.id_token);
        }
      }

      if (response.claims) {
        const user = {
          id: response.claims.db_user_id || response.db_user?.id,
          name: response.claims.name || 'Usuario',
          email: response.claims.email || 'email@example.com',
          username: response.claims.preferred_username || 'username'
        };
        this.authService.setUser(user);
        // persist raw claims so the app can consult resource_access immediately
        this.authService.setClaims(response.claims);
      }
      
      // Redirigir a la URL guardada o a home por defecto
      const returnUrl = localStorage.getItem('returnUrl') || '/home';
      localStorage.removeItem('returnUrl');
      
      // Usar navigateByUrl para preservar query params en returnUrl
      this.router.navigateByUrl(returnUrl, {
        replaceUrl: true
      });
      },
      error: (error) => {
        console.error('❌ Error al procesar el callback:', error);
        this.output = 'Error al procesar el callback.';

        this.router.navigate([], {
          queryParams: {},
          replaceUrl: true
        });
      }
    });
  }
}