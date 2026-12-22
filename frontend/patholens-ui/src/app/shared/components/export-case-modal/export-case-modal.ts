import { Component, HostListener, computed, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { PatientService } from '../../../core/services/patient.service';

@Component({
  selector: 'app-export-case-modal',
  templateUrl: './export-case-modal.html',
  styleUrl: './export-case-modal.css',
})
export class ExportCaseModal {
  private patientApi = inject(PatientService);
  private workspace = inject(WorkspaceStateService);

  readonly closed = output<void>();

  readonly patient = this.workspace.activePatient;

  includePatient = signal(true);
  includeSlides = signal(true);
  includeAnnotations = signal(true);

  exporting = signal(false);
  errorMessage = signal('');

  readonly canExport = computed(() => {
    return (
      !this.exporting() &&
      this.patient() !== null &&
      (this.includePatient() || this.includeSlides() || this.includeAnnotations())
    );
  });

  async downloadExport(): Promise<void> {
    const active = this.patient();
    if (!active || !this.canExport()) return;

    this.exporting.set(true);
    this.errorMessage.set('');

    try {
      const payload: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        mrn: active.mrn,
      };

      if (this.includePatient()) {
        const { slides: _ignored, ...patientMeta } = active;
        payload['patient'] = patientMeta;
      }

      if (this.includeSlides()) {
        const slides = await firstValueFrom(this.patientApi.getSlides(active.id));
        payload['slides'] = Array.isArray(slides) ? slides : [];
      }

      if (this.includeAnnotations()) {
        // Populated once the Viewer ROI annotation layer is wired in Step 5
        payload['annotations'] = [];
      }

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${active.mrn || 'case'}-export.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);

      this.exporting.set(false);
      this.closed.emit();
    } catch {
      this.exporting.set(false);
      this.errorMessage.set('Could not fetch linked slides for export. Uncheck Slide information or retry.');
    }
  }

  onBackdropClick(): void {
    if (!this.exporting()) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.exporting()) {
      this.closed.emit();
    }
  }
}