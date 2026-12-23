import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { SlideThumbnail } from '../../../../shared/components/slide-thumbnail/slide-thumbnail';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { AuthService } from '../../../../core/auth/auth.service';
import { PatientService } from '../../../../core/services/patient.service';
import { SlideService } from '../../../../core/services/slide.service';
import { WorkspaceStateService } from '../../../../core/services/workspace-state.service';
import { OsdViewerManager } from '../../openseadragon/osd-viewer.manager';
import { PatientDTO } from '../../../../core/models/patient.models';
import { SlideDTO } from '../../../../core/models/slide.models';
import { NormalizedSlide } from '../../openseadragon/osd.types';
import { normalizeSlide } from '../../openseadragon/osd.utils';
import { API_CONFIG } from '../../../../core/config/app.config';
import { Subscription } from 'rxjs';


@Component({
  selector: 'app-slide-viewer-page',
  imports: [FormsModule, SlideThumbnail, ConfirmDialog],
  templateUrl: './slide-viewer-page.html',
  styleUrl: './slide-viewer-page.css',
})
export class SlideViewerPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private patientApi = inject(PatientService);
  private slideService = inject(SlideService);
  private workspace = inject(WorkspaceStateService);

  @ViewChild('osdContainer', { static: true })
  osdContainer!: ElementRef<HTMLDivElement>;

  @ViewChild('stageWrap', { static: true })
  stageWrap!: ElementRef<HTMLElement>;

  private osd = new OsdViewerManager();
  private metadataRequest?: Subscription;
  // Left tree state
  patients = signal<PatientDTO[]>([]);
  slidesByPatient = signal<Record<string, SlideDTO[]>>({});
  expandedPatientId = signal<string | null>(null);
  treeFilter = signal('');
  loadingTree = signal(false);

  // Panels
  leftOpen = signal(true);
  rightOpen = signal(true);
  inspectorTab = signal<'info' | 'annotations'>('info');

  // Active slide & viewer telemetry
  activeSlide = signal<NormalizedSlide | null>(null);
  activeSlideId = signal<string | null>(null);
  loadingSlide = signal(false);
  viewerError = signal('');
  tileWarning = signal('');

  zoomDisplay = signal(0);
  isObjectiveMag = signal(false);
  cursorX = signal<number | null>(null);
  cursorY = signal<number | null>(null);
  scaleBarUm = signal<number | null>(null);
  scaleBarPx = signal(0);

  // Slide delete dialog
  confirmDeleteOpen = signal(false);
  deletingSlide = signal(false);
  deleteError = signal('');

  readonly filteredPatients = computed(() => {
    const q = this.treeFilter().trim().toLowerCase();
    if (!q) return this.patients();
    return this.patients().filter((p) => {
      if (p.mrn?.toLowerCase().includes(q) || p.fullName?.toLowerCase().includes(q)) {
        return true;
      }
      const slides = this.slidesByPatient()[String(p.id)] ?? [];
      return slides.some((s) => s.fileName?.toLowerCase().includes(q));
    });
  });

  readonly activePatient = computed(() => {
    const slide = this.activeSlide();
    if (!slide) return this.workspace.activePatient();
    return (
      this.patients().find((p) => String(p.id) === String(slide.raw.patientId)) ??
      this.workspace.activePatient()
    );
  });

  readonly zoomLabel = computed(() => {
    const val = this.zoomDisplay();
    if (val <= 0) return '—';
    return this.isObjectiveMag() ? `${val.toFixed(val < 10 ? 1 : 0)}×` : `${val.toFixed(val < 10 ? 1 : 0)}%`;
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('slideId');
      this.activeSlideId.set(id);
      if (id) {
        this.loadSlide(id);
      } else {
        this.metadataRequest?.unsubscribe();
        this.osd.dispose();
        this.loadingSlide.set(false);
        this.viewerError.set('');
        this.tileWarning.set('');
        this.activeSlide.set(null);
        this.workspace.activeSlide.set(null);
      }
    });

    effect(() => {
      const tick = this.workspace.slidesRefreshTick();
      if (tick > 0) {
        this.loadPatientsTree(true);
      }
    });
  }

  ngOnInit(): void {
    this.loadPatientsTree();
  }

  loadPatientsTree(refreshExpanded = false): void {
    this.loadingTree.set(true);
    this.patientApi.getAll().subscribe({
      next: (list) => {
        const rows = Array.isArray(list) ? list : [];
        this.patients.set(rows);
        this.loadingTree.set(false);

        const seeded: Record<string, SlideDTO[]> = {};
        for (const p of rows) {
          if (Array.isArray(p.slides)) {
            seeded[String(p.id)] = p.slides;
          }
        }
        if (Object.keys(seeded).length) {
          this.slidesByPatient.update((curr) => ({ ...curr, ...seeded }));
        }

        const currentOwner = this.activeSlide()?.raw.patientId;
        if (currentOwner != null) {
          const ownerId = String(currentOwner);
          this.expandedPatientId.set(ownerId);
          if (refreshExpanded || !this.slidesByPatient()[ownerId]) {
            this.fetchSlides(ownerId);
          }
        } else if (refreshExpanded && this.expandedPatientId()) {
          this.fetchSlides(this.expandedPatientId()!);
        } else if (!this.expandedPatientId() && rows.length > 0) {
          const firstId = String(rows[0].id);
          this.expandedPatientId.set(firstId);
          if (!this.slidesByPatient()[firstId]) {
            this.fetchSlides(firstId);
          }
        }
      },
      error: () => {
        this.loadingTree.set(false);
      },
    });
  }

  togglePatient(patient: PatientDTO): void {
    const id = String(patient.id);
    if (this.expandedPatientId() === id) {
      this.expandedPatientId.set(null);
      return;
    }
    this.expandedPatientId.set(id);
    if (!this.slidesByPatient()[id]) {
      this.fetchSlides(id);
    }
  }

  private fetchSlides(patientId: string): void {
    this.patientApi.getSlides(patientId).subscribe({
      next: (slides) => {
        this.slidesByPatient.update((curr) => ({
          ...curr,
          [patientId]: Array.isArray(slides) ? slides : [],
        }));
      },
      error: () => {
        this.slidesByPatient.update((curr) => ({ ...curr, [patientId]: [] }));
      },
    });
  }

  getSlides(patient: PatientDTO): SlideDTO[] {
    return this.slidesByPatient()[String(patient.id)] ?? patient.slides ?? [];
  }

  slideCount(patient: PatientDTO): number {
    const cached = this.slidesByPatient()[String(patient.id)];
    if (cached) return cached.length;
    return patient.slides?.length ?? 0;
  }

  selectSlide(slide: SlideDTO, patient: PatientDTO): void {
    this.workspace.activePatient.set(patient);
    this.workspace.activeSlide.set(slide);
    this.router.navigate(['/viewer', slide.id]);
  }

  private loadSlide(slideId: string): void {
    this.metadataRequest?.unsubscribe();
    this.osd.dispose();
    this.loadingSlide.set(true);
    this.viewerError.set('');
    this.tileWarning.set('');
    this.cursorX.set(null);
    this.cursorY.set(null);

    this.metadataRequest = this.slideService.getMetadata(slideId).subscribe({
      next: (meta) => {
        this.loadingSlide.set(false);
        const normalized = normalizeSlide(meta);
        if (!normalized) {
          this.osd.dispose();
          this.activeSlide.set(null);
          this.viewerError.set('Slide metadata is missing valid width/height.');
          return;
        }

        this.activeSlide.set(normalized);
        this.workspace.activeSlide.set(meta);

        const ownerId = String(meta.patientId);
        this.expandedPatientId.set(ownerId);
        const owner = this.patients().find((p) => String(p.id) === ownerId);
        if (owner) this.workspace.activePatient.set(owner);
        if (!this.slidesByPatient()[ownerId]) this.fetchSlides(ownerId);

        this.osd.open(
          {
            element: this.osdContainer.nativeElement,
            slide: normalized,
            getTileUrl: (level, col, row) =>
              this.slideService.getTileUrl(slideId, level, col, row),
            invertTileLevels: API_CONFIG.invertTileLevels,
            loadTilesWithAjax: API_CONFIG.loadTilesWithAuthHeader,
            token: this.auth.getToken(),
          },
          {
            onZoomChange: (_zoom, displayVal, isMag) => {
              this.zoomDisplay.set(displayVal);
              this.isObjectiveMag.set(isMag);
            },
            onCursorMove: (x, y) => {
              this.cursorX.set(x);
              this.cursorY.set(y);
            },
            onScaleBarChange: (um, px) => {
              this.scaleBarUm.set(um);
              this.scaleBarPx.set(px);
            },
            onTileError: (url) => {
              this.tileWarning.set(`Tile request failed: ${url}`);
            },
          }
        );
      },
      error: (err: unknown) => {
        this.loadingSlide.set(false);
        this.osd.dispose();
        this.activeSlide.set(null);
        if (err instanceof HttpErrorResponse) {
          this.viewerError.set(
            err.status === 404
              ? err.error?.message || 'Slide or underlying file was not found on disk.'
              : `Could not load slide (${err.status}).`
          );
        } else {
          this.viewerError.set('Could not load slide metadata.');
        }
      },
    });
  }

  zoomIn(): void {
    this.osd.zoomIn();
  }

  zoomOut(): void {
    this.osd.zoomOut();
  }

  resetView(): void {
    this.osd.resetView();
  }

  toggleFullscreen(): void {
    this.osd.toggleFullscreen(this.stageWrap.nativeElement);
  }

  confirmDeleteSlide(): void {
    const slide = this.activeSlide();
    if (!slide) return;

    this.deletingSlide.set(true);
    this.deleteError.set('');

    this.slideService.deleteSlide(slide.slideId).subscribe({
      next: () => {
        this.deletingSlide.set(false);
        this.confirmDeleteOpen.set(false);
        this.osd.dispose();
        this.activeSlide.set(null);
        this.workspace.activeSlide.set(null);
        this.workspace.notifySlidesChanged();
        this.router.navigate(['/viewer']);
      },
      error: (err: unknown) => {
        this.deletingSlide.set(false);
        this.deleteError.set(
          err instanceof HttpErrorResponse
            ? `Delete failed (${err.status}).`
            : 'Delete failed.'
        );
      },
    });
  }

  formatDimensions(w?: number, h?: number): string {
    if (!w || !h) return '—';
    return `${w.toLocaleString('en-US')} × ${h.toLocaleString('en-US')} px`;
  }

  formatCoord(n: number | null): string {
    return n === null ? '—' : n.toLocaleString('en-US');
  }

  formatDate(raw?: string): string {
    return raw ? raw.slice(0, 10) : '—';
  }

  ngOnDestroy(): void {
    this.osd.dispose();
    this.metadataRequest?.unsubscribe();
  }
}