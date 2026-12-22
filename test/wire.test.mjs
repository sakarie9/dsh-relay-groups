import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { makeAdapter, provider, model } from './adapter.mjs'

async function invoke(adapter, sessionId) {
  return Array.fromAsync(adapter.stream({ provider, model, sessionId, messages: [{ role: 'user', content: [{ type: 'text', text: sessionId }] }] }))
}

for (const api of ['openai-completions', 'openai-responses']) test(api, async t => {
  const seen = []
  const server = createServer(async (req, res) => {
    let body = ''
    for await (const part of req) body += part
    seen.push({ path: req.url, auth: req.headersDistinct.authorization, body })
    res.writeHead(401, {'content-type':'application/json'})
    res.end(JSON.stringify({error:{message:'fake-error'}}))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.close(); server.closeAllConnections() })
  const baseUrl = `http://127.0.0.1:${server.address().port}/v1`
  const adapter = await makeAdapter(api, baseUrl, ({sessionId}, headers) => {
    headers.set('authorization', `Bearer fake-${sessionId}`)
    return headers
  })
  await invoke(adapter, 'alpha')
  assert.deepEqual(seen[0]?.auth, ['Bearer fake-alpha'])
})
