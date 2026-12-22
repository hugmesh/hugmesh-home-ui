import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeForbiddenComponent } from './home-forbidden.component';

describe('HomeForbiddenComponent', () => {
  async function setup(): Promise<ComponentFixture<HomeForbiddenComponent>> {
    await TestBed.configureTestingModule({ imports: [HomeForbiddenComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HomeForbiddenComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('announces the denial in a role="alert" and says what to ask for', async () => {
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    const alert = el.querySelector('[role="alert"]')!;
    expect(alert).not.toBeNull();
    expect(alert.textContent).toContain('access');
    expect(alert.textContent).toContain('home role');
  });

  it('labels the alert by its heading', async () => {
    const fixture = await setup();
    const el = fixture.nativeElement as HTMLElement;
    const alert = el.querySelector('[role="alert"]')!;
    const title = el.querySelector('#home-forbidden-title')!;
    expect(alert.getAttribute('aria-labelledby')).toBe('home-forbidden-title');
    expect(title.textContent).toContain("You don't have access");
  });
});
