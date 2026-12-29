# Finance — mobile app

Ionic-Angular app of [Finance](../README.md). Its data stays in the internal SQLite database of the app.

## Commands

Requires Node.js 22.13+ (the tests use its built-in SQLite) and pnpm.

| Command                                  | Purpose                                |
| ---------------------------------------- | -------------------------------------- |
| `pnpm install`                           | Install the dependencies               |
| `pnpm start`                             | Run the app at <http://localhost:4200> |
| `pnpm test --no-watch`                   | Unit tests                             |
| `pnpm run lint`, `pnpm run format:check` | Lint and format check                  |
| `pnpm run build`                         | Production build for a device          |

The Android project has not been created yet.

## Structure

Each folder in `src/app` holds one feature: its types, its repository (SQL) and its pages.

- `database/`: access to SQLite and versioned migrations. Repositories depend on the abstract `Database`, so the tests run the real SQL in an in-memory database (`src/testing`).
- `shared/`: money, dates and form helpers.

To change the schema, add a migration at the end of `database/migrations.ts`. Never edit a released one.

## SQLite in the browser

`pnpm start` uses `jeep-sqlite`, which keeps the data in IndexedDB. It is only a development aid: production builds do not include it. `jeep-sqlite` bundles its own copy of `sql.js`, and the WebAssembly file must match it, so **`sql.js` is pinned to 1.11.0**. Only update it together with `jeep-sqlite`.
