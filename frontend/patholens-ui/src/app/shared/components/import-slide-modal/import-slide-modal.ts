import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, HostListener, inject, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PatientService } from '../../../core/services/patient.service';
import { SlideService, StorageMode } from '../../../core/services/slide.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { PatientDTO } from '../../../core/models/patient.models';

type ImportTab = 'path' | 'upload';

@Component({
  imports: [FormsModule],
  selector: 'app-import-slide-modal',
  styleUrl: './import-slide-modal.css',
  templateUrl: './import-slide-modal.html',
})
export class ImportSlideModal implements OnInit {
  private patientApi = inject(PatientService);
  private slideApi = inject(SlideService);
  private workspace = inject(WorkspaceStateService);

  readonly closed = output<void>();

  readonly supportedFormats = [
    '.svs', '.ndpi', '.scn', '.mrxs', '.vms', '.vmu', '.bif', '.svslide', '.tif', '.tiff',
  ];
  readonly acceptAttr = this.supportedFormats.join(',');

  activeTab = signal<ImportTab>('path');
  patients = signal<PatientDTO[]>([]);
  loadingPatients = signal(false);

  selectedPatientId = signal('');
  filePath = signal('');
  storageMode = signal<StorageMode>('copy');

  selectedFile = signal<File | null>(null);
  isDragging = signal(false);

  submitting = signal(false);
  errorMessage = signal('');

  readonly canSubmit = computed(() => {
    if (this.submitting() || !this.selectedPatientId()) return false;
    return this.activeTab() === 'path'
      ? this.filePath().trim().length > 0
      : this.selectedFile() !== null;
  });

  ngOnInit(): void {
    const active = this.workspace.activePatient();
    if (active) {
      this.selectedPatientId.set(String(active.id));
    }

    this.loadingPatients.set(true);
    this.patientApi.getAll().subscribe({
      next: (list) => {
        const rows = Array.isArray(list) ? list : [];
        this.patients.set(rows);
        if (!this.selectedPatientId() && rows.length > 0) {
          this.selectedPatientId.set(String(rows[0].id));
        }
        this.loadingPatients.set(false);
      },
      error: () => {
        this.loadingPatients.set(false);
        this.errorMessage.set('Could not load patient list for linking.');
      },
    });
  }

  switchTab(tab: ImportTab): void {
    if (this.submitting()) return;
    this.activeTab.set(tab);
    this.errorMessage.set('');
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file) {
      this.applyFile(file);
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(): void {
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.applyFile(file);
    }
  }

  clearFile(): void {
    this.selectedFile.set(null);
    this.errorMessage.set('');
  }

  onSubmit(): void {
    if (!this.canSubmit()) return;

    this.submitting.set(true);
    this.errorMessage.set('');

    const patientId = this.selectedPatientId();
    const request$ =
      this.activeTab() === 'path'
        ? this.slideApi.importLocalPath(patientId, {
          sourceFilePath: this.filePath().trim(),
          copyToStorage: this.storageMode() === 'copy',
        })
        : this.slideApi.uploadSlide(patientId, this.selectedFile()!);

    request$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.workspace.notifySlidesChanged();
        this.closed.emit();
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.errorMessage.set(this.formatError(err));
      },
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  onBackdropClick(): void {
    if (!this.submitting()) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.submitting()) {
      this.closed.emit();
    }
  }

  private applyFile(file: File): void {
    const lower = file.name.toLowerCase();
    const supported = this.supportedFormats.some((ext) => lower.endsWith(ext));
    if (!supported) {
      this.selectedFile.set(null);
      this.errorMessage.set(`Unsupported format. Pick one of: ${this.supportedFormats.join(', ')}`);
      return;
    }
    this.errorMessage.set('');
    this.selectedFile.set(file);
  }

  private formatError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return 'Cannot reach API at https://localhost:44363.';
      if (err.status === 404) {
        const patientId = this.selectedPatientId();
        const route =
          this.activeTab() === 'path'
            ? `/api/patients/${patientId}/slides/import`
            : `/api/patients/${patientId}/slides/upload`;
        return `Endpoint ${route} returned 404. Match it to your SlidesController route in slide-api.service.ts.`;
      }
      return err.error?.message || `Import failed (${err.status}).`;
    }
    return 'Import failed.';
  }
}
