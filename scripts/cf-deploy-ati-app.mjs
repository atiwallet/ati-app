#!/usr/bin/env node
/**
 * Build manifest for Workers static assets upload (first 16 bytes of SHA-256 as hex).
 * Run: node scripts/cf-deploy-ati-app.mjs > /tmp/ati-manifest.json
 */
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'

const root = path.resolve('dist')

async function walk(dir, base = '') {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files = []
  for (const e of entries) {
    const rel = base ? `${base}/${e.name}` : e.name
    const full = path.join(dir, e.name)
    if (e.isDirectory()) files.push(...await walk(full, rel))
    else files.push({ rel: `/${rel.replace(/\\/g, '/')}`, full })
  }
  return files
}

const files = await walk(root)
const manifest = {}
for (const { rel, full } of files) {
  const buf = await fs.readFile(full)
  const hash = createHash('sha256').update(buf).digest('hex').slice(0, 32)
  manifest[rel] = { hash, size: buf.length }
}
process.stdout.write(JSON.stringify({ root, fileCount: files.length, manifest }))