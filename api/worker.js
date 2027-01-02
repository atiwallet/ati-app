import { handleFeeConfig } from './feeConfig.js'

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
    if (request.method === 'GET' && url.pathname === '/api/fee-config') {
      return handleFeeConfig(request, env)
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