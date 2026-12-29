# ADR 0001: Technology stack

- Status: Partially superseded by [ADR 0004](./0004-spring-boot-and-sqlite.md) (sync engine and storage)
- Date: 2026-12-24

## Context

The project needs apps for desktop (Linux, Windows, macOS) and mobile (Android, possibly iOS later), all sharing one self-hosted sync engine.

## Decision

- **Sync engine:** Rust, for efficiency; served over HTTP with axum; deployed with Docker.
- **Storage:** PostgreSQL 18.
- **Desktop apps:** JavaFX (Maven), for cross-platform support.
- **Mobile apps:** Ionic-Angular with Capacitor, for cross-platform support. The JavaScript package manager is **pnpm** (not npm).

## Consequences

- Three toolchains to maintain, each with its own formatter, linter and test framework (see `REGLAS.md`).
- Sync logic lives only in the engine and is shared through one protocol.
- Java 25 (an LTS release) and JavaFX 25 are the required versions for the desktop apps.
