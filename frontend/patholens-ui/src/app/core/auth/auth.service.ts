import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { AuthUser, LoginRequest, LoginResponse } from "./auth.models";
import { map, Observable, tap } from "rxjs";
import { API_CONFIG } from "../config/app.config";

const TOKEN_KEY = 'patholens_jwt';
const USER_KEY = 'patholens_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private http = inject(HttpClient);

    /**
     * Authenticates a user and stores the returned JWT token and username.
     * @param credential The login credentials submitted by the user.
     * @returns An observable containing the authentication token.
     */
    login(credential: LoginRequest): Observable<string> {
        const url = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.login}`;
        return this.http.post<LoginResponse>(url, credential).pipe(
            map((res: any) => {
                const token = res.token ?? res.accessToken ?? res.access_token ?? res.Token;
                if (!token || typeof token !== 'string') {
                    throw new Error('Login response did not contain a jwt token field.');
                }
                return token;
            }),
            tap((token: any) => {
                localStorage.setItem(TOKEN_KEY, token);
                localStorage.setItem(USER_KEY, credential.username);

            }),
        );
    }

    /**
     * Removes the stored authentication token and current user information.
     */
    logout(): void {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }

    /**
     * Retrieves the stored JWT token.
     * @returns The authentication token if available; otherwise, `null`.
     */
    getToken(): string | null {
        const token = localStorage.getItem(TOKEN_KEY)?.trim();
        if (!token || token === 'undefined' || token === 'null') {
            return null;
        }
        return token;
    }

    /**
     * Checks whether the current user has a valid authentication token.
     * @returns `true` if authenticated; otherwise, `false`.
     */
    isAuthenticated(): boolean {
        const token = this.getToken();
        if (!token) return false;
        const payload = this.decodePayload(token);
        if (!payload) return false;
        const exp = Number(payload['exp']);
        return !exp || exp * 1000 > Date.now();
    }

    getCurrentUser(): AuthUser | null {
        const token = this.getToken();
        if (!token) return null;
        const payload = this.decodePayload(token) ?? {};

        const name =
            payload['unique_name'] ??
            payload['name'] ??
            payload['sub'] ??
            payload['email'] ??
            localStorage.getItem(USER_KEY) ??
            'Signed in';

        const role = payload['role'] ??
            payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

        return {
            displayName: String(name),
            role: role ? String(role) : undefined,
            exp: payload['exp'] ? Number(payload['exp']) : undefined,
        };
    }

    private decodePayload(token: string): Record<string, unknown> | null {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) return null;

            const base64 = parts[1].replace(/-/g, '+').replace(/-g/, '/');
            const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
            return JSON.parse(atob(padded)) as Record<string, unknown>;
        } catch {
            return null;
        }
    }
}