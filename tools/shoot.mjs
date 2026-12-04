// Headless browser screenshots of a world page, with steps in between. Sound stays muted.
// node tools/shoot.mjs <url> [--size 1280x800] [--wait ms] [--js "code"] [--click "selector|text"]
//                            [--type text] [--key Enter] [--shot out.png] ...
// Steps run in order. Console errors and page exceptions are printed at the end.
// SHOOT_ANGLE=d3d11 renders on the GPU; a run is abandoned after SHOOT_LIMIT_MS (4 minutes).
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

// Edge first: headless Chrome dies at random on a PC that is low on memory.
const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const KEY_CODES = { Enter: 13, Backspace: 8 };
const CLOSE_MS = 5000;
const REMOVE_TRIES = 40;
const REMOVE_PAUSE_MS = 250;
const LIMIT_MS = Number(process.env.SHOOT_LIMIT_MS ?? 240000);

const [url, ...rest] = process.argv.slice(2);
if (!url) {
  console.log('usage: node tools/shoot.mjs <url> [--size WxH] [--wait ms] [--js code] [--shot file.png]');
  process.exit(1);
}
const sizeIndex = rest.indexOf('--size');
const [width, height] = (sizeIndex >= 0 ? rest[sizeIndex + 1] : '1280x800').split('x').map(Number);

const profile = mkdtempSync(join(tmpdir(), 'shoot-'));
const browser = spawn(BROWSERS.find(existsSync), [
  '--headless=new',
  '--remote-debugging-port=0',
  `--user-data-dir=${profile}`,
  `--window-size=${width},${height}`,
  `--use-angle=${process.env.SHOOT_ANGLE ?? 'swiftshader'}`,
  '--enable-unsafe-swiftshader',
  '--mute-audio',
  '--autoplay-policy=no-user-gesture-required',
  'about:blank',
]);
const closed = once(browser, 'exit');
// A hung page would otherwise keep the browser and its profile until something kills this script.
setTimeout(() => {
  console.log(`gave up after ${LIMIT_MS / 1000} s`);
  process.exit(2);
}, LIMIT_MS).unref();

// Runs however the script ends, a failed step included: each profile left behind is about 25 MB.
process.on('exit', () => {
  try {
    execFileSync('taskkill', ['/pid', String(browser.pid), '/t', '/f'], { stdio: 'ignore' });
  } catch {
    // The browser has already closed.
  }
  removeProfile();
});

// The killed processes hold their files for a moment, and rmSync's own retries do not cover that.
function removeProfile() {
  for (let attempt = 1; attempt <= REMOVE_TRIES; attempt++) {
    try {
      rmSync(profile, { recursive: true, force: true });
      return;
    } catch (error) {
      if (attempt === REMOVE_TRIES) console.log(`could not delete ${profile}: ${error.code}`);
      else Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, REMOVE_PAUSE_MS);
    }
  }
}

async function debuggerPort() {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 150 && !existsSync(file); i++) await sleep(100);
  await sleep(200);
  return readFileSync(file, 'utf8').split('\n')[0];
}

const port = await debuggerPort();
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
await once(socket, 'open');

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

async function evaluate(expression) {
  const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  const failed = reply.result?.exceptionDetails;
  return failed ? `THREW ${failed.exception?.description}` : reply.result?.result?.value;
}

// Runs in the page: the middle of the first visible match, with that exact text when one is given.
function centreOf(selector, text) {
  const node = [...document.querySelectorAll(selector)]
    .find((el) => el.getClientRects().length && (!text || el.textContent.trim() === text));
  if (!node) return null;
  node.scrollIntoView({ block: 'nearest' });
  const box = node.getBoundingClientRect();
  return [box.x + box.width / 2, box.y + box.height / 2];
}

async function click(value) {
  const [selector, text = ''] = value.split('|');
  const at = await evaluate(`(${centreOf})(${JSON.stringify(selector)}, ${JSON.stringify(text)})`);
  console.log(`click ${value} => ${JSON.stringify(at)}`);
  if (!Array.isArray(at)) return;
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 });
  }
}

async function press(key) {
  const code = KEY_CODES[key];
  await send('Input.dispatchKeyEvent', { type: code ? 'rawKeyDown' : 'keyDown', key, windowsVirtualKeyCode: code, text: code ? undefined : key });
  if (key === 'Enter') await send('Input.dispatchKeyEvent', { type: 'char', text: '\r', key });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code });
}

async function shoot(file) {
  const jpeg = file.endsWith('.jpg');
  const reply = await send('Page.captureScreenshot', jpeg ? { format: 'jpeg', quality: 82 } : { format: 'png' });
  writeFileSync(file, Buffer.from(reply.result.data, 'base64'));
  console.log(`shot ${file}`);
}

const STEPS = {
  '--wait': (value) => sleep(Number(value)),
  '--js': async (value) => console.log(`js> ${value.slice(0, 80)} => ${JSON.stringify(await evaluate(value))}`),
  '--click': click,
  '--type': (value) => send('Input.insertText', { text: value }),
  '--key': press,
  '--shot': shoot,
};

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
await send('Page.navigate', { url });
await sleep(1500);

try {
  for (let i = 0; i < rest.length; i += 2) await STEPS[rest[i]]?.(rest[i + 1]);
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'no console errors');
} finally {
  send('Browser.close');
  await Promise.race([closed, sleep(CLOSE_MS, null, { ref: false })]);
  socket.close();
}
