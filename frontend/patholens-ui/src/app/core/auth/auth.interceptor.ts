import { HttpErrorResponse, HttpInterceptor, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { AuthService } from "./auth.service";
import { Router } from "@angular/router";
import { API_CONFIG } from "../config/app.config";
import { catchError, throwError } from "rxjs";

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const isApiCall = req.url.startsWith(API_CONFIG.baseUrl);
    const isLoginCall = req.url.includes(API_CONFIG.endpoints.login);
    const token = auth.getToken();

    const authReq =
        isApiCall && !isLoginCall && token
            ? req.clone({ setHeaders: { Authentication: `Bearer ${token}` } })
            : req;

    return next(authReq).pipe(
        catchError((err: unknown) => {
            if (err instanceof HttpErrorResponse && err.status === 401 && !isLoginCall) {
                auth.logout();

                if (!router.url.startsWith('/login')) {
                    router.navigate(['/login']);
                }
            }
            return throwError(() => err);
        })
    )
}