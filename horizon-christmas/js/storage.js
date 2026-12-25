// Dual-Mode Storage Engine:
//   - Production Cloud Mode: Supabase REST + RPC (handles 6,000+ students / 18,000+ ornaments!)
//   - Local Development Mode: serve.ps1 JSON API + localStorage fallback

import { HORIZON_WISHES, ADMIN_PIN } from './config.js';
import { SUPABASE_CONFIG, isSupabaseConfigured } from './supabaseConfig.js';

const LOCAL_KEY = 'horizon_christmas_ornaments_v2';
const USER_SESSION_KEY = 'horizon_christmas_user_v2';
const WISHES_LOCAL_KEY = 'horizon_christmas_wishes_v2';
const APP_STATUS_LOCAL_KEY = 'horizon_christmas_app_status_v1';

class OrnamentStorage {
  constructor() {
    this.mode = isSupabaseConfigured() ? 'supabase' : 'local';
    this.activeAdminPin = '';
  }

  isCloudMode() {
    return this.mode === 'supabase';
  }

  sbHeaders(extra = {}) {
    const key = SUPABASE_CONFIG.anonKey || '';
    const headers = {
      apikey: key,
      'Content-Type': 'application/json',
      ...extra,
    };
    // Legacy JWT anon keys (eyJ...) also pass Authorization Bearer; new sb_publishable_ keys use apikey only
    if (key.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${key}`;
    }
    return headers;
  }

  // Convert Supabase snake_case row <-> App camelCase ornament
  fromDbRow(row) {
    return {
      id: row.id,
      deviceId: row.device_id || '',
      studentName: row.student_name || 'Student',
      faculty: row.faculty || '',
      note: row.note || '',
      config: row.config || {},
      position: row.position || { x: 0, y: 4, z: 2 },
      createdAt: row.created_at || new Date().toISOString(),
    };
  }

  toDbRow(orn) {
    return {
      id: orn.id,
      device_id: orn.deviceId || 'unknown',
      student_name: orn.studentName,
      faculty: orn.faculty || '',
      note: orn.note || '',
      config: orn.config || {},
      position: orn.position || {},
    };
  }

  // ---------- LOAD ALL ORNAMENTS (Uses FREE Cloudflare Edge Cache when available, saving ~98% Supabase bandwidth!) ----------
  async loadAll(forceFresh = false) {
    if (this.isCloudMode()) {
      // 1. Try Cloudflare Pages free edge cache first (cuts Supabase egress by ~98% for 6,000+ students!)
      try {
        const edgeUrl = forceFresh ? '/api/ornaments-cached?fresh=1' : '/api/ornaments-cached';
        const edgeRes = await fetch(edgeUrl, { cache: forceFresh ? 'no-store' : 'default' });
        if (edgeRes.ok) {
          const rows = await edgeRes.json();
          if (Array.isArray(rows)) {
            return rows.map((r) => this.fromDbRow(r));
          }
        }
      } catch {
        // Not running on Cloudflare Pages yet — fall through seamlessly to direct Supabase REST
      }

      // 2. Direct Supabase REST fallback (paginated up to 20,000 ornaments)
      try {
        const all = [];
        const pageSize = 1000;
        for (let page = 0; page < 20; page++) {
          const from = page * pageSize;
          const to = from + pageSize - 1;
          const res = await fetch(
            `${SUPABASE_CONFIG.url}/rest/v1/ornaments?select=id,device_id,student_name,faculty,note,config,position,created_at&order=created_at.asc`,
            {
              headers: this.sbHeaders({ Range: `${from}-${to}` }),
              cache: 'no-store',
            }
          );
          if (!res.ok) break;
          const rows = await res.json();
          if (!Array.isArray(rows) || rows.length === 0) break;
          for (const r of rows) all.push(this.fromDbRow(r));
          if (rows.length < pageSize) break;
        }
        return all;
      } catch {
        return this.readLocal();
      }
    }

    // Local serve.ps1 mode
    try {
      const res = await fetch('/api/ornaments', { cache: 'no-store' });
      if (res.ok) {
        const remote = await res.json();
        if (Array.isArray(remote)) {
          this.writeLocal(remote);
          return remote;
        }
      }
    } catch {
      // fallback
    }
    return this.readLocal();
  }

  // Immediately refreshes Cloudflare Worker edge cache after any write/delete so all users see changes fast!
  bustEdgeCache(type = 'ornaments') {
    if (!this.isCloudMode()) return;
    fetch(`/api/${type}-cached?fresh=1`, { cache: 'no-store' }).catch(() => {});
  }

  // ---------- PUBLISH BATCH (1–3 ornaments) WITH SERVER-SIDE MODERATION ----------
  async saveBatch(ornaments) {
    if (this.isCloudMode()) {
      try {
        const payload = ornaments.map((o) => this.toDbRow(o));
        const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/ornaments`, {
          method: 'POST',
          headers: this.sbHeaders({ Prefer: 'return=minimal' }),
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          const msg = err.message || 'Submission blocked by server moderation.';
          const cleanMsg = msg.replace(/^(MODERATION_BLOCKED|MAX_LIMIT|DECORATING_PAUSED):\s*/i, '');
          return { ok: false, flagged: true, error: cleanMsg };
        }
        this.bustEdgeCache('ornaments');
        return { ok: true };
      } catch {
        return { ok: false, flagged: true, error: 'Network error — please try again.' };
      }
    }

    // Local serve.ps1 mode
    try {
      const res = await fetch('/api/ornaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ornaments),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 400 && data.flagged) {
        return { ok: false, flagged: true, error: data.error || 'Content blocked by moderation.' };
      }
    } catch {
      // Static fallback
    }

    const local = this.readLocal();
    const existingIds = new Set(local.map((o) => o.id));
    const merged = [...local, ...ornaments.filter((o) => !existingIds.has(o.id))];
    this.writeLocal(merged);
    return { ok: true };
  }

  // ---------- ADMIN AUTH + MODERATION ACTIONS ----------
  async verifyAdminPin(pin) {
    if (this.isCloudMode()) {
      try {
        const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/check_admin_pin`, {
          method: 'POST',
          headers: this.sbHeaders(),
          body: JSON.stringify({ pin_input: pin }),
        });
        if (res.ok) {
          const valid = await res.json();
          if (valid === true) {
            this.activeAdminPin = pin;
            return true;
          }
        }
        return false;
      } catch {
        return false;
      }
    }

    if (pin === ADMIN_PIN) {
      this.activeAdminPin = pin;
      return true;
    }
    return false;
  }

  async deleteById(id) {
    if (this.isCloudMode()) {
      const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_delete_ornament`, {
        method: 'POST',
        headers: this.sbHeaders(),
        body: JSON.stringify({ pin_input: this.activeAdminPin, target_id: id }),
      });
      if (res.ok) this.bustEdgeCache('ornaments');
      return res.ok;
    }

    const filtered = this.readLocal().filter((o) => o.id !== id);
    this.writeLocal(filtered);
    try {
      await fetch(`/api/ornaments/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
    return true;
  }

  async clearAll() {
    if (this.isCloudMode()) {
      const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_clear_all_ornaments`, {
        method: 'POST',
        headers: this.sbHeaders(),
        body: JSON.stringify({ pin_input: this.activeAdminPin }),
      });
      if (res.ok) this.bustEdgeCache('ornaments');
      return;
    }

    this.writeLocal([]);
    try {
      await fetch('/api/ornaments', { method: 'DELETE' });
    } catch {
      // ignore
    }
  }

  async getModerationLog() {
    if (this.isCloudMode()) {
      try {
        const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_get_moderation_log`, {
          method: 'POST',
          headers: this.sbHeaders(),
          body: JSON.stringify({ pin_input: this.activeAdminPin }),
        });
        if (res.ok) {
          const rows = await res.json();
          return (rows || []).map((r) => ({
            timestamp: r.logged_at || r.timestamp,
            studentName: r.student_name,
            note: r.note,
            reason: r.reason,
          }));
        }
      } catch {
        // ignore
      }
      return [];
    }

    try {
      const res = await fetch('/api/moderation/log', { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch {
      // ignore
    }
    return [];
  }

  // ---------- CUSTOM WISHES LIST (Uses FREE Cloudflare Edge Cache when deployed!) ----------
  async loadWishes(forceFresh = false) {
    if (this.isCloudMode()) {
      try {
        const edgeUrl = forceFresh ? '/api/wishes-cached?fresh=1' : '/api/wishes-cached';
        const edgeRes = await fetch(edgeUrl, { cache: forceFresh ? 'no-store' : 'default' });
        if (edgeRes.ok) {
          const rows = await edgeRes.json();
          if (Array.isArray(rows) && rows.length > 0) return rows;
        }
      } catch {
        // fall through to direct Supabase
      }

      try {
        const res = await fetch(
          `${SUPABASE_CONFIG.url}/rest/v1/wishes?select=id,text&order=id.asc`,
          { headers: this.sbHeaders(), cache: 'no-store' }
        );
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length > 0) return rows;
        }
      } catch {
        // fallback
      }
      return HORIZON_WISHES.map((text, i) => ({ id: i, text }));
    }

    try {
      const res = await fetch('/api/wishes', { cache: 'no-store' });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          localStorage.setItem(WISHES_LOCAL_KEY, JSON.stringify(list));
          return list.map((text, idx) => ({ id: idx, text: typeof text === 'string' ? text : text.text }));
        }
      }
    } catch {
      // fallback
    }

    try {
      const raw = localStorage.getItem(WISHES_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((text, idx) => ({ id: idx, text: typeof text === 'string' ? text : text.text }));
        }
      }
    } catch {
      // ignore
    }
    return HORIZON_WISHES.map((text, idx) => ({ id: idx, text }));
  }

  async addWish(text) {
    const clean = String(text || '').trim();
    if (!clean) return false;

    if (this.isCloudMode()) {
      const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_add_wish`, {
        method: 'POST',
        headers: this.sbHeaders(),
        body: JSON.stringify({ pin_input: this.activeAdminPin, wish_text: clean }),
      });
      if (res.ok) this.bustEdgeCache('wishes');
      return res.ok;
    }

    try {
      await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean }),
      });
    } catch {
      // ignore
    }
    return true;
  }

  async deleteWish(wishIdOrIndex) {
    if (this.isCloudMode()) {
      const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_delete_wish`, {
        method: 'POST',
        headers: this.sbHeaders(),
        body: JSON.stringify({ pin_input: this.activeAdminPin, target_wish_id: Number(wishIdOrIndex) }),
      });
      if (res.ok) this.bustEdgeCache('wishes');
      return res.ok;
    }

    try {
      await fetch(`/api/wishes/${wishIdOrIndex}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
    return true;
  }

  // ---------- APP STATUS (Decorating Paused / Christmas Finale Mode) ----------
  async loadAppStatus(forceFresh = false) {
    if (this.isCloudMode()) {
      try {
        const edgeUrl = forceFresh ? '/api/status-cached?fresh=1' : '/api/status-cached';
        const edgeRes = await fetch(edgeUrl, { cache: forceFresh ? 'no-store' : 'default' });
        if (edgeRes.ok) {
          const data = await edgeRes.json();
          if (data && typeof data.decoratingPaused === 'boolean') {
            this.writeLocalStatus(data);
            return data;
          }
        }
      } catch {
        // fall through to direct Supabase RPC
      }

      try {
        const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/get_app_status`, {
          method: 'POST',
          headers: this.sbHeaders(),
          body: '{}',
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.decoratingPaused === 'boolean') {
            this.writeLocalStatus(data);
            return data;
          }
        }
      } catch {
        // fallback to local status
      }
    }
    return this.readLocalStatus();
  }

  async setDecoratingPaused(paused) {
    const next = Boolean(paused);
    this.writeLocalStatus({ decoratingPaused: next });

    if (this.isCloudMode()) {
      try {
        const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/admin_set_decorating_paused`, {
          method: 'POST',
          headers: this.sbHeaders(),
          body: JSON.stringify({ pin_input: this.activeAdminPin, paused: next }),
        });
        if (res.ok) {
          this.bustEdgeCache('status');
          return { ok: true, cloudSynced: true };
        }
        return { ok: true, cloudSynced: false };
      } catch {
        return { ok: true, cloudSynced: false };
      }
    }
    return { ok: true, cloudSynced: true };
  }

  readLocalStatus() {
    try {
      const raw = localStorage.getItem(APP_STATUS_LOCAL_KEY);
      if (!raw) return { decoratingPaused: false };
      const parsed = JSON.parse(raw);
      return { decoratingPaused: Boolean(parsed?.decoratingPaused) };
    } catch {
      return { decoratingPaused: false };
    }
  }

  writeLocalStatus(status) {
    try {
      localStorage.setItem(APP_STATUS_LOCAL_KEY, JSON.stringify({ decoratingPaused: Boolean(status?.decoratingPaused) }));
    } catch {
      // ignore
    }
  }

  readLocal() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  writeLocal(list) {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  getUserSession() {
    try {
      const raw = localStorage.getItem(USER_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  saveUserSession(session) {
    try {
      localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
  }
}

export const ornamentStorage = new OrnamentStorage();
