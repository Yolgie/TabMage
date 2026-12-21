// Persistent user settings (synced across the user's browsers when browser sync is on).
import { DEFAULT_MULTI_PART_SUFFIXES } from './domain.js';

const api = () => globalThis.browser ?? globalThis.chrome;
const KEY = 'suffixOverrides';

// Only the user's changes relative to the built-in defaults are stored ({ added, removed }),
// so improvements to the defaults still reach users who customised the list.

/** Effective list = defaults minus removed, plus added. */
export function applyOverrides(defaults, { added = [], removed = [] } = {}) {
  const gone = new Set(removed);
  const list = defaults.filter((s) => !gone.has(s));
  for (const s of added) if (!list.includes(s)) list.push(s);
  return list;
}

/** The overrides that turn `defaults` into `list`. */
export function diffOverrides(defaults, list) {
  const want = new Set(list);
  const base = new Set(defaults);
  return {
    added: list.filter((s) => !base.has(s)),
    removed: defaults.filter((s) => !want.has(s)),
  };
}

export async function loadSuffixes() {
  const { [KEY]: overrides } = await api().storage.sync.get(KEY);
  return applyOverrides(DEFAULT_MULTI_PART_SUFFIXES, overrides);
}

export async function saveSuffixes(list) {
  const overrides = diffOverrides(DEFAULT_MULTI_PART_SUFFIXES, list);
  if (!overrides.added.length && !overrides.removed.length) await api().storage.sync.remove(KEY);
  else await api().storage.sync.set({ [KEY]: overrides });
}
