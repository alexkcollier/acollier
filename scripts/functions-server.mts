/**
 * Runs the Netlify functions in `../functions` locally, so the prototype has
 * a real chat without the Netlify CLI. `astro dev` starts it and proxies to
 * it (`astro.config.ts`). The browser tests run it with `--static dist`, which
 * also serves the built site.
 *
 * Run from the repo root: the functions read `prompts/` from there.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { parseArgs } from 'node:util';

type NetlifyFunction = (request: Request) => Promise<Response>;

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '4329' },
    static: { type: 'string' },
  },
});
const staticRoot = values.static && resolve(values.static);
/** `/api/` is for functions that set a path of their own, after their name. */
const prefixes = ['/.netlify/functions/', '/api/'];

const mediaTypes: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
};

/** Loaded on first use, so one that needs a missing key doesn't stop the rest. */
async function loadFunction(
  name: string,
): Promise<NetlifyFunction | undefined> {
  const file = join(process.cwd(), 'functions', `${name}.mts`);

  return /^[\w-]+$/.test(name) && existsSync(file)
    ? (await import(file)).default
    : undefined;
}

function toRequest(req: IncomingMessage, signal: AbortSignal): Request {
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';

  return new Request(new URL(req.url!, 'http://localhost'), {
    method: req.method,
    headers: new Headers(req.headers as Record<string, string>),
    ...(hasBody && { body: Readable.toWeb(req) as BodyInit, duplex: 'half' }),
    signal,
  });
}

/** The file for a path in the built site: itself, or its `index.html`. */
function findFile(root: string, pathname: string): string | undefined {
  const path = join(root, normalize(decodeURIComponent(pathname)));

  return [path, join(path, 'index.html')].find(
    (file) => existsSync(file) && statSync(file).isFile(),
  );
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url!, 'http://localhost');

  try {
    const prefix = prefixes.find((start) => pathname.startsWith(start));

    if (prefix) {
      const handler = await loadFunction(pathname.slice(prefix.length));

      if (!handler) {
        res.writeHead(404).end();

        return;
      }

      // Stops the model when the browser stops listening.
      const gone = new AbortController();
      res.on('close', () => gone.abort());

      const response = await handler(toRequest(req, gone.signal));

      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.flushHeaders();

      if (response.body) {
        await pipeline(Readable.fromWeb(response.body as never), res);
      } else {
        res.end();
      }

      return;
    }

    const file = staticRoot && findFile(staticRoot, pathname);

    if (!file) {
      res.writeHead(404).end();

      return;
    }

    res.writeHead(200, {
      'Content-Type': mediaTypes[extname(file)] ?? 'application/octet-stream',
    });
    await pipeline(createReadStream(file), res);
  } catch (error) {
    // Cutting the connection is how a reply that fails partway looks in
    // production too.
    if (!res.headersSent) {
      res.writeHead(500);
    }

    res.destroy(res.writableEnded ? undefined : (error as Error));
  }
});

// Started by `astro dev`: don't outlive it.
process.on('disconnect', () => process.exit());

server.listen(Number(values.port), '127.0.0.1', () =>
  console.log(`[functions] http://127.0.0.1:${values.port}`),
);
