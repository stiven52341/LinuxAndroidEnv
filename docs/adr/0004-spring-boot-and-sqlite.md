# ADR 0004: Spring Boot engine and SQLite storage

- Status: Accepted
- Date: 2026-12-29
- Supersedes: the sync engine and storage decisions of [ADR 0001](./0001-technology-stack.md)

## Context

ADR 0001 chose Rust and PostgreSQL 18 for the engine. The expected load is one person, or a few, with a handful of devices. Neither the performance of Rust nor a full database server is needed for that, and both add work: an extra language, and a second service to run, configure and back up.

Apps must also work offline, so each one needs a local store.

## Decision

- **Sync engine:** Spring Boot on Java 25, built with Maven and deployed with Docker.
- **Engine storage:** one SQLite file, accessed with JDBC. It lives in the `/data` Docker volume.
- **App storage:** every app keeps its data in its own internal SQLite database. Databases are never shared between apps, and each device only synchronizes through the engine.
  - Desktop: `sqlite-jdbc`.
  - Mobile: `@capacitor-community/sqlite`.

The sync model of [ADR 0003](./0003-sync-model.md) does not change.

### New dependencies

| Dependency | License | Used by |
|---|---|---|
| Spring Boot | Apache-2.0 | Engine |
| `sqlite-jdbc` | Apache-2.0 | Engine, desktop apps |
| `@capacitor-community/sqlite` | MIT | Mobile apps |
| `decimal.js` | MIT | Mobile apps that calculate decimal values |

## Consequences

- Two toolchains instead of three: the engine uses the same language, build and linters as the desktop apps.
- Self-hosting needs a single container and no database credentials.
- The engine uses more memory and starts more slowly than the Rust version would.
- SQLite allows one writer at a time. Writes wait for each other, which is acceptable for personal use. Only one engine instance can use the database file.
- The database runs in WAL mode, so copying only the `.db` file while the engine runs can lose recent changes. Backups must use SQLite's backup function or `VACUUM INTO`.
- SQLite has no exact decimal type. Money must be stored as an integer number of minor units (cents), and calculated with `decimal.js` (mobile) or `BigDecimal` (Java).
- Foreign keys are off by default in SQLite, so every connection must enable them.
- The mobile database only exists on a device. In a browser (`ng serve`) the app starts without it.
