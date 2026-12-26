import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { HomeMe, HomePlaces, HomeService } from './home.service';
import { SessionService } from './session.service';

/** "building/room" to a readable label: "main-house / kitchen". */
export function roomLabel(room: string): string {
  return room.split('/').map((p) => p.replace(/-/g, ' ')).join(' / ');
}

/** The first page of the building app: the buildings the person may use, each with its address
 *  and its rooms floor by floor, and (for administrators) the rooms in no building yet under
 *  "Unassigned". The BFF decides all of it from their Casdoor groups on every request; this page
 *  only shows it. */
@Component({
  selector: 'hug-home-rooms',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home-rooms.component.html',
  styleUrl: './home-rooms.component.scss',
})
export class HomeRoomsComponent implements OnInit {
  private readonly home = inject(HomeService);
  readonly session = inject(SessionService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly me = signal<HomeMe | null>(null);
  readonly places = signal<HomePlaces | null>(null);
  readonly label = roomLabel;

  ngOnInit(): void {
    forkJoin({ me: this.home.me(), places: this.home.places() }).subscribe({
      next: ({ me, places }) => { this.me.set(me); this.places.set(places); this.loading.set(false); },
      error: (e: { status?: number }) => {
        this.error.set(e?.status === 403
          ? 'Your account does not have access to the building app.'
          : 'The building service could not be reached. Try again in a moment.');
        this.loading.set(false);
      },
    });
  }
}
