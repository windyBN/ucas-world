import { getCache, metric } from '@vercel/functions';
import { handleAuthAction } from '../lib/authCore.js';

const cache = getCache({ namespace: 'ucas_accounts_v1' });
const ACCOUNT_TTL_SEC = 30 * 24 * 60 * 60; // 30 days (persists across Vercel deploys)

// Warm-instance memory mirror
const memFallback = new Map();

async function cacheGet(key) {
  try {
    const val = await cache.get(key);
    if (val !== null && val !== undefined) return val;
  } catch (err) {
    console.error('[api/auth] cache.get error:', err?.message || err);
  }
  const hit = memFallback.get(key);
  if (hit && hit.exp > Date.now()) return hit.val;
  return null;
}

async function cacheSet(key, val, ttlSec = ACCOUNT_TTL_SEC) {
  memFallback.set(key, { val, exp: Date.now() + ttlSec * 1000 });
  try {
    await cache.set(key, val, { ttl: ttlSec, tags: ['ucas-accounts'] });
  } catch (err) {
    console.error('[api/auth] cache.set error:', err?.message || err);
  }
}

async function cacheDel(key) {
  memFallback.delete(key);
  try {
    await cache.delete(key);
  } catch (err) {
    console.error('[api/auth] cache.delete error:', err?.message || err);
  }
}

const vercelStore = {
  getUser: (key) => cacheGet(`u:${key}`),
  setUser: (key, rec) => cacheSet(`u:${key}`, rec, ACCOUNT_TTL_SEC),
  deleteUser: (key) => cacheDel(`u:${key}`),
  getDirectory: () => cacheGet('directory'),
  setDirectory: (dir) => cacheSet('directory', dir, ACCOUNT_TTL_SEC),
  getGlobalItems: () => cacheGet('global_items'),
  setGlobalItems: (items) => cacheSet('global_items', items, ACCOUNT_TTL_SEC),
};

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

function recordAuthMetrics(action, status, durationMs) {
  try {
    if (typeof metric === 'function') {
      metric('ucas.auth.request', 1, { action, status: String(status) });
      metric('ucas.auth.duration_ms', durationMs, { action });
    }
  } catch {
    // no-op outside supported runtime
  }
}

export async function GET(request) {
  const startMs = Date.now();
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || 'me';
  const authHeader = request.headers.get('authorization') || '';
  const res = await handleAuthAction({
    method: 'GET',
    action,
    body: {},
    authHeader,
    store: vercelStore,
  });
  recordAuthMetrics(action, res.status, Date.now() - startMs);
  return jsonResponse(res.data, res.status);
}

export async function POST(request) {
  const startMs = Date.now();
  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: '无效的 JSON 请求体' }, 400);
  }
  const authHeader = request.headers.get('authorization') || '';
  const action = String(body.action || '');
  const res = await handleAuthAction({
    method: 'POST',
    action,
    body,
    authHeader,
    store: vercelStore,
  });
  recordAuthMetrics(action, res.status, Date.now() - startMs);
  return jsonResponse(res.data, res.status);
}
