// Serves the built page on this computer only. With --watch, rebuilds when src/ changes.
import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { OUTPUT, write } from './build.mjs';

const port = Number(process.env.PORT ?? 4173);

if (process.argv.includes('--watch')) {
  let queue = write();
  const rebuild = () => {
    queue = queue.then(write).then(
      () => console.log('rebuilt'),
      (error) => console.error(error.message),
    );
  };
  watch(new URL('../src/', import.meta.url), rebuild);
}

createServer(async (request, response) => {
  const path = (request.url ?? '/').split('?')[0];
  if (path !== '/' && path !== '/c-launcher.html') {
    response.writeHead(404).end();
    return;
  }
  try {
    const html = await readFile(OUTPUT);
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    });
    response.end(html);
  } catch {
    response.writeHead(503).end('Run npm run build first.');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${port}/`);
});
