# hugmesh-home-ui

The Angular app for **home and building management** on a HugMesh domain. It is a native-federation remote: the host shell loads it and mounts it at `/building`, and it is served by nginx on port 8080 from this repo's image.

It never talks to Home Assistant. Everything goes through the home BFF (`hugmesh-home-bff-api`), which signs the person in with the mesh's Casdoor and decides which rooms they may use. The design is in `docs/HOME-BUILDING.md` of `hugmesh-generator`.

```
browser or wall terminal -> host shell -> /building (this remote) -> /bff/home/** -> home BFF -> Home Assistant
```

## What it shows

- **Your rooms** (`/building`): the buildings the signed-in person may use, each with its postal address and its rooms floor by floor (the floors come from Home Assistant), read from `GET /bff/home/buildings`. Admins and superadmins see every building of the domain, and the rooms that are in no building yet under **Unassigned**.
- **Buildings and addresses** (`/building/buildings`, for building managers and administrators): a manager names the buildings they look after and gives their postal address. An administrator does that for any building, adds one before its rooms are labelled in Home Assistant, and removes one (its rooms and people stay).
- **Who can use each room** (`/building/access`, for building managers and administrators): pick a room, see who can use it, add someone by username or take them out. A manager sees the buildings they look after and gives out single rooms; an administrator sees every building and can also give out a whole one. A change counts at once. Someone who has no role that opens this app yet is marked, because the room does nothing for them until an administrator gives them one.
- **No access** (`/building/forbidden`): a plain screen that says which role to ask for, instead of a bare error.

Rooms, devices, scenes, cameras and the kiosk screen follow the plan in the design.

## Roles

The UI hides what a role cannot use; the BFF is what refuses it.

| Role | Sees |
|---|---|
| `home` | the app, for the rooms they are given |
| `home_manager` | the app, and the buildings they look after |
| `home_camera` | camera feeds (with the room grant) |
| `home_kiosk` | a wall terminal's own account, one room |
| `admin`, `superadmin` | everything in their domain |

## Develop

```
npm install
npm start        # ng serve home: the dev shell, browsable on its own
npm test         # headless Chrome (set CHROME_BIN if it is not on the path)
npm run build    # production build; dist/home/browser/remoteEntry.json exposes ./Home
```

The remote's name (`home`) and its exposed module (`./Home`) are what the host's `loadRemoteModule()` and the federation module row depend on, so they must not change.

## Configuration

`globalThis.__HUG_HOME_URL__` lets the host point the app at another BFF origin; the default is the same origin, where the gateway proxies `/bff/home/**`.

## Status

The rooms page with buildings, floors and addresses, the buildings page, the room access page, the role flags and the guards. The federation module row and the gateway routes are added in `hugmesh-generator` and `hugmesh-federation-api`.
