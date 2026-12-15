#!/usr/bin/env node
// Clones the content repo for `astro build` to read (`astro/src/content.config.ts`),
// builds the assistant's prompts from it, and copies them to `prompts/`.
// Needs CONTENT_REPO_URL, CONTENT_REPO_USER and CONTENT_REPO_TOKEN.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = join(ROOT, '.data/content-repo');
const PROMPTS_DIR = join(ROOT, 'prompts');

const required = [
  'CONTENT_REPO_URL',
  'CONTENT_REPO_USER',
  'CONTENT_REPO_TOKEN',
];

// Git asks this for the login, so the token is never part of a command or a
// URL, either of which could end up in the build log.
const credentialHelper =
  '!f() { echo "username=$CONTENT_REPO_USER"; echo "password=$CONTENT_REPO_TOKEN"; }; f';

const run = (command, args, cwd = ROOT) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' });

function main() {
  const missing = required.filter((name) => !process.env[name]);

  // Without content there's no site, so this stops the deploy.
  if (missing.length > 0) {
    throw new Error(`Set ${missing.join(', ')}.`);
  }

  rmSync(CONTENT_DIR, { recursive: true, force: true });
  run('git', [
    '-c',
    `credential.helper=${credentialHelper}`,
    'clone',
    '--depth=1',
    '--quiet',
    process.env.CONTENT_REPO_URL,
    CONTENT_DIR,
  ]);
  console.log('[fetch-content] Cloned the content repo');

  run('node', ['scripts/build-prompt.mts'], CONTENT_DIR);
  mkdirSync(PROMPTS_DIR, { recursive: true });

  // The redesign's prompt is newer than some versions of the content repo.
  ['system-prompt.md', 'agent-prompt.md']
    .filter((name) => existsSync(join(CONTENT_DIR, 'dist', name)))
    .forEach((name) => {
      copyFileSync(join(CONTENT_DIR, 'dist', name), join(PROMPTS_DIR, name));
      console.log(`[fetch-content] Wrote prompts/${name}`);
    });
}

try {
  main();
} catch (error) {
  console.error('[fetch-content]', error.message);
  process.exit(1);
}
