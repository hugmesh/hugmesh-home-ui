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
});
