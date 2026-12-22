# Taking the store screenshots

Manual guide (~15 minutes). Save the results in `store/screenshots/`.

## Setup

1. Use a fresh browser profile, so no real tabs or bookmarks show up:
   Chrome: profile menu → *Add* → *Continue without an account*. Firefox: `about:profiles` → *Create a New Profile*.
2. Load TabMage from `src/` in that profile (see README).
3. Open ~30–40 tabs in 2–3 windows:
   - one site with nested subdomains for the drill-down (e.g. `jira.`, `git.internal.`, `wiki.internal.` of one
     domain; only use work tabs if the titles aren't confidential, otherwise e.g. `en.`/`de.wikipedia.org`)
   - 8–10 tabs of one site (e.g. GitHub repos)
   - a handful of single tabs
   - one `*.co.uk` site with a subdomain (e.g. `news.bbc.co.uk`) to show multi-part endings
   - one pinned tab
4. Display scaling 100%: the Chrome Web Store wants exactly 1280×800 (or 640×400).

## The shots

| # | State | Shows |
|---|---|---|
| 1 | Popup open, all groups collapsed | Grouping and counts, busiest site first |
| 2 | Nested site expanded two levels, one leaf showing its tabs | Drill-down like folders |
| 3 | A word in the search box that matches tabs on 2–3 sites | Title search; closing only closes the matches |
| 4 | Settings page with one custom entry (e.g. `internal.example.com`) | Customisation |
| 5 | (optional) Popup in dark mode | Dark mode support |

Keeping the popup open while taking the screenshot:

- Chrome: right-click the TabMage icon → *Inspect popup*.
- Firefox: `about:debugging` → *Inspect* on TabMage → `⋯` menu → *Disable Popup Auto-Hide*.

Capture the browser window with the popup open, then crop or pad to 1280×800. Plain window screenshots are fine
for both stores; a branded background with a headline is optional.

## Store requirements

- AMO (Firefox): any size, 1280×800 recommended; screenshots optional but help a lot. Icon comes from the add-on.
- Chrome Web Store: at least one 1280×800 screenshot, plus a 440×280 promo tile (hat on purple background with the
  name next to it is enough; can be rendered from `assets/icon.svg` with `rsvg-convert`).
