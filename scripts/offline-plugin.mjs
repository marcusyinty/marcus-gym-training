// Vite plugin: after a build, writes dist/sw.js: the list of all built files in front of src/offline/worker.js.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const markOf = (content) => createHash('sha256').update(content).digest('hex').slice(0, 10);

export const offlineFiles = (folder) =>
  Object.fromEntries(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== 'sw.js' && !entry.name.endsWith('.map'))
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
      .map((file) => {
        const path = file.slice(folder.length).split(sep).join('/').replace(/^\/*/, '/');
        return [path === '/index.html' ? '/' : path, markOf(readFileSync(file))];
      })
  );

export const writeWorker = (root, folder) => {
  const worker = readFileSync(join(root, 'src/offline/worker.js'), 'utf8');
  writeFileSync(join(folder, 'sw.js'), `const FILES = ${JSON.stringify(offlineFiles(folder), null, 1)};\n${worker}`);
};

export const offline = () => {
  let config;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    closeBundle: () => writeWorker(config.root, resolve(config.root, config.build.outDir)),
  };
};
