# Finance — mobile app

Ionic-Angular app of [Finance](../README.md). Its data stays in the internal SQLite database of the app.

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

The APK is a debug build signed with the local debug key. Uninstalling the app deletes its data, so save a backup first (More → Backup), and Android backup is disabled so that financial data does not leave the phone.

Payment reminders use `@capacitor/local-notifications` (MIT): Android shows them without a server or Google services. They are not exact alarms, so that the app does not need that permission. The plugin asks for JDK 21, and `android/build.gradle` makes it use the JDK of the build.

The reminder to add expenses is a small plugin of this app, `ExpenseReminderPlugin.java`, because the other one cannot repeat it only during some hours, and its repeated notifications make no sound while the previous one is still there. Each reminder schedules the next one with an alarm that is not exact, so it can be some minutes late. `ReminderHours.java` calculates the times; its tests run in `pnpm run android:build`. The settings are in the preferences of the app, not in the database, because they are needed while it is closed. Some phones stop the reminders to save battery: if that happens, allow the app to use the battery without restrictions.

The shortcuts of the app icon are in `res/xml/shortcuts.xml`, and `app-shortcuts.service.ts` has the page that each one opens. Change both together.

Backups are saved with the file picker of Android through `BackupFilePlugin.java`, a small plugin of this app, so it needs no storage permission and no dependency. They are restored with a normal file input.

## Structure

Each folder in `src/app` holds one feature: its types, its repository (SQL) and its pages.

- `database/`: access to SQLite and versioned migrations. Repositories depend on the abstract `Database`, so the tests run the real SQL in an in-memory database (`src/testing`).
- `shared/`: money, dates and form helpers.

The app has no NgModules and no `zone.js`:

- Each component imports the Ionic components it uses from `@ionic/angular`, and `IonRouterLink` if it has a `routerLink`. Do not use `IonicModule` or `@ionic/angular/lazy`: Ionic will remove them.
- Angular only updates the screen when a signal changes, so what a template shows must be in signals.
- An icon must be in `icons.ts`; otherwise it is not shown.

To change the schema, add a migration at the end of `database/migrations.ts`. Never edit a released one.

## SQLite in the browser

`pnpm start` uses `jeep-sqlite`, which keeps the data in IndexedDB. It is only a development aid: production builds do not include it. `jeep-sqlite` bundles its own copy of `sql.js`, and the WebAssembly file must match it, so **`sql.js` is pinned to 1.11.0**. Only update it together with `jeep-sqlite`.
