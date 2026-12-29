# Contributing

Read [`REGLAS.md`](./REGLAS.md) first: it defines the mandatory rules (Clean Code, unit tests, Pull Requests, documentation). All code and documentation are written in English.

## Project structure

Every app is a **separate project**, and each app has its own desktop and mobile projects: `apps/<app>/desktop` and `apps/<app>/mobile`. Projects do not share code or build files; they only share the sync protocol exposed by the engine. New projects start from `templates/desktop` and `templates/mobile`.

## Local setup

| Project | Requirements | Commands (from the project folder) |
|---|---|---|
| `engine/` | JDK 25 | `./mvnw spotless:apply` (format), `./mvnw verify` (tests, format check, Checkstyle, SpotBugs), `./mvnw spring-boot:run` |
| `templates/desktop/` and each `apps/<app>/desktop` | JDK 25 | `./mvnw spotless:apply` (format), `./mvnw verify` (tests, format check, Checkstyle, SpotBugs), `./mvnw javafx:run` |
| `templates/mobile/` and each `apps/<app>/mobile` | Node.js 22+, pnpm | `pnpm install`, `pnpm run format:check`, `pnpm run lint`, `pnpm test --no-watch`, `pnpm run build` |

The engine stores its data in the SQLite file named by `ENGINE_DATABASE_PATH` (default: `engine.db` in the current folder). The desktop template uses `~/.linuxandroidenv/desktop.db`; the mobile template uses the internal storage of the app and opens no database in a browser. Rename both databases when creating an app from the templates.

Run the engine with Docker, which keeps the database in the `engine-data` volume:

```bash
cp .env.example .env   # then edit the values if needed
docker compose up --build
curl http://localhost:8080/health
```

CI runs the same checks on every Pull Request.
