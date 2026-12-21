import { buildTree, childrenOf, allTabs, filterTabs, findNode, DEFAULT_MULTI_PART_SUFFIXES } from './domain.js';
import { loadSuffixes } from './settings.js';

const api = globalThis.browser ?? globalThis.chrome;
const CONFIRM_THRESHOLD = 10; // ask for a second click when closing this many tabs or more
const CONFIRM_MS = 3000;
const MAX_REMEMBERED = 100; // expanded groups remembered across popup openings

const treeEl = document.getElementById('tree');
const summaryEl = document.getElementById('summary');
const filterEl = document.getElementById('filter');
const errorEl = document.getElementById('error');

let suffixes = new Set(DEFAULT_MULTI_PART_SUFFIXES);

// Groups the user drilled into, remembered across popup openings (most recent last).
let expanded = new Set();
// While filtering, every group is open; this holds the ones the user folded during this search.
let foldedWhileFiltering = new Set();
let lastQuery = '';
// Group currently waiting for its confirming second click: { name, timer }.
let confirming = null;

async function loadExpanded() {
  const { expanded: saved = [] } = await api.storage.local.get('expanded');
  expanded = new Set(saved);
}

function rememberExpanded(name, open) {
  expanded.delete(name);
  if (open) expanded.add(name);
  while (expanded.size > MAX_REMEMBERED) expanded.delete(expanded.values().next().value);
  api.storage.local.set({ expanded: [...expanded] }).catch((e) => console.warn('TabMage: could not save state', e));
}

function query() {
  return filterEl.value.trim().toLowerCase();
}

function showError(message, error) {
  if (error) console.error('TabMage:', message, error);
  errorEl.textContent = message;
  errorEl.hidden = false;
  clearTimeout(showError.timer);
  showError.timer = setTimeout(() => { errorEl.hidden = true; }, 6000);
}

// Rows are sorted by count when first shown, then keep their position for the rest of
// this popup session, so closing tabs doesn't make the list jump around under the cursor.
const rank = new Map();
function stable(nodes) {
  for (const n of nodes) if (!rank.has(n.name)) rank.set(n.name, rank.size); // nodes arrive count-sorted
  return nodes.sort((a, b) => rank.get(a.name) - rank.get(b.name));
}

/** Current tree of the tabs that are visible with the current filter. */
async function currentTree() {
  const tabs = await api.tabs.query({});
  return { tabs, roots: buildTree(filterTabs(tabs, query()), suffixes) };
}

// Renders can overlap (typing, live tab events); only the newest one may touch the DOM.
let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  let tabs, roots;
  try {
    ({ tabs, roots } = await currentTree());
  } catch (e) {
    showError('Could not read tabs.', e);
    return;
  }
  if (seq !== renderSeq) return;

  const q = query();
  if (q !== lastQuery) {
    foldedWhileFiltering = new Set();
    lastQuery = q;
  }
  const windows = new Set(tabs.map((t) => t.windowId)).size;
  const shown = roots.reduce((n, r) => n + r.count, 0);
  summaryEl.textContent = q
    ? `${shown} of ${tabs.length} tabs match`
    : `${tabs.length} tabs · ${windows} window${windows === 1 ? '' : 's'}`;

  const focusKey = document.activeElement?.dataset?.key;
  const items = stable(roots).map((n) => renderNode(n, q));
  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = q ? 'No matching tabs' : 'No tabs';
    items.push(empty);
  }
  treeEl.replaceChildren(...items);
  if (focusKey) treeEl.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus();
}

let renderTimer;
function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 150);
}

function renderNode(node, q) {
  const li = document.createElement('li');
  const kids = stable(childrenOf(node));
  const canExpand = kids.length > 0 || node.tabs.length > 0;
  const isOpen = canExpand && (q ? !foldedWhileFiltering.has(node.name) : expanded.has(node.name));

  const row = document.createElement('div');
  row.className = 'row domain';

  const toggle = document.createElement('button');
  toggle.className = 'toggle' + (canExpand ? '' : ' empty');
  toggle.textContent = isOpen ? '▾' : '▸';
  toggle.dataset.key = `toggle:${node.name}`;
  toggle.setAttribute('aria-expanded', String(isOpen));
  toggle.setAttribute('aria-label', `${kids.length ? 'Subdomains' : 'Tabs'} of ${node.name}`);
  toggle.title = kids.length ? 'Split into subdomains' : 'Show tabs';
  if (!canExpand) toggle.tabIndex = -1;
  const flip = () => {
    if (!canExpand) return;
    if (q) {
      if (isOpen) foldedWhileFiltering.add(node.name);
      else foldedWhileFiltering.delete(node.name);
    } else {
      rememberExpanded(node.name, !isOpen);
    }
    render();
  };
  toggle.addEventListener('click', flip);

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = node.name;
  name.title = node.name;
  name.addEventListener('click', flip); // mouse shortcut; keyboard users use the toggle button

  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = node.count;

  row.append(toggle, name, count, closeButton(node, q));
  li.append(row);

  if (isOpen) {
    const ul = document.createElement('ul');
    ul.append(...kids.map((k) => renderNode(k, q)), ...node.tabs.map(renderTab));
    li.append(ul);
  }
  return li;
}

function closeButton(node, q) {
  const tabs = allTabs(node);
  const closable = tabs.filter((t) => !t.pinned).length;
  const pinned = tabs.length - closable;
  const what = q ? `matching tab(s) on ${node.name}` : `tab(s) on ${node.name}`;
  const isConfirming = confirming?.name === node.name;

  const btn = document.createElement('button');
  btn.className = 'close' + (isConfirming ? ' confirm' : '');
  btn.dataset.key = `close:${node.name}`;
  btn.textContent = isConfirming ? `Close ${closable}?` : '✕ Close';
  btn.title = `Close ${closable} ${what}` + (pinned ? ` (${pinned} pinned kept)` : '');
  btn.setAttribute('aria-label', btn.title);
  btn.disabled = !closable;
  btn.addEventListener('click', () => closeGroup(node.name));
  return btn;
}

/** Closes the group's tabs as they are *now* (not as they were when the popup was drawn). */
async function closeGroup(name) {
  try {
    const { tabs, roots } = await currentTree();
    const node = findNode(roots, name);
    const ids = node ? allTabs(node).filter((t) => !t.pinned).map((t) => t.id) : [];
    if (!ids.length) return render();

    if (ids.length >= CONFIRM_THRESHOLD && confirming?.name !== name) {
      clearTimeout(confirming?.timer);
      confirming = { name, timer: setTimeout(() => { confirming = null; render(); }, CONFIRM_MS) };
      return render();
    }
    clearTimeout(confirming?.timer);
    confirming = null;
    await closeTabs(ids, tabs);
  } catch (e) {
    showError('Could not close the tabs.', e);
  }
  render();
}

/** Removes tabs, but never all of them: closing the last tab would close the browser. */
async function closeTabs(ids, allOpenTabs) {
  if (ids.length >= allOpenTabs.length) await api.tabs.create({});
  await api.tabs.remove(ids);
}

function renderTab(tab) {
  const li = document.createElement('li');
  const row = document.createElement('div');
  row.className = 'row tab' + (tab.active ? ' active' : '');

  const icon = document.createElement('img');
  icon.className = 'favicon';
  icon.alt = '';
  icon.src = tab.favIconUrl && /^(https?|data):/.test(tab.favIconUrl) ? tab.favIconUrl : 'icons/icon-16.png';
  icon.addEventListener('error', () => { icon.src = 'icons/icon-16.png'; }, { once: true });

  const name = document.createElement('button');
  name.className = 'name link-like';
  name.dataset.key = `tab:${tab.id}`;
  name.textContent = tab.title || tab.url;
  name.title = tab.url;
  name.addEventListener('click', async () => {
    try {
      await api.tabs.update(tab.id, { active: true });
      await api.windows.update(tab.windowId, { focused: true });
      window.close();
    } catch (e) {
      showError('That tab no longer exists.', e);
      render();
    }
  });

  row.append(icon, name);
  if (tab.pinned) {
    const pin = document.createElement('span');
    pin.className = 'pin';
    pin.textContent = '📌';
    pin.title = 'Pinned – not closed by group close';
    row.append(pin);
  }

  const close = document.createElement('button');
  close.className = 'close';
  close.textContent = '✕';
  close.title = 'Close this tab';
  close.setAttribute('aria-label', `Close tab: ${tab.title || tab.url}`);
  close.addEventListener('click', async () => {
    try {
      await closeTabs([tab.id], await api.tabs.query({}));
    } catch (e) {
      showError('Could not close the tab.', e);
    }
    render();
  });
  row.append(close);

  li.append(row);
  return li;
}

// Diagnostics for tabs that aren't grouped by domain (e.g. Firefox lazily restored tabs
// that may report about:blank). Logged to the popup console and copyable via the footer link.
async function debugInfo() {
  const tabs = await api.tabs.query({});
  const odd = tabs.filter((t) => !/^https?:/.test(t.url || ''));
  return {
    extension: api.runtime.getManifest().version,
    userAgent: navigator.userAgent,
    totalTabs: tabs.length,
    nonWebTabs: odd.map((t) => ({
      url: t.url, pendingUrl: t.pendingUrl, title: t.title, status: t.status,
      discarded: t.discarded, hidden: t.hidden, active: t.active, pinned: t.pinned,
      hasFavicon: !!t.favIconUrl, lastAccessed: t.lastAccessed,
    })),
  };
}

const debugBtn = document.getElementById('debug');
debugBtn.addEventListener('click', async () => {
  try {
    const info = await debugInfo();
    console.info('TabMage debug info', info);
    await navigator.clipboard.writeText('```json\n' + JSON.stringify(info, null, 2) + '\n```');
    debugBtn.textContent = `Copied (${info.nonWebTabs.length} non-web tabs)`;
  } catch (e) {
    console.error('TabMage: copying debug info failed', e);
    debugBtn.textContent = 'Copy failed – see popup console';
  }
});

document.getElementById('settings').addEventListener('click', () => {
  api.runtime.openOptionsPage();
  window.close();
});

filterEl.addEventListener('input', render);

// Keep the list live while the popup is open.
for (const event of [api.tabs.onCreated, api.tabs.onRemoved, api.tabs.onUpdated, api.tabs.onAttached]) {
  event.addListener(scheduleRender);
}

try {
  await loadExpanded();
  suffixes = new Set(await loadSuffixes());
} catch (e) {
  showError('Could not load settings – using defaults.', e);
}
render();
debugInfo().then((info) => console.debug('TabMage debug info', info), () => {});
