# Contributing to CV Maker

Thank you for your interest in CV Maker! It is a free, open-source app that helps people with their job search, on their own computer. Code, tests, templates, bug reports and ideas are all welcome, whatever your level.

## Find something to do

1. Look at the [roadmap](https://github.com/Tibab222/cvMaker/issues/142): what is being built, and what is open to everyone.
2. Pick an [issue](https://github.com/Tibab222/cvMaker/issues):
   * `good first issue`: small, with the cases to cover or the files to touch. Perfect to get started.
   * `help wanted`: bigger features, open to anyone.
3. **Leave a comment on the issue** before you start, so we can assign it to you and avoid duplicate work.

Can't work on it anymore? No problem, just say so and we will free the issue.

Your own idea is welcome too: open an issue or a [discussion](https://github.com/Tibab222/cvMaker/discussions) first if it is more than a small fix. Feedback on the architecture counts as well, especially on the matching and scoring.

## Setup

You need [Node.js](https://nodejs.org) 24.15 or later (CI runs Node 24; 22.22.2 or later also works in the 22 line).

```bash
git clone https://github.com/<your-account>/cvMaker.git
cd cvMaker
npm ci --ignore-scripts
npm run dev
```

* **Why `--ignore-scripts`:** the native modules come prebuilt for Windows, macOS and Linux. Without this option, npm may compile `better-sqlite3` again, which fails if you have no C++ build tools.
* **Why `npm ci` and not `npm install`:** it leaves `package-lock.json` untouched, so it stays out of your pull request.
* **Try it with made-up data.** The app opens with no profile: create one with a fake name and a few experiences. If you also use the installed app, both share the same data folder ([where it is](ARCHITECTURE.md#where-the-data-lives)).
* **Never put a real resume, email or phone number** in an issue, a test or a screenshot, not even yours.

The browser extension is a separate npm project: see [its readme](navigator_extension/readme.md).

## Find your way in the code

[ARCHITECTURE.md](ARCHITECTURE.md) maps every folder and service, and shows how to add an IPC call. In short:

* **Main process:** `electron/`, with the logic in `electron/services/`
* **Interface:** `src/` (React, Tailwind)
* **Types used by both:** `shared/`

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

1. **Fork** the repository and create a branch (`git checkout -b feature/amazing-ui`).
2. Make your changes. One subject per pull request: small ones are reviewed faster.
3. Check them: `npm run lint`, `npm run typecheck`, `npm test` (plus `npm run test:db` if you changed the database), and try them in the app with `npm run dev`.
4. If you add a service or change an IPC call, update [ARCHITECTURE.md](ARCHITECTURE.md) or add a clear code comment.
5. Open a **pull request** against `main` and fill in the template. Add a screenshot for anything visible.

Something you could not test? Say it in the pull request, we will try it on our side.

**AI tools are fine.** You remain responsible for what you send: read it, test it, and be ready to answer questions about it.

## Security

Please don't open a public issue for a security problem: see [SECURITY.md](SECURITY.md).

## Code of Conduct and questions

Be kind, helpful and open to feedback: we are all here to learn and build something useful together. By taking part, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

Questions about the code, or an idea to talk through before coding? Open a [discussion](https://github.com/Tibab222/cvMaker/discussions), or reach out on Discord: `tibabb`
