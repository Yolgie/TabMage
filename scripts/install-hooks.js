// Points git at the versioned hooks in .githooks/ (run automatically by `npm install`).
import { execSync } from 'node:child_process';
import path from 'node:path';

try {
  const root = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
  const hooks = path.relative(root, path.resolve('.githooks')).split(path.sep).join('/');
  execSync(`git config core.hooksPath "${hooks}"`);
  console.log(`git hooks enabled: ${hooks}`);
} catch {
  console.log('not a git checkout – skipping git hook setup');
}
