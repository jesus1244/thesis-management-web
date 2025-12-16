import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  // En SSR, permitir acceso (el cliente validará después)
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  // Solo validar token en el navegador
  const token = localStorage.getItem('access_token');

  if (!token) {
    // Guardar la URL completa (path + query params) para volver después del login
    // state.url incluye tanto la ruta como los query params: /home?module=theses
    localStorage.setItem('returnUrl', state.url);
    
    // Redirige al login
    router.navigate(['/']);
    return false;
  }

  return true;
};
