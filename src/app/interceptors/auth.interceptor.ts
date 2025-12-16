// src/app/interceptors/auth.interceptor.fn.ts
import { inject } from '@angular/core';
import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpEvent,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError, switchMap, catchError, of } from 'rxjs';
import { AuthService } from '../services/auth';
import { Router } from '@angular/router';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.getAccessToken();
  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  // next(authReq) devuelve Observable<HttpEvent>
  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        const refreshToken = auth.getRefreshToken();
        if (!refreshToken) {
          auth.logout();
          router.navigate(['/']);
          return throwError(() => err);
        }

        // Intentar refresh — auth.refreshToken debe retornar Observable<{ access_token, refresh_token }>
        return auth.refreshToken(refreshToken).pipe(
          switchMap((tokens: any) => {
            auth.saveTokens(tokens);
            // reintentar la petición original con nuevo token
            const newReq = req.clone({
              setHeaders: { Authorization: `Bearer ${tokens.access_token}` }
            });
            return next(newReq);
          }),
          catchError((refreshErr) => {
            // si falla el refresh, logout y redirigir al login
            auth.logout();
            router.navigate(['/']);
            return throwError(() => refreshErr);
          })
        );
      }
      return throwError(() => err);
    })
  );
};
