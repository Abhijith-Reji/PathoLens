import OpenSeadragon from 'openseadragon';
import { ABORT_MARKER, createOsdConfig, OsdMountParams, TileCancellationTracker } from './osd.config';
import { NormalizedSlide, OsdViewerCallbacks } from './osd.types';

export class OsdViewerManager {
  private viewer: OpenSeadragon.Viewer | null = null;
  private mouseTracker: OpenSeadragon.MouseTracker | null = null;
  private tileTracker: TileCancellationTracker | null = null;
  private pruneTimer: ReturnType<typeof setTimeout> | null = null;

  open(params: OsdMountParams, callbacks: OsdViewerCallbacks = {}): void {
    this.dispose();

    const { options, tracker } = createOsdConfig(params);
    this.tileTracker = tracker;

    const viewer = OpenSeadragon(options);
    this.viewer = viewer;

    const schedulePrune = () => {
      if (this.pruneTimer) clearTimeout(this.pruneTimer);
      this.pruneTimer = setTimeout(() => {
        if (this.viewer && this.tileTracker) {
          this.tileTracker.prune(this.viewer);
        }
      }, 120);
    };

    viewer.addHandler('open', () => {
      callbacks.onOpen?.();
      this.emitTelemetry(callbacks, params.slide);
    });

    viewer.addHandler('zoom', () => {
      this.emitTelemetry(callbacks, params.slide);
    });

    viewer.addHandler('resize', () => this.emitTelemetry(callbacks, params.slide));

    viewer.addHandler('tile-load-failed', (evt: any) => {
      if (evt?.message === ABORT_MARKER) {
        // Allow OpenSeadragon to fetch this tile again if the user pans back later
        if (evt?.tile) {
          evt.tile.exists = true;
          evt.tile.loading = false;
        }
        return;
      }
      callbacks.onTileError?.(evt?.tile?.url ?? 'Tile failed to load');
    });

    this.mouseTracker = new OpenSeadragon.MouseTracker({
      element: viewer.canvas,
      moveHandler: (evt: any) => {
        if (!this.viewer || !evt?.position) return;
        const viewportPt = this.viewer.viewport.pointFromPixel(evt.position);
        const imagePt = this.viewer.viewport.viewportToImageCoordinates(viewportPt);
        const x = Math.max(0, Math.min(params.slide.width, Math.round(imagePt.x)));
        const y = Math.max(0, Math.min(params.slide.height, Math.round(imagePt.y)));
        callbacks.onCursorMove?.(x, y);
      },
    });
  }

  zoomIn(factor = 1.4): void {
    this.viewer?.viewport.zoomBy(factor);
    this.viewer?.viewport.applyConstraints();
  }

  zoomOut(factor = 0.7): void {
    this.viewer?.viewport.zoomBy(factor);
    this.viewer?.viewport.applyConstraints();
  }

  resetView(): void {
    this.viewer?.viewport.goHome();
  }

  toggleFullscreen(container: HTMLElement): void {
    if (!document.fullscreenElement) {
      container.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  dispose(): void {
    if (this.pruneTimer) {
      clearTimeout(this.pruneTimer);
      this.pruneTimer = null;
    }
    this.tileTracker?.abortAll();
    this.tileTracker = null;
    this.mouseTracker?.destroy();
    this.mouseTracker = null;
    this.viewer?.destroy();
    this.viewer = null;
  }

  private emitTelemetry(callbacks: OsdViewerCallbacks, slide: NormalizedSlide): void {
    const tiledImage = this.viewer?.world.getItemAt(0);
    if (!this.viewer || !tiledImage) return;

    const imageZoom = tiledImage.viewportToImageZoom(this.viewer.viewport.getZoom(true));
    if (slide.objectivePower) {
      callbacks.onZoomChange?.(imageZoom, imageZoom * slide.objectivePower, true);
    } else {
      callbacks.onZoomChange?.(imageZoom, imageZoom * 100, false);
    }

    if (slide.mppX && imageZoom > 0) {
      const umPerScreenPx = slide.mppX / imageZoom;
      const candidates = [10, 20, 50, 100, 250, 500, 1000, 2000];
      const labelUm = candidates.find((c) => c >= umPerScreenPx * 80) ?? candidates[candidates.length - 1];
      callbacks.onScaleBarChange?.(labelUm, Math.round(labelUm / umPerScreenPx));
    } else {
      callbacks.onScaleBarChange?.(null, 0);
    }
  }
}