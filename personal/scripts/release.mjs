import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readFile, readlink, rename, rm, symlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import process from 'node:process'
import { serve } from './serve.mjs'

const root = join(homedir(), 'Library/Application Support/DoocsMD')
const current = join(root, 'current')
const previous = join(root, 'previous')

async function check(site, port) {
  const origin = `http://127.0.0.1:${port}`
  const html = await readFile(join(site, 'index.html'), 'utf8')
  const assets = [...html.matchAll(/(?:href|src)="(\/md\/[^"]+)"/g)].map(match => match[1])
  assert(assets.some(path => path.endsWith('.js')) && assets.some(path => path.endsWith('.css')), '未找到 JS 或 CSS 入口')
  const get = async (path, method) => {
    const res = await fetch(origin + path, { method, signal: AbortSignal.timeout(5000) })
    assert.equal(res.status, 200, `资源检查失败 ${path}`)
    return res
  }
  assert.equal(await (await get('/md/', 'GET')).text() === html, true, '首页不匹配')
  for (const path of new Set(assets))
    assert(Number((await get(path, 'HEAD')).headers.get('content-length')) > 0, path)
}

export async function verify(site) {
  const server = serve(site).listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    await check(site, server.address().port)
  }
  finally {
    server.close()
  }
}

async function link(target, path) {
  const temp = await mkdtemp(join(root, '.switch-'))
  try {
    await symlink(target, join(temp, 'next'))
    await rename(join(temp, 'next'), path)
  }
  finally {
    await rm(temp, { recursive: true })
  }
}

async function activate(next) {
  assert(/^releases\/[\w-]+$/.test(next))
  const site = join(root, next)
  await verify(site)
  const old = await readlink(current)
  assert.notEqual(next, old)
  const editor = join(root, 'runtime/editor')
  execFileSync(editor, ['start'], { stdio: 'inherit' })
  await link(next, current)
  try {
    await check(site, 4173)
    await link(old, previous)
  }
  catch (error) {
    await link(old, current)
    throw error
  }
  console.log(`已切换到 ${next}，上一版为 ${old}。请刷新编辑器。`)
}

async function run(action, source, revision) {
  if (action === 'rollback')
    return activate(await readlink(previous))
  if (action === 'check')
    return check(current, 4173)
  if (action === 'activate')
    return activate(source)
  assert(['stage', 'init'].includes(action) && /^[a-f0-9]{7,40}$/.test(revision))
  const releases = join(root, 'releases')
  await mkdir(releases, { recursive: true })
  const site = await mkdtemp(join(releases, `${Date.now()}-${revision}-`))
  try {
    await cp(source, site, { recursive: true })
    await verify(site)
    const next = `releases/${basename(site)}`
    if (action === 'init')
      await symlink(next, current)
    console.log(next)
  }
  catch (error) {
    await rm(site, { recursive: true })
    throw error
  }
}

if (import.meta.main) {
  await mkdir(root, { recursive: true })
  const lock = join(root, '.switch-lock')
  await mkdir(lock)
  try {
    await run(...process.argv.slice(2))
  }
  finally {
    await rm(lock, { recursive: true })
  }
}
