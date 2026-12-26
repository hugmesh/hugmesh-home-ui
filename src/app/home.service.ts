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

/** A room as the BFF reads it from Home Assistant. */
export interface HomeRoom {
  id: string;
  name: string;
  /** The room's name in an access grant, e.g. living-room. */
  slug: string;
  /** The building's slug, or null for a room that is in no building yet. */
  building: string | null;
  /** Home Assistant's floor id, or null. */
  floor: string | null;
  /** The floor's name as Home Assistant shows it, or null when the room is on no floor. */
  floorName?: string | null;
}

/** A floor of a building and its rooms. `id` and `name` are null for rooms on no floor. */
export interface HomeFloor {
  id: string | null;
  name: string | null;
  rooms: HomeRoom[];
}

/** A building with its postal address and its rooms floor by floor. */
export interface HomeBuilding {
  slug: string;
  /** Its name, or its slug while nobody has named it. */
  name: string;
  /** The postal address as typed (lines kept), or null. */
  address: string | null;
  /** False while Home Assistant has rooms for it but nobody has named it here. */
  described: boolean;
  floors: HomeFloor[];
}

/** GET /bff/home/buildings: the buildings a person may use, and rooms in no building yet. */
export interface HomePlaces {
  buildings: HomeBuilding[];
  /** Rooms in no building yet (administrators only: no group can give them to anyone else). */
  unassigned: HomeRoom[];
}

/** A building's name and postal address, as the BFF stores them. */
export interface BuildingDetails {
  slug: string;
  name: string;
  address: string | null;
}

/** GET /bff/home/manager/buildings: what the signed-in person may manage. */
export interface ManagedHome {
  buildings: { slug: string; rooms: HomeRoom[] }[];
  /** Rooms in no building yet, which nobody can be put into (administrators only). */
  unplaced: HomeRoom[];
  /** True for administrators: they may also hand out a whole building. */
  canGrantBuilding: boolean;
}

/** Someone who may use a room. */
export interface RoomPerson {
  username: string;
  displayName: string;
  /** They hold the whole building, not only this room. */
  wholeBuilding: boolean;
  /** False when no role of theirs opens this app yet, so the room has no effect for them. */
  homeRole: boolean;
}

/** One room, or a whole building when `room` is null. */
export interface Place {
  building: string;
  room: string | null;
}

@Injectable({ providedIn: 'root' })
export class HomeService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(HOME_BASE_URL);

  me(): Observable<HomeMe> {
    return this.http.get<HomeMe>(`${this.base}/bff/home/me`);
  }

  places(): Observable<HomePlaces> {
    return this.http.get<HomePlaces>(`${this.base}/bff/home/buildings`);
  }

  /** Names a building and gives its address; saving again changes them. */
  saveBuilding(slug: string, name: string, address: string | null): Observable<BuildingDetails> {
    return this.http.put<BuildingDetails>(`${this.base}/bff/home/manager/buildings/${encodeURIComponent(slug)}`,
      { name, address });
  }

  /** Forgets a building's name and address (administrators). Its rooms and people stay. */
  removeBuilding(slug: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/bff/home/admin/buildings/${encodeURIComponent(slug)}`);
  }

  managed(): Observable<ManagedHome> {
    return this.http.get<ManagedHome>(`${this.base}/bff/home/manager/buildings`);
  }

  people(place: Place): Observable<RoomPerson[]> {
    return this.http.get<RoomPerson[]>(this.peopleUrl(place));
  }

  addPerson(place: Place, username: string): Observable<void> {
    return this.http.put<void>(`${this.peopleUrl(place)}/${encodeURIComponent(username)}`, null);
  }

  removePerson(place: Place, username: string): Observable<void> {
    return this.http.delete<void>(`${this.peopleUrl(place)}/${encodeURIComponent(username)}`);
  }

  /** Usernames that contain the typed text (at least two characters). */
  searchPeople(text: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.base}/bff/home/manager/people`, { params: { q: text } });
  }

  private peopleUrl(place: Place): string {
    const building = `${this.base}/bff/home/manager/buildings/${encodeURIComponent(place.building)}`;
    return place.room === null ? `${building}/people` : `${building}/rooms/${encodeURIComponent(place.room)}/people`;
  }
}
