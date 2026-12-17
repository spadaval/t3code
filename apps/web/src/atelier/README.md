# Atelier in T3 Code Nightly

This fork reads Atelier Desk data in the sidebar, chat, thread, project and
mission views. It runs as the desktop app’s custom frontend with the same
permissions as the desktop app. Use only a checkout you trust.

## Run the web app

Install Vite+ and follow [the repository setup](../../../../docs/operations/00_development.md).
From the root of the fork, run

```sh
vp i --frozen-lockfile
cd apps/web
T3CODE_DEV_WEB_HOST=127.0.0.1 PORT=5733 ./node_modules/.bin/vp dev
```

In Nightly choose **View → Use Custom Frontend…**, enter
`http://127.0.0.1:5733/` and check the fingerprint printed by Vite.
Stop any old script injector before switching. Only one frontend runs at a
time. If a login service already runs this checkout, just edit the source.
Vite picks up changes directly. The desktop supplies the backend.

Open Atelier in the sidebar and enter your trusted Desk origins. On each
[Desk](https://github.com/spadaval/atelier/blob/master/docs/architecture/desk.md#cross-origin-reads)
allow `t3code://app` in `read_origins` for API requests and in `embed_origins`
for framed pages. Only grant access to trusted origins. Keep the Desk on a
different origin from the web app.

## Maintain the fork

Rebase onto the official tag for the Nightly version you run. Update
`build.ts` after testing compatibility. The version is displayed in settings.
The type-only files in `desk-api/` come from `desk/src/api/` at
`spadaval/atelier@ec1d661396dd39649761d1e4393bbc644270de97`. Refresh the
corresponding types when their API changes. The web build needs no Atelier checkout.

From `apps/web` run the focused tests separately.

```sh
./node_modules/.bin/vp test run src/atelier/*.test.ts src/atelier/chat/chat.test.ts
./node_modules/.bin/vp test run src/atelier/*/*.browser.test.tsx
```
