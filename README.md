# LinuxAndroidEnv

An open-source suite of apps to keep your important data **synchronized between your computer and your phone**, built around a single, self-hosted sync engine.

## Why

Existing tools such as KDE Connect are very good but limited, and most alternatives work in isolation: each one implements sync in its own way. This project takes a different approach: **one sync engine, one protocol, and a family of apps** that all share it, so every app behaves consistently and you keep full control of your data on your own server.

## Features (goals)

- Self-hosted: you run the server, you own the data.
- One suite of apps, each with a **desktop** and a **mobile** counterpart.
- Desktop: Linux, Windows and macOS.
- Mobile: Android (iOS may follow in the future).
- A lightweight sync engine built with Spring Boot: one container, no database server.
- Offline-first: every app keeps its data in its own local SQLite database.
- Free and open source under GPL-3.0.

## Planned apps

1. **Notes** — Obsidian-like note taking.
2. **Files** — file synchronization.
3. **Finance** — expense tracking.
4. **Reminders** — tasks and reminders.
5. **Calendar** — events and agenda.
6. **Alarms** — alarms synced across devices (based on an existing Ionic app).
7. **Fitness** — weight, workouts and routines.

Notifications from all apps are delivered to both the desktop and the Android phone. See [`ROADMAP.md`](./ROADMAP.md) for the development plan.

## Architecture

```
┌──────────────────┐        ┌──────────────────┐
│  Desktop apps    │        │   Mobile apps    │
│  JavaFX          │        │  Ionic + Angular │
│  Linux/Win/macOS │        │  Android (iOS?)  │
│  local SQLite    │        │  local SQLite    │
└────────┬─────────┘        └────────┬─────────┘
         │      sync protocol        │
         └──────────────┬────────────┘
                        ▼
              ┌───────────────────┐
              │   Sync engine     │
              │   Spring Boot     │
              │   (Docker)        │
              └─────────┬─────────┘
                        ▼
              ┌───────────────────┐
              │  SQLite file      │
              └───────────────────┘
```

| Component | Technology | Why |
|---|---|---|
| Desktop apps | JavaFX | Cross-platform: Linux, Windows, macOS |
| Mobile apps | Ionic + Angular | Cross-platform, Android now and iOS later |
| Sync engine | Spring Boot (Java) | Productive, and the same language as the desktop apps |
| Deployment | Docker | Simple self-hosting on your own server |
| Storage | SQLite, in the engine and inside every app | Reliable, no server to run; enough for personal use |

## Repository layout

```
.
├── engine/     # Spring Boot sync engine
├── apps/       # One folder per app, each with separate desktop/ (JavaFX) and mobile/ (Ionic-Angular) projects
├── templates/  # Starter projects (desktop, mobile) to copy when creating a new app
├── docs/       # Architecture, protocol, ADRs
├── REGLAS.md   # Project rules (mandatory)
├── ROADMAP.md  # Development plan
├── CONTRIBUTING.md
└── README.md
```

## Status

Early stage: the foundation is in place and the [Finance](./apps/finance) and [Fitness](./apps/fitness) mobile apps have a first version that runs on Android and does not sync yet. See [`ROADMAP.md`](./ROADMAP.md).

## Contributing

Please read [`REGLAS.md`](./REGLAS.md) before contributing. In short:

1. Code follows Clean Code standards.
2. Every process has unit tests.
3. All changes go through a Pull Request.
4. Everything is documented.

All code and documentation are written in **English**.

## License

Licensed under the [GNU General Public License v3.0](https://www.gnu.org/licenses/gpl-3.0.html) (GPL-3.0).
