import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SlideDTO } from '../models/slide.models';
import { API_CONFIG } from '../config/app.config';

export type StorageMode = 'copy' | 'link';

export interface ImportLocalSlideRequest {
  sourceFilePath: string;
  copyToStorage: boolean;
}

@Injectable({ providedIn: 'root' })
export class SlideService {
  private http = inject(HttpClient);
  private base = API_CONFIG.baseUrl;

  getMetadata(slideId: number | string): Observable<SlideDTO> {
    return this.http.get<SlideDTO>(
      `${this.base}${API_CONFIG.endpoints.slides}/${encodeURIComponent(String(slideId))}`
    );
  }

  getDzi(slideId: number | string): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `${this.base}${API_CONFIG.endpoints.slides}/${encodeURIComponent(String(slideId))}/dzi`
    );
  }

  getThumbnail(slideId: number | string): Observable<Blob> {
    return this.http.get(
      `${this.base}${API_CONFIG.endpoints.slides}/${encodeURIComponent(String(slideId))}/thumbnail`,
      { responseType: 'blob' }
    );
  }

  importLocalPath(patientId: number | string, payload: ImportLocalSlideRequest): Observable<SlideDTO> {
    return this.http.post<SlideDTO>(
      `${this.base}${API_CONFIG.endpoints.patients}/${encodeURIComponent(String(patientId))}/slides/import`,
      payload
    );
  }

  uploadSlide(patientId: number | string, file: File): Observable<SlideDTO> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<SlideDTO>(
      `${this.base}${API_CONFIG.endpoints.patients}/${encodeURIComponent(String(patientId))}/slides/upload`,
      formData
    );
  }

  deleteSlide(slideId: number | string): Observable<{ message?: string }> {
    return this.http.delete<{ message?: string }>(
      `${this.base}${API_CONFIG.endpoints.slides}/${encodeURIComponent(String(slideId))}`
    );
  }

  getTileUrl(slideId: number | string, level: number, col: number, row: number): string {
    return `${this.base}${API_CONFIG.endpoints.slides}/${encodeURIComponent(String(slideId))}/tiles/${level}/${col}/${row}`;
  }
}