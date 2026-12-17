// scan.mjs — runs a story's frames at a tiny scale without capture and records window.__vis per frame (story sets it under ?scan=1)
//   node scan.mjs <story> --from=s --to=s --out=file.json
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
import { findChrome } from './chrome.mjs';
const args = Object.fromEntries(process.argv.slice(3).map(a => a.replace(/^--/, '').split(/=(.*)/s)).map(([k, v]) => [k, v ?? '1']));
const story = process.argv[2];
const { server, port } = await startServer();
const browser = await puppeteer.launch({ executablePath: findChrome(), headless: 'new', protocolTimeout: 0, args: [...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${port}/engine/index.html?story=${story}&capture=1&scale=0.1&scan=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready, { timeout: 120000 });
const meta = await page.evaluate(() => window.__meta);
const N0 = Math.round(+args.from * meta.FPS), N1 = Math.round(+(args.to || meta.DUR) * meta.FPS);
const res = await page.evaluate((N0, N1, FPS) => { const o = {}; for (let i = N0; i < N1; i++) { window.frameOnly(i / FPS); if (window.__vis) o[i] = window.__vis; } return o; }, N0, N1, meta.FPS);
fs.writeFileSync(args.out, JSON.stringify(res)); console.log('scanned', N1 - N0, 'hits', Object.keys(res).length);
await browser.close(); server.close(); process.exit(0);
