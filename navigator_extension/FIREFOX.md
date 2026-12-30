# The extension in Firefox

Regular Firefox only keeps extensions signed by Mozilla. There are two ways to sign it:

- **Unlisted**: free and automatic. The extension stays private, and you get an `.xpi` file to install yourself.
- **Listed**: published on [addons.mozilla.org](https://addons.mozilla.org) after Mozilla reviews it, so anyone can install it and get the updates.

## One-time setup

1. Create a developer account on [addons.mozilla.org](https://addons.mozilla.org/developers/).
2. Generate API keys at [Manage API Keys](https://addons.mozilla.org/developers/addon/api/key/). Keep them private.

## Sign and install (unlisted)

Put the keys in `navigator_extension/.env` (git ignores it):

```
WEB_EXT_API_KEY=user:xxxx
WEB_EXT_API_SECRET=xxxx
```

Then, from `navigator_extension`:

```powershell
npm run lint:firefox
```

```powershell
npm run sign:firefox
```

The signed file lands in `dist/signed/`. In Firefox, go to `about:addons`, click the gear icon, choose **Install Add-on From File…** and pick the `.xpi`.

## Updating

1. Bump `version` in `platforms/firefox/manifest.json` (for example 1.2.0 to 1.2.1). Mozilla won't sign the same version twice.
2. Run `npm run sign:firefox` again.
3. Install the new `.xpi`.

## Publish a listed version

The listing texts are in `store/`: `listing.md` (name, summary, description, links) and `privacy.md`. The notes to the reviewer are kept out of the repository.

1. Bump `version` in `platforms/firefox/manifest.json`, and commit. The source archive holds the last commit, so the script refuses to run with uncommitted changes in `navigator_extension`.
2. First listed version, by hand: run `npm run package:firefox` and `npm run source:firefox`. On [Submit a New Add-on](https://addons.mozilla.org/developers/addon/submit/), choose **On this site** and upload the `.zip` from `dist/package`. Fill in the listing from `store/listing.md`, and when asked for the source code, upload `dist/source/cvmaker-extension-source.zip`. If you already signed it unlisted with these keys, the add-on exists on your account: open it in the [Developer Hub](https://addons.mozilla.org/developers/addons) and use **Upload New Version** instead.
3. Next versions, from `navigator_extension` with the keys in `.env`:

```powershell
npm run sign:firefox:listed
```

It builds, packs the sources and sends both for review. Mozilla signs and publishes the version once a reviewer approves it, which can take a few days.

## Building from source

For Mozilla's reviewers, from the root of the source archive, with Node.js 22 or later:

```
npm ci
npm run build:firefox
```

The add-on is in `dist/firefox`, built by Vite from `src/` and `platforms/firefox/` (`vite.config.ts`).

## Notes

- If autofill doesn't trigger, check the extension's **Permissions** tab and allow access to all websites.
- Without a Mozilla account, Firefox Developer Edition or Nightly can run unsigned builds: set `xpinstall.signatures.required` to `false` in `about:config`. Regular Firefox can't.
