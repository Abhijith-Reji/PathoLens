import { HttpClient, HttpHeaders } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";

export interface SlideMetadata {
    id?: number | string;
    width?: number;
    height?: number;
    tileSize?: number;
    minLevel?: number;
    maxLevel?: number;
    [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class PathoLensApiService {
  private http = inject(HttpClient);

  private cleanBase(baseUrl: string): string {
    return baseUrl.trim().replace(/\/+$/, '');
  }

  private buildHeaders(token: string): HttpHeaders {
    const trimmed = token.trim();
    if (!trimmed) {
      return new HttpHeaders();
    }
    const authValue = trimmed.toLowerCase().startsWith('bearer ')
      ? trimmed
      : `Bearer ${trimmed}`;
    return new HttpHeaders({ Authorization: authValue });
  }

  getSlideMetadata(baseUrl: string, slideId: string, token: string): Observable<SlideMetadata> {
    const url = `${this.cleanBase(baseUrl)}/api/slides/${encodeURIComponent(slideId)}`;
    return this.http.get<SlideMetadata>(url, { headers: this.buildHeaders(token) });
  }

  testRawGet(baseUrl: string, path: string, token: string): Observable<unknown> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return this.http.get(`${this.cleanBase(baseUrl)}${cleanPath}`, {
      headers: this.buildHeaders(token),
    });
  }

  uploadSlide(baseUrl: string, file: File, patientId: string, token: string): Observable<unknown> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    if (patientId.trim()) {
      formData.append('patientId', patientId.trim());
    }
    const url = `${this.cleanBase(baseUrl)}/api/patients/${patientId}/slides/upload`;
    return this.http.post(url, formData, { headers: this.buildHeaders(token) });
  }

  getTileUrl(baseUrl: string, slideId: string, level: number, col: number, row: number): string {
    return `${this.cleanBase(baseUrl)}/api/slides/${encodeURIComponent(slideId)}/tiles/${level}/${col}/${row}`;
  }
}