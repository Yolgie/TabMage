// Domain parsing + tab tree building. Pure logic, no browser APIs (unit-testable in Node).

// Multi-label public suffixes we care about. Not the full Public Suffix List,
// but covers the common cases (incl. Austrian ones) and hosting platforms where
// every subdomain belongs to a different owner.
const MULTI_PART_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'ltd.uk', 'plc.uk',
  'co.at', 'or.at', 'ac.at', 'gv.at',
  'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au',
  'co.nz', 'co.jp', 'ne.jp', 'or.jp', 'co.kr', 'co.in', 'co.za',
  'com.br', 'com.cn', 'com.mx', 'com.tr', 'com.sg', 'com.hk', 'com.tw',
  'github.io', 'gitlab.io', 'pages.dev', 'workers.dev', 'vercel.app',
  'netlify.app', 'herokuapp.com', 'web.app', 'firebaseapp.com',
  'azurewebsites.net', 'cloudfront.net', 'blogspot.com',
]);

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/** Returns the registrable "main" domain, e.g. git.internal.example.com -> example.com */
export function registrableDomain(host) {
  if (!host || IPV4.test(host) || host.includes(':') || !host.includes('.')) return host;
  const labels = host.split('.');
  const lastTwo = labels.slice(-2).join('.');
  const n = MULTI_PART_SUFFIXES.has(lastTwo) ? 3 : 2;
  return labels.slice(-n).join('.');
}

/** Grouping key for a tab URL: hostname for web pages, a pseudo-group for everything else. */
export function hostOf(url) {
  let u;
  try { u = new URL(url); } catch { return { host: '(unknown)', special: true }; }
  if (u.protocol === 'http:' || u.protocol === 'https:') {
    return { host: u.hostname.replace(/^www\./, '').toLowerCase(), special: false };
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
export function buildTree(tabs) {
  const roots = new Map();
  for (const tab of tabs) {
    const { host, special } = hostOf(tab.url || tab.pendingUrl || '');
    const root = special ? host : registrableDomain(host);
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
