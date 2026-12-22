import { Component, effect, inject, input, signal } from '@angular/core';
import { SlideService } from '../../../core/services/slide.service';

@Component({
  imports: [],
  selector: 'app-slide-thumbnail',
  styleUrl: './slide-thumbnail.css',
  templateUrl: './slide-thumbnail.html',
})
export class SlideThumbnail {
  private slideApi = inject(SlideService);

  readonly slideId = input.required<number | string>();
  readonly alt = input('Slide thumbnail');

  imageUrl = signal<string | null>(null);
  loading = signal(true);

  constructor() {
    effect((onCleanup) => {
      const id = this.slideId();
      let activeUrl: string | null = null;
      this.imageUrl.set(null);
      this.loading.set(true);

      const sub = this.slideApi.getThumbnail(id).subscribe({
        next: (blob) => {
          activeUrl = URL.createObjectURL(blob);
          this.imageUrl.set(activeUrl);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });

      onCleanup(() => {
        sub.unsubscribe();
        if (activeUrl) {
          URL.revokeObjectURL(activeUrl);
        }
      });
    });
  }
}
