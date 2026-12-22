import { Routes } from '@angular/router';
import { AppShellComponent } from './layout/app-shell/app-shell';
import { LoginComponent } from './features/auth/login/login';
import { authGuard } from './core/auth/auth.guard';
import { CasesPageComponent } from './features/cases/cases-page/cases-page';
import { SlideViewerPage } from './features/viewer/components/slide-viewer-page/slide-viewer-page';

export const routes: Routes = [
    { path: 'login', component: LoginComponent },
    {
        path: '',
        component: AppShellComponent,
        canActivate: [authGuard],
        children: [
            { path: 'cases', component: CasesPageComponent },
            { path: 'viewer', component: SlideViewerPage },
            { path: 'viewer/:slideId', component: SlideViewerPage },
            { path: '', redirectTo: 'cases', pathMatch: 'full' },
        ],
    },
    { path: '**', redirectTo: 'cases' }
];
