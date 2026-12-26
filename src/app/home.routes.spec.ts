import { HOME_ROUTES } from './home.routes';
import { HomeRoomsComponent } from './home-rooms.component';
import { HomeForbiddenComponent } from './home-forbidden.component';
import { HomeAccessComponent } from './home-access.component';
import { HomeBuildingsComponent } from './home-buildings.component';
import { HOME_FORBIDDEN, homeGuard, manageGuard } from './home.guard';
import { routes } from './app.routes';

describe('HOME_ROUTES (the exposed ./Home module)', () => {
  it('shows the rooms page at the mount root, behind the home guard', () => {
    const root = HOME_ROUTES.find((r) => r.path === '')!;
    expect(root.component).toBe(HomeRoomsComponent);
    expect(root.canActivate).toEqual([homeGuard]);
  });

  it('keeps the access page behind the manage guard', () => {
    const access = HOME_ROUTES.find((r) => r.path === 'access')!;
    expect(access.component).toBe(HomeAccessComponent);
    expect(access.canActivate).toEqual([manageGuard]);
  });

  it('keeps the buildings page behind the manage guard', () => {
    const buildings = HOME_ROUTES.find((r) => r.path === 'buildings')!;
    expect(buildings.component).toBe(HomeBuildingsComponent);
    expect(buildings.canActivate).toEqual([manageGuard]);
  });

  it('serves the forbidden screen without a guard, so a denial cannot loop', () => {
    const forbidden = HOME_ROUTES.find((r) => r.path === 'forbidden')!;
    expect(forbidden.component).toBe(HomeForbiddenComponent);
    expect(forbidden.canActivate).toBeUndefined();
  });

  // /home is the shell's public page, and where it sends people it refuses.
  it('mounts at /building, never at the shell\'s own /home', () => {
    expect(routes.map((r) => r.path)).toEqual(['', 'building']);
    expect(HOME_FORBIDDEN).toBe('/building/forbidden');
  });
});
