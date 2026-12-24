# Roadmap

Development plan for LinuxAndroidEnv. Work is incremental: each phase ends with something usable and is delivered through small Pull Requests that follow [`REGLAS.md`](./REGLAS.md).

## Planned apps

| # | App | Purpose |
|---|---|---|
| 1 | **Notes** | Obsidian-like note taking (Markdown, links between notes), synced everywhere |
| 2 | **Files** | Sync of all files between devices |
| 3 | **Finance** | Expense tracking and financial management |

**Cross-cutting requirement:** notifications must reach **both** the PC and the Android phone. This is a core engine service, not a per-app feature, and it is built before the apps.

## Guiding decisions

- **Engine first.** Apps only talk to the engine through one shared sync protocol. No app implements sync on its own.
- **Offline-first.** Every app works without a connection and syncs when it can. This requires a conflict resolution strategy (decided in Phase 1).
- **Notifications are self-hosted.** Android delivery must not depend on Google services (Phase 2 evaluates a persistent connection and UnifiedPush).
- **Suggested app order: Notes → Finance → Files.** Notes validates the sync model with text, Finance with structured data, and Files (large binaries, chunking, resumable transfers) is the hardest, so it comes last. This differs from the order listed by the owner; it can be changed.

---

## Phase 0 — Foundation

Goal: a repository where anyone can build, test and contribute.

- [ ] Repository layout: `engine/`, `desktop/`, `mobile/`, `docs/`.
- [ ] CI for every component: format, lint, unit tests, build (Rust, Java, TypeScript).
- [ ] Branch protection on `main`, PR template, issue templates, `CONTRIBUTING` pointer to `REGLAS.md`.
- [ ] `CHANGELOG.md` and `docs/adr/` with the first ADRs (tech stack, license).
- [ ] Docker Compose with the engine and PostgreSQL 18.
- [ ] Hello-world skeletons: Rust service, JavaFX window, Ionic app, each with one passing test.

**Done when:** a PR on any component runs CI green and `docker compose up` starts the engine and database.

## Phase 1 — Engine core

Goal: devices can securely connect and exchange data.

- [ ] Data model and versioned DB migrations.
- [ ] Authentication and device pairing (QR code / pairing code); encrypted transport (TLS).
- [ ] Sync protocol design documented in `docs/` (changes feed, per-device cursors, offline queue).
- [ ] Conflict resolution strategy (ADR) and implementation.
- [ ] Generic sync API usable by any app (per-app data namespaces).
- [ ] Shared client libraries/specs for Java and TypeScript, kept consistent with the protocol docs.
- [ ] Unit tests for protocol, conflict handling and storage; basic integration test with PostgreSQL.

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

## Phase 4 — Finance app

Goal: track expenses and understand spending.

- [ ] Model: accounts, categories, transactions, budgets; exact decimal handling for money (no floating point).
- [ ] Quick expense entry on mobile and full management on desktop.
- [ ] Monthly summaries, per-category reports and charts.
- [ ] Budget limits with alerts through the notification service.
- [ ] Recurring transactions and reminders.
- [ ] CSV import/export.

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

## Phase 6 — Hardening and release

- [ ] Security review (pairing, encryption, authorization).
- [ ] Performance review of the engine under load.
- [ ] Packaging: installers for Linux, Windows and macOS; Android APK/AAB.
- [ ] Backup and restore of the server database.
- [ ] Complete user and self-hosting documentation.
- [ ] First tagged release.

## Future ideas

- iOS apps (Ionic-Angular allows reuse).
- Optional end-to-end encryption of all user data.
- Additional apps (calendar, contacts, clipboard sharing).

---

Status legend: unchecked items are pending. Update this file in the same PR that completes an item.
