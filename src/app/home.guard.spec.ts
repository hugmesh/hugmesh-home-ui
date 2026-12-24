import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { HOME_FORBIDDEN, homeGuard } from './home.guard';
import { SessionService } from './session.service';

describe('homeGuard', () => {
  const canUseHome = signal(false);

  beforeEach(() => {
    canUseHome.set(false);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SessionService, useValue: { canUseHome } }],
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
});
