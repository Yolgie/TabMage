// Domain parsing + tab tree building. Pure logic, no browser APIs (unit-testable in Node).

// Domain endings under which every subdomain belongs to a different owner, so
// "news.bbc.co.uk" groups as "bbc.co.uk" (not "co.uk"). Not the full Public Suffix List,
// just common cases. Users can edit this list on the options page; these are the defaults.
export const DEFAULT_MULTI_PART_SUFFIXES = [
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'ltd.uk', 'plc.uk',
  'co.at', 'or.at', 'ac.at', 'gv.at',
  'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au',
  'co.nz', 'co.jp', 'ne.jp', 'or.jp', 'co.kr', 'co.in', 'co.za',
  'com.br', 'com.cn', 'com.mx', 'com.tr', 'com.sg', 'com.hk', 'com.tw',
  'github.io', 'gitlab.io', 'pages.dev', 'workers.dev', 'vercel.app',
  'netlify.app', 'herokuapp.com', 'web.app', 'firebaseapp.com',
  'azurewebsites.net', 'cloudfront.net', 'blogspot.com',
];

const DEFAULT_SET = new Set(DEFAULT_MULTI_PART_SUFFIXES);
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * Returns the registrable "main" domain: git.internal.example.com -> example.com.
 * If the host ends in one of `suffixes`, one more label is kept (longest match wins),
 * e.g. with "internal.example.com" in the list, git.internal.example.com is its own group.
 */
export function registrableDomain(host, suffixes = DEFAULT_SET) {
  if (!host || IPV4.test(host) || host.includes(':') || !host.includes('.')) return host;
  const labels = host.split('.');
  for (let i = 0; i < labels.length - 1; i++) {
    if (suffixes.has(labels.slice(i + 1).join('.'))) return labels.slice(i).join('.');
  }
  return labels.slice(-2).join('.');
}

/**
 * Parses the user's suffix list (one per line; blank lines and # comments ignored).
 * Returns the cleaned, de-duplicated entries plus the lines that were ignored as invalid.
 */
export function parseSuffixList(text) {
  const suffixes = [];
  const ignored = [];
  for (const line of text.split(/\r?\n/)) {
    const raw = line.replace(/#.*/, '').trim();
    if (!raw) continue;
    const s = raw.toLowerCase().replace(/^\*?\.+/, '').replace(/\.+$/, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s)) ignored.push(raw);
    else if (!suffixes.includes(s)) suffixes.push(s);
  }
  return { suffixes, ignored };
}

/** Grouping key for a tab URL: hostname for web pages, a pseudo-group for everything else. */
export function hostOf(url) {
  let u;
  try { u = new URL(url); } catch { return { host: '(unknown)', special: true }; }
  if (u.protocol === 'http:' || u.protocol === 'https:') {
    return { host: u.hostname.replace(/^www\./, '').replace(/\.$/, '').toLowerCase(), special: false };
  }
  if (u.protocol === 'file:') return { host: 'Local files', special: true };
  return { host: 'Browser pages', special: true };
}

function newNode(name) {
  return { name, tabs: [], children: new Map(), count: 0 };
}

/**
 * Builds a tree: main domain -> next subdomain level -> ... -> exact host.
 * Each node: { name, tabs (tabs on exactly this host), children: Map, count (all tabs below) }.
 * Returns top-level nodes sorted by count desc.
 */
export function buildTree(tabs, suffixes = DEFAULT_SET) {
  const roots = new Map();
  for (const tab of tabs) {
    const { host, special } = hostOf(tab.url || tab.pendingUrl || '');
    const root = special ? host : registrableDomain(host, suffixes);
    if (!roots.has(root)) roots.set(root, newNode(root));
    let node = roots.get(root);
    node.count++;
    if (!special && host !== root) {
      // Walk prefix labels from the right: internal.example.com, git.internal.example.com
      const extra = host.slice(0, -(root.length + 1)).split('.');
      let name = root;
      for (let i = extra.length - 1; i >= 0; i--) {
        name = `${extra[i]}.${name}`;
        if (!node.children.has(name)) node.children.set(name, newNode(name));
        node = node.children.get(name);
        node.count++;
      }
    }
    node.tabs.push(tab);
  }
  return sortNodes([...roots.values()]);
}

function sortNodes(nodes) {
  return nodes.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function childrenOf(node) {
  return sortNodes([...node.children.values()]);
}

/** All tabs in a node's subtree. */
export function allTabs(node) {
  const out = [...node.tabs];
  for (const c of node.children.values()) out.push(...allTabs(c));
  return out;
}

/** Tabs whose address or title contains `query` (case-insensitive). */
export function filterTabs(tabs, query) {
  const q = query.trim().toLowerCase();
  if (!q) return tabs;
  return tabs.filter((t) => `${t.url || t.pendingUrl || ''}\n${t.title || ''}`.toLowerCase().includes(q));
}

/** Finds the node with the given name (a full hostname or group label) anywhere in the tree. */
export function findNode(nodes, name) {
  for (const n of nodes) {
    if (n.name === name) return n;
    const hit = findNode([...n.children.values()], name);
    if (hit) return hit;
  }
  return null;
}
