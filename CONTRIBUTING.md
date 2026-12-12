# Contributing to CV Maker Engine

First off, thank you for considering contributing to CV Maker Engine! This is an open-source, community-driven project built to help students and job seekers automate resume matching for free.

Whether you want to optimize our local NLP logic, fix a bug, or completely redesign a React component, your help is welcome!

## Architecture & Design Suggestions (Seniors Welcome!)
As a computer engineering student, I built the core skeleton of this resume builder system, but I am fully aware that it is far from perfect! 

If you are a senior developer or have any suggestion to improve the system, **I am deeply open to your feedback, structural criticism, and suggestions.** If you see a fundamental flaw or an optimization opportunity (especially in the vectorization or scoring logic), please open an Issue to discuss it or start a discussion. I’m here to learn!

## How Can I Contribute?

### 1. Find an Issue
Look at the [Issues](https://github.com/Tibab222/cvMaker/issues) tab. We use specific labels to help you find your way:
* `good first issue`: Perfect for getting started or for quick UI/UX improvements.
* `help wanted`: Core features, algorithms, or refactoring needs.

Before starting to code, please **leave a comment on the issue** so we can assign it to you and avoid duplicate work!

### 2. Project Layout Reminders
[ARCHITECTURE.md](ARCHITECTURE.md) maps every folder and service, and shows how to add an IPC call. In short:
* 🖥️ **Electron / Backend:** `electron/services/` (Vector DB, local extraction logic).
* ⚛️ **Frontend UI:** `src/components/` (React components, layouts, Tailwind styles). Note: `src/` is the source for everything related to frontend.
* 🔄 **Shared Types:** `shared/` (Interfaces used by both IPC sides).

## Tests

We use [Vitest](https://vitest.dev). Run `npm test` once, or `npm run test:watch` while you code.

| Side | Where | Environment | Example |
| --- | --- | --- | --- |
| Electron | `electron/**/*.test.ts` | Node | [`registry.test.ts`](electron/mcp/core/registry.test.ts) |
| React | `src/**/*.test.tsx` | jsdom + [Testing Library](https://testing-library.com/docs/react-testing-library/intro) | [`StatusPill.test.tsx`](src/components/dashboard/StatusPill.test.tsx) |
| Database | `electron/**/*.db.test.ts` | Electron's Node, in-memory SQLite | [`ContactManager.db.test.ts`](electron/services/contacts/ContactManager.db.test.ts) |

* Put the test next to the file it tests: `foo.ts` → `foo.test.ts`.
* Test behavior, not implementation: given this input, expect that output.
* Database tests go in `*.db.test.ts` files and run with `npm run test:db`, in the Node that ships with the app; `npm test` leaves them out. CI runs both. They open an in-memory database with all the migrations, so each test starts from an empty, up-to-date schema.
* Issues labeled `tests` + `good first issue` list the cases to cover: a nice way to learn the codebase.
* `npm run test:coverage` runs every test, database included, and measures coverage: open `coverage/index.html` to see which lines are tested. On each pull request, a comment shows the coverage of the files you changed and the difference with `main`.

## Workflow

1. **Fork** the repository.
2. Create a new branch for your feature (`git checkout -b feature/amazing-ui`).
3. Code your changes (ensure your dev environment runs smoothly with `npm run dev`), and run `npm test` (plus `npm run test:db` if you changed the database).
4. **Document your work:** If your feature adds new services or modifies existing IPC endpoints, please add clear code comments or update the README.md.
5. Commit your changes cleanly.
6. Push to your branch and open a **Pull Request (PR)** against the `main` branch. The PR template lists what to check before asking for review.

## Code of Conduct & Communication
This project is maintained with a mindset of mentorship and learning. Be kind, helpful, and open to feedback. There is no such thing as a perfect codebase, we are all here to learn and build a cool product together! By taking part, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

**Need to chat?** If you have questions about the architecture, want to bounce an idea before coding, or just want to sync up, feel free to open a GitHub Discussion or reach out directly on Discord: `tibabb`