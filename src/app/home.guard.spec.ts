import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { HOME_FORBIDDEN, homeGuard, manageGuard } from './home.guard';
import { SessionService } from './session.service';

describe('homeGuard', () => {
  const canUseHome = signal(false);
  const canManage = signal(false);

  beforeEach(() => {
    canUseHome.set(false);
    canManage.set(false);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SessionService, useValue: { canUseHome, canManage } }],
    });
  });

  function run(): boolean | UrlTree {
    return TestBed.runInInjectionContext(() => homeGuard({} as never, {} as never)) as boolean | UrlTree;
  }

  it('lets a person with a home role in', () => {
    canUseHome.set(true);
    expect(run()).toBeTrue();
  });

  it('sends everyone else to the in-remote forbidden screen, not /login', () => {
    const result = run();
    expect(result instanceof UrlTree).toBeTrue();
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(HOME_FORBIDDEN);
  });

  it('keeps a person who only uses rooms off the manage pages', () => {
    canUseHome.set(true);
    const guard = () => TestBed.runInInjectionContext(() => manageGuard({} as never, {} as never));
    expect(TestBed.inject(Router).serializeUrl(guard() as UrlTree)).toBe(HOME_FORBIDDEN);
    canManage.set(true);
    expect(guard()).toBeTrue();
  });
});
