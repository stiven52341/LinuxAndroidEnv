# Contributing

Read [`REGLAS.md`](./REGLAS.md) first: it defines the mandatory rules (Clean Code, unit tests, Pull Requests, documentation). All code and documentation are written in English.

## Local setup

| Component | Requirements | Commands (from the component folder) |
|---|---|---|
| `engine/` | Rust (stable) | `cargo fmt`, `cargo clippy --all-targets -- -D warnings`, `cargo test` |
| `desktop/` | JDK 25 | `./mvnw verify` (tests + Checkstyle), `./mvnw javafx:run` |
| `mobile/` | Node.js 22+ | `npm ci`, `npm run format:check`, `npm run lint`, `npm test -- --no-watch`, `npm run build` |

Run the engine and the database with Docker:

```bash
cp .env.example .env   # then edit the values
docker compose up --build
curl http://localhost:8080/health
```

CI runs the same checks on every Pull Request.
