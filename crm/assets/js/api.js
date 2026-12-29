/* The only file that talks to the server: sign-in (Supabase Auth) and the crm_* database functions.
   Every right is checked by the database on every call; this file only carries the session. */
(function () {
  "use strict";
  const AMH = window.AMH, C = AMH.config, KEY = "amh-crm-session";
  class ApiError extends Error { constructor(code, detail) { super(code); this.code = code; this.detail = detail; } }

  /* Session: kept for this tab only, or on this device when the person asks for it -------------------------- */
  const stores = () => { try { return [sessionStorage, localStorage]; } catch (e) { return []; } };
  let memory = null;
  function read() { for (const s of stores()) { try { const v = JSON.parse(s.getItem(KEY)); if (v && v.refresh) return v; } catch (e) { /* unreadable: ignored */ } } return memory; }
  function write(v) {
    memory = v;
    const [tab, device] = stores(); if (!tab) return;
    try { tab.removeItem(KEY); device.removeItem(KEY); if (v) (v.keep ? device : tab).setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage blocked: memory only */ }
  }
  const pack = (r, keep) => ({ access: r.access_token, refresh: r.refresh_token, until: Date.now() + (r.expires_in || 3600) * 1000, keep: !!keep, email: r.user && r.user.email });

  async function http(path, opts) {
    opts = opts || {};
    const headers = { apikey: C.key, "Content-Type": "application/json" };
    if (opts.token) headers.Authorization = "Bearer " + opts.token;
    let res;
    try { res = await fetch(C.url + path, { method: opts.method || "POST", headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body), signal: AbortSignal.timeout(20000), cache: "no-store" }); }
    catch (e) { throw new ApiError("NETWORK"); }
    const text = await res.text(); let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    return { ok: res.ok, status: res.status, data };
  }

  let refreshing = null;
  async function refresh() {
    const run = async () => {
      const s = read(); if (!s) throw new ApiError("SIGNED_OUT");
      if (s.until - Date.now() > 60000) return s.access;                      // another tab has just renewed it
      const r = await http("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: s.refresh } });
      if (!r.ok) { if (r.status >= 500 || r.status === 429) throw new ApiError("NETWORK"); write(null); throw new ApiError("SIGNED_OUT"); }
      const n = pack(r.data, s.keep); n.email = n.email || s.email; write(n); return n.access;
    };
    refreshing = refreshing || (navigator.locks ? navigator.locks.request("amh-crm-refresh", run) : run()).finally(() => { refreshing = null; });
    return refreshing;
  }
  async function token() { const s = read(); if (!s) throw new ApiError("SIGNED_OUT"); return s.until - Date.now() > 60000 ? s.access : refresh(); }

  /** Calls one database function. Throws ApiError with a short code; the screens translate it (texts.js). */
  async function rpc(name, args) {
    const r = await http("/rest/v1/rpc/" + name, { body: args || {}, token: await token() });
    if (r.ok) return r.data;
    const m = String((r.data && r.data.message) || ""), code = (m.match(/^[A-Z][A-Z_]{2,}/) || [])[0];
    if (r.status === 401) { write(null); AMH.onSignedOut && AMH.onSignedOut("EXPIRED"); throw new ApiError("SIGNED_OUT"); }
    if (code === "NOT_ALLOWED") { AMH.onSignedOut && AMH.onSignedOut("NO_ACCESS"); throw new ApiError("NOT_ALLOWED"); }
    if (code) throw new ApiError(code, m.slice(code.length).trim());
    if (/inventory_check/.test(m)) throw new ApiError("STOCK_BELOW_RESERVED");
    throw new ApiError("SERVER");
  }

  async function signIn(email, password, keep) {
    const r = await http("/auth/v1/token?grant_type=password", { body: { email, password } });
    if (!r.ok) throw new ApiError(r.status === 429 ? "TOO_MANY" : r.status >= 500 ? "SERVER" : "BAD_LOGIN");
    write(pack(r.data, keep));
    try { await rpc("crm_signed_in"); } catch (e) { if (e.code === "NOT_ALLOWED") write(null); throw e; }
  }
  async function signOut(everywhere) {
    const s = read(); write(null);
    if (s) { try { await http("/auth/v1/logout?scope=" + (everywhere ? "global" : "local"), { token: s.access }); } catch (e) { /* the local session is gone anyway */ } }
  }
  async function changePassword(current, next) {
    const s = read(); if (!s) throw new ApiError("SIGNED_OUT");
    const check = await http("/auth/v1/token?grant_type=password", { body: { email: s.email, password: current } });
    if (!check.ok) throw new ApiError(check.status === 429 ? "TOO_MANY" : "BAD_CURRENT");
    write(pack(check.data, s.keep));
    const r = await http("/auth/v1/user", { method: "PUT", token: check.data.access_token, body: { password: next } });
    if (!r.ok) throw new ApiError(r.data && /weak|same/.test(r.data.error_code || "") ? "WEAK_PASSWORD" : "SERVER");
    await http("/auth/v1/logout?scope=others", { token: check.data.access_token }).catch(() => {});
  }
  async function invite(body) {
    const r = await http("/functions/v1/crm-invite", { body, token: C.key.startsWith("sb_") ? undefined : C.key });
    if (!r.data || !r.data.ok) throw new ApiError((r.data && r.data.reason) || "SERVER");
    return r.data;
  }
  AMH.api = { rpc, signIn, signOut, changePassword, invite, ApiError, session: read };
})();
