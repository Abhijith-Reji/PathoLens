import { Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  styleUrl: './confirm-dialog.css',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly message = input.required<string>();
  readonly note = input('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly destructive = input(true);
  readonly busy = input(false);
  readonly errorMessage = input('');

  readonly confirm = output<void>();
  readonly cancel = output<void>();

  onBackdropClick(): void {
    if (!this.busy()) {
      this.cancel.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.busy()) {
      this.cancel.emit();
    }
  }
}
