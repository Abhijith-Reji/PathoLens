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
    uploadSlide: '/api/slides/upload',
  },
  invertTileLevels: false,
} as const;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
};
