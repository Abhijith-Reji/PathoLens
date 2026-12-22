import { Component, effect, HostListener, input, output, signal } from '@angular/core';
import { Gender, PatientDTO, SavePatientRequest } from '../../../core/models/patient.models';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule],
  selector: 'app-patient-form-modal',
  styleUrl: './patient-form-modal.css',
  templateUrl: './patient-form-modal.html',
})
export class PatientFormModal {
  readonly patient = input<PatientDTO | null>(null);
  readonly saving = input(false);
  readonly apiError = input('');

  readonly save = output<SavePatientRequest>();
  readonly cancel = output<void>();

  readonly genderOptions: Gender[] = ['Female', 'Male', 'Other'];

  mrn = signal('');
  fullName = signal('');
  dateOfBirth = signal('');
  gender = signal<Gender>('Female');
  validationError = signal('');

  constructor() {
    effect(() => {
      const p = this.patient();
      this.validationError.set('');

      if (p) {
        this.mrn.set(p.mrn ?? '');
        this.fullName.set(p.fullName ?? '');
        // Slice ISO DateTime (e.g. 1975-09-02T00:00:00) for <input type="date">
        this.dateOfBirth.set(p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '');
        this.gender.set(p.gender ?? 'Female');
      } else {
        this.mrn.set('');
        this.fullName.set('');
        this.dateOfBirth.set('');
        this.gender.set('Female');
      }
    });
  }

  onSubmit(): void {
    const mrn = this.mrn().trim();
    const fullName = this.fullName().trim();
    const dateOfBirth = this.dateOfBirth().trim();

    if (!mrn || !fullName || !dateOfBirth) {
      this.validationError.set('MRN, full name, and date of birth are required.');
      return;
    }

    this.validationError.set('');
    this.save.emit({
      mrn,
      fullName,
      dateOfBirth,
      gender: this.gender(),
    });
  }

  onBackdropClick(): void {
    if (!this.saving()) {
      this.cancel.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.saving()) {
      this.cancel.emit();
    }
  }
}
