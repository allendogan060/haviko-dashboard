// Haviki: KI-Assistent unten rechts in den HAVIKO Web-Apps (08.12.2026).
// Einbinden (eine Zeile, Modul, gleiche Adresse wie die Seite):
//   HAVIKO Apps:      <script type="module" src="/tools/haviki.js?v=1"></script>                  (Weg über /api/haviki)
//   Studio, HAVIKO ID: <script type="module" src="./haviki.js?v=1&m=direct&t=light"></script>
//   Business-Web:      <script type="module" src="./haviki.js?v=1&m=direct&t=light&app=business"></script>
// Parameter: m=api|direct (Verbindung), t=auto|light (dunkel nur bei auto und dunklem System), app=Schlüssel (sonst aus der Seite).
// Nicht auf Anmeldeseiten, im Website Builder, im Admin und auf öffentlichen Restaurant-Websites.
// Sicherheit: Modell- und Nutzertext nur über textContent/DOM (haviki-render.js). innerHTML nur für feste SVG-Symbole unten.
import { createHavikiClient, APP_WORK, appName, appUrl, loginUrl } from "./haviki-core.js?v=3";
import { renderMessage, messageText } from "./haviki-render.js?v=3";

const P = new URL(import.meta.url).searchParams;
const MODE = P.get("m") === "direct" ? "direct" : "api";
const HOST = location.hostname;
const LOCAL_HOST = new URLSearchParams(location.search).get("host") || "";
const BLOCKED = /^(login|builder|admin|sites|www)\.haviko\.de$|^haviko\.de$/;

function detectApp() {
  const a = P.get("app") || document.getElementById("tool")?.dataset.tool;
  if (a && /^[a-z]{2,20}$/.test(a)) return a;
  const sub = (LOCAL_HOST || HOST).replace(/\.haviko\.de$/, "").split(".")[0];
  return { id: "account", dashboard: "business", localhost: "studio", "127": "studio" }[sub] || (/^[a-z]{2,20}$/.test(sub) ? sub : "studio");
}
const APP = detectApp();
const LS = {
  get(k) { try { return localStorage.getItem(`haviki.${k}`); } catch { return null; } },
  set(k, v) { try { if (v == null) localStorage.removeItem(`haviki.${k}`); else localStorage.setItem(`haviki.${k}`, v); } catch { /* gesperrt */ } }
};
const today = () => new Date().toLocaleDateString("sv-SE");
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Symbole (feste SVG-Pfade) ---------- */
const PATHS = {
  spark: '<path fill="currentColor" stroke="none" d="M12 2.6c.5 3.9 2.6 6.9 6.9 7.6-4.3.8-6.4 3.7-6.9 7.6-.5-3.9-2.6-6.8-6.9-7.6 4.3-.7 6.4-3.7 6.9-7.6z"/><path fill="currentColor" stroke="none" d="M18.6 14.6c.2 1.6 1.1 2.8 2.8 3.1-1.7.3-2.6 1.5-2.8 3.1-.2-1.6-1.1-2.8-2.8-3.1 1.7-.3 2.6-1.5 2.8-3.1z"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  newchat: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  retry: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  sound: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  text: '<path d="M4 7V5h16v2M9 20h6M12 5v15"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  plan: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3M8 18h6"/>',
  social: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 20l1.1-4.5A8.4 8.4 0 1 1 21 11.5z"/>',
  menu: '<path d="M7 2v20M4 2v6a3 3 0 0 0 6 0V2M17 2c-1.7 0-3 2.2-3 5s1.3 4 3 4v11"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
  summary: '<path d="M4 6h16M4 12h10M4 18h7"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>'
};
function ic(name, size = 18) {
  const s = document.createElement("span");
  s.className = "hvk-ic";
  // Nur feste Symbole aus PATHS, nie Modell- oder Nutzertext
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ""}</svg>`;
  return s;
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function btn(cls, label, icon, text) {
  const b = el("button", cls); b.type = "button";
  if (icon) b.append(ic(icon));
  if (text) b.append(el("span", null, text));
  if (label) { b.setAttribute("aria-label", label); if (!text) b.title = label; }
  return b;
}
function avatar(cls = "") {
  const a = el("span", `hvk-av ${cls}`); a.setAttribute("aria-hidden", "true");
  a.append(el("span", "hvk-ring"), Object.assign(el("span", "hvk-core"), {}));
  a.lastChild.append(ic("spark", 20));
  return a;
}

/* ---------- Vorlagen ---------- */
// send: sofort senden (Haviki fragt bei Bedarf mit einem Formular nach); fill: in das Eingabefeld, der Nutzer ergänzt.
const GENERAL = [
  { icon: "text", title: "Text verbessern", text: "Klarer, freundlicher, fehlerfrei", fill: "Verbessere diesen Text, mach ihn klarer und freundlicher:\n\n" },
  { icon: "mail", title: "E-Mail schreiben", text: "Von der Idee zur fertigen Mail", send: "Ich möchte eine E-Mail schreiben. Frag mich die wichtigsten Angaben bitte mit einem kurzen Formular ab." },
  { icon: "plan", title: "Plan erstellen", text: "Schritte und Zeitplan", send: "Erstelle mir einen Plan. Frag mich zuerst mit einem kurzen Formular nach Ziel, Zeitraum und Rahmen, und zeig den Plan danach als Zeitplan." },
  { icon: "bulb", title: "Ideen sammeln", text: "Viele Ideen, schön sortiert", fill: "Sammle Ideen zu: " },
  { icon: "social", title: "Social-Media-Beitrag", text: "Text für Instagram und Co.", send: "Schreib mir einen Social-Media-Beitrag. Frag mich zuerst mit einem kurzen Formular nach Thema, Plattform und Ton." },
  { icon: "menu", title: "Speisekarte texten", text: "Gerichte appetitlich beschreiben", send: "Hilf mir, Gerichte für meine Speisekarte appetitlich zu beschreiben. Frag mich zuerst mit einem Formular nach den Gerichten und dem Stil." }
];
const FOR_APP = {
  docs: [{ icon: "summary", title: "Abschnitt zusammenfassen", text: "Das Wichtigste in Kürze", fill: "Fasse diesen Abschnitt kurz zusammen:\n\n", doc: true },
    { icon: "plan", title: "Gliederung vorschlagen", text: "Aufbau für dein Dokument", send: "Schlag mir eine Gliederung für mein Dokument vor. Frag mich zuerst mit einem kurzen Formular nach Thema, Zweck und Länge." }],
  business: [{ icon: "chart", title: "Woche auswerten", text: "Zahlen verstehen, nächste Schritte", send: "Hilf mir, meine Restaurantwoche auszuwerten. Frag mich mit einem Formular nach Umsatz und Gästen je Tag sowie Besonderheiten, und zeig das Ergebnis danach als Diagramm mit Empfehlungen." },
    { icon: "star", title: "Auf Bewertung antworten", text: "Freundlich und professionell", fill: "Schreib eine freundliche, professionelle Antwort auf diese Bewertung:\n\n" },
    { icon: "plan", title: "Aktion planen", text: "Mehr Gäste unter der Woche", send: "Plane mit mir eine Aktion für mein Restaurant, um unter der Woche mehr Gäste zu gewinnen. Zeig den Plan als Zeitplan und die Kosten als Tabelle." }],
  resume: [{ icon: "user", title: "Lebenslauf verbessern", text: "Stärker formulieren", fill: "Verbessere diese Punkte aus meinem Lebenslauf und formuliere sie wirkungsvoller:\n\n", doc: true },
    { icon: "mail", title: "Anschreiben entwerfen", text: "Passend zur Stelle", send: "Hilf mir mit einem Anschreiben. Frag mich zuerst mit einem Formular nach Stelle, Firma und meinen Stärken." }],
  sheets: [{ icon: "chart", title: "Zahlen als Diagramm", text: "Werte anschaulich zeigen", fill: "Zeig diese Zahlen als Diagramm und erklär kurz, was auffällt:\n\n" },
    { icon: "summary", title: "Formel erklären", text: "Schritt für Schritt", fill: "Erklär mir diese Formel Schritt für Schritt:\n\n" }],
  slides: [{ icon: "plan", title: "Präsentation gliedern", text: "Folie für Folie", send: "Hilf mir, eine Präsentation zu gliedern. Frag mich zuerst mit einem Formular nach Thema, Publikum und Dauer." }],
  notes: [{ icon: "check", title: "Notizen in Aufgaben", text: "Als abhakbare Liste", fill: "Mach aus diesen Notizen eine Checkliste:\n\n", doc: true }],
  tasks: [{ icon: "plan", title: "Woche planen", text: "Aufgaben sinnvoll verteilen", send: "Hilf mir, meine Woche zu planen. Frag mich mit einem Formular nach meinen wichtigsten Aufgaben und Terminen und zeig danach einen Zeitplan." }],
  studio: [{ icon: "grid", title: "Welche App passt?", text: "Die richtige haviko. App finden", send: "Welche haviko. App passt zu meinem Vorhaben? Frag mich kurz mit einem Formular danach." }],
  account: [{ icon: "grid", title: "Welche App passt?", text: "Die richtige haviko. App finden", send: "Welche haviko. App passt zu meinem Vorhaben? Frag mich kurz mit einem Formular danach." }]
};
function templates() {
  const own = FOR_APP[APP] || [{ icon: "grid", title: `${appName(APP)} nutzen`, text: "Schritt für Schritt erklärt", send: `Erklär mir in Schritten, wie ich haviko. ${appName(APP)} am besten nutze.` }];
  const general = GENERAL.filter((g) => !(APP !== "business" && g.title === "Speisekarte texten" && own.length > 2));
  return [...own, ...general].slice(0, 8);
}

/* ---------- Ton ---------- */
let actx = null;
function unlockAudio() {
  if (LS.get("sound") === "off") return;
  try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch { actx = null; }
}
function bing() {
  if (!actx || LS.get("sound") === "off") return;
  try {
    const t = actx.currentTime;
    [[987.8, 0], [1318.5, 0.085]].forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.05, t + d + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.32);
      o.connect(g); g.connect(actx.destination); o.start(t + d); o.stop(t + d + 0.36);
    });
  } catch { /* egal */ }
}

/* ---------- Seiteninhalt nur auf ausdrücklichen Wunsch ---------- */
function docScope() { return document.getElementById("tool") || document.getElementById("view") || document.querySelector("main"); }
function docText(root) {
  const scope = docScope();
  if (!scope) return "";
  const parts = [...scope.querySelectorAll('[contenteditable="true"], textarea')].filter((e) => !root.contains(e)).map((e) => (e.value ?? e.innerText ?? "").trim()).filter(Boolean);
  let t = parts.join("\n\n");
  if (t.length < 40) t = scope.innerText || "";
  return t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 6000);
}
const DOC_APPS = new Set(["docs", "sheets", "slides", "notes", "tasks", "resume", "learn", "quiz", "sign", "design", "forms", "polls", "text", "code"]);

/* ---------- Zeit ---------- */
const rtf = new Intl.RelativeTimeFormat("de", { numeric: "auto" });
function ago(iso) {
  const s = (Date.parse(iso) - Date.now()) / 1000;
  if (!Number.isFinite(s)) return "";
  const a = Math.abs(s);
  if (a < 60) return "gerade eben";
  if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  if (a < 86400 * 7) return rtf.format(Math.round(s / 86400), "day");
  return new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

/* ================================================================ */
function init() {
  const client = createHavikiClient({ mode: MODE });
  const root = el("div", `hvk-root hvk-app-${APP}${P.get("t") === "light" ? "" : " hvk-auto"}`);
  root.setAttribute("data-haviki", "");
  const state = { status: null, statusAt: 0, thread: LS.get("current") || null, messages: [], busy: false, view: "start", lastKey: 0, doc: false, lastFocus: null };

  /* Knopf und Tipp */
  const fab = btn("hvk-fab", "Haviki öffnen, dein KI-Assistent");
  fab.append(avatar("hvk-av-fab"));
  fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-expanded", "false");
  const tip = el("div", "hvk-tip"); tip.hidden = true;
  const tipText = el("button", "hvk-tip-text"); tipText.type = "button";
  const tipX = btn("hvk-tip-x", "Tipp ausblenden", "close");
  tip.append(tipText, tipX);

  /* Panel */
  const panel = el("section", "hvk-panel");
  panel.hidden = true;
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-labelledby", "hvk-title");
  const head = el("header", "hvk-head");
  const htxt = el("div", "hvk-ht");
  const h2 = el("h2", null, "Haviki"); h2.id = "hvk-title";
  htxt.append(h2, el("span", "hvk-sub", "KI-Assistent von haviko."));
  const bBack = btn("hvk-hb hvk-back", "Zurück", "back"); bBack.hidden = true;
  const bHist = btn("hvk-hb", "Letzte Chats", "history");
  const bNew = btn("hvk-hb", "Neuer Chat", "newchat");
  const bSet = btn("hvk-hb", "Einstellungen", "settings"); bSet.setAttribute("aria-haspopup", "true"); bSet.setAttribute("aria-expanded", "false");
  const bClose = btn("hvk-hb", "Haviki schließen", "close");
  const hacts = el("div", "hvk-hacts"); hacts.append(bHist, bNew, bSet, bClose);
  head.append(bBack, avatar("hvk-av-head"), htxt, hacts);

  const menu = el("div", "hvk-menu"); menu.hidden = true; menu.setAttribute("role", "group"); menu.setAttribute("aria-label", "Einstellungen");
  const toggle = (label, key) => {
    const row = el("label", "hvk-mrow"); const cb = el("input"); cb.type = "checkbox"; cb.checked = LS.get(key) !== "off";
    cb.addEventListener("change", () => { LS.set(key, cb.checked ? null : "off"); if (key === "tips" && !cb.checked) hideTip(); });
    row.append(el("span", null, label), cb, el("span", "hvk-switch")); return row;
  };
  const bDelAll = btn("hvk-mitem hvk-danger", null, "trash", "Alle Chats löschen");
  const quota = el("p", "hvk-mquota");
  menu.append(toggle("Ton bei Antworten", "sound"), toggle("Tipps anzeigen", "tips"), quota, bDelAll);

  const body = el("div", "hvk-body");
  const vStart = el("div", "hvk-view hvk-start");
  const vLog = el("div", "hvk-view hvk-log"); vLog.setAttribute("role", "log"); vLog.setAttribute("aria-label", "Unterhaltung mit Haviki");
  const vHist = el("div", "hvk-view hvk-hist");
  const vSign = el("div", "hvk-view hvk-sign");
  body.append(vStart, vLog, vHist, vSign);
  const sr = el("div", "hvk-vh"); sr.setAttribute("aria-live", "polite"); sr.setAttribute("aria-atomic", "true");

  const foot = el("footer", "hvk-foot");
  const ctxRow = el("div", "hvk-ctx");
  const bDoc = btn("hvk-chip", null, "doc", DOC_APPS.has(APP) ? "Dieses Dokument einbeziehen" : "Diese Seite einbeziehen");
  bDoc.setAttribute("aria-pressed", "false");
  ctxRow.append(bDoc);
  const form = el("form", "hvk-compose");
  const ta = el("textarea"); ta.rows = 1; ta.maxLength = 8000; ta.placeholder = "Frag Haviki etwas ..."; ta.setAttribute("aria-label", "Nachricht an Haviki");
  const bSend = btn("hvk-send", "Senden", "send"); bSend.type = "submit";
  form.append(ta, bSend);
  const note = el("p", "hvk-note", "Haviki ist eine KI und kann sich irren. Prüfe wichtige Angaben.");
  foot.append(ctxRow, form, note);
  panel.append(head, menu, body, sr, foot);
  root.append(tip, fab, panel);
  (document.body || document.documentElement).append(root);

  /* ---------- Ansichten ---------- */
  function show(view) {
    state.view = view;
    vStart.hidden = view !== "start"; vLog.hidden = view !== "log"; vHist.hidden = view !== "hist"; vSign.hidden = view !== "sign";
    foot.hidden = view === "hist" || view === "sign";
    bBack.hidden = view !== "hist";
    bHist.hidden = view === "sign" || view === "hist"; bNew.hidden = view === "sign";
    ctxRow.hidden = !docScope();
  }
  async function loadStatus(force = false) {
    if (!force && state.status && Date.now() - state.statusAt < 60000) return state.status;
    try { state.status = await client.status(APP); } catch { state.status = state.status || { signed_in: client.signedInHint(), offline: true }; }
    state.statusAt = Date.now();
    renderQuota();
    return state.status;
  }
  function renderQuota() {
    const s = state.status;
    if (!s?.signed_in || s.limit == null) { quota.textContent = ""; return; }
    // Kontingent nach Aufwand: Prozent des Tageskontingents (lange Antworten und Fotos zählen mehr)
    const pct = Math.max(0, Math.min(100, Math.round(Number(s.percent ?? s.used) || 0)));
    quota.textContent = s.global_full ? "Haviki ist heute sehr gefragt. Morgen bin ich wieder für dich da." : `${pct} % deines Tageskontingents genutzt. ${s.plus ? "haviko. Plus: +100 % Kontingent." : "Mit haviko. Plus +100 % Kontingent."}`;
    note.textContent = pct >= 85 && pct < 100 ? `${pct} % deines Tageskontingents genutzt. Haviki ist eine KI und kann sich irren.` : "Haviki ist eine KI und kann sich irren. Prüfe wichtige Angaben.";
  }

  function renderSign() {
    vSign.replaceChildren();
    const box = el("div", "hvk-signbox");
    box.append(avatar("hvk-av-big"), el("h3", null, "Hallo, ich bin Haviki."),
      el("p", null, "Melde dich mit deiner haviko. ID an, dann helfe ich dir beim Schreiben, Planen und Organisieren. Deine Chats findest du in allen haviko.-Apps wieder."));
    const a = el("a", "hvk-primary"); a.href = loginUrl(); a.append(ic("user"), el("span", null, "Mit haviko. ID anmelden"));
    box.append(a); vSign.append(box);
  }

  function renderStart() {
    vStart.replaceChildren();
    const s = state.status || {};
    const hello = el("div", "hvk-hello");
    hello.append(avatar("hvk-av-big"), el("h3", null, s.first_name ? `Hallo ${s.first_name}.` : "Hallo."), el("p", null, "Was machen wir heute?"));
    vStart.append(hello);
    if (s.top_app && s.top_app !== APP && APP_WORK[s.top_app]) {
      const go = el("a", "hvk-continue"); go.href = appUrl(s.top_app);
      go.append(ic("arrow"), el("span", null, `Weiter an ${APP_WORK[s.top_app]} arbeiten`), el("em", null, `haviko. ${appName(s.top_app)}`));
      vStart.append(go);
    }
    vStart.append(el("p", "hvk-label", "Vorlagen"));
    const grid = el("div", "hvk-tpl");
    templates().forEach((t) => {
      const b = el("button", "hvk-tcard"); b.type = "button";
      b.append(ic(t.icon, 18), el("strong", null, t.title), el("span", null, t.text));
      b.addEventListener("click", () => {
        if (t.doc && docScope()) setDoc(true);
        if (t.send) send(t.send);
        else { ta.value = t.fill; autosize(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      });
      grid.append(b);
    });
    vStart.append(grid);
  }

  function msgUser(text) {
    const m = el("div", "hvk-m hvk-mu");
    const bubble = el("div", "hvk-bubble", text);
    m.append(bubble); vLog.append(m); return m;
  }
  function msgAssistant(text, { animate = false } = {}) {
    const m = el("div", "hvk-m hvk-ma");
    const content = el("div", "hvk-content");
    m.append(avatar("hvk-av-msg"), content);
    vLog.append(m);
    const finish = () => {
      content.replaceChildren(renderMessage(text, { onForm: (t) => send(t) }));
      const tools = el("div", "hvk-mtools");
      const c = btn("hvk-mt", "Antwort kopieren", "copy");
      c.addEventListener("click", async () => { try { await navigator.clipboard.writeText(messageText(text)); c.replaceChildren(ic("check")); setTimeout(() => c.replaceChildren(ic("copy")), 1400); } catch { /* egal */ } });
      tools.append(c); m.append(tools);
      scrollEnd();
    };
    if (!animate || reduced()) { finish(); return m; }
    // Wort für Wort einblenden (nur der Text vor dem ersten Formblock), danach die fertige Darstellung
    const plain = text.split(/```/)[0].trim() || messageText(text).slice(0, 400);
    const words = plain.split(/(\s+)/);
    const live = el("div", "hvk-p hvk-stream"); live.setAttribute("aria-hidden", "true");
    content.append(live);
    const per = Math.max(1, Math.ceil(words.length / 70));
    let i = 0;
    const tick = () => {
      if (!m.isConnected) return;
      live.textContent += words.slice(i, i + per).join("");
      i += per; scrollEnd();
      if (i < words.length) setTimeout(tick, 22); else setTimeout(finish, 60);
    };
    tick();
    return m;
  }
  function typing() {
    const m = el("div", "hvk-m hvk-ma hvk-typing");
    const dots = el("div", "hvk-dots"); dots.append(el("i"), el("i"), el("i"));
    m.append(avatar("hvk-av-msg hvk-av-busy"), dots, el("span", "hvk-vh", "Haviki schreibt"));
    vLog.append(m); scrollEnd(); return m;
  }
  function msgError(text, retry) {
    const m = el("div", "hvk-m hvk-merr"); m.setAttribute("role", "alert");
    m.append(el("p", null, text));
    if (retry) { const r = btn("hvk-retry", null, "retry", "Erneut senden"); r.addEventListener("click", () => { m.remove(); retry(); }); m.append(r); }
    vLog.append(m); scrollEnd();
  }
  const scrollEnd = () => { body.scrollTop = body.scrollHeight; };

  function renderLog() {
    vLog.replaceChildren();
    state.messages.forEach((x) => (x.role === "user" ? msgUser(x.content) : msgAssistant(x.content)));
    requestAnimationFrame(scrollEnd);
  }

  async function renderHistory() {
    vHist.replaceChildren(el("p", "hvk-label", "Letzte Chats"));
    const listBox = el("div", "hvk-hlist"); listBox.setAttribute("aria-busy", "true");
    listBox.append(el("div", "hvk-skel"), el("div", "hvk-skel"), el("div", "hvk-skel"));
    vHist.append(listBox);
    let items = [];
    try { items = await client.threads(); } catch (e) { listBox.replaceChildren(el("p", "hvk-empty", e.message)); listBox.removeAttribute("aria-busy"); return; }
    listBox.removeAttribute("aria-busy");
    listBox.replaceChildren();
    if (!items.length) { listBox.append(el("p", "hvk-empty", "Noch keine Chats. Frag Haviki etwas, dann erscheint dein Verlauf hier, in allen haviko.-Apps.")); return; }
    items.forEach((t) => {
      const row = el("div", `hvk-hrow${t.id === state.thread ? " is-current" : ""}`);
      const open = el("button", "hvk-hopen"); open.type = "button";
      open.append(el("strong", null, t.title), el("span", null, `${appName(t.app)} · ${ago(t.updated_at)}`));
      open.addEventListener("click", () => openThread(t.id));
      const ren = btn("hvk-hb", `Chat „${t.title}“ umbenennen`, "edit");
      const del = btn("hvk-hb", `Chat „${t.title}“ löschen`, "trash");
      ren.addEventListener("click", () => {
        const inp = el("input", "hvk-rename"); inp.value = t.title; inp.maxLength = 80; inp.setAttribute("aria-label", "Neuer Name");
        const ok = btn("hvk-hb", "Name speichern", "check");
        const save = async () => { const v = inp.value.trim(); if (v && v !== t.title) { try { await client.rename(t.id, v); } catch { /* bleibt */ } } renderHistory(); };
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); save(); } if (e.key === "Escape") { e.stopPropagation(); renderHistory(); } });
        ok.addEventListener("click", save);
        row.replaceChildren(inp, ok); inp.focus(); inp.select();
      });
      del.addEventListener("click", () => {
        const q = el("div", "hvk-confirm"); q.append(el("span", null, "Chat löschen?"));
        const yes = btn("hvk-danger-btn", null, null, "Löschen"), no = btn("hvk-ghost", null, null, "Abbrechen");
        yes.addEventListener("click", async () => { try { await client.remove(t.id); } catch { /* egal */ } if (state.thread === t.id) resetChat(); renderHistory(); });
        no.addEventListener("click", () => renderHistory());
        q.append(yes, no); row.replaceChildren(q); no.focus();
      });
      row.append(open, ren, del); listBox.append(row);
    });
  }

  async function openThread(id) {
    show("log"); vLog.replaceChildren(typing());
    try {
      const t = await client.thread(id);
      if (!t) throw new Error("x");
      state.thread = t.id; LS.set("current", t.id);
      state.messages = (t.messages || []).map((m) => ({ role: m.role, content: m.content }));
      renderLog();
      ta.focus();
    } catch { state.thread = null; LS.set("current", null); state.messages = []; renderStart(); show("start"); }
  }
  function resetChat() {
    state.thread = null; state.messages = []; LS.set("current", null);
    vLog.replaceChildren(); renderStart(); show("start");
  }

  /* ---------- Senden ---------- */
  async function send(text) {
    const message = String(text || "").trim();
    if (!message || state.busy) return;
    const st = await loadStatus();
    if (!st?.signed_in) { renderSign(); show("sign"); return; }
    unlockAudio();
    state.busy = true; bSend.disabled = true; form.setAttribute("aria-busy", "true");
    if (state.view !== "log") { show("log"); if (!state.messages.length) vLog.replaceChildren(); }
    ta.value = ""; autosize();
    msgUser(message);
    state.messages.push({ role: "user", content: message });
    const dots = typing();
    try {
      const r = await client.chat({ threadId: state.thread, message, app: APP, pageTitle: document.title, docContext: state.doc ? docText(root) : "" });
      dots.remove();
      state.thread = r.threadId || state.thread; LS.set("current", state.thread);
      state.messages.push({ role: "assistant", content: r.reply });
      if (state.status && (r.percent ?? r.used) != null) { state.status.percent = r.percent ?? r.used; state.status.used = state.status.percent; state.status.limit = 100; renderQuota(); }
      msgAssistant(r.reply, { animate: true });
      sr.textContent = `Haviki: ${messageText(r.reply).slice(0, 600)}`;
      bing();
    } catch (e) {
      dots.remove();
      state.messages.pop();
      const canRetry = ["provider", "offline", "error", "empty", "rate"].includes(e.reason);
      if (e.reason === "account") { renderSign(); show("sign"); }
      else msgError(e.message, canRetry && e.reason !== "rate" ? () => { vLog.lastElementChild?.classList.contains("hvk-mu") && vLog.lastElementChild.remove(); send(message); } : null);
      if (e.reason === "limit" || e.reason === "global") loadStatus(true);
    } finally {
      state.busy = false; bSend.disabled = false; form.removeAttribute("aria-busy");
      if (!panel.hidden && state.view === "log") ta.focus();
    }
  }
  function autosize() { ta.style.height = "auto"; ta.style.height = `${Math.min(ta.scrollHeight, 168)}px`; }
  ta.addEventListener("input", autosize);
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(ta.value); } });
  form.addEventListener("submit", (e) => { e.preventDefault(); send(ta.value); });
  function setDoc(on) { state.doc = on; bDoc.setAttribute("aria-pressed", String(on)); bDoc.classList.toggle("is-on", on); bDoc.replaceChildren(ic(on ? "check" : "doc"), el("span", null, DOC_APPS.has(APP) ? "Dieses Dokument einbeziehen" : "Diese Seite einbeziehen")); }
  bDoc.addEventListener("click", () => setDoc(!state.doc));

  /* ---------- Öffnen, Schließen, Fokus ---------- */
  async function open() {
    if (!panel.hidden) return;
    hideTip(true);
    state.lastFocus = document.activeElement;
    panel.hidden = false; fab.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => root.classList.add("hvk-open"));
    document.documentElement.classList.add("hvk-lock");
    if (!state.status) { show("start"); vStart.replaceChildren(el("div", "hvk-skel hvk-skel-big")); }
    const st = await loadStatus(true);
    if (!st?.signed_in) { renderSign(); show("sign"); panel.querySelector(".hvk-primary")?.focus(); return; }
    if (state.messages.length) { show("log"); ta.focus(); return; }
    if (state.thread) { openThread(state.thread); return; }
    renderStart(); show("start"); ta.focus();
  }
  function close() {
    if (panel.hidden) return;
    closeMenu();
    root.classList.remove("hvk-open");
    document.documentElement.classList.remove("hvk-lock");
    fab.setAttribute("aria-expanded", "false");
    setTimeout(() => { if (!root.classList.contains("hvk-open")) panel.hidden = true; }, reduced() ? 0 : 260);
    (state.lastFocus && state.lastFocus.isConnected ? state.lastFocus : fab).focus?.();
  }
  function closeMenu() { menu.hidden = true; bSet.setAttribute("aria-expanded", "false"); }
  fab.addEventListener("click", () => (panel.hidden ? open() : close()));
  bClose.addEventListener("click", close);
  bNew.addEventListener("click", () => { closeMenu(); resetChat(); ta.focus(); });
  bHist.addEventListener("click", () => { closeMenu(); show("hist"); renderHistory(); bBack.focus(); });
  bBack.addEventListener("click", () => { if (state.messages.length) { show("log"); } else { renderStart(); show("start"); } ta.focus(); });
  bSet.addEventListener("click", () => { const on = menu.hidden; menu.hidden = !on; bSet.setAttribute("aria-expanded", String(on)); if (on) { renderQuota(); menu.querySelector("input")?.focus(); } });
  bDelAll.addEventListener("click", () => {
    const q = el("div", "hvk-confirm"); q.append(el("span", null, "Alle Chats endgültig löschen?"));
    const yes = btn("hvk-danger-btn", null, null, "Alle löschen"), no = btn("hvk-ghost", null, null, "Abbrechen");
    yes.addEventListener("click", async () => { try { await client.removeAll(); } catch { /* egal */ } q.remove(); bDelAll.hidden = false; closeMenu(); resetChat(); });
    no.addEventListener("click", () => { q.remove(); bDelAll.hidden = false; bDelAll.focus(); });
    bDelAll.hidden = true; q.append(yes, no); menu.append(q); no.focus();
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); if (!menu.hidden) { closeMenu(); bSet.focus(); } else close(); return; }
    if (e.key !== "Tab") return;
    const f = [...panel.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener("click", (e) => { if (!menu.hidden && !menu.contains(e.target) && !bSet.contains(e.target)) closeMenu(); }, true);

  /* ---------- Tipps ---------- */
  document.addEventListener("keydown", (e) => { if (!root.contains(e.target)) { state.lastKey = Date.now(); hideTip(); } }, true);
  const typingNow = () => {
    const a = document.activeElement;
    return Date.now() - state.lastKey < 6000 || (a && !root.contains(a) && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)));
  };
  let tipTimer = 0;
  function hideTip(seen) { clearTimeout(tipTimer); if (!tip.hidden) { tip.classList.remove("is-in"); setTimeout(() => { tip.hidden = true; }, 200); } if (seen) LS.set(tipKey, today()); }
  const tipKey = `tip.${APP}${location.pathname}`;
  function tipFor(st) {
    const hour = new Date().getHours();
    const greet = hour < 11 ? "Guten Morgen. Was machen wir heute?" : hour >= 18 ? "Guten Abend. Was machen wir heute?" : "Was machen wir heute?";
    if (!st?.signed_in) return greet;
    const top = st.top_app;
    const alt = new Date().getDate() % 3 === 0;
    if (top && APP_WORK[top] && !alt) return `Weiter an ${APP_WORK[top]} arbeiten?`;
    if (APP_WORK[APP] && alt) return `Soll ich dir bei ${APP_WORK[APP]} helfen?`;
    return greet;
  }
  async function maybeTip(tries = 0) {
    if (LS.get(tipKey) === today() || LS.get("tips") === "off" || !panel.hidden) return;
    if (typingNow() || document.hidden) { if (tries < 3) tipTimer = setTimeout(() => maybeTip(tries + 1), 20000); return; }
    const st = client.signedInHint() ? await loadStatus() : { signed_in: false };
    if (typingNow() || !panel.hidden) return;
    tipText.textContent = tipFor(st);
    tip.hidden = false; requestAnimationFrame(() => tip.classList.add("is-in"));
    LS.set(tipKey, today());
    tipTimer = setTimeout(() => hideTip(), 14000);
  }
  tipText.addEventListener("click", () => { hideTip(true); open(); });
  tipX.addEventListener("click", () => hideTip(true));
  // Einmal am Tag je App: Nutzung zählen (für "Weiter an ..."), auch wenn Tipps aus sind
  const seenKey = `seen.${APP}`;
  if (LS.get(seenKey) !== today() && client.signedInHint()) { setTimeout(() => { LS.set(seenKey, today()); loadStatus(); }, 4000); }
  tipTimer = setTimeout(() => maybeTip(), 9000 + Math.floor(Math.random() * 6000));
}

// Nicht in der Haviki-App selbst (ai.haviko.de)
if (!globalThis.__haviki && !BLOCKED.test(HOST) && APP !== "ai") {
  globalThis.__haviki = true;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
}
