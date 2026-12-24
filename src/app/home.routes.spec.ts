import { HOME_ROUTES } from './home.routes';
import { HomeRoomsComponent } from './home-rooms.component';
import { HomeForbiddenComponent } from './home-forbidden.component';
import { homeGuard } from './home.guard';

describe('HOME_ROUTES (the exposed ./Home module)', () => {
  it('shows the rooms page at the mount root, behind the home guard', () => {
    const root = HOME_ROUTES.find((r) => r.path === '')!;
    expect(root.component).toBe(HomeRoomsComponent);
    expect(root.canActivate).toEqual([homeGuard]);
  });

  it('serves the forbidden screen without a guard, so a denial cannot loop', () => {
    const forbidden = HOME_ROUTES.find((r) => r.path === 'forbidden')!;
    expect(forbidden.component).toBe(HomeForbiddenComponent);
    expect(forbidden.canActivate).toBeUndefined();
  });
});
