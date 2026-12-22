# TabMage

Browser extension (Chrome + Firefox, Manifest V3) that lists all open tabs across all windows,
grouped by main domain, with drill-down into subdomains and one-click "close all" per group.

- `example.com (14)` → ▸ splits into `jira.example.com`, `internal.example.com` → `git.internal.example.com`, …
- **✕ Close** closes every tab in that group (incl. subdomains). Pinned tabs are kept. 10+ tabs need a second click.
  If that would close every open tab, a new empty tab is opened first so the browser stays open.
- Click a tab title to jump to it. Expanded groups are remembered between popup openings.
- Filter box matches tab addresses and titles. While filtering, **✕ Close** only closes the matching tabs.
- The list updates live while the popup is open.
- **Settings** (link in the popup footer): edit the list of multi-part domain endings such as `co.uk` or
  `github.io`, where one more part of the address is kept for grouping. Add your own, e.g. `internal.example.com`, to
  give each of its subdomains its own top-level group. Only your changes to the defaults are stored (browser sync storage), so new defaults in `src/domain.js` still apply.
- **Copy debug info** (popup footer): copies details about tabs that aren't normal web pages, for bug reports.

## Install (development)

**Chrome/Edge:** `chrome://extensions` → enable Developer mode → *Load unpacked* → pick `src/`.

**Firefox:** `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on* → pick `src/manifest.json`.
Requires Firefox 140+.
(Temporary add-ons are removed on restart; for a permanent install, sign it as an unlisted add-on on
addons.mozilla.org, or use Firefox Developer Edition with `xpinstall.signatures.required=false`.)

## Notes

- Tabs in private/incognito windows are only listed if you allow the extension there
  (Firefox: add-on settings → *Run in Private Windows*; Chrome: extension details → *Allow in Incognito*).
- Internationalised domains are shown in their `xn--…` form on purpose: it avoids look-alike domains
  being displayed as something they are not.

## Development

```sh
npm install       # dev tools + enables the pre-commit hook (lint + tests)
npm run lint      # ESLint + web-ext lint (Mozilla's extension validator)
npm run lint:fix  # auto-fix ESLint issues
npm test          # domain grouping unit tests
npm run build     # -> dist/tabmage-<version>.zip
sh scripts/make_icons.sh   # render assets/icon.svg -> src/icons
```

`make_icons.sh` needs `rsvg-convert` (Debian/Ubuntu: `sudo apt install librsvg2-bin`).
There is no CI: before merging a Dependabot PR, pull it and run `npm install && npm run lint && npm test`.

## About

Made by a human engineer with AI assistance: the idea, requirements, design decisions and testing
are human; much of the code and the icon were written with an AI coding assistant and reviewed by a human.

## Privacy

TabMage collects no data and makes no network requests. See [PRIVACY.md](PRIVACY.md).

## License

Released into the public domain under [The Unlicense](LICENSE).
