# Changelog

Notable changes per release. Downloads are on the [Releases page](https://github.com/Tibab222/cvMaker/releases).

## 0.3.2

### Fixed

- **macOS and Linux: changes to your profile are saved again.** Experiences, projects, education, skills and personal details were written outside the profile, or not at all. What you typed there before this version has to be entered again. Windows was not affected.
- Searching for "front end", "front-end" or "frontend" now finds all three spellings, in offers, applications and resumes (#175).

### New

- **Fit to page** in the resume editor: scales the first page so it fills the sheet. The appendix keeps its size (#181).
- **MCP Bundle**: install CV Maker in Claude Desktop with a double click on `cvmaker-mcp.mcpb`. It is also listed on the MCP Registry (#187).

### Changed

- Slightly larger text in the ATS Classic template (#181).
- Electron 45.8, with the latest dependency updates (#196).

### For contributors

- First part of the contacts, not visible in the app yet: database, service and follow-up reminders (#156, #171, #177). The screens are open for contributions in #130.
- `npm run dev` no longer crashes when an editor or AI tool sets `ELECTRON_RUN_AS_NODE` (#186).
- Test coverage is measured in CI and posted on pull requests (#169), and the browser extension has its own checks (#193).
- Many more unit tests (#144, #147, #149, #159, #160, #161, #172, #173, #174, #176, #182, #197) and a safer similarity score (#184).

Thanks to @haseemajaz, @jay23606, @lb1192176991-lab, @luxiaoyu070, @mmajjd926-netizen, @nish0024, @OnClickListener2048 and @srijavuppala for their contributions to this release.

## 0.3.1

### Security

- Electron 45 (from 41), with the latest Chromium security fixes.
- Dependencies updated and unused packages removed: 96 known vulnerabilities down to 20. The remaining ones are in build tools, except an old `protobufjs` pulled in by the local AI model library, which has no fix yet.

### Changed

- **macOS 13 (Ventura) or later is now required.** Intel Macs from 2017 onwards are still supported; older Macs can keep using 0.3.0.
- Windows 32-bit is no longer supported (only 64-bit builds were published).
- The Windows installer is 220 MB, up from 217 MB, because of the newer Chromium.

### For contributors

- Electron Forge 8, which requires Node.js 22.17 or later (the project already asks for 22.22).
- With npm 12, `electron-winstaller` is allowed to run its install script through `allowScripts` in `package.json`; without it, building the Windows installer fails.
- Dependabot opens grouped pull requests every week.
- More unit tests for discovery filters, MCP helpers and the score ring (#145, #146, #148, #150).

Thanks to @lb1192176991-lab for the new tests.

## 0.3.0

### New

- **Claude integration (MCP).** Connect Claude Desktop in one click from Settings, or Claude Code with one command. Claude reads your profile and pipeline, analyzes offers, records applications and drafts tailored resumes in the app, with ready-made prompts. You choose what it can read or change. See [docs/mcp.md](docs/mcp.md).
- **Job discovery.** A daily search on Adzuna and company boards (Greenhouse, Lever, Ashby), ranked against your profile, in a new Opportunities queue.
- **Resume vault.** Import the PDF resumes you already have; CV Maker ranks them against any offer.
- **Answer bank.** The browser extension remembers the answers you give on application forms and suggests them on the next ones, even when the question is worded differently.
- **Interview prep.** A questions library with your prepared answers, linked to each hiring process, exportable to PDF, Word or Excel.
- **Career timeline.** Your journey at a glance: roles, projects, skills and years of experience.
- **Multiple resume templates.** Pick a built-in design or import your own `.cvm` template ([guide](docs/templates.md)).
- **Firefox extension**, alongside Chrome. Saving an offer from the extension now tracks the application automatically.
- **Matched and missing keywords** shown on each experience and project when you tailor a resume (#106).
- **Tailored resume tab** in the application drawer, with a preview of the exported PDF (#87).
- **Cover letters** are saved, and you can add paragraphs (#98, #100).
- **Delete an application** from the dashboard (#93, #94).
- **Status button** in the resume editor toolbar (#105).

### Improved

- Better keyword extraction and offer analysis (#103).
- Sorting by last modified and date formatting (#99).
- The Windows installer is about a third smaller (217 MB instead of 323 MB).
- macOS install instructions for the unsigned app (#108).

### For contributors

- Tests with Vitest, run in CI on every pull request.
- Issue and pull request templates, a [code of conduct](CODE_OF_CONDUCT.md) and an [architecture overview](ARCHITECTURE.md).
- Node.js 22.22 or later is required to build.

Thanks to @Abhishek84313, @DYNOSuprovo, @Tanmaypatil-25, @UK0724 and @vihaanraina6 for their contributions to this release.

## 0.2.1

- Profile photo in the left menu
- Summary bullet point options on the resume
- Job salary information
- Back button on profile creation
- Generate resume button directly on the resume page
- Build for Intel Macs
