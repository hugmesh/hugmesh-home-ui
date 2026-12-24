import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Standalone dev shell for the Home remote. Only used when this remote is run
 * on its own (`ng serve home`); in production the hugmesh.net host
 * federates `./Home` (HOME_ROUTES) directly and mounts them at /building —
 * this shell is not loaded.
 */
@Component({
  selector: 'hug-home-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}
