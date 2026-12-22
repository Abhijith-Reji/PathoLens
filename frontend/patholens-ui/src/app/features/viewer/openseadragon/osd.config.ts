import OpenSeadragon from 'openseadragon';
import { NormalizedSlide } from './osd.types';
import { buildAuthHeaders } from './osd.utils';

export const ABORT_MARKER = '__PATHOLENS_ABORTED__';

export interface OsdMountParams {
  element: HTMLElement;
  slide: NormalizedSlide;
  getTileUrl: (level: number, col: number, row: number) => string;
  invertTileLevels: boolean;
  loadTilesWithAjax: boolean;
  token: string | null;
}

export interface TileCancellationTracker {
  prune: (viewer: OpenSeadragon.Viewer) => void;
  abortAll: () => void;
}

interface TrackedTileJob {
  controller: AbortController;
  dzLevel: number | null;
  col: number | null;
  row: number | null;
  finishAborted: () => void;
  cancelSilently: () => void;
}

export function createOsdConfig(params: OsdMountParams): {
  options: OpenSeadragon.Options;
  tracker: TileCancellationTracker;
} {
  const { element, slide, getTileUrl, invertTileLevels, loadTilesWithAjax, token } = params;
  const activeJobs = new Map<object, TrackedTileJob>();
  const authHeaders = loadTilesWithAjax ? buildAuthHeaders(token) : undefined;

  const parseTileCoords = (
    url: string
  ): { dzLevel: number | null; col: number | null; row: number | null } => {
    const match = url.match(/\/tiles\/(\d+)\/(\d+)\/(\d+)(?:[?#]|$)/);
    if (!match) return { dzLevel: null, col: null, row: null };

    const mappedLevel = Number(match[1]);
    return {
      dzLevel: invertTileLevels ? slide.maxLevel - mappedLevel : mappedLevel,
      col: Number(match[2]),
      row: Number(match[3]),
    };
  };

  const tracker: TileCancellationTracker = {
    prune: (viewer: OpenSeadragon.Viewer) => {
      const tiledImage = viewer.world.getItemAt(0);
      if (!tiledImage) return;

      const viewportBounds = viewer.viewport.getBounds(true);
      const imgBounds = viewer.viewport.viewportToImageRectangle(viewportBounds);
      const imageZoom = tiledImage.viewportToImageZoom(viewer.viewport.getZoom(true));

      const currentDzLevel = Math.min(
        slide.maxLevel,
        Math.max(0, Math.round(slide.maxLevel + Math.log2(Math.max(imageZoom, 1e-6))))
      );

      // Keep a 25% margin around the viewport so gentle panning does not thrash
      const marginX = imgBounds.width * 0.25;
      const marginY = imgBounds.height * 0.25;
      const vx0 = imgBounds.x - marginX;
      const vy0 = imgBounds.y - marginY;
      const vx1 = imgBounds.x + imgBounds.width + marginX;
      const vy1 = imgBounds.y + imgBounds.height + marginY;

      for (const job of Array.from(activeJobs.values())) {
        if (job.dzLevel === null || job.col === null || job.row === null) continue;

        // Abort tiles 2+ pyramid levels away (keeps 1 level below/above for smooth blending)
        const wrongLevel = Math.abs(job.dzLevel - currentDzLevel) >= 2;

        const scale = Math.pow(2, slide.maxLevel - job.dzLevel);
        const tileSpan = slide.tileSize * scale;
        const tx0 = job.col * tileSpan;
        const ty0 = job.row * tileSpan;
        const tx1 = tx0 + tileSpan;
        const ty1 = ty0 + tileSpan;

        const offScreen = tx1 < vx0 || tx0 > vx1 || ty1 < vy0 || ty0 > vy1;

        if (wrongLevel || offScreen) {
          job.finishAborted();
        }
      }
    },

    abortAll: () => {
      const jobs = Array.from(activeJobs.values());
      activeJobs.clear();
      for (const job of jobs) {
        job.cancelSilently();
      }
    },
  };

  const options: OpenSeadragon.Options = {
    element,
    showNavigationControl: false,
    showNavigator: true,
    navigatorPosition: 'BOTTOM_RIGHT',
    navigatorAutoFade: false,
    navigatorSizeRatio: 0.16,
    navigatorBackground: '#0b0d12',
    navigatorBorderColor: '#333c4d',
    animationTime: 0.22,
    maxZoomPixelRatio: 2,
    minZoomImageRatio: 0.85,
    imageLoaderLimit: 6,
    maxImageCacheCount: 250,
    preload: false,
    tileSources: {
      width: slide.width,
      height: slide.height,
      tileSize: slide.tileSize,
      tileOverlap: 0,
      minLevel: slide.minLevel,
      maxLevel: slide.maxLevel,
      getTileUrl: (level: number, x: number, y: number) => {
        const mapped = invertTileLevels ? slide.maxLevel - level : level;
        return getTileUrl(mapped, x, y);
      },
      downloadTileStart: (imageJob: any) => {
        const controller = new AbortController();
        let finished = false;

        const coords = parseTileCoords(String(imageJob.src ?? ''));

        const job: TrackedTileJob = {
          controller,
          ...coords,
          finishAborted: () => {
            if (finished) return;
            finished = true;
            activeJobs.delete(imageJob);
            controller.abort();
            // Frees OpenSeadragon's imageLoaderLimit slot so new tiles aren't stalled
            imageJob.finish(null, undefined, ABORT_MARKER);
          },
          cancelSilently: () => {
            if (finished) return;
            finished = true;
            activeJobs.delete(imageJob);
            controller.abort();
          },
        };

        activeJobs.set(imageJob, job);

        fetch(imageJob.src, {
          signal: controller.signal,
          headers: authHeaders,
          cache: 'no-store',
        })
          .then((res) => {
            if (!res.ok) {
              throw new Error(`HTTP ${res.status}`);
            }
            return res.blob();
          })
          .then((blob) => {
            if (finished) return;

            const objectUrl = URL.createObjectURL(blob);
            const img = new Image();

            img.onload = () => {
              URL.revokeObjectURL(objectUrl);
              if (finished) return;
              finished = true;
              activeJobs.delete(imageJob);
              imageJob.finish(img,null,'image');
            };

            img.onerror = () => {
              URL.revokeObjectURL(objectUrl);
              if (finished) return;
              finished = true;
              activeJobs.delete(imageJob);
              imageJob.finish(null, undefined, `Failed to decode tile: ${imageJob.src}`);
            };

            img.src = objectUrl;
          })
          .catch(() => {
            if (finished) return;
            finished = true;
            activeJobs.delete(imageJob);
            if (!controller.signal.aborted) {
              imageJob.finish(null, undefined, `Tile failed: ${imageJob.src}`);
            }
          });
      },
      downloadTileAbort: (imageJob: any) => {
        const job = activeJobs.get(imageJob);
        if (job) {
          job.cancelSilently();
        }
      },
    } as any,
  };

  return { options, tracker };
}