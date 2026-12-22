import { SlideDTO } from "../../../core/models/slide.models";

export interface NormalizedSlide {
    slideId: string;
    width: number;
    height: number;
    tileSize: number;
    minLevel: number;
    maxLevel: number;
    levelCount: number | null;
    mppX: number | null;
    objectivePower: number | null;
    raw: SlideDTO;
}

export interface OsdViewerCallbacks {
    onOpen?: () => void;
    onTileError?: (url: string) => void;
    onZoomChange?: (imageZoom: number, displayValue: number, isObjectiveMag: boolean) => void;
    onCursorMove?: (x: number, y: number) => void;
    onScaleBarChange?: (labelUm: number | null, widthPx: number) => void;
}