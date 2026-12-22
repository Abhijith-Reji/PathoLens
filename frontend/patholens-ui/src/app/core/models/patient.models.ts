import { SlideDTO } from "./slide.models";

export type Gender = 'Female' | 'Male' | 'Other';

export interface PatientDTO {
    id: number | string;
    mrn: string;
    fullName: string;
    dateOfBirth: string; // ISO YYYY-MM-DD
    gender: Gender;
    createdAt: string;   // ISO timestamp or YYYY-MM-DD
    slidesCount?: number;
    slides?: SlideDTO[];
}

export interface SavePatientRequest {
    mrn: string;
    fullName: string;
    dateOfBirth: string;
    gender: Gender;
}