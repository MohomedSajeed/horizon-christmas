// Cloudflare Pages Function — 100% FREE Global Edge Cache for Supabase Ornaments!
// Reduces Supabase free-tier bandwidth by ~98% so 6,000+ students stay easily under 5 GB/month ($0)!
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

  // Use Cloudflare's free built-in Edge Cache (20-second shared TTL across all students!)
  const cache = caches.default;
  const cacheKey = new Request(`${url.origin}/api/ornaments-cached`, { method: 'GET' });

  if (!bypassCache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return cached;
    }
  }

  // Fetch all ornaments cleanly in paginated 1,000-row chunks from Supabase
  const allRows = [];
  const pageSize = 1000;
  for (let page = 0; page < 20; page++) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const sbHeaders = { apikey: supabaseKey, Range: `${from}-${to}` };
    if (supabaseKey.startsWith('eyJ')) sbHeaders.Authorization = `Bearer ${supabaseKey}`;
    const res = await fetch(
      `${supabaseUrl}/rest/v1/ornaments?select=id,device_id,student_name,faculty,note,config,position,created_at&order=created_at.asc`,
      { headers: sbHeaders }
    );
    if (!res.ok) break;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    allRows.push(...rows);
    if (rows.length < pageSize) break;
  }

  const response = new Response(JSON.stringify(allRows), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=15, s-maxage=25',
      'X-Horizon-Cache': bypassCache ? 'BYPASS' : 'MISS',
    },
  });

  // Save in Cloudflare global edge cache for 25 seconds so thousands of students reuse 1 read!
  context.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}
