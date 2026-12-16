import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { verify } from './release.mjs'
import { serve } from './serve.mjs'

test('validate releases and serve only the selected site', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'doocs-test-'))
  t.after(() => rm(dir, { recursive: true }))
  await writeFile(join(dir, 'index.html'), '<link href="/md/site.css"><script src="/md/app.js"></script>')
  await writeFile(join(dir, 'site.css'), 'body{}')
  await assert.rejects(verify(dir), /app\.js/)
  await writeFile(join(dir, 'app.js'), 'console.log(1)')
  await verify(dir)
  await symlink(import.meta.filename, join(dir, 'outside'))
  const server = serve(dir).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const origin = `http://127.0.0.1:${server.address().port}`
  assert.equal((await fetch(origin)).url, `${origin}/md/`)
  assert.equal((await fetch(`${origin}/md/outside`)).status, 404)
  assert.equal((await fetch(`${origin}/md/`, { method: 'POST' })).status, 405)
  assert.equal((await fetch(`${origin}/md/app.js`)).headers.get('content-type'), 'text/javascript')
})
