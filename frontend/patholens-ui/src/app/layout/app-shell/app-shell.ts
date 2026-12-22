import { Component, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../../shared/components/icons';
import { BrandWordmark } from '../../shared/components/brand-wordmark';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { ImportSlideModal } from '../../shared/components/import-slide-modal/import-slide-modal';
import { ExportCaseModal } from '../../shared/components/export-case-modal/export-case-modal';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Icon,
    BrandWordmark,
    ImportSlideModal,
    ExportCaseModal
  ],
  selector: 'app-shell',
  styleUrl: './app-shell.css',
  templateUrl: './app-shell.html',
})
export class AppShellComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly workspace = inject(WorkspaceStateService);
  
  @ViewChild('userMenuWrap') userMenuWrap?: ElementRef<HTMLElement>;


  userMenuOpen = signal(false);
  userName = this.auth.getCurrentUser()?.displayName ?? 'PathoLens workspace';

  toggleUserMenu(): void {
    this.userMenuOpen.update((v) => !v);
  }

  logout(): void {
    this.userMenuOpen.set(false);
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (
      this.userMenuOpen() &&
      this.userMenuWrap &&
      !this.userMenuWrap.nativeElement.contains(event.target as Node)
    ) {
      this.userMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.userMenuOpen.set(false);
  }
}
