# Roadmap

Development plan for LinuxAndroidEnv. Work is incremental: each phase ends with something usable and is delivered through small Pull Requests that follow [`REGLAS.md`](./REGLAS.md).

## Planned apps

| # | App | Purpose |
|---|---|---|
| 1 | **Notes** | Obsidian-like note taking (Markdown, links between notes), synced everywhere |
| 2 | **Files** | Sync of all files between devices |
| 3 | **Finance** | Expense tracking and financial management |
| 4 | **Reminders** | Tasks and reminders that notify on every device |
| 5 | **Calendar** | Events and agenda synced across devices |
| 6 | **Alarms** | Alarms synced across devices; based on an existing Ionic app (see below) |
| 7 | **Fitness** | Weight and body mass index over time, workouts and routines |

**Cross-cutting requirement:** notifications must reach **both** the PC and the Android phone. This is a core engine service, not a per-app feature. Until it exists, apps only show alerts while they are open.

## Guiding decisions

- **One sync protocol.** Apps only talk to the engine through one shared sync protocol. No app implements sync on its own.
- **Finance before the engine.** The Finance mobile app was built first, because it is useful without the engine: it keeps its data in its own database. The engine is the next work, in the order of Phase 1, and the Finance desktop app waits until it is more advanced.
- **Fitness also before the engine.** Its mobile app was built early for the same reason as Finance. Its sync and its desktop app wait for the engine.
- **Every app is a separate project.** Each app lives in `apps/<app>/` with its own `desktop/` (JavaFX) and `mobile/` (Ionic-Angular) projects, created from `templates/`. Projects do not share code; this means more code, which is an accepted trade-off.
- **Offline-first.** Every app keeps its data in its own SQLite database, works without a connection and syncs when it can. This requires a conflict resolution strategy (decided in Phase 1).
- **Notifications are self-hosted.** Android delivery must not depend on Google services (Phase 2 evaluates a persistent connection and UnifiedPush).
- **Alarms start from an existing app.** The author already has an Ionic alarms app in a separate repository (MyAlarm, hosted in a separate GitHub repository). It will be forked into this repository and adapted to the sync engine and the notification service, instead of being rewritten.
- **App order: Finance → Notes → Files → Reminders → Calendar → Alarms.** Alarms could move earlier since a working app already exists.
- **Order of the first three apps: Finance → Notes → Files.** Finance validates the sync model with structured data, Notes with text, and Files (large binaries, chunking, resumable transfers) is the hardest, so it comes last.

---

## Phase 0 — Foundation

Goal: a repository where anyone can build, test and contribute.

- [x] Repository layout: `engine/`, `apps/`, `templates/`, `docs/`.
- [x] CI for every component: format, lint, unit tests, build (Java, TypeScript).
- [ ] Branch protection on `main` (PR and issue templates and `CONTRIBUTING.md` are done; branch protection must be set on GitHub).
- [x] `CHANGELOG.md` and `docs/adr/` with the first ADRs (tech stack, license).
- [x] Docker Compose with the engine and its SQLite volume (image build not yet verified).
- [x] Hello-world skeletons: Spring Boot service, JavaFX window, Ionic app, each with passing tests; both app templates open a local SQLite database.

**Done when:** a PR on any component runs CI green and `docker compose up` starts the engine.

## Phase 1 — Engine core

Goal: devices can securely connect and exchange data.

Order of the work, with the design of [ADR 0003](./docs/adr/0003-sync-model.md):

1. **Database and basic sync.** Tables of the engine, and sending and receiving changes without duplicates when the connection fails.
2. **Conflicts.** Merge what was edited on two devices at the same time, without losing anything.
3. **Pairing and encryption.** Code or QR to pair a device, and TLS. It needs its own ADR first (0005), which must decide whether the engine is reachable only in the home network or also from outside.
4. **Finance on the phone.** Connect the mobile app, including the data created before sync existed. Its items are in the [Finance roadmap](./apps/finance/ROADMAP.md).

Until step 3 is done, the engine must only accept connections from its own computer, because nothing protects the data yet. Step 1 starts with this: today the server and its Docker port are open to the whole network, which is harmless only because there is no data.

- [ ] Data model and versioned DB migrations.
- [ ] Authentication and device pairing (QR code / pairing code); encrypted transport (TLS).
- [ ] Sync protocol design documented in `docs/` (changes feed, per-device cursors, offline queue).
- [ ] Conflict resolution implementation, as decided in [ADR 0003](./docs/adr/0003-sync-model.md).
- [ ] Generic sync API usable by any app (per-app data namespaces).
- [ ] Protocol specification precise enough for each app to implement its own client (no shared client libraries), with language-neutral conformance test cases.
- [ ] Unit tests for protocol, conflict handling and storage; basic integration test with SQLite.

**Done when:** two test clients can pair, make offline edits and converge to the same state.

## Phase 2 — Notifications (PC + Android)

Goal: every notification reaches the desktop **and** the phone.

- [ ] Notification service in the engine: create, store, deliver, mark as read (read state syncs across devices).
- [ ] Real-time delivery channel to connected devices (WebSocket or similar) with retry and queueing for offline devices.
- [ ] Android delivery while the app is closed: evaluate persistent foreground connection vs. UnifiedPush; record the decision in an ADR.
- [ ] Desktop delivery: native system notifications and tray integration in JavaFX (Linux, Windows, macOS).
- [ ] User preferences: per-app and per-device enable/disable, quiet hours.
- [ ] Tests for routing, delivery, offline queueing and de-duplication.

**Done when:** an event raised on the engine appears on the laptop and the phone, and dismissing it on one clears it on the other.

## Phase 3 — Notes app

Goal: daily-usable note taking, synced between PC and Android.

- [ ] Note model: Markdown content, title, tags, folders, timestamps.
- [ ] Desktop (JavaFX) and mobile (Ionic-Angular) editors with Markdown preview.
- [ ] Links between notes (`[[wiki-links]]`) and backlinks.
- [ ] Full-text search.
- [ ] Offline editing and sync with conflict handling suited to text.
- [ ] Reminder notifications through the Phase 2 service.
- [ ] Import/export of plain Markdown files.

**Done when:** a note edited offline on one device shows up correctly on the other, with no data loss.

## Phase 4 — Finance app (in progress)

Goal: track expenses and understand spending.

The detailed list of what is done and what is left is in the [Finance roadmap](./apps/finance/ROADMAP.md).

- [x] First version of the mobile app, running on Android without sync.
- [x] Backup and restore of all the data.
- [ ] Import and export of transactions as CSV.
- [ ] Desktop app, once the engine is more advanced.
- [ ] Sync through the engine and alerts through the notification service.

**Done when:** expenses entered on the phone appear on the desktop, and exceeding a budget notifies both devices.

## Phase 5 — Files app

Goal: keep chosen folders in sync across devices.

- [ ] Sync folder selection per device.
- [ ] Chunked, resumable, integrity-checked transfers for large files.
- [ ] File watcher on desktop; efficient scanning on Android.
- [ ] Delta/deduplicated storage to save bandwidth and space.
- [ ] File conflict handling (conflicted copies) and trash/versioning.
- [ ] Transfer progress and error notifications.
- [ ] Storage quota and cleanup on the server.

**Done when:** a folder syncs both ways between laptop and phone, including large files and interrupted transfers.

## Phase 6 — Reminders app

Goal: tasks and reminders that reach every device.

- [ ] Model: reminders with due date/time, repeat rules, completion state, lists.
- [ ] Desktop (JavaFX) and mobile (Ionic-Angular) apps.
- [ ] Delivery through the Phase 2 notification service, with snooze and complete actions that sync across devices.
- [ ] Recurring reminders and time zone handling.
- [ ] Integration with Notes (link a reminder to a note) and Calendar (show reminders in the agenda).

**Done when:** a reminder created on one device fires on both devices and completing it on one clears it on the other.

## Phase 7 — Calendar app

Goal: a synced agenda.

- [ ] Model: calendars, events, all-day events, recurrence, time zones.
- [ ] Day, week and month views on desktop and mobile.
- [ ] Event notifications through the notification service.
- [ ] Import/export of iCalendar (`.ics`).
- [ ] Optional two-way sync with external calendars (CalDAV), to be decided in an ADR.

**Done when:** an event created on one device appears on the other and notifies on both.

## Phase 8 — Alarms app

Goal: bring the author's existing Ionic alarms app into the suite.

- [ ] Fork the existing alarms repository into this repository (as `apps/alarms/mobile`), keeping its history and license compatibility (GPL-3.0).
- [ ] Review the fork against `REGLAS.md`: Clean Code, unit tests, English-only code and docs.
- [ ] Define the alarm data model and sync it through the engine.
- [ ] Desktop (JavaFX) counterpart.
- [ ] Reliable alarm firing on Android (exact alarms, battery optimizations) and on desktop.
- [ ] Alarm state (enabled, snoozed, dismissed) syncs across devices; dismissing on one stops the other.

**Done when:** an alarm created on any device rings on both and dismissing it on one silences the other.

## Phase 9 — Fitness app (in progress)

Goal: record physical progress and exercise.

The detailed list of what is done and what is left is in the [Fitness roadmap](./apps/fitness/ROADMAP.md).

- [x] First version of the mobile app, running on Android without sync.
- [ ] Desktop app, once the engine is more advanced.
- [ ] Sync through the engine and reminders through the notification service.

**Done when:** a workout or a weight added on the phone appears on the desktop.

## Phase 10 — Hardening and release

- [ ] Security review (pairing, encryption, authorization).
- [ ] Performance review of the engine under load.
- [ ] Packaging: installers for Linux, Windows and macOS; Android APK/AAB.
- [ ] Backup and restore of the server database.
- [ ] Complete user and self-hosting documentation.
- [ ] First tagged release.

## Future ideas

- iOS apps (Ionic-Angular allows reuse).
- Optional end-to-end encryption of all user data (requires moving merges to the clients, see [ADR 0003](./docs/adr/0003-sync-model.md)).
- Additional apps (contacts, clipboard sharing).

---

Status legend: unchecked items are pending. Update this file in the same PR that completes an item.
