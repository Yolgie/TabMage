import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOverrides, diffOverrides } from '../src/settings.js';

const defaults = ['co.uk', 'github.io', 'pages.dev'];

test('diffOverrides stores only the changes', () => {
  assert.deepEqual(diffOverrides(defaults, ['pages.dev', 'co.uk', 'github.io']), { added: [], removed: [] }); // order is irrelevant
  assert.deepEqual(diffOverrides(defaults, ['co.uk', 'internal.example.com']), {
    added: ['internal.example.com'],
    removed: ['github.io', 'pages.dev'],
  });
});

test('applyOverrides round-trips and lets new defaults through', () => {
  const overrides = diffOverrides(defaults, ['co.uk', 'internal.example.com']);
  assert.deepEqual(applyOverrides(defaults, overrides), ['co.uk', 'internal.example.com']);
  // a later release adds a default: users with custom lists get it too
  assert.deepEqual(applyOverrides([...defaults, 'vercel.app'], overrides), ['co.uk', 'vercel.app', 'internal.example.com']);
  assert.deepEqual(applyOverrides(defaults, undefined), defaults);
});
