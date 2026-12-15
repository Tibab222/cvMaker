# Notes to reviewer

Paste this into "Notes to reviewer" when submitting a version.

```
CV Maker is a job search companion for the open-source CV Maker desktop app (https://github.com/Tibab222/cvMaker, MIT). It saves job postings, prefills application forms and records the applications the user sends.

Network: the extension only talks to the desktop app on the same computer, at http://127.0.0.1:9123 (see src/core/localServer.ts). It sends nothing to the developer or any third party, hence "data_collection_permissions": none.

Content script on <all_urls>, in all frames: job postings and application forms live on any site (LinkedIn, Indeed, company career pages) and forms are often embedded in iframes (Greenhouse, Workday). The script only reads the DOM, fills empty form fields when the user asks from the side panel, and never submits a form. When it notices an application form being sent, it asks the user before recording it.

Source code: the add-on is bundled with Vite. The attached archive holds the sources; FIREFOX.md, section "Building from source", gives the exact steps (npm ci, then npm run build:firefox; the output is dist/firefox).

To test without the desktop app: the side panel opens and shows "Desktop app not running". With the app (Windows and macOS builds on the GitHub releases page), open a job posting, press Ctrl+Shift+Y and click "Scan the page".
```
