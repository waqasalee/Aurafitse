/* Real Database Auth + localStorage sync */
const Auth = {
  ADMIN: { name: "Admin", email: "admin@aurafit.com", password: "Admin@123", admin: true },
  users() { return Store.get("af_users", []); },
  current() { return Store.get("af_session", null); },
  token() { return Store.get("af_token", ""); },
  isAdmin() { const s = this.current(); return !!(s && s.admin); },
  base() { return typeof API_BASE !== 'undefined' ? API_BASE : '/api'; },

  async register(name, email, password) {
    email = email.trim().toLowerCase();
    try {
      const res = await fetch(this.base() + '/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: data.error || 'Registration failed. Please try again.' };
      if (!data.token || !data.user) return { ok: false, error: 'The server did not create a secure login session. Please try again.' };
      Store.set('af_token', data.token);
      Store.set('af_session', { name: data.user.name, email: data.user.email, admin: data.user.role === 'admin' });
      return { ok: true, user: data.user };
    } catch (e) {
      return { ok: false, error: 'Unable to connect to AuraFit. Please check your internet connection and try again.' };
    }
  },

  async login(email, password) {
    email = email.trim().toLowerCase();
    try {
      const res = await fetch(this.base() + '/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: data.error || 'Email or password is incorrect.' };
      if (!data.token || !data.user) return { ok: false, error: 'The server did not create a secure login session. Please try again.' };
      const isAdmin = data.user.role === 'admin' || data.user.email === this.ADMIN.email;
      Store.set('af_token', data.token);
      Store.set('af_session', { name: data.user.name, email: data.user.email, admin: isAdmin });
      return { ok: true, admin: isAdmin };
    } catch (e) {
      return { ok: false, error: 'Unable to connect to AuraFit. Please check your internet connection and try again.' };
    }
  },

  logout() {
    Store.remove("af_session");
    Store.remove("af_token");
  }
};
