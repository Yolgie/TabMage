# TabMage

Browser extension (Chrome + Firefox, Manifest V3) that lists all open tabs across all windows,
grouped by main domain, with drill-down into subdomains and one-click "close all" per group.

- `example.com (14)` → ▸ splits into `jira.example.com`, `internal.example.com` → `git.internal.example.com`, …
- **✕ Close** closes every tab in that group (incl. subdomains). Pinned tabs are kept. 10+ tabs need a second click.
- Click a tab title to jump to it. Expanded groups are remembered between popup openings.
- Filter box narrows the list by domain name.

## Install (development)

**Chrome/Edge:** `chrome://extensions` → enable Developer mode → *Load unpacked* → pick `src/`.

**Firefox:** `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on* → pick `src/manifest.json`.
Requires Firefox 140+.
(Temporary add-ons are removed on restart; for a permanent install, sign it as an unlisted add-on on
addons.mozilla.org, or use Firefox Developer Edition with `xpinstall.signatures.required=false`.)

## Development

```sh
npm install       # dev tools + enables the pre-commit hook (lint + tests)
npm run lint      # ESLint + web-ext lint (Mozilla's extension validator)
npm run lint:fix  # auto-fix ESLint issues
npm test          # domain grouping unit tests
npm run build     # -> dist/tabmage-<version>.zip
sh scripts/make_icons.sh   # render assets/icon.svg -> src/icons (needs rsvg-convert)
```

## About

Made by a human engineer with AI assistance: the idea, requirements, design decisions and testing
are human; much of the code and the icon were written with an AI coding assistant and reviewed by a human.

## License

Released into the public domain under [The Unlicense](LICENSE).
