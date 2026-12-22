// Bundles tests/unit/*.test.ts with esbuild, then runs them with Node's own test runner.
import { spawnSync } from 'node:child_process';
import { readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const out = new URL('node_modules/.cache/unit/', root);
const names = (await readdir(new URL('tests/unit/', root))).filter((name) =>
  name.endsWith('.test.ts'),
);

await rm(out, { recursive: true, force: true });
await build({
  entryPoints: names.map((name) => fileURLToPath(new URL(`tests/unit/${name}`, root))),
  outdir: fileURLToPath(out),
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  packages: 'external',
});
const files = names.map((name) => fileURLToPath(new URL(name.replace(/\.ts$/, '.mjs'), out)));
const { status } = spawnSync(process.execPath, ['--test', ...files], {
  stdio: 'inherit',
  cwd: fileURLToPath(root),
});
process.exit(status ?? 1);
