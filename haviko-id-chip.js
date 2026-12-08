// HAVIKO ID oben rechts in Haviko-Weboberflächen (Business, Direkt). Gleiche Datei in haviko-dashboard und cloudflare-direkt.
// Der Restaurantzugang bleibt getrennt: Der Chip zeigt nur die persönliche HAVIKO ID, wenn sie in diesem Browser angemeldet ist.
// Einbinden: <span data-haviko-id data-from="business" data-connect="1"></span> und <script src="./haviko-id-chip.js" defer></script>
(function () {
  const SUPABASE_URL = "https://dlapwemckfhxklytbqkk.supabase.co";
  const KEY = "sb_publishable_VeeQLARNn-sULZ4snvp3HA_Hd78H5RN";
  const COOKIE = "haviko_id_session";
  const ID_URL = "https://id.haviko.de/";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (d, s = 17) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  const I = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    apps: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 7 9 6 9-6"/>'
  };
  function readCookie() {
    const hit = document.cookie.split(";").map((v) => v.trim()).find((v) => v.startsWith(COOKIE + "="));
    try { return hit ? JSON.parse(decodeURIComponent(hit.slice(COOKIE.length + 1))) : null; } catch { return null; }
  }
  function writeCookie(s) {
    const slim = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at, token_type: "bearer" };
    document.cookie = COOKIE + "=" + encodeURIComponent(JSON.stringify(slim)) + "; Max-Age=2592000; Path=/; Domain=.haviko.de; Secure; SameSite=Lax";
  }
  // Sitzungsdienst auf id.haviko.de (08.12.2026): erneuert serverseitig, Refresh-Token im HttpOnly-Cookie.
  // Einfache Anfrage (text/plain), also ohne CORS-Vorabfrage. null = nicht erreichbar, dann wie bisher selbst erneuern.
  async function sessionToken() {
    if (location.protocol !== "https:" || !location.hostname.endsWith(".haviko.de")) return null;
    try {
      const r = await fetch("https://id.haviko.de/session/token", { method: "POST", credentials: "include", headers: { "Content-Type": "text/plain" }, body: '{"kind":"id"}' });
      const v = await r.json().catch(() => null);
      return v ? { status: r.status, v: v } : null;
    } catch (e) { return null; }
  }
  async function profile() {
    let s = readCookie();
    if (!s || !(s.access_token || s.refresh_token)) return null;
    if (!s.expires_at || s.expires_at * 1000 - Date.now() < 60000) {
      const api = await sessionToken();
      if (api && api.status === 401) return null;
      if (api && api.status === 200 && api.v.access_token) s = { access_token: api.v.access_token, expires_at: api.v.expires_at };
    }
    if (s.refresh_token && (!s.expires_at || s.expires_at * 1000 - Date.now() < 60000)) {
      const r = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!r.ok) return null;
      s = await r.json();
      s.expires_at = Math.floor(Date.now() / 1000) + Number(s.expires_in || 3600);
      writeCookie(s);
    }
    const call = (name) => fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + s.access_token, "Content-Type": "application/json" }, body: "{}" });
    // HAVIKO Plus (08.12.2026): Stand für das Plus-Zeichen am Profilbild
    const [r, plus] = await Promise.all([call("my_haviko_id"), call("haviko_plus_status").then((x) => (x.ok ? x.json() : null)).catch(() => null)]);
    const p = r.ok ? await r.json() : null;
    if (p) p.plus = !!(plus && plus.plus);
    return p;
  }
  function mount(slot, p) {
    const from = slot.dataset.from || "account";
    if (!p || !p.haviko_id) {
      if (slot.dataset.connect !== "1") return;
      slot.innerHTML = '<a class="hvchip-connect" href="' + ID_URL + "?from=" + encodeURIComponent(from) + '" title="Mit deiner haviko. ID anmelden">' + svg(I.key, 15) + "haviko. ID</a>";
      return;
    }
    const ini = (String(p.display_name || p.email || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2) || "?").toUpperCase();
    const av = p.avatar_url && /^https:\/\//.test(p.avatar_url) ? '<img src="' + esc(p.avatar_url) + '" alt="">' : esc(ini);
    // HAVIKO Plus: kleines Plus-Zeichen oben rechts (Kreis mit Plus und goldenem Punkt)
    const mark = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0a7a60"/><path d="M12 7v10M7 12h10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="18.2" cy="5.8" r="2.6" fill="#f3c969" stroke="#fff" stroke-width="1.2"/></svg>';
    slot.innerHTML = '<div class="hvchip"><button class="hvchip-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="haviko. ID: ' + esc(p.display_name || "") + (p.plus ? ", haviko. Plus" : "") + '">' + av + "</button>" +
      (p.plus ? '<span class="hvchip-plus" aria-hidden="true">' + mark + "</span>" : "") +
      '<div class="hvchip-menu" role="menu" hidden>' +
      '<div class="hvchip-head"><span class="hvchip-av">' + av + '</span><span><small>haviko. ID' + (p.plus ? " · PLUS" : "") + '</small><b>' + esc(p.display_name || "Deine haviko. ID") + "</b><em>" + esc(p.haviko_id) + "</em></span></div>" +
      '<p class="hvchip-note">Dein persönliches Konto. Der Restaurantzugang hier bleibt davon getrennt.</p>' +
      '<a role="menuitem" href="' + ID_URL + '">' + svg(I.user) + "haviko. ID verwalten</a>" +
      '<a role="menuitem" href="' + ID_URL + '#apps">' + svg(I.apps) + "Verbundene Apps</a>" +
      '<a role="menuitem" href="https://workspace.haviko.de/mail">' + svg(I.mail) + "Mail</a>" +
      '<a role="menuitem" href="https://builder.haviko.de/">' + svg(I.layout) + "Website Builder</a>" +
      '<a role="menuitem" href="https://gastportal.haviko.de/">' + svg(I.bag) + "Gastportal</a></div></div>";
    const btn = slot.querySelector(".hvchip-btn"), menu = slot.querySelector(".hvchip-menu");
    btn.onclick = (e) => { e.stopPropagation(); const open = menu.hidden; closeAll(); menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  }
  // Ein gemeinsamer Listener für alle Chips, auch für später eingefügte (Business-Startseite rendert neu).
  function closeAll(except) {
    document.querySelectorAll(".hvchip").forEach((chip) => {
      if (except && chip.contains(except)) return;
      const m = chip.querySelector(".hvchip-menu"), b = chip.querySelector(".hvchip-btn");
      if (m) m.hidden = true;
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", (e) => closeAll(e.target));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  const css = document.createElement("style");
  css.textContent = ".hvchip{position:relative;display:inline-flex}.hvchip-btn{width:38px;height:38px;border-radius:50%;border:0;background:linear-gradient(150deg,#0a8f70,#0a5a49);color:#fff;font-weight:800;font-size:13px;cursor:pointer;overflow:hidden;padding:0;box-shadow:0 0 0 2px #fff,0 4px 12px rgba(8,55,45,.2)}" +
    ".hvchip-btn img,.hvchip-av img{width:100%;height:100%;object-fit:cover}.hvchip-btn:focus-visible{outline:2px solid #0a8f70;outline-offset:3px}" +
    ".hvchip-menu{position:absolute;right:0;top:48px;width:280px;background:#fff;border-radius:18px;box-shadow:0 18px 50px rgba(8,55,45,.2);padding:8px;z-index:80;color:#15221e;text-align:left}" +
    ".hvchip-head{display:flex;gap:12px;align-items:center;padding:10px}.hvchip-head span:last-child{display:grid;min-width:0}.hvchip-head small{font-size:10.5px;font-weight:800;letter-spacing:.08em;color:#0a8f70}.hvchip-head b{font-size:15px}.hvchip-head em{font-style:normal;color:#68746f;font-size:12.5px;letter-spacing:.04em}" +
    ".hvchip-plus{position:absolute;top:-4px;right:-5px;width:18px;height:18px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 1px 4px rgba(8,55,45,.25);pointer-events:none}" +
    ".hvchip-av{width:44px;height:44px;border-radius:50%;background:linear-gradient(150deg,#0a8f70,#0a5a49);color:#fff;display:grid;place-items:center;font-weight:800;overflow:hidden;flex:none}" +
    ".hvchip-note{margin:0 10px 6px;padding:9px 11px;border-radius:11px;background:#f1f7f4;color:#46544f;font-size:12.5px;line-height:1.4}" +
    ".hvchip-menu a{display:flex;align-items:center;gap:10px;padding:10px;border-radius:11px;color:inherit;text-decoration:none;font-weight:600;font-size:14px}.hvchip-menu a svg{color:#0a8f70}.hvchip-menu a:hover{background:#f3f6f4}" +
    ".hvchip-connect{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;border:1px solid #cfe3dc;background:#fff;color:#0a5a49;font-weight:700;font-size:13px;text-decoration:none;white-space:nowrap}.hvchip-connect:hover{background:#eef7f3}";
  document.head.appendChild(css);
  let pending = null;
  function mountAll() {
    const slots = [...document.querySelectorAll("[data-haviko-id]:not([data-mounted])")];
    if (!slots.length) return;
    slots.forEach((s) => { s.dataset.mounted = "1"; });
    if (!pending) pending = profile().catch(() => null);
    pending.then((p) => slots.forEach((s) => mount(s, p)));
  }
  window.havikoIDChipMount = mountAll;
  mountAll();
})();
