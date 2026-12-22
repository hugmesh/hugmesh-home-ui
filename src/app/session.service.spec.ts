import { TestBed } from '@angular/core/testing';
import { SessionService, SnapSession } from './session.service';

function sessionFor(roles: string[]): SnapSession {
  return { id: 'google:x@y.com', label: 'x', provider: 'google', roles, registrationComplete: true };
}

describe('SessionService (home role flags)', () => {
  let service: SessionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [SessionService] });
    service = TestBed.inject(SessionService);
  });

  afterEach(() => localStorage.clear());

  function withRoles(roles: string[]): void {
    service.set(sessionFor(roles));
  }

  it('a logged-out visitor can do nothing', () => {
    expect(service.canUseHome()).toBeFalse();
    expect(service.canManage()).toBeFalse();
    expect(service.canViewCameras()).toBeFalse();
  });

  it('a plain user without a home role cannot use the building app', () => {
    withRoles(['user']);
    expect(service.canUseHome()).toBeFalse();
  });

  it('a home user may use the app but neither manage nor see cameras', () => {
    withRoles(['user', 'home']);
    expect(service.canUseHome()).toBeTrue();
    expect(service.canManage()).toBeFalse();
    expect(service.canViewCameras()).toBeFalse();
  });

  it('a manager may use the app and manage, but not see cameras without the camera role', () => {
    withRoles(['home_manager']);
    expect(service.canUseHome()).toBeTrue();
    expect(service.canManage()).toBeTrue();
    expect(service.canViewCameras()).toBeFalse();
  });

  it('the camera role opens camera feeds only', () => {
    withRoles(['home', 'home_camera']);
    expect(service.canViewCameras()).toBeTrue();
    expect(service.canManage()).toBeFalse();
  });

  it('a kiosk account may use the app but nothing else', () => {
    withRoles(['home_kiosk']);
    expect(service.canUseHome()).toBeTrue();
    expect(service.isKiosk()).toBeTrue();
    expect(service.canManage()).toBeFalse();
    expect(service.canViewCameras()).toBeFalse();
  });

  it('admin and superadmin get everything', () => {
    withRoles(['admin']);
    expect(service.canUseHome() && service.canManage() && service.canViewCameras()).toBeTrue();
    withRoles(['superadmin']);
    expect(service.canUseHome() && service.canManage() && service.canViewCameras()).toBeTrue();
  });

  it('persists to localStorage and clears on logout', () => {
    withRoles(['home']);
    expect(localStorage.getItem('hug.session')).toContain('home');
    service.clear();
    expect(service.loggedIn()).toBeFalse();
    expect(localStorage.getItem('hug.session')).toBeNull();
  });
});
