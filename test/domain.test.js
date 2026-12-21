import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registrableDomain, hostOf, buildTree, childrenOf, allTabs } from '../src/domain.js';

test('registrableDomain', () => {
  assert.equal(registrableDomain('git.internal.example.com'), 'example.com');
  assert.equal(registrableDomain('github.com'), 'github.com');
  assert.equal(registrableDomain('wd3.myworkday.com'), 'myworkday.com');
  assert.equal(registrableDomain('news.bbc.co.uk'), 'bbc.co.uk');
  assert.equal(registrableDomain('www.orf.co.at'), 'orf.co.at');
  assert.equal(registrableDomain('someone.github.io'), 'someone.github.io');
  assert.equal(registrableDomain('localhost'), 'localhost');
  assert.equal(registrableDomain('192.168.1.10'), '192.168.1.10');
});

test('hostOf strips www and groups non-web pages', () => {
  assert.deepEqual(hostOf('https://www.GitHub.com/x'), { host: 'github.com', special: false });
  assert.equal(hostOf('about:preferences').host, 'Browser pages');
  assert.equal(hostOf('chrome://extensions').host, 'Browser pages');
  assert.equal(hostOf('file:///C:/x.pdf').host, 'Local files');
});

test('buildTree nests subdomains with counts', () => {
  const urls = [
    'https://jira.example.com/browse/A-1',
    'https://jira.example.com/browse/A-2',
    'https://git.internal.example.com/repo',
    'https://wiki.internal.example.com/page',
    'https://example.com/',
    'https://github.com/a', 'https://github.com/b',
    'about:blank',
  ];
  const tabs = urls.map((url, id) => ({ id, url }));
  const roots = buildTree(tabs);
  assert.deepEqual(roots.map((r) => [r.name, r.count]), [['example.com', 5], ['github.com', 2], ['Browser pages', 1]]);

  const ex = roots[0];
  assert.equal(ex.tabs.length, 1); // the bare example.com tab
  assert.deepEqual(childrenOf(ex).map((c) => [c.name, c.count]), [['internal.example.com', 2], ['jira.example.com', 2]]);
  const internal = childrenOf(ex)[0];
  assert.deepEqual(childrenOf(internal).map((c) => c.name), ['git.internal.example.com', 'wiki.internal.example.com']);
  assert.deepEqual(allTabs(internal).map((t) => t.id).sort(), [2, 3]);
  assert.equal(allTabs(ex).length, 5);
});
