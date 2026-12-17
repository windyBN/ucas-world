import crypto from 'crypto';

function getAuthSecret() {
  return (
    process.env.UCAS_AUTH_SECRET ||
    crypto.createHash('sha256').update(process.env.VERCEL_PROJECT_ID || 'ucas-local-dev-token-key').digest('hex')
  );
}

function getRootAdminEnv() {
  return {
    user: (process.env.UCAS_SUPERADMIN_USER || '').trim(),
    pass: (process.env.UCAS_SUPERADMIN_PASSWORD || '').trim(),
  };
}

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_DIRECTORY_SIZE = 200;
const MAX_GLOBAL_ITEMS = 80;

export const VALID_ROLES = ['student', 'admin', 'superadmin'];

export function getRolePermissions(role = 'guest') {
  const r = VALID_ROLES.includes(role) ? role : 'guest';
  return {
    role: r,
    canUseBackpack: true,
    canForgeAll: r === 'superadmin',
    canForgeConsumable: r === 'superadmin' || r === 'admin',
    canRestockAll: r === 'superadmin',
    canRestockConsumable: r === 'superadmin' || r === 'admin',
    canGrantAll: r === 'superadmin',
    canGrantConsumable: r === 'superadmin' || r === 'admin',
    canManageRoles: r === 'superadmin',
    canManageUsers: r === 'superadmin' || r === 'admin',
    canDeleteUsers: r === 'superadmin',
    canDeleteGlobalItems: r === 'superadmin',
  };
}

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
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(body).digest('base64url');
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
  const role = VALID_ROLES.includes(rec.role) ? rec.role : 'student';
  return {
    uid: rec.uid,
    username: rec.username,
    displayName: rec.displayName || rec.username,
    institute: rec.institute || '计算机科学与技术学院',
    studentId: rec.studentId || '',
    bio: rec.bio || '博学笃志，格物明德 · 雁栖湖漫游中',
    role,
    banned: Boolean(rec.banned),
    permissions: getRolePermissions(role),
    createdAt: rec.createdAt,
    lastLoginAt: rec.lastLoginAt,
    loginCount: rec.loginCount || 1,
    avatarProfile: rec.avatarProfile || null,
    saveData: rec.saveData || {
      stamps: [],
      cats: {},
      favoriteVehicle: null,
      stats: { hitsDealt: 0, hitsTaken: 0, koCount: 0, ridesCount: 0 },
      inventory: null,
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
    role: VALID_ROLES.includes(rec.role) ? rec.role : 'student',
    banned: Boolean(rec.banned),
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
 * Auto-bootstrap Super Administrator ONLY when configured via private server env vars
 * (UCAS_SUPERADMIN_USER + UCAS_SUPERADMIN_PASSWORD). Never hardcodes credentials in repo!
 */
async function ensureSeededSuperAdmin(store) {
  const { user, pass } = getRootAdminEnv();
  if (!user || !pass) return null;
  const key = normalizeUsername(user);
  const envPassSig = crypto.createHash('sha256').update(pass).digest('hex').slice(0, 16);
  const existing = await store.getUser(key);
  if (existing) {
    let dirty = false;
    if (existing.role !== 'superadmin') {
      existing.role = 'superadmin';
      dirty = true;
    }
    if (existing.envPassSig !== envPassSig) {
      existing.passwordHash = hashPassword(pass);
      existing.envPassSig = envPassSig;
      dirty = true;
    }
    if (dirty) {
      await store.setUser(key, existing);
      await upsertDirectory(store, existing);
    }
    return existing;
  }
  const now = Date.now();
  const rec = {
    uid: 'UCAS-ROOT01',
    username: user,
    key,
    passwordHash: hashPassword(pass),
    envPassSig,
    displayName: '雁栖超级管理员',
    institute: '中国科学院大学总部',
    studentId: 'ADMIN-001',
    bio: '果壳大世界超级管理员 · 全道具装备管理与系统维护',
    role: 'superadmin',
    banned: false,
    createdAt: now,
    lastLoginAt: now,
    loginCount: 1,
    avatarProfile: null,
    saveData: {
      stamps: [],
      cats: {},
      favoriteVehicle: 'rolls',
      stats: { hitsDealt: 0, hitsTaken: 0, koCount: 0, ridesCount: 0 },
      inventory: null,
      updatedAt: now,
    },
  };
  await store.setUser(key, rec);
  await upsertDirectory(store, rec);
  return rec;
}

function filterInventoryByRole(inv, role) {
  if (!inv || typeof inv !== 'object') return null;
  const perms = getRolePermissions(role);
  const safeCustom = Array.isArray(inv.customItems)
    ? inv.customItems.filter((item) => {
        if (!item || typeof item !== 'object') return false;
        if (perms.canForgeAll) return true;
        if (perms.canForgeConsumable && item.category === 'consumable') return true;
        return false;
      })
    : [];
  return {
    bag: inv.bag && typeof inv.bag === 'object' ? inv.bag : {},
    equipment: inv.equipment && typeof inv.equipment === 'object' ? inv.equipment : {},
    customItems: safeCustom,
  };
}

/**
 * Unified Account Management & RBAC Action Dispatcher
 * Used identically by both Vercel Serverless (/api/auth) and Local LAN Server (server.js).
 */
export async function handleAuthAction({ method, action, body = {}, authHeader = '', store }) {
  await ensureSeededSuperAdmin(store);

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

  // 1b. Public Global Custom Items published by Superadmin / Admin
  if (act === 'getGlobalItems') {
    const items = (await store.getGlobalItems?.()) || [];
    return { status: 200, data: { ok: true, count: items.length, items } };
  }

  // 2. Register New Account (always starts as 'student')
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
      inventory: filterInventoryByRole(body.saveData?.inventory, 'student'),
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
      banned: false,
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
    if (rec.banned) {
      return { status: 403, data: { ok: false, error: '该账号已被管理员停用/封禁，请联系校园管理员解封' } };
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
  if (rec.banned) {
    return { status: 403, data: { ok: false, error: '该账号已被管理员封禁' } };
  }

  const perms = getRolePermissions(rec.role);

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

  // 6. Save Cloud Game Progress (enforces role limits on customItems!)
  if (act === 'saveProgress') {
    if (body.avatarProfile && typeof body.avatarProfile === 'object') {
      rec.avatarProfile = { ...body.avatarProfile };
      if (body.avatarProfile.name) rec.displayName = String(body.avatarProfile.name).trim().slice(0, 14);
      if (body.avatarProfile.institute) rec.institute = String(body.avatarProfile.institute).trim().slice(0, 40);
    }
    const prev = rec.saveData || {};
    const nextStats = body.stats && typeof body.stats === 'object' ? body.stats : prev.stats || {};
    const incomingInv = body.inventory && typeof body.inventory === 'object' ? filterInventoryByRole(body.inventory, rec.role) : null;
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
      inventory: incomingInv || prev.inventory || null,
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

  // 8. Delete Own Account (superadmin cannot delete default root superadmin to avoid lockout)
  if (act === 'deleteAccount') {
    const { user: rootUser } = getRootAdminEnv();
    const rootKey = rootUser ? normalizeUsername(rootUser) : '';
    if ((rootKey && rec.key === rootKey) || rec.uid === 'UCAS-ROOT01') {
      return { status: 403, data: { ok: false, error: '默认超级管理员账号不可注销，请通过密码安全页修改密码' } };
    }
    const pwd = String(body.password || '');
    if (!verifyPassword(pwd, rec.passwordHash)) {
      return { status: 400, data: { ok: false, error: '密码验证失败，无法注销账号' } };
    }
    await store.deleteUser(rec.key);
    await removeFromDirectory(store, rec.key);
    return { status: 200, data: { ok: true, deleted: true } };
  }

  // ==================== ADMIN & SUPERADMIN MANAGEMENT ACTIONS ====================

  // 9. List All Users for Admin Panel (admin & superadmin)
  if (act === 'adminListUsers') {
    if (!perms.canManageUsers) {
      return { status: 403, data: { ok: false, error: '权限不足：仅管理员可访问账号管理台' } };
    }
    const dir = (await store.getDirectory()) || [];
    const detailed = [];
    for (const entry of dir) {
      const u = await store.getUser(normalizeUsername(entry.username));
      if (u) {
        detailed.push({
          uid: u.uid,
          username: u.username,
          displayName: u.displayName || u.username,
          institute: u.institute || '',
          studentId: u.studentId || '',
          role: VALID_ROLES.includes(u.role) ? u.role : 'student',
          banned: Boolean(u.banned),
          loginCount: u.loginCount || 1,
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt,
          stamps: Array.isArray(u.saveData?.stamps) ? u.saveData.stamps.length : 0,
        });
      }
    }
    return { status: 200, data: { ok: true, users: detailed } };
  }

  // 10. Promote / Demote User Role (SUPERADMIN ONLY)
  if (act === 'adminSetRole') {
    if (!perms.canManageRoles) {
      return { status: 403, data: { ok: false, error: '权限不足：仅超级管理员可任免管理员角色' } };
    }
    const targetKey = normalizeUsername(body.targetUsername);
    const nextRole = String(body.role || '').trim();
    if (!VALID_ROLES.includes(nextRole)) {
      return { status: 400, data: { ok: false, error: '无效的角色类型（需为 student / admin / superadmin）' } };
    }
    const { user: rootUser } = getRootAdminEnv();
    const rootKey = rootUser ? normalizeUsername(rootUser) : '';
    const target = await store.getUser(targetKey);
    if (!target) {
      return { status: 404, data: { ok: false, error: '目标用户不存在' } };
    }
    if (((rootKey && targetKey === rootKey) || target.uid === 'UCAS-ROOT01') && nextRole !== 'superadmin') {
      return { status: 400, data: { ok: false, error: '不能降级默认系统超级管理员' } };
    }
    if (targetKey === rec.key && nextRole !== 'superadmin') {
      return { status: 400, data: { ok: false, error: '不能将自己降级，请由其他超级管理员操作' } };
    }
    target.role = nextRole;
    await store.setUser(targetKey, target);
    await upsertDirectory(store, target);
    return { status: 200, data: { ok: true, user: sanitizeUser(target) } };
  }

  // 11. Ban / Unban User (admin -> student only; superadmin -> student or admin)
  if (act === 'adminSetBanned') {
    if (!perms.canManageUsers) {
      return { status: 403, data: { ok: false, error: '权限不足：仅管理员可执行封禁/解封操作' } };
    }
    const targetKey = normalizeUsername(body.targetUsername);
    const banned = Boolean(body.banned);
    const { user: rootUser } = getRootAdminEnv();
    const rootKey = rootUser ? normalizeUsername(rootUser) : '';
    if (targetKey === rec.key || (rootKey && targetKey === rootKey)) {
      return { status: 400, data: { ok: false, error: '不能封禁自己或系统超级管理员' } };
    }
    const target = await store.getUser(targetKey);
    if (!target) {
      return { status: 404, data: { ok: false, error: '目标用户不存在' } };
    }
    if (target.uid === 'UCAS-ROOT01') {
      return { status: 400, data: { ok: false, error: '不能封禁系统超级管理员' } };
    }
    const targetRole = target.role || 'student';
    if (rec.role === 'admin' && targetRole !== 'student') {
      return { status: 403, data: { ok: false, error: '普通管理员仅可封禁/解封普通学生账号' } };
    }
    target.banned = banned;
    await store.setUser(targetKey, target);
    await upsertDirectory(store, target);
    return { status: 200, data: { ok: true, user: sanitizeUser(target) } };
  }

  // 12. Grant Item / Equipment to Any Account (superadmin -> ALL items; admin -> consumables only)
  if (act === 'adminGrantItem') {
    if (!perms.canGrantConsumable) {
      return { status: 403, data: { ok: false, error: '权限不足：普通账号无法发放道具或装备' } };
    }
    const targetKey = normalizeUsername(body.targetUsername);
    const itemId = String(body.itemId || '').trim();
    const itemCategory = String(body.itemCategory || 'consumable').trim();
    const qty = Math.max(1, Math.min(99, Math.floor(Number(body.qty) || 1)));
    if (!targetKey || !itemId) {
      return { status: 400, data: { ok: false, error: '请指定目标用户名和物品 ID' } };
    }
    if (!perms.canGrantAll && itemCategory !== 'consumable') {
      return { status: 403, data: { ok: false, error: '权限不足：普通管理员仅可发放校园消耗品道具，武器/皮肤/装备仅超级管理员可发放' } };
    }
    const target = await store.getUser(targetKey);
    if (!target) {
      return { status: 404, data: { ok: false, error: '目标用户不存在' } };
    }
    if (!target.saveData) target.saveData = {};
    if (!target.saveData.inventory) {
      target.saveData.inventory = { bag: {}, equipment: {}, customItems: [] };
    }
    if (!target.saveData.inventory.bag) target.saveData.inventory.bag = {};
    const prevQty = Number(target.saveData.inventory.bag[itemId] || 0);
    target.saveData.inventory.bag[itemId] = itemCategory === 'consumable' ? prevQty + qty : Math.max(1, prevQty);
    target.saveData.updatedAt = Date.now();
    await store.setUser(targetKey, target);
    return {
      status: 200,
      data: { ok: true, targetUsername: target.username, itemId, qty: target.saveData.inventory.bag[itemId] },
    };
  }

  // 13. Delete User Account (SUPERADMIN ONLY)
  if (act === 'adminDeleteUser') {
    if (!perms.canDeleteUsers) {
      return { status: 403, data: { ok: false, error: '权限不足：仅超级管理员可删除账号' } };
    }
    const targetKey = normalizeUsername(body.targetUsername);
    const { user: rootUser } = getRootAdminEnv();
    const rootKey = rootUser ? normalizeUsername(rootUser) : '';
    if (targetKey === rec.key || (rootKey && targetKey === rootKey)) {
      return { status: 400, data: { ok: false, error: '不能删除自己或系统超级管理员账号' } };
    }
    const target = await store.getUser(targetKey);
    if (!target) {
      return { status: 404, data: { ok: false, error: '目标用户不存在' } };
    }
    if (target.uid === 'UCAS-ROOT01') {
      return { status: 400, data: { ok: false, error: '不能删除系统超级管理员账号' } };
    }
    await store.deleteUser(targetKey);
    await removeFromDirectory(store, targetKey);
    return { status: 200, data: { ok: true, deletedUsername: target.username } };
  }

  // 14. Publish Custom Item to Global Server Catalog (superadmin -> ALL; admin -> consumables only)
  if (act === 'publishGlobalItem') {
    const item = body.item;
    if (!item || typeof item !== 'object' || !item.id || !item.name) {
      return { status: 400, data: { ok: false, error: '无效的物品配置' } };
    }
    const isConsumable = item.category === 'consumable';
    if (!perms.canForgeAll && !(perms.canForgeConsumable && isConsumable)) {
      return {
        status: 403,
        data: {
          ok: false,
          error: isConsumable
            ? '权限不足：仅管理员可自定义消耗品道具'
            : '权限不足：仅超级管理员可自定义武器、皮肤、头饰与背饰装备',
        },
      };
    }
    const list = (await store.getGlobalItems?.()) || [];
    const entry = {
      ...item,
      isCustom: true,
      isGlobal: true,
      createdBy: rec.username,
      createdAt: Date.now(),
    };
    const filtered = list.filter((x) => x.id !== entry.id);
    filtered.unshift(entry);
    await store.setGlobalItems?.(filtered.slice(0, MAX_GLOBAL_ITEMS));
    return { status: 200, data: { ok: true, item: entry, count: filtered.length } };
  }

  // 15. Delete Global Custom Item (SUPERADMIN ONLY)
  if (act === 'deleteGlobalItem') {
    if (!perms.canDeleteGlobalItems) {
      return { status: 403, data: { ok: false, error: '权限不足：仅超级管理员可删除全服自定义物品' } };
    }
    const itemId = String(body.itemId || '').trim();
    const list = (await store.getGlobalItems?.()) || [];
    const filtered = list.filter((x) => x.id !== itemId);
    await store.setGlobalItems?.(filtered);
    return { status: 200, data: { ok: true, deletedId: itemId, count: filtered.length } };
  }

  return { status: 400, data: { ok: false, error: `未知的账号操作: ${act}` } };
}
