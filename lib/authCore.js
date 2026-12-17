import crypto from 'crypto';

const AUTH_SECRET = process.env.UCAS_AUTH_SECRET || 'ucas-yanqihu-world-auth-hmac-v1-secret-2026';
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_DIRECTORY_SIZE = 200;

export function normalizeUsername(raw) {
  return String(raw || '').trim().toLowerCase();
}

export function validateUsername(raw) {
  const trimmed = String(raw || '').trim();
  if (trimmed.length < 2 || trimmed.length > 20) {
    return '用户名长度需为 2~20 个字符';
  }
  if (!/^[a-zA-Z0-9_\-\u4e00-\u9fa5]+$/.test(trimmed)) {
    return '用户名仅支持中英文、数字、下划线或短横线';
  }
  return null;
}

export function validatePassword(raw) {
  const pwd = String(raw || '');
  if (pwd.length < 6 || pwd.length > 64) {
    return '密码长度需为 6~64 位';
  }
  return null;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function base64UrlEncode(str) {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function signToken(payload) {
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
    })
  );
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sanitizeUser(rec) {
  if (!rec) return null;
  return {
    uid: rec.uid,
    username: rec.username,
    displayName: rec.displayName || rec.username,
    institute: rec.institute || '计算机科学与技术学院',
    studentId: rec.studentId || '',
    bio: rec.bio || '博学笃志，格物明德 · 雁栖湖漫游中',
    role: rec.role || 'student',
    createdAt: rec.createdAt,
    lastLoginAt: rec.lastLoginAt,
    loginCount: rec.loginCount || 1,
    avatarProfile: rec.avatarProfile || null,
    saveData: rec.saveData || {
      stamps: [],
      cats: {},
      favoriteVehicle: null,
      stats: { hitsDealt: 0, hitsTaken: 0, koCount: 0, ridesCount: 0 },
      updatedAt: rec.createdAt,
    },
  };
}

function toDirectoryEntry(rec) {
  const stamps = Array.isArray(rec.saveData?.stamps) ? rec.saveData.stamps.length : 0;
  const catsObj = rec.saveData?.cats && typeof rec.saveData.cats === 'object' ? rec.saveData.cats : {};
  const cats = Object.values(catsObj).filter((c) => c && (c.discovered || (c.affection || 0) > 0)).length;
  return {
    uid: rec.uid,
    username: rec.username,
    displayName: rec.displayName || rec.username,
    institute: rec.institute || '中国科学院大学',
    bio: rec.bio || '',
    stamps,
    cats,
    loginCount: rec.loginCount || 1,
    createdAt: rec.createdAt,
    lastLoginAt: rec.lastLoginAt,
  };
}

async function upsertDirectory(store, rec) {
  const dir = (await store.getDirectory()) || [];
  const filtered = dir.filter((item) => item.username.toLowerCase() !== rec.username.toLowerCase());
  filtered.unshift(toDirectoryEntry(rec));
  await store.setDirectory(filtered.slice(0, MAX_DIRECTORY_SIZE));
}

async function removeFromDirectory(store, usernameKey) {
  const dir = (await store.getDirectory()) || [];
  const filtered = dir.filter((item) => item.username.toLowerCase() !== usernameKey);
  await store.setDirectory(filtered);
}

/**
 * Unified Account Management Action Dispatcher
 * Used identically by both Vercel Serverless (/api/auth) and Local LAN Server (server.js).
 */
export async function handleAuthAction({ method, action, body = {}, authHeader = '', store }) {
  const tokenStr = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : typeof body.token === 'string'
      ? body.token.trim()
      : '';

  const act = String(action || body.action || (method === 'GET' ? 'me' : '')).trim();

  // 1. Public Alumni / Registered Student Directory
  if (act === 'directory') {
    const dir = (await store.getDirectory()) || [];
    return { status: 200, data: { ok: true, count: dir.length, users: dir } };
  }

  // 2. Register New Account
  if (act === 'register') {
    const uErr = validateUsername(body.username);
    if (uErr) return { status: 400, data: { ok: false, error: uErr } };
    const pErr = validatePassword(body.password);
    if (pErr) return { status: 400, data: { ok: false, error: pErr } };

    const username = String(body.username).trim();
    const key = normalizeUsername(username);
    const existing = await store.getUser(key);
    if (existing) {
      return { status: 409, data: { ok: false, error: '该用户名已被注册，请换一个或直接登录' } };
    }

    const now = Date.now();
    const uid = `UCAS-${now.toString(36).toUpperCase().slice(-5)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const displayName = String(body.displayName || username).trim().slice(0, 14) || username;
    const institute = String(body.institute || body.avatarProfile?.institute || '计算机科学与技术学院').trim().slice(0, 40);
    const studentId = String(body.studentId || '').trim().slice(0, 24);
    const bio = String(body.bio || '博学笃志，格物明德 · 雁栖湖漫游中').trim().slice(0, 80);

    const avatarProfile =
      body.avatarProfile && typeof body.avatarProfile === 'object'
        ? { ...body.avatarProfile, name: displayName, institute }
        : null;

    const saveData = {
      stamps: Array.isArray(body.saveData?.stamps) ? body.saveData.stamps.slice(0, 32) : [],
      cats: body.saveData?.cats && typeof body.saveData.cats === 'object' ? body.saveData.cats : {},
      favoriteVehicle: typeof body.saveData?.favoriteVehicle === 'string' ? body.saveData.favoriteVehicle : null,
      stats: {
        hitsDealt: Number(body.saveData?.stats?.hitsDealt || 0),
        hitsTaken: Number(body.saveData?.stats?.hitsTaken || 0),
        koCount: Number(body.saveData?.stats?.koCount || 0),
        ridesCount: Number(body.saveData?.stats?.ridesCount || 0),
      },
      inventory: body.saveData?.inventory && typeof body.saveData.inventory === 'object' ? body.saveData.inventory : null,
      updatedAt: now,
    };

    const rec = {
      uid,
      username,
      key,
      passwordHash: hashPassword(body.password),
      displayName,
      institute,
      studentId,
      bio,
      role: 'student',
      createdAt: now,
      lastLoginAt: now,
      loginCount: 1,
      avatarProfile,
      saveData,
    };

    await store.setUser(key, rec);
    await upsertDirectory(store, rec);

    const token = signToken({ uid: rec.uid, key: rec.key, username: rec.username });
    return { status: 201, data: { ok: true, token, user: sanitizeUser(rec) } };
  }

  // 3. Login
  if (act === 'login') {
    const key = normalizeUsername(body.username);
    const password = String(body.password || '');
    if (!key || !password) {
      return { status: 400, data: { ok: false, error: '请输入用户名和密码' } };
    }
    const rec = await store.getUser(key);
    if (!rec || !verifyPassword(password, rec.passwordHash)) {
      return { status: 401, data: { ok: false, error: '用户名或密码错误' } };
    }

    rec.lastLoginAt = Date.now();
    rec.loginCount = (rec.loginCount || 0) + 1;
    await store.setUser(key, rec);
    await upsertDirectory(store, rec);

    const token = signToken({ uid: rec.uid, key: rec.key, username: rec.username });
    return { status: 200, data: { ok: true, token, user: sanitizeUser(rec) } };
  }

  // Authenticated actions below require valid token
  const claims = verifyToken(tokenStr);
  if (!claims || !claims.key) {
    return { status: 401, data: { ok: false, error: '登录已失效或未登录，请重新登录' } };
  }

  const rec = await store.getUser(claims.key);
  if (!rec || rec.uid !== claims.uid) {
    return { status: 401, data: { ok: false, error: '账号不存在或已被注销，请重新注册/登录' } };
  }

  // 4. Fetch Current Account ('me')
  if (act === 'me') {
    return { status: 200, data: { ok: true, user: sanitizeUser(rec) } };
  }

  // 5. Update Account Profile
  if (act === 'updateProfile') {
    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      rec.displayName = body.displayName.trim().slice(0, 14);
    }
    if (typeof body.institute === 'string' && body.institute.trim()) {
      rec.institute = body.institute.trim().slice(0, 40);
    }
    if (typeof body.studentId === 'string') {
      rec.studentId = body.studentId.trim().slice(0, 24);
    }
    if (typeof body.bio === 'string') {
      rec.bio = body.bio.trim().slice(0, 80);
    }
    if (body.avatarProfile && typeof body.avatarProfile === 'object') {
      rec.avatarProfile = {
        ...body.avatarProfile,
        name: rec.displayName,
        institute: rec.institute,
      };
    } else if (rec.avatarProfile) {
      rec.avatarProfile.name = rec.displayName;
      rec.avatarProfile.institute = rec.institute;
    }

    await store.setUser(rec.key, rec);
    await upsertDirectory(store, rec);
    return { status: 200, data: { ok: true, user: sanitizeUser(rec) } };
  }

  // 6. Save Cloud Game Progress
  if (act === 'saveProgress') {
    if (body.avatarProfile && typeof body.avatarProfile === 'object') {
      rec.avatarProfile = { ...body.avatarProfile };
      if (body.avatarProfile.name) rec.displayName = String(body.avatarProfile.name).trim().slice(0, 14);
      if (body.avatarProfile.institute) rec.institute = String(body.avatarProfile.institute).trim().slice(0, 40);
    }
    const prev = rec.saveData || {};
    const nextStats = body.stats && typeof body.stats === 'object' ? body.stats : prev.stats || {};
    rec.saveData = {
      stamps: Array.isArray(body.stamps) ? [...new Set(body.stamps)].slice(0, 32) : prev.stamps || [],
      cats: body.cats && typeof body.cats === 'object' ? body.cats : prev.cats || {},
      favoriteVehicle:
        body.favoriteVehicle !== undefined ? body.favoriteVehicle : prev.favoriteVehicle || null,
      stats: {
        hitsDealt: Math.max(Number(prev.stats?.hitsDealt || 0), Number(nextStats.hitsDealt || 0)),
        hitsTaken: Math.max(Number(prev.stats?.hitsTaken || 0), Number(nextStats.hitsTaken || 0)),
        koCount: Math.max(Number(prev.stats?.koCount || 0), Number(nextStats.koCount || 0)),
        ridesCount: Math.max(Number(prev.stats?.ridesCount || 0), Number(nextStats.ridesCount || 0)),
      },
      inventory: body.inventory && typeof body.inventory === 'object' ? body.inventory : (prev.inventory || null),
      updatedAt: Date.now(),
    };

    await store.setUser(rec.key, rec);
    await upsertDirectory(store, rec);
    return { status: 200, data: { ok: true, user: sanitizeUser(rec) } };
  }

  // 7. Change Password
  if (act === 'changePassword') {
    const oldPwd = String(body.oldPassword || '');
    const newPwd = String(body.newPassword || '');
    if (!verifyPassword(oldPwd, rec.passwordHash)) {
      return { status: 400, data: { ok: false, error: '原密码不正确' } };
    }
    const pErr = validatePassword(newPwd);
    if (pErr) return { status: 400, data: { ok: false, error: pErr } };
    rec.passwordHash = hashPassword(newPwd);
    await store.setUser(rec.key, rec);
    const token = signToken({ uid: rec.uid, key: rec.key, username: rec.username });
    return { status: 200, data: { ok: true, token, user: sanitizeUser(rec) } };
  }

  // 8. Delete Account
  if (act === 'deleteAccount') {
    const pwd = String(body.password || '');
    if (!verifyPassword(pwd, rec.passwordHash)) {
      return { status: 400, data: { ok: false, error: '密码验证失败，无法注销账号' } };
    }
    await store.deleteUser(rec.key);
    await removeFromDirectory(store, rec.key);
    return { status: 200, data: { ok: true, deleted: true } };
  }

  return { status: 400, data: { ok: false, error: `未知的账号操作: ${act}` } };
}
