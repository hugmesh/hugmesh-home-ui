import { Component, DestroyRef, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { HomeService, ManagedHome, Place, RoomPerson } from './home.service';
import { roomLabel } from './home-rooms.component';

/** Who may use each room. A building manager sees their own buildings and gives out single
 *  rooms; an administrator sees every building and can also give out a whole one. The BFF
 *  decides both; this page only leaves out what it would refuse. */
@Component({
  selector: 'hug-home-access',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home-access.component.html',
  styleUrl: './home-access.component.scss',
})
export class HomeAccessComponent implements OnInit {
  private readonly home = inject(HomeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly typed = new Subject<string>();
  private readonly chosen = new Subject<Place>();

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  readonly label = roomLabel;
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly managed = signal<ManagedHome | null>(null);

  readonly place = signal<Place | null>(null);
  readonly people = signal<RoomPerson[] | null>(null);
  readonly peopleError = signal<string | null>(null);

  readonly username = signal('');
  readonly suggestions = signal<string[]>([]);
  readonly busy = signal(false);
  readonly done = signal<string | null>(null);
  readonly failed = signal<string | null>(null);

  readonly nothingToManage = computed(() => {
    const m = this.managed();
    return m !== null && m.buildings.length === 0 && m.unplaced.length === 0;
  });

  readonly unplacedNames = computed(() => (this.managed()?.unplaced ?? []).map((r) => r.name).join(', '));

  readonly placeName = computed(() => {
    const p = this.place();
    if (!p) return '';
    const building = this.label(p.building);
    if (p.room === null) return `all of ${building}`;
    const room = this.managed()?.buildings.find((b) => b.slug === p.building)?.rooms.find((r) => r.slug === p.room);
    return `${room?.name ?? this.label(p.room)}, ${building}`;
  });

  ngOnInit(): void {
    this.home.managed().subscribe({
      next: (m) => { this.managed.set(m); this.loading.set(false); },
      error: (e) => { this.loadError.set(messageOf(e)); this.loading.set(false); },
    });
    // switchMap: an answer for a room that is no longer the chosen one is dropped
    this.chosen.pipe(
      switchMap((place) => this.home.people(place).pipe(
        catchError((e) => { this.peopleError.set(messageOf(e)); return of(null); }))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((people) => this.people.set(people));
    this.typed.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((text) => text.trim().length < 2 ? of([])
        : this.home.searchPeople(text.trim()).pipe(catchError(() => of([])))),   // typing the full name still works
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((names) => this.suggestions.set(names));
  }

  isChosen(building: string, room: string | null): boolean {
    const p = this.place();
    return p !== null && p.building === building && p.room === room;
  }

  choose(building: string, room: string | null): void {
    this.place.set({ building, room });
    this.username.set('');
    this.suggestions.set([]);
    this.done.set(null);
    this.failed.set(null);
    this.people.set(null);
    this.reload();
    // on a phone the people are below the list of rooms, out of sight
    this.panel()?.nativeElement.scrollIntoView?.({ block: 'nearest' });
  }

  type(text: string): void {
    this.username.set(text);
    this.typed.next(text);
  }

  add(): void {
    const name = this.username().trim();
    const place = this.place();
    if (!name || !place || this.busy()) return;
    this.change(this.home.addPerson(place, name), place, `${name} can now use ${this.placeName()}.`,
      () => { this.username.set(''); this.suggestions.set([]); });
  }

  remove(person: RoomPerson): void {
    const place = this.place();
    if (!place || this.busy()) return;
    this.change(this.home.removePerson(place, person.username), place,
      `${person.displayName} can no longer use ${this.placeName()}.`);
  }

  /** Someone listed through the building cannot be taken out of one room of it. */
  canRemove(person: RoomPerson): boolean {
    return this.place()?.room === null ? this.managed()?.canGrantBuilding === true : !person.wholeBuilding;
  }

  private change(call: Observable<void>, place: Place, message: string, then: () => void = () => {}): void {
    this.busy.set(true);
    this.done.set(null);
    this.failed.set(null);
    call.subscribe({
      next: () => {
        this.busy.set(false);
        if (this.place() !== place) return;   // another room was opened meanwhile
        this.done.set(message);
        then();
        this.reload();
      },
      error: (e) => {
        this.busy.set(false);
        if (this.place() === place) this.failed.set(messageOf(e));
      },
    });
  }

  private reload(): void {
    const place = this.place();
    if (!place) return;
    this.peopleError.set(null);
    this.chosen.next(place);
  }
}

/** The BFF's own sentence when it sent one, else a plain one. */
export function messageOf(e: { status?: number; error?: { error?: unknown } | null }): string {
  const sentence = e?.error?.error;
  if (typeof sentence === 'string' && /\s/.test(sentence)) return sentence;
  return e?.status === 403
    ? 'You may not change this.'
    : 'The building service could not be reached. Try again in a moment.';
}
