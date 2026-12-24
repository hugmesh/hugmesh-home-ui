import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, Observable, Subject, of, throwError } from 'rxjs';
import { HomeAccessComponent, messageOf } from './home-access.component';
import { HomeService, ManagedHome, Place, RoomPerson } from './home.service';
import { accessibleName } from './accessible-name';

const room = (slug: string, building: string | null, floor: string | null = null) =>
  ({ id: slug, name: slug[0].toUpperCase() + slug.slice(1), slug, building, floor });
const person = (username: string, more: Partial<RoomPerson> = {}): RoomPerson =>
  ({ username, displayName: username.toUpperCase(), wholeBuilding: false, homeRole: true, ...more });

describe('HomeAccessComponent', () => {
  let fixture: ComponentFixture<HomeAccessComponent>;
  let el: HTMLElement;
  let calls: string[];
  let people: (place: Place) => Observable<RoomPerson[]>;
  let write: () => Observable<void>;
  const managed: ManagedHome = {
    buildings: [{ slug: 'main-house', rooms: [room('kitchen', 'main-house', 'Ground'), room('bath', 'main-house')] }],
    unplaced: [], canGrantBuilding: false,
  };

  async function open(m: Observable<ManagedHome> = of(managed)): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [HomeAccessComponent],
      providers: [provideRouter([]), {
        provide: HomeService, useValue: {
          managed: () => m,
          people: (p: Place) => people(p),
          addPerson: (p: Place, u: string) => { calls.push(`add ${p.building}/${p.room} ${u}`); return write(); },
          removePerson: (p: Place, u: string) => { calls.push(`remove ${p.building}/${p.room} ${u}`); return write(); },
          searchPeople: (q: string) => { calls.push(`search ${q}`); return of(['bob', 'bobby']); },
        },
      }],
    }).compileComponents();
    fixture = TestBed.createComponent(HomeAccessComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const q = (id: string) => el.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  function click(target: HTMLElement | null): void { target!.click(); fixture.detectChanges(); }
  function type(text: string): void {
    const input = q('access-username') as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeEach(() => { calls = []; people = () => of([]); write = () => of(undefined); });

  it('lists the rooms of a manager and offers no whole building', async () => {
    await open();
    expect(q('place-main-house-kitchen')!.textContent).toContain('Ground');
    expect(q('place-main-house')).toBeNull();
    expect(q('access-choose')).not.toBeNull();
  });

  it('lets an administrator pick the whole building and names rooms without one', async () => {
    await open(of({ ...managed, canGrantBuilding: true, unplaced: [room('shed', null), room('barn', null)] }));
    expect(q('access-unplaced')!.textContent).toContain('Shed, Barn.');
    people = () => of([person('mia', { wholeBuilding: true })]);
    click(q('place-main-house'));
    expect(q('access-place')!.textContent).toContain('all of main house');
    click(q('person-mia')!.querySelector('button'));
    expect(calls).toEqual(['remove main-house/null mia']);
  });

  it('shows who holds the whole building without a remove button, and who lacks the role', async () => {
    people = () => of([person('mia', { wholeBuilding: true }), person('zed', { homeRole: false })]);
    await open();
    click(q('place-main-house-kitchen'));
    expect(q('person-mia')!.textContent).toContain('Has the whole building');
    expect(q('person-mia')!.querySelector('button')).toBeNull();
    expect(q('person-zed')!.textContent).toContain('Cannot open this app yet');
    expect(accessibleName(q('person-zed')!.querySelector('button')!)).toBe('Remove ZED from Kitchen, main house');
  });

  it('adds a person, says so and reads the list again', async () => {
    let list: RoomPerson[] = [];
    people = () => of(list);
    await open();
    click(q('place-main-house-kitchen'));
    expect(q('access-empty')).not.toBeNull();
    expect((q('access-add') as HTMLButtonElement).disabled).toBeTrue();
    type(' bob ');
    list = [person('bob')];
    click(q('access-add'));
    expect(calls).toEqual(['add main-house/kitchen bob']);
    expect(q('person-bob')).not.toBeNull();
    expect(q('access-done')!.textContent).toBe('bob can now use Kitchen, main house.');
    expect((q('access-username') as HTMLInputElement).value).toBe('');
  });

  it('keeps the typed name and shows the reason when adding fails', async () => {
    await open();
    click(q('place-main-house-kitchen'));
    write = () => throwError(() => ({ status: 404, error: { error: 'There is no account with this username.' } }));
    type('ghost');
    click(q('access-add'));
    expect(q('access-failed')!.textContent).toBe('There is no account with this username.');
    expect((q('access-username') as HTMLInputElement).value).toBe('ghost');
    expect(q('access-done')!.textContent).toBe('');
  });

  it('sends one change at a time', async () => {
    await open();
    click(q('place-main-house-kitchen'));
    write = () => NEVER;
    type('bob');
    click(q('access-add'));
    fixture.componentInstance.add();
    expect(calls.length).toBe(1);
  });

  it('never shows one room\'s people under another', async () => {
    const slow = new Subject<RoomPerson[]>();
    people = (p) => p.room === 'kitchen' ? slow : of([person('bea')]);
    await open();
    click(q('place-main-house-kitchen'));
    click(q('place-main-house-bath'));
    slow.next([person('kit')]);
    fixture.detectChanges();
    expect(q('person-kit')).toBeNull();
    expect(q('person-bea')).not.toBeNull();
  });

  it('a failed list does not stop the next room from loading', async () => {
    people = (p) => p.room === 'kitchen' ? throwError(() => ({ status: 503 })) : of([person('bea')]);
    await open();
    click(q('place-main-house-kitchen'));
    expect(q('access-people-error')!.textContent).toContain('could not be reached');
    click(q('place-main-house-bath'));
    expect(q('access-people-error')).toBeNull();
    expect(q('person-bea')).not.toBeNull();
  });

  it('suggests names from two letters on', async () => {
    jasmine.clock().install().mockDate();   // debounceTime reads the clock too
    try {
      await open();
      click(q('place-main-house-kitchen'));
      type('b');
      jasmine.clock().tick(300);
      expect(calls).toEqual([]);
      type('bo');
      jasmine.clock().tick(300);
      fixture.detectChanges();
      expect(calls).toEqual(['search bo']);
      expect(el.querySelectorAll('datalist option').length).toBe(2);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('explains an empty account and a service that is down', async () => {
    await open(of({ buildings: [], unplaced: [], canGrantBuilding: false }));
    expect(q('access-none')!.textContent).toContain('no building for you to manage');
    TestBed.resetTestingModule();
    await open(throwError(() => ({ status: 502 })));
    expect(q('access-load-error')!.textContent).toContain('could not be reached');
  });

  it('messageOf uses the service\'s sentence, never a bare status word', () => {
    expect(messageOf({ status: 409, error: { error: 'This account is disabled.' } })).toBe('This account is disabled.');
    expect(messageOf({ status: 403, error: { error: 'Forbidden' } })).toBe('You may not change this.');
    expect(messageOf({ status: 500, error: null })).toContain('could not be reached');
  });
});
