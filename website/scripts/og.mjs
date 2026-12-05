// Renders the 1200 by 630 link preview image, `public/og.png`, from the site's own tokens and
// fonts, in the light theme. Run `pnpm og` after changing the claim or the examples.
// Set `CHROME` to use another Chrome binary.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { COMPARE_HAND, COMPARE_LABELS } from '../src/lib/examples.ts';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fonts = pathToFileURL(join(root, 'public/fonts')).href;
const URL_TEXT = 'solid-labels.pages.dev';

// The light tokens are the first `:root` block of the token file.
const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
const light = /:root \{[\s\S]*?\n\}/.exec(tokens)?.[0] ?? '';

// The same count the home page shows: characters other than whitespace.
const labels = COMPARE_LABELS.replace(/\s/g, '').length;
const hand = COMPARE_HAND.replace(/\s/g, '').length;
const saved = Math.round((1 - labels / hand) * 100);

const html = `<!doctype html>
<meta charset="utf-8">
<style>
${light}
@font-face { font-family: 'Bricolage Grotesque'; font-weight: 200 800; src: url('${fonts}/bricolage-grotesque.woff2') format('woff2'); }
@font-face { font-family: 'Martian Mono'; font-weight: 100 800; src: url('${fonts}/martian-mono.woff2') format('woff2'); }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Bricolage Grotesque', sans-serif; }
.og { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 12px; width: 1200px; height: 630px; padding: 12px; background: var(--bg); }
.main { display: grid; align-content: space-between; padding: 56px; border-radius: var(--radius-lg); background: var(--ink); color: var(--on-ink); }
.name { font: 800 40px/1 'Bricolage Grotesque', sans-serif; letter-spacing: -0.04em; }
h1 { margin: 0; font: 800 84px/0.94 'Bricolage Grotesque', sans-serif; letter-spacing: -0.05em; }
em { padding: 0 0.16em 0.04em; border-radius: 0.22em; background: var(--accent-fill); color: var(--on-accent); font-style: normal; }
.side { display: grid; grid-template-rows: 1fr auto; gap: 12px; }
.tile { display: grid; align-content: end; gap: 12px; padding: 40px; border-radius: var(--radius-lg); }
.number { font: 800 150px/1 'Bricolage Grotesque', sans-serif; letter-spacing: -0.04em; }
.label { font: 500 26px/1.3 'Bricolage Grotesque', sans-serif; }
.accent { background: var(--accent-fill); color: var(--on-accent); }
.url { background: var(--bg-elevated); color: var(--text); font: 400 22px 'Martian Mono', monospace; align-content: center; padding: 28px 40px; }
</style>
<div class="og">
  <div class="main"><div class="name">solid-labels</div><h1>Write signals as <em>variables</em></h1></div>
  <div class="side">
    <div class="tile accent"><div class="number">${saved}%</div><div class="label">fewer characters than hand-written Solid 2.0</div></div>
    <div class="tile url">${URL_TEXT}</div>
  </div>
</div>`;

const dir = mkdtempSync(join(tmpdir(), 'og-'));
try {
  const page = join(dir, 'og.html');
  writeFileSync(page, html);
  const output = join(root, 'public/og.png');
  execFileSync(CHROME, [
    '--headless=new',
    `--user-data-dir=${join(dir, 'profile')}`,
    '--allow-file-access-from-files',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1200,630',
    // Wait for the web fonts before the screenshot.
    '--virtual-time-budget=3000',
    `--screenshot=${output}`,
    pathToFileURL(page).href,
  ]);
  process.stdout.write(`Wrote ${output}\n`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
