import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

@Component({
  imports: [],
  selector: 'app-slide-viewer-page',
  styleUrl: './slide-viewer-page.css',
  templateUrl: './slide-viewer-page.html',
})
export class SlideViewerPage {
  private route = inject(ActivatedRoute);
  slideId = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('slideId'))),
    { initialValue: null }
  );
}
