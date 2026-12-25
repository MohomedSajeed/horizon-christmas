// Cloudflare Worker Entrypoint — Serves Static Site + 100% FREE 25s Global Edge Cache for Supabase!
import { SUPABASE_CONFIG } from './js/supabaseConfig.js';

async function handleCachedSupabase(request, env, ctx, type) {
  const supabaseUrl = (env.SUPABASE_URL || SUPABASE_CONFIG.url || '').replace(/\/+$/, '');
  const supabaseKey = env.SUPABASE_ANON_KEY || SUPABASE_CONFIG.anonKey || '';
  if (!supabaseUrl || !supabaseKey) {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const url = new URL(request.url);
  const bypass = url.searchParams.get('fresh') === '1';
  const cache = caches.default;
  const cacheKey = new Request(`${url.origin}/api/${type}-cached`, { method: 'GET' });

  if (!bypass) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const sbHeaders = { apikey: supabaseKey };
  if (supabaseKey.startsWith('eyJ')) sbHeaders.Authorization = `Bearer ${supabaseKey}`;

  let payloadText = '[]';
  let ttl = 25;

  try {
    if (type === 'status') {
      ttl = 10;
      const res = await fetch(`${supabaseUrl}/rest/v1/rpc/get_app_status`, {
        method: 'POST',
        headers: { ...sbHeaders, 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!res.ok) {
        return new Response(JSON.stringify({ decoratingPaused: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
      payloadText = await res.text();
    } else if (type === 'wishes') {
      ttl = 60;
      const res = await fetch(`${supabaseUrl}/rest/v1/wishes?select=id,text&order=id.asc`, { headers: sbHeaders });
      if (!res.ok) {
        return new Response(JSON.stringify({ fallback: true }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
      payloadText = await res.text();
    } else {
      const allRows = [];
      const pageSize = 1000;
      for (let page = 0; page < 20; page++) {
        const from = page * pageSize;
        const to = from + pageSize - 1;
        const res = await fetch(
          `${supabaseUrl}/rest/v1/ornaments?select=id,device_id,student_name,faculty,note,config,position,created_at&order=created_at.asc`,
          { headers: { ...sbHeaders, Range: `${from}-${to}` } }
        );
        if (!res.ok) {
          // Never cache partial or failed reads!
          return new Response(JSON.stringify({ fallback: true }), {
            status: 502,
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
          });
        }
        const rows = await res.json();
        if (!Array.isArray(rows) || rows.length === 0) break;
        allRows.push(...rows);
        if (rows.length < pageSize) break;
      }
      payloadText = JSON.stringify(allRows);
    }
  } catch {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const response = new Response(payloadText, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=15, s-maxage=${ttl}`,
    },
  });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ornaments-cached' && request.method === 'GET') {
      return handleCachedSupabase(request, env, ctx, 'ornaments');
    }
    if (url.pathname === '/api/wishes-cached' && request.method === 'GET') {
      return handleCachedSupabase(request, env, ctx, 'wishes');
    }
    if (url.pathname === '/api/status-cached' && request.method === 'GET') {
      return handleCachedSupabase(request, env, ctx, 'status');
    }
    return env.ASSETS.fetch(request);
  },
};
