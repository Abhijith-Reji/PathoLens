export interface SlideDTO {
  id: number | string;
  patientId: number | string;
  fileName: string;
  format: string;
  width: number;
  height: number;
  levelCount?: number;
  tileSize?: number;
  uploadedAt?: string;
  createdAt?: string; // fallback if list endpoint returns createdAt
  mppX?: number | null;
  mppY?: number | null;
  objectivePower?: number | null;
}