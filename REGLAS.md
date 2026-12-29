# REGLAS — Project Rules

These rules are mandatory for every contributor and for every part of the project: the sync engine (Spring Boot), the desktop apps (JavaFX) and the mobile apps (Ionic-Angular). A change that breaks any of them must not be merged.

> The file is named `REGLAS.md` on purpose. Its content, like all code and documentation in this repository, is written in **English**.

---

## 0. Language

- All source code (identifiers, comments, log messages, error messages), commit messages, Pull Requests, issues and documentation **must be written in English**.

---

## 1. Clean Code

All code must be maintainable and scalable. This applies equally to Java and TypeScript.

1. **Meaningful names.** Names reveal intent. No abbreviations that need a decoder (`usr`, `tmp2`, `doStuff`).
2. **Small functions.** A function does one thing, at one level of abstraction. If you need a comment to explain a block, extract it into a named function.
3. **Single Responsibility.** One reason to change per module, class or struct.
4. **No duplication (DRY).** Shared logic lives in one place.
5. **Few arguments.** Prefer 0–3 parameters; group related ones into a type.
6. **No magic values.** Use named constants or enums.
7. **Explicit error handling.** No swallowed errors, no empty `catch`. Errors carry context.
8. **No dead code.** Remove commented-out code and unused imports/variables; version control remembers them.
9. **Comments explain *why*, not *what*.** The code explains the *what*.
10. **Depend on abstractions.** Keep platform, network and storage details behind interfaces/traits so they can be replaced and tested.
11. **Consistent formatting, enforced by tools** (see below). Style discussions are settled by the formatter, not by review.

### Tooling per language

| Component | Language | Formatter | Linter | Must pass with no warnings |
|---|---|---|---|---|
| Sync engine | Java (Spring Boot) | google-java-format (`./mvnw spotless:apply`) | Checkstyle and SpotBugs (`./mvnw verify`) | Yes |
| Desktop apps | Java (JavaFX) | google-java-format (`./mvnw spotless:apply`) | Checkstyle and SpotBugs (`./mvnw verify`) | Yes |
| Mobile apps | TypeScript (Ionic-Angular) | Prettier | ESLint | Yes |

---

## 2. Unit Tests

Every process (feature, bug fix, module) ships with unit tests that validate its integrity.

1. New behavior **requires** tests in the same Pull Request. No tests, no merge.
2. Every bug fix starts with a failing test that reproduces the bug.
3. Tests are fast, deterministic and independent: no real network, no shared state, no reliance on execution order. Use fakes/mocks at the boundaries.
4. Tests assert behavior, not implementation details, and have descriptive names (e.g. `rejects_sync_when_device_is_not_paired`).
5. Cover the happy path, edge cases and error paths.
6. The full test suite must pass in CI before a PR can be merged.

### Test frameworks

| Component | Framework |
|---|---|
| Sync engine (Spring Boot) | JUnit 5 and Spring Boot Test (+ Mockito where needed) |
| Desktop apps (Java) | JUnit 5 (+ Mockito where needed) |
| Mobile apps (Ionic-Angular) | Jasmine/Karma or Jest |

Code that touches SQLite may additionally have integration tests, but these never replace unit tests.

---

## 3. Changes only through Pull Requests

1. **No direct pushes** to `main`. The branch is protected.
2. A new branch is **not** required for every small change. Work is committed on the current branch, and a branch may group several related changes into a single Pull Request. When a dedicated branch is created, it is named `<type>/<short-description>`, where type is one of `feat`, `fix`, `docs`, `refactor`, `test`, `chore` (e.g. `feat/contacts-sync`).
3. Every PR:
   - has a clear title and a description explaining **what** changed and **why**;
   - is small and focused on one concern;
   - links the related issue, if any;
   - includes tests and documentation updates (rules 2 and 4);
   - passes CI (format, lint, tests, build);
   - is approved by at least one reviewer who is not the author.
4. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat: ...`, `fix: ...`).
5. Merge with squash or rebase to keep history linear. Never force-push to `main`.
6. Review feedback is resolved before merging; reviewers check these rules explicitly.

---

## 4. Everything is documented

1. **Public APIs** (Java public classes/methods, exported TypeScript symbols) have doc comments: Javadoc, TSDoc.
2. **Modules and components** have a short description of their purpose and responsibilities.
3. **Architecture and protocol decisions** are recorded in `docs/` (sync protocol, data model, security model). Significant decisions get an Architecture Decision Record in `docs/adr/`.
4. **Each app** documents what it does, how to build it, how to run it and how to test it.
5. **Database changes** are done through versioned migrations, and schema changes are documented.
6. **User-visible changes** are added to `CHANGELOG.md`.
7. A PR that changes behavior without updating the related documentation is incomplete.

---

## 5. Project-wide conventions

- **License:** GPL-3.0. Every contribution is released under it. Do not add code or dependencies that are incompatible with GPL-3.0.
- **Separate projects:** every app is its own project (`apps/<app>/desktop` and `apps/<app>/mobile`) with its own build, tests and documentation. Apps do not share code; they only share the sync protocol.
- **Local storage:** every app keeps its data in its own internal SQLite database. Apps never read the database of another app or of the engine.
- **Exact decimals:** never use floating point (`number`, `float`, `double`) to calculate decimal values such as money. Mobile apps use [`decimal.js`](https://mikemcl.github.io/decimal.js/); desktop apps and the engine use `BigDecimal`, created from text or integers and never from a `double`. SQLite has no exact decimal type, so values are stored as integers in their smallest unit (cents).
- **Design:** every app, on desktop and mobile, is modern, minimalist (easy to understand at a glance) and responsive. It follows [`docs/design.md`](./docs/design.md), and screens are checked in light and dark mode, at narrow and wide sizes.
- **Parity:** every app has a desktop equivalent and a mobile equivalent. A feature is not complete until its protocol and behavior are consistent on both sides.
- **Security and privacy:** user data is sensitive. No secrets in the repository, no plaintext credentials, no logging of personal data. Data in transit is encrypted.
- **Dependencies:** add them deliberately. Prefer well-maintained libraries with compatible licenses, and justify new ones in the PR.
- **Reproducibility:** the engine must build and run through Docker; dependency versions are pinned.

---

## Definition of Done

A change is done only when **all** of the following are true:

- [ ] It follows Clean Code and the formatter/linter pass with no warnings.
- [ ] Unit tests cover the change and the whole suite passes.
- [ ] Documentation is written or updated.
- [ ] It went through a Pull Request, was reviewed, and CI is green.
