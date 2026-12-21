import { buildTree, childrenOf, allTabs } from './domain.js';
import { loadSuffixes } from './settings.js';

const api = globalThis.browser ?? globalThis.chrome;
const CONFIRM_THRESHOLD = 10; // ask for a second click when closing this many tabs or more

const treeEl = document.getElementById('tree');
const summaryEl = document.getElementById('summary');
const filterEl = document.getElementById('filter');

// Remember which domains are drilled down, so e.g. example.com stays split up.
let expanded = new Set();
let suffixes;

async function loadExpanded() {
  const { expanded: saved = [] } = await api.storage.local.get('expanded');
  expanded = new Set(saved);
}

function saveExpanded() {
  api.storage.local.set({ expanded: [...expanded] });
}

// Rows are sorted by count when first shown, then keep their position for the rest of
// this popup session, so closing tabs doesn't make the list jump around under the cursor.
const rank = new Map();
function stable(nodes) {
  for (const n of nodes) if (!rank.has(n.name)) rank.set(n.name, rank.size); // nodes arrive count-sorted
  return nodes.sort((a, b) => rank.get(a.name) - rank.get(b.name));
}

async function render() {
  const tabs = await api.tabs.query({});
  const windows = new Set(tabs.map((t) => t.windowId)).size;
  summaryEl.textContent = `${tabs.length} tabs · ${windows} window${windows === 1 ? '' : 's'}`;

  const q = filterEl.value.trim().toLowerCase();
  let roots = stable(buildTree(tabs, suffixes));
  if (q) roots = roots.filter((r) => matches(r, q));

  treeEl.replaceChildren(...roots.map((n) => renderNode(n, q)));
  if (!roots.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = q ? 'No matching domains' : 'No tabs';
    treeEl.replaceChildren(empty);
  }
}

function matches(node, q) {
  return node.name.includes(q) || [...node.children.values()].some((c) => matches(c, q));
}

function renderNode(node, q) {
  const li = document.createElement('li');
  const kids = stable(childrenOf(node));
  const canExpand = kids.length > 0 || node.tabs.length > 0;
  // While filtering, auto-open nodes whose subdomains match so the hit is visible.
  const isOpen = expanded.has(node.name) || (q && !node.name.includes(q) && matches(node, q));

  const row = document.createElement('div');
  row.className = 'row domain';

  const toggle = document.createElement('button');
  toggle.className = 'toggle' + (canExpand ? '' : ' empty');
  toggle.textContent = isOpen ? '▾' : '▸';
  toggle.title = kids.length ? 'Split into subdomains' : 'Show tabs';
  const flip = () => {
    if (!canExpand) return;
    if (expanded.has(node.name)) expanded.delete(node.name);
    else expanded.add(node.name);
    saveExpanded();
    render();
  };
  toggle.addEventListener('click', flip);

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = node.name;
  name.title = node.name;
  name.addEventListener('click', flip);

  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = node.count;

  row.append(toggle, name, count, closeButton(allTabs(node), node.name));
  li.append(row);

  if (isOpen) {
    const ul = document.createElement('ul');
    ul.append(...kids.filter((k) => !q || matches(k, q) || node.name.includes(q)).map((k) => renderNode(k, q)));
    ul.append(...node.tabs.map(renderTab));
    li.append(ul);
  }
  return li;
}

function closeButton(tabs, label) {
  const closable = tabs.filter((t) => !t.pinned);
  const pinned = tabs.length - closable.length;
  const btn = document.createElement('button');
  btn.className = 'close';
  btn.textContent = '✕ Close';
  btn.title = `Close ${closable.length} tab(s) on ${label}` + (pinned ? ` (${pinned} pinned kept)` : '');
  if (!closable.length) btn.disabled = true;

  btn.addEventListener('click', async () => {
    if (closable.length >= CONFIRM_THRESHOLD && !btn.classList.contains('confirm')) {
      btn.classList.add('confirm');
      btn.textContent = `Close ${closable.length}?`;
      setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = '✕ Close'; }, 3000);
      return;
    }
    await api.tabs.remove(closable.map((t) => t.id));
    render();
  });
  return btn;
}

function renderTab(tab) {
  const li = document.createElement('li');
  const row = document.createElement('div');
  row.className = 'row tab' + (tab.active ? ' active' : '');

  const icon = document.createElement('img');
  icon.className = 'favicon';
  icon.src = tab.favIconUrl && /^(https?|data):/.test(tab.favIconUrl) ? tab.favIconUrl : 'icons/icon-16.png';
  icon.addEventListener('error', () => { icon.src = 'icons/icon-16.png'; }, { once: true });

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = tab.title || tab.url;
  name.title = tab.url;
  name.addEventListener('click', async () => {
    await api.tabs.update(tab.id, { active: true });
    await api.windows.update(tab.windowId, { focused: true });
    window.close();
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
  close.addEventListener('click', async () => { await api.tabs.remove(tab.id); render(); });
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
  const info = await debugInfo();
  console.info('TabMage debug info', info);
  try {
    await navigator.clipboard.writeText('```json\n' + JSON.stringify(info, null, 2) + '\n```');
    debugBtn.textContent = `Copied (${info.nonWebTabs.length} non-web tabs)`;
  } catch (e) {
    console.error('TabMage: clipboard failed', e);
    debugBtn.textContent = 'Copy failed – see popup console';
  }
});

document.getElementById('settings').addEventListener('click', () => {
  api.runtime.openOptionsPage();
  window.close();
});

filterEl.addEventListener('input', render);
await loadExpanded();
suffixes = new Set(await loadSuffixes());
render();
debugInfo().then((info) => console.debug('TabMage debug info', info));
