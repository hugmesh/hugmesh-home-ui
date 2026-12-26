import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { HomeBuildingsComponent, slugOf } from './home-buildings.component';
import { BuildingDetails, HomeMe, HomePlaces, HomeService } from './home.service';
import { accessibleName } from './accessible-name';

const admin: HomeMe = { roles: [], allRooms: true, buildings: [], rooms: [] };
const manager: HomeMe = { roles: ['ROLE_HOME_MANAGER'], allRooms: false, buildings: ['main-house'], rooms: [] };
const places: HomePlaces = {
  buildings: [
    { slug: 'annex', name: 'annex', address: null, described: false, floors: [] },
    { slug: 'main-house', name: 'Main house', address: '1 Elm Street', described: true, floors: [] },
  ],
  unassigned: [],
};

describe('HomeBuildingsComponent', () => {
  let fixture: ComponentFixture<HomeBuildingsComponent>;
  let el: HTMLElement;
  let calls: string[];
  let write: () => Observable<unknown>;

  async function open(me: HomeMe, p: Observable<HomePlaces> = of(places)): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [HomeBuildingsComponent],
      providers: [provideRouter([]), {
        provide: HomeService, useValue: {
          me: () => of(me),
          places: () => p,
          saveBuilding: (slug: string, name: string, address: string | null) => {
            calls.push(`save ${slug} ${name} ${JSON.stringify(address)}`);
            return write() as Observable<BuildingDetails>;
          },
          removeBuilding: (slug: string) => { calls.push(`remove ${slug}`); return write() as Observable<void>; },
        },
      }],
    }).compileComponents();
    fixture = TestBed.createComponent(HomeBuildingsComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const q = <T extends HTMLElement = HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
  function click(target: HTMLElement | null): void { target!.click(); fixture.detectChanges(); }
  function type(id: string, text: string): void {
    const input = q<HTMLInputElement>(id)!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeEach(() => { calls = []; write = () => of(undefined); });

  it('lets a manager edit only the buildings they look after, with no add or remove', async () => {
    await open(manager);
    expect(q('edit-main-house')).not.toBeNull();
    expect(q('edit-annex')).toBeNull();
    expect(q('add-building')).toBeNull();
    expect(q('remove-main-house')).toBeNull();
    expect(q<HTMLInputElement>('name-main-house')!.value).toBe('Main house');
    expect(q<HTMLTextAreaElement>('address-main-house')!.value).toBe('1 Elm Street');
  });

  it('saves a changed name and address, trimmed, and says so', async () => {
    await open(manager);
    type('name-main-house', ' Main house ');
    type('address-main-house', '2 Oak Road\nSpringfield ');
    click(q('save-main-house'));
    expect(calls).toEqual(['save main-house Main house "2 Oak Road\\nSpringfield"']);
    expect(q('buildings-done')!.textContent).toBe('Main house is saved.');
  });

  it('sends no address when the box is empty', async () => {
    await open(manager);
    type('address-main-house', '  ');
    click(q('save-main-house'));
    expect(calls).toEqual(['save main-house Main house null']);
  });

  it('asks an administrator to name a building that has rooms but no name yet', async () => {
    await open(admin);
    expect(q('edit-annex')!.textContent).toContain('no name or address yet');
    expect(q<HTMLButtonElement>('save-annex')!.disabled).toBeTrue();
    expect(q('remove-annex')).toBeNull();
    type('name-annex', 'Annex');
    expect(q<HTMLButtonElement>('save-annex')!.disabled).toBeFalse();
  });

  it('lets an administrator add a building, filling the short name from the name', async () => {
    await open(admin);
    type('new-name', 'Red Barn');
    expect(q<HTMLInputElement>('new-slug')!.value).toBe('red-barn');
    expect(q('add-building')!.textContent).toContain('building_red_barn');
    type('new-address', 'Farm lane 2');
    click(q('add'));
    expect(calls).toEqual(['save red-barn Red Barn "Farm lane 2"']);
    expect(q<HTMLInputElement>('new-name')!.value).toBe('');
  });

  it('keeps a short name the administrator typed', async () => {
    await open(admin);
    type('new-slug', 'barn');
    type('new-name', 'Red Barn');
    expect(q<HTMLInputElement>('new-slug')!.value).toBe('barn');
  });

  it('lets an administrator remove a building, with a named button', async () => {
    await open(admin);
    const button = q('remove-main-house')!;
    expect(accessibleName(button)).toBe('Remove the name and address of Main house');
    click(button);
    expect(calls).toEqual(['remove main-house']);
    expect(q('buildings-done')!.textContent).toContain('Its rooms and the people in them are unchanged');
  });

  it('shows the service\'s reason when a save fails, and sends one change at a time', async () => {
    await open(manager);
    write = () => throwError(() => ({ status: 400, error: { error: 'An address can be up to 1024 characters.' } }));
    click(q('save-main-house'));
    expect(q('buildings-failed')!.textContent).toBe('An address can be up to 1024 characters.');
    write = () => NEVER;
    click(q('save-main-house'));
    fixture.componentInstance.save('main-house');
    expect(calls.length).toBe(2);
  });

  it('explains a manager with no building and a service that is down', async () => {
    await open({ ...manager, buildings: [] });
    expect(q('buildings-none')).not.toBeNull();
    TestBed.resetTestingModule();
    await open(manager, throwError(() => ({ status: 502 })));
    expect(q('buildings-load-error')!.textContent).toContain('could not be reached');
  });

  it('slugOf makes a short name from a building\'s name', () => {
    expect(slugOf('Main House')).toBe('main-house');
    expect(slugOf('  Café  Nord! ')).toBe('cafe-nord');
    expect(slugOf('x'.repeat(70) + ' y').length).toBe(63);
  });
});
