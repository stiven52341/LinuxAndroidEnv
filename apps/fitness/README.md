# Fitness

Record of physical progress: weight, workouts and routines.

See the [roadmap](./ROADMAP.md) for what is done and what is left.

| Project | Status |
|---|---|
| [`mobile/`](./mobile) | First version, without sync |
| `desktop/` | Not started |

## What it does

- **Welcome**: the first time, it asks for the date of birth, height and weight, and calculates the body mass index.
- **Progress**: weight and body mass index over time, with a chart and the change since the start and since the time before.
- **Reminder** to be weighed again: every week, two weeks or month, or never.
- **Workouts**: running, walking, gym or other. They are timed, or added later by hand, with distance, pace and notes. The distance of a run or a walk is measured with the GPS of the phone, and can be corrected.
- **Routines**: exercises with their sets, reps and weight, planned for some days of the week. In the gym, each one is marked when it is done.
- **Backup**: save all the data in a file and restore it, also from the welcome page of a new phone.
- **Units**: kilograms or pounds, and centimeters or feet.

## Data model

Both projects must follow this model so that they can sync later.

| Table | Content |
|---|---|
| `profile` | Date of birth, height, units and how often to be weighed. It has only one row |
| `weigh_ins` | Day and weight |
| `routines` | Name and days of the week, as digits from 1 (Monday) to 7 (Sunday) |
| `routine_exercises` | Exercises of a routine in order: name, sets, reps and optional weight |
| `workouts` | Type (`run`, `walk`, `gym` or `other`), day, duration, note and, optionally, distance or routine |
| `workout_exercises` | Exercises done in a workout, with the same columns as the ones of a routine |
| `timer` | Workout in progress. It is only of the device and must not sync |
| `schema_migrations` | Versions of the schema already applied |

Rules:

- **Measures** are integers: weights in grams, height in millimeters, distances in meters and durations in seconds. The units chosen by the user only change what is typed and shown. Conversions use `decimal.js` on mobile and `BigDecimal` on desktop, never floating point.
- **Dates** are calendar days (`YYYY-MM-DD`) without time zone.
- **Ids** are UUIDs created by the app, so records can be created offline ([ADR 0003](../../docs/adr/0003-sync-model.md)). The profile has a fixed id, so it is the same on every device.
- **The date of birth** is stored instead of the age, which would become wrong with time.
- **The body mass index** is the weight in kilograms divided by the square of the height in meters, rounded to one decimal. It is calculated with the current height and never stored.
- **Its categories** are the ones of the World Health Organization for adults: underweight below 18.5, normal weight below 25, overweight below 30, and obesity. Under the age of 20 the app shows the index without a category, because it depends on the age and sex.
- **One weight per day**. A second one is rejected, so that the user corrects the first one.
- **The next weigh-in** is counted from the last one. A monthly one on the 31st uses the last day of shorter months.
- **Reminders** are scheduled on the device around 9:00 for the next 12 times, and again when the app starts or the weight or the profile change. They never show a weight, because they can appear on the lock screen.
- **The timer** stores the moment when it started, not a count, so it is right even if the phone sleeps or Android closes the app. It is cleared in the same step that saves the workout.
- **The measured distance** adds up the moves of 10 meters or more between the positions of the GPS, and ignores the ones with an error above 25 meters or faster than a runner. It is filled in when the workout finishes, rounded to 10 meters, and the user can change it. It is only an estimate, so it is calculated with floating point and stored as whole meters.
- **Positions are never stored**, only the total distance. The location is only used while the time of a run or a walk is running, and never in a pause.
- **A workout keeps its own copy** of the exercises and the name of its routine, so changing or deleting the routine does not change what was done.
- **Weeks** start on Monday.

## Backup file

A JSON file in UTF-8 that both projects must read and write in the same way:

```json
{
  "format": "linuxandroidenv.fitness.backup",
  "schemaVersion": 1,
  "createdAt": "2026-12-30T15:00:00.000Z",
  "tables": { "weigh_ins": [{ "id": "…", "date": "2026-12-30", "weight": 80500 }] }
}
```

- `tables` has every table of the data model except `schema_migrations` and `timer`, with all its columns. Measures are integers, as in the database.
- Restoring **replaces** all the data, in one transaction: if anything is wrong, nothing changes. A workout in progress keeps its time, but no longer has its routine.
- A backup without the profile is rejected.
- A backup of an older schema version is accepted, and the columns it lacks get their default value. One of a newer version is rejected.
- The file is **not encrypted**, and the app says so. Encrypting it would need a password, and losing the password would lose the backup.
