// Cloudflare Pages Function — 100% FREE Edge Cache for Custom Horizon Campus Wishes (60s TTL)
import { SUPABASE_CONFIG } from '../../js/supabaseConfig.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const supabaseUrl = (env.SUPABASE_URL || SUPABASE_CONFIG.url || '').replace(/\/+$/, '');
  const supabaseKey = env.SUPABASE_ANON_KEY || SUPABASE_CONFIG.anonKey || '';

  if (!supabaseUrl || !supabaseKey) {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const url = new URL(request.url);
  const bypassCache = url.searchParams.get('fresh') === '1';
  const cache = caches.default;
  const cacheKey = new Request(`${url.origin}/api/wishes-cached`, { method: 'GET' });

  if (!bypassCache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const sbHeaders = { apikey: supabaseKey };
  if (supabaseKey.startsWith('eyJ')) sbHeaders.Authorization = `Bearer ${supabaseKey}`;
  const res = await fetch(`${supabaseUrl}/rest/v1/wishes?select=id,text&order=id.asc`, {
    headers: sbHeaders,
  });

  if (!res.ok) {
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const body = await res.text();
  const response = new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=30, s-maxage=60',
    },
  });

  context.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}
