// Builds dist/c-launcher.html: one file, no request, scripts and styles locked by hash.
//   node scripts/build.mjs           write it
//   node scripts/build.mjs --check   fail if the committed file is not what the source gives
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
export const OUTPUT = new URL('dist/c-launcher.html', root);

const hash = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

export async function render() {
  const [template, rawStyles, bundle] = await Promise.all([
    readFile(new URL('src/index.html', root), 'utf8'),
    readFile(new URL('src/styles.css', root), 'utf8'),
    build({
      entryPoints: [fileURLToPath(new URL('src/main.ts', root))],
      absWorkingDir: fileURLToPath(root),
      bundle: true,
      write: false,
      format: 'iife',
      target: 'es2022',
      charset: 'utf8',
      legalComments: 'none',
    }),
  ]);
  // Not minified: anyone can read what the page does.
  const script = `\n${bundle.outputFiles[0].text}`;
  const styles = `\n${rawStyles}`;
  if (/<\/(script|style)/i.test(script + styles)) throw new Error('Unsafe closing tag in a bundle');

  const csp = [
    "default-src 'none'",
    `script-src ${hash(script)}`,
    `style-src ${hash(styles)}`,
    'img-src data:',
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

  const parts = {
    '<!-- csp -->': `<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
    '<!-- styles -->': `<style>${styles}</style>`,
    '<!-- script -->': `<script>${script}</script>`,
  };
  let html = template;
  for (const [marker, content] of Object.entries(parts)) {
    if (html.split(marker).length !== 2) throw new Error(`Expected ${marker} exactly once`);
    html = html.replace(marker, () => content);
  }
  return html;
}

export async function write() {
  const html = await render();
  await mkdir(new URL('./', OUTPUT), { recursive: true });
  await writeFile(OUTPUT, html);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const committed = await readFile(OUTPUT, 'utf8').catch(() => '');
    if (committed !== (await render())) {
      console.error('dist/c-launcher.html is out of date. Run: npm run build');
      process.exit(1);
    }
    console.log('dist/c-launcher.html matches the source.');
  } else {
    const html = await write();
    console.log(`dist/c-launcher.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB`);
  }
}
