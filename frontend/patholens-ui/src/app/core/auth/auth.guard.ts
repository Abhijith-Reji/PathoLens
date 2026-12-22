import { inject } from "@angular/core";
import { CanActivate, CanActivateFn, Router } from "@angular/router";
import { AuthService } from "./auth.service";

export const authGuard : CanActivateFn = () =>{
    const auth =  inject(AuthService);
    const router =  inject(Router);

    if(auth.isAuthenticated()){
        return true;
    }

    auth.logout();
    return router.createUrlTree(['/login']);
}