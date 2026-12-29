# CLAUDE.md

Instructions for Claude Code when working in this repository. Read `REGLAS.md` and `README.md` first; they are the source of truth.

## Project

LinuxAndroidEnv is an open-source (GPL-3.0) suite of apps that sync important data between desktop and mobile through a self-hosted engine.

- Sync engine: **Spring Boot** (Java 25), run with **Docker**, storing data in a **SQLite** file.
- Desktop apps: **JavaFX** (Linux, Windows, macOS).
- Mobile apps: **Ionic-Angular** (Android now, iOS maybe later).
- Every app keeps its data in its own internal **SQLite** database (`sqlite-jdbc` on desktop, `@capacitor-community/sqlite` on mobile).
- Every app has a desktop equivalent and a mobile equivalent.
- **Every app is a separate project** in `apps/<app>/desktop` and `apps/<app>/mobile`, created from `templates/`. Never share code or build files between apps; more code is accepted on purpose.

## Language

- All code, comments, identifiers, log/error messages, commit messages, PR text and documentation are written in **English**.
- Talk to the user in the language they use (Spanish), but never put Spanish in the repository. The only exception is the file name `REGLAS.md`.

## Mandatory rules (from `REGLAS.md`)

1. **Clean Code:** meaningful names, small single-purpose functions, Single Responsibility, no duplication, no magic values, explicit error handling, no dead code, comments explain *why*. Format and lint must pass with no warnings:
   - Java (engine and desktop): `./mvnw spotless:apply`, then `./mvnw verify` (format check, Checkstyle, SpotBugs)
   - TypeScript: Prettier, ESLint
2. **Unit tests:** every new behavior and every bug fix comes with unit tests in the same change. Tests are fast, deterministic and independent. Run the relevant suite before declaring work done.
3. **Pull Requests only:** changes reach `main` through Pull Requests. Do **not** create a new branch for every small change: commit on the current branch and only create a new branch when the user asks for it. Use Conventional Commits.
4. **Documentation:** document public APIs (Javadoc, TSDoc), modules, architecture decisions (`docs/`, `docs/adr/`), DB migrations and user-visible changes (`CHANGELOG.md`). Behavior changes without doc updates are incomplete.

## How to work

- Keep changes small and focused on one concern. Don't refactor or add features beyond what was asked.
- Follow existing patterns and structure before introducing new ones.
- Never commit secrets or personal data, and never log personal data. Data in transit must be encrypted.
- Add dependencies deliberately, only with GPL-3.0-compatible licenses, and justify them.
- Use **pnpm** for all JavaScript/TypeScript work; never use npm or commit `package-lock.json`.
- Never calculate decimal values with floating point: use `decimal.js` in mobile apps and `BigDecimal` in Java, and store integers in the smallest unit.
- Follow `docs/design.md` in every screen: modern, minimalist and responsive. Look at the rendered result (light, dark, narrow, wide) before declaring UI work done.
- Keep desktop and mobile behavior consistent for each app.
- Database changes go through versioned migrations.
- Commit finished work without asking, on the current branch, once its checks pass. Do not push, open a PR or create a branch unless the user asks.
- Commit messages end with the attribution line required by the session instructions.
- Report results honestly: if tests or lint fail, or something was skipped, say so with the output.
- Ask before destructive or hard-to-reverse actions (deleting files, force-push, rewriting history).

## Definition of Done

Clean Code and linters pass, unit tests cover the change and pass, documentation is updated, and the change goes through a reviewed Pull Request with green CI.
