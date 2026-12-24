import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

/** The in-remote forbidden screen, at the host mount path /building. A DENY routes here, not to
 *  '/forbidden' and not to '/login': the host already signed the person in, so a denial is a
 *  within-service privilege boundary. */
export const HOME_FORBIDDEN = '/building/forbidden';

/** The UI half of the BFF's /bff/home/** floor: any home role, or admin or superadmin.
 *  Defence in depth only; the BFF is authoritative. */
export const homeGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.canUseHome() ? true : router.parseUrl(HOME_FORBIDDEN);
};

/** The UI half of /bff/home/manager/**: a building manager, or admin or superadmin. */
export const manageGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.canManage() ? true : router.parseUrl(HOME_FORBIDDEN);
};
