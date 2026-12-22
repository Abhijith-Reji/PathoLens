import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PatientDTO, SavePatientRequest } from '../models/patient.models';
import { SlideDTO } from '../models/slide.models';
import { API_CONFIG } from '../config/app.config';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private http = inject(HttpClient);
  private baseUrl = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.patients}`;

  getAll(): Observable<PatientDTO[]> {
    return this.http.get<PatientDTO[]>(this.baseUrl);
  }

  getSlides(patientId: number | string): Observable<SlideDTO[]> {
    return this.http.get<SlideDTO[]>(`${this.baseUrl}/${encodeURIComponent(String(patientId))}/slides`);
  }

  create(payload: SavePatientRequest): Observable<PatientDTO> {
    return this.http.post<PatientDTO>(this.baseUrl, payload);
  }

  update(id: number | string, payload: SavePatientRequest): Observable<PatientDTO> {
    return this.http.put<PatientDTO>(`${this.baseUrl}/${encodeURIComponent(String(id))}`, payload);
  }

  remove(id: number | string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(String(id))}`);
  }
}