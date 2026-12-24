/**
 * Native-federation REMOTE entrypoint for hugmesh-home-ui.
 *
 * `initFederation()` registers this remote with the native-federation runtime
 * so the host can resolve `loadRemoteModule('home', './Home')` at
 * runtime. Once federation wiring is complete, `./bootstrap` bootstraps the
 * standalone Angular dev-shell (AppComponent + HOME_ROUTES under /building).
 * In production the hugmesh.net host federates `./Home`
 * (HOME_ROUTES) directly without bootstrapping the shell.
 *
 * Errors are logged but NOT rethrown so a misconfigured federation init
 * does not hard-fail the dev shell.
 */
import { initFederation } from '@angular-architects/native-federation';

initFederation()
  .catch(err => console.error(err))
  .then(_ => import('./bootstrap'))
  .catch(err => console.error(err));
