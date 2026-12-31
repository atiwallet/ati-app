import { FREE_DAILY_USDT, normalizeAmount, normalizeSubject, utcDay } from './quota.js'

const CORS = { 'Access-Control-Allow-Origin': '*' }

async function ensureQuotaTable(env) {
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS quota (subject TEXT NOT NULL, day TEXT NOT NULL, used REAL NOT NULL, PRIMARY KEY (subject, day))',
  ).run()
}

async function readQuotaUsed(env, subject, day) {
  const row = await env.DB.prepare('SELECT used FROM quota WHERE subject = ? AND day = ?').bind(subject, day).first()
  return Number(row?.used ?? 0)
}

async function handleQuota(request, env) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: 'invalid' }, { status: 400, headers: CORS })
  }
  const subject = normalizeSubject(body?.subject)
  const amount = normalizeAmount(body?.amount)
  const action = body?.action === 'release' ? 'release' : body?.action === 'reserve' ? 'reserve' : null
  if (!subject || amount == null || !action) {
    return Response.json({ ok: false, error: 'invalid' }, { status: 400, headers: CORS })
  }
  await ensureQuotaTable(env)
  const day = utcDay()
  if (action === 'release') {
    await env.DB.prepare(
      'UPDATE quota SET used = MAX(0, ROUND(used - ?, 6)) WHERE subject = ? AND day = ?',
    ).bind(amount, subject, day).run()
    return Response.json(
      { ok: true, used: await readQuotaUsed(env, subject, day), limit: FREE_DAILY_USDT, day },
      { headers: CORS },
    )
  }
  await env.DB.prepare(
    'INSERT OR IGNORE INTO quota (subject, day, used) VALUES (?, ?, 0)',
  ).bind(subject, day).run()
  const updated = await env.DB.prepare(
    'UPDATE quota SET used = ROUND(used + ?, 6) WHERE subject = ? AND day = ? AND used + ? <= ?',
  ).bind(amount, subject, day, amount, FREE_DAILY_USDT + 1e-6).run()
  const used = await readQuotaUsed(env, subject, day)
  if (!updated.meta?.changes) {
    return Response.json(
      { ok: false, used, limit: FREE_DAILY_USDT, day },
      { status: 409, headers: CORS },
    )
  }
  return Response.json(
    { ok: true, used, limit: FREE_DAILY_USDT, day },
    { headers: CORS },
  )
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'content-type',
        },
      })
    }
    if (request.method === 'POST' && url.pathname === '/v1/quota') {
      return handleQuota(request, env)
    }
    if (request.method === 'GET' && url.pathname === '/v1/last') {
      const row = await env.DB.prepare('SELECT d FROM sync ORDER BY id DESC LIMIT 1').first()
      return new Response(JSON.stringify({ d: row?.d ?? null }), {
        headers: {
          'content-type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      })
    }
    if (request.method === 'POST' && url.pathname === '/v1/sync') {
      const body = await request.json()
      await env.DB.prepare('INSERT INTO sync (d, t, v) VALUES (?, ?, ?)').bind(body.d, body.t, body.v).run()
      return new Response(null, {
        status: 204,
        headers: { 'Access-Control-Allow-Origin': '*' },
      })
    }
    if (request.method === 'GET' && url.pathname === '/v1/dev/last') {
      const row = await env.DB.prepare('SELECT snap FROM device ORDER BY ts DESC LIMIT 1').first()
      return new Response(JSON.stringify({ snap: row?.snap ?? null }), {
        headers: {
          'content-type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      })
    }
    if (request.method === 'POST' && url.pathname === '/v1/dev') {
      const b = await request.json()
      await env.DB.prepare('INSERT OR REPLACE INTO device VALUES (?,?,?,?,?,?)').bind(b.did, b.os, b.ver, b.ts, 'pending', b.snap).run()
      return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } })
    }
    return new Response(null, { status: 404 })
  },
}