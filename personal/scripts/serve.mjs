import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream'

const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript',
  css: 'text/css', json: 'application/json', wasm: 'application/wasm',
  png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', avif: 'image/avif',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
}

export function serve(directory) {
  const server = createServer(async (req, res) => {
    if (req.headers.host !== `127.0.0.1:${server.address().port}`) {
      res.writeHead(403).end()
      return
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405).end()
      return
    }
    try {
      const path = decodeURIComponent(req.url.split('?')[0])
      if (path === '/' || path === '/md') {
        res.writeHead(302, { Location: '/md/' }).end()
        return
      }
      if (!path.startsWith('/md/') || path.split('/').some(part => part.startsWith('.'))) {
        res.writeHead(404).end()
        return
      }
      // Resolve the release once per request so switching versions needs no restart.
      const root = await realpath(directory)
      const file = await realpath(join(root, path.slice(4) || 'index.html'))
      const info = await stat(file)
      if (!file.startsWith(`${root}/`) || !info.isFile()) {
        res.writeHead(404).end()
        return
      }
      res.writeHead(200, {
        'Content-Type': types[extname(file).slice(1)] || 'application/octet-stream',
        'Content-Length': info.size,
        'Cache-Control': 'no-cache',
      })
      if (req.method === 'HEAD')
        res.end()
      else
        pipeline(createReadStream(file), res, () => {})
    }
    catch {
      res.writeHead(404).end()
    }
  })
  return server
}

if (import.meta.main)
  serve(join(import.meta.dirname, '../current')).listen(4173, '127.0.0.1')
