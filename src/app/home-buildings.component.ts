import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { HomeBuilding, HomeService } from './home.service';
import { messageOf } from './home-access.component';
import { roomLabel } from './home-rooms.component';

/** What the editor shows for one building: the saved values and the ones being typed. */
interface Draft {
  slug: string;
  name: string;
  address: string;
}

/** A building's short name from its name: "Main House" becomes "main-house". */
export function slugOf(name: string): string {
  const trim = (s: string) => s.replace(/^-+|-+$/g, '');
  return trim(trim(name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')).slice(0, 63));
}

/** Names buildings and gives their postal addresses. A manager edits the buildings they look
 *  after; an administrator edits any, adds one before its rooms are labelled in Home Assistant,
 *  and can remove one. The BFF checks every change again. */
@Component({
  selector: 'hug-home-buildings',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home-buildings.component.html',
  styleUrl: './home-buildings.component.scss',
})
export class HomeBuildingsComponent implements OnInit {
  private readonly home = inject(HomeService);

  readonly label = roomLabel;
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly admin = signal(false);
  readonly wholeBuildings = signal<string[]>([]);
  readonly buildings = signal<HomeBuilding[]>([]);
  readonly drafts = signal<Record<string, Draft>>({});

  readonly busy = signal(false);
  readonly done = signal<string | null>(null);
  readonly failed = signal<string | null>(null);

  readonly newName = signal('');
  readonly newSlug = signal('');
  readonly newAddress = signal('');
  readonly slugTouched = signal(false);

  /** The Home Assistant label for the new building's rooms. */
  readonly newLabel = computed(() => `building_${(this.newSlug() || 'short-name').split('-').join('_')}`);

  /** The buildings this person may edit: all of them for an administrator. */
  readonly editable = computed(() => this.buildings().filter((b) => this.admin() || this.wholeBuildings().includes(b.slug)));

  ngOnInit(): void {
    this.load();
  }

  draft(slug: string): Draft {
    return this.drafts()[slug] ?? { slug, name: '', address: '' };
  }

  edit(slug: string, field: 'name' | 'address', value: string): void {
    this.drafts.update((d) => ({ ...d, [slug]: { ...this.draft(slug), [field]: value } }));
  }

  save(slug: string): void {
    const d = this.draft(slug);
    const name = d.name.trim();
    if (!name || this.busy()) return;
    this.run(this.home.saveBuilding(slug, name, d.address.trim() || null), `${name} is saved.`);
  }

  remove(b: HomeBuilding): void {
    if (this.busy()) return;
    this.run(this.home.removeBuilding(b.slug),
      `The name and address of ${b.name} are removed. Its rooms and the people in them are unchanged.`);
  }

  typeNewName(value: string): void {
    this.newName.set(value);
    if (!this.slugTouched()) this.newSlug.set(slugOf(value));
  }

  typeNewSlug(value: string): void {
    this.slugTouched.set(true);
    this.newSlug.set(value.trim().toLowerCase());
  }

  add(): void {
    const name = this.newName().trim();
    const slug = this.newSlug().trim();
    if (!name || !slug || this.busy()) return;
    this.run(this.home.saveBuilding(slug, name, this.newAddress().trim() || null), `${name} is added.`, () => {
      this.newName.set('');
      this.newSlug.set('');
      this.newAddress.set('');
      this.slugTouched.set(false);
    });
  }

  /** One change at a time: every caller checks busy() before it asks the service. */
  private run(call: Observable<unknown>, message: string, then: () => void = () => {}): void {
    this.busy.set(true);
    this.done.set(null);
    this.failed.set(null);
    call.subscribe({
      next: () => { this.busy.set(false); this.done.set(message); then(); this.load(); },
      error: (e) => { this.busy.set(false); this.failed.set(messageOf(e)); },
    });
  }

  private load(): void {
    forkJoin({ me: this.home.me(), places: this.home.places() }).subscribe({
      next: ({ me, places }) => {
        this.admin.set(me.allRooms);
        this.wholeBuildings.set(me.buildings);
        this.buildings.set(places.buildings);
        const drafts: Record<string, Draft> = {};
        for (const b of places.buildings) {
          drafts[b.slug] = { slug: b.slug, name: b.described ? b.name : '', address: b.address ?? '' };
        }
        this.drafts.set(drafts);
        this.loadError.set(null);
        this.loading.set(false);
      },
      error: (e) => { this.loadError.set(messageOf(e)); this.loading.set(false); },
    });
  }
}
