import { Injectable, signal } from "@angular/core";
import { PatientDTO } from "../models/patient.models";
import { SlideDTO as SlideDTO } from "../models/slide.models";

@Injectable({ providedIn: 'root' })
export class WorkspaceStateService {
    readonly activePatient = signal<PatientDTO | null>(null);
    readonly activeSlide = signal<SlideDTO | null>(null);

    readonly importModalOpen = signal(false);
    readonly exportModalOpen = signal(false);

    // Bump this after an import or edit so Cases/Viewer reload cleanly
    readonly slidesRefreshTick = signal(0);

    notifySlidesChanged(): void {
        this.slidesRefreshTick.update((n) => n + 1);
    }
}