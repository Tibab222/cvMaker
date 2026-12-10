# Architecture

A map of the codebase, to find where a change goes. For setup, tests and the PR workflow, see [CONTRIBUTING.md](CONTRIBUTING.md).

## The big picture

```
                 ┌──────────────────────── Electron app ────────────────────────┐
                 │                                                              │
  React UI  ──── IPC (window.api) ────►  Main process (Node)                    │
  src/           │                      electron/                               │
                 │                        ├─ services: profile, pipeline, AI,   │
                 │                        │  matching, discovery, vault…        │
                 │                        ├─ SQLite + local embeddings          │
                 │                        └─ local HTTP server (127.0.0.1:9123) │
                 └───────────────────────────────▲──────────────▲───────────────┘
                                                 │              │
                          Browser extension ─────┘              └───── MCP bridge ◄── Claude
                          navigator_extension/                         mcp-bridge/
```

Everything runs on the user's machine. Network calls are opt-in: job boards (discovery), Gemini if the user sets a key, and the embedding model download on first use.

## Folders

| Folder | What lives there |
| --- | --- |
| `src/` | React UI (renderer). `components/` by screen, `store/` Zustand stores, `api.ts` the typed wrapper around `window.api`, `cvm/` the resume template engine. |
| `electron/` | Main process. `main.dev.ts` starts the app, `ipcHandlers.ts` answers the UI, `preload.ts` exposes `window.api`. |
| `electron/services/` | The app logic, one folder per domain (table below). |
| `electron/mcp/` | MCP server for Claude: `tools/` (what Claude can call), `core/` (registry, permissions, ids), `prompts.ts`. |
| `mcp-bridge/` | Tiny stdio process Claude Desktop launches; it forwards to the running app. Built to `dist-mcp/`. |
| `shared/` | Types used on both sides of IPC. Change a type here, both sides see it. |
| `navigator_extension/` | Chrome / Firefox extension: scrapers for job sites, form autofill, sidebar. Separate npm project. |
| `docs/` | Template format ([templates.md](docs/templates.md)), job site adapter ([GenericAdapter.md](docs/GenericAdapter.md)), [MCP](docs/mcp.md). |

## Services (`electron/services/`)

| Service | Role |
| --- | --- |
| `ProfileService.ts` | Loads and saves the master profile (experiences, projects, skills, education). |
| `jobApplications/` | The pipeline: applications, status history, events. SQLite with versioned migrations in `jobApplicationDb.ts`. |
| `KeywordsExtractor/` | Pulls skills and keywords out of an offer, locally. |
| `VectorService.ts`, `vectorDatabase.ts` | Embeddings (`Xenova/all-MiniLM-L6-v2` through transformers.js) and their SQLite index, for semantic matching. |
| `discovery/` | Opportunities queue: fetches Adzuna and company boards (Greenhouse, Lever, Ashby), scores offers against the profile (`scoring.ts`). |
| `AI/` | Optional generation (rewrite, cover letter) through Ollama or Gemini, behind one `AIService`. |
| `vault/` | PDFs of resumes the user already has, ranked against an offer. |
| `answers/` | Answer bank for application forms, reused by the extension's autofill. |
| `interviewQuestions/` | Interview questions library, linked to applications. |
| `templates/` | Imported `.cvm` resume templates. Built-in ones ship with the UI in `src/cvm/`. |
| `HttpServer/` | Local server the extension talks to (save an offer, autofill, pick a resume). |
| `config/` | User settings, stored with electron-store. |

## Where the data lives

All in the Electron user data folder (`%APPDATA%\cv-maker` on Windows, `~/Library/Application Support/cv-maker` on macOS):

```
cv-maker/
├─ config.json                  settings (electron-store)
├─ mcp.json                     address and token for the MCP bridge, rewritten at launch
├─ templates/                   imported .cvm templates
└─ profiles/<First_Last_lang>/
   ├─ infos.json, exp.json, edu.json, skills.json, projects.json, header_resume.json   the master profile
   ├─ job_applications.db       pipeline, offers queue, answer bank, interview questions, vault index (SQLite)
   ├─ vector_index.db           embeddings for matching (rebuilt from the profile)
   ├─ keywords_affinity.db      how often each keyword comes up, to rank extracted skills
   ├─ sessions/                 tailored resumes being edited
   └─ vault/                    the user's existing resume PDFs
```

## Common changes

**Add an IPC call** (the UI needs something from the main process):

1. Types in `shared/` if the payload is new.
2. Handler in `electron/ipcHandlers.ts`: `ipcMain.handle('myCall', ...)`, with the logic in a service.
3. Expose it in `electron/preload.ts` and declare it in `src/electron-api.d.ts`.
4. Wrap it in `src/api.ts`, and call it from the component or store.

**Change the database schema:** append a migration step in `jobApplicationDb.ts`; never edit a step that already shipped.

**Add a job site to the extension:** see [GenericAdapter.md](docs/GenericAdapter.md).

**Add a tool for Claude:** add it in `electron/mcp/tools/` and declare the `permissions` it needs, so users can turn it off in Settings.

## Build

`npm run dev` builds the MCP bridge then starts Vite, which also builds and launches Electron. `npm run make` bundles the UI (`dist/`) and the main process (`dist-electron/`), rebuilds native modules for Electron, then Electron Forge packages them: Squirrel installer on Windows, DMG on macOS. Only `dist`, `dist-electron` and the runtime `dependencies` ship in the app; anything only the build needs belongs in `devDependencies`.
