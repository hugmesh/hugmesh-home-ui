import { Routes } from '@angular/router';
import { HomeRoomsComponent } from './home-rooms.component';
import { HomeForbiddenComponent } from './home-forbidden.component';
import { HomeAccessComponent } from './home-access.component';
import { HomeBuildingsComponent } from './home-buildings.component';
import { homeGuard, manageGuard } from './home.guard';

/**
 * The exposed `./Home` module, mounted by the hugmesh.net host at /building (/home is the
 * shell's own public page, where refused people are sent). The host gates the
 * whole mount behind route-access (ROLE_HOME and its siblings); the child guard then repeats
 * the floor so a denial lands on the in-remote forbidden screen.
 *
 *   ''          HomeRooms      the person's buildings and rooms (homeGuard)
 *   access      HomeAccess     who may use each room (manageGuard)
 *   buildings   HomeBuildings  building names and postal addresses (manageGuard)
 *   forbidden   HomeForbidden  the within-service privilege-boundary screen
 */
export const HOME_ROUTES: Routes = [
  { path: '', pathMatch: 'full', component: HomeRoomsComponent, canActivate: [homeGuard] },
  { path: 'access', component: HomeAccessComponent, canActivate: [manageGuard] },
  { path: 'buildings', component: HomeBuildingsComponent, canActivate: [manageGuard] },
  { path: 'forbidden', component: HomeForbiddenComponent },
];
