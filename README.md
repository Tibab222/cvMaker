<h1 align="center">CV Maker</h1>

<p align="center">
  <b>Your job search, on your machine.</b><br/>
  Tailor a resume to any offer in a minute, track every application, and let Claude help: no cloud, no subscription.
</p>

<p align="center">
  <a href="https://github.com/Tibab222/cvMaker/releases/latest"><img src="https://img.shields.io/github/v/release/tibab222/cvMaker?style=for-the-badge&label=download&color=2563eb" alt="Download" /></a>
  <img src="https://img.shields.io/github/stars/tibab222/cvMaker?style=for-the-badge&color=yellow" alt="Stars" />
  <img src="https://img.shields.io/github/license/tibab222/cvMaker?style=for-the-badge&color=green" alt="MIT license" />
  <img src="https://img.shields.io/badge/Windows%20%7C%20macOS-lightgrey?style=for-the-badge" alt="Windows and macOS" />
</p>

<p align="center">
  <img src="docs/demo.gif" alt="CV Maker demo: track applications, rank new offers against your profile, paste an offer and tailor your resume" width="100%" />
</p>

## Why

- **One profile, a tailored resume per offer.** The app picks your most relevant experiences and bullets, you check and export.
- **100% local.** Your profile, applications and offers stay on your computer. Matching runs offline.
- **Free and open source.** No account, no paywall, MIT license.

## Features

| | |
| --- | --- |
| **Resume builder** | Master profile → tailored resume → clean PDF. Show or hide any section or bullet. |
| **Offer matching** | Match score, skills you have and lack, best evidence from your profile. Semantic search runs locally. |
| **Pipeline** | Kanban from backlog to offer, timeline, reminders, response and interview rates. |
| **Job discovery** | Daily search on Adzuna and company boards (Greenhouse, Lever, Ashby), ranked against your profile. |
| **Browser extension** | Save offers from LinkedIn, Indeed, Workday… in one click, autofill application forms. Chrome & Firefox. |
| **Interview prep** | Questions library, your prepared answers, linked to each hiring process. |
| **Cover letters** | Generated from the offer and your profile. |
| **Templates** | Built-in designs, or make your own `.cvm` template ([guide](docs/templates.md)). |
| **Claude integration** | Claude reads your profile and pipeline and drafts resumes in the app ([below](#use-it-with-claude)). |

## Get started

1. **[Download the latest release](https://github.com/Tibab222/cvMaker/releases/latest)** (Windows `.exe`, macOS `.dmg`).
2. Create your profile: experiences, projects, skills.
3. Paste a job offer → get a tailored resume.

<details>
<summary>macOS says the app is "damaged"?</summary>

The app is not signed yet. Run:

```bash
xattr -d com.apple.quarantine /Applications/cv-maker.app
codesign --force --deep --sign - /Applications/cv-maker.app
open /Applications/cv-maker.app
```
</details>

## Use it with Claude

**Settings → Claude → Connect to Claude Desktop.** That's it.

Then ask things like:

- *"Tailor my resume to this offer"* → a draft appears in CV Maker for you to review
- *"What happened in my job search this week?"*
- *"Prepare me for my interview at Acme"*
- *"Which offers in my queue are worth applying to?"*

You choose what Claude can read and change, area by area. Contact details and your photo are never shared. Works with Claude Code too. [How it works →](docs/mcp.md)

[![CV Maker MCP server on Glama](https://glama.ai/mcp/servers/Tibab222/cvMaker/badges/score.svg)](https://glama.ai/mcp/servers/Tibab222/cvMaker)

## AI, your choice

- **No AI needed**: matching and scoring run offline.
- **Local**: [Ollama](https://ollama.com), detected and set up by the app.
- **Cloud**: Gemini with your own API key.

## Develop

You need [Node.js](https://nodejs.org) 24.15 or later (22.22.2 or later also works in the 22 line).

```bash
git clone https://github.com/Tibab222/cvMaker.git
cd cvMaker
npm ci --ignore-scripts
npm run dev
```

The app opens with no profile: create one with made-up data to try it. If something fails, see [Setup](CONTRIBUTING.md#setup).

**Stack:** Electron · React · TypeScript · Tailwind · shadcn/ui · Zustand · SQLite · transformers.js (MiniLM embeddings)

<details>
<summary>How matching works</summary>

1. **Sync**: each experience and bullet becomes a vector, stored in SQLite.
2. **Analyze**: keywords are extracted from the offer, locally or with an LLM.
3. **Score**: cosine similarity + keyword match rank your bullets; the best ones are preselected.
</details>

<details>
<summary>Project layout</summary>

```text
electron/     main process: services, IPC, local server, MCP tools
src/          React UI
shared/       types shared by both
mcp-bridge/   stdio bridge for Claude
navigator_extension/   browser extension
```
</details>

## Docs

[Architecture](ARCHITECTURE.md) · [Claude / MCP](docs/mcp.md) · [Templates](docs/templates.md) · [Browser extension](navigator_extension/readme.md) · [Contributing](CONTRIBUTING.md)

## Contribute

Ideas, bugs and PRs are welcome. The [roadmap](https://github.com/Tibab222/cvMaker/issues/142) shows what is planned and what is open. Start with a [good first issue](https://github.com/Tibab222/cvMaker/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or open your own. [ARCHITECTURE.md](ARCHITECTURE.md) shows where things live.

Found a security problem? Please report it privately: [SECURITY.md](SECURITY.md).

If CV Maker helps your job search, a star helps others find it.

## License

[MIT](LICENSE)
