# Changelog

All notable changes to this project are documented here, following [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- Finance: the balance of an account can be adjusted to the real one, recording the difference.
- Finance: optional reminder to add expenses, every 15 minutes during the hours chosen.
- Finance: a backup can be restored from the first page of a new installation.
- Fitness: the distance and pace of runs and walks are measured with the GPS.
- Fitness: backup of all the data in a file, and its restoration.
- Fitness mobile app: weight and body mass index over time with a monthly reminder, timed workouts and planned routines. It works on the device only; it does not sync yet.
- Repository layout with `engine/`, `apps/`, `templates/` and `docs/`; every app is a separate project.
- Spring Boot engine skeleton with a `/health` endpoint and SQLite storage.
- JavaFX desktop project template (Maven, JUnit 5, google-java-format, Checkstyle, SpotBugs).
- Ionic-Angular mobile project template (pnpm, ESLint, Prettier, Vitest).
- Finance: the budget of each expense can be chosen.
- Finance: recurring transactions can be edited.
- Finance: limit, available credit and closing date of credit cards.
- Finance: summary by half month or any dates, starting with the current pay period.
- Finance: backup of all the data in a file, and its restoration.
- Finance: shortcuts when the app icon is long pressed, to add transactions and mark payments as paid.
- Finance: marking a payment as paid records its transaction.
- Finance: payment dates, on one day or several, with reminders on the phone.
- Finance: optional label in budgets, to tell apart several of the same category.
- Finance: pay periods, to see what is left of the money of some days after the planned expenses.
- Finance: budgets for any days, such as each half of the month, that can repeat every month.
- Finance: account types, with credit cards and debts separated from the money available.
- Local SQLite database in the desktop and mobile templates.
- Finance mobile app: accounts in any currency, expenses, income, transfers, recurring transactions, monthly budgets and monthly summary. It works on the device only; it does not sync yet. Includes the Android project.
- Docker Compose setup with the engine and a volume for its database.
- Continuous integration for every component.
- Project documentation: rules, roadmap, contributing guide, ADRs.

### Fixed

- Finance: amount fields only accept numbers.
- Finance: every currency is available on Android, including the Dominican peso, and the list can be searched.

### Changed

- Finance: debts and credit cards are paid with expenses. Transfers are only between accounts with money, and paying a credit card does not count as spent in the summary, because its purchases already do.
- Finance: expenses only count in the budget chosen by the user, never by their category. The ones created before do not count in any until a budget is chosen.
- Finance and the mobile template start without NgModules: standalone components, no `zone.js`, and only the Ionic components and icons in use.
- Finance: money is calculated with `decimal.js`; decimal calculations with floating point are now forbidden in every app.
- New design system, applied to the templates and the Finance mobile app: modern, minimalist and responsive, with light and dark themes.
- The sync engine moved from Rust to Spring Boot, and storage from PostgreSQL to SQLite (ADR 0004).
