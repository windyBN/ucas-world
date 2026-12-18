import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { handleAuthAction } from './lib/authCore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load private .env file (never committed to git) into process.env
try {
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const k = trimmed.slice(0, eqIdx).trim();
      let v = trimmed.slice(eqIdx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (k && !(k in process.env)) process.env[k] = v;
    }
  }
} catch {
  // ignore .env parse errors
}
const SERVE_DIST = process.argv.includes('--serve-dist');
const PORT = Number(process.env.PORT || (SERVE_DIST ? 5173 : 5174));
const DIST_DIR = path.join(__dirname, 'dist');
const ACCOUNTS_DIR = path.join(__dirname, 'data');
const ACCOUNTS_FILE = path.join(ACCOUNTS_DIR, 'accounts.json');

function loadAccountsDb() {
  try {
    if (!fs.existsSync(ACCOUNTS_FILE)) return { users: {}, directory: [], globalItems: [] };
    const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
    return {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      directory: Array.isArray(parsed.directory) ? parsed.directory : [],
      globalItems: Array.isArray(parsed.globalItems) ? parsed.globalItems : [],
    };
  } catch {
    return { users: {}, directory: [], globalItems: [] };
  }
}

function saveAccountsDb(db) {
  try {
    fs.mkdirSync(ACCOUNTS_DIR, { recursive: true });
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('[server] Failed to save accounts.json:', err?.message || err);
  }
}

const accountsDb = loadAccountsDb();
const localAccountStore = {
  getUser: async (key) => accountsDb.users[key] || null,
  setUser: async (key, rec) => {
    accountsDb.users[key] = rec;
    saveAccountsDb(accountsDb);
  },
  deleteUser: async (key) => {
    delete accountsDb.users[key];
    saveAccountsDb(accountsDb);
  },
  getDirectory: async () => accountsDb.directory,
  setDirectory: async (dir) => {
    accountsDb.directory = dir;
    saveAccountsDb(accountsDb);
  },
  getGlobalItems: async () => accountsDb.globalItems || [],
  setGlobalItems: async (items) => {
    accountsDb.globalItems = Array.isArray(items) ? items : [];
    saveAccountsDb(accountsDb);
  },
};

function readRequestJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512 * 1024) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/**
 * Discover all reachable IPv4 LAN addresses on this host (prioritizing real Wi-Fi / Ethernet campus LAN adapters!)
 */
function getLanAddresses() {
  const nets = os.networkInterfaces();
  const list = [];
  for (const [name, entries] of Object.entries(nets)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family !== 'IPv4' || info.internal) continue;
      if (info.address.startsWith('169.254.')) continue; // link-local fallback
      const lower = name.toLowerCase();
      const isVirtual = /vethernet|wsl|docker|vmware|virtualbox|hyper-v|loopback|tailscale|zerotier/.test(lower);
      const isWifiOrEth = /wi-fi|wlan|wireless|ethernet|以太网|无线/.test(lower);
      const priority = isVirtual ? 3 : isWifiOrEth ? 1 : 2;
      list.push({
        name,
        address: info.address,
        url: `http://${info.address}:${PORT}`,
        priority,
      });
    }
  }
  list.sort((a, b) => a.priority - b.priority || a.address.localeCompare(b.address));
  return list;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const cleanUrl = parsedUrl.pathname;

  // Account Management API (/api/auth) — identical contract to Vercel Serverless api/auth.js
  if (cleanUrl === '/api/auth') {
    const corsHeaders = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }
    try {
      const body = req.method === 'POST' ? await readRequestJson(req) : {};
      const action = req.method === 'GET' ? parsedUrl.searchParams.get('action') || 'me' : body.action || '';
      const result = await handleAuthAction({
        method: req.method || 'GET',
        action,
        body,
        authHeader: req.headers.authorization || '',
        store: localAccountStore,
      });
      res.writeHead(result.status, corsHeaders);
      res.end(JSON.stringify(result.data));
    } catch (err) {
      res.writeHead(400, corsHeaders);
      res.end(JSON.stringify({ ok: false, error: '请求格式错误: ' + (err?.message || 'invalid JSON') }));
    }
    return;
  }

  // Live Campus LAN Discovery & Room Roster API
  if (cleanUrl === '/api/lan-info') {
    const lanAddrs = getLanAddresses();
    const roster = [];
    for (const [pid, entry] of players.entries()) {
      if (!entry.state) continue;
      roster.push({
        id: pid,
        name: entry.state.profile?.name || '果壳同学',
        institute: entry.state.profile?.institute || '',
        vehicleId: entry.state.vehicleId || null,
        pos: entry.state.pos || [0, 0, 0],
      });
    }
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache, no-store',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(
      JSON.stringify({
        ok: true,
        hostname: os.hostname(),
        port: PORT,
        lanAddresses: lanAddrs,
        primaryUrl: lanAddrs[0]?.url || `http://localhost:${PORT}`,
        onlineCount: roster.length,
        players: roster,
      })
    );
    return;
  }

  if (!SERVE_DIST) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, players: players.size }));
    return;
  }

  let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  });
  fs.createReadStream(filePath).pipe(res);
});

const wss = new WebSocketServer({ server, path: '/ws' });
const players = new Map(); // id -> { ws, state, alive }
let nextId = 1;

function broadcast(payload, excludeId = null) {
  const raw = JSON.stringify(payload);
  for (const [pid, entry] of players.entries()) {
    if (pid === excludeId) continue;
    if (entry.ws.readyState === 1) {
      entry.ws.send(raw);
    }
  }
}

wss.on('connection', (ws, req) => {
  const id = `p_${Date.now().toString(36)}_${nextId++}`;
  const remoteIp = req.socket?.remoteAddress || '';
  players.set(id, { ws, state: null, alive: true, ip: remoteIp });

  // Send welcome + snapshot of all currently online players (including their active 3D vehicles!)
  const snapshot = [];
  for (const [pid, entry] of players.entries()) {
    if (pid !== id && entry.state) {
      snapshot.push({ id: pid, ...entry.state });
    }
  }
  ws.send(JSON.stringify({ type: 'welcome', id, players: snapshot }));

  ws.on('pong', () => {
    const entry = players.get(id);
    if (entry) entry.alive = true;
  });

  ws.on('message', (buf) => {
    let msg;
    try {
      msg = JSON.parse(buf.toString());
    } catch {
      return;
    }
    const entry = players.get(id);
    if (!entry) return;
    entry.alive = true;

    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', ts: msg.ts }));
      return;
    }

    if (msg.type === 'join' || msg.type === 'profile') {
      const wasJoined = Boolean(entry.state);
      entry.state = {
        profile: msg.profile,
        pos: msg.pos || [-14, 0, 59],
        rotY: msg.rotY || 0,
        anim: 'idle',
        bike: Boolean(msg.bike),
        vehicleId: msg.vehicleId || null,
        speed: 0,
        steer: 0,
        hp: typeof msg.hp === 'number' ? msg.hp : 100,
        maxHp: typeof msg.maxHp === 'number' ? msg.maxHp : 100,
        equipment: msg.equipment && typeof msg.equipment === 'object' ? msg.equipment : {},
        realm: msg.realm === 'upside_down' ? 'upside_down' : 'surface',
        gunId: msg.gunId || null,
        ridingDriverId: msg.ridingDriverId || null,
        seatIndex: Number(msg.seatIndex || 0),
      };
      broadcast({ type: wasJoined ? 'player_profile' : 'player_join', id, ...entry.state }, id);
    } else if (msg.type === 'move' && entry.state) {
      entry.state.pos = msg.pos;
      entry.state.rotY = msg.rotY;
      entry.state.anim = msg.anim;
      entry.state.bike = Boolean(msg.bike || msg.vehicleId);
      entry.state.vehicleId = msg.vehicleId || null;
      entry.state.speed = Number(msg.speed || 0);
      entry.state.steer = Number(msg.steer || 0);
      entry.state.hp = typeof msg.hp === 'number' ? msg.hp : (entry.state.hp ?? 100);
      entry.state.maxHp = typeof msg.maxHp === 'number' ? msg.maxHp : (entry.state.maxHp ?? 100);
      if (msg.equipment && typeof msg.equipment === 'object') {
        entry.state.equipment = msg.equipment;
      }
      entry.state.realm = msg.realm === 'upside_down' ? 'upside_down' : 'surface';
      entry.state.gunId = msg.gunId || null;
      entry.state.ridingDriverId = msg.ridingDriverId || null;
      entry.state.seatIndex = Number(msg.seatIndex || 0);
      broadcast(
        {
          type: 'player_move',
          id,
          pos: msg.pos,
          rotY: msg.rotY,
          anim: msg.anim,
          bike: entry.state.bike,
          vehicleId: entry.state.vehicleId,
          speed: entry.state.speed,
          steer: entry.state.steer,
          hp: entry.state.hp,
          maxHp: entry.state.maxHp,
          equipment: entry.state.equipment || {},
          realm: entry.state.realm,
          gunId: entry.state.gunId,
          ridingDriverId: entry.state.ridingDriverId,
          seatIndex: entry.state.seatIndex,
        },
        id
      );
    } else if (msg.type === 'chat' && entry.state) {
      const text = String(msg.text || '').trim().slice(0, 140);
      if (!text) return;
      broadcast({
        type: 'chat',
        id,
        name: entry.state.profile?.name || '果壳同学',
        institute: entry.state.profile?.institute || '',
        text,
        ts: Date.now(),
      });
    } else if (msg.type === 'emote' && entry.state) {
      broadcast({ type: 'emote', id, emote: msg.emote }, id);
    } else if (msg.type === 'horn' && entry.state) {
      broadcast({ type: 'horn', id, hornType: msg.hornType || 'car' }, id);
    } else if (msg.type === 'hit' && entry.state && msg.targetId) {
      broadcast({
        type: 'hit',
        hitId: msg.hitId || `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        attackerId: id,
        attackerName: entry.state.profile?.name || '果壳同学',
        targetId: String(msg.targetId),
        damage: Math.max(1, Math.min(60, Math.round(Number(msg.damage) || 15))),
        knockback: Array.isArray(msg.knockback) ? msg.knockback.slice(0, 3) : [0, 3, 0],
        kind: msg.kind === 'vehicle' ? 'vehicle' : 'punch',
        ts: Date.now(),
      });
    }
  });

  ws.on('close', () => {
    const prev = players.get(id);
    const hadState = Boolean(prev?.state);
    const name = prev?.state?.profile?.name || '一位果壳同学';
    players.delete(id);
    if (hadState) {
      broadcast({ type: 'player_leave', id, name });
    }
  });
});

// Clean up silently dropped LAN sockets every 25s
setInterval(() => {
  for (const [pid, entry] of players.entries()) {
    if (!entry.alive) {
      entry.ws.terminate();
      continue;
    }
    entry.alive = false;
    try {
      entry.ws.ping();
    } catch {
      // ignore
    }
  }
}, 25000);

server.listen(PORT, '0.0.0.0', () => {
  const lanAddrs = getLanAddresses();
  console.log('==================================================================');
  console.log('  果壳大世界 · 中国科学院大学雁栖湖校区 局域网联机服务器已启动');
  console.log(`  本机访问:   http://localhost:${PORT}`);
  if (lanAddrs.length > 0) {
    for (const a of lanAddrs) {
      console.log(`  校园网联机: ${a.url}  (${a.name})`);
    }
  }
  console.log('  同一校园网/Wi-Fi 的同学直接在浏览器打开上方局域网地址即可同服联机！');
  console.log('==================================================================');
});
