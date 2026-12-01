// Headless Chrome screenshots of a world page, with JS steps in between.
// node tools/shoot.mjs <url> [--size 1280x800] [--wait ms] [--js "code"] [--shot out.png] ...
// Steps run in order. Console errors and page exceptions are printed at the end.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME_PATHS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const [url, ...rest] = process.argv.slice(2);
if (!url) {
  console.log('usage: node tools/shoot.mjs <url> [--size WxH] [--wait ms] [--js code] [--shot file.png]');
  process.exit(1);
}
const sizeIndex = rest.indexOf('--size');
const [width, height] = (sizeIndex >= 0 ? rest[sizeIndex + 1] : '1280x800').split('x').map(Number);

const profile = mkdtempSync(join(tmpdir(), 'shoot-'));
const chrome = spawn(CHROME_PATHS.find(existsSync), [
  '--headless=new',
  '--remote-debugging-port=0',
  `--user-data-dir=${profile}`,
  `--window-size=${width},${height}`,
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--autoplay-policy=no-user-gesture-required',
  'about:blank',
]);

async function debuggerPort() {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(file); i++) await sleep(100);
  return readFileSync(file, 'utf8').split('\n')[0];
}

const port = await debuggerPort();
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener('open', resolve));

let nextId = 1;
const pending = new Map();
const problems = [];
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) pending.get(message.id)?.(message);
  if (message.method === 'Runtime.exceptionThrown') problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
    problems.push(`${message.params.type}: ${message.params.args.map((arg) => arg.value ?? arg.description).join(' ')}`);
  }
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') problems.push(`log: ${message.params.entry.text} ${message.params.entry.url ?? ''}`);
});

function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
await send('Page.navigate', { url });
await sleep(1500);

for (let i = 0; i < rest.length; i += 2) {
  const [flag, value] = [rest[i], rest[i + 1]];
  if (flag === '--wait') await sleep(Number(value));
  if (flag === '--js') {
    const reply = await send('Runtime.evaluate', { expression: value, awaitPromise: true, returnByValue: true });
    const outcome = reply.result?.exceptionDetails ? `THREW ${reply.result.exceptionDetails.exception?.description}` : JSON.stringify(reply.result?.result?.value);
    console.log(`js> ${value.slice(0, 80)} => ${outcome}`);
  }
  if (flag === '--shot') {
    const jpeg = value.endsWith('.jpg');
    const reply = await send('Page.captureScreenshot', jpeg ? { format: 'jpeg', quality: 82 } : { format: 'png' });
    writeFileSync(value, Buffer.from(reply.result.data, 'base64'));
    console.log(`shot ${value}`);
  }
}

console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'no console errors');
socket.close();
chrome.kill();
await sleep(300);
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
} catch {
  // Chrome can still hold the profile on Windows; it is only a temp folder.
}
