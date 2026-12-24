import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HomeRoomsComponent, roomLabel } from './home-rooms.component';
import { HomeMe, HomeService } from './home.service';
import { SessionService } from './session.service';

describe('HomeRoomsComponent', () => {
  async function setup(me$: unknown, canManage = false): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [HomeRoomsComponent],
      providers: [
        provideRouter([]),
        { provide: HomeService, useValue: { me: () => me$ } },
        { provide: SessionService, useValue: { canManage: () => canManage } },
      ],
    }).compileComponents();
    const fixture: ComponentFixture<HomeRoomsComponent> = TestBed.createComponent(HomeRoomsComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const q = (el: HTMLElement, id: string) => el.querySelector(`[data-testid="${id}"]`);

  it('lists granted buildings and rooms as readable labels', async () => {
    const me: HomeMe = { roles: ['ROLE_HOME'], allRooms: false, buildings: ['annex'], rooms: ['main-house/living-room'] };
    const el = await setup(of(me));
    expect(q(el, 'home-rooms-buildings')!.textContent).toContain('annex');
    expect(q(el, 'home-rooms-list')!.textContent).toContain('main house / living room');
  });

  it('links to the access page only for those who may manage', async () => {
    const me: HomeMe = { roles: [], allRooms: false, buildings: [], rooms: [] };
    expect(q(await setup(of(me)), 'home-rooms-manage')).toBeNull();
    TestBed.resetTestingModule();
    expect(q(await setup(of(me), true), 'home-rooms-manage')!.getAttribute('href')).toBe('/building/access');
  });

  it('says so when a person can use every room', async () => {
    const el = await setup(of({ roles: [], allRooms: true, buildings: [], rooms: [] }));
    expect(q(el, 'home-rooms-all')).not.toBeNull();
    expect(q(el, 'home-rooms-list')).toBeNull();
  });

  it('explains what to do when no rooms were given', async () => {
    const el = await setup(of({ roles: ['ROLE_HOME'], allRooms: false, buildings: [], rooms: [] }));
    expect(q(el, 'home-rooms-none')!.textContent).toContain('Ask someone');
  });

  it('shows a plain message on a 403', async () => {
    const el = await setup(throwError(() => ({ status: 403 })));
    expect(q(el, 'home-rooms-error')!.textContent).toContain('does not have access');
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('shows a retry hint when the service is down', async () => {
    const el = await setup(throwError(() => ({ status: 502 })));
    expect(q(el, 'home-rooms-error')!.textContent).toContain('could not be reached');
  });

  it('roomLabel turns hyphens into spaces and the slash into a separator', () => {
    expect(roomLabel('main-house/kitchen')).toBe('main house / kitchen');
    expect(roomLabel('annex')).toBe('annex');
  });
});
