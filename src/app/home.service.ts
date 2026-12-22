import { Injectable, InjectionToken, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

/** Base URL of the home BFF. The fe-gateway proxies same-origin /bff/home/** to the BFF, so
 *  the default is the empty string (same origin). `globalThis.__HUG_HOME_URL__` lets the host
 *  override the target at runtime, like the other remotes' __HUG_*_URL__ globals. */
export const HOME_BASE_URL = new InjectionToken<string>('HOME_BASE_URL', {
  factory: () => ((globalThis as Record<string, unknown>)['__HUG_HOME_URL__'] as string) ?? '',
});

/** GET /bff/home/me: what the signed-in person may do. Mirrors the BFF's MeDto. */
export interface HomeMe {
  /** Their home roles, as the BFF sees them, e.g. ROLE_HOME. */
  roles: string[];
  /** True for admin and superadmin: every room of the domain. */
  allRooms: boolean;
  /** Buildings granted whole (every room in them). */
  buildings: string[];
  /** Single rooms granted, as "building/room". */
  rooms: string[];
}

@Injectable({ providedIn: 'root' })
export class HomeService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(HOME_BASE_URL);

  me(): Observable<HomeMe> {
    return this.http.get<HomeMe>(`${this.base}/bff/home/me`);
  }
}
