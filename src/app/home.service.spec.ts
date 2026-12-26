import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HOME_BASE_URL, HomeMe, HomeService } from './home.service';

describe('HomeService', () => {
  let http: HttpTestingController;

  function setup(base?: string): HomeService {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        ...(base === undefined ? [] : [{ provide: HOME_BASE_URL, useValue: base }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(HomeService);
  }

  afterEach(() => http.verify());

  it('reads /bff/home/me from the same origin by default', () => {
    const service = setup();
    let got: HomeMe | undefined;
    service.me().subscribe((m) => (got = m));
    const req = http.expectOne('/bff/home/me');
    expect(req.request.method).toBe('GET');
    req.flush({ roles: ['ROLE_HOME'], allRooms: false, buildings: ['annex'], rooms: ['main-house/kitchen'] });
    expect(got?.rooms).toEqual(['main-house/kitchen']);
  });

  it('follows a host-overridden base URL', () => {
    const service = setup('https://host.example');
    service.me().subscribe();
    http.expectOne('https://host.example/bff/home/me').flush({ roles: [], allRooms: true, buildings: [], rooms: [] });
  });

  it('names a room or a whole building in the people calls, encoded', () => {
    const service = setup();
    service.people({ building: 'annex', room: null }).subscribe();
    http.expectOne('/bff/home/manager/buildings/annex/people').flush([]);
    service.addPerson({ building: 'main-house', room: 'kitchen' }, 'a/b c').subscribe();
    const put = http.expectOne('/bff/home/manager/buildings/main-house/rooms/kitchen/people/a%2Fb%20c');
    expect(put.request.method).toBe('PUT');
    put.flush(null);
    service.removePerson({ building: 'annex', room: null }, 'bob').subscribe();
    const del = http.expectOne('/bff/home/manager/buildings/annex/people/bob');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
    service.searchPeople('b&o').subscribe();
    http.expectOne((r) => r.url === '/bff/home/manager/people' && r.params.get('q') === 'b&o').flush([]);
  });

  it('reads the buildings and saves or removes one, encoded', () => {
    const service = setup();
    service.places().subscribe();
    http.expectOne('/bff/home/buildings').flush({ buildings: [], unassigned: [] });
    service.saveBuilding('main-house', 'Main house', '1 Elm Street').subscribe();
    const put = http.expectOne('/bff/home/manager/buildings/main-house');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'Main house', address: '1 Elm Street' });
    put.flush({ slug: 'main-house', name: 'Main house', address: '1 Elm Street' });
    service.removeBuilding('a/b').subscribe();
    const del = http.expectOne('/bff/home/admin/buildings/a%2Fb');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
  });
});
