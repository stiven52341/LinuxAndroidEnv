# Fitness roadmap

What is done and what is left in the Fitness app. The plan of the whole project is in the [main roadmap](../../ROADMAP.md). Update this file in the same change that completes an item.

**Now:** the mobile app works on Android, without sync. **Next:** sync, when the engine is ready ([Phase 1](../../ROADMAP.md#phase-1--engine-core)), and then the desktop app.

## Done (mobile)

- [x] Welcome page with date of birth, height and weight, and the body mass index.
- [x] Weight over time, with a chart, the history and the changes.
- [x] Reminder to be weighed again, on the phone and inside the app.
- [x] Timer for workouts, with pauses, that survives closing the app.
- [x] Distance and pace of runs and walks measured with the GPS, also with the screen off, without Google services.
- [x] Workouts by month: add, edit and delete, with duration, distance, pace and notes.
- [x] Routines with exercises and days of the week, and exercises marked as done in the gym.
- [x] What is planned for today and what was done this week.
- [x] Backup of all the data in a file, and its restoration, also in a new phone. The file is not encrypted.
- [x] Kilograms or pounds, and centimeters or feet.
- [x] Internal SQLite database with versioned migrations, exact measures, light and dark themes, unit tests with the real SQL and a CI job that builds the APK.

## To do

### 1. Desktop app (JavaFX)

It waits until the sync engine is more advanced.

- [ ] Project created from the desktop template, with the [same data model](./README.md#data-model) and features.
- [ ] Restore the [backups](./README.md#backup-file) of the mobile app.

### 2. Sync (needs the engine, Phase 1)

- [ ] Sync between phone and desktop, as defined in [ADR 0003](../../docs/adr/0003-sync-model.md). A routine or a workout syncs as one record with its exercises.
- [ ] Upload the data created before sync existed.

### 3. Notifications (needs Phase 2)

- [ ] Reminder to be weighed on every device. Today only the phone reminds.

## Ideas, not decided

- Target weight.
- Reminders of the planned routines.
- Progress of each exercise over time.
- Body measurements and photos.
- Map of the route. It needs to store where the user was.
- Exercises measured by time instead of reps, and changing their order.
- Distances in miles.

## Done when

A workout or a weight added on the phone appears on the desktop.
