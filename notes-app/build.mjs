// Build script: turns the many small source files in src/ into ONE self-contained index.html.
//
// Why one file?  A teacher on a locked-down Windows PC can't install Python/Node or run a server.
// A single HTML file with everything inlined (code, CSS, fonts, PDF engine) opens by double-click.
//
// Usage:  npm install   (once, developer only)   then   npm run build
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const p = (...a) => path.join(here, ...a);
const read = f => fs.readFileSync(f, 'utf8');

// ---- 1. Generated data module: PDF worker source, built-in sims, and the list of the repo's own sims ----
// pdf.js ships its worker as an ES module. A module worker can't start from a blob on a file:// page, so we turn it
// into a classic worker: swap its two import.meta.url uses (image decoders we don't need) and drop the trailing export.
const workerSrc = read(p('node_modules/pdfjs-dist/build/pdf.worker.min.mjs'))
  .replace(/import\.meta\.url/g, 'self.location.href')
  .replace(/export\s*\{\s*WorkerMessageHandler\s*\};?/, '');
if (/import\.meta|\bexport\s*\{/.test(workerSrc)) throw new Error('PDF worker still contains module syntax');

const builtinDir = p('src/sims');
const builtins = fs.readdirSync(builtinDir).filter(f => f.endsWith('.html')).map(f => {
  const html = read(path.join(builtinDir, f));
  return { id: f.replace(/\.html$/, ''), title: (html.match(/<title>([^<]*)/) || [, f])[1], html };
});

// Existing simulations in ../simulations/<name>/index.html (relative path works when this file sits in the repo)
const simsRoot = p('..', 'simulations');
const repoSims = fs.existsSync(simsRoot)
  ? fs.readdirSync(simsRoot).filter(d => fs.existsSync(path.join(simsRoot, d, 'index.html'))).map(d => ({
      folder: d,
      title: (read(path.join(simsRoot, d, 'index.html')).match(/<title>([^<]*)/) || [, d])[1].replace(/&amp;/g, '&').trim(),
    }))
  : [];

fs.mkdirSync(p('src/generated'), { recursive: true });
fs.writeFileSync(p('src/generated/data.js'),
  `export const PDF_WORKER_SRC = ${JSON.stringify(workerSrc)};\n` +
  `export const BUILTIN_SIMS = ${JSON.stringify(builtins)};\n` +
  `export const REPO_SIMS = ${JSON.stringify(repoSims)};\n` +
  `export const BUILD_TIME = ${JSON.stringify(new Date().toISOString())};\n`);

// ---- 2. Bundle the JavaScript into one classic (non-module) script ----
const out = await build({
  entryPoints: [p('src/main.js')],
  bundle: true, minify: true, format: 'iife', target: 'chrome110', write: false, legalComments: 'none',
  logLevel: 'warning',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// ---- 3. CSS: app styles + KaTeX styles with the fonts embedded as base64 (so math works offline) ----
let katexCss = read(p('node_modules/katex/dist/katex.min.css'));
katexCss = katexCss.replace(/url\((fonts\/[^)]+\.woff2)\) format\("woff2"\),url\([^)]+\) format\("woff"\),url\([^)]+\) format\("truetype"\)/g,
  (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(p('node_modules/katex/dist', f)).toString('base64')}) format("woff2")`);
const css = katexCss + '\n' + read(p('src/app.css'));

// ---- 4. Assemble ----
const html = read(p('src/index.template.html'))
  .replace('<!--STYLE-->', () => `<style>${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<script>${js}</script>`);
fs.writeFileSync(p('index.html'), html);
console.log(`Built notes-app/index.html  (${(html.length / 1024 / 1024).toFixed(2)} MB, ${repoSims.length} repo sims, ${builtins.length} built-in sims)`);
