# Finance roadmap

What is done and what is left in the Finance app. The plan of the whole project is in the [main roadmap](../../ROADMAP.md). Update this file in the same change that completes an item.

**Now:** the mobile app works on Android, without sync. **Next:** sync, when the engine is ready ([Phase 1](../../ROADMAP.md#phase-1--engine-core)), and then the desktop app. CSV and the signed release are left for later.

## Done (mobile)

### Accounts

- [x] Accounts with one currency each and an opening balance; balances calculated from the transactions.
- [x] Account types: cash, checking, savings, investment, credit card, loan or debt, and other.
- [x] Credit cards: optional limit, available credit and next closing date.
- [x] What you have separated from what you owe, with the net worth per currency.
- [x] Balance adjustments, to match the real balance of an account when something was not recorded.
- [x] Full currency list with the decimals of ISO 4217, and search by name or code.

### Transactions

- [x] Expenses, income and transfers, including transfers between currencies.
- [x] Payments of debts and credit cards recorded as expenses.
- [x] List by month, grouped by day.
- [x] Create, edit and delete, with notes.
- [x] Expense and income categories, with defaults.
- [x] Recurring transactions (weekly, monthly and yearly) that also create the missed occurrences. They can be edited and stopped.

### Budgets and summary

- [x] Budget per category and currency for any days (half month, month or custom), once or every month, with an alert inside the app when it is exceeded.
- [x] Optional label in each budget, such as electricity or internet.
- [x] Choose the budget of each expense. The app never guesses it.
- [x] Pay periods: money for some days, planned expenses and what is left.
- [x] Summary by half month, month or any dates: spent, income, balance and expenses by category.

### Payment dates

- [x] Payments on one day or on any of several days, once or every month.
- [x] Notifications on the phone before the last day and on it, and on the first day if there are several. They work without connection.
- [x] Overdue, upcoming and last paid payments. A payment marked as paid stops its reminders until the next month.
- [x] Marking a payment as paid records its transaction, with the values of the last time.

### Quick access

- [x] Shortcuts when the app icon is long pressed: add an expense, mark a payment as paid, add a transfer and add income.

### Expense reminder

- [x] Notification every 15 minutes, during the hours chosen, that opens a new expense when tapped.

### Backup

- [x] Save all the data in a file, where the user chooses, and restore it, also from the first page while there are no accounts. The file is not encrypted.

### Foundation

- [x] Standalone Angular components without `zone.js`.
- [x] Internal SQLite database with versioned migrations.
- [x] Exact money: stored as integers in minor units and calculated with `decimal.js`, never with floating point.
- [x] Android project, tested on a real phone (Android 14), with its own icon and launch screen.
- [x] Privacy: no Google services, no Android cloud backup and no financial data in the system log.
- [x] Modern, minimalist and responsive design, with light and dark themes ([design system](../../docs/design.md)).
- [x] Number inputs in amount fields.
- [x] Unit tests that run the real SQL, and a CI job that builds the APK.

## To do

### 1. Protect the data

Until sync exists, uninstalling the app or losing the phone loses everything that is not in a backup.

- [ ] Import and export transactions as CSV.

### 2. Complete the mobile app

- [ ] Signed release version. Today it is a debug build that depends on the debug key of one computer.

### 3. Desktop app (JavaFX)

It waits until the sync engine is more advanced.

- [ ] Project created from the desktop template, with the [same data model](./README.md#data-model) and `BigDecimal` for money.
- [ ] Same features as the mobile app.
- [ ] Restore the [backups](./README.md#backup-file) and import the files exported by the mobile app.

### 4. Sync (needs the engine, Phase 1)

- [ ] Sync between phone and desktop, as defined in [ADR 0003](../../docs/adr/0003-sync-model.md).
- [ ] Upload the data created before sync existed.

### 5. Notifications (needs Phase 2)

- [ ] Budget alerts on every device.
- [ ] Payment reminders on every device, without repeating them once paid. Today only the phone reminds.
- [ ] Reminders of recurring transactions.

## Ideas, not decided

- Interface in Spanish. It needs translations and an exception to the English-only rule of [`REGLAS.md`](../../REGLAS.md).
- Search and filters in the transactions.
- Comparison between months in the summary.

## Done when

Expenses entered on the phone appear on the desktop, and exceeding a budget notifies both devices.
