import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from '../auth/auth.interceptor';
export const API_CONFIG = {
  baseUrl: 'https://localhost:44363',
  endpoints: {
    login: '/api/auth/login',
    patients: '/api/patients',
    slides: '/api/slides',
  },
  // Flip to true only if GetTile returns 404/wrong scale (0 = full-res OpenSlide order)
  invertTileLevels: false,

  // Flip to true when you remove [AllowAnonymous] from SlidesController.GetTile
  loadTilesWithAuthHeader: true,
} as const;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
};
