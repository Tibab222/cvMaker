# Security

CV Maker keeps personal data on your computer: your profile, resumes, applications, contacts and, if you add them, API keys. Security reports are very welcome.

## Report a problem

Please **don't open a public issue**. Use [a private report](https://github.com/Tibab222/cvMaker/security/advisories/new) instead: only the maintainer can read it.

Tell us:
- what someone could do, and what they need for it (a website to visit, a file to open, another program on the computer…)
- the steps to reproduce it, with made-up data only
- the version of CV Maker and your operating system

We will answer as soon as we can, keep you posted on the fix, and credit you if you wish.

## Where to look

- the local server used by the browser extension and the Claude bridge (`electron/services/HttpServer/`, `electron/mcp/`)
- what gets imported: `.cvm` templates, PDF files, job offers
- the browser extension (`navigator_extension/`)

## Supported versions

Fixes go into the [latest release](https://github.com/Tibab222/cvMaker/releases/latest). Please check that the problem is still there before you report it.
