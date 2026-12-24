// Native-federation config for the "home" remote.
//
// The shareAll args + RxJS skip list live in ./federation-base.js (copied
// BYTE-IDENTICAL from the hugmesh.net host, like every other HugMesh
// remote) so this remote's federation surface can't drift from the host. The
// remote name ("home") and the exposed module key ("./Home") are the
// contract the host's loadRemoteModule() depends on AND the contract the
// federation-api home module row already points at:
//   remote_entry_url = http://hugmesh-home-ui:8080/remoteEntry.json
//   metadata.mountAt = /building   metadata.requiresRole = home   visibility = internal
// So the remoteEntry.json emitted by the production build MUST expose ./Home,
// and the container MUST serve it on :8080 (see Dockerfile + nginx.conf).
const { hugmeshRemote } = require('./federation-base');

module.exports = hugmeshRemote({
  name: 'home',
  exposes: {
    './Home': './src/app/home.routes.ts',
  },
});
