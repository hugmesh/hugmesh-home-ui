import { Component } from '@angular/core';

/**
 * The within-home privilege-boundary screen, reached when the route guard denies activation.
 * It is not an auth failure (the host already signed the person in), so it explains the
 * missing role instead of bouncing to /login.
 */
@Component({
  selector: 'hug-home-forbidden',
  standalone: true,
  templateUrl: './home-forbidden.component.html',
  styleUrl: './home-forbidden.component.scss',
})
export class HomeForbiddenComponent {}
