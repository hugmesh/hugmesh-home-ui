/**
 * Angular bootstrap for the home-ui DEV SHELL. Mounts {@link AppComponent}
 * with the HOME_ROUTES under the `/building` prefix so the remote is
 * browsable standalone via `ng serve home`.
 *
 * In production this file is NOT loaded — the hugmesh.net host
 * federates `./Home` (HOME_ROUTES) directly at the /building mount.
 *
 * {@link provideHttpClient} with `withFetch()` (the fetch-backed HttpClient) is required:
 * {@link HomeService} reads /bff/home/me through HttpClient.
 */
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { homeAuthInterceptor } from './app/home-auth.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([homeAuthInterceptor])),
  ],
}).catch((err) => console.error(err));
