import { Routes } from '@angular/router';
import { HomeRoomsComponent } from './home-rooms.component';
import { HomeForbiddenComponent } from './home-forbidden.component';
import { homeGuard } from './home.guard';

/**
 * The exposed `./Home` module, mounted by the hugmesh.net host at /home. The host gates the
 * whole mount behind route-access (ROLE_HOME and its siblings); the child guard then repeats
 * the floor so a denial lands on the in-remote forbidden screen.
 *
 *   ''          HomeRooms      the person's buildings and rooms (homeGuard)
 *   forbidden   HomeForbidden  the within-service privilege-boundary screen
 */
export const HOME_ROUTES: Routes = [
  { path: '', pathMatch: 'full', component: HomeRoomsComponent, canActivate: [homeGuard] },
  { path: 'forbidden', component: HomeForbiddenComponent },
];
