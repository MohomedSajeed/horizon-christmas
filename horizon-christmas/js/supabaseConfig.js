// =============================================================================
// SUPABASE CLOUD CONFIGURATION — HORIZON CAMPUS 3D CHRISTMAS TREE
// =============================================================================
// Leave these blank ('') while testing locally with serve.ps1.
// Before uploading to Cloudflare Pages or Vercel for 6,000+ students:
//   1. Open your Supabase Dashboard -> Project Settings -> API
//   2. Paste your Project URL and Publishable / Anon Public Key below!
// =============================================================================

export const SUPABASE_CONFIG = {
  url: 'https://fkagfjwruklzzhwsloqi.supabase.co',
  anonKey: 'sb_publishable_NMuI-ZwbLBmfagJWmFhjqg_KC3D7kH9',
};

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.url.startsWith('http') &&
    SUPABASE_CONFIG.anonKey &&
    SUPABASE_CONFIG.anonKey.length > 20
  );
}
