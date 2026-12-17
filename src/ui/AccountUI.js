import { UCAS_INSTITUTES } from '../avatar/AvatarConfig.js';
import { getAllItems } from '../items/ItemRegistry.js';

const ROLE_BADGE = {
  superadmin: { label: '👑 超级管理员', cls: 'role-superadmin', icon: '👑' },
  admin: { label: '🛡️ 普通管理员', cls: 'role-admin', icon: '🛡️' },
  student: { label: '🎓 普通账号', cls: 'role-student', icon: '🎓' },
};

function renderRoleBadge(role) {
  const meta = ROLE_BADGE[role] || ROLE_BADGE.student;
  return `<span class="acc-role-badge ${meta.cls}">${meta.label}</span>`;
}

function formatTime(ts) {
  if (!ts) return '-';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export class AccountUI {
  constructor(accountClient, handlers = {}) {
    this.client = accountClient;
    this.handlers = handlers;

    this.modalEl = document.getElementById('account-modal');
    this.statusMsgEl = document.getElementById('acc-feedback');
    this.guestViewEl = document.getElementById('acc-guest-view');
    this.memberViewEl = document.getElementById('acc-member-view');

    this.creatorBarEl = document.getElementById('creator-account-bar');
    this.hudAccountBtn = document.getElementById('btn-account');
    this.hudAccountBadge = document.getElementById('hud-account-badge');

    this.activeGuestTab = 'login';
    this.activeMemberTab = 'profile';

    this._populateInstitutes();
    this._bindEvents();
    this.renderStatusBars();
  }

  _populateInstitutes() {
    const selects = [document.getElementById('acc-reg-institute'), document.getElementById('acc-edit-institute')];
    for (const sel of selects) {
      if (!sel) continue;
      sel.innerHTML = '';
      UCAS_INSTITUTES.forEach((inst) => {
        const opt = document.createElement('option');
        opt.value = inst;
        opt.textContent = inst;
        sel.appendChild(opt);
      });
    }
  }

  _setFeedback(msg, isError = false) {
    if (!this.statusMsgEl) return;
    if (!msg) {
      this.statusMsgEl.classList.add('hidden');
      this.statusMsgEl.textContent = '';
      return;
    }
    this.statusMsgEl.textContent = msg;
    this.statusMsgEl.classList.remove('hidden', 'error', 'success');
    this.statusMsgEl.classList.add(isError ? 'error' : 'success');
  }

  _bindEvents() {
    document.getElementById('btn-close-account')?.addEventListener('click', () => this.close());
    this.modalEl?.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    this.hudAccountBtn?.addEventListener('click', () => this.open());
    this.hudAccountBadge?.addEventListener('click', () => this.open());

    // Guest tabs (Login / Register / Directory)
    document.querySelectorAll('#acc-guest-tabs .map-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeGuestTab = btn.dataset.tab;
        this._setFeedback('');
        this._renderModal();
        if (this.activeGuestTab === 'directory') this._loadDirectory('acc-guest-dir-list');
      });
    });

    // Member tabs (Profile / Security / Directory / Admin Console)
    document.querySelectorAll('#acc-member-tabs .map-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeMemberTab = btn.dataset.tab;
        this._setFeedback('');
        this._renderModal();
        if (this.activeMemberTab === 'directory') this._loadDirectory('acc-member-dir-list');
        if (this.activeMemberTab === 'admin') this._loadAdminConsole();
      });
    });

    // Login submit
    document.getElementById('acc-panel-login')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('acc-login-username').value.trim();
      const password = document.getElementById('acc-login-password').value;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      this._setFeedback('');
      try {
        const user = await this.client.login({ username, password });
        document.getElementById('acc-login-password').value = '';
        this._setFeedback(`✅ 欢迎回到雁栖湖，${user.displayName}！已恢复你的云端账号档案。`);
        this.handlers.onLoginSuccess?.(user);
        this.renderStatusBars();
        this._renderModal();
      } catch (err) {
        this._setFeedback(`❌ ${err.message}`, true);
      } finally {
        btn.disabled = false;
      }
    });

    // Register submit
    document.getElementById('acc-panel-register')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('acc-reg-username').value.trim();
      const password = document.getElementById('acc-reg-password').value;
      const password2 = document.getElementById('acc-reg-password2').value;
      const displayName = document.getElementById('acc-reg-display').value.trim() || username;
      const institute = document.getElementById('acc-reg-institute').value;
      const studentId = document.getElementById('acc-reg-studentid').value.trim();

      if (password !== password2) {
        this._setFeedback('❌ 两次输入的密码不一致，请重新确认', true);
        return;
      }

      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      this._setFeedback('');
      try {
        const snapshot = this.handlers.getCurrentSnapshot?.() || {};
        const user = await this.client.register({
          username,
          password,
          displayName,
          institute,
          studentId,
          avatarProfile: snapshot.avatarProfile,
          saveData: snapshot.saveData,
        });
        document.getElementById('acc-reg-password').value = '';
        document.getElementById('acc-reg-password2').value = '';
        this._setFeedback(`🎉 注册成功！已创建果壳账号 @${user.username}（UID: ${user.uid}）`);
        this.handlers.onLoginSuccess?.(user);
        this.renderStatusBars();
        this._renderModal();
      } catch (err) {
        this._setFeedback(`❌ ${err.message}`, true);
      } finally {
        btn.disabled = false;
      }
    });

    // Update Profile submit
    document.getElementById('acc-profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const displayName = document.getElementById('acc-edit-display').value.trim();
      const institute = document.getElementById('acc-edit-institute').value;
      const studentId = document.getElementById('acc-edit-studentid').value.trim();
      const bio = document.getElementById('acc-edit-bio').value.trim();
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      this._setFeedback('');
      try {
        const snapshot = this.handlers.getCurrentSnapshot?.() || {};
        const user = await this.client.updateProfile({
          displayName,
          institute,
          studentId,
          bio,
          avatarProfile: snapshot.avatarProfile,
        });
        this._setFeedback('✅ 账号资料已保存并同步至云端！');
        this.handlers.onProfileUpdated?.(user);
        this.renderStatusBars();
        this._renderModal();
      } catch (err) {
        this._setFeedback(`❌ ${err.message}`, true);
      } finally {
        btn.disabled = false;
      }
    });

    // Manual Cloud Save button
    document.getElementById('btn-acc-sync-now')?.addEventListener('click', async () => {
      const btn = document.getElementById('btn-acc-sync-now');
      btn.disabled = true;
      try {
        const snapshot = this.handlers.getCurrentSnapshot?.() || {};
        const user = await this.client.saveProgress({
          avatarProfile: snapshot.avatarProfile,
          ...(snapshot.saveData || {}),
        });
        if (user) {
          this._setFeedback('☁️ 已立即将人物装扮、打卡护照、撸猫进度与战绩同步至云端！');
          this._renderModal();
        } else {
          this._setFeedback('❌ 云端同步失败，请稍后重试', true);
        }
      } finally {
        btn.disabled = false;
      }
    });

    // Change Password submit
    document.getElementById('acc-password-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const oldPassword = document.getElementById('acc-pwd-old').value;
      const newPassword = document.getElementById('acc-pwd-new').value;
      const newPassword2 = document.getElementById('acc-pwd-new2').value;
      if (newPassword !== newPassword2) {
        this._setFeedback('❌ 两次输入的新密码不一致', true);
        return;
      }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      this._setFeedback('');
      try {
        await this.client.changePassword({ oldPassword, newPassword });
        document.getElementById('acc-pwd-old').value = '';
        document.getElementById('acc-pwd-new').value = '';
        document.getElementById('acc-pwd-new2').value = '';
        this._setFeedback('🔒 密码修改成功！登录凭证已自动刷新。');
      } catch (err) {
        this._setFeedback(`❌ ${err.message}`, true);
      } finally {
        btn.disabled = false;
      }
    });

    // Logout button
    document.getElementById('btn-acc-logout')?.addEventListener('click', () => {
      this.client.logout();
      this.activeGuestTab = 'login';
      this._setFeedback('👋 已安全退出当前账号，当前切换为游客模式。');
      this.handlers.onLogout?.();
      this.renderStatusBars();
      this._renderModal();
    });

    // Delete account submit
    document.getElementById('acc-delete-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = document.getElementById('acc-del-password').value;
      if (!password) {
        this._setFeedback('❌ 请输入当前密码以确认注销账号', true);
        return;
      }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      this._setFeedback('');
      try {
        await this.client.deleteAccount({ password });
        document.getElementById('acc-del-password').value = '';
        this.activeGuestTab = 'register';
        this._setFeedback('🗑️ 账号已永久注销并清除云端记录。');
        this.handlers.onLogout?.();
        this.renderStatusBars();
        this._renderModal();
      } catch (err) {
        this._setFeedback(`❌ ${err.message}`, true);
      } finally {
        btn.disabled = false;
      }
    });

    // Refresh directory buttons
    document.getElementById('btn-refresh-dir-guest')?.addEventListener('click', () => {
      this._loadDirectory('acc-guest-dir-list');
    });
    document.getElementById('btn-refresh-dir-member')?.addEventListener('click', () => {
      this._loadDirectory('acc-member-dir-list');
    });

    // Admin Console: Refresh users & Grant item form
    document.getElementById('btn-refresh-admin-users')?.addEventListener('click', () => {
      this._loadAdminConsole();
    });
    document.getElementById('acc-grant-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const targetUsername = document.getElementById('acc-grant-user').value.trim();
      const itemId = document.getElementById('acc-grant-item').value;
      const qty = Math.max(1, Math.min(99, Number(document.getElementById('acc-grant-qty').value) || 1));
      const item = getAllItems().find((it) => it.id === itemId);
      if (!targetUsername || !item) return;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      this._setFeedback('');
      try {
        const res = await this.client.adminGrantItem(targetUsername, item.id, item.category, qty);
        this._setFeedback(`🎁 已向 @${res.targetUsername} 发放「${item.icon} ${item.name}」×${qty}（对方重新同步或下次登录即刻到账）！`);
        // If granting to self, immediately refresh local bag!
        if (targetUsername.toLowerCase() === this.client.user?.username?.toLowerCase()) {
          this.handlers.onSelfItemGranted?.(item.id, qty);
        }
      } catch (err) {
        this._setFeedback(`❌ ${err.message}`, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  isOpen() {
    return this.modalEl && !this.modalEl.classList.contains('hidden');
  }

  open(defaultTab = null) {
    if (!this.modalEl) return;
    if (defaultTab) {
      if (this.client.isLoggedIn()) this.activeMemberTab = defaultTab;
      else this.activeGuestTab = defaultTab;
    }
    this._setFeedback('');
    // Pre-fill register display name & institute from current avatar
    if (!this.client.isLoggedIn()) {
      const snap = this.handlers.getCurrentSnapshot?.();
      const regName = document.getElementById('acc-reg-display');
      const regInst = document.getElementById('acc-reg-institute');
      if (regName && !regName.value && snap?.avatarProfile?.name) {
        regName.value = snap.avatarProfile.name;
      }
      if (regInst && snap?.avatarProfile?.institute) {
        regInst.value = snap.avatarProfile.institute;
      }
    }
    this.modalEl.classList.remove('hidden');
    this._renderModal();
    if (this.client.isLoggedIn() && this.activeMemberTab === 'directory') {
      this._loadDirectory('acc-member-dir-list');
    } else if (this.client.isLoggedIn() && this.activeMemberTab === 'admin') {
      this._loadAdminConsole();
    } else if (!this.client.isLoggedIn() && this.activeGuestTab === 'directory') {
      this._loadDirectory('acc-guest-dir-list');
    }
  }

  close() {
    this.modalEl?.classList.add('hidden');
  }

  renderStatusBars() {
    const user = this.client.user;
    // Creator studio top bar
    if (this.creatorBarEl) {
      if (user) {
        this.creatorBarEl.innerHTML = `
          <div class="acc-bar-info">
            <span class="acc-status-dot online"></span>
            <div>
              <div class="acc-bar-title">${escapeHtml(user.displayName)} ${renderRoleBadge(user.role)} <span class="acc-bar-handle">@${escapeHtml(user.username)}</span></div>
              <div class="acc-bar-sub">UID: ${escapeHtml(user.uid)} · 云端档案已自动同步</div>
            </div>
          </div>
          <div class="acc-bar-actions">
            <button type="button" id="creator-btn-acc-manage" class="mini-btn">⚙️ 账号管理</button>
            <button type="button" id="creator-btn-acc-logout" class="mini-btn ghost">退出</button>
          </div>
        `;
        this.creatorBarEl.querySelector('#creator-btn-acc-manage')?.addEventListener('click', () => this.open('profile'));
        this.creatorBarEl.querySelector('#creator-btn-acc-logout')?.addEventListener('click', () => {
          this.client.logout();
          this.handlers.onLogout?.();
          this.renderStatusBars();
        });
      } else {
        this.creatorBarEl.innerHTML = `
          <div class="acc-bar-info">
            <span class="acc-status-dot"></span>
            <div>
              <div class="acc-bar-title">游客模式 <span class="acc-bar-handle">（进度仅存本机）</span></div>
              <div class="acc-bar-sub">登录或注册果壳账号，跨设备同步形象、打卡护照与猫谱</div>
            </div>
          </div>
          <div class="acc-bar-actions">
            <button type="button" id="creator-btn-acc-login" class="mini-btn accent">🔐 登录 / 注册</button>
          </div>
        `;
        this.creatorBarEl.querySelector('#creator-btn-acc-login')?.addEventListener('click', () => this.open('login'));
      }
    }

    // HUD top-left account pill & quick action button
    if (this.hudAccountBadge) {
      if (user) {
        const meta = ROLE_BADGE[user.role] || ROLE_BADGE.student;
        this.hudAccountBadge.textContent = `${meta.icon} ${user.displayName}`;
        this.hudAccountBadge.classList.add('logged-in');
        this.hudAccountBadge.classList.toggle('is-superadmin', user.role === 'superadmin');
        this.hudAccountBadge.classList.toggle('is-admin', user.role === 'admin');
        this.hudAccountBadge.title = `已登录 @${user.username} · ${meta.label}（点击打开账号管理）`;
      } else {
        this.hudAccountBadge.textContent = '🔐 游客 · 登录';
        this.hudAccountBadge.classList.remove('logged-in', 'is-superadmin', 'is-admin');
        this.hudAccountBadge.title = '点击登录或注册果壳账号';
      }
    }
    if (this.hudAccountBtn) {
      this.hudAccountBtn.classList.toggle('active', Boolean(user));
    }
  }

  _renderModal() {
    const user = this.client.user;
    if (user) {
      this.guestViewEl?.classList.add('hidden');
      this.memberViewEl?.classList.remove('hidden');

      const isSuper = user.role === 'superadmin';
      const isAdmin = isSuper || user.role === 'admin';
      const adminTabBtn = document.getElementById('acc-tab-admin');
      if (adminTabBtn) {
        adminTabBtn.classList.toggle('hidden', !isAdmin);
        adminTabBtn.textContent = isSuper ? '👑 超管控制台' : '🛡️ 管理员控制台';
      }
      if (this.activeMemberTab === 'admin' && !isAdmin) {
        this.activeMemberTab = 'profile';
      }

      document.querySelectorAll('#acc-member-tabs .map-tab').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === this.activeMemberTab);
      });
      document.getElementById('acc-panel-profile')?.classList.toggle('hidden', this.activeMemberTab !== 'profile');
      document.getElementById('acc-panel-security')?.classList.toggle('hidden', this.activeMemberTab !== 'security');
      document.getElementById('acc-panel-dir-member')?.classList.toggle('hidden', this.activeMemberTab !== 'directory');
      document.getElementById('acc-panel-admin')?.classList.toggle('hidden', this.activeMemberTab !== 'admin');

      // Populate profile card & form
      document.getElementById('acc-card-name').innerHTML = `${escapeHtml(user.displayName)} ${renderRoleBadge(user.role)}`;
      document.getElementById('acc-card-handle').textContent = `@${user.username} · ${user.uid}`;
      document.getElementById('acc-card-meta').textContent = `注册于 ${formatTime(user.createdAt)} · 累计登录 ${user.loginCount || 1} 次`;

      const snap = this.handlers.getCurrentSnapshot?.();
      const stampsCount = snap?.saveData?.stamps?.length ?? user.saveData?.stamps?.length ?? 0;
      const catsObj = snap?.saveData?.cats ?? user.saveData?.cats ?? {};
      const catsCount = Object.values(catsObj).filter((c) => c && (c.discovered || (c.affection || 0) > 0)).length;
      const stats = snap?.saveData?.stats ?? user.saveData?.stats ?? {};

      document.getElementById('acc-stat-stamps').textContent = `${stampsCount} / 14`;
      document.getElementById('acc-stat-cats').textContent = `${catsCount} / 10`;
      document.getElementById('acc-stat-hits').textContent = `${stats.hitsDealt || 0} 次`;
      document.getElementById('acc-stat-logins').textContent = `${user.loginCount || 1} 次`;

      document.getElementById('acc-edit-display').value = user.displayName || '';
      document.getElementById('acc-edit-institute').value = user.institute || UCAS_INSTITUTES[0];
      document.getElementById('acc-edit-studentid').value = user.studentId || '';
      document.getElementById('acc-edit-bio').value = user.bio || '';
    } else {
      this.guestViewEl?.classList.remove('hidden');
      this.memberViewEl?.classList.add('hidden');

      document.querySelectorAll('#acc-guest-tabs .map-tab').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === this.activeGuestTab);
      });
      document.getElementById('acc-panel-login')?.classList.toggle('hidden', this.activeGuestTab !== 'login');
      document.getElementById('acc-panel-register')?.classList.toggle('hidden', this.activeGuestTab !== 'register');
      document.getElementById('acc-panel-dir-guest')?.classList.toggle('hidden', this.activeGuestTab !== 'directory');
    }
  }

  async _loadDirectory(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '<div class="acc-dir-empty">正在拉取果壳注册校友名录...</div>';
    try {
      const users = await this.client.fetchDirectory();
      if (!users.length) {
        el.innerHTML = '<div class="acc-dir-empty">暂无已注册的果壳账号，快来成为第一位注册校友吧！</div>';
        return;
      }
      el.innerHTML = users
        .map(
          (u) => `
          <div class="acc-dir-row">
            <div>
              <div class="acc-dir-name">${escapeHtml(u.displayName)} ${renderRoleBadge(u.role)} <span class="acc-bar-handle">@${escapeHtml(u.username)}</span></div>
              <div class="acc-dir-meta">${escapeHtml(u.institute)} · 打卡 ${u.stamps || 0}/14 · 撸猫 ${u.cats || 0}/10</div>
              ${u.bio ? `<div class="acc-dir-bio">${escapeHtml(u.bio)}</div>` : ''}
            </div>
            <div class="acc-dir-right">
              <span class="acc-uid-pill">${escapeHtml(u.uid)}</span>
              <span class="acc-dir-time">${formatTime(u.createdAt).slice(0, 10)}</span>
            </div>
          </div>
        `
        )
        .join('');
    } catch (err) {
      el.innerHTML = `<div class="acc-dir-empty">加载名录失败：${escapeHtml(err.message)}</div>`;
    }
  }

  async _loadAdminConsole() {
    const user = this.client.user;
    if (!user || (user.role !== 'superadmin' && user.role !== 'admin')) return;
    const isSuper = user.role === 'superadmin';

    const bannerEl = document.getElementById('acc-admin-banner');
    if (bannerEl) {
      bannerEl.innerHTML = isSuper
        ? '👑 <strong>超级管理员全权限模式</strong>：可任免普通管理员/超管、封禁或删除账号、向任意玩家发放<strong>所有武器/皮肤/头饰/背饰/道具</strong>，并在背包「👑 超级工坊」自由自定义与全服发布新物品！'
        : '🛡️ <strong>普通管理员运营模式</strong>：可查看全体账号、封禁/解封违规普通账号、向同学发放<strong>校园消耗品道具</strong>，并在背包「🛡️ 活动工坊」自定义活动消耗品（角色任免与自定义装备仅超级管理员可用）。';
    }

    // Populate grant item select according to role
    const itemSel = document.getElementById('acc-grant-item');
    if (itemSel) {
      const items = getAllItems().filter((it) => isSuper || it.category === 'consumable');
      itemSel.innerHTML = items
        .map((it) => `<option value="${escapeHtml(it.id)}">${escapeHtml(it.icon)} ${escapeHtml(it.name)} [${it.category}]</option>`)
        .join('');
    }

    const listEl = document.getElementById('acc-admin-user-list');
    if (!listEl) return;
    listEl.innerHTML = '<div class="acc-dir-empty">正在加载全服注册账号列表...</div>';
    try {
      const users = await this.client.adminListUsers();
      if (!users.length) {
        listEl.innerHTML = '<div class="acc-dir-empty">暂无注册账号</div>';
        return;
      }
      listEl.innerHTML = '';
      for (const u of users) {
        const isSelf = u.username.toLowerCase() === user.username.toLowerCase();
        const isRoot = u.username.toLowerCase() === 'superadmin';
        const row = document.createElement('div');
        row.className = `acc-dir-row admin-user-row${u.banned ? ' banned' : ''}`;
        row.innerHTML = `
          <div style="min-width:0;flex:1;">
            <div class="acc-dir-name">
              ${escapeHtml(u.displayName)} ${renderRoleBadge(u.role)}
              ${u.banned ? '<span class="acc-role-badge role-banned">🚫 已封禁</span>' : ''}
              <span class="acc-bar-handle">@${escapeHtml(u.username)}</span>
            </div>
            <div class="acc-dir-meta">${escapeHtml(u.uid)} · ${escapeHtml(u.institute || 'UCAS')} · 打卡 ${u.stamps || 0}/14 · 登录 ${u.loginCount || 1}次</div>
          </div>
          <div class="admin-row-actions">
            <button type="button" class="mini-btn ghost btn-pick-grant" title="填入发放框">🎁 选为发放目标</button>
            ${
              isSuper && !isSelf && !isRoot
                ? `<select class="admin-role-select" title="调整账号权限">
                    <option value="student"${u.role === 'student' ? ' selected' : ''}>🎓 普通账号</option>
                    <option value="admin"${u.role === 'admin' ? ' selected' : ''}>🛡️ 普通管理员</option>
                    <option value="superadmin"${u.role === 'superadmin' ? ' selected' : ''}>👑 超级管理员</option>
                  </select>`
                : ''
            }
            ${
              !isSelf && !isRoot && (isSuper || u.role === 'student')
                ? `<button type="button" class="mini-btn ${u.banned ? 'accent' : 'ghost'} btn-toggle-ban">${u.banned ? '解封' : '封禁'}</button>`
                : ''
            }
            ${
              isSuper && !isSelf && !isRoot
                ? '<button type="button" class="mini-btn danger-btn btn-del-user" style="padding:5px 9px;font-size:11.5px;">删除</button>'
                : ''
            }
          </div>
        `;

        row.querySelector('.btn-pick-grant')?.addEventListener('click', () => {
          const inp = document.getElementById('acc-grant-user');
          if (inp) {
            inp.value = u.username;
            inp.focus();
          }
        });

        const roleSel = row.querySelector('.admin-role-select');
        roleSel?.addEventListener('change', async () => {
          try {
            await this.client.adminSetRole(u.username, roleSel.value);
            this._setFeedback(`✅ 已将 @${u.username} 权限调整为「${ROLE_BADGE[roleSel.value]?.label || roleSel.value}」！`);
            this._loadAdminConsole();
          } catch (err) {
            this._setFeedback(`❌ ${err.message}`, true);
            this._loadAdminConsole();
          }
        });

        row.querySelector('.btn-toggle-ban')?.addEventListener('click', async () => {
          try {
            await this.client.adminSetBanned(u.username, !u.banned);
            this._setFeedback(u.banned ? `✅ 已解封账号 @${u.username}` : `🚫 已封禁账号 @${u.username}`);
            this._loadAdminConsole();
          } catch (err) {
            this._setFeedback(`❌ ${err.message}`, true);
          }
        });

        row.querySelector('.btn-del-user')?.addEventListener('click', async () => {
          try {
            await this.client.adminDeleteUser(u.username);
            this._setFeedback(`🗑️ 已永久删除账号 @${u.username}`);
            this._loadAdminConsole();
          } catch (err) {
            this._setFeedback(`❌ ${err.message}`, true);
          }
        });

        listEl.appendChild(row);
      }
    } catch (err) {
      listEl.innerHTML = `<div class="acc-dir-empty">加载账号列表失败：${escapeHtml(err.message)}</div>`;
    }
  }
}
