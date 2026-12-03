import { existsSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'

type Handler = (request: Request) => Promise<Response>

async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}

async function toWebRequest(req: IncomingMessage) {
  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value)
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  return new Request(new URL(req.url ?? '/', 'http://localhost'), {
    method: req.method,
    headers,
    body: hasBody ? await readBody(req) : undefined,
  })
}

async function sendWebResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status
  response.headers.forEach((value, name) => res.setHeader(name, value))
  res.end(Buffer.from(await response.arrayBuffer()))
}

async function dispatch(server: ViteDevServer, req: IncomingMessage, res: ServerResponse) {
  const name = new URL(req.url ?? '/', 'http://localhost').pathname.replace(/^\/api\//, '')
  if (!/^[a-z-]+$/.test(name) || !existsSync(`api/${name}.ts`)) {
    return sendWebResponse(
      res,
      Response.json({ error: { code: 'not_found', message: 'Not found' } }, { status: 404 }),
    )
  }

  const mod = (await server.ssrLoadModule(`/api/${name}.ts`)) as Partial<Record<string, Handler>>
  const handler = mod[req.method ?? 'GET']
  if (!handler) {
    return sendWebResponse(res, new Response(null, { status: 405 }))
  }
  await sendWebResponse(res, await handler(await toWebRequest(req)))
}

/**
 * Serves `api/*.ts` (Vercel Functions, web-standard `GET`/`POST` exports) from the Vite dev
 * server, so `npm run dev` runs the full stack without the Vercel CLI.
 */
export function devApi(): Plugin {
  return {
    name: 'veyra:dev-api',
    apply: 'serve',
    configureServer(server) {
      // Vite only exposes VITE_* vars to the client; the API needs DATABASE_URL in process.env.
      if (existsSync('.env')) process.loadEnvFile('.env')

      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        dispatch(server, req, res).catch((error: unknown) => {
          server.ssrFixStacktrace(error as Error)
          next(error)
        })
      })
    },
  }
}
