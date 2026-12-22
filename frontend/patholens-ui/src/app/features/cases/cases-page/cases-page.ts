import { Component, computed, effect, ElementRef, HostListener, inject, OnInit, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PatientService as PatientService } from '../../../core/services/patient.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { Router } from '@angular/router';
import { Gender, PatientDTO, SavePatientRequest } from '../../../core/models/patient.models';
import { SlideDTO } from '../../../core/models/slide.models';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientFormModal } from '../patient-form-modal/patient-form-modal';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { SlideThumbnail } from '../../../shared/components/slide-thumbnail/slide-thumbnail';

@Component({
  imports: [FormsModule, PatientFormModal, ConfirmDialog, SlideThumbnail],
  selector: 'app-cases-page',
  styleUrl: './cases-page.css',
  templateUrl: './cases-page.html',
})
export class CasesPageComponent implements OnInit {
  private patientService = inject(PatientService);
  private workspace = inject(WorkspaceStateService);
  private router = inject(Router);

  @ViewChild('filterWrap') filterWrap?: ElementRef<HTMLElement>;

  patients = signal<PatientDTO[]>([]);
  slidesByPatient = signal<Record<string, SlideDTO[]>>({});
  loadingSlidesFor = signal<string | null>(null);

  loading = signal(false);
  errorMessage = signal('');

  searchQuery = signal('');
  genderFilter = signal<'All' | Gender>('All');
  filtersOpen = signal(false);
  expandedPatientId = signal<string | null>(null);

  patientFormOpen = signal(false);
  editingPatient = signal<PatientDTO | null>(null);
  deletingPatient = signal<PatientDTO | null>(null);

  savingPatient = signal(false);
  patientFormError = signal('');
  deletingInProgress = signal(false);
  deleteError = signal('');

  readonly genderOptions: ('All' | Gender)[] = ['All', 'Female', 'Male', 'Other'];

  readonly filteredPatients = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const gender = this.genderFilter();

    return this.patients().filter((p) => {
      const matchesGender = gender === 'All' || p.gender === gender;
      const matchesQuery =
        !q ||
        p.mrn?.toLowerCase().includes(q) ||
        p.fullName?.toLowerCase().includes(q);
      return matchesGender && matchesQuery;
    });
  });

  readonly totalSlides = computed(() =>
    this.patients().reduce((sum, p) => sum + this.slideCount(p), 0)
  );

  constructor() {
    effect(() => {
      const tick = this.workspace.slidesRefreshTick();
      if (tick > 0) {
        this.loadPatients(true);
      }
    });
  }

  ngOnInit(): void {
    this.loadPatients();
  }

  loadPatients(refreshExpand = false): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.patientService.getAll().subscribe({
      next: (list) => {
        const rows = Array.isArray(list) ? list : [];
        this.patients.set(rows);
        this.loading.set(false);

        const seeded: Record<string, SlideDTO[]> = {};
        for (const p of rows) {
          if (Array.isArray(p.slides)) {
            seeded[String(p.id)] = p.slides;
          }
        }

        if (Object.keys(seeded).length) {
          this.slidesByPatient.update((current) => ({ ...current, ...seeded }));
        }

        const expanded = this.expandedPatientId();
        if (refreshExpand && expanded) {
          this.fetchSlides(expanded);
        }
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(this.formatError(err, 'Failed to load patient records.'));
      },
    });
  }

  toggleExpand(patient: PatientDTO): void {
    const id = String(patient.id);
    if (this.expandedPatientId() === id) {
      this.expandedPatientId.set(null);
      return;
    }

    this.expandedPatientId.set(id);
    this.workspace.activePatient.set(patient);

    if (!this.slidesByPatient()[id]) {
      this.fetchSlides(id);
    }
  }

  private fetchSlides(patientId: string): void {
    this.loadingSlidesFor.set(patientId);
    this.patientService.getSlides(patientId).subscribe({
      next: (slides) => {
        this.slidesByPatient.update((curr) => ({
          ...curr,
          [patientId]: Array.isArray(slides) ? slides : [],
        }));
        this.loadingSlidesFor.set(null);
      },
      error: () => {
        this.slidesByPatient.update((curr) => ({ ...curr, [patientId]: [] }));
        this.loadingSlidesFor.set(null);
      },
    });
  }

  getSlides(patient: PatientDTO): SlideDTO[] {
    return this.slidesByPatient()[String(patient.id)] ?? patient.slides ?? [];
  }

  slideCount(patient: PatientDTO): number {
    const cached = this.slidesByPatient()[String(patient.id)];
    if (cached) return cached.length;
    if (typeof patient.slidesCount === 'number') return patient.slidesCount;
    return patient.slides?.length ?? 0;
  }

  openSlide(slide: SlideDTO, patient: PatientDTO, event?: Event): void {
    event?.stopPropagation();
    this.workspace.activePatient.set(patient);
    this.workspace.activeSlide.set(slide);
    this.router.navigate(['/viewer', slide.id]);
  }

  openPatientOrExpand(patient: PatientDTO, event: Event): void {
    event.stopPropagation();
    const slides = this.getSlides(patient);
    if (slides.length > 0) {
      this.openSlide(slides[0], patient);
      return;
    }
    this.toggleExpand(patient);
  }

  openNewPatient(): void {
    this.editingPatient.set(null);
    this.patientFormOpen.set(true);
  }

  openEditPatient(patient: PatientDTO, event: Event): void {
    event.stopPropagation();
    this.editingPatient.set(patient);
    this.patientFormOpen.set(true);
  }

  openDeletePatient(patient: PatientDTO, event: Event): void {
    event.stopPropagation();
    this.deletingPatient.set(patient);
  }

  setGenderFilter(value: 'All' | Gender): void {
    this.genderFilter.set(value);
    this.filtersOpen.set(false);
  }

  toggleFilters(): void {
    this.filtersOpen.update((v) => !v);
  }

  formatDate(raw?: string): string {
    if (!raw) return '—';
    return raw.slice(0, 10);
  }

  formatDimensions(width?: number, height?: number): string {
    if (!width || !height) return 'Dimensions unavailable';
    return `${width.toLocaleString('en-US')} × ${height.toLocaleString('en-US')} px`;
  }

  closePatientForm(): void {
    this.patientFormOpen.set(false);
    this.editingPatient.set(null);
    this.patientFormError.set('');
  }

  savePatient(payload: SavePatientRequest): void {
    this.savingPatient.set(true);
    this.patientFormError.set('');

    const editing = this.editingPatient();
    const request$ = editing
      ? this.patientService.update(editing.id, payload)
      : this.patientService.create(payload);

    request$.subscribe({
      next: () => {
        this.savingPatient.set(false);
        this.closePatientForm();
        this.loadPatients(true);
      },
      error: (err: unknown) => {
        this.savingPatient.set(false);
        this.patientFormError.set(this.formatError(err, 'Failed to save patient record.'));
      },
    });
  }

  closeDeleteDialog(): void {
    this.deletingPatient.set(null);
    this.deleteError.set('');
  }

  confirmDeletePatient(): void {
    const target = this.deletingPatient();
    if (!target) return;

    this.deletingInProgress.set(true);
    this.deleteError.set('');

    this.patientService.remove(target.id).subscribe({
      next: () => {
        const id = String(target.id);
        if (this.expandedPatientId() === id) {
          this.expandedPatientId.set(null);
        }
        this.slidesByPatient.update((curr) => {
          const next = { ...curr };
          delete next[id];
          return next;
        });
        this.deletingInProgress.set(false);
        this.closeDeleteDialog();
        this.loadPatients();
      },
      error: (err: unknown) => {
        this.deletingInProgress.set(false);
        this.deleteError.set(this.formatError(err, 'Failed to delete patient record.'));
      },
    });
  }

  private formatError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return 'Cannot reach API at https://localhost:44363. Check PathoLens is running.';
      if (err.status === 404) return 'Endpoint not found (404). Check /api/patients route in patient-api.service.ts.';
      return `${fallback} (${err.status})`;
    }
    return fallback;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: MouseEvent): void {
    if (
      this.filtersOpen() &&
      this.filterWrap &&
      !this.filterWrap.nativeElement.contains(event.target as Node)
    ) {
      this.filtersOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.filtersOpen.set(false);
  }
}
