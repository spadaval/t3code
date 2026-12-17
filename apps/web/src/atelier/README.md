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

Choose **Set up Atelier** in the sidebar or **Settings → General → Atelier Desk**
and enter your trusted Desk origins. On each
[Desk](https://github.com/spadaval/atelier/blob/master/docs/architecture/desk.md#cross-origin-reads)
allow `t3code://app` in `read_origins` for API requests. The native views need
no framing permission. Keep the Desk on a different origin from the web app.

## Navigate Atelier

- **Needs you** collects pending decisions, proposals and waiting conversations.
  **Atelier** lists projects across connected Desks.
- A linked project opens its Desk without requiring a thread. Expand a mission
  to reach the lead, current work and associated conversations. Other threads
  keep their usual T3 controls. Use the **…** menu next to Desk to turn **Group conversations by mission**
  on or off for that project. The full list also returns if mission data is unavailable.
- Projects match by repository identity. Use the project selector in Atelier
  settings to link a project explicitly when the match is ambiguous.
- Open a mission to browse work, conversations, documents and activity.
  **Start work** prepares a draft for you to review and send. If multiple
  workspaces match, choose one first. An existing draft keeps its text.
- From a conversation, open **Desk** in the right panel for context. Actions
  that change records, including answering decisions, open the trusted Desk
  in your browser.

## Maintain the fork

Rebase onto the official tag for the Nightly version you run. Update
`build.ts` after testing compatibility. The version is displayed in settings.
The type-only files in `desk-api/` come from `desk/src/api/` at
`spadaval/atelier@c06d9e2d05ed341a9847c5c2c0e690b69c12b227`. Refresh the
corresponding types when their API changes. The web build needs no Atelier checkout.

From `apps/web` run the focused tests separately.

```sh
./node_modules/.bin/vp test run src/atelier/*.test.ts src/atelier/chat/chat.test.ts
./node_modules/.bin/vp test run src/atelier/*/*.browser.test.tsx
```
