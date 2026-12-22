import { Injectable, signal, computed } from '@angular/core';

export interface SnapSession {
  id: string;                 // casdoor identity, e.g. google:alice@gmail.com
  label: string;              // display (email or discord handle)
  provider: 'google' | 'discord';
  roles: string[];
  registrationComplete: boolean;
}

/** Holds the logged-in session (persisted to localStorage) and derives the role flags the
 *  home app gates its views on.
 *
 *  This is the canonical HugMesh SessionService, so this remote gates on the SAME
 *  JWT-derived signals as the other consoles. Roles are the lowercase Casdoor roles
 *  ('user'/'mod'/'admin'/'superadmin') plus the home roles ('home', 'home_manager',
 *  'home_camera', 'home_kiosk'); the reserved ROLE_/DOMAIN_ prefix is already stripped
 *  upstream.
 *
 *  ROLE says THAT a person may use the building app. WHICH ROOMS is a second, finer check
 *  made by the home BFF from the person's Casdoor groups (GET /bff/home/me), so these
 *  signals are only convenience gating: the BFF is authoritative and the UI still handles
 *  a 403 gracefully. */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly key = 'hug.session';
  private readonly channel = 'hug-session-change';
  readonly session = signal<SnapSession | null>(this.load());
  readonly loggedIn = computed(() => this.session() !== null);

  /** The raw Casdoor roles of the current session (empty when logged out). */
  private readonly roles = computed(() => this.session()?.roles ?? []);

  /** USER tier: every authenticated user. Casdoor always grants 'user'; we treat
   *  any logged-in session as the USER tier. */
  readonly isUser = computed(() => this.loggedIn());

  /** ADMIN tier: a Casdoor 'admin' role. */
  readonly isAdmin = computed(() => this.roles().includes('admin'));

  /** SUPERADMIN tier: a Casdoor 'superadmin' role. */
  readonly isSuperadmin = computed(() => this.roles().includes('superadmin'));

  /** ROLE_HOME: may use the building app for the rooms they are given. */
  readonly hasHomeRole = computed(() => this.roles().includes('home'));

  /** ROLE_HOME_MANAGER: looks after the buildings they are given. */
  readonly isHomeManager = computed(() => this.roles().includes('home_manager'));

  /** ROLE_HOME_CAMERA: may open camera feeds (kept apart so it can be given out sparingly). */
  readonly hasCameraRole = computed(() => this.roles().includes('home_camera'));

  /** ROLE_HOME_KIOSK: a wall terminal's own account, for one room. */
  readonly isKiosk = computed(() => this.roles().includes('home_kiosk'));

  /** May open the building app at all (the floor the BFF's /bff/home/** enforces). */
  readonly canUseHome = computed(() =>
    this.hasHomeRole() || this.isHomeManager() || this.isKiosk() || this.isAdmin() || this.isSuperadmin());

  /** May manage buildings (/bff/home/manager/**). */
  readonly canManage = computed(() => this.isHomeManager() || this.isAdmin() || this.isSuperadmin());

  /** May open camera feeds (/bff/home/camera/**). */
  readonly canViewCameras = computed(() => this.hasCameraRole() || this.isAdmin() || this.isSuperadmin());

  constructor() {
    // The host shell and each federated remote each hold their OWN SessionService
    // instance over the same localStorage key. Re-read on a same-document broadcast
    // (dispatched by whichever instance wrote) and on cross-tab storage events, so
    // every nav/guard reading this signal stays in sync.
    if (typeof window !== 'undefined') {
      window.addEventListener(this.channel, () => this.session.set(this.load()));
      window.addEventListener('storage', (e) => { if (e.key === this.key) this.session.set(this.load()); });
    }
  }

  private load(): SnapSession | null {
    try { const raw = localStorage.getItem(this.key); return raw ? JSON.parse(raw) : null; }
    catch { return null; }
  }
  set(s: SnapSession): void { localStorage.setItem(this.key, JSON.stringify(s)); this.session.set(s); this.broadcast(); }
  patch(p: Partial<SnapSession>): void { const s = this.session(); if (s) this.set({ ...s, ...p }); }
  clear(): void { localStorage.removeItem(this.key); this.session.set(null); this.broadcast(); }
  /** Notify the other in-page SessionService instances (host + remotes) to re-read. */
  private broadcast(): void { if (typeof window !== 'undefined') window.dispatchEvent(new Event(this.channel)); }
}
