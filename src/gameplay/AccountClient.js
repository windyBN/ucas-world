const TOKEN_STORAGE_KEY = 'ucas_world_auth_token_v1';
const USER_CACHE_KEY = 'ucas_world_auth_user_v1';

export class AccountClient {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.token = this._readStorage(TOKEN_STORAGE_KEY) || '';
    this.user = this._readJsonStorage(USER_CACHE_KEY) || null;
    this.lastSyncAt = 0;
    this._saveDebounceTimer = null;
  }

  _readStorage(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  }

  _readJsonStorage(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  _persistSession(token, user) {
    this.token = token || '';
    this.user = user || null;
    try {
      if (this.token) localStorage.setItem(TOKEN_STORAGE_KEY, this.token);
      else localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (this.user) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(this.user));
      else localStorage.removeItem(USER_CACHE_KEY);
    } catch {
      // ignore storage errors
    }
    this.callbacks.onAuthChange?.(this.user);
  }

  isLoggedIn() {
    return Boolean(this.token && this.user);
  }

  getRole() {
    if (!this.isLoggedIn()) return 'guest';
    return this.user?.role || 'student';
  }

  isSuperAdmin() {
    return this.getRole() === 'superadmin';
  }

  isAdmin() {
    const r = this.getRole();
    return r === 'superadmin' || r === 'admin';
  }

  getPermissions() {
    const r = this.getRole();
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

  async _request(payload, method = 'POST') {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    const url = method === 'GET' ? `/api/auth?action=${encodeURIComponent(payload.action || 'me')}` : '/api/auth';
    const opts = {
      method,
      headers,
      cache: 'no-store',
    };
    if (method !== 'GET') opts.body = JSON.stringify(payload);
    const res = await fetch(url, opts);
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = { ok: false, error: `服务器响应异常 (${res.status})` };
    }
    if (!res.ok || !data.ok) {
      const err = new Error(data.error || `请求失败 (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async restoreSession() {
    if (!this.token) {
      this.callbacks.onAuthChange?.(null);
      return null;
    }
    try {
      const res = await this._request({ action: 'me' }, 'GET');
      this._persistSession(this.token, res.user);
      return res.user;
    } catch (err) {
      if (err.status === 401) {
        this._persistSession('', null);
      } else {
        // Offline / transient error: keep cached user display gracefully
        this.callbacks.onAuthChange?.(this.user);
      }
      return this.user;
    }
  }

  async register({ username, password, displayName, institute, studentId, bio, avatarProfile, saveData }) {
    const res = await this._request({
      action: 'register',
      username,
      password,
      displayName,
      institute,
      studentId,
      bio,
      avatarProfile,
      saveData,
    });
    this._persistSession(res.token, res.user);
    return res.user;
  }

  async login({ username, password }) {
    const res = await this._request({
      action: 'login',
      username,
      password,
    });
    this._persistSession(res.token, res.user);
    return res.user;
  }

  logout() {
    clearTimeout(this._saveDebounceTimer);
    this._persistSession('', null);
  }

  async updateProfile({ displayName, institute, studentId, bio, avatarProfile }) {
    const res = await this._request({
      action: 'updateProfile',
      displayName,
      institute,
      studentId,
      bio,
      avatarProfile,
    });
    this._persistSession(this.token, res.user);
    return res.user;
  }

  async changePassword({ oldPassword, newPassword }) {
    const res = await this._request({
      action: 'changePassword',
      oldPassword,
      newPassword,
    });
    if (res.token) {
      this._persistSession(res.token, res.user || this.user);
    }
    return true;
  }

  async deleteAccount({ password }) {
    await this._request({
      action: 'deleteAccount',
      password,
    });
    this.logout();
    return true;
  }

  async saveProgress(payload) {
    if (!this.isLoggedIn()) return null;
    try {
      const res = await this._request({
        action: 'saveProgress',
        ...payload,
      });
      this.lastSyncAt = Date.now();
      this._persistSession(this.token, res.user);
      return res.user;
    } catch {
      return null;
    }
  }

  scheduleSave(getPayloadFn, delayMs = 2500) {
    if (!this.isLoggedIn()) return;
    clearTimeout(this._saveDebounceTimer);
    this._saveDebounceTimer = setTimeout(() => {
      const payload = typeof getPayloadFn === 'function' ? getPayloadFn() : getPayloadFn;
      if (payload) this.saveProgress(payload);
    }, delayMs);
  }

  async fetchDirectory() {
    const res = await this._request({ action: 'directory' }, 'GET');
    return res.users || [];
  }

  async fetchGlobalItems() {
    try {
      const res = await this._request({ action: 'getGlobalItems' }, 'GET');
      return res.items || [];
    } catch {
      return [];
    }
  }

  async publishGlobalItem(item) {
    const res = await this._request({ action: 'publishGlobalItem', item });
    return res.item;
  }

  async deleteGlobalItem(itemId) {
    return this._request({ action: 'deleteGlobalItem', itemId });
  }

  async adminListUsers() {
    const res = await this._request({ action: 'adminListUsers' });
    return res.users || [];
  }

  async adminSetRole(targetUsername, role) {
    const res = await this._request({ action: 'adminSetRole', targetUsername, role });
    return res.user;
  }

  async adminSetBanned(targetUsername, banned) {
    const res = await this._request({ action: 'adminSetBanned', targetUsername, banned });
    return res.user;
  }

  async adminGrantItem(targetUsername, itemId, itemCategory, qty = 1) {
    return this._request({ action: 'adminGrantItem', targetUsername, itemId, itemCategory, qty });
  }

  async adminDeleteUser(targetUsername) {
    return this._request({ action: 'adminDeleteUser', targetUsername });
  }
}
