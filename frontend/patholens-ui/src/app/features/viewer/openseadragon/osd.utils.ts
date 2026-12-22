import { SlideDTO } from '../../../core/models/slide.models';
import { NormalizedSlide } from './osd.types';

export function normalizeSlide(meta: SlideDTO): NormalizedSlide | null {
    const width = Number(meta.width ?? 0);
    const height = Number(meta.height ?? 0);
    if (!width || !height) return null;

    const tileSize = Number(meta.tileSize ?? 256);
    // Deep Zoom pyramid maxLevel for a W×H image
    const maxLevel = Math.ceil(Math.log2(Math.max(width, height)));

    return {
        slideId: String(meta.id),
        width,
        height,
        tileSize,
        minLevel: 0,
        maxLevel,
        levelCount: typeof meta.levelCount === 'number' ? meta.levelCount : null,
        mppX: typeof meta.mppX === 'number' && meta.mppX > 0 ? meta.mppX : null,
        objectivePower:
            typeof meta.objectivePower === 'number' && meta.objectivePower > 0
                ? meta.objectivePower
                : null,
        raw: meta,
    };
}

export function resolveTileLevel(level: number, maxLevel: number, invertLevels: boolean): number {
    return invertLevels ? maxLevel - level : level;
}

export function buildAuthHeaders(token: string | null): Record<string, string> {
    const trimmed = token?.trim();
    if (!trimmed) return {};
    return {
        Authorization: trimmed.toLowerCase().startsWith('bearer ') ? trimmed : `Bearer ${trimmed}`,
    };
}