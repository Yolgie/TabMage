# Store listing texts

Copy-paste material for addons.mozilla.org (AMO) and the Chrome Web Store (CWS).
Screenshots are in `store/screenshots/` (regenerate with `npm run screenshots`).

## Name

TabMage

## Short description / summary

Used as the manifest `description` (CWS shows it as the summary, max 132 characters; AMO allows 250).

> See all open tabs grouped by domain, drill into subdomains and close whole groups at once.

## Full description

> Too many tabs? TabMage shows all your open tabs, across all windows, grouped by website, with the busiest
> sites first. Close a whole site with one click, or drill down when you only want some of it gone.
>
> **Group by domain.** Tabs are grouped by main domain: `jira.acme-corp.com`, `git.internal.acme-corp.com` and
> `acme-corp.com` all count towards `acme-corp.com`. The counts show where your tabs pile up.
>
> **Drill into subdomains.** Expand a group like a folder to split it up by subdomain, level by level. Close all
> of `acme-corp.com`, or just `jira.acme-corp.com`, or just the internal Git tabs. Expanded groups are remembered.
>
> **Close safely.**
> - Pinned tabs are never closed by a group close.
> - Closing 10 or more tabs asks for a second click.
> - TabMage never closes your last tab, so the browser stays open.
>
> **Find lost tabs.** Type in the search box to filter by address or title, then click a tab to jump to it. While
> filtering, closing a group only closes the tabs that match.
>
> **Your rules.** In the settings you can adjust which domain endings count as one unit (like `co.uk` or
> `github.io`). You can also add your own, e.g. `internal.acme-corp.com` to give each internal tool its own group.
>
> **Private by design.** TabMage has no server, no analytics and makes no network requests. Your tabs never leave
> your browser.
>
> Free and open source (public domain, Unlicense): https://github.com/Yolgie/TabMage

## Category

- AMO: **Tabs**
- CWS: **Productivity → Tools** (or *Workflow & Planning*)

## Links

- Homepage / source: https://github.com/Yolgie/TabMage
- Support: https://github.com/Yolgie/TabMage/issues
- Privacy policy: https://github.com/Yolgie/TabMage/blob/main/PRIVACY.md

## License (AMO)

AMO has no preset entry for the Unlicense: choose **"Custom license"** and paste the contents of `LICENSE`.

## Chrome Web Store: Privacy practices tab

**Single purpose**

> TabMage helps users manage open tabs: it lists them grouped by website domain and lets the user switch to
> tabs or close groups of tabs.

**Permission justifications**

- `tabs`:
  > Needed to read the address and title of open tabs, to group them by domain in the popup, and to close or
  > activate tabs when the user clicks the corresponding buttons. Tab data is only used locally in the popup.
- `storage`:
  > Stores the user's settings (custom list of domain endings) and which groups the user expanded in the popup.

**Remote code:** No, I am not using remote code.

**Data usage:** tick *none* of the data categories. TabMage does not collect or transmit user data; tab
addresses are only processed locally. Certify the three statements (no selling, no unrelated use, no
creditworthiness use).

**Trader status (EU DSA):** non-trader (free hobby project).

## AMO: notes for reviewers

> No build step, no minification: the uploaded zip is exactly the `src/` folder of
> https://github.com/Yolgie/TabMage. The add-on makes no network requests. To test: open a few tabs on different
> subdomains of one site, click the toolbar icon, expand a group with ▸ and use ✕ Close.

## AMO: data collection

The manifest declares `data_collection_permissions: none`; nothing to add in the listing.

## GitHub repository

**About / description:**

> Browser extension for Firefox and Chrome: see all open tabs grouped by domain, drill into subdomains and close whole groups at once.

**Website:** link to the AMO / Chrome Web Store page once published.

**Topics:** `browser-extension`, `firefox-addon`, `chrome-extension`, `webextension`, `manifest-v3`, `tabs`,
`tab-manager`, `productivity`, `javascript`

## Open decisions

- **Name.** "TabMage" is free in both stores, but "Tabs Magic" and "TabMagic" exist. Options: keep "TabMage",
  or add a descriptor to make it distinct without your name, e.g. "TabMage – Tabs by Domain" (store title;
  the toolbar tooltip can stay "TabMage").
- **First version:** publish 0.1.0, then move to 1.0.0 once it works in both stores.
- **Release automation:** later, a tag-triggered GitHub Action (`web-ext sign --channel listed` for AMO,
  `chrome-webstore-upload-cli` for Chrome). Do the first upload in each store by hand.
