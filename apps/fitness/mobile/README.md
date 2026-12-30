# Fitness — mobile app

Ionic-Angular app of [Fitness](../README.md). Its data stays in the internal SQLite database of the app.

## Commands

Requires Node.js 24.15+ (Capacitor and Angular need it, and the tests use its built-in SQLite) and pnpm.

| Command                                  | Purpose                                |
| ---------------------------------------- | -------------------------------------- |
| `pnpm install`                           | Install the dependencies               |
| `pnpm start`                             | Run the app at <http://localhost:4200> |
| `pnpm test --no-watch`                   | Unit tests                             |
| `pnpm run lint`, `pnpm run format:check` | Lint and format check                  |
| `pnpm run build`                         | Production build for a device          |

## Android

Requires JDK 25 and the Android SDK (platform 37), found through `ANDROID_HOME`. Android 8 (API 26) is the oldest supported version.

```bash
pnpm run android:build    # builds the web app, copies it and creates the APK
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

The APK is a debug build signed with the local debug key. Uninstalling the app deletes its data, so save a backup first (Profile → Backup), and Android backup is disabled so that health data does not leave the phone.

The weigh-in reminder uses `@capacitor/local-notifications` (MIT): Android shows it without a server or Google services. It is not an exact alarm, so that the app does not need that permission. The plugin asks for JDK 21, and `android/build.gradle` makes it use the JDK of the build.

The distance is measured by `DistanceService.java`, a foreground service that reads the GPS of Android directly, because a web page stops when the screen is off and the usual plugins need Google services. It shows a notification while it runs, and the app asks for the location the first time that a run or a walk starts. `DistanceMeter.java` decides which positions count; its tests run in `pnpm run android:build`. In a browser the distance is not measured.

Some phones stop the location when the screen is off to save battery. If that happens, allow the app to use the battery without restrictions.

Backups are saved with the file picker of Android through `BackupFilePlugin.java`, a small plugin of this app, so it needs no storage permission and no dependency. They are restored with a normal file input.

## Structure

Each folder in `src/app` holds one feature: its types, its repository (SQL) and its pages.

- `profile/`: date of birth, height and units, and the welcome page. The guards send the user there until there is a profile.
- `weigh-ins/`: weight, body mass index, chart and reminder.
- `workouts/`, `routines/` and `timer/`: exercise done, planned and in progress. `exercises/` is what the first two share.
- `backup/`: copy of all the data in a file. It is also open without a profile, to restore it in a new phone.
- `tracking/`: access to the service that measures the distance.
- `today/`: first page, with what to do today.
- `database/`: access to SQLite and versioned migrations. Repositories depend on the abstract `Database`, so the tests run the real SQL in an in-memory database (`src/testing`).
- `shared/`: dates, durations, weights and form helpers.

The app has no NgModules and no `zone.js`:

- Each component imports the Ionic components it uses from `@ionic/angular`, and `IonRouterLink` if it has a `routerLink`.
- Angular only updates the screen when a signal changes, so what a template shows must be in signals.
- An icon must be in `icons.ts`; otherwise it is not shown.
- Inputs with `type="number"` use `[value]` and `(ionInput)`, never `ngModel`, which would turn the text into a floating point number.

To change the schema, add a migration at the end of `database/migrations.ts`. Never edit a released one.

## SQLite in the browser

`pnpm start` uses `jeep-sqlite`, which keeps the data in IndexedDB. It is only a development aid: production builds do not include it. `jeep-sqlite` bundles its own copy of `sql.js`, and the WebAssembly file must match it, so **`sql.js` is pinned to 1.11.0**. Only update it together with `jeep-sqlite`.
