import { getCache, metric } from '@vercel/functions';

const cache = getCache({ namespace: 'ucas_world_v1' });
const PLAYER_TTL_MS = 20000;
const MAX_CHAT_HISTORY = 32;

// Warm-instance memory fallback only if local/non-Vercel dev lacks runtime cache backend
const memFallback = new Map();

async function cacheGet(key) {
  try {
    const val = await cache.get(key);
    if (val !== null && val !== undefined) return val;
  } catch (err) {
    console.error('[api/world] cache.get error:', err?.message || err);
  }
  const hit = memFallback.get(key);
  if (hit && hit.exp > Date.now()) return hit.val;
  return null;
}

async function cacheSet(key, val, ttlSec = 60) {
  memFallback.set(key, { val, exp: Date.now() + ttlSec * 1000 });
  try {
    await cache.set(key, val, { ttl: ttlSec });
  } catch (err) {
    console.error('[api/world] cache.set error:', err?.message || err);
  }
}

async function cacheDel(key) {
  memFallback.delete(key);
  try {
    await cache.delete(key);
  } catch (err) {
    console.error('[api/world] cache.delete error:', err?.message || err);
  }
}

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

async function readActivePlayers(now) {
  const roster = (await cacheGet('roster')) || { ids: {} };
  const idsMap = roster.ids || {};
  const activeIds = [];
  let pruned = false;

  for (const [pid, ts] of Object.entries(idsMap)) {
    if (now - Number(ts) <= PLAYER_TTL_MS) {
      activeIds.push(pid);
    } else {
      delete idsMap[pid];
      pruned = true;
    }
  }

  const playerStates = await Promise.all(activeIds.map((pid) => cacheGet(`p:${pid}`)));
  const players = [];
  for (let i = 0; i < activeIds.length; i++) {
    const p = playerStates[i];
    if (p && now - Number(p.updatedAt || 0) <= PLAYER_TTL_MS) {
      players.push(p);
    } else {
      delete idsMap[activeIds[i]];
      pruned = true;
    }
  }

  if (pruned) {
    await cacheSet('roster', { ids: idsMap }, 180);
  }
  return { roster: { ids: idsMap }, players };
}

export async function GET() {
  const startedAt = performance.now();
  let outcome = 'success';
  try {
    const now = Date.now();
    const { players } = await readActivePlayers(now);
    const chatData = (await cacheGet('chat')) || { seq: 0, messages: [] };
    return jsonResponse({
      ok: true,
      mode: 'vercel-cloud',
      onlineCount: players.length,
      players,
      chatSeq: chatData.seq || 0,
      messages: (chatData.messages || []).slice(-10),
    });
  } catch (err) {
    outcome = 'error';
    console.error('[api/world] GET failed:', err);
    return jsonResponse({ ok: false, error: 'sync_failed' }, 500);
  } finally {
    try {
      metric('world.sync.get', 1, { outcome });
      metric('world.sync.duration_ms', performance.now() - startedAt, { outcome });
    } catch {
      // no-op outside supported runtime
    }
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = 'success';
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      const txt = await request.text();
      body = JSON.parse(txt || '{}');
    }

    const now = Date.now();
    const action = body.action || 'sync';
    const id = String(body.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    if (!id) {
      return jsonResponse({ ok: false, error: 'missing_id' }, 400);
    }

    // Immediate leave cleanup on tab close
    if (action === 'leave') {
      await cacheDel(`p:${id}`);
      const roster = (await cacheGet('roster')) || { ids: {} };
      if (roster.ids && roster.ids[id]) {
        delete roster.ids[id];
        await cacheSet('roster', roster, 180);
      }
      return jsonResponse({ ok: true });
    }

    // Update this player's dedicated key (zero write contention with other players!)
    const prevPlayer = await cacheGet(`p:${id}`);
    const nextPlayer = {
      id,
      profile: body.profile || prevPlayer?.profile || { name: '果壳同学', institute: '中国科学院大学' },
      pos: Array.isArray(body.pos) ? body.pos.slice(0, 3) : (prevPlayer?.pos || [-14, 0, 59]),
      rotY: typeof body.rotY === 'number' ? body.rotY : (prevPlayer?.rotY || 0),
      anim: typeof body.anim === 'string' ? body.anim : (prevPlayer?.anim || 'idle'),
      vehicleId: body.vehicleId !== undefined ? (body.vehicleId || null) : (prevPlayer?.vehicleId || null),
      speed: typeof body.speed === 'number' ? body.speed : (prevPlayer?.speed || 0),
      steer: typeof body.steer === 'number' ? body.steer : (prevPlayer?.steer || 0),
      hp: typeof body.hp === 'number' ? body.hp : (prevPlayer?.hp ?? 100),
      maxHp: typeof body.maxHp === 'number' ? body.maxHp : (prevPlayer?.maxHp ?? 100),
      equipment: body.equipment && typeof body.equipment === 'object' ? body.equipment : (prevPlayer?.equipment || {}),
      realm: body.realm === 'upside_down' ? 'upside_down' : (body.realm === 'surface' ? 'surface' : (prevPlayer?.realm || 'surface')),
      gunId: body.gunId !== undefined ? (body.gunId || null) : (prevPlayer?.gunId || null),
      ridingDriverId: body.ridingDriverId !== undefined ? (body.ridingDriverId || null) : (prevPlayer?.ridingDriverId || null),
      seatIndex: typeof body.seatIndex === 'number' ? body.seatIndex : (prevPlayer?.seatIndex || 0),
      emote: body.emote || prevPlayer?.emote || null,
      emoteTs: body.emote ? now : (prevPlayer?.emoteTs || 0),
      hornTs: body.horn ? now : (prevPlayer?.hornTs || 0),
      updatedAt: now,
    };
    await cacheSet(`p:${id}`, nextPlayer, 35);

    // Refresh roster entry when newly joined or older than 5 seconds
    const roster = (await cacheGet('roster')) || { ids: {} };
    if (!roster.ids) roster.ids = {};
    const prevRosterTs = Number(roster.ids[id] || 0);
    if (!prevRosterTs || now - prevRosterTs > 5000) {
      roster.ids[id] = now;
      await cacheSet('roster', roster, 180);
    }

    // Handle chat message broadcast
    let chatData = (await cacheGet('chat')) || { seq: 0, messages: [] };
    if (body.chatText) {
      const text = String(body.chatText).trim().slice(0, 140);
      if (text) {
        const nextSeq = (chatData.seq || 0) + 1;
        const msg = {
          seq: nextSeq,
          id,
          name: nextPlayer.profile?.name || '果壳同学',
          institute: nextPlayer.profile?.institute || '',
          text,
          ts: now,
        };
        const msgs = [...(chatData.messages || []), msg].slice(-MAX_CHAT_HISTORY);
        chatData = { seq: nextSeq, messages: msgs };
        await cacheSet('chat', chatData, 3600);
      }
    }

    // Handle PvP punch / vehicle collision hit event broadcast!
    let hitData = (await cacheGet('hits')) || { seq: 0, events: [] };
    if (body.hitEvent && body.hitEvent.targetId) {
      const nextHitSeq = (hitData.seq || 0) + 1;
      const ev = {
        seq: nextHitSeq,
        hitId: String(body.hitEvent.hitId || `ch_${nextHitSeq}_${now}`),
        attackerId: id,
        attackerName: nextPlayer.profile?.name || '果壳同学',
        targetId: String(body.hitEvent.targetId),
        damage: Math.max(1, Math.min(60, Math.round(Number(body.hitEvent.damage) || 15))),
        knockback: Array.isArray(body.hitEvent.knockback) ? body.hitEvent.knockback.slice(0, 3) : [0, 3, 0],
        kind: body.hitEvent.kind === 'vehicle' ? 'vehicle' : 'punch',
        ts: now,
      };
      const events = [...(hitData.events || []), ev].slice(-40);
      hitData = { seq: nextHitSeq, events };
      await cacheSet('hits', hitData, 180);
    }

    // Read all active players in this shared world!
    const { players } = await readActivePlayers(now);
    const hasSelf = players.some((p) => p.id === id);
    if (!hasSelf) players.push(nextPlayer);

    const sinceChatSeq = Number(body.sinceChatSeq || 0);
    const newMessages = (chatData.messages || []).filter((m) => m.seq > sinceChatSeq);
    const sinceHitSeq = Number(body.sinceHitSeq || 0);
    const newHits = (hitData.events || []).filter((h) => h.seq > sinceHitSeq && now - h.ts < 8000);

    return jsonResponse({
      ok: true,
      mode: 'vercel-cloud',
      onlineCount: players.length,
      players: players.filter((p) => p.id !== id),
      chatSeq: chatData.seq || 0,
      messages: newMessages,
      hitSeq: hitData.seq || 0,
      hits: newHits,
    });
  } catch (err) {
    outcome = 'error';
    console.error('[api/world] POST failed:', err);
    return jsonResponse({ ok: false, error: 'sync_failed' }, 500);
  } finally {
    try {
      metric('world.sync.post', 1, { outcome });
      metric('world.sync.duration_ms', performance.now() - startedAt, { outcome });
    } catch {
      // no-op outside supported runtime
    }
  }
}
