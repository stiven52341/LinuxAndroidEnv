# ADR 0003: Data model, sync protocol and conflict resolution

- Status: Accepted
- Date: 2026-12-24
- Amended: 2026-12-29, storage details updated for SQLite ([ADR 0004](./0004-spring-boot-and-sqlite.md))

## Context

Every app must work offline and converge to the same state on every device. The constraints that shape the design are:

- **No silent data loss.** The same note may be edited on the laptop and the phone while both are offline.
- **Apps do not share code.** Each app has a JavaFX client and an Ionic-Angular client, so any logic placed in the clients is written and tested about twelve times (six apps, two platforms).
- **Device clocks are unreliable** and must not decide which edit survives.
- **The engine is generic.** Adding an app must not require new tables or endpoints.

## Decision

The engine is the authority. It stores generic versioned records, orders every change, and **merges conflicts on the server**. Clients only keep a local copy, a queue of pending changes and a cursor, all in the internal SQLite database of the app.

### 1. Data model

Everything that syncs is a **record**, identified by account, app (`notes`), collection (`note`) and a UUID created by the client, so records can be created offline. The content is a JSON object.

| Table | Purpose | Main columns |
|---|---|---|
| `accounts` | Data owner | `id`, `last_revision` |
| `devices` | Paired devices | `id`, `account_id`, `name`, `revoked_at` |
| `records` | Current state | `account_id`, `app`, `collection`, `id`, `revision`, `payload` (JSON text), `deleted` |
| `record_versions` | History, used as merge base and for recovery | record key, `revision`, `payload`, `deleted`, `device_id`, `created_at` |
| `mutations` | Changes already processed | `id`, `account_id`, `device_id`, record key, submitted `payload`, `result` |

**Revisions** are one increasing number per account. The engine increments `accounts.last_revision` in the same transaction that writes the record. SQLite runs one write transaction at a time, so revisions become visible in order and a device can never skip one.

The schema supports several accounts, although a typical installation has one.

### 2. Protocol

JSON over HTTPS, under `/v1`.

**Push** — `POST /v1/apps/{app}/mutations` sends a batch of pending changes. Each one has:

- `mutation_id`: UUID created by the client. Resending it returns the stored result, so retries are safe.
- `collection`, `record_id`.
- `base`: what the edit started from: a revision, the id of an earlier mutation from the same device, or nothing for a new record.
- `payload` (the full record), or `deleted: true`.

Each mutation is applied in its own transaction and gets its own result. Data that must change atomically belongs in a single record: a transfer between two finance accounts, for example.

| Result | Meaning | Client action |
|---|---|---|
| `applied` | The base was current | Store the new revision |
| `merged` | Combined with other changes | Adopt the returned record |
| `copied` | Could not be merged; both versions kept | Adopt both returned records |
| `rejected` | Invalid (unknown collection, too large) | Keep the change locally and show the error |

**Pull** — `GET /v1/apps/{app}/changes?since={cursor}&limit={n}` returns the current state of records changed after the cursor, in revision order, plus the next cursor. Each app on each device stores its own cursor and saves it in the same local transaction as the changes.

**Client rules**

1. Push before pulling. A pull never overwrites a record that has pending changes.
2. If the user edits a record while its push is in flight, the next mutation uses the previous `mutation_id` as its base. Using the returned revision instead would undo changes merged from other devices.
3. Preserve unknown payload fields, so an outdated client does not erase data written by a newer one.

Real-time messages (Phase 2) only tell a client to pull. Losing one never loses data.

### 3. Conflict resolution

If the base is the current revision, the change is applied. Otherwise the engine performs a **three-way merge** of the base, the current record and the submitted one:

| Situation | Outcome |
|---|---|
| Different fields changed | Both changes are kept |
| Same `text` field, separate lines | Merged line by line |
| Same `text` field, overlapping lines | The current record stays; the submitted version becomes a new "conflicted copy" record |
| Same non-text field, different values | The last change to reach the engine wins; the other stays in the history |
| Edited on one device, deleted on another | The edit wins and the record is kept |
| Base no longer in the history | Handled as overlapping text: both versions are kept |

Fields are merged by default as plain values. Each app declares its collections, and which of their fields are `text`, in a definition file that ships with the engine.

### 4. Retention

Old versions, processed mutations and deletion markers are kept for **180 days**. The current version of a live record is always kept. A device whose cursor is older than that receives `cursor_expired`: it pushes its pending changes, downloads everything again and drops local records that no longer exist on the server.

## Alternatives considered

- **Last write wins on whole records.** Simplest, but it silently discards offline edits.
- **CRDTs.** Excellent merging, even without a server. However, they need compatible implementations in Java and TypeScript, store extra metadata, and make the data hard to query. We already have a central server.
- **Merging in the clients.** The engine would only detect conflicts. The merge code would be duplicated in every client, and a bug in one could spread bad data to all devices.

## Consequences

- Merge logic is written and tested once, in the engine, and clients stay small.
- **The engine must be able to read the data.** This rules out end-to-end encryption, listed in the roadmap as a future idea, for merged records. Adding it later means moving the merge to the clients for encrypted collections. Until then, privacy relies on TLS and on the owner controlling the server.
- For non-text fields, a device that was offline for days can overwrite a newer value when it reconnects. The previous value can be recovered from the history.
- Writes are serialized for the whole engine, which is acceptable for personal use.
- History uses extra disk space, bounded by the retention period.

## Out of scope

- Authentication, pairing and TLS: ADR 0005.
- File contents: records will hold only the metadata of files. Transfer and storage of the contents get their own ADR in Phase 5.
- Notification delivery: Phase 2.
