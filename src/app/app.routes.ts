import { Routes } from '@angular/router';
import { HOME_ROUTES } from './home.routes';

/** Dev-shell routes: mount the exposed Home routes under /building so the
 *  remote is browsable standalone (`ng serve home`) AT THE SAME mount path
 *  the host uses — so the in-remote guard redirect to /building/forbidden
 *  resolves identically in the dev shell and under the host. The host ignores
 *  this file and loads the exposed `./Home` module (HOME_ROUTES) directly
 *  at /building. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'building' },
  { path: 'building', children: HOME_ROUTES },
];
