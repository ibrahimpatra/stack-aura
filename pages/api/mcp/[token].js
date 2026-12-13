// Private connector for Claude (MCP over HTTP, JSON). Add in claude.ai → Settings → Connectors → Add custom connector:
//   https://www.stackaura.cc/api/mcp/<MCP_TOKEN>
// Needs env: MCP_TOKEN (long random secret, 24+ chars) and FIREBASE_SERVICE_ACCOUNT.
// Only blog posts and projects can be listed / read / created / updated. Nothing can be deleted.
import crypto from 'crypto';
import { TOOLS } from '../../../lib/mcpTools';
import { adminConfigured } from '../../../lib/adminDb';
import { makeLimiter } from '../../../lib/rateLimit';
import { clientIp } from '../../../lib/clientIp';

export const config = { maxDuration: 30 };
const perIp = makeLimiter({ windowMs: 60 * 1000, max: 60 });
const bad = makeLimiter({ windowMs: 10 * 60 * 1000, max: 20 }); // wrong-token brake

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

export default async function handler(req, res) {
  try { return await run(req, res); } catch (e) {
    console.error('[mcp] crashed:', e?.message || e, e?.stack || '');
    return res.status(500).json({ error: 'connector_error', detail: String(e?.message || e).slice(0, 200) });
  }
}

async function run(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.MCP_TOKEN || '';
  if (secret.length < 24) return res.status(503).json({ error: 'MCP_TOKEN is not set (24+ characters).' });
  if (perIp(clientIp(req))) return res.status(429).json({ error: 'rate_limited' });
  const given = String(req.query.token || '');
  if (!same(given, secret)) { bad(clientIp(req)); return res.status(404).end('Not found'); }
  if (req.method === 'DELETE') return res.status(405).end();
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST only. This is the connector address: add it in claude.ai.' }); }

  const msg = req.body;
  if (Array.isArray(msg)) return res.status(200).json((await Promise.all(msg.map(handle))).filter(Boolean));
  const out = await handle(msg);
  return out ? res.status(200).json(out) : res.status(202).end();
}

async function handle(m) {
  if (!m || typeof m !== 'object' || m.jsonrpc !== '2.0') return fail(null, -32600, 'Invalid request');
  const { id, method, params } = m;
  if (id === undefined) return null; // notification (e.g. notifications/initialized)
  switch (method) {
    case 'initialize':
      return ok(id, { protocolVersion: params?.protocolVersion || '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'stackaura-site', version: '1.0.0' },
        instructions: 'Manage the blog posts and projects of stackaura.cc Kuwait. Saving publishes immediately, so show the user the draft and get approval first. Write English and Arabic. Never invent facts, clients or numbers.' });
    case 'ping': return ok(id, {});
    case 'tools/list': return ok(id, { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case 'tools/call': {
      const t = TOOLS.find((x) => x.name === params?.name);
      if (!t) return fail(id, -32602, 'Unknown tool');
      if (!adminConfigured()) return ok(id, { isError: true, content: [{ type: 'text', text: 'FIREBASE_SERVICE_ACCOUNT is not set in Vercel yet.' }] });
      try {
        const r = await t.run(params?.arguments || {});
        return ok(id, { content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] });
      } catch (e) {
        console.error('[mcp]', t.name, e?.code || '', e?.message || e);
        return ok(id, { isError: true, content: [{ type: 'text', text: String(e?.message || 'Failed').slice(0, 400) }] });
      }
    }
    default: return fail(id, -32601, 'Method not found');
  }
}
