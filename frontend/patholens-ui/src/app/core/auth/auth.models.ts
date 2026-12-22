export interface LoginRequest {
    username: string,
    password: string
}

export interface LoginResponse {
    token?: string;
    accessToken?: string;
    access_token?: string;
    [key: string]: unknown;
}

export interface AuthUser {
    displayName: string;
    role?: string;
    exp?: number;
}