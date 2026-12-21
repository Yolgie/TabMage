import { DEFAULT_MULTI_PART_SUFFIXES, parseSuffixList } from './domain.js';
import { loadSuffixes, saveSuffixes } from './settings.js';

const textarea = document.getElementById('suffixes');
const status = document.getElementById('status');

function show(list) {
  textarea.value = list.join('\n') + '\n';
}

function flash(message, isError = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
  clearTimeout(flash.timer);
  flash.timer = setTimeout(() => { status.textContent = ''; }, isError ? 10000 : 5000);
}

document.getElementById('save').addEventListener('click', async () => {
  const { suffixes, ignored } = parseSuffixList(textarea.value);
  try {
    await saveSuffixes(suffixes);
  } catch (e) {
    console.error('TabMage: saving settings failed', e);
    flash(`Could not save: ${e.message || e}`, true);
    return;
  }
  show(suffixes);
  flash(`Saved ${suffixes.length} entries.` + (ignored.length ? ` Ignored invalid: ${ignored.join(', ')}` : ''));
});

document.getElementById('reset').addEventListener('click', async () => {
  try {
    await saveSuffixes(DEFAULT_MULTI_PART_SUFFIXES);
  } catch (e) {
    flash(`Could not reset: ${e.message || e}`, true);
    return;
  }
  show(DEFAULT_MULTI_PART_SUFFIXES);
  flash('Restored defaults.');
});

try {
  show(await loadSuffixes());
} catch (e) {
  console.error('TabMage: loading settings failed', e);
  show(DEFAULT_MULTI_PART_SUFFIXES);
  flash('Could not load your settings – showing defaults.', true);
}
