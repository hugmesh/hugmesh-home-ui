import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { HomeRoomsComponent, roomLabel } from './home-rooms.component';
import { HomeMe, HomePlaces, HomeRoom, HomeService } from './home.service';
import { SessionService } from './session.service';

const room = (id: string, building: string | null, floor: string | null = null, floorName: string | null = null): HomeRoom =>
  ({ id, name: id[0].toUpperCase() + id.slice(1), slug: id, building, floor, floorName });
const person: HomeMe = { roles: ['ROLE_HOME'], allRooms: false, buildings: [], rooms: ['main-house/kitchen'] };
const admin: HomeMe = { roles: [], allRooms: true, buildings: [], rooms: [] };
const nothing: HomePlaces = { buildings: [], unassigned: [] };
const mainHouse: HomePlaces = {
  buildings: [{
    slug: 'main-house', name: 'Main house', address: '1 Elm Street\nSpringfield', described: true,
    floors: [
      { id: 'ground', name: 'Ground floor', rooms: [room('hall', 'main-house', 'ground'), room('kitchen', 'main-house', 'ground')] },
      { id: null, name: null, rooms: [room('porch', 'main-house')] },
    ],
  }, {
    slug: 'annex', name: 'annex', address: null, described: false,
    floors: [{ id: null, name: null, rooms: [room('guest', 'annex')] }],
  }],
  unassigned: [],
};

describe('HomeRoomsComponent', () => {
  async function setup(me$: Observable<HomeMe>, places$: Observable<HomePlaces> = of(nothing), canManage = false): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [HomeRoomsComponent],
      providers: [
        provideRouter([]),
        { provide: HomeService, useValue: { me: () => me$, places: () => places$ } },
        { provide: SessionService, useValue: { canManage: () => canManage } },
      ],
    }).compileComponents();
    const fixture: ComponentFixture<HomeRoomsComponent> = TestBed.createComponent(HomeRoomsComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const q = (el: HTMLElement, id: string) => el.querySelector(`[data-testid="${id}"]`);

  it('shows each building with its address and its rooms floor by floor', async () => {
    const el = await setup(of(person), of(mainHouse));
    const main = q(el, 'building-main-house')!;
    expect(main.querySelector('h3')!.textContent).toContain('Main house');
    expect(q(main as HTMLElement, 'building-address')!.textContent).toBe('1 Elm Street\nSpringfield');
    expect(Array.from(main.querySelectorAll('h4')).map((h) => h.textContent!.trim())).toEqual(['Ground floor', 'Not on a floor']);
    expect(q(el, 'floor-main-house-ground')!.textContent).toContain('Hall');
    expect(q(el, 'floor-main-house-none')!.textContent).toContain('Porch');
  });

  it('names a building nobody has described by its short name, with no floor heading for one group', async () => {
    const el = await setup(of(person), of(mainHouse));
    const annex = q(el, 'building-annex')!;
    expect(annex.querySelector('h3')!.textContent).toContain('annex');
    expect(annex.querySelector('address')).toBeNull();
    expect(annex.querySelector('h4')).toBeNull();
  });

  it('lists rooms in no building under Unassigned', async () => {
    const el = await setup(of(admin), of({ buildings: [], unassigned: [room('shed', null, 'out', 'Outside')] }));
    const box = q(el, 'building-unassigned')!;
    expect(box.querySelector('h3')!.textContent).toBe('Unassigned');
    expect(box.textContent).toContain('Shed');
    expect(box.textContent).toContain('Outside');
    expect(box.textContent).toContain('building_main_house');
  });

  it('shows no Unassigned heading when every room has a building', async () => {
    expect(q(await setup(of(admin), of(mainHouse)), 'building-unassigned')).toBeNull();
  });

  it('links to the access and buildings pages only for those who may manage', async () => {
    expect(q(await setup(of(person)), 'home-rooms-manage')).toBeNull();
    TestBed.resetTestingModule();
    const el = await setup(of(person), of(nothing), true);
    expect(q(el, 'home-rooms-manage')!.getAttribute('href')).toBe('/building/access');
    expect(q(el, 'home-rooms-buildings-edit')!.getAttribute('href')).toBe('/building/buildings');
  });

  it('says so when a person can use every room', async () => {
    const el = await setup(of(admin), of(mainHouse));
    expect(q(el, 'home-rooms-all')).not.toBeNull();
    expect(q(el, 'home-rooms-none')).toBeNull();
  });

  it('tells an administrator that Home Assistant has no rooms yet', async () => {
    const el = await setup(of(admin));
    expect(q(el, 'home-rooms-empty')!.textContent).toContain('no rooms yet');
    expect(q(el, 'home-rooms-none')).toBeNull();
  });

  it('explains what to do when no rooms were given', async () => {
    const el = await setup(of({ ...person, rooms: [] }));
    expect(q(el, 'home-rooms-none')!.textContent).toContain('Ask someone');
  });

  it('shows a plain message on a 403', async () => {
    const el = await setup(throwError(() => ({ status: 403 })));
    expect(q(el, 'home-rooms-error')!.textContent).toContain('does not have access');
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('shows a retry hint when the service is down', async () => {
    const el = await setup(of(person), throwError(() => ({ status: 502 })));
    expect(q(el, 'home-rooms-error')!.textContent).toContain('could not be reached');
  });

  it('roomLabel turns hyphens into spaces and the slash into a separator', () => {
    expect(roomLabel('main-house/kitchen')).toBe('main house / kitchen');
    expect(roomLabel('annex')).toBe('annex');
  });
});
