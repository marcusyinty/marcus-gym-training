// Runs the browser tests: builds the site, serves it, and lets several pages of one headless Chrome work at once.
//   npm run test:browser
//   npm run test:browser -- rest body        only the tests in files or with names that contain one of these words
//   BASE_URL=https://… npm run test:browser  against a site that is already there
// Exit code 1 if anything failed. Pictures of every screen land in review-shots/ (not in git).
import { execFileSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SCRATCH, startChrome } from './chrome.mjs';
import { openPage } from './page.mjs';
import { serve } from './server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const TEST_MS = 90_000;
const words = process.argv.slice(2).map((word) => word.toLowerCase());

const tests = [];
for (const file of readdirSync(path.join(HERE, 'tests')).sort()) {
  const { default: cases, needsBuild } = await import(pathToFileURL(path.join(HERE, 'tests', file)).href);
  const subject = path.basename(file, '.mjs');
  if (needsBuild && process.env.BASE_URL) {
    console.log(`Left out: ${subject}, which needs a build of its own`);
    continue;
  }
  for (const [name, run] of Object.entries(cases)) tests.push({ name: `${subject}: ${name}`, run });
}
const wanted = words.length > 0 ? tests.filter(({ name }) => words.some((word) => name.toLowerCase().includes(word))) : tests;

const folder = path.join(SCRATCH, 'site');
const vite = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
let site = { url: process.env.BASE_URL, folder: null, stop: () => {} };
if (!process.env.BASE_URL) {
  execFileSync(process.execPath, [vite, 'build', '--outDir', folder, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' });
  site = await serve(folder);
}
const chrome = await startChrome();
const started = Date.now();
let failed = 0;
console.log(`${wanted.length} browser tests against ${site.url}\n`);

const runOne = async ({ name, run }) => {
  const pages = [];
  const begin = Date.now();
  const open = async (options = {}) => {
    const page = await openPage(chrome, options.url ?? site.url, options);
    pages.push(page);
    return page;
  };
  let error = null;
  let timer;
  try {
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Took longer than ${TEST_MS / 1000} s`)), TEST_MS);
    });
    await Promise.race([run({ open, folder }), late]);
    // A test that expects a warning empties the list itself
    const problems = pages.flatMap((page) => page.problems);
    if (problems.length > 0) throw new Error(`The page reported: ${problems.join('\n')}`);
  } catch (caught) {
    error = caught;
  }
  clearTimeout(timer);
  await Promise.all(pages.map((page) => page.close().catch(() => {})));
  const seconds = ((Date.now() - begin) / 1000).toFixed(1);
  if (error) failed += 1;
  console.log(error ? `FAIL  ${name} (${seconds} s)\n      ${String(error.message).split('\n').slice(0, 24).join('\n      ')}` : `PASS  ${name} (${seconds} s)`);
};

try {
  const queue = [...wanted];
  // Most of the time a test waits for something to arrive
  const workers = Math.min(6, os.availableParallelism() + 1);
  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (queue.length > 0) await runOne(queue.shift());
    })
  );
} finally {
  await chrome.stop();
  await site.stop();
  rmSync(path.join(SCRATCH, 'downloads'), { recursive: true, force: true });
}
console.log(`\n${wanted.length - failed} of ${wanted.length} passed${failed ? `, ${failed} FAILED` : ''} (${Math.round((Date.now() - started) / 1000)} s)`);
process.exit(failed || wanted.length === 0 ? 1 : 0);
