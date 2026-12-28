// Starts the Chrome that is already installed (headless, throwaway profile) and talks to it over the DevTools
// protocol. No npm package: only what Node has built in (Node 22 or newer).
//   CHROME_PATH  the Chrome binary, when it is not in one of the usual places
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Throwaway profiles, the built site and downloads: outside the repo
export const SCRATCH = path.join(os.tmpdir(), 'marcus-browser-tests');
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((candidate) => candidate && existsSync(candidate));
const ANSWER_MS = 20_000;

export const startChrome = async () => {
  if (!CHROME) throw new Error('Chrome not found: set CHROME_PATH to the Chrome binary');
  mkdirSync(SCRATCH, { recursive: true });
  const profile = mkdtempSync(path.join(SCRATCH, 'profile-'));
  const flags = [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-component-update',
    '--disable-background-networking',
    // Several pages work at once: none of them may be slowed down as "in the background"
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ];
  const chrome = spawn(CHROME, [...flags, '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

  // Chrome picks a free port and writes it into this file
  const portFile = path.join(profile, 'DevToolsActivePort');
  let address = [];
  for (let i = 0; i < 100 && address.length < 2; i++) {
    await sleep(100);
    if (existsSync(portFile)) address = readFileSync(portFile, 'utf8').split('\n').filter(Boolean);
  }
  if (address.length < 2) throw new Error('Chrome did not start');
  const socket = new WebSocket(`ws://127.0.0.1:${address[0]}${address[1]}`);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });

  let lastId = 0;
  const waiting = new Map();
  const listeners = new Set();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    for (const listener of [...listeners]) listener(message);
  };
  // A command that gets no answer fails with its name instead of hanging
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error(`${method}: no answer`));
      }, ANSWER_MS);
      waiting.set(id, ({ error, result }) => {
        clearTimeout(timer);
        waiting.delete(id);
        if (error) reject(new Error(`${method}: ${error.message}`));
        else resolve(result);
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  return {
    send,
    // Calls back for every event; returns how to stop
    on(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async stop() {
      socket.close();
      try {
        if (process.platform === 'win32') execSync(`taskkill /PID ${chrome.pid} /T /F`, { stdio: 'ignore' });
        else chrome.kill('SIGKILL');
      } catch {
        // already gone
      }
      await sleep(300);
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
};
