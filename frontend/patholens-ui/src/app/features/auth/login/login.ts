import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Icon } from '../../../shared/components/icons';
import { BrandWordmark } from '../../../shared/components/brand-wordmark';

@Component({
  imports: [FormsModule, Icon, BrandWordmark],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class LoginComponent implements OnInit {

  private auth = inject(AuthService);
  private router = inject(Router);

  username = '';
  password = '';
  showPassword = signal(false);
  loading = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    if ((this.auth.isAuthenticated())) {
      this.router.navigate(['/cases']);
    }
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit(): void {
    if (!this.username.trim() || !this.password) {
      this.errorMessage.set('Enter both username and password');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.auth.login({ username: this.username.trim(), password: this.password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/cases']);
      },

      error: (err: unknown) => {
        this.loading.set(false);

        if (err instanceof HttpErrorResponse) {
          this.errorMessage.set(
            err.status == 401 ? 'Invalid username or password.'
              : err.status === 0
                ? 'Cannot reach API. Check PathoLens is running and the localhost SSL certificate is trusted.'
                : `Sign in failed (${err.status}).`
          );
        } else if (err instanceof Error) {
          this.errorMessage.set(err.message);
        } else {
          this.errorMessage.set('Sign in failed.');
        }
      },
    });
  }
}
