import { illustration } from "./illustrations.js?v=1";
const GERMAN_FEDERAL_STATES = [
  "Baden-Württemberg", "Bayern", "Berlin", "Brandenburg", "Bremen", "Hamburg",
  "Hessen", "Mecklenburg-Vorpommern", "Niedersachsen", "Nordrhein-Westfalen",
  "Rheinland-Pfalz", "Saarland", "Sachsen", "Sachsen-Anhalt", "Schleswig-Holstein", "Thüringen"
];
const SUPABASE_URL = "https://dlapwemckfhxklytbqkk.supabase.co";
const SUPABASE_KEY = "sb_publishable_VeeQLARNn-sULZ4snvp3HA_Hd78H5RN";
const DEVELOPMENT_MODE = false;
const AUTH_STORAGE_KEY = "servora-web-session";
const LAST_RESTAURANT_KEY = "servora-web-restaurant";
const WEB_MUTATION_QUEUE_KEY = "haviko-web-mutation-queue";
const SHARED_SESSION_COOKIE = "haviko_web_session";
const SHARED_RESTAURANT_COOKIE = "haviko_web_restaurant";
const LOGIN_URL = "https://login.haviko.de/";
const DASHBOARD_URL = "https://business.haviko.de/";
const IS_LOGIN_HOST = window.location.hostname === "login.haviko.de";
const IS_DASHBOARD_HOST = ["business.haviko.de", "dashboard.haviko.de"].includes(window.location.hostname);
const SWIFT_REFERENCE_SECONDS = 978307200;
const FALLBACK_ROUTE = new URLSearchParams(window.location.search).get("__route");
if (FALLBACK_ROUTE?.startsWith("/") && !FALLBACK_ROUTE.startsWith("//")) {
  window.history.replaceState(null, "", FALLBACK_ROUTE);
}
const INITIAL_AUTH_MODE =
  new URLSearchParams(window.location.search).get("mode") === "register"
    ? "register"
    : "login";

const $ = (id) => document.getElementById(id);
const app = {
  session: null,
  workspace: null,
  data: null,
  updatedAt: null,
  route: "overview",
  reservationDate: localDateInput(new Date()),
  tableArea: "",
  tableViewMode: "grid",
  teamViewMode: "grid",
  settingsTab: "restaurant",
  scheduleWeekOffset: 0,
  orderCart: [],
  orderTableID: null,
  counterCart: [],
  counterCategory: "Alle",
  appearanceMode: localStorage.getItem("haviko-appearance-mode") || "System",
  chatConversations: [],
  chatMessages: [],
  chatConversationID: null,
  reviews: [],
  loading: false,
  isLoggingOut: false,
  isFlushingQueue: false,
  fiscalStatus: null,
  showAllStaffingSuggestions: false
};

const roleTitles = {
  restaurant_manager: "Restaurantleitung",
  management: "Management",
  service: "Service",
  kitchen: "Küche",
  bar: "Bar"
};

const stateRoleToDatabaseRole = {
  Restaurantleitung: "restaurant_manager",
  Management: "management",
  Service: "service",
  Küche: "kitchen",
  Bar: "bar"
};

const teamPermissions = [
  ["closeOwnShift", "Eigene Schicht schließen", "Die eigene laufende Schicht beenden."],
  ["editOwnProfile", "Eigenes Profil bearbeiten", "Name und Telefonnummer des eigenen Profils ändern."],
  ["manageCashDay", "Tagesbetrieb verwalten", "Tage öffnen und Tagesabschlüsse durchführen."],
  ["viewStatistics", "Statistiken ansehen", "Umsatz- und Betriebsstatistiken öffnen."],
  ["manageProducts", "Produkte verwalten", "Produkte, Kategorien und Preise bearbeiten."],
  ["manageReservations", "Reservierungen verwalten", "Reservierungen anlegen und bearbeiten."],
  ["manageGuests", "Gästeregister verwalten", "Gastprofile ansehen und bearbeiten."],
  ["manageTables", "Tische und Bereiche verwalten", "Tischplan und Bereiche bearbeiten."],
  ["manageTeam", "Team und Schichtplan verwalten", "Zugänge und geplante Schichten bearbeiten."],
  ["manageStations", "Stationen und Drucker verwalten", "Ausgabewege und Geräte konfigurieren."],
  ["managePayments", "Zahlungen und Stornos bearbeiten", "Zahlungen korrigieren oder stornieren."],
  ["viewReports", "Berichte ansehen", "Abschlüsse und exportierbare Berichte öffnen."]
];

function defaultPermissions(role) {
  if (role === "Restaurantleitung") return teamPermissions.map(([id]) => id);
  if (role === "Service") {
    return ["closeOwnShift", "manageReservations", "manageGuests", "manageTables"];
  }
  return ["closeOwnShift"];
}

const routes = [
  { id: "overview", title: "Start", roles: ["restaurant_manager", "management", "service", "kitchen", "bar"] },
  { id: "tables", title: "Tische", roles: ["restaurant_manager", "management", "service"] },
  { id: "orders", title: "Bestellungen", roles: ["restaurant_manager", "management", "service", "kitchen", "bar"] },
  { id: "counter", title: "Theke", roles: ["restaurant_manager", "management", "service"] },
  { id: "vouchers", title: "Gutscheine", roles: ["restaurant_manager", "management", "service"] },
  { id: "reservations", title: "Reservierungen", roles: ["restaurant_manager", "management", "service"] },
  { id: "availability", title: "Verfügbarkeit", roles: ["restaurant_manager", "management"] },
  { id: "guests", title: "Gästeregister", roles: ["restaurant_manager", "management", "service"] },
  { id: "products", title: "Produkte", roles: ["restaurant_manager"] },
  { id: "team", title: "Team", roles: ["restaurant_manager"] },
  { id: "shifts", title: "Schicht", roles: ["restaurant_manager", "management", "service", "kitchen", "bar"] },
  { id: "chat", title: "Chat", roles: ["restaurant_manager", "management", "service", "kitchen", "bar"] },
  { id: "analytics", title: "Statistik", roles: ["restaurant_manager", "management"] },
  { id: "reviews", title: "Bewertungen", roles: ["restaurant_manager", "management"] },
  { id: "reports", title: "Berichte", roles: ["restaurant_manager", "management"] },
  { id: "inbox", title: "Postfach", roles: ["restaurant_manager", "management"] },
  { id: "stations", title: "Stationen", roles: ["restaurant_manager"] },
  { id: "payments", title: "Zahlungen", roles: ["restaurant_manager"] },
  { id: "extensions", title: "Erweiterungen", roles: ["restaurant_manager"] },
  { id: "settings", title: "Einstellungen", roles: ["restaurant_manager"] }
];

const routeSlugs = {
  overview: "start",
  tables: "tische",
  orders: "bestellungen",
  counter: "theke",
  vouchers: "gutscheine",
  reservations: "reservierungen",
  availability: "verfuegbarkeit",
  guests: "gaesteregister",
  products: "produkte",
  team: "team",
  shifts: "schicht",
  chat: "chat",
  analytics: "statistik",
  reviews: "bewertungen",
  reports: "berichte",
  inbox: "postfach",
  stations: "stationen",
  payments: "zahlungen",
  extensions: "erweiterungen",
  settings: "einstellungen"
};

const slugRoutes = Object.fromEntries(
  Object.entries(routeSlugs).map(([routeID, slug]) => [slug, routeID])
);

function routeFromLocation() {
  const segments = window.location.pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  const slug = segments[0] === "r" ? segments[2] : segments[0];
  return slugRoutes[slug] || null;
}

function routePath(routeID) {
  const code = String(app.workspace?.restaurantCode || app.data?.restaurantCode || "")
    .trim()
    .toUpperCase();
  const slug = routeSlugs[routeID] || routeSlugs.overview;
  return `/r/${encodeURIComponent(code)}/${slug}`;
}

function syncRouteURL(mode = "push") {
  if (!IS_DASHBOARD_HOST || !app.workspace) return;
  const path = routePath(app.route);
  if (window.location.pathname === path) return;
  const method = mode === "replace" ? "replaceState" : "pushState";
  window.history[method]({ route: app.route }, "", path);
}

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function uuid() {
  return crypto.randomUUID();
}

function swiftDate(date = new Date()) {
  return date.getTime() / 1000 - SWIFT_REFERENCE_SECONDS;
}

function dateFromSwift(value) {
  if (value == null) return null;
  if (typeof value === "number") {
    return new Date((value + SWIFT_REFERENCE_SECONDS) * 1000);
  }
  return new Date(value);
}

function localDateInput(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function dateTimeFromInputs(date, time) {
  return new Date(`${date}T${time}:00`);
}

function formatDate(value, options = { dateStyle: "medium", timeStyle: "short" }) {
  const date = dateFromSwift(value);
  if (!date || Number.isNaN(date.getTime())) return "–";
  return new Intl.DateTimeFormat("de-DE", options).format(date);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR"
  }).format(Number(value || 0));
}

function inferKitchenOperatingMode(stations) {
  const modes = new Set(stations.map((station) => station.defaultMode));
  if (modes.has("print") && modes.has("digital")) return "hybrid";
  if (modes.size === 1 && modes.has("print")) return "printedKitchen";
  return "digitalKitchen";
}

function kitchenOperatingModeTitle(mode) {
  if (mode === "printedKitchen") return "Nur Bondruck";
  if (mode === "hybrid") return "Kombiniert";
  return "Nur digitale Stationen";
}

function operatingModeSupports(mode, stationMode) {
  return mode === "hybrid" ||
    (mode === "printedKitchen" && stationMode === "print") ||
    (mode === "digitalKitchen" && stationMode === "digital");
}

function productRoutingIssue(product) {
  const station = app.data?.stations?.find(
    (item) => String(item.name).localeCompare(String(product.station), "de", { sensitivity: "base" }) === 0
  );
  if (!station) return "Keine Station zugewiesen";
  if (station.isActive === false) return `Station „${station.name}“ ist deaktiviert`;
  if (!operatingModeSupports(app.data.kitchenOperatingMode, station.defaultMode)) {
    return "Station passt nicht zur Ausgabeart";
  }
  if (station.defaultMode === "print") {
    const printer = app.data.printers.find((item) => item.id === station.printerID);
    if (!printer) return "Kein Drucker zugewiesen";
    if (printer.isActive === false) return `Drucker „${printer.name}“ ist deaktiviert`;
  }
  return "";
}

function sameDay(value, dateInput = localDateInput(new Date())) {
  const date = dateFromSwift(value);
  return date && localDateInput(date) === dateInput;
}

function activeCashDay() {
  return (app.data?.cashDaySessions || []).find((session) => session.status === "open") || null;
}

function cashMovementsForSession(session) {
  if (!session) return [];
  return (app.data?.cashMovements || [])
    .filter((movement) => movement.cashDaySessionID === session.id)
    .sort((a, b) => dateFromSwift(b.createdAt) - dateFromSwift(a.createdAt));
}

function movementTitle(kind) {
  return kind === "deposit" ? "Einlage" : "Entnahme";
}

function netCashMovementsForSession(session, until = new Date()) {
  return cashMovementsForSession(session)
    .filter((movement) => {
      const createdAt = dateFromSwift(movement.createdAt);
      return createdAt && createdAt <= until;
    })
    .reduce((sum, movement) => {
      const amount = Number(movement.amount || 0);
      return sum + (movement.kind === "deposit" ? amount : -amount);
    }, 0);
}

function cashRevenueForSession(session, until = new Date()) {
  if (!session) return 0;
  const openedAt = dateFromSwift(session.openedAt);
  const cashMethodIDs = new Set(
    app.data.paymentMethods.filter((method) => method.kind === "Bar").map((method) => method.id)
  );
  return app.data.paymentRecords
    .filter((payment) => {
      const createdAt = dateFromSwift(payment.createdAt);
      return cashMethodIDs.has(payment.methodID)
        && createdAt
        && createdAt >= openedAt
        && createdAt <= until;
    })
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
}

function expectedCashForSession(session, until = new Date()) {
  return Number(session?.openingFloat || 0)
    + cashRevenueForSession(session, until)
    + netCashMovementsForSession(session, until);
}

function activePaymentMethods() {
  return (app.data?.paymentMethods || []).filter((method) => method.isEnabled !== false);
}

function counterCartTotal() {
  return app.counterCart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
}

function voucherStatus(voucher) {
  if (voucher.isActive === false) return { title: "Gesperrt", className: "red" };
  if (Number(voucher.remainingBalance || 0) <= 0) return { title: "Eingelöst", className: "" };
  return { title: "Aktiv", className: "green" };
}

function voucherCodePreview(configuration = app.data?.voucherConfiguration || {}) {
  const prefix = String(configuration.prefix || "GUT").trim().toUpperCase() || "GUT";
  const length = Math.max(4, Math.min(16, Number(configuration.length || 6)));
  const sample = configuration.style === "Nur Zahlen"
    ? "1234567890".slice(0, length)
    : configuration.style === "Nur Buchstaben"
      ? "ABCDEFGHJKLMNPQRSTUVWXYZ".slice(0, length)
      : "A7K2B9X4".slice(0, length);
  return configuration.usesSeparator === false ? `${prefix}${sample}` : `${prefix}-${sample}`;
}

function timeFromMinutes(minutes) {
  const value = Math.max(0, Math.min(23 * 60 + 59, Number(minutes || 0)));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function minutesFromTime(value, fallback) {
  const [hours, minutes] = String(value || "").split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return fallback;
  return Math.max(0, Math.min(23 * 60 + 59, hours * 60 + minutes));
}

function weekdayName(weekday) {
  return {
    1: "Sonntag",
    2: "Montag",
    3: "Dienstag",
    4: "Mittwoch",
    5: "Donnerstag",
    6: "Freitag",
    7: "Samstag"
  }[weekday] || "Tag";
}

function currentMember() {
  return (app.data?.team || []).find(
    (member) =>
      String(member.username || "").toLowerCase() ===
      String(app.workspace?.username || "").toLowerCase()
  );
}

function canManage() {
  return app.workspace?.role === "restaurant_manager";
}

async function enforceActiveMemberSession() {
  const member = currentMember();
  if (member && member.isActive === false) {
    toast("Zugang deaktiviert", "Dieser Mitarbeiterzugang wurde deaktiviert.", "error");
    await logout();
    throw new Error("Member access disabled");
  }
}

function routeAllowed(routeID) {
  const route = routes.find((item) => item.id === routeID);
  return Boolean(route?.roles.includes(app.workspace?.role));
}

function roleRouteList() {
  return routes.filter((route) => route.roles.includes(app.workspace?.role));
}

const CORE_NAV_ROUTES = ["overview", "tables", "orders", "counter", "reservations"];
// Seitenleiste am Computer: alle erlaubten Bereiche, in Gruppen sortiert.
const BZ_NAV_GROUPS = [
  ["Betrieb", ["overview", "tables", "orders", "counter", "reservations", "availability", "stations"]],
  ["Angebot", ["products", "vouchers", "extensions"]],
  ["Gäste", ["guests", "reviews"]],
  ["Team", ["team", "shifts", "chat"]],
  ["Auswertung", ["analytics", "reports", "payments"]],
  ["Konto", ["inbox", "settings"]]
];

function authHeaders(includeJSON = true) {
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${app.session?.access_token || SUPABASE_KEY}`
  };
  if (includeJSON) headers["Content-Type"] = "application/json";
  return headers;
}

async function parseResponse(response) {
  const text = await response.text();
  let value = null;
  if (text) {
    try {
      value = JSON.parse(text);
    } catch {
      value = text;
    }
  }
  if (!response.ok) {
    const message =
      value?.message ||
      value?.msg ||
      value?.error_description ||
      value?.hint ||
      `Anfrage fehlgeschlagen (${response.status})`;
    const failure = new Error(message);
    // A-31: DETAIL unterscheidet zweiten Faktor ("second_factor") und Gerätewechsel ("device_switch")
    failure.details = typeof value?.details === "string" ? value.details : "";
    throw failure;
  }
  return value;
}

// Öffentliche Abfragen (auch ohne Anmeldung freigegeben, z. B. Wartungsstatus beim Laden der Seite, Schritt 1 der
// Anmeldung, Dublettenprüfung): legen nie ein anonymes Konto an. Eine vorhandene Anmeldung wird mitgeschickt.
const PUBLIC_RPCS = new Set([
  "get_system_status", "get_current_legal_bundle", "get_team_member_login_requirement",
  "get_team_member_login_methods", "find_matching_active_restaurant", "is_email_available"
]);

async function rpc(name, parameters = {}) {
  if (!PUBLIC_RPCS.has(name)) await ensureSession();
  else if (app.session || readStoredSession()) await ensureSession({ anonymous: false }).catch(() => null);
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(parameters)
  });
  return parseResponse(response);
}

// Sitzungsdienst auf id.haviko.de (08.12.2026): erneuert serverseitig und hält den Refresh-Token in einem Cookie, das
// Skripte nicht lesen können (HttpOnly). Einfache Anfrage (text/plain), also ohne CORS-Vorabfrage. kind: "web" = diese
// Restaurant-Sitzung, "id" = haviko. ID. null = nicht erreichbar oder lokal; dann gilt der bisherige Weg.
const SESSION_API = "https://id.haviko.de/session/";
const SESSION_API_ON = window.location.protocol === "https:" && window.location.hostname.endsWith(".haviko.de");
async function sessionApi(action, kind, body = {}, keepalive = false) {
  if (!SESSION_API_ON) return null;
  try {
    const r = await fetch(SESSION_API + action, { method: "POST", credentials: "include", keepalive, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ kind, ...body }) });
    const v = await r.json().catch(() => null);
    return v ? { status: r.status, v } : null;
  } catch { return null; }
}
// Token vom Sitzungsdienst übernehmen: das Cookie hat er schon gesetzt, daraus den Rest (im Übergang auch den Refresh-Token)
function sessionFromApi(v, cookieName, previous) {
  let c = null;
  try { c = JSON.parse(readCookie(cookieName) || "null"); } catch { c = null; }
  return c && c.access_token === v.access_token ? c : { ...(previous || {}), access_token: v.access_token, expires_at: v.expires_at, token_type: "bearer" };
}

function saveSession(session) {
  app.session = session;
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  const sharedSession = {
    access_token: session?.access_token,
    refresh_token: session?.refresh_token,
    expires_at: session?.expires_at,
    expires_in: session?.expires_in,
    token_type: session?.token_type
  };
  document.cookie =
    `${SHARED_SESSION_COOKIE}=${encodeURIComponent(JSON.stringify(sharedSession))}; ` +
    "Max-Age=2592000; Path=/; Domain=.haviko.de; Secure; SameSite=Lax";
  if (sharedSession.access_token && sharedSession.refresh_token) {
    sessionApi("set", "web", { access_token: sharedSession.access_token, refresh_token: sharedSession.refresh_token, expires_at: sharedSession.expires_at }, true);
  }
}

function readCookie(name) {
  const prefix = `${name}=`;
  const item = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : null;
}

function readStoredSession() {
  // The shared Domain=.haviko.de cookie is the ONLY source read here on
  // purpose - localStorage is per-subdomain, so a session/logout on
  // login.haviko.de can never reach dashboard.haviko.de's own copy of it.
  // Trusting a per-origin localStorage copy as a fallback let a stale,
  // already-logged-out session on one subdomain keep looking valid on the
  // other forever, which was the direct cause of the login<->dashboard
  // infinite-redirect loop right after logging out.
  try {
    return JSON.parse(readCookie(SHARED_SESSION_COOKIE) || "null");
  } catch {
    return null;
  }
}

function saveLastRestaurant(restaurantID) {
  localStorage.setItem(LAST_RESTAURANT_KEY, restaurantID);
  document.cookie =
    `${SHARED_RESTAURANT_COOKIE}=${encodeURIComponent(restaurantID)}; ` +
    "Max-Age=2592000; Path=/; Domain=.haviko.de; Secure; SameSite=Lax";
}

function readLastRestaurant() {
  // Same reasoning as readStoredSession(): the shared cookie only, so both
  // subdomains always agree.
  return readCookie(SHARED_RESTAURANT_COOKIE);
}

function clearSession() {
  app.session = null;
  app.workspace = null;
  app.data = null;
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(LAST_RESTAURANT_KEY);
  document.cookie =
    `${SHARED_SESSION_COOKIE}=; Max-Age=0; Path=/; Domain=.haviko.de; Secure; SameSite=Lax`;
  document.cookie =
    `${SHARED_RESTAURANT_COOKIE}=; Max-Age=0; Path=/; Domain=.haviko.de; Secure; SameSite=Lax`;
}

async function createAnonymousSession() {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ data: { client: "servora-web" } })
  });
  const session = await parseResponse(response);
  session.expires_at = Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
  saveSession(session);
  return session;
}

async function refreshSession(refreshToken) {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ refresh_token: refreshToken })
    }
  );
  const session = await parseResponse(response);
  session.expires_at = Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
  saveSession(session);
  return session;
}

async function ensureSession({ anonymous = !IS_DASHBOARD_HOST } = {}) {
  if (!app.session) {
    app.session = readStoredSession();
  }
  if (
    app.session?.access_token &&
    Number(app.session.expires_at || 0) > Math.floor(Date.now() / 1000) + 60
  ) {
    return app.session;
  }
  // Erst der Sitzungsdienst (nimmt immer den neuesten Stand aus den Cookies), sonst wie bisher selbst erneuern
  const api = await sessionApi("token", "web");
  if (api?.status === 200 && api.v?.access_token) {
    app.session = sessionFromApi(api.v, SHARED_SESSION_COOKIE, app.session);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(app.session));
    return app.session;
  }
  if (app.session?.refresh_token) {
    try {
      return await refreshSession(app.session.refresh_token);
    } catch {
      clearSession();
    }
  }
  // Anonymes Konto nur, wo es gebraucht wird (Anmeldung, Registrierung, Freigabe, Passwort zurücksetzen),
  // nie beim Laden der Seite und nie im Dashboard.
  if (!anonymous) throw new Error("Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.");
  return createAnonymousSession();
}

function defaultState(session) {
  const ownerID = uuid();
  return {
    restaurantName: session.restaurant_name,
    restaurantCode: session.restaurant_code,
    tables: [],
    areas: [],
    hiddenAreas: [],
    products: [],
    categories: ["Speisen"],
    categoryColors: { Speisen: "blue" },
    categoryParents: {},
    kitchenOperatingMode: "digitalKitchen",
    stations: [
      {
        id: uuid(),
        name: "Küche",
        icon: "flame",
        defaultMode: "digital",
        accessUsername: null,
        colorName: "orange",
        isActive: true,
        warningMinutes: 12,
        printerID: null
      }
    ],
    team: [
      {
        id: ownerID,
        name: session.display_name,
        role: "Restaurantleitung",
        phone: "",
        username: session.username
      }
    ],
    devices: [],
    currentMemberID: ownerID,
    tickets: [],
    reservations: [],
    guestReviews: [],
    tableOrders: {},
    tableSaleItems: {},
    tableRevenue: {},
    tablePaidAmounts: {},
    activeShiftStart: null,
    activeBreakStart: null,
    accumulatedBreak: 0,
    shiftRecords: [],
    scheduledShifts: [],
    shiftRequests: [],
    absenceRequests: [],
    paymentMethods: [
      { id: uuid(), name: "Barzahlung", kind: "Bar", isEnabled: true, isBuiltIn: true },
      { id: uuid(), name: "Kartenzahlung", kind: "Karte", isEnabled: true, isBuiltIn: true },
      { id: uuid(), name: "Gutschein", kind: "Gutschein", isEnabled: true, isBuiltIn: true }
    ],
    paymentRecords: [],
    counterSales: [],
    vouchers: [],
    voucherConfiguration: {
      style: "Buchstaben + Zahlen",
      prefix: "GUT",
      length: 6,
      usesSeparator: true
    },
    printers: [],
    printJobs: [],
    onlineBookingConfiguration: defaultOnlineBookingConfiguration(session),
    servoraPlusEntitlement: {
      restaurantID: session.restaurant_id,
      plan: "free",
      accessSource: "free",
      isActive: false,
      validUntil: null,
      grantedAt: null,
      grantedBy: null
    },
    fiscalConfiguration: {
      receiptPrefix: "SV",
      nextReceiptSequence: 1,
      isTestMode: true,
      fiscalizationState: "notConfigured",
      cashRegisterSerialNumber: null,
      tseSerialNumber: null,
      tseCertificateID: null,
      dsfinvKVersion: "2.4"
    },
    fiscalReceipts: [],
    cashDaySessions: [],
    cashMovements: [],
    fiscalAuditEvents: [],
    inboxNotifications: []
  };
}

function defaultOnlineBookingConfiguration(session = {}) {
  const publicID = session.restaurant_id || session.restaurantId || uuid();
  const restaurantName =
    session.restaurant_name || session.restaurantName || "Restaurant";
  return {
    publicID,
    restaurant: {
      id: uuid(),
      slug: String(restaurantName)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      name: restaurantName,
      description: "",
      restaurantType: "Restaurant",
      address: "",
      phone: "",
      email: "",
      website: "",
      directions: "",
      openingHoursText: "",
      languageCode: "de",
      logoData: null,
      titleImageData: null,
      settings: {
        bookingEnabled: false,
        automaticConfirmation: true,
        standardDurationMinutes: 90,
        minimumLeadMinutes: 120,
        maximumAdvanceDays: 90,
        maximumPartySize: 10,
        allowsSameDay: true,
        bufferMinutes: 15,
        slotIntervalMinutes: 15,
        dayAvailability: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
          id: weekday,
          isOpen: weekday !== 2,
          windows: [{
            id: uuid(),
            startMinutes: 18 * 60,
            endMinutes: 21 * 60
          }]
        })),
        allowedAreas: [],
        allowsAreaPreference: true,
        allowsConcreteTable: false,
        cancellationHours: 24,
        latestArrivalMinutes: 15,
        waitlistEnabled: true,
        maximumWaitlistEntriesPerSlot: 20,
        blockedPeriods: [],
        clockInRequiresLocation: false,
        clockInLatitude: null,
        clockInLongitude: null,
        clockInRadiusMeters: 150,
        allowsManagerLocationOverride: true,
        fieldVisibility: {
          Vorname: "Pflichtfeld",
          Nachname: "Pflichtfeld",
          "E-Mail-Adresse": "Pflichtfeld",
          Telefonnummer: "Optional",
          Adresse: "Optional",
          Hinweise: "Optional",
          "Freiwillige Allergiehinweise": "Optional"
        }
      }
    }
  };
}

function pairsToObject(value) {
  if (Array.isArray(value)) {
    const result = {};
    for (let i = 0; i < value.length - 1; i += 2) {
      result[value[i]] = value[i + 1];
    }
    return result;
  }
  if (value && typeof value === "object") return value;
  return {};
}

function objectToPairs(value) {
  if (Array.isArray(value)) return value;
  return Object.entries(value || {}).flatMap(([key, val]) => [key, val]);
}

function patchForRPC(patch) {
  const outgoingPatch = { ...patch };
  for (const key of ["tableOrders", "tableSaleItems", "tableRevenue", "tablePaidAmounts"]) {
    if (key in outgoingPatch) outgoingPatch[key] = objectToPairs(outgoingPatch[key]);
  }
  return outgoingPatch;
}

function queuedMutations() {
  try {
    return JSON.parse(localStorage.getItem(WEB_MUTATION_QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeQueuedMutations(queue) {
  if (queue.length) localStorage.setItem(WEB_MUTATION_QUEUE_KEY, JSON.stringify(queue));
  else localStorage.removeItem(WEB_MUTATION_QUEUE_KEY);
}

function applyLocalPatch(patch) {
  app.data = normalizeState({ ...(app.data || {}), ...patch });
  app.updatedAt = `local-${Date.now()}`;
  render();
}

function queuePatchForSync(patch, message) {
  const queue = queuedMutations();
  queue.push({
    id: uuid(),
    restaurantID: app.workspace?.restaurantId || null,
    patch,
    message,
    queuedAt: new Date().toISOString()
  });
  writeQueuedMutations(queue);
  applyLocalPatch(patch);
  setSyncState("error", `${queue.length} offline`);
  const banner = $("offline-banner");
  banner.textContent = `${queue.length} Änderung${queue.length === 1 ? "" : "en"} warten auf Synchronisierung.`;
  banner.classList.remove("hidden");
  toast("Offline vorgemerkt", "Die Änderung wird bei Wiederverbindung synchronisiert.", "success");
  return true;
}

async function flushQueuedMutations() {
  if (app.isFlushingQueue || !navigator.onLine || !app.workspace?.restaurantId) return;
  let queue = queuedMutations().filter((item) => item.restaurantID === app.workspace.restaurantId);
  if (!queue.length) return;
  app.isFlushingQueue = true;
  setSyncState("saving", `${queue.length} wartet`);
  try {
    await loadWorkspace(app.workspace.restaurantId);
    queue = queuedMutations().filter((item) => item.restaurantID === app.workspace.restaurantId);
    while (queue.length) {
      const mutation = queue[0];
      const result = await rpc("web_patch_restaurant_state", {
        p_restaurant_id: app.workspace.restaurantId,
        p_patch: patchForRPC(mutation.patch),
        p_expected_updated_at: app.updatedAt
      });
      app.data = normalizeState(result.state);
      app.updatedAt = result.updatedAt;
      await enforceActiveMemberSession();
      const remaining = queuedMutations().filter((item) => item.id !== mutation.id);
      writeQueuedMutations(remaining);
      queue = remaining.filter((item) => item.restaurantID === app.workspace.restaurantId);
    }
    setSyncState("ready", "Aktuell");
    $("offline-banner").classList.add("hidden");
    toast("Synchronisiert", "Offline-Änderungen wurden übertragen.", "success");
    render();
  } catch (error) {
    if (String(error?.message || "").includes("STATE_CONFLICT")) {
      await loadWorkspace(app.workspace.restaurantId);
      setSyncState("error", "Konflikt");
      toast("Konflikt", "Offline-Änderungen wurden nicht automatisch gemerged. Prüfe den aktuellen Stand und speichere erneut.", "error");
    } else {
      setSyncState("error", "Wartet");
      const banner = $("offline-banner");
      banner.textContent = "Offline-Änderungen warten weiter auf Synchronisierung.";
      banner.classList.remove("hidden");
    }
  } finally {
    app.isFlushingQueue = false;
  }
}

function normalizeState(state = {}) {
  return {
    restaurantName: state.restaurantName || app.workspace?.restaurantName || "Restaurant",
    restaurantCode: state.restaurantCode || app.workspace?.restaurantCode || "",
    tables: state.tables || [],
    areas: state.areas || [],
    hiddenAreas: state.hiddenAreas || [],
    products: state.products || [],
    categories: state.categories?.length ? state.categories : ["Speisen"],
    categoryColors: state.categoryColors || { Speisen: "blue" },
    categoryParents: state.categoryParents || {},
    kitchenOperatingMode:
      state.kitchenOperatingMode ||
      inferKitchenOperatingMode(state.stations || []),
    stations: state.stations || [],
    team: state.team || [],
    devices: state.devices || [],
    currentMemberID: state.currentMemberID || null,
    tickets: state.tickets || [],
    reservations: state.reservations || [],
    guestReviews: state.guestReviews || [],
    tableOrders: pairsToObject(state.tableOrders),
    tableSaleItems: pairsToObject(state.tableSaleItems),
    tableRevenue: pairsToObject(state.tableRevenue),
    tablePaidAmounts: pairsToObject(state.tablePaidAmounts),
    activeShiftStart: state.activeShiftStart ?? null,
    activeBreakStart: state.activeBreakStart ?? null,
    accumulatedBreak: state.accumulatedBreak || 0,
    shiftRecords: state.shiftRecords || [],
    scheduledShifts: state.scheduledShifts || [],
    shiftRequests: state.shiftRequests || [],
    absenceRequests: state.absenceRequests || [],
    paymentMethods: state.paymentMethods || [],
    paymentRecords: state.paymentRecords || [],
    counterSales: state.counterSales || [],
    vouchers: state.vouchers || [],
    companies: state.companies || [],
    voucherConfiguration: state.voucherConfiguration || {
      style: "Buchstaben + Zahlen",
      prefix: "GUT",
      length: 6,
      usesSeparator: true
    },
    printers: state.printers || [],
    printJobs: state.printJobs || [],
    onlineBookingConfiguration:
      state.onlineBookingConfiguration ||
      defaultOnlineBookingConfiguration(app.workspace || {}),
    servoraPlusEntitlement: state.servoraPlusEntitlement || null,
    fiscalConfiguration: state.fiscalConfiguration || {
      receiptPrefix: "SV",
      nextReceiptSequence: 1,
      isTestMode: true,
      fiscalizationState: "notConfigured"
    },
    fiscalReceipts: state.fiscalReceipts || [],
    cashDaySessions: state.cashDaySessions || [],
    cashMovements: state.cashMovements || [],
    fiscalAuditEvents: state.fiscalAuditEvents || [],
    inboxNotifications: state.inboxNotifications || [],
    notificationConfiguration: state.notificationConfiguration || {
      inAppBannersEnabled: true,
      reservationNotifications: true,
      shiftNotifications: true,
      cashDayNotifications: true,
      quietHoursEnabled: false,
      quietHoursStartMinutes: 22 * 60,
      quietHoursEndMinutes: 7 * 60
    },
    loyaltyConfiguration: state.loyaltyConfiguration || {
      enabled: false,
      visitsRequired: 5,
      rewardKind: "freeProduct",
      voucherValue: 10,
      discountPercentage: 10,
      freeProductName: "Gratis Dessert"
    },
    digitalReceiptConfiguration: state.digitalReceiptConfiguration || {
      enabled: false,
      tipLinkURL: ""
    }
  };
}

async function initializeRestaurantState(session) {
  const initial = defaultState(session);
  const result = await rpc("web_initialize_restaurant_state", {
    p_restaurant_id: session.restaurant_id,
    p_state: initial
  });
  return result;
}

async function loadWorkspace(restaurantID = null) {
  if (app.isLoggingOut) return;
  setSyncState("saving", "Wird geladen");
  const result = await rpc("web_get_restaurant_workspace", {
    p_restaurant_id: restaurantID
  });
  if (app.isLoggingOut) return;
  if (!result?.restaurantId) throw new Error("Kein Restaurantzugang gefunden.");
  app.workspace = result;
  app.data = normalizeState(result.state);
  app.updatedAt = result.updatedAt;
  await enforceActiveMemberSession();
  saveLastRestaurant(result.restaurantId);
  showWorkspace();
  setSyncState("ready", "Aktuell");
}

function redirectToDashboardIfOnLoginHost() {
  if (IS_LOGIN_HOST) window.location.replace(DASHBOARD_URL);
}

async function checkSessionStillValid() {
  if (!app.workspace?.restaurantId || app.isLoggingOut) return;
  try {
    const result = await rpc("web_get_restaurant_workspace", {
      p_restaurant_id: app.workspace.restaurantId
    });
    if (!result?.restaurantId) {
      toast(
        "Abgemeldet",
        "Du hast dich an einem anderen Gerät angemeldet. Diese Sitzung wurde beendet.",
        "error"
      );
      clearSession();
      if (IS_DASHBOARD_HOST) {
        window.location.replace(LOGIN_URL);
      } else {
        showAuth();
      }
    } else if (
      result.updatedAt
      && result.updatedAt !== app.updatedAt
      && !queuedMutations().some((item) => item.restaurantID === app.workspace.restaurantId)
    ) {
      app.workspace = result;
      app.data = normalizeState(result.state);
      app.updatedAt = result.updatedAt;
      await enforceActiveMemberSession();
      setSyncState("ready", "Aktualisiert");
      render();
    }
  } catch {
    /* transient network errors shouldn't force a logout */
  }
}

async function savePatch(patch, message = "Gespeichert") {
  if (!navigator.onLine) {
    return queuePatchForSync(patch, message);
  }
  setSyncState("saving", "Synchronisiert");
  try {
    const result = await rpc("web_patch_restaurant_state", {
      p_restaurant_id: app.workspace.restaurantId,
      p_patch: patchForRPC(patch),
      p_expected_updated_at: app.updatedAt
    });
    app.data = normalizeState(result.state);
    app.updatedAt = result.updatedAt;
    await enforceActiveMemberSession();
    setSyncState("ready", "Aktuell");
    toast("Erledigt", message, "success");
    render();
    return true;
  } catch (error) {
    if (error.message.includes("STATE_CONFLICT")) {
      await loadWorkspace(app.workspace.restaurantId);
      toast(
        "Daten wurden aktualisiert",
        "Eine andere haviko.-Instanz war schneller. Der aktuelle Stand wurde neu geladen.",
        "error"
      );
    } else {
      setSyncState("error", "Fehler");
      if (navigator.onLine && /network|fetch|failed|timeout|timed out/i.test(String(error?.message || ""))) {
        queuePatchForSync(patch, message);
        setSyncState("error", "Backend nicht erreichbar");
        return true;
      }
      toast("Nicht gespeichert", friendlyError(error), "error");
    }
    return false;
  }
}

function friendlyError(error) {
  const message = String(error?.message || "Unbekannter Fehler");
  if (message.includes("approval_required")) {
    if (String(error?.details || "").includes("second_factor")) {
      return "Für dieses Konto ist eine zusätzliche Bestätigung aktiv. Melde dich auf login.haviko.de an und bestätige dort mit Code, Authenticator oder in der haviko.-App.";
    }
    return "Dieses Konto ist auf einem anderen Gerät angemeldet. Melde dich auf login.haviko.de an und bestätige den Wechsel in der haviko.-App.";
  }
  if (message.includes("Invalid restaurant credentials")) {
    return "Restaurantkennung, Name oder Passwort stimmen nicht.";
  }
  if (message.includes("Anonymous sign-ins are disabled")) {
    return "Anonyme Supabase-Anmeldung ist noch nicht aktiviert.";
  }
  if (message.includes("Failed to fetch")) {
    return "haviko. konnte den Server nicht erreichen.";
  }
  if (message.includes("Access denied")) {
    return "Deine Rolle darf diese Aktion nicht ausführen.";
  }
  return message;
}

function setSyncState(kind, text) {
  const element = $("sync-state");
  if (!element) return;
  element.classList.toggle("saving", kind === "saving");
  element.classList.toggle("error", kind === "error");
  element.querySelector("span").textContent = text;
}

function blockOperationalAction() {
  if (navigator.onLine) return false;
  toast("Keine Verbindung", "Platzieren, Bonieren und Bezahlen brauchen eine Internetverbindung.", "error");
  return true;
}

function toast(title, message, type = "success") {
  const item = document.createElement("div");
  item.className = "toast no-icon";
  item.innerHTML = `
    <div><strong>${escapeHTML(title)}</strong><span>${escapeHTML(message)}</span></div>
    <button type="button" aria-label="Hinweis schließen">${bzIcon("close")}</button>
  `;
  item.querySelector("button").addEventListener("click", () => item.remove());
  $("toast-region").append(item);
  setTimeout(() => item.remove(), 4500);
}

function showAuth() {
  document.title = "Anmelden | haviko.";
  document.body.classList.remove("is-booting");
  $("boot-shell")?.classList.add("hidden");
  $("auth-shell").classList.remove("hidden");
  $("app-shell").classList.add("hidden");
}

function showWorkspace() {
  document.body.classList.remove("is-booting");
  $("boot-shell")?.classList.add("hidden");
  $("auth-shell").classList.add("hidden");
  $("app-shell").classList.remove("hidden");
  $("restaurant-name").textContent = app.data.restaurantName;
  $("restaurant-code").textContent = app.workspace.restaurantCode;
  $("restaurant-role").textContent = roleTitles[app.workspace.role] || app.workspace.role;
  $("sidebar-user-name").textContent = app.workspace.displayName;
  $("sidebar-user-role").textContent = roleTitles[app.workspace.role] || app.workspace.role;
  const requestedRoute = routeFromLocation();
  if (requestedRoute && routeAllowed(requestedRoute)) app.route = requestedRoute;
  if (!routeAllowed(app.route)) app.route = roleRouteList()[0]?.id || "overview";
  buildNavigation();
  render();
  syncRouteURL("replace");
}

function routeCount(route) {
  if (route.id === "orders") {
    return app.data.tickets.filter((ticket) => !["Serviert", "Abgebrochen"].includes(ticket.status)).length + (app.qrOrders?.length || 0);
  }
  if (route.id === "reservations") {
    return app.data.reservations.filter(
      (reservation) =>
        sameDay(reservation.time) &&
        ["Zu bestätigen", "Geplant", "Platziert", "Warteliste"].includes(reservation.status)
    ).length;
  }
  if (route.id === "reviews") return app.reviews.length || app.data.guestReviews.length;
  if (route.id === "shifts" && canManage()) return (app.data.shiftRequests || []).filter((request) => request.status === "Offen").length;
  return 0;
}

function navButton(route, mobile = false) {
  const count = routeCount(route);
  const mobileTitles = {
    overview: "Start",
    tables: "Tische",
    orders: "Bons",
    reservations: "Reserv.",
    shifts: "Schicht",
    more: "Mehr"
  };
  const title = mobile ? (mobileTitles[route.id] || route.title) : route.title;
  return `
    <button class="nav-button ${app.route === route.id ? "selected" : ""}"
      type="button" data-route="${escapeHTML(route.id)}" aria-current="${app.route === route.id ? "page" : "false"}" aria-label="${escapeHTML(route.title)}">
      ${bzIcon(BZ_ROUTE_ICONS[route.id] || "grid", "nav-ic")}
      <span class="nav-label">${escapeHTML(title)}</span>
      ${count && !mobile ? `<span class="nav-count">${count}</span>` : ""}
    </button>
  `;
}

function buildNavigation() {
  const allowed = roleRouteList();
  const core = CORE_NAV_ROUTES.map((id) => allowed.find((route) => route.id === id)).filter(Boolean);
  const tucked = allowed.filter((route) => !core.some((item) => item.id === route.id));
  const desktopItems = tucked.length ? [...core, { id: "more-desktop", title: "Mehr", roles: [] }] : core;
  void desktopItems;
  $("desktop-navigation").innerHTML = BZ_NAV_GROUPS.map(([title, ids]) => {
    const items = ids.map((id) => allowed.find((route) => route.id === id)).filter(Boolean);
    return items.length ? `<p class="bz-nav-group">${escapeHTML(title)}</p>${items.map((route) => navButton(route)).join("")}` : "";
  }).join("") + allowed.filter((route) => !BZ_NAV_GROUPS.some(([, ids]) => ids.includes(route.id))).map((route) => navButton(route)).join("");
  const preferred = ["overview", "tables", "orders", "reservations", "shifts"];
  const mobileRoutes = preferred
    .map((id) => allowed.find((route) => route.id === id))
    .filter(Boolean)
    .slice(0, 4);
  const remaining = allowed.filter((route) => !mobileRoutes.some((item) => item.id === route.id));
  if (remaining.length) {
    mobileRoutes.push({ id: "more", title: "Mehr", roles: [] });
  } else {
    mobileRoutes.push(...allowed.filter((route) => !mobileRoutes.includes(route)).slice(0, 5 - mobileRoutes.length));
  }
  const pillIDs = ["overview", "tables", "counter", "orders"].filter((id) => allowed.some((route) => route.id === id));
  const pillRoutes = pillIDs.map((id) => allowed.find((route) => route.id === id));
  pillRoutes.push({ id: "more", title: "Mehr", roles: [] });
  $("mobile-navigation").innerHTML = `
    <button class="bz-round" type="button" data-route="more" aria-label="Suchen">${bzIcon("search")}</button>
    <div class="bz-pill">${pillRoutes.map((route) => navButton(route, true)).join("")}</div>
    ${allowed.some((route) => route.id === "chat")
      ? `<button class="bz-round bz-haviki" type="button" data-route="chat" aria-label="Chat">${bzIcon("chat")}</button>`
      : ""}`;
  void mobileRoutes;
}

function navigate(routeID, options = {}) {
  if (routeID === "more") {
    showMoreNavigation();
    return;
  }
  if (routeID === "more-desktop") {
    showHiddenDesktopNavigation();
    return;
  }
  if (!routeAllowed(routeID)) return;
  app.route = routeID;
  syncRouteURL(options.historyMode || "push");
  buildNavigation();
  render();
  window.scrollTo({
    top: 0,
    behavior: options.smooth === false ? "auto" : "smooth"
  });
}

function render() {
  const route = routes.find((item) => item.id === app.route);
  document.title = `${route?.title || "Dashboard"} | haviko.`;
  document.body.dataset.bzRoute = app.route;
  $("page-title").textContent = route?.title || "haviko.";
  switch (app.route) {
    case "tables": renderTables(); break;
    case "orders": renderOrders(); break;
    case "counter": renderCounter(); break;
    case "vouchers": renderVouchers(); break;
    case "extensions": renderExtensions(); break;
    case "reservations": renderReservations(); break;
    case "availability": renderAvailability(); break;
    case "guests": renderGuests(); break;
    case "products": renderProducts(); break;
    case "team": renderTeam(); break;
    case "shifts": renderShifts(); break;
    case "chat": renderTeamChat(); break;
    case "analytics": renderAnalytics(); break;
    case "reviews": renderReviews(); break;
    case "reports": renderReports(); break;
    case "inbox": renderInbox(); break;
    case "stations": renderStations(); break;
    case "payments": renderPayments(); break;
    case "settings": renderSettings(); break;
    default: renderOverview();
  }
}

function metric(title, value, note) {
  return `
    <article class="metric">
      <div class="metric-head"><span>${escapeHTML(title)}</span></div>
      <strong>${escapeHTML(value)}</strong>
      <small>${escapeHTML(note)}</small>
    </article>
  `;
}

function dashboardMetric(route, title, value, note, tone = "") {
  const isAllowed = routeAllowed(route);
  const tag = isAllowed ? "button" : "article";
  const attrs = isAllowed ? `type="button" data-route="${escapeHTML(route)}"` : "";
  return `
    <${tag} class="metric dashboard-metric ${tone}" ${attrs}>
      <div class="metric-head"><span>${escapeHTML(title)}</span>${isAllowed ? `<small>Öffnen</small>` : ""}</div>
      <strong>${escapeHTML(value)}</strong>
      <small>${escapeHTML(note)}</small>
    </${tag}>
  `;
}

function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function germanHolidays(year) {
  const easter = easterSunday(year);
  const offset = (days) => { const d = new Date(easter); d.setDate(d.getDate() + days); return d; };
  return [
    { name: "Neujahr", date: new Date(year, 0, 1) },
    { name: "Karfreitag", date: offset(-2) },
    { name: "Ostersonntag", date: easter },
    { name: "Ostermontag", date: offset(1) },
    { name: "Tag der Arbeit", date: new Date(year, 4, 1) },
    { name: "Christi Himmelfahrt", date: offset(39) },
    { name: "Pfingstmontag", date: offset(50) },
    { name: "Tag der Deutschen Einheit", date: new Date(year, 9, 3) },
    { name: "1. Weihnachtstag", date: new Date(year, 11, 25) },
    { name: "2. Weihnachtstag", date: new Date(year, 11, 26) }
  ];
}

function upcomingHoliday(days = 7) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const horizon = new Date(today.getTime() + days * 86400000);
  const years = new Set([today.getFullYear(), horizon.getFullYear()]);
  const candidates = [...years].flatMap((year) => germanHolidays(year));
  return candidates
    .filter((holiday) => holiday.date >= today && holiday.date <= horizon)
    .sort((a, b) => a.date - b.date)[0] || null;
}

// Last 7 days vs the 7 days before that - a lightweight week-over-week
// trend for the Start tab, distinct from the deeper renderAnalytics()/
// renderReports() screens which cover much longer ranges.
function weeklyRevenueTrend() {
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    const total = app.data.paymentRecords
      .filter((payment) => sameDay(payment.createdAt, localDateInput(day)))
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    days.push({ date: day, total });
  }
  const thisWeekTotal = days.reduce((sum, day) => sum + day.total, 0);
  let lastWeekTotal = 0;
  for (let offset = 13; offset >= 7; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    lastWeekTotal += app.data.paymentRecords
      .filter((payment) => sameDay(payment.createdAt, localDateInput(day)))
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  }
  const changePercent = lastWeekTotal > 0
    ? Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100)
    : (thisWeekTotal > 0 ? 100 : 0);
  return { days, thisWeekTotal, lastWeekTotal, changePercent };
}

function renderWeeklyTrendSection() {
  const trend = weeklyRevenueTrend();
  const maxDay = Math.max(1, ...trend.days.map((day) => day.total));
  const changeLabel = trend.changePercent > 0 ? `+${trend.changePercent}%` : `${trend.changePercent}%`;
  const changeClass = trend.changePercent > 0 ? "green" : trend.changePercent < 0 ? "red" : "";
  return `
    <section class="section">
      <header class="section-header"><div><h2>Woche im Vergleich</h2><span>Letzte 7 Tage vs. die 7 Tage davor</span></div>${canManage() ? `<span class="badge ${changeClass}">${changeLabel}</span>` : ""}</header>
      <div class="section-body">
        ${canManage() ? `
          <div class="sparkline">
            ${trend.days.map((day) => `
              <div class="sparkline-bar" style="--bar-height:${Math.max(4, Math.round((day.total / maxDay) * 100))}%" title="${escapeHTML(formatDate(day.date, { dateStyle: "medium" }))}: ${escapeHTML(formatCurrency(day.total))}">
                <span>${day.date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")}</span>
              </div>`).join("")}
          </div>
          <div class="compact-list">
            ${settingStatus("Diese Woche", formatCurrency(trend.thisWeekTotal), true)}
            ${settingStatus("Vorherige Woche", formatCurrency(trend.lastWeekTotal), true)}
          </div>
        ` : `<p class="field-hint">Umsatzvergleich ist nur für die Restaurantleitung sichtbar.</p>`}
      </div>
    </section>`;
}

// ---------- Startseite: Cockpit (Zeitraum, Kennzahlen, Live-Betrieb, Suche) ----------
const BZ_OVERVIEW_PERIODS = [["today", "Heute"], ["7", "7 Tage"], ["30", "30 Tage"], ["year", "Jahr"]];

function bzOverviewKey(name) {
  return `haviko.web.overview.${app.workspace?.restaurantId || app.workspace?.restaurant_id || "local"}.${name}`;
}

function bzOverviewPeriod() {
  const stored = localStorage.getItem(bzOverviewKey("period"));
  return BZ_OVERVIEW_PERIODS.some(([id]) => id === stored) ? stored : "today";
}

function bzOverviewRanges(period, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const day = (yy, mm, dd) => new Date(yy, mm, dd);
  const tomorrow = day(y, m, d + 1);
  // Vergleich immer bis zur gleichen Uhrzeit, damit ein halber Tag nicht gegen einen ganzen Tag steht.
  const sameTime = (days) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, now.getHours(), now.getMinutes(), now.getSeconds());
  switch (period) {
    case "7": return { range: [day(y, m, d - 6), tomorrow], compare: [day(y, m, d - 13), sameTime(7)], compareLabel: "Vorwoche" };
    case "30": return { range: [day(y, m, d - 29), tomorrow], compare: [day(y, m, d - 59), sameTime(30)], compareLabel: "Vorherige 30 Tage" };
    case "year": return { range: [day(y, 0, 1), tomorrow], compare: [day(y - 1, 0, 1), new Date(y - 1, m, d, now.getHours(), now.getMinutes(), now.getSeconds())], compareLabel: "Vorjahr bis heute" };
    default: return {
      range: [day(y, m, d), tomorrow],
      compare: [day(y, m, d - 7), sameTime(7)],
      compareLabel: `${formatDate(day(y, m, d - 7), { weekday: "long" })} letzte Woche`
    };
  }
}

function bzPaymentsIn(range) {
  return (app.data.paymentRecords || []).filter((payment) => statInRange(dateFromSwift(payment.createdAt), range));
}

function bzSumIn(from, to) {
  return bzPaymentsIn([from, to]).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
}

// Verlauf fuer die Kurve: heute kumuliert pro Stunde, sonst pro Tag oder Monat.
function bzOverviewSeries(period, ranges) {
  const now = new Date();
  if (period === "today") {
    const [from] = ranges.range;
    const [compareFrom] = ranges.compare;
    const hours = [...bzPaymentsIn(ranges.range), ...bzPaymentsIn(ranges.compare)]
      .map((payment) => dateFromSwift(payment.createdAt).getHours());
    const startHour = Math.max(0, Math.min(10, ...hours));
    const endHour = Math.min(24, Math.max(23, ...hours.map((hour) => hour + 1)));
    const slots = endHour - startHour;
    const at = (base, hour) => { const date = new Date(base); date.setHours(hour, 0, 0, 0); return date; };
    const prev = [];
    const cur = [];
    for (let i = 0; i <= slots; i += 1) {
      prev.push([i, bzSumIn(compareFrom, at(compareFrom, startHour + i))]);
      const slotTime = at(from, startHour + i);
      if (slotTime <= now) cur.push([i, bzSumIn(from, slotTime)]);
    }
    const nowIndex = (now.getHours() + now.getMinutes() / 60) - startHour;
    if (nowIndex > 0 && nowIndex < slots) cur.push([nowIndex, bzSumIn(from, now)]);
    if (!cur.length) cur.push([0, 0]);
    const labels = [];
    for (let i = 0; i <= slots; i += Math.max(1, Math.round(slots / 6))) labels.push([i, `${startHour + i} Uhr`]);
    return { slots, cur, prev, labels };
  }
  if (period === "year") {
    const year = ranges.range[0].getFullYear();
    const months = now.getMonth() + 1;
    const cur = [];
    const prev = [];
    for (let i = 0; i < months; i += 1) {
      cur.push([i, bzSumIn(new Date(year, i, 1), new Date(Math.min(new Date(year, i + 1, 1), ranges.range[1])))]);
      prev.push([i, bzSumIn(new Date(year - 1, i, 1), new Date(Math.min(new Date(year - 1, i + 1, 1), ranges.compare[1])))]);
    }
    const labels = cur.map(([i]) => [i, new Date(year, i, 1).toLocaleDateString("de-DE", { month: "short" })]);
    return { slots: Math.max(1, months - 1), cur, prev, labels };
  }
  const days = Math.round((ranges.range[1] - ranges.range[0]) / 86400000);
  const cur = [];
  const prev = [];
  for (let i = 0; i < days; i += 1) {
    const a = new Date(ranges.range[0].getFullYear(), ranges.range[0].getMonth(), ranges.range[0].getDate() + i);
    const b = new Date(ranges.compare[0].getFullYear(), ranges.compare[0].getMonth(), ranges.compare[0].getDate() + i);
    cur.push([i, bzSumIn(a, new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1))]);
    prev.push([i, bzSumIn(b, new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1))]);
  }
  const step = days > 10 ? Math.ceil(days / 6) : 1;
  const labels = [];
  for (let i = 0; i < days; i += step) {
    const date = new Date(ranges.range[0].getFullYear(), ranges.range[0].getMonth(), ranges.range[0].getDate() + i);
    labels.push([i, date.toLocaleDateString("de-DE", days > 10 ? { day: "numeric", month: "short" } : { weekday: "short" })]);
  }
  return { slots: Math.max(1, days - 1), cur, prev, labels };
}

function bzSmoothPath(points) {
  if (!points.length) return "";
  let path = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    path += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return path;
}

function bzOverviewChart(series, compareLabel, periodLabel) {
  const w = 800, h = 170, pad = 8;
  const max = Math.max(1, ...series.cur.map((p) => p[1]), ...series.prev.map((p) => p[1]));
  // Drei Hilfslinien mit runden Werten (z. B. 500 / 1.000 / 1.500 €).
  const raw = max / 3;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * magnitude).find((v) => v >= raw) || raw;
  const nice = step * 3;
  const x = (i) => pad + (i / series.slots) * (w - pad * 2);
  const y = (v) => h - pad - (v / nice) * (h - pad * 2);
  const cur = series.cur.map(([i, v]) => [x(i), y(v)]);
  const prev = series.prev.map(([i, v]) => [x(i), y(v)]);
  const line = bzSmoothPath(cur);
  const last = cur[cur.length - 1];
  const area = cur.length > 1 ? `${line} L${last[0].toFixed(1)},${h - pad} L${cur[0][0].toFixed(1)},${h - pad} Z` : "";
  const grid = [1, 2, 3].map((n) => `<line x1="0" x2="${w}" y1="${y((nice / 3) * n)}" y2="${y((nice / 3) * n)}" />`).join("");
  const ylabels = [1, 2, 3].map((n) => `<span style="top:${(y((nice / 3) * n) / h) * 100}%">${escapeHTML(formatCurrency((nice / 3) * n).replace(/,00\s?€/, " €"))}</span>`).join("");
  const axis = series.labels.map(([i, text]) => `<span style="left:${(x(i) / w) * 100}%">${escapeHTML(text)}</span>`).join("");
  return `<div class="bz-chart">
    <div class="bz-plot"><div class="bz-ylabels">${ylabels}</div>
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Umsatzverlauf ${escapeHTML(periodLabel)}">
      <defs><linearGradient id="bzfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3ddc97" stop-opacity=".35"/><stop offset="1" stop-color="#3ddc97" stop-opacity="0"/></linearGradient></defs>
      <g class="grid">${grid}</g>
      ${prev.length > 1 ? `<path class="prev" d="${bzSmoothPath(prev)}"/>` : ""}
      ${area ? `<path class="area" d="${area}" fill="url(#bzfill)"/>` : ""}
      <path class="line" d="${line}"/>
    </svg>${last ? `<i class="bz-dot" style="left:${(last[0] / w) * 100}%;top:${(last[1] / h) * 100}%"></i>` : ""}</div>
    <div class="bz-axis2">${axis}</div>
    <div class="bz-legend"><span><i></i>${escapeHTML(periodLabel)}</span><span><i class="p"></i>${escapeHTML(compareLabel)}</span></div>
  </div>`;
}

function bzInitials(text) {
  return String(text || "").split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "H";
}

function bzTimeLabel(value) {
  return formatDate(value, { hour: "2-digit", minute: "2-digit" });
}

function bzStars(rating) {
  const value = Math.round(Number(rating || 0));
  return `<span class="bz-stars" aria-label="${value} von 5 Sternen">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= value ? "on" : ""}">${bzIcon("star")}</span>`).join("")}</span>`;
}

function bzTopProducts(range) {
  const totals = {};
  (app.data.fiscalReceipts || [])
    .filter((receipt) => (!receipt.kind || receipt.kind === "sale") && statInRange(dateFromSwift(receipt.createdAt), range))
    .forEach((receipt) => (receipt.items || []).forEach((item) => {
      const name = String(item.name || "").trim();
      if (!name || /^(Teil)?zahlung\b/i.test(name)) return;
      if (item.itemKind && item.itemKind !== "product") return;
      totals[name] = (totals[name] || 0) + Number(item.quantity || 1);
    }));
  return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
}

function bzShareRows(entries, total, colors, money = true) {
  if (!entries.length || !total) return "";
  return `<div class="bz-stack">${entries.map(([, value], i) => `<i style="flex:${Math.max(1, Math.round((value / total) * 1000))};background:${colors[i % colors.length]}"></i>`).join("")}</div>
    ${entries.map(([name, value], i) => `<div class="bz-lrow"><i style="background:${colors[i % colors.length]}"></i><span>${escapeHTML(name)}</span><small>${Math.round((value / total) * 100)}%</small><b>${money ? escapeHTML(formatCurrency(value)) : value}</b></div>`).join("")}`;
}

function renderOverview() {
  const period = bzOverviewPeriod();
  const periodLabel = BZ_OVERVIEW_PERIODS.find(([id]) => id === period)?.[1] || "Heute";
  const ranges = bzOverviewRanges(period);
  const now = new Date();
  const todayReservations = app.data.reservations.filter(
    (reservation) => sameDay(reservation.time) && !["Storniert", "Nicht erschienen"].includes(reservation.status)
  );
  const activeTables = app.data.tables.filter((table) => table.status === "besetzt");
  const openTickets = app.data.tickets.filter((ticket) => ["Neu", "In Zubereitung", "Fertig"].includes(ticket.status));
  const readyTickets = openTickets.filter((ticket) => ticket.status === "Fertig");
  const pendingReservations = todayReservations.filter((reservation) => reservation.status === "Zu bestätigen");
  const openSwaps = (app.data.shiftRequests || []).filter((request) => request.status === "Offen");
  const seatsTotal = app.data.tables.reduce((sum, table) => sum + Number(table.seats || table.capacity || 0), 0);
  const utilization = app.data.tables.length ? Math.round((activeTables.length / app.data.tables.length) * 100) : 0;
  const cashDay = activeCashDay();
  const reviews = (app.reviews.length ? app.reviews : app.data.guestReviews) || [];
  const ratings = reviews.map((review) => Number(review.rating || 0)).filter(Boolean);
  const rating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1).replace(".", ",") : null;
  const nextReservation = [...todayReservations]
    .filter((reservation) => dateFromSwift(reservation.time) >= now)
    .sort((a, b) => dateFromSwift(a.time) - dateFromSwift(b.time))[0];
  const name = app.data.restaurantName || app.workspace?.restaurantName || "haviko.";
  const manager = canManage();

  // Kennzahlen im Zeitraum
  const payments = bzPaymentsIn(ranges.range);
  const revenue = statValue("revenue", ranges.range);
  const revenuePrev = statValue("revenue", ranges.compare);
  const average = statValue("average", ranges.range);
  const averagePrev = statValue("average", ranges.compare);
  const tips = statValue("tips", ranges.range);
  const tipCount = payments.filter((payment) => Number(payment.tipAmount || 0) > 0).length;
  const reservationCount = period === "today" ? todayReservations.length : statValue("reservations", ranges.range);
  const guests = period === "today"
    ? todayReservations.reduce((sum, item) => sum + Number(item.guests || 0), 0)
    : statValue("guests", ranges.range);

  const change = (current, before) => {
    if (!before && !current) return `<em class="flat">${bzIcon("arrowUp")}0%</em>`;
    const pct = before ? Math.round(((current - before) / before) * 100) : 100;
    return `<em class="${pct >= 0 ? "up" : "down"}">${bzIcon(pct >= 0 ? "arrowUp" : "arrowDown")}${Math.abs(pct)}%</em>`;
  };
  const kpi = (route, label, value, delta, first = false) => {
    const allowed = route && routeAllowed(route);
    return `<${allowed ? "button" : "div"} class="bz-kpi ${first ? "on" : ""}" ${allowed ? `type="button" data-route="${route}"` : ""}>
      <span>${escapeHTML(label)}</span><strong>${value}</strong>${delta || ""}</${allowed ? "button" : "div"}>`;
  };

  // Seitenkarte im Kopf: Tagesziel oder Durchschnitt, dazu Zahlungsarten
  const goal = Number(localStorage.getItem(bzOverviewKey("goal")) || 0);
  const methodTotals = {};
  payments.forEach((payment) => {
    const key = payment.methodName || "Sonstige";
    methodTotals[key] = (methodTotals[key] || 0) + Number(payment.amount || 0);
  });
  const methods = Object.entries(methodTotals).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const days = Math.max(1, Math.ceil((Math.min(ranges.range[1], now) - ranges.range[0]) / 86400000));
  let goalBlock;
  if (period === "today") {
    goalBlock = goal > 0
      ? `<h5>Tagesziel <button class="bz-linkbtn" type="button" data-bz-action="goal">Ändern</button></h5>
         <b>${escapeHTML(formatCurrency(revenue))} <small>von ${escapeHTML(formatCurrency(goal))}</small></b>
         <div class="bz-bar"><i style="width:${Math.min(100, Math.round((revenue / goal) * 100))}%"></i></div>
         <div class="bz-row"><span>${Math.round((revenue / goal) * 100)}% erreicht</span><span>${revenue >= goal ? "Ziel erreicht" : `noch ${escapeHTML(formatCurrency(goal - revenue))}`}</span></div>`
      : `<h5>Tagesziel</h5><p class="bz-goal-empty">Lege ein Umsatzziel für den Tag fest und sieh den Fortschritt live.</p>
         <button class="bz-glass small" type="button" data-bz-action="goal">${bzIcon("plus")}Ziel festlegen</button>`;
  } else {
    const series = bzOverviewSeries(period, ranges);
    const best = [...series.cur].sort((a, b) => b[1] - a[1])[0];
    const bestLabel = best && best[1] > 0
      ? (period === "year"
        ? new Date(ranges.range[0].getFullYear(), best[0], 1).toLocaleDateString("de-DE", { month: "long" })
        : new Date(ranges.range[0].getFullYear(), ranges.range[0].getMonth(), ranges.range[0].getDate() + best[0]).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }))
      : null;
    goalBlock = `<h5>Ø pro Tag</h5><b>${escapeHTML(formatCurrency(revenue / days))}</b>
      ${bestLabel ? `<div class="bz-row"><span>${period === "year" ? "Bester Monat" : "Bester Tag"}</span><span>${escapeHTML(bestLabel)} · ${escapeHTML(formatCurrency(best[1]))}</span></div>` : ""}`;
  }
  const methodTotal = methods.reduce((sum, [, value]) => sum + value, 0);
  const sideCard = `<div class="bz-side">
    ${goalBlock}
    <h5 class="gap">Zahlungsarten</h5>
    ${methods.length ? methods.map(([method, value]) => `<div class="bz-row"><span>${escapeHTML(method)}</span><b>${Math.round((value / (methodTotal || 1)) * 100)}%</b></div><div class="bz-bar thin"><i style="width:${Math.round((value / (methodTotal || 1)) * 100)}%"></i></div>`).join("") : `<div class="bz-row"><span>Noch keine Zahlungen im Zeitraum</span></div>`}
  </div>`;

  // Jetzt wichtig
  const important = [];
  if (manager && !cashDay) important.push({ route: "reports", icon: "lock", tone: "orange", title: "Kassentag öffnen", text: "Vor dem ersten Verkauf" });
  if (manager && cashDay && now.getHours() >= 22) important.push({ route: "reports", icon: "lock", tone: "orange", title: "Kassenabschluss fällig", text: "Tagesabschluss erstellen" });
  if (manager && app.data.fiscalizationState !== "ready") important.push({ route: "settings", icon: "shield", tone: "red", title: "Fiskalisierung prüfen", text: "TSE und Steuerdaten vervollständigen" });
  if (readyTickets.length) important.push({ route: "orders", icon: "bell", tone: "green", title: `${readyTickets.length} ${readyTickets.length === 1 ? "Bon ist" : "Bons sind"} abholbereit`, text: readyTickets.slice(0, 2).map((ticket) => ticket.table).filter(Boolean).join(" und ") || "Jetzt servieren oder ausgeben" });
  if (pendingReservations.length) important.push({ route: "reservations", icon: "calendar", tone: "blue", title: `${pendingReservations.length} Reservierung${pendingReservations.length === 1 ? "" : "en"} bestätigen`, text: "Gäste warten auf Antwort" });
  if (manager && openSwaps.length) important.push({ route: "shifts", icon: "swap", tone: "purple", title: `${openSwaps.length} Schichtanfrage${openSwaps.length === 1 ? "" : "n"} offen`, text: openSwaps[0]?.requesterName ? `${openSwaps[0].requesterName} sucht eine Vertretung` : "Im Dienstplan beantworten" });
  const importantCard = `<div class="bz-card bz-c4 bz-important">
    <h3>Jetzt wichtig</h3>
    ${important.length ? important.map((item) => `<button class="bz-imp" type="button" data-route="${item.route}">
      <span class="ic ${item.tone}">${bzIcon(item.icon)}</span><span class="tx"><b>${escapeHTML(item.title)}</b><small>${escapeHTML(item.text)}</small></span>${bzIcon("chev", "chev")}</button>`).join("")
      : `<div class="bz-empty-row">${bzIcon("check")}<span><b>Alles erledigt</b><small>Neue Aufgaben erscheinen hier automatisch.</small></span></div>`}
  </div>`;

  // Kueche und Theke live
  const ageLabel = (ticket) => {
    const created = dateFromSwift(ticket.createdAt);
    if (!created) return "";
    const minutes = Math.max(0, Math.round((now - created) / 60000));
    return minutes < 1 ? "gerade eben" : `${minutes} Min.`;
  };
  const itemCount = (ticket) => (ticket.lineItems || ticket.items || []).reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const column = (title, status, cls = "") => {
    const list = openTickets.filter((ticket) => ticket.status === status)
      .sort((a, b) => (dateFromSwift(a.createdAt) || 0) - (dateFromSwift(b.createdAt) || 0));
    return `<div class="bz-pcol"><h6>${title}<b>${list.length}</b></h6>
      ${list.slice(0, 3).map((ticket) => `<div class="bz-tk ${cls}"><b>${escapeHTML(ticket.table || (ticket.orderNumber ? `#${ticket.orderNumber}` : "Bon"))}</b><small>${itemCount(ticket)} Artikel${ageLabel(ticket) ? ` · ${ageLabel(ticket)}` : ""}</small></div>`).join("")}
      ${list.length > 3 ? `<small class="bz-more">+ ${list.length - 3} weitere</small>` : ""}</div>`;
  };
  const tableLabel = (table) => String(table.number || table.name || "").replace(/^Tisch\s*/i, "").slice(0, 4) || "–";
  const tables = [...app.data.tables].sort((a, b) => String(a.number || a.name).localeCompare(String(b.number || b.name), "de", { numeric: true }));
  const liveCard = routeAllowed("orders") ? `<div class="bz-card bz-c8">
    <h3>Küche und Theke <span class="bz-live"><i></i>LIVE</span><button class="bz-more-link" type="button" data-route="orders">Bestellungen${bzIcon("chev")}</button></h3>
    <div class="bz-pipe">${column("Neu", "Neu")}${column("In Arbeit", "In Zubereitung")}${column("Fertig", "Fertig", "ready")}</div>
    ${tables.length ? `<div class="bz-tables">${tables.slice(0, 32).map((table) => `<button type="button" class="${{ besetzt: "b", reserviert: "r", reinigen: "p" }[table.status] || ""}" data-table-id="${escapeHTML(table.id)}" title="${escapeHTML(table.name || "")}: ${escapeHTML(table.status || "frei")}">${escapeHTML(tableLabel(table))}</button>`).join("")}</div>
    <div class="bz-tlegend"><span><i class="b"></i>besetzt</span><span><i class="r"></i>reserviert</span><span><i class="p"></i>reinigen</span><span><i></i>frei</span></div>` : ""}
  </div>` : "";

  // Reservierungen heute als Zeitleiste
  const byHour = {};
  [...todayReservations].sort((a, b) => dateFromSwift(a.time) - dateFromSwift(b.time)).forEach((reservation) => {
    const hour = dateFromSwift(reservation.time).getHours();
    (byHour[hour] = byHour[hour] || []).push(reservation);
  });
  const hourKeys = Object.keys(byHour).map(Number).sort((a, b) => a - b);
  let nowLineDone = false;
  const timeline = hourKeys.map((hour) => {
    let lineHTML = "";
    if (!nowLineDone && hour > now.getHours()) { nowLineDone = true; lineHTML = `<div class="bz-nowline"><span>${bzTimeLabel(now)}</span></div>`; }
    return `${lineHTML}<div class="bz-tlrow"><span>${String(hour).padStart(2, "0")}:00</span><div>${byHour[hour].map((reservation) => {
      const tone = reservation.status === "Zu bestätigen" ? "pend" : reservation.status === "Platziert" ? "ok" : reservation.status === "Abgeschlossen" ? "done" : "";
      return `<button type="button" class="bz-rv ${tone}" data-reservation-id="${escapeHTML(reservation.id)}">${escapeHTML(reservation.name || "Gast")} · ${Number(reservation.guests || 0)}${tone === "pend" ? " · offen" : ""}</button>`;
    }).join("")}</div></div>`;
  }).join("");
  const reservationsCard = routeAllowed("reservations") ? `<div class="bz-card bz-c4">
    <h3>Reservierungen heute<button class="bz-more-link" type="button" data-route="reservations">Alle${bzIcon("chev")}</button></h3>
    ${timeline ? `<div class="bz-tl">${timeline}</div>` : `<div class="bz-empty-row">${bzIcon("calendar")}<span><b>Heute keine Reservierungen</b><small>Neue Anfragen erscheinen hier sofort.</small></span></div>`}
  </div>` : "";

  // Umsatz nach Herkunft und Herkunft der Reservierungen
  const sourceTotals = {};
  payments.forEach((payment) => {
    const key = payment.source === "Tisch" ? "Am Tisch" : payment.source === "Theke" ? "Theke" : (payment.source || "Sonstige");
    sourceTotals[key] = (sourceTotals[key] || 0) + Number(payment.amount || 0);
  });
  const sourceEntries = Object.entries(sourceTotals).sort((a, b) => b[1] - a[1]);
  const reservationSources = {};
  app.data.reservations
    .filter((reservation) => statInRange(dateFromSwift(reservation.time), ranges.range) && !["Storniert"].includes(reservation.status))
    .forEach((reservation) => {
      const key = reservation.source || "Mitarbeiter";
      reservationSources[key] = (reservationSources[key] || 0) + 1;
    });
  const reservationSourceEntries = Object.entries(reservationSources).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const reservationSourceTotal = reservationSourceEntries.reduce((sum, [, value]) => sum + value, 0);
  const palette = ["#09735c", "#3ddc97", "#2878c7", "#ef7b45", "#7a55b3"];
  const sourcesCard = manager ? `<div class="bz-card bz-c4">
    <h3>Herkunft · ${escapeHTML(periodLabel)}</h3>
    <h6 class="bz-mini">Umsatz</h6>
    ${sourceEntries.length ? bzShareRows(sourceEntries, revenue || 1, palette) : `<p class="bz-muted">Noch kein Umsatz im Zeitraum.</p>`}
    <h6 class="bz-mini">Reservierungen</h6>
    ${reservationSourceEntries.length ? bzShareRows(reservationSourceEntries, reservationSourceTotal, ["#2878c7", "#09735c", "#ef7b45", "#7a55b3"], false) : `<p class="bz-muted">Keine Reservierungen im Zeitraum.</p>`}
  </div>` : "";

  // Top-Produkte
  const top = bzTopProducts(ranges.range);
  const topMax = top[0]?.[1] || 1;
  const productsCard = manager ? `<div class="bz-card bz-c4">
    <h3>Top-Produkte · ${escapeHTML(periodLabel)}${routeAllowed("products") ? `<button class="bz-more-link" type="button" data-route="products">Produkte${bzIcon("chev")}</button>` : ""}</h3>
    ${top.length ? top.map(([productName, count], i) => `<div class="bz-prod"><span class="n">${i + 1}</span><span class="nm">${escapeHTML(productName)}<span class="bz-bar soft"><i style="width:${Math.round((count / topMax) * 100)}%"></i></span></span><b>${count}×</b></div>`).join("")
      : `<div class="bz-empty-row">${bzIcon("box")}<span><b>Noch keine Verkäufe</b><small>Bestseller erscheinen nach dem ersten Kassieren.</small></span></div>`}
  </div>` : "";

  // Team heute (laut Dienstplan)
  const todayShifts = (app.data.scheduledShifts || [])
    .filter((shift) => sameDay(shift.start))
    .sort((a, b) => dateFromSwift(a.start) - dateFromSwift(b.start));
  const shiftState = (shift) => {
    const start = dateFromSwift(shift.start);
    const end = dateFromSwift(shift.end);
    if (shift.memberID && shift.memberID === app.data.currentMemberID && app.data.activeShiftStart != null) return ["eingestempelt", "on"];
    if (start <= now && end > now) return ["laut Plan jetzt", "on"];
    if (start > now) return [`ab ${bzTimeLabel(start)}`, ""];
    return ["fertig", "done"];
  };
  const teamCard = routeAllowed("shifts") ? `<div class="bz-card bz-c4">
    <h3>Team heute<button class="bz-more-link" type="button" data-route="shifts">Dienstplan${bzIcon("chev")}</button></h3>
    ${todayShifts.length ? todayShifts.slice(0, 6).map((shift) => {
      const [label, tone] = shiftState(shift);
      return `<div class="bz-staff"><span class="av">${escapeHTML(bzInitials(shift.memberName))}</span><span class="tx"><b>${escapeHTML(shift.memberName || "Mitarbeiter")}</b><small>${bzTimeLabel(shift.start)} - ${bzTimeLabel(shift.end)} Uhr</small></span><span class="st ${tone}">${escapeHTML(label)}</span></div>`;
    }).join("") + (todayShifts.length > 6 ? `<small class="bz-more">+ ${todayShifts.length - 6} weitere</small>` : "")
      : `<div class="bz-empty-row">${bzIcon("team")}<span><b>Heute keine Schichten geplant</b><small>Plane die Woche im Dienstplan.</small></span></div>`}
    ${manager && openSwaps.length ? `<button class="bz-note" type="button" data-route="shifts">${bzIcon("swap")}${openSwaps.length} offene Schichtanfrage${openSwaps.length === 1 ? "" : "n"}</button>` : ""}
  </div>` : "";

  // Bewertungen
  const latestReviews = [...reviews]
    .sort((a, b) => (dateFromSwift(b.createdAt || b.created) || 0) - (dateFromSwift(a.createdAt || a.created) || 0))
    .slice(0, 2);
  const reviewsCard = routeAllowed("reviews") ? `<div class="bz-card bz-c8">
    <h3>Neue Bewertungen${rating ? `<span class="bz-rating-pill">${bzIcon("star")}${rating} · ${ratings.length}</span>` : ""}<button class="bz-more-link" type="button" data-route="reviews">Alle${bzIcon("chev")}</button></h3>
    ${latestReviews.length ? `<div class="bz-reviews">${latestReviews.map((review) => `<div class="bz-review">${bzStars(review.rating)}
      <p>${review.comment ? `„${escapeHTML(String(review.comment).slice(0, 180))}${String(review.comment).length > 180 ? " …" : ""}“` : "<em>Ohne Kommentar</em>"}</p>
      <div class="act"><b>${escapeHTML(review.guestName || review.guest || "Gast")}</b><span>${escapeHTML(formatDate(review.createdAt || review.created, { dateStyle: "medium" }))}</span><button class="bz-pillbtn small" type="button" data-route="reviews">Antworten</button></div></div>`).join("")}</div>`
      : `<div class="bz-empty-row">${bzIcon("star")}<span><b>Noch keine Bewertungen</b><small>Gäste können nach ihrem Besuch bewerten.</small></span></div>`}
  </div>` : "";

  // Website (Daten kommen asynchron)
  const websiteCard = routeAllowed("analytics") ? `<div class="bz-card bz-c12" id="bz-website-card">
    <h3>Website und Online<button class="bz-more-link" type="button" data-route="analytics">Statistiken${bzIcon("chev")}</button></h3>
    <div id="bz-website-body"><p class="bz-muted">Website-Daten werden geladen …</p></div>
  </div>` : "";

  // Aktivitaeten (eigene Schicht, naechste Reservierung, offene Bons)
  const shiftStart = app.data.activeShiftStart;
  const activities = [];
  if (shiftStart != null) {
    activities.push(`<button class="bz-act green" type="button" data-route="shifts">
      <span class="ic">${bzIcon("clock")}</span><span class="tx"><b>Schicht läuft</b><small>Seit ${formatDate(shiftStart, { hour: "2-digit", minute: "2-digit" })} Uhr im Dienst</small></span>${bzIcon("chev", "chev")}</button>`);
  } else if (routeAllowed("shifts")) {
    activities.push(`<button class="bz-act" type="button" data-route="shifts">
      <span class="ic">${bzIcon("clock")}</span><span class="tx"><b>Schicht starten</b><small>Einstempeln und Pausen erfassen</small></span>${bzIcon("chev", "chev")}</button>`);
  }
  if (nextReservation) {
    activities.push(`<button class="bz-act" type="button" data-route="reservations">
      <span class="ic">${bzIcon("calendar")}</span><span class="tx"><b>${escapeHTML(nextReservation.name)} · ${nextReservation.guests} Pers.</b><small>Nächste Reservierung um ${formatDate(nextReservation.time, { hour: "2-digit", minute: "2-digit" })} Uhr</small></span>${bzIcon("chev", "chev")}</button>`);
  }

  const quick = [
    ["tables", "table", "Tisch öffnen"], ["counter", "tag", "Theke"], ["reservations", "calendar", "Reservierung"],
    ["products", "box", "Produkte"], ["shifts", "clock", "Dienstplan"], ["vouchers", "gift", "Gutschein"],
    ["reports", "report", "Tagesabschluss"], ["analytics", "chart", "Statistik"]
  ].filter(([route]) => routeAllowed(route));

  const periodControl = `<div class="bz-seg" role="group" aria-label="Zeitraum">${BZ_OVERVIEW_PERIODS.map(([id, label]) => `<button type="button" class="${id === period ? "on" : ""}" data-bz-period="${id}" aria-pressed="${id === period}">${label}</button>`).join("")}</div>`;

  $("view").innerHTML = `
    <section class="bz-hero">
      <div class="bz-topbar">
        <button class="bz-searchbtn" type="button" data-bz-palette>${bzIcon("search")}<span>Suchen: Gast, Bon, Produkt …</span><kbd>${/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Strg"} K</kbd></button>
        <span class="bz-flex"></span>
        <button class="bz-switch" type="button" data-bz-action="account"><span class="sq">${escapeHTML(bzInitials(name))}</span><span class="nm">${escapeHTML(name)}</span>${bzIcon("chevDown")}</button>
        ${routeAllowed("inbox") ? `<button class="bz-hround" type="button" data-route="inbox" aria-label="Postfach">${bzIcon("bell")}</button>` : ""}
        ${routeAllowed("reservations") ? `<button class="bz-hround" type="button" data-route="reservations" aria-label="Neue Reservierung">${bzIcon("plus")}</button>` : ""}
        <span class="hvchip-slot" data-haviko-id data-from="business" data-connect="1"></span>
      </div>
      <div class="bz-hero-top">
        <span class="bz-avatar">${escapeHTML(bzInitials(name))}</span>
        <div class="bz-hero-title">
          <div class="bz-name"><strong>${escapeHTML(name)}</strong>${rating ? `<span class="bz-rating">${bzIcon("star")}${rating}</span>` : ""}</div>
          <span class="bz-status ${cashDay ? "open" : ""}"><i></i>${cashDay ? `Kassentag offen${cashDay.openedAt ? ` seit ${bzTimeLabel(cashDay.openedAt)} Uhr` : ""}` : "Kassentag geschlossen"} · ${escapeHTML(formatDate(now, { weekday: "long" }))}</span>
        </div>
        ${periodControl}
      </div>
      <div class="bz-kpis">
        ${manager ? kpi("analytics", period === "today" ? "Tagesumsatz" : "Umsatz", escapeHTML(formatCurrency(revenue)), change(revenue, revenuePrev), true) : kpi(null, "Umsatz", "–", "", true)}
        ${manager ? kpi("analytics", "Ø Bon", escapeHTML(formatCurrency(average)), change(average, averagePrev)) : ""}
        ${kpi("reservations", "Gäste", String(guests), period === "today" ? `<em class="flat">${seatsTotal} Plätze</em>` : `<em class="flat">aus Reservierungen</em>`)}
        ${kpi("reservations", "Reservierungen", String(reservationCount), period === "today" && pendingReservations.length ? `<em class="down">${pendingReservations.length} offen</em>` : `<em class="flat">${period === "today" ? "bestätigt" : escapeHTML(periodLabel)}</em>`)}
        ${kpi("tables", "Auslastung", `${utilization}%`, `<em class="flat">${activeTables.length}/${app.data.tables.length} Tische</em>`)}
        ${kpi("orders", "Bons", String(openTickets.length), `<em class="up">${readyTickets.length} fertig</em>`)}
        ${manager ? kpi("analytics", "Trinkgeld", escapeHTML(formatCurrency(tips)), `<em class="flat">${tipCount} Zahlung${tipCount === 1 ? "" : "en"}</em>`) : ""}
      </div>
      ${manager ? `<div class="bz-chartrow">${bzOverviewChart(bzOverviewSeries(period, ranges), ranges.compareLabel, periodLabel)}${sideCard}</div>` : ""}
    </section>
    <section class="bz-sheet">
      <div id="dashboard-incident-banner"></div>
      <div class="bz-grid">
        ${importantCard}${liveCard}
        ${reservationsCard}${sourcesCard}${productsCard}
        ${teamCard}${reviewsCard}
        ${websiteCard}
      </div>
      <h2 class="bz-hello"><span>Hallo!</span> Deine Aktivitäten</h2>
      <div class="bz-acts">
        ${activities.join("") || `<div class="bz-card bz-empty"><b>Ruhiger Moment</b><small>Reservierungen und Bons erscheinen hier automatisch.</small></div>`}
        <div id="weather-widget"></div>
      </div>
      ${quick.length ? `<h2 class="bz-sub">Schnellzugriff</h2>
      <div class="bz-quick">${quick.map(([route, icon, label]) => `<button type="button" data-route="${route}"><span class="ic">${bzIcon(icon)}</span>${escapeHTML(label)}</button>`).join("")}</div>` : ""}
    </section>
  `;
  renderDashboardIncidentBanner();
  loadWeatherWidget();
  if (typeof window.havikoIDChipMount === "function") window.havikoIDChipMount();
  if (routeAllowed("analytics")) bzFillWebsiteCard(ranges, periodLabel);
}

async function bzFillWebsiteCard(ranges, periodLabel) {
  try { await loadStatSiteDaily(); } catch (_) { /* ohne Website-Daten weiter */ }
  const body = document.getElementById("bz-website-body");
  if (!body) return;
  const websiteReservations = app.data.reservations.filter((reservation) =>
    statInRange(dateFromSwift(reservation.time), ranges.range) && ["Website", "App Clip"].includes(reservation.source));
  if (!statHasSite) {
    body.innerHTML = `<div class="bz-web-empty">
      <span class="ic">${bzIcon("globe")}</span>
      <span><b>Noch keine haviko.-Website verbunden</b><small>Mit einer Website zählt haviko. Besucher und Klicks auf Reservieren und Bestellen, ohne Cookies.</small></span>
      <a class="bz-pillbtn" href="https://builder.haviko.de/" target="_blank" rel="noopener">Website erstellen</a>
      ${websiteReservations.length ? `<span class="bz-muted">${websiteReservations.length} Reservierungen über Website im Zeitraum</span>` : ""}
    </div>`;
    return;
  }
  const spark = (key) => {
    const values = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - i);
      values.push(statSiteSum([day, new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)], key));
    }
    const max = Math.max(1, ...values);
    return `<div class="bz-spark">${values.map((value) => `<i style="height:${Math.max(6, Math.round((value / max) * 100))}%" title="${value}"></i>`).join("")}</div>`;
  };
  const visitors = statSiteSum(ranges.range, "visitors");
  const visitorsPrev = statSiteSum(ranges.compare, "visitors");
  const clicks = statSiteSum(ranges.range, "clicks");
  const pct = visitorsPrev ? Math.round(((visitors - visitorsPrev) / visitorsPrev) * 100) : null;
  // Website-Aufrufe heute und in 7 Tagen (wie die Kachel der Business-App), Vergleich mit der Vorwoche
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
  const dayShift = (n) => new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate() + n);
  const viewsToday = statSiteSum([dayStart, dayShift(1)], "views");
  const views7 = statSiteSum([dayShift(-6), dayShift(1)], "views");
  const viewsPrev7 = statSiteSum([dayShift(-13), dayShift(-6)], "views");
  const viewsPct = viewsPrev7 ? Math.round(((views7 - viewsPrev7) / viewsPrev7) * 100) : null;
  body.innerHTML = `<div class="bz-web">
    <div><small>Website-Aufrufe · heute</small><b>${viewsToday}</b><em class="flat">${views7} in 7 Tagen</em>${viewsPct != null ? ` <em class="${viewsPct >= 0 ? "up" : "down"}">${viewsPct >= 0 ? "+" : "−"}${Math.abs(viewsPct)}% ggü. Vorwoche</em>` : ""}${spark("views")}</div>
    <div><small>Besucher · ${escapeHTML(periodLabel)}</small><b>${visitors}</b>${pct != null ? `<em class="${pct >= 0 ? "up" : "down"}">${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%</em>` : ""}${spark("visitors")}</div>
    <div><small>Klicks auf Reservieren und Bestellen</small><b>${clicks}</b>${spark("clicks")}</div>
    <div><small>Reservierungen über Website</small><b>${websiteReservations.length}</b><em class="flat">von ${app.data.reservations.filter((reservation) => statInRange(dateFromSwift(reservation.time), ranges.range)).length}</em></div>
  </div>`;
}

function bzOpenGoalEditor() {
  const current = Number(localStorage.getItem(bzOverviewKey("goal")) || 0);
  openModal({
    eyebrow: "Startseite",
    title: "Tagesziel",
    body: `<label class="field"><span>Umsatzziel pro Tag in Euro</span><input id="bz-goal-input" type="number" min="0" step="50" inputmode="decimal" value="${current || ""}" placeholder="z. B. 2500"></label>
      <p class="field-hint">Das Ziel wird in diesem Browser gespeichert und nur auf der Startseite angezeigt. Leer lassen, um es zu entfernen.</p>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" id="bz-goal-save">Speichern</button>`
  });
  $("bz-goal-save").addEventListener("click", () => {
    const value = Math.max(0, Number(String($("bz-goal-input").value).replace(",", ".")) || 0);
    if (value > 0) localStorage.setItem(bzOverviewKey("goal"), String(value));
    else localStorage.removeItem(bzOverviewKey("goal"));
    closeModal();
    if (app.route === "overview") renderOverview();
  });
}

function bzOverviewClick(event) {
  if (app.route !== "overview") return;
  const periodButton = event.target.closest("[data-bz-period]");
  if (periodButton) {
    localStorage.setItem(bzOverviewKey("period"), periodButton.dataset.bzPeriod);
    renderOverview();
    return;
  }
  const action = event.target.closest("[data-bz-action]")?.dataset.bzAction;
  if (action === "goal") bzOpenGoalEditor();
  if (action === "account") openAccountMenu();
}

// ---------- Suche und Befehle (Cmd/Strg + K) ----------
const bzPalette = { open: false, items: [], index: 0 };

function bzNormalize(text) {
  return String(text || "").toLocaleLowerCase("de-DE").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function bzPaletteResults(query) {
  const q = bzNormalize(query.trim());
  const match = (text) => !q || bzNormalize(text).includes(q);
  const groups = [];
  const actions = [
    ["reservations", "plus", "Neue Reservierung", "Reservierungen", () => { navigate("reservations"); setTimeout(() => openReservationEditor(), 60); }],
    ["tables", "table", "Tisch öffnen", "Tische", () => navigate("tables")],
    ["counter", "tag", "Theke öffnen", "Verkauf", () => navigate("counter")],
    ["reports", "report", "Tagesabschluss", "Berichte", () => navigate("reports")],
    ["shifts", "clock", "Dienstplan", "Schicht", () => navigate("shifts")],
    ["analytics", "chart", "Statistik öffnen", "Auswertung", () => navigate("analytics")]
  ].filter(([route, , title]) => routeAllowed(route) && match(title))
    .map(([, icon, title, sub, run]) => ({ icon, tone: "purple", title, sub, run }));
  if (actions.length) groups.push(["Aktionen", actions]);
  const areas = roleRouteList().filter((route) => match(route.title))
    .map((route) => ({ icon: BZ_ROUTE_ICONS[route.id] || "grid", tone: "green", title: route.title, sub: "Bereich", run: () => navigate(route.id) }));
  if (areas.length) groups.push(["Bereiche", q ? areas.slice(0, 6) : areas.slice(0, 4)]);
  if (q) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const reservations = app.data.reservations
      .filter((reservation) => match(reservation.name) || match(reservation.phone) || match(reservation.email))
      .sort((a, b) => Math.abs(dateFromSwift(a.time) - today) - Math.abs(dateFromSwift(b.time) - today))
      .slice(0, 5)
      .map((reservation) => ({
        icon: "calendar", tone: "blue", title: `${reservation.name || "Gast"} · ${reservation.guests || 0} Pers.`,
        sub: `${formatDate(reservation.time, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ${reservation.status || ""}`,
        run: () => { app.reservationDate = localDateInput(dateFromSwift(reservation.time)); navigate("reservations"); setTimeout(() => openReservationEditor(reservation.id), 60); }
      }));
    if (reservations.length && routeAllowed("reservations")) groups.push(["Reservierungen", reservations]);
    const tableQuery = q.replace(/^tisch\s*/, "");
    const tables = tableQuery ? app.data.tables
      .filter((table) => { const name = bzNormalize(String(table.name || "")); return name === tableQuery || name.startsWith(tableQuery); })
      .sort((a, b) => (bzNormalize(String(b.name)) === tableQuery) - (bzNormalize(String(a.name)) === tableQuery))
      .slice(0, 4)
      .map((table) => ({ icon: "table", tone: "green", title: `Tisch ${table.name}`, sub: [table.area, table.status].filter(Boolean).join(" · "), run: () => { navigate("tables"); setTimeout(() => openTable(table.id), 60); } })) : [];
    if (tables.length && routeAllowed("tables")) groups.push(["Tische", tables]);
    const tickets = app.data.tickets
      .filter((ticket) => !["Serviert", "Abgebrochen"].includes(ticket.status) && (match(ticket.table) || match(String(ticket.orderNumber || ""))))
      .slice(0, 4)
      .map((ticket) => ({ icon: "tray", tone: "orange", title: `${ticket.table || "Bon"}${ticket.orderNumber ? ` · #${ticket.orderNumber}` : ""}`, sub: ticket.status, run: () => navigate("orders") }));
    if (tickets.length && routeAllowed("orders")) groups.push(["Bons", tickets]);
    const products = app.data.products.filter((product) => match(product.name)).slice(0, 5)
      .map((product) => ({ icon: "box", tone: "green", title: product.name, sub: [product.category, product.price != null ? formatCurrency(product.price) : ""].filter(Boolean).join(" · "), run: () => navigate("products") }));
    if (products.length && routeAllowed("products")) groups.push(["Produkte", products]);
    const team = app.data.team.filter((member) => match(member.name) || match(member.displayName)).slice(0, 5)
      .map((member) => ({ icon: "team", tone: "blue", title: member.name || member.displayName || "Mitarbeiter", sub: member.role || "Team", run: () => navigate(routeAllowed("team") ? "team" : "shifts") }));
    if (team.length && (routeAllowed("team") || routeAllowed("shifts"))) groups.push(["Team", team]);
  }
  return groups;
}

function bzRenderPalette() {
  const root = document.getElementById("bz-palette");
  if (!root) return;
  const groups = bzPaletteResults(root.querySelector("input").value);
  bzPalette.items = groups.flatMap(([, items]) => items);
  bzPalette.index = Math.min(bzPalette.index, Math.max(0, bzPalette.items.length - 1));
  let n = -1;
  root.querySelector(".bz-pal-list").innerHTML = groups.length ? groups.map(([title, items]) => `<div class="bz-pal-grp"><h6>${escapeHTML(title)}</h6>${items.map((item) => {
    n += 1;
    return `<button type="button" class="bz-pal-it ${n === bzPalette.index ? "on" : ""}" data-pal-index="${n}"><span class="ic ${item.tone}">${bzIcon(item.icon)}</span><span class="tx"><b>${escapeHTML(item.title)}</b>${item.sub ? `<small>${escapeHTML(item.sub)}</small>` : ""}</span>${bzIcon("chev", "chev")}</button>`;
  }).join("")}</div>`).join("") : `<p class="bz-pal-empty">Nichts gefunden. Probiere einen Namen, eine Tischnummer oder ein Produkt.</p>`;
  root.querySelector(".bz-pal-it.on")?.scrollIntoView({ block: "nearest" });
}

function bzClosePalette() {
  document.getElementById("bz-palette")?.remove();
  bzPalette.open = false;
}

function bzRunPaletteItem(index) {
  const item = bzPalette.items[index];
  bzClosePalette();
  if (item) item.run();
}

function bzOpenPalette() {
  if (!app.data || bzPalette.open) return;
  bzPalette.open = true;
  bzPalette.index = 0;
  const root = document.createElement("div");
  root.id = "bz-palette";
  root.className = "bz-pal-backdrop";
  root.innerHTML = `<div class="bz-pal" role="dialog" aria-modal="true" aria-label="Suchen">
    <label class="bz-pal-q">${bzIcon("search")}<input type="search" placeholder="Gast, Tisch, Bon, Produkt, Mitarbeiter oder Bereich" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></label>
    <div class="bz-pal-list"></div>
  </div>`;
  document.body.appendChild(root);
  const input = root.querySelector("input");
  input.addEventListener("input", () => { bzPalette.index = 0; bzRenderPalette(); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") { event.preventDefault(); bzPalette.index = Math.min(bzPalette.items.length - 1, bzPalette.index + 1); bzRenderPalette(); }
    if (event.key === "ArrowUp") { event.preventDefault(); bzPalette.index = Math.max(0, bzPalette.index - 1); bzRenderPalette(); }
    if (event.key === "Enter") { event.preventDefault(); bzRunPaletteItem(bzPalette.index); }
    if (event.key === "Escape") { event.preventDefault(); bzClosePalette(); }
  });
  root.addEventListener("click", (event) => {
    const item = event.target.closest("[data-pal-index]");
    if (item) { bzRunPaletteItem(Number(item.dataset.palIndex)); return; }
    if (!event.target.closest(".bz-pal")) bzClosePalette();
  });
  bzRenderPalette();
  input.focus();
}

const BZ_ROUTE_ICONS = {
  overview: "home", tables: "table", orders: "tray", counter: "tag", vouchers: "gift", reservations: "calendar",
  availability: "clock", guests: "card", products: "box", team: "team", shifts: "clock", chat: "chat",
  analytics: "chart", reviews: "star", reports: "report", inbox: "bell", stations: "flame", payments: "card", extensions: "puzzle", settings: "gear",
  more: "menu", "more-desktop": "menu"
};
const BZ_ICONS = {
  puzzle: '<path d="M10 4a2 2 0 114 0v1h3a1 1 0 011 1v3h1a2 2 0 110 4h-1v3a1 1 0 01-1 1h-3v-1a2 2 0 10-4 0v1H7a1 1 0 01-1-1v-3H5a2 2 0 110-4h1V6a1 1 0 011-1h3z"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  tray: '<path d="M3 13l3-8h12l3 8v6a1 1 0 01-1 1H4a1 1 0 01-1-1z"/><path d="M3 13h5l1 2h6l1-2h5"/>',
  tag: '<path d="M3 12V4a1 1 0 011-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 016 0M14 10h4M14 14h3"/>',
  box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0114 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14a5 5 0 015 5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  report: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  flame: '<path d="M12 3c3 4 6 6 6 11a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-5 1-8z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.5-2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  cloud: '<path d="M7 18a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 1117 18z"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>'
};
function bzIcon(name, cls = "") {
  return `<svg class="bz-i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BZ_ICONS[name] || BZ_ICONS.grid}</svg>`;
}

const WEATHER_CODE_TEXT = {
  0: "Klarer Himmel", 1: "Überwiegend klar", 2: "Teilweise bewölkt", 3: "Bedeckt",
  45: "Nebel", 48: "Reifnebel",
  51: "Leichter Nieselregen", 53: "Nieselregen", 55: "Starker Nieselregen",
  61: "Leichter Regen", 63: "Regen", 65: "Starker Regen",
  71: "Leichter Schneefall", 73: "Schneefall", 75: "Starker Schneefall",
  80: "Regenschauer", 81: "Regenschauer", 82: "Heftige Regenschauer",
  95: "Gewitter", 96: "Gewitter mit Hagel", 99: "Gewitter mit Hagel"
};

async function loadWeatherWidget() {
  const el = $("weather-widget");
  if (!el) return;
  const settings = app.data.onlineBookingConfiguration?.restaurant?.settings;
  const lat = settings?.clockInLatitude;
  const lon = settings?.clockInLongitude;
  if (lat == null || lon == null) {
    el.innerHTML = "";
    return;
  }
  try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
    if (!response.ok) throw new Error("weather request failed");
    const data = await response.json();
    const current = data?.current_weather;
    if (!current) throw new Error("no current weather");
    const description = WEATHER_CODE_TEXT[current.weathercode] || "Aktuelles Wetter";
    const temp = Math.round(current.temperature);
    el.innerHTML = `<div class="bz-act"><span class="ic">${bzIcon("cloud")}</span><span class="tx"><b>${escapeHTML(description)}, ${temp}°</b><small>Am Restaurantstandort</small></span></div>`;
  } catch (error) {
    el.innerHTML = "";
  }
}

function quickAction(route, title, subtitle) {
  if (!routeAllowed(route)) return "";
  return `
    <button class="compact-row quiet full no-icon" type="button" data-route="${route}">
      <span class="activity-copy"><strong>${escapeHTML(title)}</strong>${subtitle ? `<span>${escapeHTML(subtitle)}</span>` : ""}</span>
      ${bzIcon("chev", "chev")}
    </button>
  `;
}

// Illustration je Leerzustand, gewählt nach dem Titel; Ladezustände behalten das kleine Symbol
const EMPTY_ART = [
  [/wird geladen|werden geladen/, ""],
  [/nicht geladen|nicht erreichbar|nicht erstellt/, "error"],
  [/gefunden|passenden/, "no-results"],
  [/Reservierung|Sperrzeit/, "empty-reservations"],
  [/Bestellung|abzuholen|fertiggestellt/, "empty-orders"],
  [/Bewertung/, "empty-reviews"],
  [/Schicht/, "empty-shifts"],
  [/Mitarbeiter|Gäste/, "empty-team"],
  [/Chat|Nachricht/, "empty-chats"],
  [/Mitteilung/, "empty-notifications"],
  [/daten|Tagesbericht|Zahlungen/i, "empty-stats"]
];

function emptyHTML(title, text, art = (EMPTY_ART.find(([re]) => re.test(title)) || [0, "empty-generic"])[1]) {
  return `
    <div class="empty-state">
      ${art ? illustration(art, { size: 150 }) : `<span class="bz-empty-icon">${bzIcon("tray")}</span>`}
      <h2>${escapeHTML(title)}</h2>
      <p>${escapeHTML(text)}</p>
    </div>
  `;
}

function tableStatusColor(status) {
  return {
    frei: "#0a8f70",
    besetzt: "#2878c7",
    reserviert: "#e9ad28",
    reinigen: "#7a55b3"
  }[status] || "#68746f";
}

function itemColor(name) {
  return {
    mint: "#0a8f70",
    green: "#3d9b55",
    orange: "#ef7b45",
    red: "#c83d4d",
    purple: "#7a55b3",
    blue: "#2878c7"
  }[name] || "#2878c7";
}

// Deterministic color per role name (same role always gets the same color,
// no matter which member has it) - mirrors the colored role-corner used in
// the reference admin UI Allen wants Team's card view to match.
const ROLE_COLOR_PALETTE = ["#c83d4d", "#ef7b45", "#e9ad28", "#3d9b55", "#0a8f70", "#2878c7", "#7a55b3"];
function roleColor(role) {
  const text = String(role || "");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return ROLE_COLOR_PALETTE[hash % ROLE_COLOR_PALETTE.length];
}

function memberInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function tableRunningTotal(tableID) {
  const bookedRevenue = Number(app.data.tableRevenue?.[tableID] || 0);
  const openSaleItems = (app.data.tableSaleItems?.[tableID] || [])
    .reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);
  return bookedRevenue + openSaleItems;
}

function tableRemainingBalance(tableID) {
  return Math.max(0, tableRunningTotal(tableID) - Number(app.data.tablePaidAmounts?.[tableID] || 0));
}

function cashDayClosingIssues() {
  const occupiedTables = app.data.tables.filter((table) => table.status === "besetzt").length;
  const unsubmittedItems = Object.values(app.data.tableOrders || {})
    .flat()
    .reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const unpaidTables = app.data.tables
    .filter((table) => table.status === "besetzt" && tableRemainingBalance(table.id) > 0.005)
    .length;
  const issues = [];
  if (occupiedTables > 0) issues.push(`${occupiedTables} belegte Tische`);
  if (unsubmittedItems > 0) issues.push(`${unsubmittedItems} noch nicht bonierte Positionen`);
  if (unpaidTables > 0) issues.push(`${unpaidTables} Tische mit offenem Betrag`);
  return issues;
}

function upcomingReservationForTable(tableID, date = new Date()) {
  return app.data.reservations
    .filter(
      (reservation) =>
        reservation.tableID === tableID &&
        sameDay(reservation.time, localDateInput(date)) &&
        ["Zu bestätigen", "Geplant", "Platziert"].includes(reservation.status)
    )
    .sort((a, b) => dateFromSwift(a.time) - dateFromSwift(b.time))[0];
}

function bzTableDate() {
  const d = app.tableDate ? new Date(app.tableDate) : new Date();
  d.setHours(12, 0, 0, 0);
  return d;
}

function renderTables() {
  const areas = [...new Set(app.data.tables.map((table) => table.area).filter(Boolean))];
  if (!areas.includes(app.tableArea)) app.tableArea = areas[0] || "";
  const date = bzTableDate();
  const isToday = sameDay(swiftDate(date), localDateInput(new Date()));
  const tables = app.data.tables
    .filter((table) => table.area === app.tableArea && !table.isPlaceholder)
    .map((table) => {
      if (isToday) return table;
      const reserved = upcomingReservationForTable(table.id, date);
      return { ...table, guests: 0, status: reserved ? "reserviert" : "frei" };
    });
  const viewMode = app.tableViewMode === "list" ? "list" : "grid";
  const weekday = date.toLocaleDateString("de-DE", { weekday: "short" });
  $("view").innerHTML = `
    <div class="bz-tables">
      <div class="bz-tbar">
        <button class="bz-circle" type="button" data-table-day="-1" aria-label="Vorheriger Tag">${bzIcon("chev", "flip")}</button>
        <button class="bz-datepill" type="button" data-table-day="0" aria-label="Heute">
          <small>${isToday ? `Heute · ${escapeHTML(weekday)}` : escapeHTML(weekday)}</small>
          <strong>${escapeHTML(date.toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }))}</strong>
        </button>
        <button class="bz-circle" type="button" data-table-day="1" aria-label="Nächster Tag">${bzIcon("chev")}</button>
        <span class="bz-spacer"></span>
        <div class="bz-seg" role="tablist" aria-label="Ansicht">
          <button class="${viewMode === "grid" ? "on" : ""}" type="button" data-view-mode="grid">${bzIcon("grid")}<span>Raster</span></button>
          <button class="${viewMode === "list" ? "on" : ""}" type="button" data-view-mode="list">${bzIcon("menu")}<span>Liste</span></button>
        </div>
        <button class="bz-circle" type="button" data-action="table-qr" aria-label="Bestellen am Tisch und QR-Codes">${bzIcon("qr")}</button>
        ${canManage() ? `<button class="bz-circle accent" type="button" data-action="add-table" aria-label="Tisch hinzufügen">${bzIcon("plus")}</button>` : ""}
      </div>
      <div class="bz-areas">
        ${areas.map((area) => `<button class="bz-area ${area === app.tableArea ? "on" : ""}" type="button" data-area="${escapeHTML(area)}">${escapeHTML(area)}</button>`).join("")}
      </div>
      ${tables.length ? (viewMode === "list" ? renderTableList(tables, date) : renderTableGrid(tables, date)) : emptyHTML(app.tableArea ? `Keine Tische in ${app.tableArea}` : "Noch keine Tische", canManage() ? "Lege über das Plus deinen ersten Tisch an." : "Die Restaurantleitung kann hier Tische anlegen.")}
    </div>
  `;
}

function bzTableReservation(table, date) {
  const seated = table.status === "besetzt"
    ? app.data.reservations.find((item) => item.tableID === table.id && item.status === "Platziert")
    : null;
  return seated || upcomingReservationForTable(table.id, date);
}

function bzSeatedSince(reservation) {
  if (!reservation?.seatedAt) return "";
  const minutes = Math.max(0, Math.round((Date.now() - dateFromSwift(reservation.seatedAt).getTime()) / 60000));
  return minutes < 60 ? `seit ${minutes} Min.` : `seit ${Math.floor(minutes / 60)} Std. ${minutes % 60} Min.`;
}

function renderTableGrid(tables, date = new Date()) {
  return `<div class="bz-tgrid">
    ${tables.map((table) => {
      const reservation = bzTableReservation(table, date);
      const seated = reservation?.status === "Platziert";
      const total = table.status === "besetzt" ? tableRunningTotal(table.id) : 0;
      const tone = table.status === "besetzt" ? "occ" : table.status === "reserviert" ? "res" : table.status === "reinigen" ? "clean" : "free";
      const name = table.number ? `${table.name} · ${table.number}` : table.name;
      return `
        <button class="bz-ttile ${tone}" type="button" data-table-id="${escapeHTML(table.id)}">
          <div class="bz-ttile-head"><strong>${escapeHTML(name)}</strong>${reservation?.notes ? `<span class="bz-note">${bzIcon("report")}</span>` : ""}</div>
          ${reservation ? `
            <span class="bz-tname ${seated ? "" : "orange"}">${escapeHTML(reservation.name)}</span>
            <span class="bz-tmeta">${bzIcon(seated ? "team" : "calendar")}${Number(reservation.guests || 0)} Personen${seated ? "" : ` · ${formatDate(reservation.time, { hour: "2-digit", minute: "2-digit" })}`}</span>
            ${seated && reservation.seatedAt ? `<span class="bz-tmeta">${bzIcon("clock")}${bzSeatedSince(reservation)}</span>` : ""}
            ${seated && reservation.moodFlag ? `<span class="bz-tmeta">Stimmung: ${MOOD_LABELS[reservation.moodFlag] || ""}</span>` : ""}`
          : table.guests > 0
            ? `<span class="bz-tmeta strong">${bzIcon("team")}${table.guests} von ${Number(table.capacity || table.seats || 0)} sitzen</span>`
            : `<span class="bz-tmeta">${bzIcon("team")}${table.status === "reinigen" ? "Wird gereinigt" : `${Number(table.capacity || table.seats || 0)} Plätze frei`}</span>`}
          ${total ? `<span class="bz-ttotal">${formatCurrency(total)}</span>` : ""}
        </button>`;
    }).join("")}
  </div>`;
}

function renderTableList(tables, date = new Date()) {
  return `<div class="bz-list">
    ${tables.map((table) => {
      const reservation = bzTableReservation(table, date);
      const total = table.status === "besetzt" ? tableRunningTotal(table.id) : 0;
      const name = table.number ? `${table.name} · ${table.number}` : table.name;
      return `
        <button class="bz-lrow" type="button" data-table-id="${escapeHTML(table.id)}">
          <span class="bz-licon" style="color:${tableStatusColor(table.status)}">${bzIcon("table")}</span>
          <span class="bz-lcopy"><strong>${escapeHTML(name)}</strong><small>${table.guests ? `${table.guests}/${table.capacity} Gäste` : `bis ${table.capacity} Gäste`} · ${escapeHTML(table.area)}${reservation ? ` · ${escapeHTML(reservation.name)}` : ""}</small></span>
          ${total ? `<span class="bz-ttotal">${formatCurrency(total)}</span>` : ""}
          <span class="bz-lstatus" style="color:${tableStatusColor(table.status)}">${escapeHTML(table.status)}</span>
        </button>`;
    }).join("")}
  </div>`;
}

function ticketColor(status) {
  return status === "Neu" ? "#2878c7" : status === "In Zubereitung" ? "#ef7b45" : "#0a8f70";
}

function kitchenLoadForecast() {
  const now = new Date();
  const horizon = new Date(now.getTime() + 2 * 3600000);
  const expectedGuests = app.data.reservations
    .filter((reservation) => {
      const time = dateFromSwift(reservation.time);
      return ["Geplant", "Platziert"].includes(reservation.status) && time >= now && time <= horizon;
    })
    .reduce((sum, reservation) => sum + Number(reservation.guests || 0), 0);
  const openTicketCount = app.data.tickets.filter((ticket) => ticket.status !== "Serviert" && ticket.status !== "Storniert").length;
  if (expectedGuests <= 0 && openTicketCount < 5) return null;
  const parts = [];
  if (expectedGuests > 0) parts.push(`in den nächsten 2 Std. ca. ${expectedGuests} Gäste erwartet`);
  if (openTicketCount >= 5) parts.push(`aktuell ${openTicketCount} offene Bons`);
  return `Stoßzeit voraus: ${parts.join(", ")}`;
}

// ---------- Bestellen am Tisch (QR) ----------
async function loadQrOrders() {
  if (!app.workspace?.restaurantId || !app.session?.access_token) return;
  if (!["restaurant_manager", "management", "service"].includes(app.workspace.role)) return;
  try {
    await ensureSession();
    const response = await fetch(`${SUPABASE_URL}/rest/v1/table_qr_orders?restaurant_id=eq.${encodeURIComponent(app.workspace.restaurantId)}&status=eq.pending&order=created_at.asc&limit=50`, { headers: authHeaders(false) });
    if (!response.ok) return;
    const list = await response.json();
    const before = new Set((app.qrOrders || []).map((order) => order.id));
    const fresh = list.filter((order) => !before.has(order.id));
    const changed = list.length !== (app.qrOrders || []).length || fresh.length;
    app.qrOrders = list;
    if (app.qrOrdersLoaded && fresh.length) {
      toast("Neue Tisch-Bestellung", fresh.map((order) => `${order.table_name}: ${money(order.total)}`).join(" · "), "success");
    }
    app.qrOrdersLoaded = true;
    if (changed && !$("modal")?.open) render();
  } catch (error) {
    console.warn("QR-Bestellungen", error);
  }
}

function money(value) { return formatCurrency(Number(value || 0)); }

function renderQrOrderCards() {
  const list = app.qrOrders || [];
  if (!list.length) return "";
  return `<div class="bz-group"><h4 style="color:#ef7b45">${bzIcon("bell")}Neue Tisch-Bestellungen · ${list.length}</h4>
    ${list.map((order) => {
      const minutes = Math.max(0, Math.round((Date.now() - new Date(order.created_at).getTime()) / 60000));
      return `<article class="bz-ocard qr">
        <header>
          <div><h3>${escapeHTML(order.table_name || "Tisch")}</h3><small>${order.table_area ? `${bzIcon("table")}${escapeHTML(order.table_area)} ` : ""}${bzIcon("clock")}vor ${minutes} min${order.guest_name ? ` · ${escapeHTML(order.guest_name)}` : ""}</small></div>
          <div class="bz-ostate"><code>QR-Bestellung</code><span>${bzIcon("bell")}Wartet</span></div>
        </header>
        <ul class="bz-qritems">${(order.items || []).map((item) => `<li><span>${Number(item.quantity)}× ${escapeHTML(item.name)}<small>${escapeHTML(item.station || "")}</small></span><b>${money(Number(item.price) * Number(item.quantity))}</b></li>`).join("")}</ul>
        ${order.note ? `<p class="bz-qrnote">${bzIcon("report")}${escapeHTML(order.note)}</p>` : ""}
        <div class="bz-orow-foot"><b>${money(order.total)}</b>
          <span style="display:flex;gap:8px"><button class="bz-pillbtn ghostdark" type="button" data-qr-decline="${escapeHTML(order.id)}">Ablehnen</button>
          <button class="bz-pillbtn green" type="button" data-qr-accept="${escapeHTML(order.id)}">${bzIcon("check")}Annehmen & bonieren</button></span></div>
      </article>`;
    }).join("")}</div>`;
}

async function handleQrOrder(orderID, accept) {
  if (blockOperationalAction() || app.qrBusy) return;
  const order = (app.qrOrders || []).find((item) => item.id === orderID);
  if (!order) return;
  if (accept && !activeCashDay()) {
    toast("Kein Tag geöffnet", "Öffne zuerst den Tag, bevor du Bestellungen annimmst.", "error");
    return;
  }
  if (!accept && !window.confirm(`Bestellung von ${order.table_name} ablehnen? Der Gast sieht dann „abgelehnt“.`)) return;
  app.qrBusy = true;
  try {
    await rpc("handle_table_qr_order", { p_order_id: orderID, p_accept: accept, p_handled_by: app.workspace.displayName || "" });
    app.qrOrders = (app.qrOrders || []).filter((item) => item.id !== orderID);
    if (!accept) { toast("Abgelehnt", `Bestellung von ${order.table_name} wurde abgelehnt.`, "success"); render(); return; }
    const tables = structuredClone(app.data.tables);
    const table = tables.find((item) => String(item.id).toLowerCase() === String(order.table_id).toLowerCase());
    if (!table) throw new Error("Der Tisch existiert nicht mehr.");
    if (table.status !== "besetzt") { table.status = "besetzt"; table.guests = Math.max(1, Number(table.guests || 0)); table.statusChangedAt = swiftDate(); }
    const cartItems = (order.items || []).map((item) => {
      const product = app.data.products.find((p) => String(p.id).toLowerCase() === String(item.productID).toLowerCase());
      return {
        id: uuid(), productID: product?.id || item.productID, name: item.name, station: item.station || product?.station || "Küche",
        price: Number(item.price), quantity: Number(item.quantity), variants: [], extras: [],
        notes: [item.notes, order.note].filter(Boolean).join(" · "), allergens: product?.allergens || [],
        itemKind: "product", taxRate: Number(item.taxRate ?? product?.taxRate ?? 19), voucherCode: null
      };
    });
    const tickets = structuredClone(app.data.tickets);
    const saleItems = structuredClone(app.data.tableSaleItems || {});
    const hadItems = (saleItems[table.id] || []).length > 0;
    saleItems[table.id] = [...(saleItems[table.id] || []), ...cartItems];
    const stations = [...new Set(cartItems.map((item) => item.station))];
    const orderNumber = `#QR${orderID.slice(0, 4).toUpperCase()}`;
    stations.forEach((station) => {
      const items = cartItems.filter((item) => item.station === station);
      const now = swiftDate();
      tickets.push({
        id: uuid(), table: table.number ? `${table.name} · ${table.number}` : table.name, station,
        items: items.map((item) => `${item.quantity}x ${item.name}`), status: "Neu", minutesWaiting: 0,
        createdAt: now, updatedAt: now, area: table.area, guests: table.guests, orderNumber,
        serviceName: order.guest_name ? `QR · ${order.guest_name}` : "QR-Bestellung", course: "Hauptgang", priority: "Normal",
        lineItems: items.map((item) => ({ id: uuid(), productID: item.productID, name: item.name, quantity: item.quantity, variants: [], extras: [], notes: item.notes, allergens: item.allergens, status: "Offen" })),
        comments: [], isReorder: hadItems, isDeferred: false, deferredAt: null
      });
    });
    await savePatch({ tables, tickets, tableSaleItems: saleItems }, `Bestellung für ${table.name} ist in der Küche.`);
  } catch (error) {
    toast("Nicht möglich", error.message, "error");
    loadQrOrders();
  } finally {
    app.qrBusy = false;
  }
}

async function openTableQrCodes() {
  const booking = app.data.onlineBookingConfiguration || {};
  const publicID = booking.publicID;
  let enabled = false;
  try {
    await ensureSession();
    const response = await fetch(`${SUPABASE_URL}/rest/v1/table_qr_settings?restaurant_id=eq.${encodeURIComponent(app.workspace.restaurantId)}&select=ordering_enabled`, { headers: authHeaders(false) });
    enabled = Boolean((await response.json())?.[0]?.ordering_enabled);
  } catch {}
  const tables = app.data.tables.filter((table) => !table.isPlaceholder);
  const urlFor = (table) => `https://gastportal.haviko.de/?r=${encodeURIComponent(publicID)}&table=${encodeURIComponent(table.id)}`;
  openModal({
    eyebrow: "Tische",
    title: "Bestellen am Tisch",
    body: `
      <div class="bz-pay">
        <label class="bz-switchrow"><span><b>Gäste dürfen per QR-Code bestellen</b><small>Bestellungen landen erst nach deiner Bestätigung in der Küche. Bezahlt wird wie gewohnt.</small></span>
          <input id="qr-ordering-enabled" type="checkbox" ${enabled ? "checked" : ""} ${app.workspace.role === "restaurant_manager" ? "" : "disabled"}></label>
        ${publicID ? `<p class="bz-muted">Die QR-Codes bleiben gleich. Bereits gedruckte Tisch-Codes funktionieren weiter.</p>
        <div class="bz-qrgrid">${tables.map((table) => `<figure class="bz-qrcard"><div class="bz-qr" data-qr-url="${escapeHTML(urlFor(table))}"></div><figcaption><b>${escapeHTML(table.name)}</b><small>${escapeHTML(table.area || "")}</small></figcaption></figure>`).join("")}</div>`
        : `<div class="inline-alert"><strong>Online-Profil fehlt</strong><span>Veröffentliche zuerst die Online-Reservierung in den Einstellungen. Danach gibt es für jeden Tisch einen QR-Code.</span></div>`}
      </div>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Fertig</button>${publicID ? `<button class="primary" type="button" data-modal-action="print-table-qr">QR-Codes drucken</button>` : ""}`
  });
  $("qr-ordering-enabled")?.addEventListener("change", async (event) => {
    try {
      await rpc("set_table_qr_ordering", { p_restaurant_id: app.workspace.restaurantId, p_enabled: event.target.checked });
      toast("Gespeichert", event.target.checked ? "Gäste können jetzt am Tisch bestellen." : "Bestellen am Tisch ist aus.", "success");
    } catch (error) {
      event.target.checked = !event.target.checked;
      toast("Nicht gespeichert", error.message, "error");
    }
  });
  for (let i = 0; i < 20 && !window.QRCode?.toDataURL; i++) await new Promise((r) => setTimeout(r, 150));
  for (const box of document.querySelectorAll("[data-qr-url]")) {
    const data = await window.QRCode.toDataURL(box.dataset.qrUrl, { margin: 1, width: 240, color: { dark: "#094038", light: "#ffffff" } });
    box.innerHTML = `<img src="${data}" alt="QR-Code">`;
  }
}

function printTableQrCodes() {
  const cards = [...document.querySelectorAll(".bz-qrcard")].map((card) => card.outerHTML).join("");
  const win = window.open("", "_blank");
  if (!win) return toast("Pop-up blockiert", "Erlaube Pop-ups, um die QR-Codes zu drucken.", "error");
  win.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Tisch-QR-Codes</title><style>
    body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;margin:24px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
    figure{margin:0;border:1px solid #ddd;border-radius:16px;padding:16px;text-align:center;break-inside:avoid}
    img{width:180px;height:180px}b{display:block;font-size:20px;margin-top:8px}small{color:#666}
    p{margin:6px 0 0;font-size:13px;color:#094038;font-weight:600}</style></head><body>
    <div class="g">${cards.replace(/<\/figcaption>/g, "<p>Scannen &amp; bestellen</p></figcaption>")}</div>
    </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

function renderOrders() {
  const stages = [
    { id: "working", title: "In Arbeit", icon: "flame" },
    { id: "ready", title: "Abholbereit", icon: "bell" },
    { id: "delivered", title: "Fertig", icon: "check" }
  ];
  const stage = stages.some((item) => item.id === app.orderStage) ? app.orderStage : "working";
  const tickets = (app.data.tickets || []).filter((ticket) => {
    if (stage === "working") return ticket.status === "Neu" || ticket.status === "In Zubereitung";
    if (stage === "ready") return ticket.status === "Fertig";
    return ticket.status === "Serviert";
  });
  const groups = new Map();
  tickets.forEach((ticket) => {
    const key = `${ticket.orderNumber || ticket.id}|${ticket.table}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(ticket);
  });
  const time = (ticket) => dateFromSwift(ticket.updatedAt || ticket.createdAt).getTime();
  let list = [...groups.values()].map((items) => ({
    items,
    table: items[0].table,
    area: items[0].area || "",
    guests: Number(items[0].guests || 0),
    orderNumber: items[0].orderNumber || "",
    serviceName: items[0].serviceName || "",
    isReorder: items.some((t) => t.isReorder),
    urgent: items.some((t) => t.priority === "Hoch" || t.priority === "Dringend"),
    oldest: Math.min(...items.map(time)),
    latest: Math.max(...items.map(time))
  }));
  list.sort((a, b) => stage === "delivered" ? b.latest - a.latest : (Number(b.urgent) - Number(a.urgent)) || (a.oldest - b.oldest));
  if (stage === "delivered") list = list.slice(0, 50);
  const forecast = kitchenLoadForecast();
  const empty = {
    working: ["Keine Bestellungen in Arbeit", "Gesendete Bons zeigen hier ihren aktuellen Küchenstatus."],
    ready: ["Nichts abzuholen", "Fertige Gerichte erscheinen hier automatisch mit Abholstation und Ziel."],
    delivered: ["Noch nichts fertiggestellt", "Abgeholte Bestellungen werden hier als fertig protokolliert."]
  }[stage];
  const minutes = (ticket) => Math.max(0, Math.round((Date.now() - dateFromSwift(ticket.createdAt).getTime()) / 60000));
  $("view").innerHTML = `
    <div class="bz-orders">
      <div class="bz-seg wide">
        ${stages.map((item) => {
          const count = (app.data.tickets || []).filter((t) => item.id === "working" ? (t.status === "Neu" || t.status === "In Zubereitung") : item.id === "ready" ? t.status === "Fertig" : false).length;
          return `<button class="${item.id === stage ? "on" : ""}" type="button" data-order-stage="${escapeHTML(item.id)}">${bzIcon(item.icon)}<span>${item.title}${count ? ` · ${count}` : ""}</span></button>`;
        }).join("")}
      </div>
      ${forecast ? `<div class="bz-hint">${bzIcon("flame")}<span>${escapeHTML(forecast)}</span></div>` : ""}
      ${renderQrOrderCards()}
      ${list.length ? list.map((group) => `
        <article class="bz-ocard ${stage}">
          <header>
            <div><h3>${escapeHTML(group.table)}</h3>
              <small>${group.area ? `${bzIcon("table")}${escapeHTML(group.area)}` : ""}${group.guests ? ` ${bzIcon("team")}${group.guests}` : ""}</small></div>
            <div class="bz-ostate"><code>${escapeHTML(group.orderNumber)}</code><span>${bzIcon(stages.find((x) => x.id === stage).icon)}${stages.find((x) => x.id === stage).title}</span></div>
          </header>
          ${group.isReorder || group.urgent ? `<div class="bz-oflags">${group.isReorder ? `<span>NACHBESTELLUNG</span>` : ""}${group.urgent ? `<span class="red">DRINGEND</span>` : ""}</div>` : ""}
          ${group.items.map((ticket) => `
            <div class="bz-orow">
              <div class="bz-orow-head">
                <strong class="${stage === "ready" ? "green" : ""}">${stage === "ready" ? `Abholen bei ${escapeHTML(ticket.station)}` : escapeHTML(ticket.station)}${stage === "working" ? ` · ${escapeHTML(ticket.status)}` : ""}</strong>
                <span class="${minutes(ticket) >= 15 && stage !== "delivered" ? "late" : ""}">${bzIcon("clock")}${minutes(ticket)} min</span>
              </div>
              <ul>${(ticket.lineItems?.length ? ticket.lineItems : (ticket.items || []).map((name) => ({ name, quantity: "" }))).map((item) => `
                <li class="${item.status === "Fertig" ? "done" : ""}">${bzIcon(item.status === "Fertig" ? "check" : "tray")}<span>${item.quantity ? `${Number(item.quantity)}× ` : ""}${escapeHTML(item.name)}${item.extras?.length ? ` · ${escapeHTML(item.extras.join(", "))}` : ""}${item.notes ? `<small>${escapeHTML(item.notes)}</small>` : ""}</span></li>`).join("")}
              </ul>
              ${stage === "ready" ? `<div class="bz-orow-foot"><span>${bzIcon("chev")}Zu ${escapeHTML(ticket.table)}${ticket.area ? ` · ${escapeHTML(ticket.area)}` : ""}</span><button class="bz-pillbtn green" type="button" data-ticket-collect="${escapeHTML(ticket.id)}">${bzIcon("check")}Abgeholt</button></div>` : ""}
              ${stage === "working" ? `<div class="bz-orow-foot"><span></span><button class="bz-pillbtn" type="button" data-ticket-advance="${escapeHTML(ticket.id)}">${ticket.status === "Neu" ? "Zubereitung starten" : "Fertig melden"}</button></div>` : ""}
            </div>`).join("")}
          ${group.items.length > 1 && stage === "ready" ? `<button class="bz-pillbtn green wide" type="button" data-ticket-collect-all="${escapeHTML(group.orderNumber)}" data-table="${escapeHTML(group.table)}">${bzIcon("check")}Alles für ${escapeHTML(group.table)} abgeholt</button>` : ""}
          ${group.serviceName ? `<p class="bz-muted">${bzIcon("team")}Bestellt von ${escapeHTML(group.serviceName)}</p>` : ""}
        </article>`).join("") : emptyHTML(empty[0], empty[1])}
    </div>`;
}

async function bzUpdateTickets(ids, status, message) {
  const tickets = structuredClone(app.data.tickets);
  const now = swiftDate();
  tickets.forEach((ticket) => {
    if (!ids.includes(ticket.id)) return;
    ticket.status = status;
    ticket.updatedAt = now;
    if (status === "Fertig") (ticket.lineItems || []).forEach((item) => { item.status = "Fertig"; });
  });
  await savePatch({ tickets }, message);
}

function renderCounter() {
  const categories = ["Alle", ...new Set(app.data.categories || [])];
  if (!categories.includes(app.counterCategory)) app.counterCategory = "Alle";
  const products = [...app.data.products]
    .filter((product) => product.isAvailable !== false)
    .filter((product) => app.counterCategory === "Alle" || product.category === app.counterCategory)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), "de"));
  const cartTotal = counterCartTotal();
  const cashDay = activeCashDay();
  const fiscalReady = app.data.fiscalizationState === "ready" || app.data.fiscalizationState === "testMode";
  $("view").innerHTML = `
    <div class="page-tools">
      <div><h2>Theke</h2><p>Schnellverkauf für Laufkundschaft.</p></div>
      <div class="tool-actions">
        <span class="badge ${cashDay ? "green" : "orange"}">${cashDay ? "Kassentag offen" : "Kassentag geschlossen"}</span>
        <span class="badge ${fiscalReady ? "green" : "orange"}">${fiscalReady ? "Fiskal bereit" : "Fiskal offen"}</span>
      </div>
    </div>
    <div class="filter-row">
      ${categories.map((category) => `<button class="filter-button ${category === app.counterCategory ? "selected" : ""}" type="button" data-counter-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("")}
    </div>
    <div class="counter-layout">
      <section class="section">
        <header class="section-header"><h2>Produkte</h2><span class="badge">${products.length}</span></header>
        <div class="section-body">
          ${products.length ? `<div class="product-grid equal-tile-grid">
            ${products.map((product) => `
              <button class="product-card counter-product-card" type="button" data-counter-product-id="${escapeHTML(product.id)}" style="--product-color:${itemColor(product.colorName)}">
                <header><div><h3>${escapeHTML(product.name)}</h3><p>${escapeHTML(product.category)} · ${escapeHTML(product.station)}</p></div></header>
                <strong>${formatCurrency(product.price)}</strong>
                <footer><span class="badge">${Number(product.taxRate || 0)} % MwSt.</span><span class="row-button">Hinzufügen</span></footer>
              </button>`).join("")}
          </div>` : emptyHTML("Keine Produkte", "Aktive Produkte erscheinen hier für den Thekenverkauf.")}
        </div>
      </section>
      <aside class="section">
        <header class="section-header"><h2>Warenkorb</h2><strong>${formatCurrency(cartTotal)}</strong></header>
        <div class="section-body compact-list">
          ${app.counterCart.length ? app.counterCart.map((item) => `
            <div class="compact-row no-icon">
              <div class="activity-copy"><strong>${Number(item.quantity || 1)}× ${escapeHTML(item.name)}</strong><span>${formatCurrency(item.price)} Einzelpreis</span></div>
              <div class="row-actions">
                <button class="row-button" type="button" data-counter-dec-id="${escapeHTML(item.id)}">−</button>
                <button class="row-button" type="button" data-counter-inc-id="${escapeHTML(item.id)}">+</button>
                <button class="row-button danger-text" type="button" data-counter-remove-id="${escapeHTML(item.id)}">Entfernen</button>
              </div>
            </div>`).join("") : emptyHTML("Warenkorb leer", "Wähle links Produkte aus.")}
        </div>
        <div class="section-body">

          <button class="primary full" type="button" data-action="counter-checkout" ${!app.counterCart.length || !cashDay ? "disabled" : ""}>Bezahlen · ${formatCurrency(cartTotal)}</button>
        </div>
      </aside>
    </div>
  `;
}

function renderVouchers() {
  const vouchers = [...app.data.vouchers].sort(
    (a, b) => dateFromSwift(b.createdAt) - dateFromSwift(a.createdAt)
  );
  const active = vouchers.filter((voucher) => voucher.isActive !== false && Number(voucher.remainingBalance || 0) > 0);
  const remaining = active.reduce((sum, voucher) => sum + Number(voucher.remainingBalance || 0), 0);
  const configuration = app.data.voucherConfiguration || {};
  $("view").innerHTML = `
    <div class="page-tools">
      <div><h2>Gutscheine</h2><p>Gutscheinbestand, Restwerte und Codeformat.</p></div>
      <div class="tool-actions"><button class="secondary" type="button" data-action="voucher-settings">Codeformat</button></div>
    </div>
    <div class="metric-grid">
      ${metric("Aktive Gutscheine", String(active.length), "mit offenem Restwert")}
      ${metric("Offener Wert", formatCurrency(remaining), "noch nicht eingelöst")}
      ${metric("Ausgestellt", String(vouchers.length), "gesamt")}
      ${metric("Code-Beispiel", voucherCodePreview(configuration), "aktuelles Format")}
    </div>
    <section class="section table-section">
      <header class="section-header"><h2>Gutscheinliste</h2><span class="badge">${vouchers.length}</span></header>
      ${vouchers.length ? `<table class="data-table">
        <thead><tr><th>Code</th><th>Ausgestellt</th><th>Startwert</th><th>Restwert</th><th>Status</th><th></th></tr></thead>
        <tbody>${vouchers.map((voucher) => {
          const status = voucherStatus(voucher);
          return `
            <tr>
              <td><strong>${escapeHTML(voucher.code)}</strong><br><small>${escapeHTML(voucher.createdBy || "–")}</small></td>
              <td>${formatDate(voucher.createdAt, { dateStyle: "medium" })}</td>
              <td>${formatCurrency(voucher.initialBalance)}</td>
              <td>${formatCurrency(voucher.remainingBalance)}</td>
              <td><span class="badge ${status.className}">${status.title}</span></td>
              <td><button class="row-button" type="button" data-voucher-id="${escapeHTML(voucher.id)}">Details</button></td>
            </tr>`;
        }).join("")}</tbody>
      </table>` : emptyHTML("Noch keine Gutscheine", "Verkaufte Gutscheine erscheinen nach dem Checkout hier.")}
    </section>
  `;
}

function addCounterProduct(productID) {
  const product = app.data.products.find((item) => item.id === productID);
  if (!product || product.isAvailable === false) return;
  const existing = app.counterCart.find((item) => item.productID === productID);
  if (existing) {
    existing.quantity = Number(existing.quantity || 1) + 1;
  } else {
    app.counterCart.push({
      id: uuid(),
      productID: product.id,
      name: product.name,
      price: Number(product.price || 0),
      quantity: 1,
      taxRate: Number(product.taxRate || 0),
      station: product.station,
      itemKind: "product"
    });
  }
  renderCounter();
}

function updateCounterCartItem(itemID, delta) {
  const item = app.counterCart.find((entry) => entry.id === itemID);
  if (!item) return;
  item.quantity = Math.max(1, Number(item.quantity || 1) + delta);
  renderCounter();
}

function removeCounterCartItem(itemID) {
  app.counterCart = app.counterCart.filter((item) => item.id !== itemID);
  renderCounter();
}

function openCounterCheckout() {
  if (blockOperationalAction()) return;
  if (!app.fiscalStatus) loadFiscalStatus();
  const methods = bzPayMethods(false);
  if (!app.payMethodID || !methods.some((m) => m.id === app.payMethodID)) app.payMethodID = methods[0]?.id || "";
  const total = counterCartTotal();
  const counterMethod = methods.find((m) => m.id === app.payMethodID);
  openModal({
    eyebrow: "Theke",
    title: "Bezahlen",
    body: `
      <div class="bz-pay">
        <div class="bz-pay-total"><small>Summe</small><strong>${formatCurrency(total)}</strong></div>
        <div class="bz-bon">${app.counterCart.map((item) => `<div class="bz-bonrow"><span>${Number(item.quantity || 1)}× ${escapeHTML(item.name)}</span><strong>${formatCurrency(Number(item.price || 0) * Number(item.quantity || 1))}</strong></div>`).join("")}</div>
        <div class="bz-methods">
          ${methods.map((method) => `<button class="bz-method ${method.id === app.payMethodID ? "on" : ""}" type="button" data-modal-action="pay-method" data-id="${escapeHTML(method.id)}" data-table="counter">${bzIcon(bzMethodIcon(method))}<span>${escapeHTML(method.name)}</span></button>`).join("")}
        </div>
        ${bzIsVoucher(counterMethod) ? `<label class="field"><span>Gutscheincode</span><input id="pay-voucher" type="text" autocomplete="off" value="${escapeHTML(app.payDraft?.voucher || "")}"></label>` : ""}
        <p class="bz-muted">Der Beleg wird über die TSE signiert, genau wie in der App.</p>
      </div>`,
    footer: `
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary bz-green" type="button" data-modal-action="submit-counter-payment" ${total > 0 && app.payMethodID && activeCashDay() ? "" : "disabled"}>Kassieren · ${formatCurrency(total)}</button>`
  });
}

async function submitCounterPayment() {
  if (blockOperationalAction() || app.paying) return;
  bzReadPayDraft();
  const method = bzPayMethods(false).find((m) => m.id === app.payMethodID);
  const gross = Math.round(counterCartTotal() * 100) / 100;
  if (!method || gross <= 0 || !activeCashDay()) return;
  let counterVouchers = null;
  const counterExtra = {};
  if (bzIsVoucher(method)) {
    const voucher = bzFindVoucher(app.payDraft?.voucher, gross);
    if (!voucher) { toast("Gutschein", "Gutschein ungültig oder Restwert zu niedrig.", "error"); return; }
    counterVouchers = structuredClone(app.data.vouchers);
    const v = counterVouchers.find((item) => item.id === voucher.id);
    v.remainingBalance = Math.round((Number(v.remainingBalance) - gross) * 100) / 100;
    if (v.remainingBalance <= 0.004) { v.remainingBalance = 0; v.isActive = false; }
    counterExtra.voucherCode = String(voucher.code).toUpperCase();
  }
  const lineItems = app.counterCart.map((item) => {
    const product = app.data.products.find((p) => p.id === item.productID);
    return { id: uuid(), name: item.name, quantity: Number(item.quantity || 1), unitPrice: Number(item.price || 0), taxRate: Number(item.taxRate ?? product?.taxRate ?? 19), itemKind: "product" };
  });
  const sale = {
    id: uuid(),
    items: app.counterCart.map((item) => ({ id: uuid(), productID: item.productID, name: item.name, station: item.station || "Theke", price: Number(item.price || 0), quantity: Number(item.quantity || 1), variants: [], extras: [], notes: "", allergens: [] })),
    amount: gross, methodName: method.name, createdBy: app.workspace.displayName || "", createdAt: swiftDate()
  };
  const button = document.querySelector('[data-modal-action="submit-counter-payment"]');
  if (button) { button.disabled = true; button.textContent = "Wird signiert …"; }
  app.paying = true;
  try {
    const receipt = await bzRecordSale({
      source: "Theke", sourceName: "Theke", lineItems, gross, tip: 0, method,
      extraPatch: { counterSales: [sale, ...(app.data.counterSales || [])], ...(counterVouchers ? { vouchers: counterVouchers } : {}) },
      paymentExtra: counterExtra
    });
    if (receipt) { app.counterCart = []; app.payDraft = null; await bzShowReceipt(receipt); }
    else if (button) { button.disabled = false; button.textContent = "Erneut versuchen"; }
  } finally {
    app.paying = false;
  }
}

function openVoucherDetail(voucherID) {
  const voucher = app.data.vouchers.find((item) => item.id === voucherID);
  if (!voucher) return;
  const status = voucherStatus(voucher);
  const canManage = ["restaurant_manager", "management"].includes(app.workspace?.role);
  openModal({
    eyebrow: "Gutschein",
    title: voucher.code,
    body: `
      <div class="detail-list">
        <div><span>Status</span><strong><span class="badge ${status.className}">${status.title}</span></strong></div>
        <div><span>Startwert</span><strong>${formatCurrency(voucher.initialBalance)}</strong></div>
        <div><span>Restwert</span><strong>${formatCurrency(voucher.remainingBalance)}</strong></div>
        <div><span>Ausgestellt</span><strong>${formatDate(voucher.createdAt)}</strong></div>
        <div><span>Erstellt von</span><strong>${escapeHTML(voucher.createdBy || "–")}</strong></div>
      </div>
    `,
    footer: `${canManage ? `<button class="secondary" type="button" data-modal-action="toggle-voucher" data-id="${escapeHTML(voucher.id)}">${voucher.isActive === false ? "Aktivieren" : "Sperren"}</button>` : ""}<button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
}

async function toggleVoucher(voucherID) {
  const vouchers = app.data.vouchers.map((voucher) =>
    voucher.id === voucherID ? { ...voucher, isActive: voucher.isActive === false } : voucher
  );
  if (await savePatch({ vouchers }, "Gutscheinstatus wurde gespeichert.")) closeModal();
}

function openVoucherSettings() {
  const configuration = app.data.voucherConfiguration || {};
  openModal({
    eyebrow: "Gutscheine",
    title: "Codeformat",
    body: `
      <form id="voucher-settings-form">
        <div class="field-grid">
          <label class="field"><span>Format</span><select id="voucher-style">
            ${["Buchstaben + Zahlen", "Nur Zahlen", "Nur Buchstaben"].map((style) => `<option value="${style}" ${configuration.style === style ? "selected" : ""}>${style}</option>`).join("")}
          </select></label>
          <label class="field"><span>Prefix</span><input id="voucher-prefix" maxlength="8" value="${escapeHTML(configuration.prefix || "GUT")}"></label>
          <label class="field"><span>Länge</span><input id="voucher-length" type="number" min="4" max="16" value="${Number(configuration.length || 6)}"></label>
          <label class="check-row"><input id="voucher-separator" type="checkbox" ${configuration.usesSeparator === false ? "" : "checked"}><span>Trennzeichen verwenden</span></label>
        </div>
        <p class="modal-note">Beispiel: <strong>${escapeHTML(voucherCodePreview(configuration))}</strong></p>
      </form>
    `,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="save-voucher-settings">Speichern</button>`
  });
}

async function saveVoucherSettings() {
  const prefix = $("voucher-prefix")?.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") || "GUT";
  const length = Math.max(4, Math.min(16, Number($("voucher-length")?.value || 6)));
  const configuration = {
    style: $("voucher-style")?.value || "Buchstaben + Zahlen",
    prefix,
    length,
    usesSeparator: $("voucher-separator")?.checked !== false
  };
  if (await savePatch({ voucherConfiguration: configuration }, "Gutscheinformat wurde gespeichert.")) closeModal();
}


// ---------- Erweiterungen: Gutscheine und Rabatte, Anzeigen (gleicher Stand wie in der App) ----------

const EXTENSION_CARDS = [
  { id: "promotions", title: "Gutscheine und Rabatte", icon: "tag", summary: "Rabatt-Abzeichen im Gastportal und Gutscheincodes für Online-Bestellungen." },
  { id: "ads", title: "Anzeigen", icon: "star", summary: "Weiter oben im Gastportal. Keine Grundgebühr, nur Provision auf Bestellungen über die Anzeige." }
];

app.ext = app.ext || { promo: null, coupons: [], summary: null, loaded: false };

async function loadExtensions() {
  const restaurantID = app.workspace?.restaurantId;
  if (!restaurantID) return;
  try {
    const [promo, coupons, summary] = await Promise.all([
      rpc("get_restaurant_promotions", { p_restaurant_id: restaurantID }),
      rpc("list_restaurant_coupons", { p_restaurant_id: restaurantID }),
      rpc("ad_orders_summary", { p_restaurant_id: restaurantID, p_days: 30 })
    ]);
    app.ext = { promo, coupons: coupons || [], summary, loaded: true };
  } catch (error) {
    app.ext.loaded = true;
    toast("Erweiterungen", "Der Stand konnte nicht geladen werden.", "error");
  }
  if (app.route === "extensions") renderExtensions();
}

async function saveExtensionPromo(patch, message) {
  const restaurantID = app.workspace?.restaurantId;
  const next = { ...app.ext.promo, ...patch };
  try {
    await rpc("save_restaurant_promotions", {
      p_restaurant_id: restaurantID,
      p_discount_enabled: !!next.discount_enabled,
      p_discount_percent: Number(next.discount_percent) || 10,
      p_ads_enabled: !!next.ads_enabled,
      p_ads_radius_km: Number(next.ads_radius_km) || 15,
      p_promotions_active: !!next.promotions_active,
      p_ads_active: !!next.ads_active
    });
    app.ext.promo = next;
    if (message) toast("Gespeichert", message);
  } catch (error) {
    toast("Nicht gespeichert", "Bitte versuche es erneut.", "error");
  }
  renderExtensions();
}

function extensionActive(id) {
  return !!(id === "promotions" ? app.ext.promo?.promotions_active : app.ext.promo?.ads_active);
}

function renderExtensions() {
  if (!app.ext.loaded) {
    $("view").innerHTML = `<div class="page-tools"><div><h2>Erweiterungen</h2><p>Lade …</p></div></div>`;
    loadExtensions();
    return;
  }
  const promo = app.ext.promo || {};
  const active = EXTENSION_CARDS.filter((card) => extensionActive(card.id));
  const others = EXTENSION_CARDS.filter((card) => !extensionActive(card.id));
  const card = (item, isActive) => `
    <article class="section" style="display:flex;align-items:center;gap:14px;padding:16px">
      <span class="bz-ricon" style="--rc:#0a8f70">${bzIcon(item.icon)}</span>
      <div style="flex:1"><strong>${item.title}</strong><div style="color:var(--muted,#6c7471);font-size:13px">${item.summary}</div></div>
      ${isActive
        ? `<span class="badge">Aktiv</span><button class="secondary" type="button" data-action="ext-ask-deactivate" data-id="${escapeHTML(item.id)}">Deaktivieren</button>`
        : `<button class="primary" type="button" data-action="ext-activate" data-id="${escapeHTML(item.id)}">Hinzufügen</button>`}
    </article>`;
  const percent = Number(app.ext.summary?.commission_percent ?? promo.ads_commission_percent ?? 5);
  const coupons = app.ext.coupons || [];
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Erweiterungen</h2><p>Hinzufügen schaltet eine Funktion nur frei, es wird nichts installiert. Weitere Erweiterungen verwaltest du in der haviko.-App.</p></div></div>
    ${active.length ? `<h3 style="margin:8px 0">Aktiv</h3>${active.map((item) => card(item, true)).join("")}` : ""}
    ${others.length ? `<h3 style="margin:16px 0 8px">Verfügbar</h3>${others.map((item) => card(item, false)).join("")}` : ""}
    ${extensionActive("promotions") ? `
    <section class="section" style="padding:18px;margin-top:16px">
      <header class="section-header"><h2>Gutscheine und Rabatte</h2></header>
      <label class="check-row"><input type="checkbox" data-action="ext-toggle-discount" ${promo.discount_enabled ? "checked" : ""}><span>Rabatt im Gastportal anzeigen (gilt automatisch bei Online-Bestellungen)</span></label>
      <label class="field" style="max-width:220px"><span>Rabatt in %</span><input id="ext-discount-percent" type="number" min="1" max="90" value="${Number(promo.discount_percent || 10)}"></label>
      <button class="secondary" type="button" data-action="ext-save-discount">Rabatt speichern</button>
      <h3 style="margin:22px 0 8px">Gutscheincodes</h3>
      ${coupons.length ? `<table class="data-table"><thead><tr><th>Code</th><th>Vorteil</th><th>Gültig bis</th><th>Eingelöst</th><th>Status</th><th></th></tr></thead><tbody>
        ${coupons.map((c) => `<tr><td><strong>${escapeHTML(c.code)}</strong></td><td>${c.kind === "percent" ? `${Number(c.value)} %` : formatCurrency(Number(c.value))}</td><td>${c.valid_until ? formatDate(c.valid_until, { day: "2-digit", month: "2-digit", year: "numeric" }) : "unbegrenzt"}</td><td>${c.uses}${c.max_uses ? ` / ${c.max_uses}` : ""}</td><td>${c.is_active ? "Aktiv" : "Aus"}</td><td><button class="secondary" type="button" data-action="ext-edit-coupon" data-id="${escapeHTML(c.id)}">Bearbeiten</button> <button class="secondary" type="button" data-action="ext-delete-coupon" data-id="${escapeHTML(c.id)}">Löschen</button></td></tr>`).join("")}
      </tbody></table>` : `<p>Noch keine Gutscheincodes.</p>`}
      <button class="primary" type="button" data-action="ext-edit-coupon" data-id="" style="margin-top:12px">Neuen Code erstellen</button>
    </section>` : ""}
    ${extensionActive("ads") ? `
    <section class="section" style="padding:18px;margin-top:16px">
      <header class="section-header"><h2>Anzeigen</h2></header>
      <div class="metric-grid">
        ${metric("Bestellungen über Anzeigen", String((app.ext.summary?.orders || []).length), "letzte 30 Tage")}
        ${metric("Bestellwert", formatCurrency(Number(app.ext.summary?.order_total || 0)), "über Anzeigen")}
        ${metric("Provision", formatCurrency(Number(app.ext.summary?.commission_total || 0)), `${percent} % vom Bestellwert`)}
      </div>
      <label class="check-row" style="margin-top:12px"><input type="checkbox" data-action="ext-toggle-ads" ${promo.ads_enabled ? "checked" : ""}><span>Weiter oben im Gastportal erscheinen (gekennzeichnet mit „Anzeige“)</span></label>
      <label class="field" style="max-width:220px"><span>Umkreis in km</span><input id="ext-ads-radius" type="number" min="1" max="100" value="${Number(promo.ads_radius_km || 15)}"></label>
      <button class="secondary" type="button" data-action="ext-save-ads">Umkreis speichern</button>
      <p class="modal-note">Keine Grundgebühr. haviko. erhält ${percent} % vom Bestellwert jeder Online-Bestellung, die über deine Anzeige entsteht. Die Provision wird monatlich abgerechnet.</p>
    </section>` : ""}
  `;
}

function handleExtensionAction(action, data) {
  const id = data.id;
  if (action === "ext-activate") saveExtensionPromo(id === "promotions" ? { promotions_active: true } : { ads_active: true }, "Erweiterung hinzugefügt.");
  if (action === "ext-ask-deactivate") {
    const item = EXTENSION_CARDS.find((card) => card.id === id);
    openModal({
      eyebrow: "Erweiterungen",
      title: `${item?.title || "Erweiterung"} deaktivieren?`,
      body: `<p>Die Funktion wird ausgeblendet und im Gastportal nicht mehr angezeigt. Daten und Einstellungen bleiben erhalten.</p>`,
      footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="ext-confirm-deactivate" data-id="${escapeHTML(id)}">Deaktivieren</button>`
    });
  }
  if (action === "ext-toggle-discount") saveExtensionPromo({ discount_enabled: document.querySelector('[data-action="ext-toggle-discount"]').checked });
  if (action === "ext-save-discount") saveExtensionPromo({ discount_percent: Math.max(1, Math.min(90, Number($("ext-discount-percent")?.value || 10))) }, "Rabatt gespeichert.");
  if (action === "ext-toggle-ads") saveExtensionPromo({ ads_enabled: document.querySelector('[data-action="ext-toggle-ads"]').checked });
  if (action === "ext-save-ads") saveExtensionPromo({ ads_radius_km: Math.max(1, Math.min(100, Number($("ext-ads-radius")?.value || 15))) }, "Umkreis gespeichert.");
  if (action === "ext-edit-coupon") openExtensionCouponEditor(id);
  if (action === "ext-delete-coupon") deleteExtensionCoupon(id);
}

async function confirmExtensionDeactivation(id) {
  closeModal();
  await saveExtensionPromo(id === "promotions"
    ? { promotions_active: false, discount_enabled: false }
    : { ads_active: false, ads_enabled: false }, "Erweiterung deaktiviert.");
}

function openExtensionCouponEditor(id) {
  const coupon = (app.ext.coupons || []).find((item) => item.id === id) || {};
  openModal({
    eyebrow: "Gutscheine und Rabatte",
    title: coupon.id ? "Code bearbeiten" : "Neuer Code",
    body: `
      <form id="ext-coupon-form">
        <div class="field-grid">
          <label class="field"><span>Code</span><input id="ext-coupon-code" maxlength="24" value="${escapeHTML(coupon.code || "")}" placeholder="z. B. WILLKOMMEN10"></label>
          <label class="field"><span>Art</span><select id="ext-coupon-kind"><option value="percent" ${coupon.kind !== "amount" ? "selected" : ""}>Prozent</option><option value="amount" ${coupon.kind === "amount" ? "selected" : ""}>Betrag in €</option></select></label>
          <label class="field"><span>Wert</span><input id="ext-coupon-value" type="number" min="1" step="1" value="${Number(coupon.value || 10)}"></label>
          <label class="field"><span>Gültig bis (optional)</span><input id="ext-coupon-until" type="date" value="${coupon.valid_until ? coupon.valid_until.slice(0, 10) : ""}"></label>
          <label class="field"><span>Höchstens Einlösungen (optional)</span><input id="ext-coupon-max" type="number" min="1" value="${coupon.max_uses || ""}"></label>
          <label class="check-row"><input id="ext-coupon-active" type="checkbox" ${coupon.is_active === false ? "" : "checked"}><span>Aktiv</span></label>
        </div>
      </form>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="ext-save-coupon" data-id="${escapeHTML(coupon.id || "")}">Speichern</button>`
  });
}

async function saveExtensionCoupon(id) {
  const code = ($("ext-coupon-code")?.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 4) { toast("Code zu kurz", "Mindestens 4 Zeichen.", "error"); return; }
  const until = $("ext-coupon-until")?.value;
  try {
    await rpc("save_restaurant_coupon", {
      p_restaurant_id: app.workspace.restaurantId,
      p_id: id || null,
      p_code: code,
      p_kind: $("ext-coupon-kind")?.value || "percent",
      p_value: Number($("ext-coupon-value")?.value || 10),
      p_valid_until: until ? new Date(`${until}T23:59:59`).toISOString() : null,
      p_max_uses: Number($("ext-coupon-max")?.value) || null,
      p_is_active: $("ext-coupon-active")?.checked !== false
    });
    closeModal();
    toast("Gespeichert", "Der Code wurde gespeichert.");
    await loadExtensions();
  } catch (error) {
    toast("Nicht gespeichert", "Vielleicht gibt es den Code schon.", "error");
  }
}

async function deleteExtensionCoupon(id) {
  try {
    await rpc("delete_restaurant_coupon", { p_restaurant_id: app.workspace.restaurantId, p_id: id });
    await loadExtensions();
  } catch (error) {
    toast("Nicht gelöscht", "Bitte versuche es erneut.", "error");
  }
}

const BZ_RES_STATUS = [
  { status: "Zu bestätigen", icon: "bell", color: "#ef7b45" },
  { status: "Warteliste", icon: "clock", color: "#7a55b3" },
  { status: "Geplant", icon: "calendar", color: "#2878c7" },
  { status: "Platziert", icon: "team", color: "#0a8f70" },
  { status: "Beendet", icon: "check", color: "#6c7471" },
  { status: "Abgeschlossen", icon: "check", color: "#6c7471" },
  { status: "Storniert", icon: "lock", color: "#c83d4d" },
  { status: "Nicht erschienen", icon: "lock", color: "#c83d4d" }
];

function bzResRow(reservation, showTime = true) {
  const meta = BZ_RES_STATUS.find((item) => item.status === reservation.status) || BZ_RES_STATUS[2];
  return `
    <button class="bz-lrow" type="button" data-reservation-id="${escapeHTML(reservation.id)}">
      <span class="bz-ricon" style="--rc:${meta.color}">${bzIcon(meta.icon)}</span>
      <span class="bz-lcopy"><strong>${escapeHTML(reservation.name)}</strong><small>${Number(reservation.guests || 0)} Gäste · ${escapeHTML(reservation.table || "Ohne Tisch")}</small><em style="color:${meta.color}">${escapeHTML(reservation.status)}</em></span>
      ${showTime ? `<b class="bz-rtime">${formatDate(reservation.time, { hour: "2-digit", minute: "2-digit" })}</b>` : ""}
      ${bzIcon("chev", "chev")}
    </button>`;
}

function renderReservations() {
  const date = new Date(`${app.reservationDate}T12:00:00`);
  const isToday = app.reservationDate === localDateInput(new Date());
  const reservations = app.data.reservations
    .filter((reservation) => sameDay(reservation.time, app.reservationDate))
    .sort((a, b) => dateFromSwift(a.time) - dateFromSwift(b.time));
  const active = reservations.filter((item) => !["Storniert", "Nicht erschienen"].includes(item.status));
  const tableCount = new Set(active.map((item) => item.tableID).filter(Boolean)).size;
  const guests = active.reduce((sum, item) => sum + Number(item.guests || 0), 0);
  const unassigned = active.filter((item) => !item.tableID).length;
  const mode = app.reservationViewMode === "timeline" ? "timeline" : "list";
  let content = "";
  if (!reservations.length) {
    content = emptyHTML("Keine Reservierungen", "Für diesen Tag sind keine Gäste eingetragen.");
  } else if (mode === "list") {
    content = BZ_RES_STATUS.map((meta) => {
      const matches = reservations.filter((item) => item.status === meta.status);
      if (!matches.length) return "";
      return `<div class="bz-group"><h4 style="color:${meta.color}">${bzIcon(meta.icon)}${escapeHTML(meta.status)} · ${matches.length}</h4><div class="bz-list">${matches.map((item) => bzResRow(item)).join("")}</div></div>`;
    }).join("") + (() => {
      const other = reservations.filter((item) => !BZ_RES_STATUS.some((meta) => meta.status === item.status));
      return other.length ? `<div class="bz-group"><h4>Weitere · ${other.length}</h4><div class="bz-list">${other.map((item) => bzResRow(item)).join("")}</div></div>` : "";
    })();
  } else {
    const hours = [...new Set(reservations.map((item) => dateFromSwift(item.time).getHours()))].sort((a, b) => a - b);
    content = `<div class="bz-timeline">${hours.map((hour) => {
      const items = reservations.filter((item) => dateFromSwift(item.time).getHours() === hour);
      const people = items.filter((item) => !["Storniert", "Nicht erschienen"].includes(item.status)).reduce((sum, item) => sum + Number(item.guests || 0), 0);
      return `<div class="bz-tl-hour"><div class="bz-tl-label"><b>${String(hour).padStart(2, "0")}:00</b><small>${people} Pers.</small></div><div class="bz-list">${items.map((item) => bzResRow(item)).join("")}</div></div>`;
    }).join("")}</div>`;
  }
  $("view").innerHTML = `
    <div class="bz-res">
      <div class="bz-tbar">
        <button class="bz-circle" type="button" data-res-day="-1" aria-label="Vorheriger Tag">${bzIcon("chev", "flip")}</button>
        <label class="bz-datepill" aria-label="Datum wählen">
          <small>${isToday ? `Heute · ${escapeHTML(date.toLocaleDateString("de-DE", { weekday: "short" }))}` : escapeHTML(date.toLocaleDateString("de-DE", { weekday: "long" }))}</small>
          <strong>${escapeHTML(date.toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }))}</strong>
          <input id="reservation-date" type="date" value="${app.reservationDate}">
        </label>
        <button class="bz-circle" type="button" data-res-day="1" aria-label="Nächster Tag">${bzIcon("chev")}</button>
        ${isToday ? "" : `<button class="bz-chip" type="button" data-res-day="0">Heute</button>`}
        <span class="bz-spacer"></span>
        <button class="bz-circle accent" type="button" data-action="add-reservation" aria-label="Reservierung anlegen">${bzIcon("plus")}</button>
      </div>
      <div class="bz-daysum">
        <div><b>${bzIcon("calendar")}${active.length}</b><small>Buchungen</small></div>
        <div><b>${bzIcon("table")}${tableCount}</b><small>Tische</small></div>
        <div><b>${bzIcon("team")}${guests}</b><small>Personen</small></div>
        ${unassigned ? `<em>${unassigned} ohne Tisch</em>` : ""}
      </div>
      <div class="bz-seg wide" style="max-width:440px">
        <button class="${mode === "list" ? "on" : ""}" type="button" data-res-mode="list">${bzIcon("menu")}<span>Liste</span></button>
        <button class="${mode === "timeline" ? "on" : ""}" type="button" data-res-mode="timeline">${bzIcon("clock")}<span>Zeitleiste</span></button>
      </div>
      ${content}
    </div>`;
}

function renderAvailability() {
  const configuration = structuredClone(
    app.data.onlineBookingConfiguration || defaultOnlineBookingConfiguration(app.workspace)
  );
  const settings = configuration.restaurant.settings;
  const days = [...(settings.dayAvailability || [])].sort((a, b) => {
    const order = (weekday) => (weekday === 1 ? 7 : weekday - 1);
    return order(a.id) - order(b.id);
  });
  $("view").innerHTML = `
    <div class="page-tools">
      <div><h2>Verfügbarkeit</h2><p>Online-Buchungszeiten, Vorlauf und Sperrzeiten.</p></div>
      <div class="tool-actions"><button class="primary" type="button" data-action="save-availability">Speichern</button></div>
    </div>
    <section class="section">
      <header class="section-header"><h2>Buchungsregeln</h2><span class="badge ${settings.bookingEnabled ? "green" : "orange"}">${settings.bookingEnabled ? "Online aktiv" : "Online pausiert"}</span></header>
      <div class="section-body">
        <form id="availability-form">
          <div class="field-grid">
            <label class="check-row"><input id="availability-enabled" type="checkbox" ${settings.bookingEnabled ? "checked" : ""}><span>Online-Reservierung aktiv</span></label>
            <label class="check-row"><input id="availability-auto-confirm" type="checkbox" ${settings.automaticConfirmation ? "checked" : ""}><span>Automatisch bestätigen</span></label>
            <label class="field"><span>Standarddauer (Min.)</span><input id="availability-duration" type="number" min="15" max="360" step="15" value="${Number(settings.standardDurationMinutes || 90)}"></label>
            <label class="field"><span>Mindestvorlauf (Min.)</span><input id="availability-lead" type="number" min="0" max="10080" step="15" value="${Number(settings.minimumLeadMinutes || 120)}"></label>
            <label class="field"><span>Max. Tage im Voraus</span><input id="availability-advance" type="number" min="1" max="365" value="${Number(settings.maximumAdvanceDays || 90)}"></label>
            <label class="field"><span>Max. Personen</span><input id="availability-party" type="number" min="1" max="99" value="${Number(settings.maximumPartySize || 10)}"></label>
            <label class="field"><span>Slot-Intervall (Min.)</span><input id="availability-slot" type="number" min="5" max="120" step="5" value="${Number(settings.slotIntervalMinutes || 15)}"></label>
            <label class="field"><span>Puffer (Min.)</span><input id="availability-buffer" type="number" min="0" max="180" step="5" value="${Number(settings.bufferMinutes || 15)}"></label>
          </div>
        </form>
      </div>
    </section>
    <section class="section table-section">
      <header class="section-header"><h2>Wochentage</h2></header>
      <table class="data-table availability-table">
        <thead><tr><th>Tag</th><th>Online</th><th>Von</th><th>Bis</th></tr></thead>
        <tbody>${days.map((day) => {
          const window = day.windows?.[0] || { startMinutes: 18 * 60, endMinutes: 21 * 60 };
          return `
            <tr data-availability-day="${escapeHTML(day.id)}">
              <td><strong>${weekdayName(day.id)}</strong></td>
              <td><label class="switch"><input id="availability-day-${day.id}" type="checkbox" ${day.isOpen ? "checked" : ""}><span></span></label></td>
              <td><input id="availability-start-${day.id}" type="time" value="${timeFromMinutes(window.startMinutes)}"></td>
              <td><input id="availability-end-${day.id}" type="time" value="${timeFromMinutes(window.endMinutes)}"></td>
            </tr>`;
        }).join("")}</tbody>
      </table>
    </section>
    <section class="section table-section">
      <header class="section-header">
        <h2>Sperrzeiten</h2>
        <button class="secondary" type="button" data-action="add-blocked-period">+ Sperrzeit</button>
      </header>
      ${(settings.blockedPeriods || []).length ? `<table class="data-table">
        <thead><tr><th>Titel</th><th>Von</th><th>Bis</th><th></th></tr></thead>
        <tbody>${settings.blockedPeriods.map((period) => `
          <tr>
            <td><strong>${escapeHTML(period.title || "Sperrzeit")}</strong></td>
            <td>${formatDate(period.startsAt || period.start, { dateStyle: "medium", timeStyle: "short" })}</td>
            <td>${formatDate(period.endsAt || period.end, { dateStyle: "medium", timeStyle: "short" })}</td>
            <td><button class="row-button danger-text" type="button" data-blocked-period-remove="${escapeHTML(period.id)}">Entfernen</button></td>
          </tr>`).join("")}</tbody>
      </table>` : emptyHTML("Keine Sperrzeiten", "Geschlossene Tage oder Sonderzeiten kannst du hier sperren.")}
    </section>
  `;
}

async function saveAvailability() {
  const configuration = structuredClone(
    app.data.onlineBookingConfiguration || defaultOnlineBookingConfiguration(app.workspace)
  );
  const settings = configuration.restaurant.settings;
  settings.bookingEnabled = $("availability-enabled")?.checked || false;
  settings.automaticConfirmation = $("availability-auto-confirm")?.checked || false;
  settings.standardDurationMinutes = Math.max(15, Math.min(360, Number($("availability-duration")?.value || 90)));
  settings.minimumLeadMinutes = Math.max(0, Math.min(10080, Number($("availability-lead")?.value || 120)));
  settings.maximumAdvanceDays = Math.max(1, Math.min(365, Number($("availability-advance")?.value || 90)));
  settings.maximumPartySize = Math.max(1, Math.min(99, Number($("availability-party")?.value || 10)));
  settings.slotIntervalMinutes = Math.max(5, Math.min(120, Number($("availability-slot")?.value || 15)));
  settings.bufferMinutes = Math.max(0, Math.min(180, Number($("availability-buffer")?.value || 15)));
  settings.dayAvailability = [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const existing = (settings.dayAvailability || []).find((day) => day.id === weekday) || {};
    const start = minutesFromTime($(`availability-start-${weekday}`)?.value, 18 * 60);
    const end = minutesFromTime($(`availability-end-${weekday}`)?.value, 21 * 60);
    return {
      ...existing,
      id: weekday,
      isOpen: $(`availability-day-${weekday}`)?.checked || false,
      windows: [{
        id: existing.windows?.[0]?.id || uuid(),
        startMinutes: Math.min(start, Math.max(start + 15, end)),
        endMinutes: Math.max(end, start + 15)
      }]
    };
  });
  await savePatch({ onlineBookingConfiguration: configuration }, "Verfügbarkeit wurde gespeichert.");
}

function openBlockedPeriodEditor() {
  const today = localDateInput(new Date());
  openModal({
    eyebrow: "Verfügbarkeit",
    title: "Sperrzeit",
    body: `
      <form id="blocked-period-form">
        <label class="field"><span>Titel</span><input id="blocked-title" value="Geschlossen"></label>
        <div class="field-grid">
          <label class="field"><span>Von</span><input id="blocked-start" type="datetime-local" value="${today}T12:00"></label>
          <label class="field"><span>Bis</span><input id="blocked-end" type="datetime-local" value="${today}T23:00"></label>
        </div>
      </form>
    `,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="save-blocked-period">Speichern</button>`
  });
}

async function saveBlockedPeriod() {
  const start = new Date($("blocked-start")?.value || "");
  const end = new Date($("blocked-end")?.value || "");
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    toast("Sperrzeit prüfen", "Ende muss nach Beginn liegen.", "error");
    return;
  }
  const configuration = structuredClone(
    app.data.onlineBookingConfiguration || defaultOnlineBookingConfiguration(app.workspace)
  );
  const periods = configuration.restaurant.settings.blockedPeriods || [];
  periods.push({
    id: uuid(),
    title: $("blocked-title")?.value.trim() || "Sperrzeit",
    startsAt: swiftDate(start),
    endsAt: swiftDate(end)
  });
  configuration.restaurant.settings.blockedPeriods = periods;
  if (await savePatch({ onlineBookingConfiguration: configuration }, "Sperrzeit wurde gespeichert.")) closeModal();
}

async function removeBlockedPeriod(periodID) {
  const configuration = structuredClone(
    app.data.onlineBookingConfiguration || defaultOnlineBookingConfiguration(app.workspace)
  );
  configuration.restaurant.settings.blockedPeriods =
    (configuration.restaurant.settings.blockedPeriods || []).filter((period) => period.id !== periodID);
  await savePatch({ onlineBookingConfiguration: configuration }, "Sperrzeit wurde entfernt.");
}

function statusBadge(status) {
  const type =
    ["Geplant", "Zu bestätigen"].includes(status) ? "blue" :
    ["Platziert", "Aktiv"].includes(status) ? "green" :
    ["Storniert", "Nicht erschienen", "Deaktiviert"].includes(status) ? "red" :
    status === "Warteliste" ? "purple" : "";
  return `<span class="badge ${type}">${escapeHTML(status)}</span>`;
}

function renderProducts() {
  const query = String(app.productSearch || "").trim().toLowerCase();
  if (app.productCategory && !app.data.categories.includes(app.productCategory)) app.productCategory = "";
  const filtered = app.data.products
    .filter((product) => !app.productCategory || product.category === app.productCategory)
    .filter((product) => !query || String(product.name).toLowerCase().includes(query));
  const chip = (category, title, color) => `<button class="bz-cat ${app.productCategory === category ? "on" : ""}" type="button" data-product-cat="${escapeHTML(category)}" style="--cc:${color}"><i></i>${escapeHTML(title)}</button>`;
  const sections = app.data.categories.map((category) => {
    const items = filtered.filter((product) => product.category === category)
      .sort((a, b) => (Number(a.sortOrder || 0) - Number(b.sortOrder || 0)) || String(a.name).localeCompare(String(b.name), "de"));
    if (!items.length) return "";
    return `<div class="bz-group"><h4>${escapeHTML(category)}</h4><div class="bz-list">${items.map((product) => {
      const color = itemColor(product.colorName || app.data.categoryColors?.[product.category]);
      const issue = productRoutingIssue(product);
      const available = product.isAvailable !== false;
      return `
        <div class="bz-lrow bz-prodrow ${available ? "" : "soldout"}">
          <button class="bz-prodmain" type="button" data-product-id="${escapeHTML(product.id)}">
            <span class="bz-picon" style="--pc:${color}">${bzIcon(/getränk|drink|bar/i.test(product.category + product.station) ? "tray" : "menu")}</span>
            <span class="bz-lcopy"><strong>${escapeHTML(product.name)}</strong>${available ? "" : `<em class="red">AUSVERKAUFT</em>`}<small>${escapeHTML(product.station || "")} · ${Number(product.taxRate || 0)} % MwSt.</small>${issue ? `<em class="orange">${escapeHTML(issue)}</em>` : ""}${product.allergens?.length ? `<small>Allergene: ${escapeHTML(product.allergens.join(", "))}</small>` : ""}</span>
            <b class="bz-pprice">${formatCurrency(product.price)}</b>
          </button>
          ${canManage() ? `<button class="bz-chip ${available ? "" : "on"}" type="button" data-product-toggle="${escapeHTML(product.id)}">${available ? "Ausverkauft" : "Verfügbar"}</button>` : ""}
        </div>`;
    }).join("")}</div></div>`;
  }).join("");
  $("view").innerHTML = `
    <div class="bz-res">
      <div class="bz-tbar">
        <label class="bz-search">${bzIcon("search")}<input id="product-search" type="search" placeholder="Produkt suchen" value="${escapeHTML(app.productSearch || "")}" autocomplete="off"></label>
        <button class="bz-circle" type="button" data-action="manage-categories" aria-label="Kategorien">${bzIcon("grid")}</button>
        <button class="bz-circle accent" type="button" data-action="add-product" aria-label="Produkt erstellen">${bzIcon("plus")}</button>
      </div>
      ${app.data.categories.length ? `<div class="bz-chips">${chip("", "Alle", "#09735c")}${app.data.categories.map((category) => chip(category, category, itemColor(app.data.categoryColors?.[category] || "blue"))).join("")}</div>` : ""}
      ${filtered.length ? sections : emptyHTML(app.data.products.length ? "Keine passenden Produkte" : "Noch keine Produkte", app.data.products.length ? "Wechsle die Kategorie oder ändere den Suchbegriff." : "Lege dein erstes Produkt über das Plus an.")}
    </div>`;
}

async function toggleProductAvailability(productID) {
  const products = structuredClone(app.data.products);
  const product = products.find((item) => item.id === productID);
  if (!product) return;
  product.isAvailable = product.isAvailable === false;
  await savePatch({ products }, product.isAvailable ? `${product.name} ist wieder verfügbar.` : `${product.name} ist ausverkauft.`);
}

function openCategoryManager() {
  const rootCategories = app.data.categories.filter((category) => !app.data.categoryParents[category]);
  openModal({
    eyebrow: "Produkte",
    title: "Kategorien",
    body: `
      <form id="category-form">
        <div class="field-grid">
          <label class="field"><span>Name</span><input id="category-name" required></label>
          <label class="field"><span>Übergeordnet</span><select id="category-parent"><option value="">Keine</option>${rootCategories.map((category) => `<option>${escapeHTML(category)}</option>`).join("")}</select></label>
        </div>
        <label class="field"><span>Farbe</span><select id="category-color">${["blue", "mint", "green", "orange", "red", "purple"].map((color) => `<option value="${color}">${color}</option>`).join("")}</select></label>
        <button class="primary" type="button" data-modal-action="save-category">Hinzufügen</button>
      </form>
      <div class="compact-list category-manager-list">
        ${app.data.categories.map((category, index) => `
          <div class="compact-row category-row">
            <span class="category-swatch" style="background:${itemColor(app.data.categoryColors[category] || "blue")}"></span>
            <div class="activity-copy"><strong>${escapeHTML(category)}</strong><span>${app.data.categoryParents[category] ? `Unterkategorie von ${escapeHTML(app.data.categoryParents[category])}` : "Hauptkategorie"}</span></div>
            <div class="category-actions">
              <button class="row-button" type="button" data-modal-action="move-category-up" data-id="${escapeHTML(category)}" aria-label="${escapeHTML(category)} nach oben verschieben" ${index === 0 ? "disabled" : ""}>${bzIcon("arrowUp")}</button>
              <button class="row-button" type="button" data-modal-action="move-category-down" data-id="${escapeHTML(category)}" aria-label="${escapeHTML(category)} nach unten verschieben" ${index === app.data.categories.length - 1 ? "disabled" : ""}>${bzIcon("arrowDown")}</button>
              <button class="row-button danger-text" type="button" data-modal-action="delete-category" data-id="${escapeHTML(category)}" aria-label="${escapeHTML(category)} löschen" ${category === "Speisen" || app.data.products.some((product) => product.category === category) ? "disabled" : ""}>−</button>
            </div>
          </div>`).join("")}
      </div>`,
    footer: `<button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
}

async function saveCategory() {
  const name = $("category-name")?.value.trim();
  if (!name || app.data.categories.some((category) => category.toLowerCase() === name.toLowerCase())) {
    toast("Kategorie nicht angelegt", "Gib einen eindeutigen Namen ein.", "error");
    return;
  }
  const categories = [...app.data.categories, name];
  const categoryColors = { ...app.data.categoryColors, [name]: $("category-color").value };
  const categoryParents = { ...app.data.categoryParents };
  if ($("category-parent").value) categoryParents[name] = $("category-parent").value;
  if (await savePatch({ categories, categoryColors, categoryParents }, "Kategorie wurde angelegt.")) {
    openCategoryManager();
  }
}

async function moveCategory(name, direction) {
  const categories = [...app.data.categories];
  const index = categories.indexOf(name);
  const destination = index + direction;
  if (index < 0 || destination < 0 || destination >= categories.length) return;
  [categories[index], categories[destination]] = [categories[destination], categories[index]];
  if (await savePatch({ categories }, "Reihenfolge wurde gespeichert.")) openCategoryManager();
}

async function deleteCategory(name) {
  if (name === "Speisen" || app.data.products.some((product) => product.category === name)) return;
  const categoryColors = { ...app.data.categoryColors };
  const categoryParents = { ...app.data.categoryParents };
  delete categoryColors[name];
  delete categoryParents[name];
  Object.keys(categoryParents).forEach((child) => {
    if (categoryParents[child] === name) delete categoryParents[child];
  });
  if (await savePatch({
    categories: app.data.categories.filter((category) => category !== name),
    categoryColors,
    categoryParents
  }, "Kategorie wurde entfernt.")) openCategoryManager();
}

function renderTeam() {
  const seenNames = new Set();
  const visibleTeam = app.data.team.filter((member) => {
    const key = member.name.trim().toLowerCase();
    if (seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });
  const roles = [...new Set(visibleTeam.map((member) => member.role || "Team"))];
  $("view").innerHTML = `
    <div class="bz-res">
      <div class="bz-tbar">
        <div class="bz-daysum mini"><div><b>${bzIcon("team")}${visibleTeam.filter((m) => m.isActive !== false).length}</b><small>Aktiv</small></div><div><b>${bzIcon("box")}${app.data.devices.length}</b><small>Geräte</small></div></div>
        <span class="bz-spacer"></span>
        <button class="bz-chip" type="button" data-action="add-device">${bzIcon("box")}Gerät</button>
        <button class="bz-circle accent" type="button" data-action="add-member" aria-label="Mitarbeiter hinzufügen">${bzIcon("plus")}</button>
      </div>
      ${visibleTeam.length ? roles.map((role) => {
        const members = visibleTeam.filter((member) => (member.role || "Team") === role);
        const color = roleColor(role);
        return `<div class="bz-group"><h4 style="color:${color}">${escapeHTML(role)} · ${members.length}</h4><div class="bz-list">${members.map((member) => {
          const isActive = member.isActive !== false;
          return `<button class="bz-lrow ${isActive ? "" : "soldout"}" type="button" data-member-id="${escapeHTML(member.id)}">
            <span class="bz-avatar" style="--rc:${color}">${memberInitials(member.name)}</span>
            <span class="bz-lcopy"><strong>${escapeHTML(member.name)}</strong><small>${escapeHTML(member.phone || member.email || "Keine Kontaktdaten")}</small>${isActive ? "" : `<em class="red">Deaktiviert</em>`}</span>
            ${member.id === app.data.currentMemberID ? `<span class="bz-tag">Du</span>` : ""}
            ${bzIcon("chev", "chev")}
          </button>`;
        }).join("")}</div></div>`;
      }).join("") : emptyHTML("Noch keine Mitarbeiter", "Lege dein erstes Teammitglied über das Plus an.")}
      <div class="bz-group"><h4>Geräte · ${app.data.devices.length}</h4>
        ${app.data.devices.length ? `<div class="bz-list">${app.data.devices.map((device) => {
          const station = app.data.stations.find((item) => item.id === device.stationID);
          return `<button class="bz-lrow" type="button" data-device-id="${escapeHTML(device.id)}">
            <span class="bz-ricon" style="--rc:#2878c7">${bzIcon(device.kind === "Küchenanzeige" ? "flame" : "card")}</span>
            <span class="bz-lcopy"><strong>${escapeHTML(device.name)}</strong><small>${device.kind === "Küchenanzeige" ? "Stationsdisplay" : "Kasse"}${station ? ` · ${escapeHTML(station.name)}` : ""} · Anmeldung: ${escapeHTML(device.loginName || device.name)}</small></span>
            ${bzIcon("chev", "chev")}
          </button>`;
        }).join("")}</div>` : `<p class="bz-muted">Noch keine Gerätezugänge. Lege eine Kasse oder ein Stationsdisplay an.</p>`}
      </div>
    </div>`;
}

function staffingSuggestions() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const suggestions = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const day = new Date(today);
    day.setDate(day.getDate() + offset);
    let totalGuests = 0;
    let weeksSampled = 0;
    for (let weeksBack = 1; weeksBack <= 8; weeksBack += 1) {
      const pastDay = new Date(day);
      pastDay.setDate(pastDay.getDate() - 7 * weeksBack);
      const dayGuests = app.data.reservations
        .filter((reservation) =>
          sameDay(reservation.time, localDateInput(pastDay)) && !["Storniert", "Nicht erschienen"].includes(reservation.status)
        )
        .reduce((sum, reservation) => sum + Number(reservation.guests || 0), 0);
      if (dayGuests > 0) {
        totalGuests += dayGuests;
        weeksSampled += 1;
      }
    }
    if (weeksSampled < 2) continue;
    const average = totalGuests / weeksSampled;
    const suggestedStaff = Math.max(1, Math.ceil(average / 15));
    const plannedStaff = new Set(
      app.data.scheduledShifts
        .filter((shift) => sameDay(shift.start, localDateInput(day)))
        .map((shift) => shift.memberID)
    ).size;
    suggestions.push({ date: day, average, weeksSampled, suggestedStaff, plannedStaff });
  }
  return suggestions;
}

// Monday-first week, matching the app's Wochenplan-Editor.
function scheduleWeekDays(offset) {
  const now = new Date();
  const day = now.getDay(); // 0 = Sonntag .. 6 = Samstag
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + offset * 7);
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
}

function renderScheduleGrid() {
  const days = scheduleWeekDays(app.scheduleWeekOffset || 0);
  const members = app.data.team.filter((member) => member.isActive !== false);
  const rangeLabel = `${days[0].toLocaleDateString("de-DE", { day: "numeric", month: "short" })} – ${days[6].toLocaleDateString("de-DE", { day: "numeric", month: "short" })}`;
  return `
    <section class="section table-section">
      <header class="section-header">
        <h2>Dienstplan</h2>
        <div class="tool-actions" style="margin:0;">
          <button class="row-button" type="button" data-week-offset="prev" aria-label="Vorherige Woche">${bzIcon("chev", "flip")}</button>
          <span class="badge">${rangeLabel}</span>
          <button class="row-button" type="button" data-week-offset="today">Heute</button>
          <button class="row-button" type="button" data-week-offset="next" aria-label="Nächste Woche">${bzIcon("chev")}</button>
        </div>
      </header>
      <div class="section-body" style="overflow-x:auto;">
        ${members.length ? `<table class="data-table schedule-grid">
          <thead>
            <tr>
              <th>Mitarbeiter</th>
              ${days.map((date) => `<th>${date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")}<br><span class="muted">${date.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })}</span></th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${members.map((member) => `
              <tr>
                <td>${memberNameBadge(member.id, member.name)}</td>
                ${days.map((date) => {
                  const shift = app.data.scheduledShifts.find(
                    (item) => item.memberID === member.id && sameDay(item.start, localDateInput(date))
                  );
                  return `<td>
                    <button class="schedule-cell${shift ? " filled" : ""}" type="button"
                      data-schedule-cell="1" data-member-id="${escapeHTML(member.id)}" data-date="${localDateInput(date)}"
                      ${shift ? `data-shift-id="${escapeHTML(shift.id)}"` : ""}
                      style="${shift ? `border-color:${roleColor(member.role)};background:color-mix(in srgb, ${roleColor(member.role)} 12%, white);` : ""}">
                      ${shift ? `${formatDate(shift.start, { hour: "2-digit", minute: "2-digit" })}–${formatDate(shift.end, { hour: "2-digit", minute: "2-digit" })}` : "+"}
                    </button>
                  </td>`;
                }).join("")}
              </tr>`).join("")}
          </tbody>
        </table>` : emptyHTML("Noch keine aktiven Mitarbeiter", "Lege zuerst Teammitglieder im Team-Tab an.")}
      </div>
    </section>`;
}

function renderShifts() {
  const activeStart = app.data.activeShiftStart;
  const records = [...app.data.shiftRecords].sort(
    (a, b) => dateFromSwift(b.start) - dateFromSwift(a.start)
  );
  const current = currentMember();
  const planned = [...app.data.scheduledShifts]
    .filter((shift) => canManage() || shift.memberID === current?.id)
    .sort((a, b) => dateFromSwift(a.start) - dateFromSwift(b.start));
  const onBreak = Boolean(app.data.activeBreakStart);
  const runningSeconds = activeStart ? Math.max(0, (Date.now() - dateFromSwift(activeStart).getTime()) / 1000) : 0;
  $("view").innerHTML = `
    <div class="bz-shift ${activeStart ? (onBreak ? "break" : "on") : ""}">
      <div class="bz-shift-top">
        <span class="bz-shift-icon">${bzIcon(activeStart ? (onBreak ? "clock" : "check") : "clock")}</span>
        <div><small>${escapeHTML(current?.name || app.workspace.displayName || "")}</small>
          <strong>${activeStart ? (onBreak ? "In der Pause" : "Im Dienst") : "Nicht im Dienst"}</strong>
          <span>${activeStart ? `Seit ${formatDate(activeStart, { hour: "2-digit", minute: "2-digit" })} Uhr · ${durationText(runningSeconds)}` : "Stempel dich ein, wenn deine Schicht beginnt."}</span></div>
      </div>
      <div class="bz-shift-actions">
        ${activeStart ? `
          <button class="bz-pillbtn light" type="button" data-action="toggle-break">${bzIcon("clock")}${onBreak ? "Pause beenden" : "Pause starten"}</button>
          <button class="bz-pillbtn red" type="button" data-action="end-shift">${bzIcon("lock")}Ausstempeln</button>
        ` : `<button class="bz-pillbtn light wide" type="button" data-action="start-shift">${bzIcon("check")}Einstempeln</button>`}
        ${canManage() ? `<button class="bz-pillbtn ghost" type="button" data-action="plan-shift">${bzIcon("calendar")}Schicht planen</button>` : ""}
      </div>
    </div>
    <div class="metric-grid">
      ${metric("Schichten", String(records.length), "gespeicherte Einsätze")}
      ${metric("Arbeitszeit", durationText(records.reduce((sum, record) => sum + workedSeconds(record), 0)), "gesamte Aufzeichnung")}
      ${metric("Offene Anfragen", String(app.data.shiftRequests.filter((request) => request.status === "Offen").length), "Schichtübernahmen")}
    </div>
    ${canManage() ? (() => {
      const suggestions = staffingSuggestions();
      if (!suggestions.length) return "";
      const visible = app.showAllStaffingSuggestions ? suggestions : suggestions.slice(0, 2);
      return `
        <section class="section"><header class="section-header"><h2>Dienstplan-Vorschläge</h2></header><div class="section-body compact-list">
          ${visible.map((suggestion) => `
            <div class="compact-row no-icon"><div class="activity-copy">
              <strong>${suggestion.date.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "short" })}</strong>
              <span>Ø ${Math.round(suggestion.average)} Gäste (letzte ${suggestion.weeksSampled} Wochen) · Vorschlag: ${suggestion.suggestedStaff} im Dienst, aktuell ${suggestion.plannedStaff} geplant${suggestion.average < 15 && suggestion.plannedStaff > suggestion.suggestedStaff ? " · Ruhiger Tag – Personal reduzieren oder früher schließen erwägen." : ""}</span>
            </div></div>`).join("")}
          ${suggestions.length > 2 ? `
            <div class="tool-actions">
              <button class="quiet" type="button" data-action="toggle-staffing-suggestions">
                ${app.showAllStaffingSuggestions ? "Weniger anzeigen" : `Alle anzeigen (${suggestions.length})`}
              </button>
            </div>` : ""}
        </div></section>`;
    })() : ""}
    ${canManage() ? renderScheduleGrid() : `
    <section class="section table-section">
      <header class="section-header"><h2>Meine geplanten Schichten</h2><span class="badge">${planned.length}</span></header>
      ${planned.length ? `<table class="data-table">
        <thead><tr><th>Mitarbeiter</th><th>Datum</th><th>Beginn</th><th>Ende</th><th>Notiz</th></tr></thead>
        <tbody>${planned.slice(0, 50).map((shift) => `
          <tr><td>${memberNameBadge(shift.memberID, shift.memberName)}</td><td>${formatDate(shift.start, { dateStyle: "medium" })}</td><td>${formatDate(shift.start, { hour: "2-digit", minute: "2-digit" })}</td><td>${formatDate(shift.end, { hour: "2-digit", minute: "2-digit" })}</td><td>${escapeHTML(shift.note || "–")}</td></tr>`).join("")}</tbody>
      </table>` : emptyHTML("Noch keine geplanten Schichten", "Die Restaurantleitung kann hier den Dienstplan aufbauen.")}
    </section>`}
    <section class="section table-section">
      <header class="section-header"><h2>Schichtberichte</h2></header>
      ${records.length ? `<table class="data-table">
        <thead><tr><th>Mitarbeiter</th><th>Datum</th><th>Beginn</th><th>Ende</th><th>Pause</th><th>Arbeitszeit</th></tr></thead>
        <tbody>${records.slice(0, 30).map((record) => `
          <tr><td>${memberNameBadge(record.memberID)}</td><td>${formatDate(record.start, { dateStyle: "medium" })}</td><td>${formatDate(record.start, { hour: "2-digit", minute: "2-digit" })}</td><td>${formatDate(record.end, { hour: "2-digit", minute: "2-digit" })}</td><td>${durationText(record.breakDuration || 0)}</td><td><strong>${durationText(workedSeconds(record))}</strong></td></tr>`).join("")}</tbody>
      </table>` : emptyHTML("Noch keine Schichten", "Nach dem Ausstempeln erscheint deine Arbeitszeit hier.")}
    </section>
  `;
}

async function renderTeamChat() {
  $("view").innerHTML = emptyHTML("Chat wird geladen", "Konversationen werden aus haviko. geladen.");
  try {
    // Direkt- und Gruppenchats sind eine gemeinsame Übersicht - beide Arten
    // laden und nach letzter Nachricht sortiert zusammenführen, statt sie
    // hinter einem Umschalter zu trennen.
    const [direct, group] = await Promise.all([
      rpc("list_chat_conversations", { p_restaurant_id: app.workspace.restaurantId, p_kind: "direct" }),
      rpc("list_chat_conversations", { p_restaurant_id: app.workspace.restaurantId, p_kind: "group" })
    ]);
    const conversations = [...(direct || []), ...(group || [])].sort((a, b) => {
      const aTime = new Date(a.last_message_at || a.lastMessageAt || 0).getTime();
      const bTime = new Date(b.last_message_at || b.lastMessageAt || 0).getTime();
      return bTime - aTime;
    });
    app.chatConversations = conversations;
    if (!app.chatConversationID && conversations.length) app.chatConversationID = conversations[0].id;
    if (!conversations.some((item) => item.id === app.chatConversationID)) app.chatConversationID = conversations[0]?.id || null;
    if (app.chatConversationID) {
      app.chatMessages = await rpc("list_chat_messages", {
        p_conversation_id: app.chatConversationID,
        p_restaurant_id: app.workspace.restaurantId,
        p_before: null,
        p_limit: 50
      }) || [];
      await rpc("mark_chat_conversation_delivered", {
        p_conversation_id: app.chatConversationID,
        p_restaurant_id: app.workspace.restaurantId
      }).catch(() => {});
      await rpc("mark_chat_conversation_read", {
        p_conversation_id: app.chatConversationID,
        p_restaurant_id: app.workspace.restaurantId
      }).catch(() => {});
    } else {
      app.chatMessages = [];
    }
  } catch (error) {
    $("view").innerHTML = emptyHTML("Chat nicht erreichbar", friendlyError(error));
    return;
  }
  const currentUsername = app.workspace?.username || currentMember()?.username || "";
  const titleFor = (conversation) => {
    const usernames = conversation.member_usernames || conversation.memberUsernames || [];
    const names = conversation.member_display_names || conversation.memberDisplayNames || [];
    const otherIndex = usernames.findIndex((username) => String(username).toLowerCase() !== String(currentUsername).toLowerCase());
    return conversation.name || names[otherIndex] || names[0] || "Chat";
  };
  const selected = app.chatConversations.find((item) => item.id === app.chatConversationID);
  $("view").innerHTML = `
    <div class="page-tools">
      <div><h2>Chat</h2></div>
    </div>
    <div class="chat-layout">
      <section class="section">
        <header class="section-header"><h2>Konversationen</h2><span class="badge">${app.chatConversations.length}</span></header>
        <div class="section-body compact-list">
          ${app.chatConversations.length ? app.chatConversations.map((conversation) => `
            <button class="compact-row no-icon chat-row ${conversation.id === app.chatConversationID ? "selected" : ""}" type="button" data-chat-conversation-id="${escapeHTML(conversation.id)}">
              <div class="activity-copy"><strong>${escapeHTML(titleFor(conversation))}</strong><span>${escapeHTML(conversation.last_message_body || conversation.lastMessageBody || "Noch keine Nachrichten")}</span></div>
              ${Number(conversation.unread_count || conversation.unreadCount || 0) ? `<span class="badge green">${Number(conversation.unread_count || conversation.unreadCount)}</span>` : `<span class="badge">${formatDate(conversation.last_message_at || conversation.lastMessageAt, { dateStyle: "short", timeStyle: "short" })}</span>`}
            </button>`).join("") : emptyHTML("Noch keine Chats", "Starte neue Chats in der App; vorhandene Konversationen erscheinen hier.")}
        </div>
      </section>
      <section class="section">
        <header class="section-header"><h2>${selected ? escapeHTML(titleFor(selected)) : "Nachrichten"}</h2></header>
        <div class="section-body">
          ${selected ? `
            <div class="message-list" id="message-list">
              ${app.chatMessages.length ? app.chatMessages.map((message) => {
                const sender = message.sender_username || message.senderUsername || "";
                const mine = String(sender).toLowerCase() === String(currentUsername).toLowerCase();
                return `<article class="message-bubble ${mine ? "mine" : ""}">
                  <strong>${escapeHTML(message.sender_display_name || message.senderDisplayName || "Team")}</strong>
                  <p>${escapeHTML(message.body || "")}</p>
                  <span>${formatDate(message.created_at || message.createdAt, { dateStyle: "short", timeStyle: "short" })}</span>
                </article>`;
              }).join("") : emptyHTML("Noch keine Nachrichten", "Schreibe die erste Nachricht.")}
            </div>
            <form id="chat-message-form" class="chat-composer">
              <input id="chat-message-body" maxlength="2000" placeholder="Nachricht schreiben ..." required>
              <button class="primary" type="submit">Senden</button>
            </form>` : emptyHTML("Kein Chat ausgewählt", "Wähle links eine Konversation aus.")}
        </div>
      </section>
    </div>
  `;
  const messageList = $("message-list");
  if (messageList) messageList.scrollTop = messageList.scrollHeight;
}

async function sendChatMessage(event) {
  event.preventDefault();
  const body = $("chat-message-body")?.value.trim();
  if (!app.chatConversationID || !body) return;
  try {
    await rpc("send_chat_message", {
      p_conversation_id: app.chatConversationID,
      p_restaurant_id: app.workspace.restaurantId,
      p_body: body
    });
    await renderTeamChat();
  } catch (error) {
    toast("Nachricht nicht gesendet", friendlyError(error), "error");
  }
}

// Small colored dot per role (same roleColor() used by the Team card view)
// next to the name, so Dienstplan/Schichtberichte read at a glance who does
// what - matches the colored role-corner idea from the reference UI.
function memberNameBadge(memberID, fallbackName) {
  const member = app.data.team.find((item) => item.id === memberID);
  const name = escapeHTML(member?.name || fallbackName || "Mitarbeiter");
  if (!member) return `<strong>${name}</strong>`;
  return `<span style="display:inline-flex;align-items:center;gap:7px;"><span style="width:8px;height:8px;border-radius:50%;background:${roleColor(member.role)};flex:0 0 auto;"></span><strong>${name}</strong></span>`;
}

function guestKeyFor(reservation) {
  const contactKey = String(reservation.email || reservation.phone || "").trim().toLowerCase();
  return contactKey || `name:${String(reservation.name || "").trim().toLowerCase()}`;
}

function guestProfiles() {
  const profiles = new Map();
  for (const reservation of app.data.reservations) {
    const contactKey = String(reservation.email || reservation.phone || "").trim().toLowerCase();
    const key = contactKey || `name:${String(reservation.name || "").trim().toLowerCase()}`;
    if (!key || key === "name:") continue;
    const existing = profiles.get(key) || {
      id: key,
      name: reservation.name,
      email: reservation.email || "",
      phone: reservation.phone || "",
      street: reservation.street || "",
      houseNumber: reservation.houseNumber || "",
      postalCode: reservation.postalCode || "",
      city: reservation.city || "",
      reservations: []
    };
    existing.reservations.push(reservation);
    if (dateFromSwift(reservation.time) > dateFromSwift(existing.latest?.time || 0)) {
      existing.latest = reservation;
      Object.assign(existing, {
        name: reservation.name,
        email: reservation.email || existing.email,
        phone: reservation.phone || existing.phone,
        street: reservation.street || existing.street,
        houseNumber: reservation.houseNumber || existing.houseNumber,
        postalCode: reservation.postalCode || existing.postalCode,
        city: reservation.city || existing.city
      });
    }
    profiles.set(key, existing);
  }
  const loyalty = app.data.loyaltyConfiguration;
  const visitsRequired = Math.max(1, Number(loyalty?.visitsRequired || 5));
  return [...profiles.values()].map((profile) => {
    const stampCount = profile.reservations.filter(
      (reservation) => !["Storniert", "Nicht erschienen"].includes(reservation.status)
    ).length;
    const rewardsEarned = Math.floor(stampCount / visitsRequired);
    const stampsIntoCurrentCard = stampCount % visitsRequired;
    const birthdayReservation = [...profile.reservations]
      .sort((a, b) => dateFromSwift(b.time) - dateFromSwift(a.time))
      .find((reservation) => reservation.guestBirthday);
    const birthday = birthdayReservation ? dateFromSwift(birthdayReservation.guestBirthday) : null;
    const today = new Date();
    const isBirthdayToday = birthday && birthday.getMonth() === today.getMonth() && birthday.getDate() === today.getDate();
    return {
      ...profile,
      stampCount,
      rewardsEarned,
      stampsIntoCurrentCard,
      rewardReady: loyalty?.enabled && stampCount > 0 && stampsIntoCurrentCard === 0,
      birthday,
      isBirthdayToday
    };
  }).sort((a, b) => a.name.localeCompare(b.name, "de"));
}

function loyaltyRewardDescription(loyalty) {
  if (!loyalty) return "";
  if (loyalty.rewardKind === "voucher") {
    return `Gutschein im Wert von ${formatCurrency(Number(loyalty.voucherValue || 0))}`;
  }
  if (loyalty.rewardKind === "discount") {
    return `${Number(loyalty.discountPercentage || 10)}% Rabatt`;
  }
  return loyalty.freeProductName || loyalty.rewardDescription || "Gratis Produkt";
}

function renderGuests() {
  const guests = guestProfiles();
  const loyalty = app.data.loyaltyConfiguration;
  const visitsRequired = Math.max(1, Number(loyalty?.visitsRequired || 5));
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Gästeregister</h2><p>Kontaktdaten und Besuchshistorie aus Reservierungen und Walk-ins.</p></div><span class="badge">${guests.length}</span></div>
    <section class="section table-section">
      ${guests.length ? `<table class="data-table">
        <thead><tr><th>Gast</th><th>Kontakt</th><th>Besuche</th>${loyalty?.enabled ? `<th>Stempelkarte</th>` : ""}<th>Letzter Besuch</th><th></th></tr></thead>
        <tbody>${guests.map((guest) => `
          <tr>
            <td><strong>${escapeHTML(guest.name)}</strong></td>
            <td>${escapeHTML(guest.email || guest.phone || "–")}</td>
            <td>${guest.reservations.length}</td>
            ${loyalty?.enabled ? `<td>${guest.stampsIntoCurrentCard}/${visitsRequired}${guest.rewardReady ? ` <span class="badge green">Belohnung fällig</span>` : ""}</td>` : ""}
            <td>${formatDate(guest.latest?.time, { dateStyle: "medium" })}</td>
            <td><button class="row-button" type="button" data-guest-id="${escapeHTML(guest.id)}">Profil</button></td>
          </tr>`).join("")}</tbody>
      </table>` : emptyHTML("Noch keine Gäste", "Gäste erscheinen automatisch nach der ersten Reservierung oder einem Walk-in.")}
    </section>`;
}

function openGuestProfile(guestID) {
  const guest = guestProfiles().find((item) => item.id === guestID);
  if (!guest) return;
  const loyalty = app.data.loyaltyConfiguration;
  const visitsRequired = Math.max(1, Number(loyalty?.visitsRequired || 5));
  const visits = [...guest.reservations].sort((a, b) => dateFromSwift(b.time) - dateFromSwift(a.time));
  openModal({
    eyebrow: "Gästeregister",
    title: guest.name,
    body: `
      <div class="detail-list">
        <div><span>E-Mail</span><strong>${escapeHTML(guest.email || "–")}</strong></div>
        <div><span>Telefon</span><strong>${escapeHTML(guest.phone || "–")}</strong></div>
        <div><span>Adresse</span><strong>${escapeHTML([guest.street, guest.houseNumber, guest.postalCode, guest.city].filter(Boolean).join(" ") || "–")}</strong></div>
        <div><span>Besuche</span><strong>${visits.length}</strong></div>
        ${guest.isBirthdayToday ? `<div><span>Geburtstag</span><strong>Heute</strong></div>` : ""}
        ${loyalty?.enabled ? `
        <div><span>Stempelkarte</span><strong>${guest.stampsIntoCurrentCard}/${visitsRequired}${guest.rewardReady ? " · Belohnung fällig" : ""}</strong></div>
        <div><span>Eingelöste Belohnungen</span><strong>${guest.rewardsEarned}</strong></div>
        <div><span>Prämie</span><strong>${escapeHTML(loyaltyRewardDescription(loyalty) || "–")}</strong></div>` : ""}
      </div>
      <div class="activity-list">${visits.map((visit) => `
        <article class="activity-row no-icon"><div class="activity-copy"><strong>${formatDate(visit.time)}</strong><span>${Number(visit.guests)} Personen · ${escapeHTML(visit.status)}</span></div></article>`).join("")}</div>`,
    footer: `
      <button class="secondary" type="button" data-modal-action="edit-guest" data-id="${escapeHTML(guest.latest?.id || "")}">Bearbeiten</button>
      <button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
}

function workedSeconds(record) {
  const start = dateFromSwift(record.start);
  const end = dateFromSwift(record.end);
  if (!start || !end) return 0;
  return Math.max(0, (end - start) / 1000 - Number(record.breakDuration || 0));
}

function durationText(seconds) {
  const hours = Math.floor(Number(seconds || 0) / 3600);
  const minutes = Math.floor((Number(seconds || 0) % 3600) / 60);
  return `${hours} Std. ${minutes} Min.`;
}

function weeklyRhythmInsight() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 84);
  const recent = app.data.paymentRecords.filter((payment) => dateFromSwift(payment.createdAt) >= cutoff);
  if (recent.length < 14) return null;
  const byWeekday = {};
  recent.forEach((payment) => {
    const date = dateFromSwift(payment.createdAt);
    const weekday = date.getDay();
    if (!byWeekday[weekday]) byWeekday[weekday] = { total: 0, weeks: new Set() };
    byWeekday[weekday].total += Number(payment.amount || 0);
    const weekKey = `${date.getFullYear()}-${Math.floor(date.getDate() / 7)}-${date.getMonth()}`;
    byWeekday[weekday].weeks.add(weekKey);
  });
  const weekdayNames = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  let best = null;
  Object.entries(byWeekday).forEach(([weekday, data]) => {
    const average = data.total / data.weeks.size;
    if (!best || average > best.average) best = { weekday: Number(weekday), average };
  });
  if (!best) return null;
  return `${weekdayNames[best.weekday]} ist bei dir normalerweise dein umsatzstärkster Tag (Ø ${formatCurrency(best.average)}, letzte 12 Wochen).`;
}

function reservationSourceRows() {
  const groups = {};
  app.data.reservations.forEach((reservation) => {
    const source = reservation.source || "Mitarbeiter";
    groups[source] = (groups[source] || 0) + 1;
  });
  const entries = Object.entries(groups).sort((a, b) => b[1] - a[1]);
  return entries.length ? entries.map(([name, count]) => `
    <div class="compact-row"><span class="activity-icon">${count}</span><div class="activity-copy"><strong>${escapeHTML(name)}</strong><span>Reservierungen</span></div></div>`).join("") : emptyHTML("Keine Reservierungen", "Herkunft erscheint, sobald Reservierungen vorliegen.");
}

async function loadIndustryBenchmark() {
  if (!app.data.onlineBookingConfiguration?.restaurant?.settings?.benchmarkOptIn) return null;
  try {
    return await rpc("get_industry_benchmark", { p_restaurant_id: app.workspace.restaurantId });
  } catch {
    return null;
  }
}

function annualRecap(payments) {
  const year = new Date().getFullYear();
  const yearPayments = payments.filter((payment) => dateFromSwift(payment.createdAt).getFullYear() === year);
  const totalRevenue = yearPayments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const byDay = {};
  yearPayments.forEach((payment) => {
    const key = localDateInput(dateFromSwift(payment.createdAt));
    byDay[key] = (byDay[key] || 0) + Number(payment.amount || 0);
  });
  const bestDayEntry = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  const productTotals = {};
  Object.values(app.data.tableSaleItems).flat().forEach((item) => {
    productTotals[item.name] = (productTotals[item.name] || 0) + Number(item.quantity || 1);
  });
  const topProductEntry = Object.entries(productTotals).sort((a, b) => b[1] - a[1])[0];
  return { year, totalRevenue, bestDayEntry, topProductEntry };
}

/* ---------- Statistikzentrale (Computer) ---------- */
const STAT_METRICS = {
  revenue: { title: "Umsatz", icon: "card", kind: "money", owner: true },
  orders: { title: "Bestellungen", icon: "tray", kind: "count" },
  average: { title: "Ø Bestellwert", icon: "chart", kind: "money", owner: true },
  tips: { title: "Trinkgeld", icon: "heart", kind: "money", owner: true },
  reservations: { title: "Reservierungen", icon: "calendar", kind: "count" },
  guests: { title: "Reservierungsgäste", icon: "team", kind: "count" },
  website: { title: "Website-Besucher", icon: "globe", kind: "count", website: true },
  websiteClicks: { title: "Website-Klicks (Reservieren, Bestellen)", icon: "arrowUpRight", kind: "count", website: true }
};
// Tageswerte der HAVIKO-Websites (cookielos gezählt), einmal pro Sitzung geladen
let statSiteDaily = null;
let statHasSite = false;
async function loadStatSiteDaily() {
  if (statSiteDaily !== null || !app.workspace?.restaurantId) return;
  statSiteDaily = {};
  try {
    const sites = await rpc("restaurant_site_stats", { p_restaurant_id: app.workspace.restaurantId });
    statHasSite = Array.isArray(sites) && sites.length > 0;
    if (!statHasSite) return;
    const rows = await rpc("restaurant_site_daily", { p_restaurant_id: app.workspace.restaurantId, p_days: 400 });
    (rows || []).forEach((r) => { statSiteDaily[r.day] = r; });
  } catch { statSiteDaily = {}; statHasSite = false; }
  if (statHasSite && document.getElementById("stat-period")) renderAnalytics();
}
function statSiteSum(range, key) {
  let total = 0;
  for (let d = new Date(range[0]); d < range[1]; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const r = statSiteDaily?.[k];
    if (r) total += key === "clicks" ? Number(r.reservation_clicks || 0) + Number(r.order_clicks || 0) : key === "views" ? Number(r.views || 0) : Number(r.visitors || 0);
  }
  return total;
}
const STAT_PERIODS = [
  ["today", "Heute"], ["yesterday", "Gestern"], ["7", "Letzte 7 Tage"], ["28", "Letzte 28 Tage"], ["90", "Letzte 90 Tage"],
  ["week", "Diese Woche"], ["lastweek", "Letzte Woche"], ["month", "Dieser Monat"], ["lastmonth", "Letzter Monat"], ["year", "Dieses Jahr"]
];
const STAT_COMPARE = [["previous", "Vorherigen Zeitraum"], ["week", "Vorwoche"], ["year", "Vorjahr"], ["none", "Kein Vergleich"]];
const statState = { period: "7", compare: "previous", metric: "revenue", custom: false };

function statStorageKey() {
  return `haviko.web.stats.${app.workspace?.restaurant_id || app.workspace?.restaurantID || "local"}.${app.workspace?.role || "x"}`;
}
function statSelected() {
  try {
    const stored = JSON.parse(localStorage.getItem(statStorageKey()) || "null");
    if (Array.isArray(stored) && stored.length) return stored.filter((key) => STAT_METRICS[key]);
  } catch (_) {}
  return ["revenue", "orders", "average", "reservations"];
}
function statSave(list) { localStorage.setItem(statStorageKey(), JSON.stringify(list)); }

function statRange(period, now = new Date()) {
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const today = day(now);
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  switch (period) {
    case "today": return [today, addDays(today, 1)];
    case "yesterday": return [addDays(today, -1), today];
    case "week": return [monday, addDays(monday, 7)];
    case "lastweek": return [addDays(monday, -7), monday];
    case "month": return [new Date(today.getFullYear(), today.getMonth(), 1), new Date(today.getFullYear(), today.getMonth() + 1, 1)];
    case "lastmonth": return [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 1)];
    case "year": return [new Date(today.getFullYear(), 0, 1), new Date(today.getFullYear() + 1, 0, 1)];
    default: { const n = Number(period) || 7; return [addDays(today, -(n - 1)), addDays(today, 1)]; }
  }
}
function statCompareRange(range, compare) {
  const [from, to] = range;
  if (compare === "none") return null;
  if (compare === "year") return [new Date(from.getFullYear() - 1, from.getMonth(), from.getDate()), new Date(to.getFullYear() - 1, to.getMonth(), to.getDate())];
  if (compare === "week") return [new Date(from.getFullYear(), from.getMonth(), from.getDate() - 7), new Date(to.getFullYear(), to.getMonth(), to.getDate() - 7)];
  const span = to - from;
  return [new Date(from - span), new Date(to - span)];
}
function statInRange(date, range) { return date && date >= range[0] && date < range[1]; }

function statValue(metricKey, range) {
  const payments = (app.data.paymentRecords || []).filter((p) => statInRange(dateFromSwift(p.createdAt), range));
  const tickets = (app.data.tickets || []).filter((t) => statInRange(dateFromSwift(t.createdAt), range));
  const reservations = (app.data.reservations || []).filter((r) => statInRange(dateFromSwift(r.time), range)
    && !["Storniert", "Nicht erschienen", "Warteliste"].includes(r.status) && r.source !== "Walk-in");
  // Umsatz ohne Trinkgeld (saleAmount), wie in der App und in der Statistikzentrale
  const sum = payments.reduce((total, p) => total + Number(p.saleAmount ?? p.amount ?? 0), 0);
  switch (metricKey) {
    case "revenue": return sum;
    case "orders": return new Set(tickets.map((t) => t.orderNumber)).size;
    case "average": return payments.length ? sum / payments.length : 0;
    case "tips": return payments.reduce((total, p) => total + Number(p.tipAmount || 0), 0);
    case "reservations": return reservations.length;
    case "guests": return reservations.reduce((total, r) => total + Number(r.guests || 0), 0);
    case "website": return statSiteSum(range, "visitors");
    case "websiteClicks": return statSiteSum(range, "clicks");
    default: return 0;
  }
}
function statFormat(metricKey, value) {
  return STAT_METRICS[metricKey].kind === "money" ? formatCurrency(value) : String(Math.round(value));
}
function statDelta(current, previous, kind) {
  if (previous == null) return { text: "Kein Vergleich gewählt", tone: "" };
  if (!previous) return { text: current ? "Neu, Vergleich ohne Daten" : "Keine Daten in beiden Zeiträumen", tone: "" };
  const diff = current - previous;
  const pct = diff / previous * 100;
  const sign = diff > 0 ? "+" : diff < 0 ? "-" : "";
  const abs = kind === "money" ? formatCurrency(Math.abs(diff)) : String(Math.abs(Math.round(diff)));
  return { text: `${sign}${abs} · ${sign}${Math.abs(pct).toFixed(1).replace(".", ",")} % zum Vergleich`, tone: diff > 0 ? "up" : diff < 0 ? "down" : "" };
}
function statDaily(metricKey, range) {
  const out = [];
  for (let d = new Date(range[0]); d < range[1]; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    out.push({ date: new Date(d), value: statValue(metricKey, [d, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)]) });
  }
  return out;
}
function statChart(metricKey, range, compareRange) {
  const cur = statDaily(metricKey, range);
  const prev = compareRange ? statDaily(metricKey, compareRange) : [];
  const max = Math.max(1, ...cur.map((p) => p.value), ...prev.map((p) => p.value));
  const W = 760, H = 220, L = 46, R = 12, T = 14, B = 26;
  const x = (i, n) => L + (n <= 1 ? (W - L - R) / 2 : (W - L - R) * i / (n - 1));
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const line = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(i, pts.length).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const ticks = [0, 0.5, 1].map((f) => `<line class="chart-grid" x1="${L}" x2="${W - R}" y1="${y(max * f)}" y2="${y(max * f)}"/><text class="chart-axis" x="${L - 6}" y="${y(max * f) + 4}" text-anchor="end">${escapeHTML(STAT_METRICS[metricKey].kind === "money" ? Math.round(max * f) + " €" : String(Math.round(max * f)))}</text>`).join("");
  const labelStep = Math.max(1, Math.ceil(cur.length / 8));
  const labels = cur.map((p, i) => i % labelStep ? "" : `<text class="chart-axis" x="${x(i, cur.length)}" y="${H - 6}" text-anchor="middle">${p.date.getDate()}.${p.date.getMonth() + 1}.</text>`).join("");
  const dots = cur.map((p, i) => `<circle class="chart-dot" data-i="${i}" cx="${x(i, cur.length)}" cy="${y(p.value)}" r="${cur.length > 45 ? 2.5 : 4.5}"><title>${p.date.toLocaleDateString("de-DE")}: ${escapeHTML(statFormat(metricKey, p.value))}${prev[i] ? " (Vergleich " + escapeHTML(statFormat(metricKey, prev[i].value)) + ")" : ""}</title></circle>`).join("");
  return { svg: `<svg viewBox="0 0 ${W} ${H}" class="stat-chart" role="img" aria-label="Verlauf ${escapeHTML(STAT_METRICS[metricKey].title)}">${ticks}${labels}${prev.length ? `<path class="chart-prev" d="${line(prev)}"/>` : ""}<path class="chart-line" d="${line(cur)}"/>${dots}</svg>`, cur, prev };
}
function statCSV(range, compareRange, keys) {
  const header = ["Datum", ...keys.map((k) => STAT_METRICS[k].title)];
  const rows = statDaily(keys[0], range).map((p, i) => [p.date.toLocaleDateString("de-DE"),
    ...keys.map((k) => String(statDaily(k, range)[i].value).replace(".", ","))]);
  return [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
}

// Bisherige Ansicht aus den Zustandsdaten; wird genutzt, solange die Statistik-Funktionen auf dem Server fehlen
function renderAnalyticsLegacy() {
  const isOwner = app.workspace?.role === "restaurant_manager";
  loadStatSiteDaily();
  const hasSite = statHasSite;
  const allowed = Object.keys(STAT_METRICS).filter((k) => (isOwner || !STAT_METRICS[k].owner) && (!STAT_METRICS[k].website || hasSite));
  let selected = statSelected().filter((k) => allowed.includes(k));
  if (!selected.length) selected = allowed.slice(0, 4);
  if (!allowed.includes(statState.metric)) statState.metric = selected[0];
  const range = statRange(statState.period);
  const compareRange = statCompareRange(range, statState.compare);
  const metricKey = statState.metric;
  const chart = statChart(metricKey, range, compareRange);
  const cards = selected.map((key) => {
    const value = statValue(key, range);
    const prev = compareRange ? statValue(key, compareRange) : null;
    const delta = statDelta(value, prev, STAT_METRICS[key].kind);
    return `<button type="button" class="metric stat-card ${key === metricKey ? "active" : ""}" data-stat-metric="${key}">
      <div class="metric-head"><span>${escapeHTML(STAT_METRICS[key].title)}</span><b class="metric-symbol">${bzIcon(STAT_METRICS[key].icon)}</b></div>
      <strong>${escapeHTML(statFormat(key, value))}</strong><small class="stat-delta ${delta.tone}">${escapeHTML(delta.text)}</small></button>`;
  }).join("");
  const payments = (app.data.paymentRecords || []).filter((p) => statInRange(dateFromSwift(p.createdAt), range));
  const productSales = {};
  Object.values(app.data.tableSaleItems || {}).flat().forEach((item) => {
    productSales[item.name] = (productSales[item.name] || 0) + Number(item.quantity || 1);
  });
  const topProducts = Object.entries(productSales).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const hasData = chart.cur.some((p) => p.value > 0);
  $("view").innerHTML = `
    <div class="page-tools stat-tools"><div><h2>Statistiken</h2><p>Aus den synchronisierten haviko.-Vorgängen. Zeitzone: ${escapeHTML(Intl.DateTimeFormat().resolvedOptions().timeZone)}.</p></div>
      <div class="stat-filters">
        <label>Zeitraum <select id="stat-period">${STAT_PERIODS.map(([v, l]) => `<option value="${v}" ${v === statState.period ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label>Vergleich <select id="stat-compare">${STAT_COMPARE.map(([v, l]) => `<option value="${v}" ${v === statState.compare ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <button type="button" class="secondary" id="stat-customize">Kennzahlen anpassen</button>
        <button type="button" class="secondary" id="stat-csv">CSV-Export</button>
      </div></div>
    <div class="metric-grid">${cards}</div>
    <section class="section"><header class="section-header"><h2>${escapeHTML(STAT_METRICS[metricKey].title)} pro Tag</h2>
      <span class="stat-legend"><i class="lg cur"></i>Gewählter Zeitraum ${compareRange ? '<i class="lg prev"></i>Vergleich' : ""}</span></header>
      <div class="section-body">${hasData ? chart.svg : emptyHTML("Keine Daten im Zeitraum", "Wähle einen anderen Zeitraum oder warte auf die ersten Vorgänge.")}</div></section>
    <div class="split-layout">
      <section class="section"><header class="section-header"><h2>Meistbestellte Produkte</h2></header><div class="section-body compact-list">
        ${topProducts.length ? topProducts.map(([name, quantity], index) => `
          <div class="compact-row"><span class="activity-icon">${index + 1}</span><div class="activity-copy"><strong>${escapeHTML(name)}</strong><span>Bestellmenge (gesamt)</span></div><strong>${quantity}</strong></div>`).join("") : emptyHTML("Noch keine Produktdaten", "Nach den ersten Bestellungen entsteht hier die Auswertung.")}
      </div></section>
      <section class="section"><header class="section-header"><h2>Zahlungsarten im Zeitraum</h2></header><div class="section-body compact-list">${paymentMethodRows(payments)}</div></section>
    </div>
    <div id="stat-insights"></div>`;
  renderAnalyticsInsights();
  $("stat-period").onchange = (e) => { statState.period = e.target.value; renderAnalytics(); };
  $("stat-compare").onchange = (e) => { statState.compare = e.target.value; renderAnalytics(); };
  document.querySelectorAll("[data-stat-metric]").forEach((el) => { el.onclick = () => { statState.metric = el.dataset.statMetric; renderAnalytics(); }; });
  $("stat-csv").onclick = () => {
    const blob = new Blob(["﻿" + statCSV(range, compareRange, selected)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `haviko-statistik-${statState.period}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  $("stat-customize").onclick = () => {
    openModal({
      eyebrow: "Statistiken", title: "Kennzahlen anpassen",
      body: `<div class="detail-list">${allowed.map((k) => `<label class="stat-pick"><input type="checkbox" value="${k}" ${selected.includes(k) ? "checked" : ""}> ${escapeHTML(STAT_METRICS[k].title)}</label>`).join("")}</div>`,
      footer: `<button class="secondary" type="button" data-modal-action="stat-reset">Standard</button><button class="primary" type="button" data-modal-action="stat-save">Speichern</button>`
    });
  };
}

function renderAnalyticsInsights() {
  const payments = app.data.paymentRecords || [];
  const revenue = payments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const rhythmInsight = weeklyRhythmInsight();
  const recap = annualRecap(payments);
  const box = $("stat-insights");
  if (!box) return;
  box.innerHTML = `
    ${rhythmInsight ? `<div class="compact-row no-icon"><div class="activity-copy"><strong>Wochenrhythmus</strong><span>${escapeHTML(rhythmInsight)}</span></div></div>` : ""}
    <section class="section"><header class="section-header"><h2>Reservierungsherkunft</h2></header><div class="section-body compact-list">
      ${reservationSourceRows()}
    </div></section>
    <section class="section"><header class="section-header"><h2>Jahresrückblick ${recap.year}</h2></header><div class="section-body compact-list">
      <div class="compact-row no-icon"><div class="activity-copy"><strong>Umsatz gesamt</strong><span>${formatCurrency(recap.totalRevenue)}</span></div></div>
      ${recap.bestDayEntry ? `<div class="compact-row no-icon"><div class="activity-copy"><strong>Bester Tag</strong><span>${recap.bestDayEntry[0]} · ${formatCurrency(recap.bestDayEntry[1])}</span></div></div>` : ""}
      ${recap.topProductEntry ? `<div class="compact-row no-icon"><div class="activity-copy"><strong>Beliebtestes Gericht</strong><span>${escapeHTML(recap.topProductEntry[0])} (${recap.topProductEntry[1]}×)</span></div></div>` : ""}
    </div></section>
    <section class="section" id="benchmark-section"></section>`;
  loadIndustryBenchmark().then((benchmark) => {
    if (!benchmark || !benchmark.participantCount) return;
    const averageOrderValue = payments.length ? revenue / payments.length : 0;
    $("benchmark-section").innerHTML = `
      <header class="section-header"><h2>Branchenvergleich</h2></header>
      <div class="section-body compact-list">
        <div class="compact-row no-icon"><div class="activity-copy"><strong>Dein Ø Bon</strong><span>${formatCurrency(averageOrderValue)}</span></div></div>
        <div class="compact-row no-icon"><div class="activity-copy"><strong>Branchenschnitt (anonym, ${benchmark.participantCount} Restaurants)</strong><span>${formatCurrency(benchmark.averageTicket || 0)}</span></div></div>
      </div>`;
  });
}

function paymentMethodRows(payments) {
  const groups = {};
  payments.forEach((payment) => {
    groups[payment.methodName] = (groups[payment.methodName] || 0) + Number(payment.amount || 0);
  });
  const entries = Object.entries(groups);
  return entries.length ? entries.map(([name, amount]) => `
    <div class="compact-row"><span class="activity-icon">€</span><div class="activity-copy"><strong>${escapeHTML(name)}</strong><span>Zahlungen</span></div><strong>${formatCurrency(amount)}</strong></div>`).join("") : emptyHTML("Noch keine Zahlungen", "Zahlungsarten werden nach dem Kassieren ausgewertet.");
}

/* ---------- Statistikzentrale: Registry vom Server, Zeitzone, Diagramme, Dashboards, Ziele, Berichte ---------- */
const SC_PERIODS = [
  ["today", "Heute"], ["yesterday", "Gestern"], ["7", "Letzte 7 Tage"], ["28", "Letzte 28 Tage"], ["90", "Letzte 90 Tage"],
  ["week", "Diese Woche"], ["lastweek", "Letzte Woche"], ["month", "Dieser Monat"], ["lastmonth", "Letzter Monat"],
  ["year", "Dieses Jahr"], ["lastyear", "Letztes Jahr"], ["custom", "Individuell"]
];
const SC_COMPARE = [
  ["previous", "Vorheriger Zeitraum"], ["week", "Vorwoche"], ["year", "Vorjahr"],
  ["weekday", "Gleicher Wochentag (Ø 4 Wochen)"], ["goal", "Ziel"], ["none", "Kein Vergleich"]
];
// Kategorische Farben (geprüft auf Farbsehschwäche und Abstand), feste Reihenfolge; "Weitere" grau
const SC_COLORS = ["#0a8f70", "#2878c7", "#e76624", "#7a55b3", "#d28e05", "#c83d4d"];
const SC_OTHER = "#a3aca9";
// Individueller Zeitraum: höchstens ein Jahr (der Server erlaubt 400 Tage, der Vergleich "gleicher Wochentag" braucht 3 Wochen mehr)
const SC_MAX_DAYS = 366;
const SC_WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const SC_WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const SC_RANKED_DIMS = ["products", "site_page", "site_referrer", "team_hours"];
const SC_CARD_TYPES = [
  ["kpi", "Kennzahl"], ["line", "Liniendiagramm"], ["bar", "Balkendiagramm"], ["heatmap", "Heatmap Wochentag × Stunde"],
  ["donut", "Ringdiagramm (Anteile)"], ["stacked", "Gestapelte Balken (Verlauf)"], ["hints", "Hinweise"], ["goals", "Ziele"], ["funnel", "Conversion-Funnel"]
];
const SC_ICONS = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  drag: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  printer: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  funnel: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  calendarDay: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><rect x="8" y="13" width="4" height="4" rx="1"/>'
};
Object.entries(SC_ICONS).forEach(([key, value]) => { if (!BZ_ICONS[key]) BZ_ICONS[key] = value; });

const SC = {
  rid: null, stamp: null, reg: null, regError: null, regLoading: false, unavailable: false,
  tab: "overview", period: "28", from: null, to: null, compare: "previous",
  filters: {}, metric: {}, chart: {}, dimView: {},
  dashId: null, dashboards: null, dashLoading: false, editing: null,
  cache: new Map(), stale: new Map(), charts: {}, detail: {}, colorMap: {}, renderQueued: false
};

/* Datum als Text JJJJ-MM-TT, gerechnet in UTC, damit Tage in der Zeitzone des Restaurants stabil bleiben */
const scD = (s) => new Date(`${s}T00:00:00Z`);
const scS = (d) => d.toISOString().slice(0, 10);
function scAdd(s, n) { const d = scD(s); d.setUTCDate(d.getUTCDate() + n); return scS(d); }
function scDays(from, to) { return Math.round((scD(to) - scD(from)) / 86400000) + 1; }
function scDow(s) { return (scD(s).getUTCDay() + 6) % 7; }
function scMonthStart(s) { return `${s.slice(0, 8)}01`; }
function scMonthDays(s) { const d = scD(scMonthStart(s)); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); }
function scAddMonths(s, n) {
  const d = scD(s); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, scMonthDays(scS(d)))); return scS(d);
}
function scAddYears(s, n) { return scAddMonths(s, n * 12); }
function scToday() {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: SC.reg?.timezone || "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch (_) { return localDateInput(new Date()); }
}
function scDate(s, options = { day: "2-digit", month: "2-digit", year: "numeric" }) {
  return new Intl.DateTimeFormat("de-DE", { ...options, timeZone: "UTC" }).format(scD(s));
}
function scShort(s) { return scDate(s, { day: "2-digit", month: "2-digit" }); }
function scSpan(r) { return r.from === r.to ? scDate(r.from, { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }) : `${scShort(r.from)} – ${scDate(r.to)}`; }

function scRange(period = SC.period) {
  const today = scToday();
  const monday = scAdd(today, -scDow(today));
  let from = today, to = today, kind = "rolling";
  switch (period) {
    case "today": kind = "day"; break;
    case "yesterday": from = to = scAdd(today, -1); kind = "day"; break;
    case "week": from = monday; kind = "week"; break;
    case "lastweek": from = scAdd(monday, -7); to = scAdd(monday, -1); kind = "week"; break;
    case "month": from = scMonthStart(today); kind = "month"; break;
    case "lastmonth": to = scAdd(scMonthStart(today), -1); from = scMonthStart(to); kind = "month"; break;
    case "year": from = `${today.slice(0, 4)}-01-01`; kind = "year"; break;
    case "lastyear": { const y = Number(today.slice(0, 4)) - 1; from = `${y}-01-01`; to = `${y}-12-31`; kind = "year"; break; }
    case "custom": {
      from = SC.from || scAdd(today, -6); to = SC.to || today;
      if (to < from) [from, to] = [to, from];
      if (scDays(from, to) > SC_MAX_DAYS) from = scAdd(to, -(SC_MAX_DAYS - 1));
      break;
    }
    default: { const n = Number(period) || 7; from = scAdd(today, -(n - 1)); }
  }
  return { from, to, days: scDays(from, to), today, kind };
}

// Vergleichszeitraum; bei Kalenderzeiträumen bis zum gleichen Tag ausgerichtet
function scCompareRange(range, mode = SC.compare) {
  if (mode === "week") return { from: scAdd(range.from, -7), to: scAdd(range.to, -7), label: "Vorwoche" };
  if (mode === "year") return { from: scAddYears(range.from, -1), to: scAddYears(range.to, -1), label: "Vorjahr" };
  if (mode === "weekday") return { from: scAdd(range.from, -28), to: scAdd(range.to, -7), weekday: true, label: "Ø gleicher Wochentag" };
  if (mode !== "previous") return null;
  if (range.kind === "month") {
    const from = scAddMonths(range.from, -1);
    const full = range.to === scAdd(scAddMonths(range.from, 1), -1);
    return { from, to: full ? scAdd(range.from, -1) : scAddMonths(range.to, -1), label: "Vormonat" };
  }
  if (range.kind === "year") return { from: scAddYears(range.from, -1), to: scAddYears(range.to, -1), label: "Vorjahr" };
  if (range.kind === "week") return { from: scAdd(range.from, -7), to: scAdd(range.to, -7), label: "Vorwoche" };
  return { from: scAdd(range.from, -range.days), to: scAdd(range.from, -1), label: range.days === 1 ? "Vortag" : "Vorheriger Zeitraum" };
}

/* ---------- Werte und Formate ---------- */
function scMetric(key) { return SC.reg?.metrics.find((m) => m.key === key) || null; }
function scDim(key) { return SC.reg?.dimensions.find((d) => d.key === key) || null; }
function scValue(metric, pair) {
  if (!metric) return null;
  const n = Number(pair?.[0] || 0), d = Number(pair?.[1] || 0);
  if (metric.aggregation === "sum" || metric.aggregation === "distinct") return pair ? n : 0;
  if (!d) return null;
  return metric.aggregation === "percent" ? n / d * 100 : n / d;
}
function scNumber(value, digits = 0) {
  return new Intl.NumberFormat("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}
function scMoney(value, compact = false) {
  try {
    return new Intl.NumberFormat("de-DE", {
      style: "currency", currency: SC.reg?.currency || "EUR",
      notation: compact && Math.abs(value) >= 10000 ? "compact" : "standard",
      maximumFractionDigits: compact ? (Math.abs(value) >= 10000 ? 1 : 0) : 2, minimumFractionDigits: compact ? 0 : 2
    }).format(value);
  } catch (_) { return formatCurrency(value); }
}
function scFmt(metric, value, compact = false) {
  if (value == null || !Number.isFinite(value)) return "–";
  switch (metric?.unit) {
    case "money": return scMoney(value, compact);
    case "percent": return `${scNumber(value, Math.abs(value) < 10 && !compact ? 1 : 0)} %`;
    case "minutes": return `${scNumber(value, value < 10 ? 1 : 0)} min`;
    case "rating": return scNumber(value, 1);
    case "hours": return `${scNumber(value, value < 100 ? 1 : 0)} h`;
    case "number": return scNumber(value, 1);
    default:
      if (compact && Math.abs(value) >= 10000) return new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 }).format(value);
      return scNumber(Math.round(value));
  }
}
function scFmtUnit(unit, value) { return scFmt({ unit }, value); }
// Differenz: bei Raten in Prozentpunkten, sonst absolut und in Prozent
// "ggü. Vorwoche" statt "zu Vorwoche"; der lange Name "Vorheriger Zeitraum" wird im Satz zu "Vorzeitraum"
function scVs(label) { return label ? ` ggü. ${label === "Vorheriger Zeitraum" ? "Vorzeitraum" : label}` : ""; }
function scDelta(metric, cur, cmp, label) {
  if (cmp == null || cur == null) return { text: label ? `${label}: keine Daten` : "", tone: "", icon: "" };
  let diff = cur - cmp;
  if (metric.unit !== "percent" && scFmt(metric, Math.abs(diff)) === scFmt(metric, 0)) diff = 0;
  if (metric.unit === "percent" && Math.abs(diff) < 0.05) diff = 0;
  const good = metric.direction === "neutral" ? "" : (diff === 0 ? "" : ((diff > 0) === (metric.direction === "up") ? "good" : "bad"));
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "±";
  const icon = diff > 0 ? "arrowUp" : diff < 0 ? "arrowDown" : "";
  if (metric.unit === "percent") {
    return { text: `${sign}${scNumber(Math.abs(diff), 1)} Pp.${scVs(label)}`, tone: good, icon, diff, pp: true };
  }
  const abs = scFmt(metric, Math.abs(diff));
  if (!cmp) return { text: `${sign}${abs}${scVs(label)}`, tone: good, icon, diff };
  const pct = diff / Math.abs(cmp) * 100;
  return { text: `${sign}${abs} · ${sign}${scNumber(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)} %${scVs(label)}`, tone: good, icon, diff, pct };
}
function scDeltaHTML(delta) {
  if (!delta?.text) return "";
  return `<small class="sc-delta ${delta.tone}">${delta.icon ? bzIcon(delta.icon) : ""}<span>${escapeHTML(delta.text)}</span></small>`;
}

/* ---------- Ziele ---------- */
function scGoal(key) { return SC.reg?.goals?.find((g) => g.metric === key) || null; }
const SC_GOAL_PERIODS = { day: "pro Tag", week: "pro Woche", month: "pro Monat" };
// Zielwert für einen Zeitraum: Summen anteilig nach Tagen (bis heute), Raten und Durchschnitte unverändert
function scGoalTarget(metric, range) {
  const goal = scGoal(metric.key);
  if (!goal) return null;
  const target = Number(goal.target);
  if (!["sum", "distinct"].includes(metric.aggregation)) return target;
  const end = range.to > range.today ? range.today : range.to;
  if (end < range.from) return 0;
  let factor = 0;
  for (let d = range.from; d <= end; d = scAdd(d, 1)) {
    factor += goal.period === "day" ? 1 : goal.period === "week" ? 1 / 7 : 1 / scMonthDays(d);
  }
  return target * factor;
}
function scGoalBar(metric, value, target) {
  if (target == null || value == null) return "";
  if (metric.direction === "down") {
    // Obergrenze, z. B. No-Show-Quote: eingehalten oder überschritten
    const kept = value <= target;
    const width = kept ? 100 : Math.max(2, Math.round(target / value * 100));
    return `<span class="sc-goal ${kept ? "reached" : ""}"><i style="width:${width}%"></i><em>${kept ? bzIcon("check") : ""}Ziel höchstens ${escapeHTML(scFmt(metric, target, true))} · ${kept ? "eingehalten" : "überschritten"}</em></span>`;
  }
  const ratio = target > 0 ? value / target : (value > 0 ? 1 : 0);
  const reached = ratio >= 1;
  const width = Math.max(2, Math.min(100, Math.round(ratio * 100)));
  return `<span class="sc-goal ${reached ? "reached" : ""}"><i style="width:${width}%"></i><em>${reached ? bzIcon("check") : ""}Ziel ${escapeHTML(scFmt(metric, target, true))} · ${scNumber(Math.round(ratio * 100))} %</em></span>`;
}

/* ---------- Daten laden ---------- */
function scMissingFunction(error) {
  return /Could not find the function|PGRST202|schema cache/i.test(String(error?.message || ""));
}
function scErrorText(error) {
  const message = String(error?.message || "");
  if (/not_authorized/.test(message)) return "Für diese Auswertung fehlt die Berechtigung.";
  if (/invalid_range/.test(message)) return "Der Zeitraum ist zu lang. Bitte einen kürzeren Zeitraum wählen.";
  return "Die Auswertung konnte nicht geladen werden. Bitte versuche es erneut.";
}
function scSchedule() {
  if (SC.renderQueued) return;
  SC.renderQueued = true;
  setTimeout(() => {
    SC.renderQueued = false;
    if (app.route === "analytics" && app.workspace) renderAnalytics();
  }, 30);
}
// Liefert {data} oder {error}; während des Ladens den letzten Stand (falls vorhanden), sonst null
function scNeed(kind, params) {
  const key = `${kind}:${JSON.stringify(params)}`;
  const hit = SC.cache.get(key);
  if (hit && !hit.pending) return hit;
  if (!hit) {
    const entry = { pending: true };
    SC.cache.set(key, entry);
    rpc(kind, { p_restaurant_id: app.workspace.restaurantId, ...params })
      .then((data) => { entry.data = data; })
      .catch((error) => { entry.error = error; if (scMissingFunction(error)) SC.unavailable = true; })
      .finally(() => { entry.pending = false; scSchedule(); });
  }
  const old = SC.stale.get(key);
  return old && !old.pending && old.data !== undefined ? old : null;
}
function scClearCache(keepStale = true) {
  SC.stale = keepStale ? SC.cache : new Map();
  SC.cache = new Map();
}
async function scFetch(kind, params) {
  const key = `${kind}:${JSON.stringify(params)}`;
  const hit = SC.cache.get(key);
  if (hit && !hit.pending && hit.data !== undefined) return hit.data;
  const data = await rpc(kind, { p_restaurant_id: app.workspace.restaurantId, ...params });
  SC.cache.set(key, { pending: false, data });
  return data;
}
function scFilterFor(tab) {
  if (!SC.reg || tab === "overview" || tab === "funnel") return {};
  const sources = new Set(SC.reg.metrics.filter((m) => m.category === tab).map((m) => m.source));
  const out = {};
  (SC.reg.filters || []).forEach((f) => {
    if (SC.filters[f.key] && f.sources.some((s) => sources.has(s)) && f.options.some((o) => o.value === SC.filters[f.key])) out[f.key] = SC.filters[f.key];
  });
  return out;
}
function scSeries(range, filter) {
  return scNeed("stats_series", { p_from: range.from, p_to: range.to, p_metrics: null, p_filter: filter || {} });
}
// Hauptzeitraum und Vergleich: {cur, cmp, ready, error}
function scData(range, cmpRange, filter) {
  const cur = scSeries(range, filter);
  const cmp = cmpRange ? scSeries(cmpRange, filter) : { data: null };
  const error = cur?.error || cmp?.error;
  return { cur: cur?.data, cmp: cmp?.data, ready: Boolean(cur && cmp) && !error, error };
}
function scDayMap(series) {
  const map = new Map();
  (series?.days || []).forEach((day) => map.set(day.d, day.m || {}));
  return map;
}
// Tageswerte einer Kennzahl im Zeitraum, Vergleichswerte nach Position ausgerichtet
function scPoints(metric, range, cmpRange, data, mode = SC.compare) {
  const goal = !cmpRange && mode === "goal" ? scGoal(metric.key) : null;
  const curMap = scDayMap(data.cur);
  const cmpMap = scDayMap(data.cmp);
  const points = [];
  for (let i = 0; i < range.days; i += 1) {
    const d = scAdd(range.from, i);
    const point = { d, v: scValue(metric, curMap.get(d)?.[metric.key]) };
    if (cmpRange?.weekday) {
      const pairs = [1, 2, 3, 4].map((k) => cmpMap.get(scAdd(d, -7 * k))?.[metric.key]).filter(Boolean);
      const sum = pairs.reduce((acc, p) => [acc[0] + Number(p[0]), acc[1] + Number(p[1])], [0, 0]);
      point.cv = scValue(metric, [sum[0] / 4, sum[1] / 4]);
      point.cd = `Ø ${SC_WEEKDAYS[scDow(d)]}e`;
    } else if (cmpRange) {
      const cd = scAdd(cmpRange.from, i);
      if (cd <= cmpRange.to) { point.cv = scValue(metric, cmpMap.get(cd)?.[metric.key]); point.cd = cd; }
    } else if (goal) {
      point.cv = !["sum", "distinct"].includes(metric.aggregation) ? Number(goal.target)
        : Number(goal.target) / (goal.period === "day" ? 1 : goal.period === "week" ? 7 : scMonthDays(d));
      point.cd = "Ziel";
    }
    points.push(point);
  }
  return points;
}
function scTotals(metric, range, cmpRange, data, mode = SC.compare) {
  const cur = scValue(metric, data.cur?.totals?.[metric.key]);
  let cmp = null;
  if (mode === "goal") cmp = scGoalTarget(metric, range);
  else if (cmpRange?.weekday) {
    const map = scDayMap(data.cmp);
    let n = 0, d = 0;
    for (let i = 0; i < range.days; i += 1) {
      [1, 2, 3, 4].forEach((k) => {
        const pair = map.get(scAdd(scAdd(range.from, i), -7 * k))?.[metric.key];
        if (pair) { n += Number(pair[0]); d += Number(pair[1]); }
      });
    }
    cmp = scValue(metric, [n / 4, d / 4]);
  } else if (cmpRange) cmp = scValue(metric, data.cmp?.totals?.[metric.key]);
  return { cur, cmp };
}
function scCompareLabel(cmpRange, mode = SC.compare) {
  if (mode === "goal") return "Ziel";
  if (!cmpRange) return "";
  return cmpRange.label || "Vergleich";
}

/* ---------- Diagramme ---------- */
// Breite eines Diagramms in einer Karte; Umbrüche wie im CSS (Container .sc)
const SC_GAP = 14;
function scGridWidth() {
  const sc = document.querySelector("#view .sc");
  if (sc?.clientWidth) return sc.clientWidth;
  const view = $("view");
  if (!view) return 1100;
  const style = getComputedStyle(view);
  return view.clientWidth - parseFloat(style.paddingLeft || 0) - parseFloat(style.paddingRight || 0);
}
function scEffectiveSpan(span, width = scGridWidth()) {
  if (width < 700) return 12;
  if (width < 1000) return span >= 12 ? 12 : 6;
  return span;
}
function scChartWidth(span = 12) {
  const width = scGridWidth();
  const cols = scEffectiveSpan(span, width);
  const col = (width - 11 * SC_GAP) / 12;
  return Math.max(260, Math.floor(col * cols + SC_GAP * (cols - 1) - 38));
}
function scNiceTicks(min, max, count = 4) {
  if (max === min) max = min + 1;
  const raw = (max - min) / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * pow).find((s) => s >= raw) || raw;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 1e6) / 1e6);
  return ticks;
}
// Farbe folgt dem Eintrag (nicht dem Rang): bekannte Einträge behalten ihre Farbe, neue bekommen die erste freie
function scAssignColors(dimKey, items) {
  const map = (SC.colorMap[dimKey] ||= {});
  const used = new Set();
  items.forEach((item) => {
    if (item.k !== "Weitere" && map[item.k] && !used.has(map[item.k])) { item.color = map[item.k]; used.add(item.color); }
  });
  items.forEach((item) => {
    if (item.color) return;
    if (item.k === "Weitere") { item.color = SC_OTHER; return; }
    item.color = SC_COLORS.find((c) => !used.has(c)) || SC_OTHER;
    used.add(item.color);
    map[item.k] = item.color;
  });
  return items;
}
// Linien- oder Balkendiagramm mit optionaler Vergleichslinie; jeder Punkt antippbar
function scTimeChart(id, metric, points, { type = "line", span = 12, height = 230, labels = null, compareLabel = "", width = null, legendLabel = "" } = {}) {
  const W = width || scChartWidth(span), H = height, L = 58, R = 12, T = 14, B = 30;
  const values = points.flatMap((p) => [p.v, p.cv]).filter((v) => v != null && Number.isFinite(v));
  if (!values.length || values.every((v) => v === 0)) {
    return `<div class="sc-nodata">${bzIcon("chart")}<span>Keine Werte im Zeitraum</span></div>`;
  }
  const ticks = scNiceTicks(Math.min(0, ...values), Math.max(0, ...values));
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const n = points.length;
  const band = (W - L - R) / n;
  const x = (i) => type === "bar" || n === 1 ? L + band * (i + 0.5) : L + (W - L - R) * i / (n - 1);
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
  const grid = ticks.map((t) => `<line class="sc-gl${t === 0 ? " zero" : ""}" x1="${L}" x2="${W - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/>
    <text class="sc-axis" x="${L - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${escapeHTML(scFmt(metric, t, true))}</text>`).join("");
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 64))));
  const xlabels = points.map((p, i) => (i % step && i !== n - 1) || (i === n - 1 && n > 1 && (n - 1) % step && (n - 1) % step < step / 2) ? "" :
    `<text class="sc-axis" x="${x(i).toFixed(1)}" y="${H - 9}" text-anchor="middle">${escapeHTML(labels ? labels[i] : scShort(p.d))}</text>`).join("");
  const path = (key) => {
    let d = "", open = false;
    points.forEach((p, i) => {
      const v = p[key];
      if (v == null || !Number.isFinite(v)) { open = false; return; }
      d += `${open ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; open = true;
    });
    return d;
  };
  const hasCmp = points.some((p) => p.cv != null);
  let marks = "";
  if (type === "bar") {
    const bw = Math.max(2, Math.min(24, band - 4));
    marks = points.map((p, i) => {
      if (p.v == null || !p.v) return "";
      const y0 = y(0), y1 = y(p.v), top = Math.min(y0, y1), h = Math.max(1, Math.abs(y1 - y0));
      const r = Math.min(4, bw / 2, h);
      const up = p.v >= 0;
      const xx = x(i) - bw / 2;
      const d = up
        ? `M${xx} ${top + h}V${top + r}Q${xx} ${top} ${xx + r} ${top}H${xx + bw - r}Q${xx + bw} ${top} ${xx + bw} ${top + r}V${top + h}Z`
        : `M${xx} ${top}V${top + h - r}Q${xx} ${top + h} ${xx + r} ${top + h}H${xx + bw - r}Q${xx + bw} ${top + h} ${xx + bw} ${top + h - r}V${top}Z`;
      return `<path class="sc-bar${p.v < 0 ? " neg" : ""}" data-i="${i}" d="${d}"/>`;
    }).join("");
    if (hasCmp) marks += `<path class="sc-cmp" d="${path("cv")}"/>`;
  } else {
    if (hasCmp) marks += `<path class="sc-cmp" d="${path("cv")}"/>`;
    marks += `<path class="sc-line" d="${path("v")}"/>`;
    const spacing = (W - L - R) / Math.max(1, n - 1);
    if (spacing >= 12) marks += points.map((p, i) => p.v == null ? "" : `<circle class="sc-dot" data-i="${i}" cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${spacing >= 24 ? 4 : 3}"/>`).join("");
  }
  const hits = points.map((p, i) => {
    const left = type === "bar" || n === 1 ? L + band * i : Math.max(L, x(i) - (W - L - R) / Math.max(1, n - 1) / 2);
    const width = type === "bar" || n === 1 ? band : (W - L - R) / Math.max(1, n - 1);
    const label = `${labels ? labels[i] : scDate(p.d)}: ${scFmt(metric, p.v)}${p.cv != null ? `, ${compareLabel || "Vergleich"} ${scFmt(metric, p.cv)}` : ""}`;
    return `<rect class="sc-hit" data-sc-chart="${id}" data-i="${i}" x="${Math.max(0, left).toFixed(1)}" y="${T}" width="${Math.max(4, Math.min(width, W - R - left)).toFixed(1)}" height="${H - T - B}" tabindex="0" role="button" aria-label="${escapeHTML(label)}"/>`;
  }).join("");
  SC.charts[id] = { kind: "time", metric: metric.key, points, labels, compareLabel, dayLink: !labels && n > 1 };
  const legend = hasCmp ? `<div class="sc-chart-legend"><span><i class="lg cur${type === "bar" ? " bar" : ""}"></i>${escapeHTML(legendLabel || "Gewählter Zeitraum")}</span><span><i class="lg prev"></i>${escapeHTML(compareLabel || "Vergleich")}</span></div>` : "";
  return `<div class="sc-chart" data-sc-chart-box="${id}">
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeHTML(metric.title)} im Zeitraum">${grid}${xlabels}${marks}
      <line class="sc-guide" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/>${hits}</svg>
    ${legend}<div class="sc-detail" id="sc-detail-${id}" hidden></div></div>`;
}
function scSpark(metric, points) {
  const vals = points.map((p) => p.v).filter((v) => v != null && Number.isFinite(v));
  if (vals.length < 2) return "";
  const W = 120, H = 30, min = Math.min(...vals), max = Math.max(...vals);
  const x = (i) => 2 + (W - 4) * i / (points.length - 1);
  const y = (v) => H - 3 - (H - 6) * ((v - min) / ((max - min) || 1));
  let d = "";
  points.forEach((p, i) => { if (p.v == null || !Number.isFinite(p.v)) return; d += `${d ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`; });
  return `<svg class="sc-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}"/></svg>`;
}
function scDimItems(dim, result) {
  const items = (result?.items || []).map((item) => ({ k: item.k, v: Number(item.v || 0), r: item.r != null ? Number(item.r) : null }));
  const top = items.slice(0, 6);
  const rest = items.slice(6).reduce((sum, item) => sum + item.v, 0);
  if (rest) top.push({ k: "Weitere", v: rest, r: null });
  return scAssignColors(dim.key, top);
}
function scDonut(id, dim, result, { span = 6 } = {}) {
  const items = scDimItems(dim, result);
  const positive = items.filter((item) => item.v > 0);
  const total = positive.reduce((sum, item) => sum + item.v, 0);
  if (!total) return `<div class="sc-nodata">${bzIcon("chart")}<span>Keine Werte im Zeitraum</span></div>`;
  const size = 168, r = 64, c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = positive.map((item) => {
    const len = item.v / total * c;
    const gap = positive.length > 1 ? Math.min(2, len / 2) : 0;
    const seg = `<circle class="sc-arc" data-sc-chart="${id}" data-i="${items.indexOf(item)}" aria-label="${escapeHTML(`${item.k}: ${scFmtUnit(dim.unit, item.v)} (${scNumber(item.v / total * 100)} %)`)}" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${item.color}" stroke-width="24"
      stroke-dasharray="${Math.max(0.5, len - gap).toFixed(2)} ${(c - Math.max(0.5, len - gap)).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
    offset += len;
    return seg;
  }).join("");
  SC.charts[id] = { kind: "dim", dim: dim.key, items, total, unit: dim.unit };
  const legend = items.map((item, i) => `<button type="button" class="sc-leg" data-sc-chart="${id}" data-i="${i}">
      <i style="background:${item.color}"></i><span>${escapeHTML(item.k)}</span><b>${escapeHTML(scFmtUnit(dim.unit, item.v))}</b><em>${total ? scNumber(Math.max(0, item.v) / total * 100, 0) : 0} %</em></button>`).join("");
  return `<div class="sc-donut ${span <= 4 ? "narrow" : ""}">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${escapeHTML(dim.title)}">${arcs}
      <text x="${size / 2}" y="${size / 2 - 2}" text-anchor="middle" class="sc-donut-total">${escapeHTML(scFmtUnit(dim.unit, total))}</text>
      <text x="${size / 2}" y="${size / 2 + 16}" text-anchor="middle" class="sc-axis">gesamt</text></svg>
    <div class="sc-legend">${legend}</div></div>
    <div class="sc-detail" id="sc-detail-${id}" hidden></div>`;
}
function scRanking(id, dim, result) {
  const items = (result?.items || []).slice(0, 12).map((item) => ({ k: item.k, v: Number(item.v || 0), r: item.r != null ? Number(item.r) : null }));
  if (!items.length || items.every((item) => !item.v)) return `<div class="sc-nodata">${bzIcon("chart")}<span>Keine Werte im Zeitraum</span></div>`;
  const max = Math.max(...items.map((item) => item.v), 1);
  const total = Number(result?.total || 0);
  SC.charts[id] = { kind: "dim", dim: dim.key, items, total, unit: dim.unit };
  return `<ol class="sc-rank">${items.map((item, i) => `<li><button type="button" data-sc-chart="${id}" data-i="${i}">
      <span class="n">${i + 1}</span><span class="k">${escapeHTML(item.k)}</span>
      <span class="bar"><i style="width:${Math.max(2, Math.round(Math.max(0, item.v) / max * 100))}%"></i></span>
      <b>${escapeHTML(scFmtUnit(dim.unit, item.v))}</b>${item.r != null && dim.key === "products" ? `<em>${escapeHTML(scMoney(item.r))}</em>` : ""}</button></li>`).join("")}</ol>
    <div class="sc-detail" id="sc-detail-${id}" hidden></div>`;
}
function scStacked(id, dim, result, range, { span = 12 } = {}) {
  const items = scDimItems(dim, result);
  const keys = items.map((item) => item.k);
  const byDay = new Map();
  (result?.days || []).forEach((row) => {
    if (!byDay.has(row.d)) byDay.set(row.d, {});
    byDay.get(row.d)[row.k] = Number(row.v || 0);
  });
  const days = [];
  for (let i = 0; i < range.days; i += 1) days.push(scAdd(range.from, i));
  const totals = days.map((d) => keys.reduce((sum, k) => sum + Math.max(0, byDay.get(d)?.[k] || 0), 0));
  const maxTotal = Math.max(...totals, 0);
  if (!maxTotal) return `<div class="sc-nodata">${bzIcon("chart")}<span>Keine Werte im Zeitraum</span></div>`;
  const W = scChartWidth(span), H = 230, L = 58, R = 12, T = 14, B = 30;
  const ticks = scNiceTicks(0, maxTotal);
  const hi = ticks[ticks.length - 1];
  const band = (W - L - R) / days.length;
  const bw = Math.max(2, Math.min(24, band - 4));
  const y = (v) => T + (H - T - B) * (1 - v / (hi || 1));
  const grid = ticks.map((t) => `<line class="sc-gl${t === 0 ? " zero" : ""}" x1="${L}" x2="${W - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/>
    <text class="sc-axis" x="${L - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${escapeHTML(scFmt({ unit: dim.unit }, t, true))}</text>`).join("");
  const bars = days.map((d, i) => {
    let acc = 0;
    const segs = keys.map((k, ki) => {
      const v = Math.max(0, byDay.get(d)?.[k] || 0);
      if (!v) return "";
      const y1 = y(acc + v), y0 = y(acc);
      acc += v;
      const h = Math.max(1, y0 - y1 - (acc < totals[i] ? 0 : 0));
      return `<rect x="${(L + band * i + (band - bw) / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0.5, h - 1).toFixed(1)}" rx="${ki === keys.length - 1 || acc >= totals[i] ? Math.min(3, bw / 3) : 0}" fill="${items[ki].color}"/>`;
    }).join("");
    return segs;
  }).join("");
  const step = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor((W - L - R) / 64))));
  const xlabels = days.map((d, i) => i % step ? "" : `<text class="sc-axis" x="${(L + band * (i + 0.5)).toFixed(1)}" y="${H - 9}" text-anchor="middle">${scShort(d)}</text>`).join("");
  const hits = days.map((d, i) => `<rect class="sc-hit" data-sc-chart="${id}" data-i="${i}" x="${(L + band * i).toFixed(1)}" y="${T}" width="${band.toFixed(1)}" height="${H - T - B}" tabindex="0" role="button" aria-label="${escapeHTML(`${scDate(d)}: ${scFmtUnit(dim.unit, totals[i])}`)}"/>`).join("");
  SC.charts[id] = { kind: "stack", dim: dim.key, unit: dim.unit, days, keys, byDay, totals, items };
  const legend = items.map((item) => `<span><i style="background:${item.color}"></i>${escapeHTML(item.k)}</span>`).join("");
  return `<div class="sc-chart" data-sc-chart-box="${id}"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeHTML(dim.title)} je Tag">${grid}${xlabels}${bars}
      <line class="sc-guide" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/>${hits}</svg>
    <div class="sc-stack-legend">${legend}</div><div class="sc-detail" id="sc-detail-${id}" hidden></div></div>`;
}
function scHeatmap(id, metric, result) {
  const cells = result?.cells || [];
  if (!cells.length) return `<div class="sc-nodata">${bzIcon("chart")}<span>Keine Werte im Zeitraum</span></div>`;
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
  cells.forEach((cell) => { grid[cell.w - 1][cell.h] = Number(cell.v || 0); });
  const active = cells.filter((cell) => Number(cell.v) > 0).map((cell) => cell.h);
  const first = Math.min(...active, 10), last = Math.max(...active, 22);
  const hours = [];
  for (let h = first; h <= last; h += 1) hours.push(h);
  const max = Math.max(...cells.map((cell) => Number(cell.v || 0)), 0) || 1;
  const head = `<span></span>${hours.map((h) => `<span class="h">${h % 2 === 0 || hours.length <= 12 ? h : ""}</span>`).join("")}`;
  const rows = grid.map((row, w) => `<span class="wd">${SC_WD[w]}</span>${hours.map((h) => {
    const v = row[h];
    const a = v > 0 ? 0.12 + 0.88 * (v / max) : 0;
    return `<button type="button" class="sc-cell${a > 0.55 ? " dark" : ""}" style="--a:${a.toFixed(3)}" data-sc-chart="${id}" data-i="${w * 24 + h}"
      aria-label="${escapeHTML(`${SC_WEEKDAYS[w]}, ${h}–${h + 1} Uhr: ${scFmt(metric, v)}`)}"></button>`;
  }).join("")}`).join("");
  SC.charts[id] = { kind: "heat", metric: metric.key, grid, weekdays: result.weekdays || {} };
  return `<div class="sc-heat" style="--cols:${hours.length}">${head}${rows}</div>
    <div class="sc-heat-scale"><span>wenig</span><i></i><span>viel</span><small>Summe im Zeitraum je Wochentag und Stunde (Restaurantzeit)</small></div>
    <div class="sc-detail" id="sc-detail-${id}" hidden></div>`;
}

/* ---------- Detail beim Antippen ---------- */
function scDetailHTML(id, index) {
  const chart = SC.charts[id];
  if (!chart) return "";
  if (chart.kind === "time") {
    const metric = scMetric(chart.metric);
    const p = chart.points[index];
    if (!metric || !p) return "";
    const label = chart.labels ? chart.labels[index] : scDate(p.d, { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
    const delta = p.cv != null ? scDelta(metric, p.v, p.cv, "") : null;
    const cmpDate = p.cd && /^\d{4}/.test(p.cd) ? scDate(p.cd, { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }) : (p.cd || chart.compareLabel);
    return `<div class="sc-detail-head"><b>${escapeHTML(label)}</b><button type="button" class="sc-x" data-sc="detail-close" aria-label="Schließen">${bzIcon("close")}</button></div>
      <div class="sc-detail-grid"><span>${escapeHTML(metric.title)}</span><strong>${escapeHTML(scFmt(metric, p.v))}</strong>
      ${p.cv != null ? `<span>${escapeHTML(cmpDate || "Vergleich")}</span><strong>${escapeHTML(scFmt(metric, p.cv))}</strong>
      <span>Unterschied</span>${scDeltaHTML(delta)}` : ""}</div>
      ${chart.dayLink && !id.startsWith("rep-") ? `<button type="button" class="secondary sc-small" data-sc="day" data-d="${p.d}">${bzIcon("calendarDay")}Diesen Tag ansehen</button>` : ""}`;
  }
  if (chart.kind === "dim") {
    const item = chart.items[index];
    if (!item) return "";
    const share = chart.total ? Math.max(0, item.v) / chart.total * 100 : 0;
    return `<div class="sc-detail-head"><b>${escapeHTML(item.k)}</b><button type="button" class="sc-x" data-sc="detail-close" aria-label="Schließen">${bzIcon("close")}</button></div>
      <div class="sc-detail-grid"><span>Wert</span><strong>${escapeHTML(scFmtUnit(chart.unit, item.v))}</strong>
      <span>Anteil</span><strong>${scNumber(share, 1)} %</strong>
      ${item.r != null && chart.unit !== "money" ? `<span>Umsatz</span><strong>${escapeHTML(scMoney(item.r))}</strong>` : ""}</div>`;
  }
  if (chart.kind === "stack") {
    const d = chart.days[index];
    if (!d) return "";
    const rows = chart.keys.map((k, i) => ({ k, v: chart.byDay.get(d)?.[k] || 0, color: chart.items[i].color })).filter((row) => row.v);
    return `<div class="sc-detail-head"><b>${escapeHTML(scDate(d, { weekday: "long", day: "2-digit", month: "long", year: "numeric" }))}</b><button type="button" class="sc-x" data-sc="detail-close" aria-label="Schließen">${bzIcon("close")}</button></div>
      <div class="sc-detail-grid">${rows.map((row) => `<span><i class="sc-sw" style="background:${row.color}"></i>${escapeHTML(row.k)}</span><strong>${escapeHTML(scFmtUnit(chart.unit, row.v))}</strong>`).join("")}
      <span>Gesamt</span><strong>${escapeHTML(scFmtUnit(chart.unit, chart.totals[index]))}</strong></div>`;
  }
  if (chart.kind === "heat") {
    const metric = scMetric(chart.metric);
    const w = Math.floor(index / 24), h = index % 24;
    const v = chart.grid[w]?.[h] || 0;
    const count = Number(chart.weekdays[String(w + 1)] || 0);
    return `<div class="sc-detail-head"><b>${SC_WEEKDAYS[w]}, ${h}–${h + 1} Uhr</b><button type="button" class="sc-x" data-sc="detail-close" aria-label="Schließen">${bzIcon("close")}</button></div>
      <div class="sc-detail-grid"><span>Im Zeitraum</span><strong>${escapeHTML(scFmt(metric, v))}</strong>
      ${count ? `<span>Ø je ${SC_WEEKDAYS[w]} (${count}×)</span><strong>${escapeHTML(scFmt(metric, v / count))}</strong>` : ""}</div>`;
  }
  return "";
}
function scShowDetail(id, index) {
  const box = document.getElementById(`sc-detail-${id}`);
  if (!box) return;
  const html = scDetailHTML(id, index);
  if (!html) return;
  SC.detail = { id, index };
  document.querySelectorAll(`[data-sc-chart="${id}"].sel`).forEach((el) => el.classList.remove("sel"));
  document.querySelectorAll(`[data-sc-chart="${id}"][data-i="${index}"]`).forEach((el) => el.classList.add("sel"));
  const host = document.querySelector(`[data-sc-chart-box="${id}"]`);
  host?.querySelectorAll(".sc-dot.sel, .sc-bar.sel").forEach((el) => el.classList.remove("sel"));
  host?.querySelectorAll(`.sc-dot[data-i="${index}"], .sc-bar[data-i="${index}"]`).forEach((el) => el.classList.add("sel"));
  box.innerHTML = html;
  box.hidden = false;
}

/* ---------- Hinweise (regelbasiert) ---------- */
function scHintRange() {
  const today = scToday();
  return { from: [scAdd(today, -14), scMonthStart(today), scAdd(today, -scDow(today))].sort()[0], to: today };
}
function scHints() {
  if (!SC.reg) return null;
  const today = scToday();
  const series = scSeries(scHintRange(), {});
  if (!series) return null;
  if (series.error) return [];
  const map = scDayMap(series.data);
  const sumRange = (key, a, b) => {
    let n = 0, d = 0;
    for (let day = a; day <= b; day = scAdd(day, 1)) {
      const pair = map.get(day)?.[key];
      if (pair) { n += Number(pair[0]); d += Number(pair[1]); }
    }
    return [n, d];
  };
  const hints = [];
  const last = [scAdd(today, -7), scAdd(today, -1)], prev = [scAdd(today, -14), scAdd(today, -8)];
  SC.reg.metrics.forEach((metric) => {
    if (metric.direction === "neutral") return;
    const a = sumRange(metric.key, ...last), b = sumRange(metric.key, ...prev);
    const cur = scValue(metric, a), before = scValue(metric, b);
    if (cur == null || before == null) return;
    const good = (diff) => (diff > 0) === (metric.direction === "up");
    if (metric.unit === "percent") {
      if (a[1] < 10 || b[1] < 10) return;
      const pp = cur - before;
      if (Math.abs(pp) < 3) return;
      hints.push({ weight: Math.abs(pp) * 3, tone: good(pp) ? "good" : "bad", icon: pp > 0 ? "arrowUp" : "arrowDown",
        title: `${metric.title} ${pp > 0 ? "+" : "−"}${scNumber(Math.abs(pp), 1)} Prozentpunkte zur Vorwoche`,
        text: `Letzte 7 Tage ${scFmt(metric, cur)}, die 7 Tage davor ${scFmt(metric, before)}.`, metric: metric.key });
      return;
    }
    const minimum = metric.unit === "money" ? 100 : metric.unit === "hours" ? 5 : ["sum", "distinct"].includes(metric.aggregation) ? 5 : 0;
    if (["avg", "ratio"].includes(metric.aggregation) ? b[1] < 5 : before < minimum) return;
    const pct = (cur - before) / Math.abs(before) * 100;
    if (Math.abs(pct) < 10) return;
    hints.push({ weight: Math.min(100, Math.abs(pct)), tone: good(pct) ? "good" : "bad", icon: pct > 0 ? "arrowUp" : "arrowDown",
      title: `${metric.title} ${scNumber(Math.abs(pct), 0)} % ${pct > 0 ? "über" : "unter"} Vorwoche`,
      text: `Letzte 7 Tage ${scFmt(metric, cur)}, die 7 Tage davor ${scFmt(metric, before)}.`, metric: metric.key });
  });
  // Ziele: nur volle Tage (bis gestern), Summen anteilig im laufenden Zeitraum
  const yesterday = scAdd(today, -1);
  (SC.reg.goals || []).forEach((goal) => {
    const metric = scMetric(goal.metric);
    if (!metric) return;
    const start = goal.period === "day" ? yesterday : goal.period === "week" ? scAdd(yesterday, -scDow(yesterday)) : scMonthStart(yesterday);
    const complete = goal.period === "day" || (goal.period === "week" ? scDow(yesterday) === 6 : scAdd(yesterday, 1) === scMonthStart(scAdd(yesterday, 1)));
    const range = { from: start, to: yesterday, today: yesterday };
    const pair = sumRange(metric.key, start, yesterday);
    const value = scValue(metric, pair);
    const target = scGoalTarget(metric, range);
    if (value == null || target == null) return;
    if (!["sum", "distinct"].includes(metric.aggregation) && pair[1] < (metric.unit === "rating" ? 1 : 5)) return;
    const label = goal.period === "day" ? "Tagesziel gestern" : goal.period === "week" ? (complete ? "Wochenziel letzte Woche" : "Wochenziel") : (complete ? "Monatsziel letzter Monat" : "Monatsziel");
    const down = metric.direction === "down";
    const reached = down ? value <= target : value >= target;
    const ratio = target ? value / target : 1;
    const partial = !complete && ["sum", "distinct"].includes(metric.aggregation) ? " (anteilig bis gestern)" : "";
    const text = `${scFmt(metric, value)} bei einem Ziel von ${down ? "höchstens " : ""}${scFmt(metric, target)}${partial}.`;
    if (reached) {
      hints.push({ weight: 60, tone: "good", icon: "check", title: `${metric.title}: ${label} ${complete ? "erreicht" : "im Plan"}`, text, metric: metric.key });
    } else if (down ? ratio > 1.1 : ratio < 0.9) {
      const gap = Math.abs(1 - ratio) * 100;
      hints.push({ weight: 70 + Math.min(30, gap / 4), tone: "bad", icon: "target",
        title: `${metric.title} ${scNumber(Math.min(gap, 999), 0)} % ${down ? "über" : "unter"} dem ${label}`, text, metric: metric.key });
    } else {
      hints.push({ weight: 30, tone: "neutral", icon: "target", title: `${metric.title}: ${label} ${complete ? "knapp verfehlt" : "knapp hinter dem Plan"}`, text, metric: metric.key });
    }
  });
  const rate = (key, minD, threshold, title, text) => {
    const metric = scMetric(key);
    if (!metric) return;
    const pair = sumRange(key, scAdd(today, -14), scAdd(today, -1));
    const value = scValue(metric, pair);
    if (value == null || pair[1] < minD) return;
    if (metric.direction === "down" ? value >= threshold : value <= threshold) {
      hints.push({ weight: 40, tone: "bad", icon: "bell", title: `${title} (${scFmt(metric, value)})`, text, metric: key });
    }
  };
  rate("no_show_rate", 10, 10, "Hohe No-Show-Quote in den letzten 14 Tagen", "Eine Erinnerung vor dem Termin und eine Bestätigung per E-Mail machen Reservierungen verbindlicher.");
  rate("online_cancel_rate", 10, 10, "Viele stornierte Online-Bestellungen", "Prüfe Öffnungszeiten, Lieferzonen und ob Bestellungen zügig angenommen werden.");
  rate("site_click_rate", 100, 2, "Wenige Klicks auf Reservieren und Bestellen", "Platziere die Buttons gut sichtbar im oberen Bereich der Website.");
  return hints.sort((a, b) => b.weight - a.weight).slice(0, 6);
}
function scHintsHTML(hints, limit = 6) {
  if (hints == null) return `<div class="sc-skel"></div>`;
  if (!hints.length) return `<div class="sc-hint neutral"><span class="ic">${bzIcon("check")}</span><span><b>Keine Auffälligkeiten</b><small>Die letzten 7 Tage liegen im Rahmen der Vorwoche. Ziele kannst du über "Ziele" festlegen.</small></span></div>`;
  return hints.slice(0, limit).map((hint) => `<button type="button" class="sc-hint ${hint.tone}" data-sc="metric-tab" data-metric="${escapeHTML(hint.metric)}">
    <span class="ic">${bzIcon(hint.icon)}</span><span><b>${escapeHTML(hint.title)}</b><small>${escapeHTML(hint.text)}</small></span>${bzIcon("chev", "chev")}</button>`).join("");
}

/* ---------- Oberfläche ---------- */
function scResetForRestaurant() {
  const rid = app.workspace?.restaurantId;
  if (SC.rid === rid) return;
  Object.assign(SC, { rid, stamp: app.updatedAt, reg: null, regError: null, regLoading: false, unavailable: false, dashboards: null, dashId: null, editing: null, detail: {}, charts: {} });
  scClearCache(false);
  try {
    const saved = JSON.parse(localStorage.getItem(`haviko.web.statcenter.${rid}`) || "null");
    if (saved) {
      if (SC_PERIODS.some(([v]) => v === saved.period)) SC.period = saved.period;
      if (SC_COMPARE.some(([v]) => v === saved.compare)) SC.compare = saved.compare;
      if (typeof saved.tab === "string") SC.tab = saved.tab;
      if (typeof saved.dashId === "string") SC.dashId = saved.dashId;
      if (/^\d{4}-\d{2}-\d{2}$/.test(saved.from || "")) SC.from = saved.from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(saved.to || "")) SC.to = saved.to;
    }
  } catch (_) {}
}
function scRemember() {
  try {
    localStorage.setItem(`haviko.web.statcenter.${SC.rid}`, JSON.stringify({ period: SC.period, compare: SC.compare, tab: SC.tab, dashId: SC.dashId, from: SC.from, to: SC.to }));
  } catch (_) {}
}
function scLoadRegistry() {
  if (SC.regLoading) return;
  SC.regLoading = true;
  rpc("stats_registry", { p_restaurant_id: app.workspace.restaurantId })
    .then((reg) => { SC.reg = reg; SC.regError = null; })
    .catch((error) => { if (scMissingFunction(error)) SC.unavailable = true; else if (!SC.reg) SC.regError = error; })
    .finally(() => { SC.regLoading = false; scSchedule(); });
}
function scLoadDashboards() {
  if (SC.dashLoading || SC.dashboards) return;
  SC.dashLoading = true;
  rpc("stats_dashboards", { p_restaurant_id: app.workspace.restaurantId })
    .then((list) => { SC.dashboards = Array.isArray(list) ? list : []; })
    .catch(() => { SC.dashboards = []; })
    .finally(() => { SC.dashLoading = false; scSchedule(); });
}

function renderAnalytics() {
  if (!app.workspace) return;
  scResetForRestaurant();
  if (SC.stamp !== app.updatedAt) { SC.stamp = app.updatedAt; scClearCache(true); }
  if (SC.unavailable) { renderAnalyticsLegacy(); return; }
  if (!SC.reg) {
    if (!SC.regError) scLoadRegistry();
    $("view").innerHTML = SC.regError
      ? `<div class="sc-error">${emptyHTML("Statistiken nicht geladen", scErrorText(SC.regError))}<button type="button" class="primary" data-sc="retry">Erneut versuchen</button></div>`
      : `<div class="sc"><div class="sc-head"><div><h2>Statistiken</h2><p>Kennzahlen werden geladen</p></div></div><div class="sc-skel tall"></div></div>`;
    return;
  }
  const cats = SC.reg.categories.map((c) => [c.key, c.title, c.icon]);
  // Website bleibt sichtbar (mit Hinweis), auch wenn noch keine Website verbunden ist
  if (!cats.some(([key]) => key === "website")) cats.splice(Math.max(0, cats.findIndex(([key]) => key === "bestellungen") + 1) || cats.length, 0, ["website", "Website", "globe"]);
  const tabs = [["overview", "Übersicht", "grid"], ...cats, ["funnel", "Funnel", "funnel"]];
  if (!tabs.some(([key]) => key === SC.tab)) SC.tab = "overview";
  const range = scRange();
  const cmpRange = SC.compare === "goal" ? null : scCompareRange(range);
  const filterDefs = SC.tab === "overview" || SC.tab === "funnel" ? [] : (SC.reg.filters || []).filter((f) => {
    const sources = new Set(SC.reg.metrics.filter((m) => m.category === SC.tab).map((m) => m.source));
    return f.options.length > (f.key === "website" ? 1 : 0) && f.sources.some((s) => sources.has(s));
  });
  const generated = SC.reg.now ? new Intl.DateTimeFormat("de-DE", { timeStyle: "short", timeZone: SC.reg.timezone }).format(new Date()) : "";
  SC.charts = {};
  const body = SC.tab === "overview" ? scOverviewHTML(range, cmpRange)
    : SC.tab === "funnel" ? scFunnelHTML(range, cmpRange)
    : scCategoryHTML(SC.tab, range, cmpRange);
  const cmpText = SC.compare === "goal" ? "Vergleich mit deinen Zielen"
    : cmpRange?.weekday ? "Vergleich mit dem Ø der gleichen Wochentage aus den 4 Vorwochen"
    : cmpRange ? `${scCompareLabel(cmpRange)}: ${scSpan(cmpRange)}` : "Ohne Vergleich";
  $("view").innerHTML = `<div class="sc">
    <div class="sc-head">
      <div><h2>Statistiken</h2><p><span class="sc-print-name">${escapeHTML(app.workspace.restaurantName || "")} · </span>${escapeHTML(scSpan(range))} · ${escapeHTML(cmpText)} · Zeitzone ${escapeHTML(SC.reg.timezone)}${generated ? ` · Stand ${escapeHTML(generated)} Uhr` : ""}</p></div>
      <div class="sc-actions sc-noprint">
        <button type="button" class="secondary" data-sc="goals">${bzIcon("target")}<span>Ziele</span></button>
        <button type="button" class="secondary" data-sc="export">${bzIcon("download")}<span>Export<span class="sc-hide-sm"> und Berichte</span></span></button>
      </div>
    </div>
    <div class="sc-filters sc-noprint">
      <label>Zeitraum<select data-sc-input="period">${SC_PERIODS.map(([v, l]) => `<option value="${v}" ${v === SC.period ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      ${SC.period === "custom" ? `<label>Von<input type="date" data-sc-input="from" value="${range.from}" max="${range.today}"></label>
        <label>Bis<input type="date" data-sc-input="to" value="${range.to}" max="${range.today}"></label>` : ""}
      <label>Vergleich<select data-sc-input="compare">${SC_COMPARE.map(([v, l]) => `<option value="${v}" ${v === SC.compare ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      ${filterDefs.map((f) => `<label>${escapeHTML(f.label)}<select data-sc-filter="${escapeHTML(f.key)}"><option value="">Alle</option>
        ${f.options.map((o) => `<option value="${escapeHTML(o.value)}" ${SC.filters[f.key] === o.value ? "selected" : ""}>${escapeHTML(o.label)}</option>`).join("")}</select></label>`).join("")}
    </div>
    <nav class="sc-tabs sc-noprint" role="tablist" aria-label="Bereiche">${tabs.map(([key, title, icon]) => `<button type="button" role="tab" aria-selected="${key === SC.tab}" class="${key === SC.tab ? "on" : ""}" data-sc="tab" data-tab="${key}">${bzIcon(icon)}<span>${escapeHTML(title)}</span></button>`).join("")}</nav>
    <label class="sc-tabselect sc-noprint">Bereich<select data-sc-input="tab">${tabs.map(([key, title]) => `<option value="${key}" ${key === SC.tab ? "selected" : ""}>${escapeHTML(title)}</option>`).join("")}</select></label>
    <div class="sc-body">${body}</div>
  </div>`;
  if (SC.detail.id && SC.charts[SC.detail.id]) scShowDetail(SC.detail.id, SC.detail.index);
}

function scKpiTile(metric, range, cmpRange, data, { active = false, tab = null } = {}) {
  if (!data.ready) return `<div class="sc-kpi skel"><span class="t">${escapeHTML(metric.title)}</span><strong>&nbsp;</strong><small>&nbsp;</small></div>`;
  const { cur, cmp } = scTotals(metric, range, cmpRange, data);
  const delta = SC.compare === "none" ? null : scDelta(metric, cur, cmp, scCompareLabel(cmpRange));
  const target = scGoalTarget(metric, range);
  const points = range.days > 1 ? scPoints(metric, range, null, data) : [];
  return `<button type="button" class="sc-kpi ${active ? "on" : ""}" data-sc="${tab ? "metric" : "metric-tab"}" data-metric="${metric.key}" title="${escapeHTML(metric.description)}">
    <span class="t">${escapeHTML(metric.title)}</span><strong>${escapeHTML(scFmt(metric, cur))}</strong>
    ${delta ? scDeltaHTML(delta) : `<small class="sc-delta">&nbsp;</small>`}
    ${SC.compare !== "goal" ? scGoalBar(metric, cur, target) : ""}${scSpark(metric, points)}</button>`;
}

function scCategoryHTML(tab, range, cmpRange) {
  const metrics = SC.reg.metrics.filter((m) => m.category === tab);
  if (!metrics.length) {
    if (tab === "website") {
      return `<div class="sc-empty">${bzIcon("globe")}<div><b>Noch keine haviko.-Website verbunden</b>
        <p>Mit einer Website zählt haviko. Besucher, Seitenaufrufe und Klicks auf Reservieren, Bestellen und Anrufen, ohne Cookies.</p>
        <a class="primary" href="https://builder.haviko.de/" target="_blank" rel="noopener">Website erstellen</a></div></div>`;
    }
    return `<div class="sc-empty">${bzIcon("chart")}<div><b>Für diesen Bereich liegen noch keine Kennzahlen vor</b></div></div>`;
  }
  const filter = scFilterFor(tab);
  const data = scData(range, cmpRange, filter);
  if (data.error) return `<div class="sc-error">${emptyHTML("Auswertung nicht geladen", scErrorText(data.error))}<button type="button" class="primary" data-sc="retry">Erneut versuchen</button></div>`;
  if (!SC.metric[tab] || !metrics.some((m) => m.key === SC.metric[tab])) SC.metric[tab] = metrics[0].key;
  const metric = scMetric(SC.metric[tab]);
  const chartTypes = [["line", "Linie"], ["bar", "Balken"], ...(metric.heatmap ? [["heatmap", '<span class="sc-hide-sm">Wochentag × </span>Stunde']] : [])];
  let chartType = SC.chart[metric.key] || metric.chart;
  if (!chartTypes.some(([v]) => v === chartType)) chartType = metric.chart;
  const tiles = metrics.map((m) => scKpiTile(m, range, cmpRange, data, { active: m.key === metric.key, tab })).join("");
  let chartHTML = `<div class="sc-skel"></div>`;
  const cmpLabel = scCompareLabel(cmpRange);
  if (chartType === "heatmap") {
    const heat = scNeed("stats_heatmap", { p_from: range.from, p_to: range.to, p_metric: metric.key, p_filter: filter });
    chartHTML = heat ? (heat.error ? `<p class="sc-note">${escapeHTML(scErrorText(heat.error))}</p>` : scHeatmap(`main-${tab}`, metric, heat.data)) : chartHTML;
  } else if (range.days === 1 && metric.heatmap) {
    // Ein Tag: Verlauf nach Stunden
    const heat = scNeed("stats_heatmap", { p_from: range.from, p_to: range.to, p_metric: metric.key, p_filter: filter });
    const heatCmp = cmpRange && !cmpRange.weekday && SC.compare !== "goal" ? scNeed("stats_heatmap", { p_from: cmpRange.from, p_to: cmpRange.to, p_metric: metric.key, p_filter: filter }) : { data: null };
    if (heat && heatCmp) {
      const hourly = (res) => { const out = Array(24).fill(0); (res?.cells || []).forEach((c) => { out[c.h] += Number(c.v || 0); }); return out; };
      const cur = hourly(heat.data), cmp = heatCmp.data ? hourly(heatCmp.data) : null;
      const points = cur.map((v, h) => ({ d: range.from, v, cv: cmp ? cmp[h] : null, cd: cmpRange ? `${scCompareLabel(cmpRange)}, ${h}–${h + 1} Uhr` : null }));
      chartHTML = scTimeChart(`main-${tab}`, metric, points, { type: "bar", labels: cur.map((_, h) => `${h} Uhr`), compareLabel: cmpLabel });
    }
  } else if (data.ready) {
    chartHTML = scTimeChart(`main-${tab}`, metric, scPoints(metric, range, cmpRange, data), { type: chartType, compareLabel: cmpLabel });
  }
  const dims = SC.reg.dimensions.filter((d) => d.category === tab);
  const dimCards = dims.map((dim) => {
    const res = scNeed("stats_breakdown", { p_from: range.from, p_to: range.to, p_dimension: dim.key, p_filter: filter });
    const ranked = SC_RANKED_DIMS.includes(dim.key);
    const mode = SC.dimView[dim.key] || (ranked ? "rank" : "donut");
    const modes = ranked ? [["rank", "Rangliste"], ["stacked", "Verlauf"]] : [["donut", "Anteile"], ["stacked", "Verlauf"]];
    const inner = !res ? `<div class="sc-skel"></div>` : res.error ? `<p class="sc-note">${escapeHTML(scErrorText(res.error))}</p>`
      : mode === "stacked" ? scStacked(`dim-${dim.key}`, dim, res.data, range, { span: 6 })
      : mode === "rank" ? scRanking(`dim-${dim.key}`, dim, res.data) : scDonut(`dim-${dim.key}`, dim, res.data);
    return `<section class="section sc-card" data-span="m"><header class="section-header"><h2>${escapeHTML(dim.title)}</h2>
      <div class="sc-seg sc-noprint">${modes.map(([v, l]) => `<button type="button" class="${v === mode ? "on" : ""}" data-sc="dimview" data-dim="${dim.key}" data-mode="${v}">${l}</button>`).join("")}</div></header>
      <div class="section-body">${inner}</div></section>`;
  }).join("");
  const sourceNote = [...new Set(metrics.map((m) => m.source_label))].join(", ");
  return `<div class="sc-kpis">${tiles}</div>
    <section class="section sc-main"><header class="section-header"><div><h2>${escapeHTML(metric.title)}</h2><span>${escapeHTML(metric.description)}</span></div>
      <div class="sc-main-tools sc-noprint"><div class="sc-seg">${chartTypes.map(([v, l]) => `<button type="button" class="${v === chartType ? "on" : ""}" data-sc="chart" data-metric="${metric.key}" data-type="${v}">${l}</button>`).join("")}</div></div></header>
      <div class="section-body">${chartHTML}</div></section>
    ${dimCards ? `<div class="sc-grid">${dimCards}</div>` : ""}
    <p class="sc-source">Quellen: ${escapeHTML(sourceNote)}. Tage und Stunden in der Zeitzone ${escapeHTML(SC.reg.timezone)}.</p>`;
}

/* ---------- Funnel ---------- */
const SC_CAMPAIGNS = { flyer: "Flyer", qr: "QR-Code", social: "Social Media", newsletter: "Newsletter", google: "Google", aktion: "Aktion" };
function scFunnelSteps(f) {
  const visitors = ["Website-Besucher", Number(f.visitors || 0)];
  return {
    reservation: [visitors, ["Klicks auf Reservieren", Number(f.reservation_clicks || 0)], ["Reservierungen über die Website", Number(f.website_reservations || 0)]],
    // Bestellungen ab der Migration website_shop_funnel echt zugeordnet; ältere Server liefern nur online_orders
    order: [visitors, ["Klicks auf Bestellen", Number(f.order_clicks || 0)],
      f.website_orders == null ? ["Online-Bestellungen", Number(f.online_orders || 0)] : ["Bestellungen über die Website", Number(f.website_orders || 0)]],
    voucher: [visitors, ["Klicks auf Gutscheine", Number(f.voucher_clicks || 0)], ["Gutscheinanfragen", Number(f.voucher_requests || 0)]]
  };
}
// attributed: Stufen sind einander zugeordnet (Quote je Vorstufe), sonst Quote bezogen auf die Besucher
function scFunnelBlock(title, steps, cmpSteps, attributed = false, extra = "") {
  const max = Math.max(steps[0][1], ...steps.map((s) => s[1]), 1);
  return `<div class="sc-funnel"><h3>${escapeHTML(title)}</h3>${steps.map(([label, value], i) => {
    const base = i > 0 ? (attributed ? steps[i - 1][1] : steps[0][1]) : 0;
    const rate = i > 0 && base ? value / base * 100 : null;
    const hint = attributed ? (i === 1 ? "der Besucher" : "der Klicks") : (i === 2 ? "bezogen auf die Besucher, nicht je Besuch zugeordnet" : "der Besucher");
    const cmp = cmpSteps?.[i]?.[1];
    return `${i > 0 ? `<div class="sc-funnel-rate">${bzIcon("arrowDown")}<b>${rate == null ? "–" : `${scNumber(rate, rate < 10 ? 1 : 0)} %`}</b><span>${escapeHTML(hint)}</span></div>` : ""}
      <div class="sc-funnel-step"><span class="bar" style="width:${Math.max(3, Math.round(value / max * 100))}%"></span>
        <span class="tx"><b>${escapeHTML(scNumber(value))}</b>${escapeHTML(label)}</span>${cmp != null ? `<small>Vergleich ${escapeHTML(scNumber(cmp))}</small>` : ""}</div>`;
  }).join("")}${extra}</div>`;
}
// Umsatz über die Website (nur Inhaber und Restaurantleitung) und Kampagnen
function scFunnelOrderExtra(data, cmp) {
  let html = "";
  if (data.website_revenue != null) {
    const rev = Number(data.website_revenue || 0), orders = Number(data.website_orders || 0), online = Number(data.online_revenue || 0);
    const details = [orders ? `Ø ${scMoney(rev / orders)} je Bestellung` : "", online > 0 ? `${scNumber(rev / online * 100, 0)} % des Online-Umsatzes` : ""].filter(Boolean).join(" · ");
    html += `<div class="sc-funnel-money">${bzIcon("chart")}<div><b>${escapeHTML(scMoney(rev))}</b><span>Umsatz über die Website</span></div>
      <small>${escapeHTML(details)}${cmp && cmp.website_revenue != null ? `<br>Vergleich ${escapeHTML(scMoney(Number(cmp.website_revenue || 0)))}` : ""}</small></div>`;
  }
  const camps = Array.isArray(data.website_campaigns) ? data.website_campaigns.filter((c) => SC_CAMPAIGNS[c?.campaign]) : [];
  if (camps.length) {
    html += `<div class="sc-funnel-tags"><span class="lbl">Nach Kampagne</span>${camps.map((c) => `<span>${escapeHTML(SC_CAMPAIGNS[c.campaign])} · ${escapeHTML(scNumber(Number(c.orders || 0)))}${c.revenue != null ? ` · ${escapeHTML(scMoney(Number(c.revenue || 0)))}` : ""}</span>`).join("")}</div>`;
  }
  return html;
}
function scFunnelHTML(range, cmpRange, compact = false) {
  const f = scNeed("stats_funnel", { p_from: range.from, p_to: range.to });
  const fc = cmpRange && !cmpRange.weekday ? scNeed("stats_funnel", { p_from: cmpRange.from, p_to: cmpRange.to }) : { data: null };
  if (!f || !fc) return `<div class="sc-skel tall"></div>`;
  if (f.error) return `<div class="sc-error">${emptyHTML("Funnel nicht geladen", scErrorText(f.error))}</div>`;
  const data = f.data;
  if (!data.has_site) {
    return `<div class="sc-empty">${bzIcon("funnel")}<div><b>Für den Funnel wird eine haviko.-Website benötigt</b>
      <p>Der Funnel zeigt, wie viele Besucher auf Reservieren, Bestellen oder Gutscheine klicken und wie viele Reservierungen, Bestellungen und Umsatz daraus entstehen.</p>
      <a class="primary" href="https://builder.haviko.de/" target="_blank" rel="noopener">Website erstellen</a></div></div>`;
  }
  const steps = scFunnelSteps(data);
  const cmpSteps = fc.data ? scFunnelSteps(fc.data) : null;
  const attributed = data.website_orders != null;
  const vouchers = Number(data.voucher_clicks || 0) + Number(data.voucher_requests || 0) + Number(fc.data?.voucher_clicks || 0) + Number(fc.data?.voucher_requests || 0) > 0;
  const blocks = `${scFunnelBlock("Reservieren", steps.reservation, cmpSteps?.reservation)}${data.has_direct ? scFunnelBlock("Bestellen", steps.order, cmpSteps?.order, attributed, attributed ? scFunnelOrderExtra(data, fc.data) : "") : ""}${vouchers ? scFunnelBlock("Gutscheine", steps.voucher, cmpSteps?.voucher, true) : ""}`;
  if (compact) return `<div class="sc-funnels compact">${blocks}</div>`;
  return `<section class="section"><header class="section-header"><div><h2>Conversion-Funnel</h2><span>${escapeHTML(scSpan(range))}${fc.data ? ` · Vergleich ${escapeHTML(scSpan(cmpRange))}` : ""}</span></div></header>
    <div class="section-body"><div class="sc-funnels">${blocks}</div>
    <div class="sc-facts"><span><b>${escapeHTML(scNumber(Number(data.views || 0)))}</b> Seitenaufrufe</span><span><b>${escapeHTML(scNumber(Number(data.phone_clicks || 0)))}</b> Klicks auf Anrufen</span>
      <span><b>${escapeHTML(scNumber(Number(data.app_reservations || 0)))}</b> Reservierungen über die App</span>${data.has_direct ? `<span><b>${escapeHTML(scNumber(Number(data.online_orders || 0)))}</b> Online-Bestellungen insgesamt</span><span><b>${escapeHTML(scNumber(Number(data.online_orders_cancelled || 0)))}</b> stornierte Online-Bestellungen</span>` : ""}</div>
    <p class="sc-note">${bzIcon("info")}<span>So wird gezählt: Besucher und Klicks stammen von deinen haviko.-Websites und werden ohne Cookies erfasst. ${attributed ? "Bestellungen und Umsatz über die Website sind Bestellungen, die nach einem Klick auf Bestellen auf deiner Website im haviko.-Abholshop eingehen (im selben Browser-Tab, bis zu 12 Stunden), ohne Stornos und Ablehnungen. " : ""}Reservierungen werden nicht einzelnen Besuchen zugeordnet; die letzte Stufe beim Reservieren zeigt alle Online-Reservierungen im Zeitraum. Gutscheinanfragen von der Gutscheinseite deiner Website landen in deinem Website-Postfach. Telefonische Reservierungen nach einem Klick auf Anrufen sind nicht enthalten.</span></p>
    </div></section>`;
}

/* ---------- Dashboards ---------- */
function scDefaultCards() {
  const has = (k) => Boolean(scMetric(k));
  const hasDim = (k) => Boolean(scDim(k));
  const cards = [{ type: "hints", size: "l" }];
  ["revenue", "orders", "average_ticket", "reservations", "site_visitors", "online_orders", "review_avg", "items_sold", "payments", "reservation_guests", "no_show_rate", "worked_hours"]
    .filter(has).slice(0, 8).forEach((metric) => cards.push({ type: "kpi", metric, size: "s" }));
  const main = has("revenue") ? "revenue" : "reservations";
  if (has(main)) cards.push({ type: "line", metric: main, size: "l" });
  if (has("orders")) cards.push({ type: "bar", metric: "orders", size: "m" });
  if (has("revenue")) cards.push({ type: "heatmap", metric: "revenue", size: "m" });
  else if (has("payments")) cards.push({ type: "heatmap", metric: "payments", size: "m" });
  if (hasDim("payment_method")) cards.push({ type: "donut", dimension: "payment_method", size: "m" });
  else if (hasDim("reservation_source")) cards.push({ type: "donut", dimension: "reservation_source", size: "m" });
  if (hasDim("products")) cards.push({ type: "donut", dimension: "products", size: "m" });
  if (SC.reg.sources?.website) cards.push({ type: "funnel", size: "m" });
  cards.push({ type: "goals", size: "m" });
  return cards;
}
function scCurrentDashboard() {
  if (SC.editing) return SC.editing;
  const list = SC.dashboards || [];
  const found = list.find((d) => d.id === SC.dashId);
  if (found) return found;
  return { id: null, name: "Standard", scope: "standard", cards: scDefaultCards(), editable: false };
}
function scCardTitle(card) {
  if (card.type === "hints") return "Hinweise";
  if (card.type === "goals") return "Ziele";
  if (card.type === "funnel") return "Conversion-Funnel";
  if (card.dimension) return scDim(card.dimension)?.title || "Aufschlüsselung";
  const metric = scMetric(card.metric);
  if (!metric) return "";
  return card.type === "heatmap" ? `${metric.title} nach Wochentag und Stunde` : metric.title;
}
function scCardVisible(card) {
  if (["hints", "goals", "funnel"].includes(card.type)) return true;
  if (card.dimension) return Boolean(scDim(card.dimension));
  const metric = scMetric(card.metric);
  return Boolean(metric) && (card.type !== "heatmap" || metric.heatmap);
}
function scGoalsList(range, data) {
  const goals = (SC.reg.goals || []).map((g) => ({ g, metric: scMetric(g.metric) })).filter((x) => x.metric);
  if (!goals.length) return `<div class="sc-goal-empty"><p>Lege Ziele fest, zum Beispiel Umsatz pro Woche oder Reservierungen pro Tag. Fortschritt und Hinweise erscheinen dann hier.</p>
    <button type="button" class="secondary sc-small" data-sc="goals">${bzIcon("target")}Ziele festlegen</button></div>`;
  if (!data.ready) return `<div class="sc-skel"></div>`;
  return `<div class="sc-goal-list">${goals.map(({ g, metric }) => {
    const value = scValue(metric, data.cur?.totals?.[metric.key]);
    const target = scGoalTarget(metric, range);
    return `<button type="button" class="sc-goal-row" data-sc="metric-tab" data-metric="${metric.key}"><span><b>${escapeHTML(metric.title)}</b>
      <small>${["sum", "distinct"].includes(metric.aggregation) ? `${escapeHTML(scFmt(metric, Number(g.target)))} ${SC_GOAL_PERIODS[g.period] || ""} · im Zeitraum ${escapeHTML(scFmt(metric, target))}` : `Ziel ${metric.direction === "down" ? "höchstens " : ""}${escapeHTML(scFmt(metric, Number(g.target)))}`}</small></span>
      <strong>${escapeHTML(scFmt(metric, value))}</strong>${scGoalBar(metric, value, target)}</button>`;
  }).join("")}</div>`;
}
function scCardBody(card, index, range, cmpRange, data) {
  const id = `card-${index}`;
  const span = card.size === "s" ? 3 : card.size === "l" ? 12 : 6;
  if (card.type === "hints") return `<div class="sc-hints">${scHintsHTML(scHints())}</div>`;
  if (card.type === "goals") return scGoalsList(range, data);
  if (card.type === "funnel") return scFunnelHTML(range, cmpRange, true);
  if (card.type === "donut" || card.type === "stacked") {
    const dim = scDim(card.dimension);
    const res = scNeed("stats_breakdown", { p_from: range.from, p_to: range.to, p_dimension: dim.key, p_filter: {} });
    if (!res) return `<div class="sc-skel"></div>`;
    if (res.error) return `<p class="sc-note">${escapeHTML(scErrorText(res.error))}</p>`;
    if (card.type === "stacked") return scStacked(id, dim, res.data, range, { span });
    return SC_RANKED_DIMS.includes(dim.key) && span >= 6 ? scRanking(id, dim, res.data) : scDonut(id, dim, res.data, { span });
  }
  const metric = scMetric(card.metric);
  if (card.type === "heatmap") {
    const heat = scNeed("stats_heatmap", { p_from: range.from, p_to: range.to, p_metric: metric.key, p_filter: {} });
    if (!heat) return `<div class="sc-skel"></div>`;
    return heat.error ? `<p class="sc-note">${escapeHTML(scErrorText(heat.error))}</p>` : scHeatmap(id, metric, heat.data);
  }
  if (!data.ready) return `<div class="sc-skel"></div>`;
  if (card.type === "kpi") return scKpiTile(metric, range, cmpRange, data);
  const { cur, cmp } = scTotals(metric, range, cmpRange, data);
  const delta = SC.compare === "none" ? null : scDelta(metric, cur, cmp, scCompareLabel(cmpRange));
  return `<div class="sc-card-value"><strong>${escapeHTML(scFmt(metric, cur))}</strong>${delta ? scDeltaHTML(delta) : ""}</div>
    ${scTimeChart(id, metric, scPoints(metric, range, cmpRange, data), { type: card.type, span, height: span >= 12 ? 240 : 200, compareLabel: scCompareLabel(cmpRange) })}`;
}
function scOverviewHTML(range, cmpRange) {
  scLoadDashboards();
  const dash = scCurrentDashboard();
  const editing = Boolean(SC.editing);
  const data = scData(range, cmpRange, {});
  if (data.error) return `<div class="sc-error">${emptyHTML("Auswertung nicht geladen", scErrorText(data.error))}<button type="button" class="primary" data-sc="retry">Erneut versuchen</button></div>`;
  const list = SC.dashboards || [];
  const cards = dash.cards.map((card, index) => ({ card, index })).filter(({ card }) => scCardVisible(card));
  const grid = cards.map(({ card, index }) => {
    const title = scCardTitle(card);
    const tools = editing ? `<div class="sc-card-tools">
        <span class="sc-drag" title="Ziehen zum Verschieben">${bzIcon("drag")}</span>
        <button type="button" data-sc="card-move" data-i="${index}" data-dir="-1" aria-label="Nach vorne">${bzIcon("left")}</button>
        <button type="button" data-sc="card-move" data-i="${index}" data-dir="1" aria-label="Nach hinten">${bzIcon("right")}</button>
        ${["s", "m", "l"].map((s) => `<button type="button" class="${(card.size || "m") === s ? "on" : ""}" data-sc="card-size" data-i="${index}" data-size="${s}" aria-label="Größe ${s.toUpperCase()}">${s.toUpperCase()}</button>`).join("")}
        <button type="button" data-sc="card-remove" data-i="${index}" aria-label="Karte entfernen">${bzIcon("trash")}</button></div>` : "";
    if (card.type === "kpi" && !editing) {
      return `<div class="sc-card kpi" data-span="${card.size || "s"}">${scCardBody(card, index, range, cmpRange, data)}</div>`;
    }
    return `<section class="section sc-card ${editing ? "editing" : ""}" data-span="${card.size || "m"}" ${editing ? `draggable="true" data-sc-drag="${index}"` : ""}>
      <header class="section-header"><h2>${escapeHTML(title)}</h2>${tools}</header>
      <div class="section-body">${scCardBody(card, index, range, cmpRange, data)}</div></section>`;
  }).join("");
  const options = [`<option value="" ${!SC.dashId ? "selected" : ""}>Standard</option>`,
    ...list.map((d) => `<option value="${escapeHTML(d.id)}" ${d.id === SC.dashId ? "selected" : ""}>${escapeHTML(d.name)} · ${d.scope === "restaurant" ? "Restaurant" : "Persönlich"}</option>`)].join("");
  const bar = editing
    ? `<div class="sc-dashbar editing sc-noprint"><b>${escapeHTML(SC.editing.name || "Neues Dashboard")} bearbeiten</b><span>Karten ziehen oder mit den Pfeilen verschieben, Größe S, M oder L wählen.</span>
        <div class="sc-dash-actions"><button type="button" class="secondary" data-sc="card-add">${bzIcon("plus")}Karte hinzufügen</button>
        ${SC.editing.id ? `<button type="button" class="secondary danger-text" data-sc="dash-delete">${bzIcon("trash")}Löschen</button>` : ""}
        <button type="button" class="secondary" data-sc="dash-cancel">Abbrechen</button><button type="button" class="primary" data-sc="dash-save">Speichern</button></div></div>`
    : `<div class="sc-dashbar sc-noprint"><label>Dashboard<select data-sc-input="dash">${options}</select></label>
        <div class="sc-dash-actions">${dash.editable ? `<button type="button" class="secondary" data-sc="dash-edit">${bzIcon("edit")}Bearbeiten</button>` : `<button type="button" class="secondary" data-sc="dash-copy">${bzIcon("edit")}Anpassen</button>`}
        <button type="button" class="secondary" data-sc="dash-new">${bzIcon("plus")}<span>Neu<span class="sc-hide-sm">es Dashboard</span></span></button></div></div>`;
  return `${bar}<div class="sc-grid">${grid || `<div class="sc-empty">${bzIcon("grid")}<div><b>Dieses Dashboard hat noch keine Karten</b><p>Über "Karte hinzufügen" stellst du dir die Ansicht zusammen.</p></div></div>`}</div>`;
}
function scStartEditing(base, asCopy) {
  SC.editing = {
    id: asCopy ? null : base.id, name: asCopy ? (base.scope === "standard" ? "Mein Dashboard" : `${base.name} (Kopie)`) : base.name,
    scope: asCopy ? "personal" : base.scope, cards: base.cards.filter(scCardVisible).map((c) => ({ ...c }))
  };
  renderAnalytics();
}
async function scSaveDashboard(name, scope) {
  const draft = SC.editing;
  if (!draft) return;
  try {
    const saved = await rpc("stats_dashboard_save", {
      p_restaurant_id: app.workspace.restaurantId, p_id: draft.id, p_name: name, p_scope: scope,
      p_cards: draft.cards.map((c) => ({ type: c.type, metric: c.metric, dimension: c.dimension, size: c.size || "m" }))
    });
    SC.dashboards = null;
    SC.dashId = saved.id;
    SC.editing = null;
    scRemember();
    closeModal();
    toast("Gespeichert", scope === "restaurant" ? "Das Dashboard ist für die Restaurantleitung und das Management sichtbar." : "Dein persönliches Dashboard ist gespeichert.", "success");
    renderAnalytics();
  } catch (error) {
    const message = String(error?.message || "");
    toast("Nicht gespeichert", /limit_reached/.test(message) ? "Es sind höchstens 12 Dashboards je Bereich möglich." : /not_authorized/.test(message) ? "Restaurantweite Dashboards kann nur die Restaurantleitung speichern." : "Bitte versuche es erneut.", "error");
  }
}
function scOpenSaveDialog() {
  const draft = SC.editing;
  openModal({
    eyebrow: "Statistiken", title: draft.id ? "Dashboard speichern" : "Neues Dashboard speichern",
    body: `<label class="field"><span>Name</span><input id="sc-dash-name" maxlength="60" value="${escapeHTML(draft.name || "")}" required></label>
      <fieldset class="sc-scope"><legend>Sichtbar für</legend>
        <label><input type="radio" name="sc-scope" value="personal" ${draft.scope !== "restaurant" ? "checked" : ""}> Nur mich (persönlich)</label>
        ${SC.reg.can_share ? `<label><input type="radio" name="sc-scope" value="restaurant" ${draft.scope === "restaurant" ? "checked" : ""}> Ganzes Restaurant (Restaurantleitung und Management)</label>` : ""}
      </fieldset>${SC.reg.can_share ? `<p class="field-hint">Management sieht in restaurantweiten Dashboards nur Karten ohne Geldbeträge.</p>` : ""}`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="sc-dash-confirm">Speichern</button>`
  });
  setTimeout(() => $("sc-dash-name")?.focus(), 30);
}
function scOpenCardDialog() {
  const metricOptions = (heatOnly) => SC.reg.categories.map((c) => {
    const metrics = SC.reg.metrics.filter((m) => m.category === c.key && (!heatOnly || m.heatmap));
    return metrics.length ? `<optgroup label="${escapeHTML(c.title)}">${metrics.map((m) => `<option value="${m.key}">${escapeHTML(m.title)}</option>`).join("")}</optgroup>` : "";
  }).join("");
  openModal({
    eyebrow: "Dashboard", title: "Karte hinzufügen",
    body: `<label class="field"><span>Art</span><select id="sc-card-type">${SC_CARD_TYPES.filter(([t]) => t !== "funnel" || SC.reg.sources?.website).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>
      <label class="field" id="sc-card-metric-wrap"><span>Kennzahl</span><select id="sc-card-metric">${metricOptions(false)}</select></label>
      <label class="field" id="sc-card-heat-wrap" hidden><span>Kennzahl</span><select id="sc-card-heat">${metricOptions(true)}</select></label>
      <label class="field" id="sc-card-dim-wrap" hidden><span>Aufschlüsselung</span><select id="sc-card-dim">${SC.reg.dimensions.map((d) => `<option value="${d.key}">${escapeHTML(d.title)}</option>`).join("")}</select></label>
      <label class="field"><span>Größe</span><select id="sc-card-size"><option value="s">Klein (S)</option><option value="m" selected>Mittel (M)</option><option value="l">Breit (L)</option></select></label>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="sc-card-confirm">Hinzufügen</button>`
  });
  const sync = () => {
    const type = $("sc-card-type").value;
    $("sc-card-metric-wrap").hidden = !["kpi", "line", "bar"].includes(type);
    $("sc-card-heat-wrap").hidden = type !== "heatmap";
    $("sc-card-dim-wrap").hidden = !["donut", "stacked"].includes(type);
    if (type === "kpi") $("sc-card-size").value = "s";
  };
  $("sc-card-type").onchange = sync;
  sync();
}
function scOpenGoalsDialog() {
  const rows = SC.reg.categories.map((c) => {
    const metrics = SC.reg.metrics.filter((m) => m.category === c.key);
    return metrics.length ? `<h3 class="sc-goal-cat">${escapeHTML(c.title)}</h3>${metrics.map((m) => {
      const goal = scGoal(m.key);
      const isSum = ["sum", "distinct"].includes(m.aggregation);
      const suffix = { money: SC.reg.currency === "EUR" ? "€" : SC.reg.currency, percent: "%", minutes: "min", hours: "h", rating: "von 5" }[m.unit] || "";
      return `<div class="sc-goal-edit" data-goal-metric="${m.key}"><span><b>${escapeHTML(m.title)}</b><small>${escapeHTML(m.description)}</small></span>
        <span class="sc-goal-input"><input type="number" min="0" ${m.unit === "percent" ? 'max="100"' : m.unit === "rating" ? 'max="5"' : ""} step="${["money", "rating", "number", "percent"].includes(m.unit) ? "0.1" : "1"}" inputmode="decimal" value="${goal ? Number(goal.target) : ""}" placeholder="Kein Ziel" aria-label="Ziel für ${escapeHTML(m.title)}">${suffix ? `<em>${escapeHTML(suffix)}</em>` : ""}</span>
        <select aria-label="Zeitraum für ${escapeHTML(m.title)}" ${isSum ? "" : "hidden"}>${Object.entries(SC_GOAL_PERIODS).map(([v, l]) => `<option value="${v}" ${(goal?.period || "week") === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
    }).join("")}` : "";
  }).join("");
  openModal({
    eyebrow: "Statistiken", title: "Ziele festlegen",
    body: `<p class="field-hint">Ziele gelten für das ganze Restaurant. Summen wie Umsatz werden für den gewählten Zeitraum anteilig nach Tagen verglichen, Quoten und Durchschnitte direkt. Leeres Feld entfernt das Ziel.</p><div class="sc-goal-form">${rows}</div>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="sc-goals-save">Ziele speichern</button>`
  });
}
async function scSaveGoals() {
  const rows = [...document.querySelectorAll("[data-goal-metric]")];
  const changes = rows.map((row) => {
    const metric = scMetric(row.dataset.goalMetric);
    const raw = row.querySelector("input").value.trim().replace(",", ".");
    const target = raw === "" ? null : Number(raw);
    const period = ["sum", "distinct"].includes(metric.aggregation) ? row.querySelector("select").value : "day";
    const goal = scGoal(metric.key);
    const same = goal ? (target != null && Number(goal.target) === target && goal.period === period) : target == null;
    return { metric, target, period, same };
  }).filter((c) => !c.same);
  const invalid = changes.find((c) => c.target != null && (!Number.isFinite(c.target) || c.target < 0 || (c.metric.unit === "percent" && c.target > 100) || (c.metric.unit === "rating" && c.target > 5)));
  if (invalid) { toast("Ziel prüfen", `Der Wert für "${invalid.metric.title}" ist nicht zulässig.`, "error"); return; }
  try {
    for (const change of changes) {
      await rpc("stats_goal_set", { p_restaurant_id: app.workspace.restaurantId, p_metric: change.metric.key, p_period: change.period, p_target: change.target });
    }
    SC.reg = await rpc("stats_registry", { p_restaurant_id: app.workspace.restaurantId });
    closeModal();
    toast("Gespeichert", changes.length ? "Die Ziele sind aktualisiert." : "Es gab keine Änderungen.", "success");
    renderAnalytics();
  } catch (error) {
    toast("Nicht gespeichert", "Die Ziele konnten nicht gespeichert werden. Bitte versuche es erneut.", "error");
  }
}
function scOpenExportDialog() {
  openModal({
    eyebrow: "Statistiken", title: "Export und Berichte",
    body: `<div class="sc-export">
      <button type="button" class="sc-export-row" data-modal-action="sc-csv"><span class="ic">${bzIcon("download")}</span><span><b>CSV-Datei</b><small>Tageswerte der aktuellen Ansicht mit Vergleich, für Excel und Numbers</small></span></button>
      <button type="button" class="sc-export-row" data-modal-action="sc-pdf"><span class="ic">${bzIcon("printer")}</span><span><b>PDF der aktuellen Ansicht</b><small>Öffnet den Druckdialog, dort "Als PDF sichern" wählen</small></span></button>
      <h3>Berichte zum Drucken oder als PDF</h3>
      <div class="sc-export-grid">
        <button type="button" class="secondary" data-modal-action="sc-report" data-kind="lastweek">${bzIcon("report")}Wochenbericht letzte Woche</button>
        <button type="button" class="secondary" data-modal-action="sc-report" data-kind="week">${bzIcon("report")}Wochenbericht diese Woche</button>
        <button type="button" class="secondary" data-modal-action="sc-report" data-kind="lastmonth">${bzIcon("report")}Monatsbericht letzter Monat</button>
        <button type="button" class="secondary" data-modal-action="sc-report" data-kind="month">${bzIcon("report")}Monatsbericht dieser Monat</button>
      </div>
      <p class="field-hint">Diese Auswertungen ersetzen keinen Kassenexport. Den Export für Finanzamt und Steuerberatung findest du unter Berichte.</p></div>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Schließen</button>`
  });
}
function scCSVNumber(metric, value) {
  if (value == null || !Number.isFinite(value)) return "";
  const digits = metric.unit === "money" || ["percent", "number", "rating", "hours", "minutes"].includes(metric.unit) ? 2 : 0;
  return value.toFixed(digits).replace(".", ",");
}
async function scDownloadCSV() {
  const range = scRange();
  const cmpRange = SC.compare === "goal" ? null : scCompareRange(range);
  const tab = SC.tab;
  const filter = scFilterFor(tab);
  const metrics = tab === "overview" || tab === "funnel" ? SC.reg.metrics : SC.reg.metrics.filter((m) => m.category === tab);
  try {
    const cur = await scFetch("stats_series", { p_from: range.from, p_to: range.to, p_metrics: null, p_filter: filter });
    const cmp = cmpRange ? await scFetch("stats_series", { p_from: cmpRange.from, p_to: cmpRange.to, p_metrics: null, p_filter: filter }) : null;
    const data = { cur, cmp, ready: true };
    const withCmp = Boolean(cmpRange) || SC.compare === "goal";
    const unitLabel = (m) => ({ money: SC.reg.currency || "EUR", percent: "%", minutes: "min", hours: "h" }[m.unit]);
    const header = ["Datum", ...metrics.flatMap((m) => {
      const t = `${m.title}${unitLabel(m) ? ` (${unitLabel(m)})` : ""}`;
      return withCmp ? [t, `${t} ${scCompareLabel(cmpRange)}`] : [t];
    })];
    const series = metrics.map((m) => scPoints(m, range, cmpRange, data));
    const rows = [];
    for (let i = 0; i < range.days; i += 1) {
      rows.push([scDate(scAdd(range.from, i)), ...metrics.flatMap((m, mi) => withCmp ? [scCSVNumber(m, series[mi][i].v), scCSVNumber(m, series[mi][i].cv)] : [scCSVNumber(m, series[mi][i].v)])]);
    }
    rows.push(["Gesamt", ...metrics.flatMap((m) => { const t = scTotals(m, range, cmpRange, data); return withCmp ? [scCSVNumber(m, t.cur), scCSVNumber(m, t.cmp)] : [scCSVNumber(m, t.cur)]; })]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `haviko-statistik-${tab === "overview" ? "uebersicht" : tab}-${range.from}-bis-${range.to}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    closeModal();
  } catch (error) {
    toast("Export fehlgeschlagen", scErrorText(error), "error");
  }
}
function scPrint(mode) {
  document.body.classList.add(mode);
  const done = () => { document.body.classList.remove(mode); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  // Die Klasse wirkt nur im Druck; sie wird nach dem Drucken wieder entfernt
  setTimeout(() => window.print(), 60);
}

/* ---------- Wochen- und Monatsbericht ---------- */
async function scOpenReport(kind) {
  closeModal();
  const range = scRange(kind);
  const cmpRange = scCompareRange(range, "previous");
  const isWeek = kind === "week" || kind === "lastweek";
  const title = isWeek ? "Wochenbericht" : "Monatsbericht";
  let host = $("sc-report");
  if (!host) { host = document.createElement("div"); host.id = "sc-report"; document.body.appendChild(host); }
  host.innerHTML = `<div class="sc-report-bar sc-noprint"><b>${title}</b><span>Wird erstellt</span></div><div class="sc-report-page"><div class="sc-skel tall"></div></div>`;
  host.hidden = false;
  document.body.classList.add("sc-report-open");
  try {
    const dims = ["channel", "payment_method", "order_channel", "products", "reservation_source", "online_fulfillment", "site_referrer", "review_rating", "team_hours"].filter((k) => scDim(k));
    const hint = scHintRange();
    const [cur, cmp, , ...dimResults] = await Promise.all([
      scFetch("stats_series", { p_from: range.from, p_to: range.to, p_metrics: null, p_filter: {} }),
      scFetch("stats_series", { p_from: cmpRange.from, p_to: cmpRange.to, p_metrics: null, p_filter: {} }),
      scFetch("stats_series", { p_from: hint.from, p_to: hint.to, p_metrics: null, p_filter: {} }),
      ...dims.map((k) => scFetch("stats_breakdown", { p_from: range.from, p_to: range.to, p_dimension: k, p_filter: {} }))
    ]);
    const data = { cur, cmp, ready: true };
    const hints = scHints() || [];
    const rows = SC.reg.categories.map((c) => {
      const metrics = SC.reg.metrics.filter((m) => m.category === c.key);
      if (!metrics.length) return "";
      return `<tr class="cat"><th colspan="5">${escapeHTML(c.title)}</th></tr>${metrics.map((m) => {
        const t = scTotals(m, range, cmpRange, data, "previous");
        const delta = scDelta(m, t.cur, t.cmp, "");
        const target = scGoalTarget(m, range);
        const reached = target != null && t.cur != null ? Math.round(t.cur / (target || 1) * 100) : null;
        return `<tr><td>${escapeHTML(m.title)}</td><td class="num">${escapeHTML(scFmt(m, t.cur))}</td><td class="num">${escapeHTML(scFmt(m, t.cmp))}</td>
          <td class="num ${delta.tone}">${escapeHTML(delta.text || "–")}</td><td class="num">${target != null ? `${escapeHTML(scFmt(m, target))}${reached != null && target ? ` (${scNumber(reached)} %)` : ""}` : "–"}</td></tr>`;
      }).join("")}`;
    }).join("");
    const chartPart = (metric, type) => metric ? `<div class="sc-report-chart"><h3>${escapeHTML(metric.title)} je Tag</h3>
      ${scTimeChart(`rep-${metric.key}`, metric, scPoints(metric, range, cmpRange, data, "previous"), { type, height: 200, width: 860, compareLabel: `${cmpRange.label} ${scSpan(cmpRange)}`, legendLabel: scSpan(range) })}</div>` : "";
    const mainMetric = scMetric("revenue") || scMetric("reservations") || SC.reg.metrics[0];
    const second = [scMetric("orders"), scMetric("payments"), scMetric("reservations")].find((m) => m && m !== mainMetric);
    const dimTables = dims.map((k, i) => {
      const dim = scDim(k);
      const res = dimResults[i];
      const items = (res?.items || []).slice(0, k === "products" ? 10 : 8);
      if (!items.length) return "";
      const total = Number(res.total || 0);
      return `<div class="sc-report-dim"><h3>${escapeHTML(dim.title)}</h3><table><tbody>${items.map((item) => `<tr><td>${escapeHTML(item.k)}</td>
        <td class="num">${escapeHTML(scFmtUnit(dim.unit, Number(item.v)))}</td><td class="num">${total ? `${scNumber(Math.max(0, Number(item.v)) / total * 100)} %` : ""}</td></tr>`).join("")}</tbody></table></div>`;
    }).join("");
    const name = app.workspace?.restaurantName || "Restaurant";
    const created = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short", timeZone: SC.reg.timezone }).format(new Date());
    host.innerHTML = `<div class="sc-report-bar sc-noprint"><b>${title}</b>
        <button type="button" class="primary" data-sc-report="print">${bzIcon("printer")}<span>Drucken oder als PDF sichern</span></button>
        <button type="button" class="secondary" data-sc-report="close">${bzIcon("close")}<span>Schließen</span></button></div>
      <article class="sc-report-page">
        <header class="sc-report-head"><div><p>${escapeHTML(name)}</p><h1>${title} ${escapeHTML(scSpan(range))}</h1>
          <span>Vergleich: ${escapeHTML(cmpRange.label)} ${escapeHTML(scSpan(cmpRange))} · Zeitzone ${escapeHTML(SC.reg.timezone)} · erstellt am ${escapeHTML(created)}</span></div>
          <img src="/assets/haviko-app-icon.png" alt="" width="44" height="44"></header>
        ${hints.length ? `<section><h2>Hinweise</h2><ul class="sc-report-hints">${hints.map((h) => `<li class="${h.tone}"><b>${escapeHTML(h.title)}</b> ${escapeHTML(h.text)}</li>`).join("")}</ul>
          <p class="sc-report-small">Hinweise beziehen sich auf die letzten 7 Tage und auf laufende Ziele, Stand ${escapeHTML(created)}.</p></section>` : ""}
        <section><h2>Kennzahlen</h2><table class="sc-report-table"><thead><tr><th>Kennzahl</th><th class="num">Zeitraum</th><th class="num">${escapeHTML(cmpRange.label)}</th><th class="num">Veränderung</th><th class="num">Ziel</th></tr></thead><tbody>${rows}</tbody></table></section>
        <section class="sc-report-charts">${chartPart(mainMetric, "line")}${chartPart(second, "bar")}</section>
        ${dimTables ? `<section><h2>Aufschlüsselungen</h2><div class="sc-report-dims">${dimTables}</div></section>` : ""}
        <footer class="sc-report-foot">Erstellt mit haviko. Business. Werte aus Kasse, Reservierungen, Direktbestellungen und haviko.-Websites, Tage in der Zeitzone ${escapeHTML(SC.reg.timezone)}. Diese Auswertung ersetzt keinen Kassenexport.</footer>
      </article>`;
    // Der Bericht ist eine Druckansicht: keine Trefferflächen für Tooltips
    host.querySelectorAll(".sc-hit, .sc-guide, .sc-detail").forEach((node) => node.remove());
    host.scrollTop = 0;
  } catch (error) {
    host.innerHTML = `<div class="sc-report-bar sc-noprint"><b>${title}</b><button type="button" class="secondary" data-sc-report="close">${bzIcon("close")}<span>Schließen</span></button></div>
      <div class="sc-report-page">${emptyHTML("Bericht nicht erstellt", scErrorText(error))}</div>`;
  }
}
function scCloseReport() {
  const host = $("sc-report");
  if (host) { host.hidden = true; host.innerHTML = ""; }
  document.body.classList.remove("sc-report-open");
}

/* ---------- Ereignisse ---------- */
function scOnClick(event) {
  if (app.route !== "analytics" || SC.unavailable) return;
  const hit = event.target.closest("[data-sc-chart][data-i]");
  if (hit) { scShowDetail(hit.dataset.scChart, Number(hit.dataset.i)); return; }
  const el = event.target.closest("[data-sc]");
  if (!el) return;
  const action = el.dataset.sc;
  if (action === "retry") { scClearCache(false); SC.regError = null; renderAnalytics(); }
  if (action === "tab") { SC.tab = el.dataset.tab; SC.detail = {}; scRemember(); renderAnalytics(); }
  if (action === "metric") { SC.metric[SC.tab] = el.dataset.metric; SC.detail = {}; renderAnalytics(); }
  if (action === "metric-tab") {
    const metric = scMetric(el.dataset.metric);
    if (!metric || SC.editing) return;
    SC.tab = metric.category; SC.metric[metric.category] = metric.key; SC.detail = {}; scRemember(); renderAnalytics();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (action === "chart") { SC.chart[el.dataset.metric] = el.dataset.type; SC.detail = {}; renderAnalytics(); }
  if (action === "dimview") { SC.dimView[el.dataset.dim] = el.dataset.mode; SC.detail = {}; renderAnalytics(); }
  if (action === "detail-close") { const box = el.closest(".sc-detail"); if (box) box.hidden = true; SC.detail = {}; document.querySelectorAll(".sc .sel").forEach((n) => n.classList.remove("sel")); }
  if (action === "day") { SC.period = "custom"; SC.from = el.dataset.d; SC.to = el.dataset.d; SC.detail = {}; scRemember(); renderAnalytics(); }
  if (action === "goals") scOpenGoalsDialog();
  if (action === "export") scOpenExportDialog();
  if (action === "dash-edit") scStartEditing(scCurrentDashboard(), false);
  if (action === "dash-copy") scStartEditing(scCurrentDashboard(), true);
  if (action === "dash-new") { SC.editing = { id: null, name: "Neues Dashboard", scope: "personal", cards: [{ type: "hints", size: "l" }] }; renderAnalytics(); }
  if (action === "dash-cancel") { SC.editing = null; renderAnalytics(); }
  if (action === "dash-save") scOpenSaveDialog();
  if (action === "dash-delete") {
    openModal({ eyebrow: "Dashboard", title: "Dashboard löschen?", body: `<p>"${escapeHTML(SC.editing?.name || "")}" wird gelöscht. Das lässt sich nicht rückgängig machen.</p>`,
      footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary danger" type="button" data-modal-action="sc-dash-delete-confirm">Löschen</button>` });
  }
  if (action === "card-add") scOpenCardDialog();
  if (SC.editing && ["card-move", "card-size", "card-remove"].includes(action)) {
    const cards = SC.editing.cards;
    const i = Number(el.dataset.i);
    if (action === "card-move") {
      const j = i + Number(el.dataset.dir);
      if (j >= 0 && j < cards.length) [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    if (action === "card-size") cards[i].size = el.dataset.size;
    if (action === "card-remove") cards.splice(i, 1);
    renderAnalytics();
  }
}
function scOnChange(event) {
  if (app.route !== "analytics" || SC.unavailable) return;
  const el = event.target;
  const input = el.dataset?.scInput;
  const filterKey = el.dataset?.scFilter;
  if (!input && !filterKey) return;
  if (filterKey) SC.filters[filterKey] = el.value || undefined;
  if (input === "period") {
    SC.period = el.value;
    if (SC.period === "custom" && !SC.from) { const r = scRange("7"); SC.from = r.from; SC.to = r.to; }
  }
  if (input === "from" || input === "to") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(el.value)) return;
    SC[input] = el.value;
    if (SC.from && SC.to && scDays(SC.from <= SC.to ? SC.from : SC.to, SC.from <= SC.to ? SC.to : SC.from) > SC_MAX_DAYS) {
      toast("Zeitraum gekürzt", `Es werden höchstens ${SC_MAX_DAYS} Tage ausgewertet.`, "error");
    }
  }
  if (input === "compare") SC.compare = el.value;
  if (input === "tab") SC.tab = el.value;
  if (input === "dash") { SC.dashId = el.value || null; }
  SC.detail = {};
  scRemember();
  renderAnalytics();
}
// Tooltip beim Überfahren (Maus); Antippen öffnet das Detail
function scTip() {
  let tip = $("sc-tip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = "sc-tip";
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    document.body.appendChild(tip);
  }
  return tip;
}
function scHideHover() {
  const tip = $("sc-tip");
  if (tip) tip.hidden = true;
  document.querySelectorAll("#view .sc-guide").forEach((g) => { g.style.display = "none"; });
}
function scHover(event) {
  if (app.route !== "analytics") return;
  const el = event.target.closest?.("[data-sc-chart][aria-label]");
  if (!el) { scHideHover(); return; }
  const svg = el.closest("svg");
  document.querySelectorAll("#view .sc-guide").forEach((g) => { if (g.closest("svg") !== svg) g.style.display = "none"; });
  const rect = el.getBoundingClientRect();
  let top = rect.top;
  if (el.classList.contains("sc-hit") && svg) {
    const guide = svg.querySelector(".sc-guide");
    const cx = Number(el.getAttribute("x")) + Number(el.getAttribute("width")) / 2;
    if (guide) { guide.setAttribute("x1", cx); guide.setAttribute("x2", cx); guide.style.display = ""; }
    top = Math.max(svg.getBoundingClientRect().top + 8, (event.clientY || rect.top) - 14);
  }
  const tip = scTip();
  tip.textContent = el.getAttribute("aria-label") || "";
  tip.hidden = false;
  const half = tip.offsetWidth / 2;
  tip.style.left = `${Math.min(window.innerWidth - half - 8, Math.max(half + 8, rect.left + rect.width / 2))}px`;
  tip.style.top = `${Math.max(tip.offsetHeight + 8, top - 6)}px`;
}
let scDragIndex = null;
$("view").addEventListener("click", scOnClick);
$("view").addEventListener("change", scOnChange);
$("view").addEventListener("mouseover", scHover);
$("view").addEventListener("mouseleave", scHideHover);
window.addEventListener("scroll", scHideHover, { passive: true });
$("view").addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches?.(".sc-hit")) { event.preventDefault(); scOnClick(event); }
});
$("view").addEventListener("dragstart", (event) => {
  const card = event.target.closest?.("[data-sc-drag]");
  if (!card || !SC.editing) return;
  scDragIndex = Number(card.dataset.scDrag);
  card.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  try { event.dataTransfer.setData("text/plain", String(scDragIndex)); } catch (_) {}
});
$("view").addEventListener("dragover", (event) => {
  if (scDragIndex == null || !event.target.closest?.("[data-sc-drag]")) return;
  event.preventDefault();
  document.querySelectorAll(".sc-card.drop").forEach((n) => n.classList.remove("drop"));
  event.target.closest("[data-sc-drag]").classList.add("drop");
});
$("view").addEventListener("drop", (event) => {
  const target = event.target.closest?.("[data-sc-drag]");
  if (scDragIndex == null || !target || !SC.editing) return;
  event.preventDefault();
  const to = Number(target.dataset.scDrag);
  const [card] = SC.editing.cards.splice(scDragIndex, 1);
  SC.editing.cards.splice(to, 0, card);
  scDragIndex = null;
  renderAnalytics();
});
$("view").addEventListener("dragend", () => { scDragIndex = null; document.querySelectorAll(".sc-card.dragging, .sc-card.drop").forEach((n) => n.classList.remove("dragging", "drop")); });
$("modal-shell").addEventListener("click", (event) => {
  const target = event.target.closest("[data-modal-action]");
  const action = target?.dataset.modalAction;
  if (!action?.startsWith("sc-")) return;
  if (action === "sc-goals-save") scSaveGoals();
  if (action === "sc-csv") scDownloadCSV();
  if (action === "sc-pdf") { closeModal(); scPrint("sc-print-view"); }
  if (action === "sc-report") scOpenReport(target.dataset.kind);
  if (action === "sc-dash-confirm") {
    const name = $("sc-dash-name")?.value.trim();
    if (!name) { toast("Name fehlt", "Bitte gib dem Dashboard einen Namen.", "error"); return; }
    const scope = document.querySelector('input[name="sc-scope"]:checked')?.value || "personal";
    scSaveDashboard(name, scope);
  }
  if (action === "sc-card-confirm") {
    const type = $("sc-card-type").value;
    const card = { type, size: $("sc-card-size").value };
    if (["kpi", "line", "bar"].includes(type)) card.metric = $("sc-card-metric").value;
    if (type === "heatmap") card.metric = $("sc-card-heat").value;
    if (["donut", "stacked"].includes(type)) card.dimension = $("sc-card-dim").value;
    if (SC.editing && SC.editing.cards.length < 24) SC.editing.cards.push(card);
    else if (SC.editing) toast("Zu viele Karten", "Ein Dashboard hat höchstens 24 Karten.", "error");
    closeModal();
    renderAnalytics();
  }
  if (action === "sc-dash-delete-confirm") {
    const id = SC.editing?.id;
    if (!id) return;
    rpc("stats_dashboard_delete", { p_restaurant_id: app.workspace.restaurantId, p_id: id })
      .then(() => { SC.editing = null; SC.dashId = null; SC.dashboards = null; scRemember(); closeModal(); toast("Gelöscht", "Das Dashboard wurde gelöscht.", "success"); renderAnalytics(); })
      .catch(() => toast("Nicht gelöscht", "Bitte versuche es erneut.", "error"));
  }
});
document.addEventListener("click", (event) => {
  const action = event.target.closest?.("[data-sc-report]")?.dataset.scReport;
  if (action === "print") window.print();
  if (action === "close") scCloseReport();
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && document.body.classList.contains("sc-report-open")) scCloseReport(); });
$("refresh-button")?.addEventListener("click", () => {
  if (!app.workspace) return;
  scClearCache(true); SC.dashboards = null; SC.regError = null; SC.unavailable = false;
  scLoadRegistry();
});
let scResizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(scResizeTimer);
  scResizeTimer = setTimeout(() => { if (app.route === "analytics" && SC.reg && !SC.unavailable) renderAnalytics(); }, 200);
});

function reviewAverage() {
  const reviews = app.reviews.length ? app.reviews : app.data.guestReviews;
  if (!reviews.length) return "–";
  return `${(reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1)} / 5`;
}

async function renderReviews() {
  $("view").innerHTML = emptyHTML("Bewertungen werden geladen", "Einen Moment bitte.");
  try {
    app.reviews = await rpc("list_guest_reviews", {
      p_restaurant_id: app.workspace.restaurantId
    }) || [];
  } catch {
    app.reviews = app.data.guestReviews || [];
  }
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const recentReviews = app.reviews.filter((review) => dateFromSwift(review.created_at || review.createdAt) >= cutoff);
  const rollingAverage = recentReviews.length
    ? (recentReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / recentReviews.length).toFixed(1)
    : null;
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Gästebewertungen</h2><p>${reviewAverage()} aus ${app.reviews.length} Rückmeldungen.${rollingAverage ? ` · Letzte 30 Tage: ${rollingAverage} / 5` : ""}</p></div></div>
    <section class="section"><div class="section-body">
      ${app.reviews.length ? `<div class="activity-list">${app.reviews.map((review) => `
        <article class="activity-row no-icon">
          <div class="activity-copy"><strong>${escapeHTML(review.guest_name || review.guestName)} · ${Math.max(1, Math.min(5, Number(review.rating)))} von 5</strong><span>${escapeHTML(review.comment || "Keine schriftliche Rückmeldung")}${review.contact_requested || review.contactRequested ? " · Kontakt gewünscht" : ""}</span></div>
          <time>${formatDate(review.created_at || review.createdAt, { dateStyle: "medium" })}</time>
        </article>`).join("")}</div>` : emptyHTML("Noch keine Bewertungen", "Nach abgeschlossenen Besuchen können Gäste eine verifizierte Rückmeldung senden.")}
    </div></section>
  `;
}

function cashDayReport(session) {
  const opened = dateFromSwift(session.openedAt);
  const closed = session.closedAt ? dateFromSwift(session.closedAt) : new Date();
  const inWindow = (record) => {
    const at = dateFromSwift(record.createdAt);
    return at && at >= opened && at <= closed;
  };
  const payments = app.data.paymentRecords.filter(inWindow);
  const methodKind = (id) => app.data.paymentMethods.find((method) => method.id === id)?.kind;
  const sumBy = (kind) => payments
    .filter((payment) => methodKind(payment.methodID) === kind)
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const revenue = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const movements = cashMovementsForSession(session).filter((movement) => {
    const at = dateFromSwift(movement.createdAt);
    return at && at >= opened && at <= closed;
  });
  const netMovements = movements.reduce((sum, movement) => {
    const amount = Number(movement.amount || 0);
    return sum + (movement.kind === "deposit" ? amount : -amount);
  }, 0);
  const receiptCount = app.data.fiscalReceipts.filter(inWindow).length;
  const guestCount = app.data.reservations
    .filter((reservation) =>
      sameDay(reservation.time, localDateInput(opened)) &&
      !["Storniert", "Nicht erschienen"].includes(reservation.status))
    .reduce((sum, reservation) => sum + Number(reservation.guests || 0), 0);
  const team = app.data.shiftRecords
    .filter((record) => dateFromSwift(record.start) < closed && dateFromSwift(record.end) > opened)
    .map((record) => {
      const name = app.data.team.find((member) => member.id === record.memberID)?.name || "Mitarbeiter";
      const memberRevenue = payments
        .filter((payment) => payment.createdBy === name)
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      return { name, revenue: memberRevenue, workedSeconds: workedSeconds(record) };
    });
  return {
    revenue,
    cashRevenue: sumBy("Bar"),
    cardRevenue: sumBy("Karte"),
    voucherRevenue: sumBy("Gutschein"),
    movements,
    netMovements,
    receiptCount,
    guestCount,
    team
  };
}

function fiscalReceiptNumberGaps() {
  const sequences = (app.data.fiscalReceipts || [])
    .map((receipt) => {
      const parts = String(receipt.invoiceNumber || "").split("-");
      if (parts.length !== 3 || Number.isNaN(Number(parts[2]))) return null;
      return { group: `${parts[0]}-${parts[1]}`, number: Number(parts[2]) };
    })
    .filter(Boolean);
  const groups = {};
  sequences.forEach(({ group, number }) => {
    if (!groups[group]) groups[group] = new Set();
    groups[group].add(number);
  });
  const gaps = [];
  Object.entries(groups).forEach(([group, numbers]) => {
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    for (let n = min; n <= max; n += 1) {
      if (!numbers.has(n)) gaps.push(`${group}-${String(n).padStart(6, "0")}`);
    }
  });
  return gaps;
}

const fiscalStateTitles = {
  notConfigured: "Nicht eingerichtet",
  testMode: "Testmodus",
  ready: "Bereit",
  error: "Fehler",
  offline: "Offline"
};

function fiscalizationBadge(state) {
  const type = state === "ready" ? "green" : state === "testMode" ? "blue" : state === "error" ? "red" : "";
  return `<span class="badge ${type}">${escapeHTML(fiscalStateTitles[state] || state || "–")}</span>`;
}

function renderReports() {
  const sessions = [...app.data.cashDaySessions]
    .filter((session) => session.status === "closed")
    .sort((a, b) => dateFromSwift(b.closedAt) - dateFromSwift(a.closedAt));
  const shiftRecords = [...app.data.shiftRecords].sort(
    (a, b) => dateFromSwift(b.start) - dateFromSwift(a.start)
  );
  const receipts = [...app.data.fiscalReceipts].sort(
    (a, b) => dateFromSwift(b.createdAt) - dateFromSwift(a.createdAt)
  );
  const receiptGaps = fiscalReceiptNumberGaps();
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Berichte</h2><p>Tagesabschlüsse und Schichtauswertungen.</p></div></div>
    ${receiptGaps.length ? `<div class="compact-row no-icon" style="background:var(--orange-soft, #fff0e8);border-radius:var(--radius, 8px);padding:12px 14px;margin-bottom:16px;"><div class="activity-copy"><strong>Lücke in der Belegnummerierung</strong><span>${escapeHTML(receiptGaps.join(", "))} · kann bedeuten, dass ein Beleg beim Speichern fehlgeschlagen ist.</span></div></div>` : ""}
    <section class="section table-section">
      <header class="section-header"><h2>Belege</h2><span class="badge">${receipts.length}</span></header>
      ${receipts.length ? `<table class="data-table">
        <thead><tr><th>Rechnungsnummer</th><th>Datum</th><th>Betrag</th><th>Zahlungsart</th><th>TSE-Status</th><th></th></tr></thead>
        <tbody>${receipts.slice(0, 60).map((receipt) => `
          <tr>
            <td><strong>${escapeHTML(receipt.invoiceNumber || "–")}</strong></td>
            <td>${formatDate(receipt.createdAt, { dateStyle: "medium", timeStyle: "short" })}</td>
            <td>${formatCurrency(receipt.grossAmount)}</td>
            <td>${escapeHTML(receipt.paymentMethodName || "–")}</td>
            <td>${fiscalizationBadge(receipt.fiscalizationState)}</td>
            <td><button class="row-button" type="button" data-receipt-id="${escapeHTML(receipt.id)}">Details</button></td>
          </tr>`).join("")}</tbody>
      </table>` : emptyHTML("Noch keine Belege", "Nach der ersten Zahlung erscheint hier der Beleg.")}
    </section>
    <section class="section table-section">
      <header class="section-header"><h2>Tagesberichte</h2><span class="badge">${sessions.length}</span></header>
      ${sessions.length ? `<table class="data-table">
        <thead><tr><th>Datum</th><th>Geschlossen von</th><th>Umsatz</th><th>Differenz</th><th></th></tr></thead>
        <tbody>${sessions.slice(0, 60).map((session) => {
          const report = cashDayReport(session);
          const difference = Number(session.actualCash || 0) - Number(session.expectedCash || 0);
          return `
          <tr>
            <td>${formatDate(session.businessDate, { dateStyle: "medium" })}</td>
            <td>${escapeHTML(session.closedBy || "–")}</td>
            <td>${formatCurrency(report.revenue)}</td>
            <td>${formatCurrency(difference)}</td>
            <td><button class="row-button" type="button" data-cash-day-id="${escapeHTML(session.id)}">Bericht</button></td>
          </tr>`;
        }).join("")}</tbody>
      </table>` : emptyHTML("Noch keine Tagesberichte", "Nach dem ersten abgeschlossenen Betriebstag erscheint hier der Bericht.")}
    </section>
    <section class="section table-section">
      <header class="section-header"><h2>Schichtberichte</h2><span class="badge">${shiftRecords.length}</span></header>
      ${shiftRecords.length ? `<table class="data-table">
        <thead><tr><th>Mitarbeiter</th><th>Datum</th><th>Arbeitszeit</th><th>Umsatz</th><th></th></tr></thead>
        <tbody>${shiftRecords.slice(0, 60).map((record) => {
          const name = app.data.team.find((member) => member.id === record.memberID)?.name || "Mitarbeiter";
          const revenue = app.data.paymentRecords
            .filter((payment) => {
              const at = dateFromSwift(payment.createdAt);
              return payment.createdBy === name && at >= dateFromSwift(record.start) && at <= dateFromSwift(record.end);
            })
            .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
          return `
          <tr>
            <td><strong>${escapeHTML(name)}</strong></td>
            <td>${formatDate(record.start, { dateStyle: "medium" })}</td>
            <td>${durationText(workedSeconds(record))}</td>
            <td>${formatCurrency(revenue)}</td>
            <td><button class="row-button" type="button" data-shift-report-id="${escapeHTML(record.id)}">Bericht</button></td>
          </tr>`;
        }).join("")}</tbody>
      </table>` : emptyHTML("Noch keine Schichtberichte", "Nach dem Ausstempeln erscheint die Auswertung hier.")}
    </section>
  `;
}

function openCashDayReport(sessionID) {
  const session = app.data.cashDaySessions.find((item) => item.id === sessionID);
  if (!session) return;
  const report = cashDayReport(session);
  const difference = Number(session.actualCash || 0) - Number(session.expectedCash || 0);
  openModal({
    eyebrow: "Tagesbericht",
    title: formatDate(session.businessDate, { dateStyle: "full" }),
    body: `
      <div class="detail-list">
        <div><span>Geöffnet</span><strong>${formatDate(session.openedAt)} · ${escapeHTML(session.openedBy || "–")}</strong></div>
        <div><span>Geschlossen</span><strong>${session.closedAt ? formatDate(session.closedAt) : "–"} · ${escapeHTML(session.closedBy || "–")}</strong></div>
        <div><span>Startbestand</span><strong>${formatCurrency(session.openingFloat)}</strong></div>
        <div><span>Umsatz gesamt</span><strong>${formatCurrency(report.revenue)}</strong></div>
        <div><span>Bar</span><strong>${formatCurrency(report.cashRevenue)}</strong></div>
        <div><span>Karte</span><strong>${formatCurrency(report.cardRevenue)}</strong></div>
        <div><span>Gutschein</span><strong>${formatCurrency(report.voucherRevenue)}</strong></div>
        <div><span>Kassenbewegungen</span><strong>${formatCurrency(report.netMovements)}</strong></div>
        <div><span>Sollbestand</span><strong>${formatCurrency(session.expectedCash)}</strong></div>
        <div><span>Istbestand</span><strong>${formatCurrency(session.actualCash)}</strong></div>
        <div><span>Differenz</span><strong>${formatCurrency(difference)}</strong></div>
        <div><span>Belege</span><strong>${report.receiptCount}</strong></div>
        <div><span>Gäste</span><strong>${report.guestCount}</strong></div>
      </div>
      ${report.movements.length ? `<div class="activity-list">${report.movements.map((movement) => `
        <article class="activity-row no-icon"><div class="activity-copy"><strong>${escapeHTML(movementTitle(movement.kind))}</strong><span>${formatDate(movement.createdAt)}${movement.note ? ` · ${escapeHTML(movement.note)}` : ""}</span></div><strong>${movement.kind === "deposit" ? "+" : "-"}${formatCurrency(movement.amount)}</strong></article>`).join("")}</div>` : ""}
      ${report.team.length ? `<div class="activity-list">${report.team.map((member) => `
        <article class="activity-row no-icon"><div class="activity-copy"><strong>${escapeHTML(member.name)}</strong><span>${durationText(member.workedSeconds)}</span></div><strong>${formatCurrency(member.revenue)}</strong></article>`).join("")}</div>` : ""}
      ${session.closingNote ? `<p class="modal-note">${escapeHTML(session.closingNote)}</p>` : ""}
    `,
    footer: `<button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
}

function openShiftReport(recordID) {
  const record = app.data.shiftRecords.find((item) => item.id === recordID);
  if (!record) return;
  const name = app.data.team.find((member) => member.id === record.memberID)?.name || "Mitarbeiter";
  const payments = app.data.paymentRecords.filter((payment) => {
    const at = dateFromSwift(payment.createdAt);
    return payment.createdBy === name && at >= dateFromSwift(record.start) && at <= dateFromSwift(record.end);
  });
  const revenue = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  openModal({
    eyebrow: "Schichtbericht",
    title: name,
    body: `
      <div class="detail-list">
        <div><span>Beginn</span><strong>${formatDate(record.start)}</strong></div>
        <div><span>Ende</span><strong>${formatDate(record.end)}</strong></div>
        <div><span>Pause</span><strong>${durationText(record.breakDuration || 0)}</strong></div>
        <div><span>Arbeitszeit</span><strong>${durationText(workedSeconds(record))}</strong></div>
        <div><span>Zahlungen</span><strong>${payments.length}</strong></div>
        <div><span>Umsatz</span><strong>${formatCurrency(revenue)}</strong></div>
      </div>
    `,
    footer: `<button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
}

function openReceiptDetail(receiptID) {
  const receipt = app.data.fiscalReceipts.find((item) => item.id === receiptID);
  if (!receipt) return;
  const items = Array.isArray(receipt.items) ? receipt.items : [];
  const qrCodeData = receipt.qrCodeData || receipt.tseProcessData || "";
  openModal({
    eyebrow: "Beleg",
    title: receipt.invoiceNumber || "Beleg",
    body: `
      <div class="detail-list">
        <div><span>Datum</span><strong>${formatDate(receipt.createdAt, { dateStyle: "medium", timeStyle: "short" })}</strong></div>
        <div><span>Betrag</span><strong>${formatCurrency(receipt.grossAmount)}</strong></div>
        <div><span>Zahlungsart</span><strong>${escapeHTML(receipt.paymentMethodName || "–")}</strong></div>
        <div><span>Quelle</span><strong>${escapeHTML(receipt.sourceName || "–")}</strong></div>
        <div><span>Status</span><strong>${fiscalizationBadge(receipt.fiscalizationState)}</strong></div>
      </div>
      ${items.length ? `<div class="activity-list">${items.map((item) => `
        <article class="activity-row no-icon"><div class="activity-copy"><strong>${item.quantity}× ${escapeHTML(item.name)}</strong><span>${Number(item.taxRate || 0)}% MwSt.</span></div><strong>${formatCurrency(Number(item.unitPrice || 0) * Number(item.quantity || 0))}</strong></article>`).join("")}</div>` : ""}
      <h3 class="modal-subheading">TSE</h3>
      <div class="detail-list">
        <div><span>Kassen-Ser.-Nr.</span><strong>${escapeHTML(receipt.cashRegisterSerialNumber || "–")}</strong></div>
        <div><span>TSE-Ser.-Nr.</span><strong>${escapeHTML(receipt.tseSerialNumber || "–")}</strong></div>
        <div><span>Transaktion Nr.</span><strong>${receipt.tseTransactionNumber ?? "–"}</strong></div>
        <div><span>Signaturzähler</span><strong>${receipt.tseSignatureCounter ?? "–"}</strong></div>
        <div><span>Signatur</span><strong style="word-break:break-all;">${escapeHTML(receipt.tseSignature || "–")}</strong></div>
        <div><span>QR-/Prozessdaten</span><strong style="word-break:break-all;">${escapeHTML(qrCodeData || "–")}</strong></div>
      </div>
    `,
    footer: `<button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
}

const INBOX_CATEGORY_COLOR = { Haviko: "#0a5a49", Reservierungen: "#0a8f70", Konto: "#7a55b3", Team: "#ef7b45" };

function renderInbox() {
  const notifications = [...app.data.inboxNotifications].sort(
    (a, b) => dateFromSwift(b.createdAt) - dateFromSwift(a.createdAt)
  );
  $("view").innerHTML = `
    <div class="page-tools">
      <div><h2>Postfach</h2><p>Mitteilungen aus App und Betrieb.</p></div>
    </div>
    ${notifications.length ? `<section class="section">
      <div class="activity-list">
        ${notifications.map((notification) => {
          const color = notification.iconColorHex ? `#${String(notification.iconColorHex).replace("#", "")}` : (INBOX_CATEGORY_COLOR[notification.category] || "#68746f");
          const recipient = notification.recipientMemberID
            ? app.data.team.find((member) => member.id === notification.recipientMemberID)?.name || "Ein Teammitglied"
            : "Für alle";
          return `
            <article class="activity-row">
              <span class="activity-icon" style="background:color-mix(in srgb, ${color} 16%, white);color:${color}">${bzIcon(notification.isProblem ? "alert" : "mail")}</span>
              <div class="activity-copy">
                <strong>${escapeHTML(notification.title || "Mitteilung")}</strong>
                <span>${escapeHTML(notification.message || "")}</span>
                <span>${escapeHTML(!notification.category || notification.category === "Haviko" ? "haviko." : notification.category)} · ${escapeHTML(recipient)}</span>
              </div>
              <span class="muted">${formatDate(notification.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
            </article>`;
        }).join("")}
      </div>
    </section>` : emptyHTML("Noch keine Mitteilungen", "Hier erscheinen dieselben Mitteilungen wie im Postfach der App.")}
  `;
}

function renderStations() {
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Stationen & Ausgabe</h2><p>Lege fest, ob Aufträge digital, gedruckt oder über beide Wege ausgegeben werden.</p></div><button class="primary" type="button" data-action="add-station">Station hinzufügen</button></div>
    <section class="section">
      <header class="section-header"><div><h2>Auftragsausgabe</h2><p>Diese Einstellung gilt für Küche, Bar, Getränke und weitere Stationen.</p></div></header>
      <div class="section-body setting-choice">
        <div>
          <select id="kitchen-operating-mode" aria-label="Ausgabeart">
          <option value="digitalKitchen" ${app.data.kitchenOperatingMode === "digitalKitchen" ? "selected" : ""}>Nur digitale Stationen</option>
          <option value="printedKitchen" ${app.data.kitchenOperatingMode === "printedKitchen" ? "selected" : ""}>Nur Bondruck</option>
          <option value="hybrid" ${app.data.kitchenOperatingMode === "hybrid" ? "selected" : ""}>Kombiniert</option>
          </select>
          <p>Digitale Stationen zeigen Aufträge auf einem Display. Beim Bondruck werden sie an einen zugewiesenen Drucker übergeben.</p>
        </div>
        <button class="secondary" type="button" data-action="save-operating-mode">Übernehmen</button>
      </div>
    </section>
    <section class="section table-section">
      ${app.data.stations.length ? `<table class="data-table"><thead><tr><th>Name</th><th>Ausgabeweg</th><th>Warnzeit</th><th>Status</th><th></th></tr></thead><tbody>
        ${app.data.stations.map((station) => `<tr class="${station.isActive === false ? "is-disabled" : ""}"><td><strong>${escapeHTML(station.name)}</strong></td><td>${station.defaultMode === "digital" ? "Digitales Stationsdisplay" : "Bondruck"}</td><td>${Number(station.warningMinutes || 12)} Min.</td><td>${station.isActive ? `<span class="badge green">Aktiv</span>` : `<span class="badge red">Deaktiviert</span>`}</td><td><div class="row-actions"><button class="row-button" type="button" data-station-id="${escapeHTML(station.id)}">Bearbeiten</button></div></td></tr>`).join("")}
      </tbody></table>` : emptyHTML("Noch keine Station", "Lege Küche, Bar oder eine eigene Station an.")}
    </section>
  `;
}

async function saveKitchenOperatingMode() {
  const mode = $("kitchen-operating-mode")?.value;
  if (!mode) return;
  const incompatible = app.data.stations.some(
    (station) => station.isActive !== false && !operatingModeSupports(mode, station.defaultMode)
  );
  if (incompatible) {
    toast("Ausgabeart nicht geändert", "Deaktiviere oder ändere zuerst unpassende Stationen.", "error");
    return;
  }
  await savePatch({ kitchenOperatingMode: mode }, `${kitchenOperatingModeTitle(mode)} ist aktiv.`);
  renderStations();
}

const SETTINGS_TABS = [
  { id: "restaurant", title: "Restaurant" },
  { id: "betrieb", title: "Betrieb" },
  { id: "reservierung", title: "Online-Reservierung" },
  { id: "kundenbindung", title: "Kundenbindung" },
  { id: "kasse", title: "Kasse" },
  { id: "geraete", title: "Geräte & Drucker" },
  { id: "notifications", title: "Benachrichtigungen" },
  { id: "appearance", title: "Darstellung" },
  { id: "legal", title: "Rechtliches" },
  { id: "support", title: "Hilfe-Center" },
  { id: "about", title: "Über haviko." },
  { id: "systemStatus", title: "Systemstatus" }
];

const HAVIKO_PLUS_MONTHLY_PRICE = 0;

function accountCreatedDate() {
  const candidates = [
    app.workspace?.createdAt,
    app.data?.accountCreatedAt,
    app.data?.servoraPlusEntitlement?.grantedAt,
    app.data?.servoraPlusEntitlement?.validUntil
  ].map(dateFromSwift).filter((date) => date && !Number.isNaN(date.getTime()));
  return candidates.sort((a, b) => a - b)[0] || new Date();
}

function hasHavikoPlusAccess() {
  const entitlement = app.data?.servoraPlusEntitlement;
  if (!entitlement) return false;
  if (entitlement.plan !== "servoraPlus" || entitlement.isActive === false) return false;
  const validUntil = dateFromSwift(entitlement.validUntil);
  return !validUntil || validUntil > new Date();
}

function havikoPlusStatusTitle() {
  const entitlement = app.data?.servoraPlusEntitlement;
  if (hasHavikoPlusAccess()) {
    if (entitlement?.accessSource === "servoraPlusBetaAccess") return "haviko. Plus Testzugang aktiv";
    if (entitlement?.accessSource === "servoraPlusManualEntitlement") return "haviko. Plus freigeschaltet";
    return "haviko. Plus aktiv";
  }
  return "haviko. Plus nicht aktiviert";
}

function billingMonths() {
  const start = accountCreatedDate();
  const today = new Date();
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const end = new Date(today.getFullYear(), today.getMonth(), 1);
  const months = [];
  while (cursor <= end) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric" }).format(cursor);
    months.push({
      key,
      label,
      amount: hasHavikoPlusAccess() ? HAVIKO_PLUS_MONTHLY_PRICE : 0,
      status: hasHavikoPlusAccess() ? "haviko. Plus" : "Free"
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months.reverse();
}

function billingInvoiceNumber(month) {
  const code = String(app.workspace?.restaurantCode || app.data?.restaurantCode || "haviko.").replace(/[^A-Z0-9]/gi, "").toUpperCase();
  return `HAV-${code}-${month.key}`;
}

function billingInvoiceHTML(month) {
  const invoiceNumber = billingInvoiceNumber(month);
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${invoiceNumber}</title>
    <style>
      @page { size: A4; margin: 18mm; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #10231f; margin: 0; }
      header { display:flex; justify-content:space-between; border-bottom:2px solid #0b4f43; padding-bottom:18px; margin-bottom:28px; }
      h1 { margin:0; font-size:28px; } h2 { margin:0 0 8px; font-size:16px; }
      .muted { color:#66736f; } .box { border:1px solid #d9e1de; border-radius:8px; padding:14px; }
      table { width:100%; border-collapse:collapse; margin-top:24px; } th, td { padding:12px; border-bottom:1px solid #d9e1de; text-align:left; }
      th:last-child, td:last-child { text-align:right; } tfoot td { font-weight:800; font-size:17px; }
      footer { position:fixed; bottom:0; left:0; right:0; border-top:1px solid #d9e1de; padding-top:10px; font-size:11px; color:#66736f; }
    </style></head><body>
    <header><div><h1>haviko.</h1><div class="muted">Monatsabrechnung</div></div><div><strong>${invoiceNumber}</strong><br><span class="muted">${escapeHTML(month.label)}</span></div></header>
    <section class="box"><h2>Rechnung an</h2><strong>${escapeHTML(app.data.restaurantName || app.workspace?.restaurantName || "Restaurant")}</strong><br><span class="muted">Restaurantkennung ${escapeHTML(app.workspace?.restaurantCode || app.data.restaurantCode || "–")}</span></section>
    <table><thead><tr><th>Leistung</th><th>Zeitraum</th><th>Betrag</th></tr></thead><tbody>
      <tr><td>haviko. Plus ${month.status === "haviko. Plus" ? "Mitgliedschaft" : "Free / kein aktives haviko. Plus"}</td><td>${escapeHTML(month.label)}</td><td>${formatCurrency(month.amount)}</td></tr>
    </tbody><tfoot><tr><td colspan="2">Gesamt</td><td>${formatCurrency(month.amount)}</td></tr></tfoot></table>
    <p class="muted">Diese Rechnung wird aus dem gemeinsamen haviko. Konto- und haviko. Plus Status erzeugt.</p>
    <footer>haviko. · Monatsabrechnung · ${invoiceNumber}</footer></body></html>`;
}

function downloadBillingInvoice(monthKey) {
  const month = billingMonths().find((item) => item.key === monthKey);
  if (!month) return;
  // Ohne "noopener": damit gibt window.open null zurück und die Rechnung ließe sich nie öffnen.
  const win = window.open("", "_blank");
  if (!win) {
    toast("Popup blockiert", "Erlaube Popups, um die Rechnung als PDF zu speichern.", "error");
    return;
  }
  win.opener = null;
  win.document.write(billingInvoiceHTML(month));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}

function settingsRestaurantTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Restaurant</h2></header>
      <div class="section-body">
        <label class="field"><span>Name</span><input value="${escapeHTML(app.data.restaurantName)}" readonly aria-readonly="true"></label>
        <label class="field"><span>Restaurantkennung</span><input value="${escapeHTML(app.workspace.restaurantCode)}" readonly aria-readonly="true"></label>
      </div>
    </section>`;
}

function settingsBillingTab() {
  const months = billingMonths();
  const plusActive = hasHavikoPlusAccess();
  return `
    <section class="section">
      <header class="section-header"><h2>Abrechnung</h2><span class="badge ${plusActive ? "green" : ""}">${escapeHTML(havikoPlusStatusTitle())}</span></header>
      <div class="section-body">
        <div class="compact-list">
          ${settingStatus("Konto erstellt", formatDate(accountCreatedDate(), { dateStyle: "long" }), true)}
          ${settingStatus("Tarif", plusActive ? "haviko. Plus" : "Free", plusActive)}
          ${settingStatus("Monatlicher Betrag", formatCurrency(HAVIKO_PLUS_MONTHLY_PRICE), true)}
        </div>
        <table class="data-table">
          <thead><tr><th>Monat</th><th>Status</th><th>Betrag</th><th>Rechnung</th><th></th></tr></thead>
          <tbody>
            ${months.map((month) => `
              <tr>
                <td><strong>${escapeHTML(month.label)}</strong></td>
                <td><span class="badge ${month.status === "haviko. Plus" ? "green" : ""}">${escapeHTML(month.status)}</span></td>
                <td>${formatCurrency(month.amount)}</td>
                <td>${escapeHTML(billingInvoiceNumber(month))}</td>
                <td><button class="row-button" type="button" data-action="download-billing-invoice" data-month="${escapeHTML(month.key)}">PDF</button></td>
              </tr>`).join("")}
          </tbody>
        </table>
        <p class="field-hint">Die Monatsabrechnungen werden aus Kontoerstellung und haviko. Plus Status erzeugt. Solange haviko. Plus nicht aktiv ist, beträgt der Monatsbetrag 0,00 €.</p>
      </div>
    </section>`;
}

function settingsBetriebTab() {
  const cashDay = activeCashDay();
  const movements = cashMovementsForSession(cashDay);
  const expectedCash = expectedCashForSession(cashDay);
  return `
    <section class="section">
      <header class="section-header"><h2>Betriebstag</h2>${cashDay ? `<span class="badge ${sameDay(cashDay.businessDate) ? "green" : "warning"}">${sameDay(cashDay.businessDate) ? "Heute geöffnet" : "Vortag offen"}</span>` : `<span class="badge">Geschlossen</span>`}</header>
      <div class="section-body">
        ${cashDay ? `
          <div class="compact-list">
            ${settingStatus("Geschäftsdatum", formatDate(cashDay.businessDate, { dateStyle: "long" }), sameDay(cashDay.businessDate))}
            ${settingStatus("Geöffnet von", cashDay.openedBy || app.workspace.displayName, true)}
            ${settingStatus("Startbestand", formatCurrency(cashDay.openingFloat), true)}
            ${settingStatus("Barumsatz", formatCurrency(cashRevenueForSession(cashDay)), true)}
            ${settingStatus("Kassenbewegungen", formatCurrency(netCashMovementsForSession(cashDay)), true)}
            ${settingStatus("Aktueller Sollbestand", formatCurrency(expectedCash), true)}
          </div>
          <form id="cash-movement-form">
            <label class="field"><span>Bewegungsart</span><select id="cash-movement-kind">
              <option value="deposit">Bareinlage</option>
              <option value="withdrawal">Barentnahme</option>
            </select></label>
            <label class="field"><span>Betrag</span><input id="cash-movement-amount" type="number" min="0.01" step="0.01" required></label>
            <label class="field"><span>Notiz</span><input id="cash-movement-note" maxlength="160" placeholder="Optional"></label>
            <button class="secondary" type="submit">Kassenbewegung buchen</button>
          </form>
          ${movements.length ? `<div class="compact-list">${movements.slice(0, 8).map((movement) => `
            <div class="compact-row no-icon">
              <div class="activity-copy"><strong>${escapeHTML(movementTitle(movement.kind))}</strong><span>${formatDate(movement.createdAt)}${movement.note ? ` · ${escapeHTML(movement.note)}` : ""}</span></div>
              <strong>${movement.kind === "deposit" ? "+" : "-"}${formatCurrency(movement.amount)}</strong>
            </div>`).join("")}</div>` : ""}
          <form id="cash-day-close-form">
            <label class="field"><span>Gezählter Kassenbestand</span><input id="cash-day-actual" type="number" min="0" step="0.01" required></label>
            <label class="field"><span>Abschlussnotiz</span><textarea id="cash-day-note"></textarea></label>
            <button class="danger" type="submit">Tag abschließen</button>
          </form>` : `
          <form id="cash-day-open-form">
            <label class="field"><span>Startbestand</span><input id="cash-day-float" type="number" min="0" step="0.01" value="0" required></label>
            <button class="primary" type="submit">Tag öffnen</button>
          </form>`}
      </div>
    </section>`;
}

function settingsReservierungTab() {
  const booking = app.data.onlineBookingConfiguration;
  return `
    <section class="section">
      <header class="section-header"><h2>Online-Reservierung</h2></header>
      <div class="section-body">
        <form id="business-settings-form">
          <label class="field"><span>Straße</span><input id="business-street" value="${escapeHTML(booking?.restaurant?.street || "")}" autocomplete="address-line1" required></label>
          <div class="field-grid">
            <label class="field"><span>Hausnummer</span><input id="business-house-number" value="${escapeHTML(booking?.restaurant?.houseNumber || "")}"></label>
            <label class="field"><span>Postleitzahl</span><input id="business-postal-code" value="${escapeHTML(booking?.restaurant?.postalCode || "")}" autocomplete="postal-code" required></label>
          </div>
          <div class="field-grid">
            <label class="field"><span>Ort</span><input id="business-city" value="${escapeHTML(booking?.restaurant?.city || "")}" autocomplete="address-level2" required></label>
            <label class="field"><span>Bundesland</span>
              <select id="business-state">
                <option value="" ${!booking?.restaurant?.state ? "selected" : ""}>Keine Angabe</option>
                ${GERMAN_FEDERAL_STATES.map(state => `<option value="${state}" ${booking?.restaurant?.state === state ? "selected" : ""}>${state}</option>`).join("")}
              </select>
            </label>
          </div>
          <label class="field"><span>Land</span>
            <select id="business-country">
              <option value="Deutschland" selected>Deutschland</option>
            </select>
          </label>
          <p class="field-hint">Eine vollständige, sauber getrennte Adresse lässt sich zuverlässiger einem Standort zuordnen (u. a. fürs Wetter im Start-Tab).</p>
          <div class="field-grid">
            <label class="field"><span>Telefon</span><input id="business-phone" value="${escapeHTML(booking?.restaurant?.phone || "")}" autocomplete="tel"></label>
            <label class="field"><span>E-Mail</span><input id="business-email" type="email" value="${escapeHTML(booking?.restaurant?.email || "")}" autocomplete="email"></label>
          </div>
          <label class="field"><span>Öffnungszeiten-Hinweis</span><textarea id="business-opening-text" placeholder="z. B. Dienstag bis Sonntag, 17:00–23:00 Uhr">${escapeHTML(booking?.restaurant?.openingHoursText || "")}</textarea></label>
          <label class="check"><input id="business-booking-enabled" type="checkbox" ${booking?.restaurant?.settings?.bookingEnabled ? "checked" : ""}><span>Online-Reservierung veröffentlichen</span></label>
          <label class="check"><input id="business-auto-confirm" type="checkbox" ${booking?.restaurant?.settings?.automaticConfirmation !== false ? "checked" : ""}><span>Reservierungen automatisch bestätigen</span></label>
          <label class="check"><input id="business-location-required" type="checkbox" ${booking?.restaurant?.settings?.clockInRequiresLocation ? "checked" : ""}><span>Einstempeln nur am Restaurant erlauben</span></label>
          <label class="check"><input id="business-outdoor-seating" type="checkbox" ${booking?.restaurant?.settings?.hasOutdoorSeating ? "checked" : ""}><span>Terrasse / Außenbereich vorhanden</span></label>
          <label class="check"><input id="business-benchmark-optin" type="checkbox" ${booking?.restaurant?.settings?.benchmarkOptIn ? "checked" : ""}><span>Am anonymen Branchenvergleich teilnehmen</span></label>
          <label class="field"><span>Erlaubter Radius</span><input id="business-location-radius" type="number" min="50" max="1000" step="25" value="${Number(booking?.restaurant?.settings?.clockInRadiusMeters || 150)}"></label>
          <button class="secondary" type="button" data-action="use-current-location">Aktuellen Standort übernehmen</button>
          <p class="field-hint">${booking?.restaurant?.settings?.clockInLatitude != null ? "Standort ist hinterlegt." : "Für die Standortprüfung zuerst den Standort übernehmen oder die Adresse in der App bestätigen."}</p>
          <button class="primary" type="submit">Betriebsdaten speichern</button>
        </form>
        ${booking?.publicID ? `<a class="secondary" href="../?r=${encodeURIComponent(booking.publicID)}" target="_blank" rel="noopener">Reservierungsseite öffnen</a>` : ""}
      </div>
    </section>`;
}

function settingsKundenbindungTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Kundenbindungsprogramm</h2></header>
      <div class="section-body">
        <form id="loyalty-settings-form">
          <label class="check"><input id="loyalty-enabled" type="checkbox" ${app.data.loyaltyConfiguration?.enabled ? "checked" : ""}><span>Stempelkarte aktivieren</span></label>
          <label class="field"><span>Besuche bis zur Belohnung</span><input id="loyalty-visits-required" type="number" min="1" max="100" step="1" value="${Number(app.data.loyaltyConfiguration?.visitsRequired || 5)}" required></label>
          <label class="field"><span>Art der Belohnung</span>
            <select id="loyalty-reward-kind">
              <option value="freeProduct" ${(app.data.loyaltyConfiguration?.rewardKind || "freeProduct") === "freeProduct" ? "selected" : ""}>Gratis Produkt</option>
              <option value="discount" ${app.data.loyaltyConfiguration?.rewardKind === "discount" ? "selected" : ""}>Rabatt</option>
              <option value="voucher" ${app.data.loyaltyConfiguration?.rewardKind === "voucher" ? "selected" : ""}>Gutschein</option>
            </select>
          </label>
          <label class="field" id="loyalty-freeproduct-field"><span>Produkt</span><input id="loyalty-free-product-name" value="${escapeHTML(app.data.loyaltyConfiguration?.freeProductName || "Gratis Dessert")}" placeholder="z. B. Gratis Dessert"></label>
          <label class="field" id="loyalty-discount-field"><span>Rabatt in %</span><input id="loyalty-discount-percentage" type="number" min="1" max="100" step="1" value="${Number(app.data.loyaltyConfiguration?.discountPercentage || 10)}"></label>
          <label class="field" id="loyalty-voucher-field"><span>Gutscheinwert</span><input id="loyalty-voucher-value" type="number" min="0" step="0.5" value="${Number(app.data.loyaltyConfiguration?.voucherValue || 10)}"></label>
          <label class="check"><input id="loyalty-review-bonus" type="checkbox" ${app.data.loyaltyConfiguration?.awardsStampForReview ? "checked" : ""}><span>Bonus-Stempel für Bewertungen</span></label>
          <p class="field-hint">Zählt jede Reservierung, die nicht storniert wurde oder als „Nicht erschienen" markiert ist. Sichtbar in App, Dashboard und auf der Reservierungsseite.</p>
          <button class="primary" type="submit">Kundenbindungsprogramm speichern</button>
        </form>
        <script>
          (() => {
            const kindSelect = document.getElementById("loyalty-reward-kind");
            const groups = {
              freeProduct: document.getElementById("loyalty-freeproduct-field"),
              discount: document.getElementById("loyalty-discount-field"),
              voucher: document.getElementById("loyalty-voucher-field")
            };
            function sync() {
              Object.entries(groups).forEach(([key, el]) => {
                el?.classList.toggle("hidden", kindSelect?.value !== key);
              });
            }
            kindSelect?.addEventListener("change", sync);
            sync();
          })();
        </script>
      </div>
    </section>`;
}

function settingsKasseTab() {
  if (!app.fiscalStatus) loadFiscalStatus();
  return `
    <section class="section">
      <header class="section-header"><h2>Kassenstatus (Server)</h2></header>
      <div class="section-body compact-list">
        ${renderFiscalStatusSection()}
      </div>
    </section>`;
}

function settingsGeraeteTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Drucker</h2><button class="secondary" type="button" data-action="add-printer">Drucker hinzufügen</button></header>
      <div class="section-body">
        ${app.data.printers.length ? `<table class="data-table">
          <thead><tr><th>Name</th><th>Verbindung</th><th>Station</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${app.data.printers.map((printer) => {
              const station = app.data.stations.find((item) => item.id === printer.assignedStationID);
              return `<tr class="${printer.isActive === false ? "is-disabled" : ""}">
                <td><strong>${escapeHTML(printer.name)}</strong></td>
                <td>${escapeHTML(printer.transport === "Bluetooth" ? "Bluetooth" : printer.transport === "Testdrucker" ? "Testdrucker" : "WLAN")}${printer.endpoint ? ` · ${escapeHTML(printer.endpoint)}` : ""}</td>
                <td>${escapeHTML(station?.name || "–")}</td>
                <td>${printer.isActive === false ? `<span class="badge red">Deaktiviert</span>` : `<span class="badge green">Aktiv</span>`}</td>
                <td><div class="row-actions"><button class="row-button" type="button" data-printer-id="${escapeHTML(printer.id)}">Bearbeiten</button></div></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>` : emptyHTML("Noch keine Drucker", "Lege deinen ersten Bondrucker an - er lässt sich danach einer Station zuordnen.")}
        <p class="field-hint">Bluetooth-Drucker müssen einmal in der haviko.-App gekoppelt werden; von hier aus lassen sich nur WLAN-Drucker (per IP) neu anlegen.</p>
      </div>
    </section>
    <section class="section">
      <header class="section-header"><h2>Geräte & Stationen</h2></header>
      <div class="section-body">
        <p>Gerätezugänge (Kassen, digitale Stationsdisplays) werden im Team-Bereich verwaltet und ausschließlich in der haviko.-App angemeldet.</p>
        <p class="field-hint">Kassen öffnen Tische und Theke. Digitale Stationsdisplays zeigen nur die Aufträge ihrer zugewiesenen Station. Stationen selbst werden unter „Stationen" verwaltet.</p>
      </div>
    </section>`;
}

function notificationConfiguration() {
  return app.data.notificationConfiguration || {
    inAppBannersEnabled: true,
    reservationNotifications: true,
    shiftNotifications: true,
    cashDayNotifications: true,
    quietHoursEnabled: false,
    quietHoursStartMinutes: 22 * 60,
    quietHoursEndMinutes: 7 * 60
  };
}

function settingsNotificationsTab() {
  const config = notificationConfiguration();
  return `
    <section class="section">
      <header class="section-header"><h2>Benachrichtigungen</h2></header>
      <div class="section-body">
        <form id="notification-settings-form">
          <label class="check-row"><input id="notify-banners" type="checkbox" ${config.inAppBannersEnabled !== false ? "checked" : ""}><span>In-App Hinweise anzeigen</span></label>
          <label class="check-row"><input id="notify-reservations" type="checkbox" ${config.reservationNotifications !== false ? "checked" : ""}><span>Reservierungen</span></label>
          <label class="check-row"><input id="notify-shifts" type="checkbox" ${config.shiftNotifications !== false ? "checked" : ""}><span>Schichten & Dienstplan</span></label>
          <label class="check-row"><input id="notify-cashday" type="checkbox" ${config.cashDayNotifications !== false ? "checked" : ""}><span>Kasse & Tagesabschluss</span></label>
          <label class="check-row"><input id="notify-quiet" type="checkbox" ${config.quietHoursEnabled ? "checked" : ""}><span>Ruhezeiten verwenden</span></label>
          <div class="field-grid">
            <label class="field"><span>Ruhezeit Beginn</span><input id="notify-quiet-start" type="time" value="${timeFromMinutes(config.quietHoursStartMinutes ?? 22 * 60)}"></label>
            <label class="field"><span>Ruhezeit Ende</span><input id="notify-quiet-end" type="time" value="${timeFromMinutes(config.quietHoursEndMinutes ?? 7 * 60)}"></label>
          </div>
          <p class="field-hint">Push-Berechtigungen selbst werden weiterhin am Gerät erteilt. Diese Einstellungen steuern den gemeinsamen haviko.-Status für Web und App.</p>
          <button class="primary" type="submit">Benachrichtigungen speichern</button>
        </form>
      </div>
    </section>`;
}

function settingsAppearanceTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Darstellung</h2></header>
      <div class="section-body">
        <form id="appearance-settings-form">
          <div class="filter-row" role="radiogroup" aria-label="Darstellung">
            ${["System", "Hell", "Dunkel"].map((mode) => `
              <label class="filter-button ${app.appearanceMode === mode ? "selected" : ""}">
                <input class="visually-hidden" type="radio" name="appearance-mode" value="${mode}" ${app.appearanceMode === mode ? "checked" : ""}>
                ${mode}
              </label>`).join("")}
          </div>
          <p class="field-hint">Der Web-Modus wird lokal im Browser gespeichert. Die App nutzt weiterhin die iOS-Systemeinstellung bzw. ihre lokale App-Einstellung.</p>
          <button class="primary" type="submit">Darstellung speichern</button>
        </form>
      </div>
    </section>`;
}

function settingsLegalTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Rechtliches</h2></header>
      <div class="section-body compact-list">
        <a class="compact-row no-icon" href="https://haviko.de/datenschutz/" target="_blank" rel="noopener">
          <div class="activity-copy"><strong>Datenschutzerklärung</strong><span>Aktuelle öffentliche Fassung öffnen</span></div><span class="badge">Web</span>
        </a>
        <a class="compact-row no-icon" href="https://haviko.de/nutzungsbedingungen/" target="_blank" rel="noopener">
          <div class="activity-copy"><strong>Nutzungsbedingungen</strong><span>Aktuelle öffentliche Fassung öffnen</span></div><span class="badge">Web</span>
        </a>
        <a class="compact-row no-icon" href="https://haviko.de/impressum/" target="_blank" rel="noopener">
          <div class="activity-copy"><strong>Impressum</strong><span>Betreiberangaben öffnen</span></div><span class="badge">Web</span>
        </a>
      </div>
    </section>`;
}

function settingsSupportTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Hilfe-Center</h2><span class="badge ${hasHavikoPlusAccess() ? "green" : ""}">${hasHavikoPlusAccess() ? "Priority" : "Standard"}</span></header>
      <div class="section-body compact-list">
        <a class="compact-row no-icon" href="https://support.haviko.de/" target="_blank" rel="noopener">
          <div class="activity-copy"><strong>Support öffnen</strong><span>Fragen, Konto, Freischaltung und Hilfe</span></div><span class="badge">Web</span>
        </a>
        <a class="compact-row no-icon" href="mailto:support@haviko.de?subject=haviko.%20Support%20${encodeURIComponent(app.workspace?.restaurantCode || "")}">
          <div class="activity-copy"><strong>E-Mail an Support</strong><span>${escapeHTML(app.workspace?.restaurantCode || "Restaurantkennung")} mitsenden</span></div><span class="badge">Mail</span>
        </a>
        <div class="compact-row no-icon"><div class="activity-copy"><strong>Restaurantkennung</strong><span>${escapeHTML(app.workspace?.restaurantCode || "–")}</span></div><button class="row-button" type="button" data-action="copy-code">Kopieren</button></div>
      </div>
    </section>`;
}

function settingsAboutTab() {
  return `
    <section class="section">
      <header class="section-header"><h2>Über haviko.</h2></header>
      <div class="section-body compact-list">
        ${settingStatus("Dashboard", "business.haviko.de", true)}
        ${settingStatus("Restaurant", app.data.restaurantName || app.workspace?.restaurantName || "–", true)}
        ${settingStatus("Rolle", roleTitles[app.workspace?.role] || app.workspace?.role || "–", true)}
        ${settingStatus("haviko. Plus", havikoPlusStatusTitle(), hasHavikoPlusAccess())}
      </div>
    </section>`;
}

function systemComponentRows(status) {
  const components = Array.isArray(status?.components) ? status.components : [];
  if (!components.length) return emptyHTML("Keine Komponenten", "Der Systemstatus liefert gerade keine Detailkomponenten.");
  return `<div class="compact-list">${components.map((component) => {
    const state = component.status || component.state || "unknown";
    const badgeClass = state === "operational" || state === "ready" ? "green" : state === "degraded" ? "orange" : state === "maintenance" ? "blue" : "red";
    return `<div class="compact-row no-icon"><div class="activity-copy"><strong>${escapeHTML(component.name || component.id || "Komponente")}</strong><span>${escapeHTML(component.message || component.description || "")}</span></div><span class="badge ${badgeClass}">${escapeHTML(state)}</span></div>`;
  }).join("")}</div>`;
}

function settingsSystemStatusTab() {
  const status = lastSystemStatus;
  const overall = status?.overall || status?.status || "unknown";
  const badgeClass = overall === "operational" || overall === "ready" ? "green" : overall === "maintenance" ? "blue" : overall === "degraded" ? "orange" : "red";
  return `
    <section class="section">
      <header class="section-header"><h2>Systemstatus</h2><span class="badge ${badgeClass}">${escapeHTML(overall)}</span></header>
      <div class="section-body">
        <button class="secondary" type="button" data-action="refresh-system-status">Aktualisieren</button>
        ${status ? systemComponentRows(status) : emptyHTML("Status wird geladen", "Aktualisiere den Systemstatus.")}
      </div>
    </section>`;
}

const TERMINAL_CATALOG = [
  ["Tap to Pay auf dem iPhone", "Karte oder Handy ans iPhone halten. Kein Lesegerät nötig.", "In der App"],
  ["SumUp Solo", "Eigenständiges Terminal mit Touchscreen, WLAN und SIM.", "WLAN"],
  ["SumUp Solo Lite", "Kompaktes Terminal, per Bluetooth mit dem iPhone verbunden.", "Bluetooth"],
  ["SumUp Solo & Drucker", "Solo mit Belegdrucker in der Ladestation.", "WLAN"],
  ["SumUp Air", "Kleines Lesegerät mit Tasten, Bluetooth-Verbindung.", "Bluetooth"],
  ["Stripe Reader M2", "Kleiner Kartenleser für das iPhone, per Bluetooth.", "Bluetooth"],
  ["Stripe Smart Reader", "WisePOS E oder S700 mit eigenem Display, im WLAN.", "WLAN"]
];

async function stripeCall(action) {
  await ensureSession();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/stripe-pay`, {
    method: "POST", headers: authHeaders(),
    body: JSON.stringify({ action, restaurantID: app.workspace.restaurantId })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const map = { not_authorized: "Nur Inhaber oder Manager können Stripe verbinden.", stripe_not_configured: "Stripe ist auf dem Server nicht eingerichtet." };
    throw new Error(body.detail ? `Stripe: ${body.detail}` : map[body.error] || "Stripe ist gerade nicht erreichbar.");
  }
  return body;
}

async function loadStripeStatus() {
  app.stripeStatus = { loading: true };
  renderPayments();
  try { app.stripeStatus = await stripeCall("connect_status"); }
  catch (error) { app.stripeStatus = { error: error.message }; }
  if (app.route === "payments") renderPayments();
}

function renderPayments() {
  if (!app.stripeStatus) { loadStripeStatus(); return; }
  const st = app.stripeStatus;
  const connected = st.connected, ready = st.connected && st.chargesEnabled;
  const badge = st.loading ? `<span class="badge">Lädt</span>` : st.error ? `<span class="badge red">Fehler</span>` : ready ? `<span class="badge green">Bereit</span>` : connected ? `<span class="badge orange">Angaben fehlen</span>` : `<span class="badge orange">Nicht verbunden</span>`;
  const text = st.loading ? "Status wird geladen ..." : st.error ? st.error : ready ? "Dein Stripe-Konto ist verbunden. Gäste können online bezahlen." : connected ? "Stripe braucht noch Angaben, bevor Zahlungen möglich sind." : "Verbinde Stripe, damit Gäste im Gastportal online bezahlen können.";
  const groups = {};
  (app.data.paymentRecords || []).forEach((p) => { groups[p.methodName || "Sonstige"] = (groups[p.methodName || "Sonstige"] || 0) + Number(p.amount || 0); });
  const rows = Object.entries(groups).sort((x, y) => y[1] - x[1]);
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Zahlungen</h2><p>Online-Bezahlung, Kartenterminals und Zahlarten.</p></div></div>
    <section class="section">
      <header class="section-header"><h2>Online-Bezahlung (Stripe)</h2>${badge}</header>
      <div class="section-body">
        <p>${escapeHTML(text)}</p>
        <div class="row-actions">
          <button class="primary" type="button" data-pay-action="onboard" ${st.loading ? "disabled" : ""}>${connected ? "Stripe-Angaben ergänzen" : "Mit Stripe verbinden"}</button>
          <button class="secondary" type="button" data-pay-action="refresh">Status aktualisieren</button>
        </div>
        ${ready ? `<label class="check-row"><input type="checkbox" data-pay-action="toggle-online" ${st.onlinePaymentEnabled !== false ? "checked" : ""}> Online-Bezahlung im Gastportal anbieten</label>` : ""}
      </div>
    </section>
    <section class="section">
      <header class="section-header"><h2>Kartenterminals</h2></header>
      <div class="section-body">
        <div class="bz-sheet-actions">${TERMINAL_CATALOG.map(([n, d, c]) => `
          <div class="bz-sheet-action"><span class="ic">${bzIcon("card")}</span><span class="tx"><b>${escapeHTML(n)}</b><small>${escapeHTML(d)}</small></span><span class="badge">${escapeHTML(c)}</span></div>`).join("")}</div>
        <p class="field-hint">Terminals werden einmal in der haviko.-App gekoppelt (Einstellungen, Zahlungen, Kartenterminal). Danach nutzt die Kasse sie automatisch, auch für Zahlungen, die du hier im Web aufnimmst.</p>
      </div>
    </section>
    <section class="section">
      <header class="section-header"><h2>Zahlungen im Überblick</h2></header>
      <div class="section-body">
        ${rows.length ? rows.map(([n, v]) => `<div class="compact-row no-icon"><div class="activity-copy"><strong>${escapeHTML(n)}</strong></div><span>${formatCurrency(v)}</span></div>`).join("") : emptyHTML("Noch keine Zahlungen", "Sobald kassiert wird, erscheinen die Summen je Zahlart hier.")}
        <p class="field-hint">Summen aller geladenen Zahlungen. Detaillierte Auswertungen findest du unter Statistik und Berichte.</p>
      </div>
    </section>`;
}

async function handlePaymentsAction(el) {
  const act = el.dataset.payAction;
  try {
    if (act === "refresh") { app.stripeStatus = null; renderPayments(); }
    else if (act === "onboard") {
      const r = await stripeCall("connect_onboard");
      if (r.url && /^https:\/\/([a-z0-9-]+\.)*stripe\.com\//.test(r.url)) window.open(r.url, "_blank", "noopener");
      else toast("Stripe", "Stripe hat keinen Link geliefert.", "error");
    } else if (act === "toggle-online") {
      await rpc("set_restaurant_online_payment", { p_restaurant_id: app.workspace.restaurantId, p_enabled: el.checked });
      app.stripeStatus.onlinePaymentEnabled = el.checked;
      toast("Gespeichert", "Online-Bezahlung wurde aktualisiert.");
    }
  } catch (error) { toast("Stripe", error.message, "error"); }
}

document.addEventListener("click", (event) => {
  const el = event.target.closest("button[data-pay-action]");
  if (el) handlePaymentsAction(el);
});
document.addEventListener("change", (event) => {
  const el = event.target.closest("input[data-pay-action]");
  if (el) handlePaymentsAction(el);
});

function renderSettings() {
  const tab = SETTINGS_TABS.some((item) => item.id === app.settingsTab) ? app.settingsTab : "restaurant";
  const panels = {
    restaurant: settingsRestaurantTab,
    billing: settingsBillingTab,
    betrieb: settingsBetriebTab,
    reservierung: settingsReservierungTab,
    kundenbindung: settingsKundenbindungTab,
    kasse: settingsKasseTab,
    geraete: settingsGeraeteTab,
    notifications: settingsNotificationsTab,
    appearance: settingsAppearanceTab,
    legal: settingsLegalTab,
    support: settingsSupportTab,
    about: settingsAboutTab,
    systemStatus: settingsSystemStatusTab
  };
  $("view").innerHTML = `
    <div class="page-tools"><div><h2>Einstellungen</h2><p>Restaurant, Online-Buchung und Kassenvorbereitung.</p></div></div>
    <div class="filter-row" role="tablist" aria-label="Einstellungen">
      ${SETTINGS_TABS.map((item) => `<button class="filter-button ${item.id === tab ? "selected" : ""}" type="button" data-settings-tab="${escapeHTML(item.id)}">${escapeHTML(item.title)}</button>`).join("")}
    </div>
    <div class="settings-layout">
      ${panels[tab]()}
    </div>
  `;
}

function settingStatus(title, value, positive) {
  return `<div class="compact-row no-icon"><div class="activity-copy"><strong>${escapeHTML(title)}</strong><span>${escapeHTML(value)}</span></div><span class="badge ${positive ? "green" : "orange"}">${positive ? "Bereit" : "Offen"}</span></div>`;
}

async function saveBusinessSettings(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const email = $("business-email").value.trim();
  const phone = $("business-phone").value.trim();
  const phoneDigits = phone.replace(/\D/g, "");
  if (email && !$("business-email").checkValidity()) {
    toast("E-Mail prüfen", "Bitte gib eine vollständige E-Mail-Adresse ein.", "error");
    $("business-email").focus();
    return;
  }
  if (phone && (!/^[+0-9 ()/-]+$/.test(phone) || phoneDigits.length < 6 || phoneDigits.length > 18)) {
    toast("Telefonnummer prüfen", "Bitte gib eine gültige Telefonnummer ein.", "error");
    $("business-phone").focus();
    return;
  }
  const configuration = structuredClone(
    app.data.onlineBookingConfiguration ||
      defaultOnlineBookingConfiguration(app.workspace)
  );
  const street = $("business-street").value.trim();
  const houseNumber = $("business-house-number").value.trim();
  const postalCode = $("business-postal-code").value.trim();
  const city = $("business-city").value.trim();
  const state = $("business-state").value.trim();
  const country = $("business-country").value;
  configuration.restaurant.street = street;
  configuration.restaurant.houseNumber = houseNumber;
  configuration.restaurant.postalCode = postalCode;
  configuration.restaurant.city = city;
  configuration.restaurant.state = state;
  configuration.restaurant.country = country;
  configuration.restaurant.address = [
    [street, houseNumber].filter(Boolean).join(" "),
    [postalCode, city].filter(Boolean).join(" "),
    state,
    country
  ].filter(Boolean).join(", ");
  configuration.restaurant.phone = phone;
  configuration.restaurant.email = email;
  configuration.restaurant.openingHoursText =
    $("business-opening-text").value.trim();
  configuration.restaurant.settings.bookingEnabled =
    $("business-booking-enabled").checked;
  configuration.restaurant.settings.automaticConfirmation =
    $("business-auto-confirm").checked;
  configuration.restaurant.settings.clockInRequiresLocation =
    $("business-location-required").checked;
  configuration.restaurant.settings.hasOutdoorSeating =
    $("business-outdoor-seating").checked;
  configuration.restaurant.settings.benchmarkOptIn =
    $("business-benchmark-optin").checked;
  configuration.restaurant.settings.clockInRadiusMeters = Math.max(
    50,
    Math.min(1000, Number($("business-location-radius").value || 150))
  );
  if (street && postalCode && city && configuration.restaurant.settings.clockInLatitude == null) {
    const coords = await geocodeAddress(configuration.restaurant.address);
    if (coords) {
      configuration.restaurant.settings.clockInLatitude = coords.latitude;
      configuration.restaurant.settings.clockInLongitude = coords.longitude;
    }
  }
  await savePatch(
    { onlineBookingConfiguration: configuration },
    "Betriebs- und Reservierungsdaten wurden gespeichert."
  );
}

async function geocodeAddress(address) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`,
      { headers: { Accept: "application/json" } }
    );
    if (!response.ok) return null;
    const results = await response.json();
    const first = results[0];
    if (!first) return null;
    return { latitude: Number(first.lat), longitude: Number(first.lon) };
  } catch (error) {
    return null;
  }
}

async function saveLoyaltySettings(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const visitsRequired = Math.max(1, Math.min(100, Number($("loyalty-visits-required").value || 5)));
  const rewardKind = $("loyalty-reward-kind").value;
  const voucherValue = Math.max(0, Number($("loyalty-voucher-value").value || 0));
  const discountPercentage = Math.max(1, Math.min(100, Number($("loyalty-discount-percentage").value || 10)));
  const freeProductName = $("loyalty-free-product-name").value.trim() || "Gratis Dessert";
  await savePatch(
    {
      loyaltyConfiguration: {
        enabled: $("loyalty-enabled").checked,
        visitsRequired,
        rewardKind,
        voucherValue,
        discountPercentage,
        freeProductName,
        awardsStampForReview: $("loyalty-review-bonus").checked
      }
    },
    "Kundenbindungsprogramm wurde gespeichert."
  );
}

async function saveNotificationSettings(event) {
  event.preventDefault();
  const configuration = {
    inAppBannersEnabled: $("notify-banners")?.checked !== false,
    reservationNotifications: $("notify-reservations")?.checked !== false,
    shiftNotifications: $("notify-shifts")?.checked !== false,
    cashDayNotifications: $("notify-cashday")?.checked !== false,
    quietHoursEnabled: $("notify-quiet")?.checked || false,
    quietHoursStartMinutes: minutesFromTime($("notify-quiet-start")?.value, 22 * 60),
    quietHoursEndMinutes: minutesFromTime($("notify-quiet-end")?.value, 7 * 60)
  };
  await savePatch({ notificationConfiguration: configuration }, "Benachrichtigungen wurden gespeichert.");
}

function saveAppearanceSettings(event) {
  event.preventDefault();
  const mode = document.querySelector("input[name='appearance-mode']:checked")?.value || "System";
  app.appearanceMode = mode;
  localStorage.setItem("haviko-appearance-mode", mode);
  toast("Gespeichert", "Darstellung wurde für diesen Browser gespeichert.", "success");
  renderSettings();
}

function renderFiscalStatusSection() {
  const status = app.fiscalStatus;
  if (!status) {
    return `<p class="field-hint">Kassenstatus wird geladen…</p>`;
  }
  if (status.error) {
    return `<p class="field-hint">Kassenstatus konnte nicht geladen werden: ${escapeHTML(status.error)}</p>`;
  }
  const register = status.register;
  const stateTitles = {
    notConfigured: "Nicht eingerichtet",
    testMode: "Testmodus",
    ready: "Bereit",
    error: "Fehler",
    offline: "Offline"
  };
  const stateGood = { testMode: true, ready: true };
  const rows = register
    ? [
        settingStatus("Status", stateTitles[register.fiscalization_state] || register.fiscalization_state, Boolean(stateGood[register.fiscalization_state])),
        settingStatus("Kasse", register.label, true),
        settingStatus("TSE-Anbieter", register.tse_provider || "Kein Anbieter hinterlegt", Boolean(register.tse_provider)),
        settingStatus("Letzte Signierung", register.last_signed_at ? formatDate(register.last_signed_at, { dateStyle: "medium", timeStyle: "short" }) : "–", Boolean(register.last_signed_at))
      ].join("")
    : `<p class="field-hint">Noch keine Kasse eingerichtet.</p>`;
  return `
    ${rows}
    ${settingStatus("Belege (Server)", String(status.receiptCount || 0), status.exportReady)}
    <p class="field-hint">Vorbereitete DSFinV-K-Dateistruktur inkl. Kassenbewegungen, noch keine geprüfte oder zertifizierte DSFinV-K-Kasse.</p>
    <button class="secondary" type="button" data-action="export-dsfinvk" ${status.exportReady ? "" : "disabled"}>DSFinV-K-Export herunterladen</button>
  `;
}

async function loadFiscalStatus() {
  if (!app.workspace?.restaurantId) return;
  try {
    const status = await rpc("get_fiscal_status", { p_restaurant_id: app.workspace.restaurantId });
    app.fiscalStatus = status;
    if (app.route === "settings") render();
  } catch (error) {
    app.fiscalStatus = { error: error.message };
  }
}

async function exportDsfinvk(fromDate, toDate) {
  await ensureSession();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/dsfinvk-export`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      restaurantID: app.workspace.restaurantId,
      fromDate,
      toDate
    })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Export fehlgeschlagen.");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `dsfinvk-export-${fromDate}-${toDate}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function useCurrentBusinessLocation() {
  if (!navigator.geolocation) {
    toast("Standort nicht verfügbar", "Dieser Browser unterstützt keine Standortabfrage.", "error");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      const configuration = structuredClone(
        app.data.onlineBookingConfiguration ||
          defaultOnlineBookingConfiguration(app.workspace)
      );
      configuration.restaurant.settings.clockInLatitude = coords.latitude;
      configuration.restaurant.settings.clockInLongitude = coords.longitude;
      if (await savePatch(
        { onlineBookingConfiguration: configuration },
        "Der Restaurantstandort wurde übernommen."
      )) {
        renderSettings();
      }
    },
    () => {
      toast(
        "Standort nicht übernommen",
        "Erlaube den Standortzugriff im Browser und versuche es erneut.",
        "error"
      );
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
  );
}

document.addEventListener("input", (event) => {
  if (event.target?.id === "product-search") {
    app.productSearch = event.target.value;
    const pos = event.target.selectionStart;
    renderProducts();
    const input = $("product-search");
    if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    return;
  }
  if (event.target?.id !== "order-search") return;
  app.orderSearch = event.target.value;
  const list = $("order-products");
  if (list) list.innerHTML = bzOrderProducts();
});

function openModal({ eyebrow = "haviko.", title, body, footer = "" }) {
  $("modal").classList.remove("bz-order-modal");
  $("modal-eyebrow").textContent = eyebrow;
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = body;
  $("modal-footer").innerHTML = footer;
  if (!$("modal").open) $("modal").showModal();
}

function closeModal() {
  $("modal").classList.remove("bz-order-modal");
  $("modal").close();
}

function moreMenuList(items) {
  return `<div class="bz-sheet-actions">${items.map((route) => `
    <button class="bz-sheet-action" type="button" data-route="${escapeHTML(route.id)}">
      <span class="ic">${bzIcon(BZ_ROUTE_ICONS[route.id] || "grid")}</span><span class="tx"><b>${escapeHTML(route.title)}</b></span>${bzIcon("chev", "chev")}
    </button>`).join("")}</div>`;
}

function showMoreNavigation() {
  const items = roleRouteList().filter(
    (route) => !["overview", "tables", "orders", "reservations"].includes(route.id)
  );
  openModal({
    title: "Mehr",
    body: `
      ${moreMenuList(items)}
      <div class="modal-account-actions">
        <button class="secondary full" type="button" data-modal-action="account">Restaurant & Konto</button>
        <button class="quiet full" type="button" data-modal-action="logout">Abmelden</button>
      </div>`
  });
}

function showHiddenDesktopNavigation() {
  const items = roleRouteList().filter((route) => !CORE_NAV_ROUTES.includes(route.id));
  openModal({ title: "Mehr", body: moreMenuList(items) });
}

const MOOD_LABELS = { green: "Grün", yellow: "Gelb", red: "Rot" };

function openTable(tableID) {
  const table = app.data.tables.find((item) => item.id === tableID);
  if (!table) return;
  const reservation = upcomingReservationForTable(tableID);
  const seatedReservation = table.status === "besetzt"
    ? app.data.reservations.find((item) => item.tableID === tableID && item.status === "Platziert")
    : null;
  const total = tableRunningTotal(tableID);
  const open = tableRemainingBalance(tableID);
  const capacity = Number(table.capacity || table.seats || 1);
  const cashDay = activeCashDay();
  const name = table.number ? `${table.name} · ${table.number}` : table.name;
  const action = (icon, title, sub, attrs, tone = "") => `
    <button class="bz-sheet-action ${tone}" type="button" ${attrs}>
      <span class="ic">${bzIcon(icon)}</span><span class="tx"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span>${bzIcon("chev", "chev")}
    </button>`;
  let actions = "";
  if (table.status === "frei" || table.status === "reserviert") {
    actions += `
      <div class="bz-stepper">
        <span>Gäste</span>
        <button type="button" onclick="const i=document.getElementById('walkin-guests');i.value=Math.max(1,Number(i.value)-1)">−</button>
        <input id="walkin-guests" type="number" min="1" max="${capacity}" value="${Math.min(2, capacity)}">
        <button type="button" onclick="const i=document.getElementById('walkin-guests');i.value=Math.min(${capacity},Number(i.value)+1)">+</button>
      </div>
      ${action("team", "Gäste platzieren", `Laufkundschaft an ${escapeHTML(name)}`, `data-modal-action="walkin" data-id="${escapeHTML(table.id)}" ${cashDay ? "" : "disabled"}`, "accent")}
      ${reservation ? action("calendar", `${escapeHTML(reservation.name)} platzieren`, `${Number(reservation.guests)} Personen · ${formatDate(reservation.time, { hour: "2-digit", minute: "2-digit" })} Uhr`, `data-modal-action="place-reservation" data-id="${escapeHTML(reservation.id)}" ${cashDay ? "" : "disabled"}`) : ""}`;
  } else if (table.status === "besetzt") {
    actions += `
      ${action("tray", "Bonieren", "Produkte bestellen und an Küche/Bar senden", `data-modal-action="order" data-id="${escapeHTML(table.id)}"`, "accent")}
      ${action("card", open > 0.004 ? `Bezahlen · ${formatCurrency(open)}` : "Bezahlen", open > 0.004 ? "Kassieren mit TSE-Beleg" : "Noch nichts boniert", `data-modal-action="pay" data-id="${escapeHTML(table.id)}" ${open > 0.004 ? "" : "disabled"}`)}
      ${open <= 0.004 ? action("lock", "Tisch freigeben", "Gäste sind gegangen", `data-modal-action="end-visit" data-id="${escapeHTML(table.id)}"`) : ""}`;
  } else if (table.status === "reinigen") {
    actions += action("check", "Tisch ist sauber", "Wieder als frei markieren", `data-modal-action="cleaned" data-id="${escapeHTML(table.id)}"`, "accent");
  }
  const body = `
    <div class="bz-sheet-head ${table.status === "besetzt" ? "occ" : table.status === "reserviert" ? "res" : ""}">
      <div><small>${escapeHTML(table.area)}</small><strong>${escapeHTML(table.status)}</strong></div>
      <div><small>Gäste</small><strong>${table.guests || 0}/${capacity}</strong></div>
      <div><small>Umsatz</small><strong>${formatCurrency(total)}</strong></div>
    </div>
    ${seatedReservation ? `<p class="bz-muted">${escapeHTML(seatedReservation.name)}${seatedReservation.seatedAt ? ` · ${bzSeatedSince(seatedReservation)}` : ""}</p>` : ""}
    ${cashDay ? "" : `<div class="inline-alert"><strong>Kein Tag geöffnet</strong><span>Ohne geöffneten Tag können keine Gäste platziert und nichts kassiert werden.</span></div>`}
    <div class="bz-sheet-actions">${actions}</div>
    ${seatedReservation ? `
      <label class="field"><span>Stimmung</span>
        <select onchange="setTableMood('${seatedReservation.id}', this.value)">
          <option value="" ${!seatedReservation.moodFlag ? "selected" : ""}>Keine Angabe</option>
          <option value="green" ${seatedReservation.moodFlag === "green" ? "selected" : ""}>Grün</option>
          <option value="yellow" ${seatedReservation.moodFlag === "yellow" ? "selected" : ""}>Gelb</option>
          <option value="red" ${seatedReservation.moodFlag === "red" ? "selected" : ""}>Rot</option>
        </select>
      </label>` : ""}
  `;
  openModal({ eyebrow: table.area, title: name, body });
}

async function setTableMood(reservationID, mood) {
  const reservations = structuredClone(app.data.reservations);
  const reservation = reservations.find((item) => item.id === reservationID);
  if (!reservation) return;
  reservation.moodFlag = mood || null;
  await savePatch({ reservations }, "Stimmung wurde gespeichert.");
}

async function placeWalkIn(tableID) {
  if (blockOperationalAction()) return;
  const guests = Math.max(1, Number($("walkin-guests")?.value || 1));
  const tables = structuredClone(app.data.tables);
  const table = tables.find((item) => item.id === tableID);
  if (!table) return;
  table.guests = Math.min(guests, table.capacity);
  table.status = "besetzt";
  const reservations = structuredClone(app.data.reservations);
  reservations.push({
    id: uuid(),
    name: "Walk-in",
    email: "",
    phone: "",
    street: "",
    houseNumber: "",
    postalCode: "",
    city: "",
    notes: "",
    tableID: table.id,
    table: table.number ? `${table.name} · ${table.number}` : table.name,
    guests: table.guests,
    time: swiftDate(),
    status: "Platziert",
    createdBy: app.workspace.displayName,
    source: "Laufkundschaft",
    receivedAt: swiftDate(),
    waitlistPosition: null
  });
  if (await savePatch({ tables, reservations }, "Walk-in wurde platziert.")) {
    closeModal();
    openOrder(tableID);
  }
}

async function placeReservation(reservationID) {
  if (blockOperationalAction()) return;
  const reservations = structuredClone(app.data.reservations);
  const reservation = reservations.find((item) => item.id === reservationID);
  if (!reservation?.tableID) return;
  reservation.status = "Platziert";
  const tables = structuredClone(app.data.tables);
  const table = tables.find((item) => item.id === reservation.tableID);
  if (table) {
    table.status = "besetzt";
    table.guests = Math.min(Number(reservation.guests || 1), table.capacity);
  }
  if (await savePatch({ tables, reservations }, "Reservierung wurde platziert.")) {
    closeModal();
    openOrder(reservation.tableID);
  }
}

async function setTableStatus(tableID, status, guests = 0) {
  if (blockOperationalAction()) return;
  const tables = structuredClone(app.data.tables);
  const table = tables.find((item) => item.id === tableID);
  if (!table) return;
  table.status = status;
  table.guests = guests;
  const patch = { tables };
  if (status === "reinigen") {
    patch.tableSaleItems = { ...app.data.tableSaleItems, [tableID]: [] };
  }
  if (await savePatch(patch, status === "frei" ? "Tisch ist wieder frei." : "Besuch wurde beendet.")) {
    closeModal();
  }
}

function bzPayMethods(includeInvoice = true) {
  return activePaymentMethods().filter((method) => includeInvoice || !bzIsInvoice(method));
}
function bzIsVoucher(method) { return method?.kind === "Gutschein" || /gutschein/i.test(method?.name || ""); }
function bzIsInvoice(method) { return method?.kind === "Rechnung" || /rechnung/i.test(method?.name || ""); }
function bzMethodIcon(method) {
  if (bzIsVoucher(method)) return "gift";
  if (bzIsInvoice(method)) return "report";
  return method.kind === "Bar" || /bar/i.test(method.name) ? "box" : "card";
}
function bzFindVoucher(code, amount) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;
  return (app.data.vouchers || []).find((v) => String(v.code || "").toUpperCase() === normalized && v.isActive !== false && Number(v.remainingBalance || 0) >= amount - 0.004) || null;
}
function bzReadPayDraft() {
  if (!$("pay-amount") && !$("pay-tip") && !$("pay-voucher")) return;
  app.payDraft = {
    ...(app.payDraft || {}),
    amount: $("pay-amount")?.value ?? app.payDraft?.amount,
    tip: $("pay-tip")?.value ?? app.payDraft?.tip,
    voucher: $("pay-voucher")?.value ?? app.payDraft?.voucher,
    company: $("pay-company")?.value ?? app.payDraft?.company
  };
}
function bzParseMoney(value) {
  return Math.round(Number(String(value || "0").replace(",", ".")) * 100) / 100 || 0;
}

function openPayment(tableID) {
  if (blockOperationalAction()) return;
  if (!app.fiscalStatus) loadFiscalStatus();
  const table = app.data.tables.find((item) => item.id === tableID);
  if (!table) return;
  if (app.payDraft?.tableID !== tableID) app.payDraft = { tableID };
  const paid = Number(app.data.tablePaidAmounts?.[tableID] || 0);
  const open = Math.round(tableRemainingBalance(tableID) * 100) / 100;
  const methods = bzPayMethods(true);
  if (!app.payMethodID || !methods.some((m) => m.id === app.payMethodID)) app.payMethodID = methods[0]?.id || "";
  const method = methods.find((m) => m.id === app.payMethodID);
  const items = (app.data.tableSaleItems?.[tableID] || []);
  const name = table.number ? `${table.name} · ${table.number}` : table.name;
  const draft = app.payDraft;
  const companies = app.data.companies || [];
  openModal({
    eyebrow: "Bezahlen",
    title: name,
    body: `
      <div class="bz-pay">
        <div class="bz-pay-total"><small>Offen</small><strong>${formatCurrency(open)}</strong></div>
        ${paid > 0.004 ? `<p class="bz-muted">Bereits bezahlt: ${formatCurrency(paid)}</p>` : ""}
        ${items.length ? `<div class="bz-bon">${items.map((item) => `<div class="bz-bonrow"><span>${Number(item.quantity || 1)}× ${escapeHTML(item.name)}</span><strong>${formatCurrency(Number(item.price || 0) * Number(item.quantity || 1))}</strong></div>`).join("")}</div>` : ""}
        <div class="bz-methods">
          ${methods.map((m) => `<button class="bz-method ${m.id === app.payMethodID ? "on" : ""}" type="button" data-modal-action="pay-method" data-id="${escapeHTML(m.id)}" data-table="${tableID}">${bzIcon(bzMethodIcon(m))}<span>${escapeHTML(m.name)}</span></button>`).join("") || `<p class="bz-muted">Keine Zahlungsart aktiv.</p>`}
        </div>
        <label class="field"><span>Betrag (weniger als offen = Teilzahlung)</span>
          <div class="bz-amountrow">
            <input id="pay-amount" type="number" min="0.01" max="${open}" step="0.01" inputmode="decimal" value="${escapeHTML(draft.amount ?? open.toFixed(2))}">
            <button class="secondary" type="button" data-modal-action="pay-fill" data-id="${tableID}" data-value="${open.toFixed(2)}">Alles</button>
            <button class="secondary" type="button" data-modal-action="pay-fill" data-id="${tableID}" data-value="${(Math.round(open * 50) / 100).toFixed(2)}">Hälfte</button>
          </div>
        </label>
        ${bzIsVoucher(method) ? `<label class="field"><span>Gutscheincode</span><input id="pay-voucher" type="text" autocomplete="off" placeholder="z. B. haviko.-1234" value="${escapeHTML(draft.voucher || "")}"></label>` : ""}
        ${bzIsInvoice(method) ? (companies.length
          ? `<label class="field"><span>Firma</span><select id="pay-company">${companies.map((c) => `<option value="${escapeHTML(c.id)}" ${draft.company === c.id ? "selected" : ""}>${escapeHTML(c.name)}</option>`).join("")}</select></label>`
          : `<div class="inline-alert"><strong>Keine Firma angelegt</strong><span>Lege Firmen für Rechnungen in der App unter Kasse an.</span></div>`) : ""}
        ${method && method.tipPromptEnabled !== false && !bzIsVoucher(method) && !bzIsInvoice(method) ? `<label class="field"><span>Trinkgeld (optional)</span><input id="pay-tip" type="number" min="0" step="0.5" inputmode="decimal" placeholder="0,00" value="${escapeHTML(draft.tip || "")}"></label>` : ""}
        <p class="bz-muted">Der Beleg wird über die TSE signiert, genau wie in der App.</p>
      </div>`,
    footer: `
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary bz-green" type="button" data-modal-action="submit-payment" data-id="${tableID}" ${open > 0.004 && method && activeCashDay() && !(bzIsInvoice(method) && !companies.length) ? "" : "disabled"}>Kassieren</button>`
  });
}

async function bzSignFiscalSale({ receiptID, paymentID, items, gross, tip, method, source, sourceName, cashDay }) {
  const taxGroups = {};
  items.forEach((item) => {
    const rate = Number(item.taxRate ?? 19);
    taxGroups[rate] = (taxGroups[rate] || 0) + Number(item.unitPrice) * Number(item.quantity);
  });
  const taxBreakdown = Object.entries(taxGroups).map(([rate, grossAmount]) => {
    const net = grossAmount / (1 + Number(rate) / 100);
    return { rate: Number(rate), netAmount: Math.round(net * 100) / 100, taxAmount: Math.round((grossAmount - net) * 100) / 100 };
  });
  const isTest = app.fiscalStatus?.register?.is_test_mode ?? app.fiscalStatus?.register?.isTestMode;
  const request = {
    restaurantID: app.workspace.restaurantId,
    idempotencyKey: receiptID,
    kind: "sale",
    paymentRecordID: paymentID,
    originalReceiptID: null,
    items: items.map((item) => ({ id: item.id, name: item.name, quantity: item.quantity, unitPrice: item.unitPrice, taxRate: item.taxRate, itemKind: item.itemKind })),
    taxBreakdown,
    grossAmount: gross,
    paymentMethodName: method.name,
    paymentBreakdown: [{ methodName: method.name, amount: gross }],
    tipAmount: tip,
    discountAmount: 0,
    source,
    sourceName,
    createdByName: app.workspace.displayName || "",
    deviceID: bzDeviceID(),
    cashDaySessionID: cashDay?.id || null,
    ...(typeof isTest === "boolean" ? { expectedTestMode: isTest } : {})
  };
  try {
    await ensureSession();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const response = await fetch(`${SUPABASE_URL}/functions/v1/tse-sign`, {
      method: "POST", headers: authHeaders(), body: JSON.stringify(request), signal: controller.signal
    });
    clearTimeout(timer);
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.receipt) return { state: "errorFinal", error: body.error || `Server hat abgelehnt (${response.status}).` };
    const r = body.receipt;
    const state = r.fiscalization_state === "ready" ? "ready" : r.fiscalization_state === "testMode" ? "testMode" : "outageFinal";
    return { state, remote: r, warning: body.warning || null };
  } catch (error) {
    if (error?.name === "AbortError") return { state: "pendingResponse", error: "Antwort der TSE-Signierung steht noch aus." };
    return { state: "outageFinal", error: "TSE-Ausfall: Verbindung zu haviko. und fiskaly konnte nicht aufgebaut werden." };
  }
}

function bzDeviceID() {
  let id = localStorage.getItem("haviko.web.deviceID");
  if (!id) { id = `web-${uuid()}`; localStorage.setItem("haviko.web.deviceID", id); }
  return id;
}

async function bzRecordSale({ source, sourceName, lineItems, gross, tip, method, extraPatch, paymentExtra = {} }) {
  const cashDay = activeCashDay();
  const receiptID = uuid();
  const paymentID = uuid();
  const signed = await bzSignFiscalSale({ receiptID, paymentID, items: lineItems, gross: gross + tip, tip, method, source, sourceName, cashDay });
  const r = signed.remote || {};
  const year = new Date().getFullYear();
  const now = swiftDate();
  const isoToSwift = (value) => value ? swiftDate(new Date(value)) : null;
  const payment = {
    id: paymentID, amount: gross + tip, methodID: method.id, methodName: method.name,
    source, sourceName, createdBy: app.workspace.displayName || "", voucherCode: "", note: "",
    saleAmount: gross, tipAmount: tip, createdAt: now, ...paymentExtra
  };
  const receipt = {
    id: receiptID,
    invoiceNumber: r.invoice_number || `${app.data.fiscalConfiguration?.receiptPrefix || "SV"}-${year}-W${Date.now().toString().slice(-8)}`,
    kind: "sale", paymentRecordID: paymentID, originalReceiptID: null,
    items: lineItems, grossAmount: gross + tip, paymentMethodName: method.name,
    source, sourceName, createdBy: app.workspace.displayName || "", note: "",
    cashDaySessionID: cashDay?.id || null, createdAt: now,
    fiscalizationState: signed.state,
    isTestReceipt: r.is_test_mode ?? null,
    cashRegisterSerialNumber: r.cash_register_serial_number || app.data.fiscalConfiguration?.cashRegisterSerialNumber || null,
    tseSerialNumber: r.tse_serial_number || null,
    tseTransactionNumber: r.tse_transaction_number ?? null,
    tseSignatureCounter: r.tse_signature_counter ?? null,
    tseStartedAt: isoToSwift(r.tse_started_at), tseFinishedAt: isoToSwift(r.tse_finished_at),
    tseSignature: r.tse_signature || null, tseProcessType: r.tse_process_type || null, tseProcessData: r.tse_process_data || null,
    lastSyncError: signed.error || signed.warning || null
  };
  const patch = {
    paymentRecords: [payment, ...(app.data.paymentRecords || [])],
    fiscalReceipts: [receipt, ...(app.data.fiscalReceipts || [])],
    ...extraPatch
  };
  const ok = await savePatch(patch, signed.state === "ready" || signed.state === "testMode" ? "Zahlung gespeichert und signiert." : "Zahlung gespeichert. Hinweis: " + (signed.error || "TSE-Ausfall"));
  return ok ? receipt : null;
}

async function submitPayment(tableID) {
  if (blockOperationalAction() || app.paying) return;
  bzReadPayDraft();
  const table = app.data.tables.find((item) => item.id === tableID);
  const method = bzPayMethods(true).find((m) => m.id === app.payMethodID);
  const open = Math.round(tableRemainingBalance(tableID) * 100) / 100;
  const gross = bzParseMoney(app.payDraft?.amount ?? open);
  if (!table || !method || open <= 0 || !activeCashDay()) return;
  if (gross <= 0 || gross > open + 0.004) { toast("Betrag prüfen", "Betrag muss zwischen 0,01 und dem offenen Betrag liegen.", "error"); return; }
  const tip = (bzIsVoucher(method) || bzIsInvoice(method)) ? 0 : Math.max(0, bzParseMoney(app.payDraft?.tip));
  const paymentExtra = {};
  let vouchers = null;
  if (bzIsVoucher(method)) {
    const voucher = bzFindVoucher(app.payDraft?.voucher, gross);
    if (!voucher) { toast("Gutschein", "Gutschein ungültig oder Restwert zu niedrig.", "error"); return; }
    vouchers = structuredClone(app.data.vouchers);
    const v = vouchers.find((item) => item.id === voucher.id);
    v.remainingBalance = Math.round((Number(v.remainingBalance) - gross) * 100) / 100;
    if (v.remainingBalance <= 0.004) { v.remainingBalance = 0; v.isActive = false; }
    paymentExtra.voucherCode = String(voucher.code).toUpperCase();
  }
  if (bzIsInvoice(method)) {
    const company = (app.data.companies || []).find((c) => c.id === app.payDraft?.company) || (app.data.companies || [])[0];
    if (!company) return;
    Object.assign(paymentExtra, { companyID: company.id, companyName: company.name, isInvoicePaid: false });
  }
  const isFull = Math.abs(gross - open) < 0.005;
  const name = table.number ? `${table.name} · ${table.number}` : table.name;
  const lineItems = [{ id: uuid(), name: `${isFull ? "Zahlung" : "Teilzahlung"} ${name}`, quantity: 1, unitPrice: gross, taxRate: 0, itemKind: "product" }];
  if (tip > 0) lineItems.push({ id: uuid(), name: "Trinkgeld", quantity: 1, unitPrice: tip, taxRate: 0, itemKind: "product" });
  const paidAmounts = { ...(app.data.tablePaidAmounts || {}) };
  let extraPatch;
  if (isFull) {
    const tables = structuredClone(app.data.tables);
    const t = tables.find((item) => item.id === tableID);
    t.guests = 0; t.status = "reinigen"; t.statusChangedAt = swiftDate();
    const reservations = structuredClone(app.data.reservations);
    reservations.forEach((item) => { if (item.tableID === tableID && item.status === "Platziert") item.status = "Beendet"; });
    delete paidAmounts[tableID];
    extraPatch = {
      tables, reservations,
      tableOrders: { ...(app.data.tableOrders || {}), [tableID]: [] },
      tableSaleItems: { ...(app.data.tableSaleItems || {}), [tableID]: [] },
      tableRevenue: { ...(app.data.tableRevenue || {}), [tableID]: 0 },
      tablePaidAmounts: paidAmounts
    };
  } else {
    paidAmounts[tableID] = Math.round((Number(paidAmounts[tableID] || 0) + gross) * 100) / 100;
    extraPatch = { tablePaidAmounts: paidAmounts };
  }
  if (vouchers) extraPatch.vouchers = vouchers;
  const button = document.querySelector('[data-modal-action="submit-payment"]');
  if (button) { button.disabled = true; button.textContent = "Wird signiert …"; }
  app.paying = true;
  try {
    const receipt = await bzRecordSale({ source: "Tisch", sourceName: name, lineItems, gross, tip, method, extraPatch, paymentExtra });
    if (receipt) { app.payDraft = null; await bzShowReceipt(receipt, isFull ? tableID : null); }
    else if (button) { button.disabled = false; button.textContent = "Erneut versuchen"; }
  } finally {
    app.paying = false;
  }
}

async function bzShowReceipt(receipt, tableID = null) {
  const config = app.data.digitalReceiptConfiguration || {};
  let url = "";
  if (config.enabled !== false) {
    try {
      const guest = tableID ? app.data.reservations.find((item) => item.tableID === tableID && ["Platziert", "Beendet", "Abgeschlossen"].includes(item.status) && item.email) : null;
      const booking = app.data.onlineBookingConfiguration?.restaurant || {};
      const token = await rpc("publish_public_receipt", {
        p_restaurant_id: app.workspace.restaurantId,
        p_invoice_number: receipt.invoiceNumber,
        p_items: receipt.items.map((item) => ({ id: item.id, name: item.name, quantity: item.quantity, unit_price: item.unitPrice, tax_rate: item.taxRate, item_kind: item.itemKind })),
        p_gross_amount: receipt.grossAmount,
        p_payment_method_name: receipt.paymentMethodName,
        p_source_name: receipt.sourceName,
        p_restaurant_name: app.data.restaurantName || app.workspace.restaurantName || "",
        p_tip_link_url: config.tipLinkURL || "",
        p_guest_email: guest?.email || null,
        p_tse_serial_number: receipt.tseSerialNumber,
        p_tse_transaction_number: receipt.tseTransactionNumber,
        p_tse_signature_counter: receipt.tseSignatureCounter,
        p_tse_signature: receipt.tseSignature,
        p_cash_register_serial_number: receipt.cashRegisterSerialNumber,
        p_qr_code_data: receipt.tseProcessData,
        p_company_name: null,
        p_logo_data: null,
        p_restaurant_address: booking.address || null,
        p_restaurant_phone: booking.phone || null,
        p_restaurant_email: booking.email || null
      });
      if (token) url = `https://gastportal.haviko.de/?receipt=${String(token).toLowerCase()}`;
    } catch (error) {
      console.warn("Digitaler Beleg", error);
    }
  }
  openModal({
    eyebrow: "Bezahlt",
    title: receipt.invoiceNumber,
    body: `
      <div class="bz-paid">
        <span class="bz-paid-check">${bzIcon("check")}</span>
        <strong>${formatCurrency(receipt.grossAmount)} · ${escapeHTML(receipt.paymentMethodName)}</strong>
        <small>${receipt.fiscalizationState === "ready" ? "TSE-signiert" : receipt.fiscalizationState === "testMode" ? "Testmodus-Beleg" : "Ohne TSE-Signatur gespeichert (Ausfall wird dokumentiert)"}</small>
        ${url ? `<div class="bz-qr" id="bz-receipt-qr"></div><p class="bz-muted">Gast scannt den Code und bekommt die Rechnung aufs Handy.</p><a class="bz-link" href="${url}" target="_blank" rel="noopener">Beleg öffnen</a>` : `<p class="bz-muted">Die Rechnung findest du unter Berichte.</p>`}
      </div>`,
    footer: `<button class="primary" type="button" data-modal-action="close">Fertig</button>`
  });
  if (url) {
    for (let i = 0; i < 20 && !window.QRCode?.toDataURL; i++) await new Promise((r) => setTimeout(r, 150));
    const box = $("bz-receipt-qr");
    if (box && window.QRCode?.toDataURL) {
      const data = await window.QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: "#094038", light: "#ffffff" } });
      box.innerHTML = `<img src="${data}" alt="QR-Code zum Beleg">`;
    }
  }
}

function openOrder(tableID) {
  if (blockOperationalAction()) return;
  const table = app.data.tables.find((item) => item.id === tableID);
  if (!table) return;
  app.orderTableID = tableID;
  app.orderCart = [];
  app.orderSearch = "";
  renderOrderModal(table);
}

function bzOrderProducts() {
  const query = String(app.orderSearch || "").trim().toLowerCase();
  const products = app.data.products
    .filter((product) => product.isAvailable !== false)
    .filter((product) => !app.orderCategory || product.category === app.orderCategory)
    .filter((product) => !query || String(product.name).toLowerCase().includes(query))
    .sort((a, b) => (Number(a.sortOrder || 0) - Number(b.sortOrder || 0)) || String(a.name).localeCompare(String(b.name), "de"));
  if (!products.length) {
    return emptyHTML(query ? "Kein Produkt gefunden" : "Keine Produkte in dieser Kategorie", app.data.products.length ? "Ändere Kategorie oder Suchbegriff." : "Die Restaurantleitung kann im Produktbereich die ersten Artikel anlegen.");
  }
  const qty = {};
  app.orderCart.forEach((item) => { qty[item.productID] = (qty[item.productID] || 0) + Number(item.quantity); });
  const grid = app.orderMode === "grid";
  return `<div class="${grid ? "bz-pgrid" : "bz-plist"}">${products.map((product) => {
    const color = itemColor(product.colorName || app.data.categoryColors?.[product.category]);
    const badge = qty[product.id] ? `<span class="bz-qty">${qty[product.id]}</span>` : "";
    const icon = `<span class="bz-picon">${bzIcon(product.station === "Bar" || /getränk|drink/i.test(product.category) ? "tray" : "menu")}</span>`;
    return grid
      ? `<button class="bz-pcard" type="button" data-modal-action="add-cart" data-id="${escapeHTML(product.id)}" style="--pc:${color}">
          <span class="bz-prow">${icon}${badge}</span>
          <strong>${escapeHTML(product.name)}</strong>
          <span class="bz-pprice">${formatCurrency(product.price)}</span>
        </button>`
      : `<button class="bz-pline" type="button" data-modal-action="add-cart" data-id="${escapeHTML(product.id)}" style="--pc:${color}">
          ${icon}
          <span class="bz-lcopy"><strong>${escapeHTML(product.name)}</strong><small>${escapeHTML(product.category || "")}${product.station ? ` · ${escapeHTML(product.station)}` : ""}</small></span>
          ${badge}
          <span class="bz-pprice">${formatCurrency(product.price)}</span>
          <span class="bz-padd">${bzIcon("plus")}</span>
        </button>`;
  }).join("")}</div>`;
}

function renderOrderModal(table) {
  const categories = app.data.categories.filter((category) =>
    app.data.products.some((product) => product.category === category)
  );
  if (app.orderCategory && !categories.includes(app.orderCategory)) app.orderCategory = "";
  const cashDay = activeCashDay();
  const cartTotal = app.orderCart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  const counts = {};
  (app.data.tickets || []).forEach((ticket) => (ticket.lineItems || []).forEach((item) => {
    if (item.productID) counts[item.productID] = (counts[item.productID] || 0) + Number(item.quantity || 1);
  }));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])
    .map(([id]) => app.data.products.find((product) => product.id === id && product.isAvailable !== false))
    .filter(Boolean).slice(0, 6);
  const name = table.number ? `${table.name} ${table.number}` : table.name;
  openModal({
    eyebrow: table.area,
    title: name,
    body: `
      <div class="bz-order">
        <div class="bz-order-top">
          <label class="bz-search">${bzIcon("search")}<input id="order-search" type="search" placeholder="Produkt suchen" value="${escapeHTML(app.orderSearch || "")}" autocomplete="off"></label>
          <button class="bz-cartpill" type="button" data-modal-action="submit-order" ${app.orderCart.length && cashDay ? "" : "disabled"}>${bzIcon("tray")}<span>${formatCurrency(cartTotal)}</span></button>
        </div>
        ${top.length && !app.orderCategory && !app.orderSearch ? `
          <div class="bz-chips"><span class="bz-chiplabel">${bzIcon("flame")}Beliebt</span>
            ${top.map((product) => `<button class="bz-chip" type="button" data-modal-action="add-cart" data-id="${escapeHTML(product.id)}">${escapeHTML(product.name)}${bzIcon("plus")}</button>`).join("")}
          </div>` : ""}
        <div class="bz-chips">
          ${categories.map((category) => {
            const color = itemColor(app.data.categoryColors?.[category] || "blue");
            return `<button class="bz-cat ${app.orderCategory === category ? "on" : ""}" type="button" data-modal-action="order-cat" data-id="${escapeHTML(category)}" style="--cc:${color}"><i></i>${escapeHTML(category)}</button>`;
          }).join("")}
        </div>
        <div class="bz-seg wide">
          <button class="${app.orderMode === "grid" ? "" : "on"}" type="button" data-modal-action="order-mode" data-id="list">${bzIcon("menu")}<span>Liste</span></button>
          <button class="${app.orderMode === "grid" ? "on" : ""}" type="button" data-modal-action="order-mode" data-id="grid">${bzIcon("grid")}<span>Kacheln</span></button>
        </div>
        <div id="order-products">${bzOrderProducts()}</div>
        ${table.status !== "besetzt" ? `<div class="inline-alert"><strong>Gäste zuerst platzieren</strong><span>Platziere Gäste am Tisch, bevor du bonierst.</span></div>` : ""}
        ${cashDay ? "" : `<div class="inline-alert"><strong>Betriebstag geschlossen</strong><span>Öffne den Tag in den Einstellungen, bevor du bonierst.</span></div>`}
        ${cashDay && !sameDay(cashDay.businessDate) ? `<div class="inline-alert"><strong>Vortag noch offen</strong><span>Diese Bestellung wird dem Betriebstag ${escapeHTML(formatDate(cashDay.businessDate, { dateStyle: "medium" }))} zugeordnet.</span></div>` : ""}
        <div class="bz-bon">
          <small>Laufender Bon</small>
          ${app.orderCart.length ? app.orderCart.map((item) => `
            <div class="bz-bonrow"><span>${item.quantity}× ${escapeHTML(item.name)}${item.extras?.length ? `<small> · ${escapeHTML(item.extras.join(", "))}</small>` : ""}</span><strong>${formatCurrency(Number(item.price) * Number(item.quantity))}</strong><button class="bz-minus" type="button" data-modal-action="remove-cart" data-id="${item.productID}" aria-label="Eins entfernen">−</button></div>`).join("") : `<span class="bz-muted">Noch leer</span>`}
        </div>
      </div>`,
    footer: `
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary bz-green" type="button" data-modal-action="submit-order" ${app.orderCart.length && cashDay && table.status === "besetzt" ? "" : "disabled"}>Bonieren · ${formatCurrency(cartTotal)}</button>
    `
  });
  $("modal").classList.add("bz-order-modal");
}

function addCart(productID) {
  const product = app.data.products.find((item) => item.id === productID);
  const table = app.data.tables.find((item) => item.id === app.orderTableID);
  if (!product || !table) return;
  if (product.optionGroups?.length) {
    openProductOptions(product);
    return;
  }
  commitCartProduct(product, []);
}

function commitCartProduct(product, options) {
  const table = app.data.tables.find((item) => item.id === app.orderTableID);
  if (!product || !table) return;
  const extras = options.map((option) =>
    Number(option.priceDelta || 0)
      ? `${option.name} (+${formatCurrency(option.priceDelta)})`
      : option.name
  );
  const existing = app.orderCart.find(
    (item) => item.productID === product.id && JSON.stringify(item.extras || []) === JSON.stringify(extras)
  );
  if (existing) existing.quantity += 1;
  else {
    app.orderCart.push({
      id: uuid(),
      productID: product.id,
      name: product.name,
      station: product.station,
      price: Number(product.price) + options.reduce((sum, option) => sum + Number(option.priceDelta || 0), 0),
      quantity: 1,
      variants: [],
      extras,
      notes: "",
      allergens: product.allergens || [],
      itemKind: "product",
      taxRate: Number(product.taxRate || 19),
      voucherCode: null
    });
  }
  renderOrderModal(table);
}

function openProductOptions(product) {
  openModal({
    eyebrow: product.category,
    title: product.name,
    body: `
      <form id="product-options-form" data-id="${escapeHTML(product.id)}">
        ${(product.optionGroups || []).map((group) => `
          <fieldset class="option-group" data-group-id="${escapeHTML(group.id)}" data-min="${Number(group.minSelections || 0)}" data-max="${Number(group.maxSelections || 1)}">
            <legend>${escapeHTML(group.name)} ${Number(group.minSelections || 0) > 0 ? "<span>Erforderlich</span>" : "<span>Optional</span>"}</legend>
            ${(group.options || []).map((option) => `
              <label class="check">
                <input type="${Number(group.maxSelections || 1) === 1 ? "radio" : "checkbox"}" name="group-${group.id}" value="${escapeHTML(option.id)}">
                <span>${escapeHTML(option.name)}</span>
                <strong>${Number(option.priceDelta || 0) ? `+${formatCurrency(option.priceDelta)}` : ""}</strong>
              </label>`).join("")}
          </fieldset>`).join("")}
      </form>`,
    footer: `
      <button class="secondary" type="button" data-modal-action="order" data-id="${app.orderTableID}">Zurück</button>
      <button class="primary" type="button" data-modal-action="add-configured-cart" data-id="${escapeHTML(product.id)}">Hinzufügen</button>`
  });
}

function addConfiguredCart(productID) {
  const product = app.data.products.find((item) => item.id === productID);
  const form = $("product-options-form");
  if (!product || !form) return;
  const selected = [];
  for (const group of product.optionGroups || []) {
    const values = [...form.querySelectorAll(`[name="group-${group.id}"]:checked`)].map((input) => input.value);
    if (values.length < Number(group.minSelections || 0)) {
      toast("Auswahl fehlt", `Wähle bei „${group.name}“ mindestens ${group.minSelections} Option aus.`, "error");
      return;
    }
    selected.push(...(group.options || []).filter((option) => values.includes(option.id)));
  }
  commitCartProduct(product, selected);
}

function removeCart(productID) {
  const item = app.orderCart.find((entry) => entry.productID === productID);
  const table = app.data.tables.find((entry) => entry.id === app.orderTableID);
  if (!item || !table) return;
  item.quantity -= 1;
  if (item.quantity <= 0) app.orderCart = app.orderCart.filter((entry) => entry !== item);
  renderOrderModal(table);
}

async function submitOrder() {
  if (blockOperationalAction()) return;
  const table = app.data.tables.find((item) => item.id === app.orderTableID);
  if (!table || !app.orderCart.length || table.status !== "besetzt") return;
  const cashDay = activeCashDay();
  if (!cashDay) {
    toast("Betriebstag geschlossen", "Öffne zuerst den Betriebstag in den Einstellungen.", "error");
    return;
  }
  if (!sameDay(cashDay.businessDate)
      && !window.confirm("Der offene Betriebstag ist vom Vortag. Trotzdem auf diesen Tag bonieren?")) {
    return;
  }
  const tickets = structuredClone(app.data.tickets);
  const saleItems = structuredClone(app.data.tableSaleItems);
  saleItems[table.id] = [...(saleItems[table.id] || []), ...structuredClone(app.orderCart)];
  const grouped = Map.groupBy
    ? Map.groupBy(app.orderCart, (item) => item.station)
    : app.orderCart.reduce((map, item) => {
        const list = map.get(item.station) || [];
        list.push(item);
        map.set(item.station, list);
        return map;
      }, new Map());
  for (const [station, items] of grouped) {
    const ticketID = uuid();
    const createdAt = swiftDate();
    tickets.push({
      id: ticketID,
      table: table.number ? `${table.name} · ${table.number}` : table.name,
      station,
      items: items.map((item) => `${item.quantity}x ${item.name}`),
      status: "Neu",
      minutesWaiting: 0,
      createdAt,
      updatedAt: createdAt,
      area: table.area,
      guests: table.guests,
      orderNumber: `#${ticketID.slice(0, 6).toUpperCase()}`,
      serviceName: app.workspace.displayName,
      course: "Hauptgang",
      priority: "Normal",
      lineItems: items.map((item) => ({
        id: uuid(),
        productID: item.productID,
        name: item.name,
        quantity: item.quantity,
        variants: item.variants || [],
        extras: item.extras || [],
        notes: item.notes || "",
        allergens: item.allergens || [],
        status: "Offen"
      })),
      comments: [],
      isReorder: Boolean((saleItems[table.id] || []).length > app.orderCart.length),
      isDeferred: false,
      deferredAt: null
    });
  }
  if (await savePatch({ tickets, tableSaleItems: saleItems }, "Bestellung erfolgreich abgeschickt.")) {
    closeModal();
    navigate("tables");
  }
}

function hasReservationConflictWeb(tableID, time, durationMinutes = 105, excludingID = null) {
  if (!tableID) return false;
  const start = time.getTime();
  const end = start + durationMinutes * 60000;
  return app.data.reservations.some((item) => {
    if (item.id === excludingID || item.tableID !== tableID) return false;
    if (!["Geplant", "Zu bestätigen", "Platziert"].includes(item.status)) return false;
    const otherStart = dateFromSwift(item.time).getTime();
    const otherEnd = otherStart + 105 * 60000;
    return start < otherEnd && otherStart < end;
  });
}

function suggestTableWeb(guests, time, excludingID = null) {
  const candidates = app.data.tables.filter((table) =>
    !table.isPlaceholder && table.capacity >= guests && !hasReservationConflictWeb(table.id, time, 105, excludingID)
  );
  candidates.sort((a, b) => a.capacity - b.capacity || a.name.localeCompare(b.name, "de"));
  return candidates[0] || null;
}

function openReservationEditor(reservationID = null, initialTableID = null) {
  const reservation = app.data.reservations.find((item) => item.id === reservationID);
  const date = reservation ? dateFromSwift(reservation.time) : new Date(`${app.reservationDate}T18:00:00`);
  const tableOptions = app.data.tables
    .filter((table) => !table.isPlaceholder)
    .map((table) => `<option value="${escapeHTML(table.id)}" ${(reservation?.tableID || initialTableID) === table.id ? "selected" : ""}>${escapeHTML(table.number ? `${table.name} · ${table.number}` : table.name)} · ${escapeHTML(table.area)}</option>`)
    .join("");
  openModal({
    eyebrow: reservation ? "Bearbeiten" : "Neu",
    title: "Reservierung",
    body: `
      <form id="reservation-form" data-id="${reservation?.id || ""}">
        <label class="field"><span>Gastname</span><input id="reservation-name" value="${escapeHTML(reservation?.name || "")}" required></label>
        <div class="field-grid">
          <label class="field"><span>E-Mail</span><input id="reservation-email" type="email" value="${escapeHTML(reservation?.email || "")}"></label>
          <label class="field"><span>Telefon</span><input id="reservation-phone" type="tel" value="${escapeHTML(reservation?.phone || "")}"></label>
        </div>
        <div class="field-grid">
          <label class="field"><span>Datum</span><input id="reservation-form-date" type="date" value="${localDateInput(date)}" required></label>
          <label class="field"><span>Uhrzeit</span><input id="reservation-form-time" type="time" step="900" value="${date.toTimeString().slice(0, 5)}" required></label>
        </div>
        <div class="field-grid">
          <label class="field"><span>Personen</span><input id="reservation-guests" type="number" min="1" max="100" value="${Number(reservation?.guests || 2)}" required></label>
          <label class="field"><span>Tisch</span><select id="reservation-table"><option value="">Noch nicht zuweisen</option>${tableOptions}</select></label>
        </div>
        <p class="field-hint" id="reservation-conflict-hint"></p>
        <p class="field-hint" id="reservation-suggestion-hint"></p>
        <label class="field"><span>Geburtstag des Gasts (optional)</span><input id="reservation-birthday" type="date" value="${reservation?.guestBirthday ? localDateInput(dateFromSwift(reservation.guestBirthday)) : ""}"></label>
        <label class="field"><span>Adresse</span><input id="reservation-address" value="${escapeHTML([reservation?.street, reservation?.houseNumber].filter(Boolean).join(" "))}" placeholder="Straße und Hausnummer"></label>
        <div class="field-grid">
          <label class="field"><span>Postleitzahl</span><input id="reservation-postal" value="${escapeHTML(reservation?.postalCode || "")}"></label>
          <label class="field"><span>Ort</span><input id="reservation-city" value="${escapeHTML(reservation?.city || "")}"></label>
        </div>
        <label class="field"><span>Notiz</span><textarea id="reservation-notes" rows="3">${escapeHTML(reservation?.notes || "")}</textarea></label>
        <label class="field" id="reservation-preorder-field" style="display:none;"><span>Vorbestellung</span><textarea id="reservation-preorder" rows="3" placeholder="z. B. 10× Pizza Margherita, 5× Cola">${escapeHTML(reservation?.preOrderNotes || "")}</textarea></label>
      </form>
      <script>
        (() => {
          const guestsInput = document.getElementById("reservation-guests");
          const tableSelect = document.getElementById("reservation-table");
          const dateInput = document.getElementById("reservation-form-date");
          const timeInput = document.getElementById("reservation-form-time");
          const preorderField = document.getElementById("reservation-preorder-field");
          const conflictHint = document.getElementById("reservation-conflict-hint");
          const suggestionHint = document.getElementById("reservation-suggestion-hint");
          function sync() {
            const guests = Number(guestsInput.value || 0);
            preorderField.style.display = guests >= 8 ? "" : "none";
            const time = window.dateTimeFromInputs ? window.dateTimeFromInputs(dateInput.value, timeInput.value) : new Date(\`\${dateInput.value}T\${timeInput.value}\`);
            const excludingID = "${reservation?.id || ""}" || null;
            if (tableSelect.value && window.hasReservationConflictWeb && window.hasReservationConflictWeb(tableSelect.value, time, 105, excludingID)) {
              conflictHint.textContent = "Für diesen Tisch überschneidet sich bereits eine Reservierung.";
              conflictHint.style.color = "var(--red, #c83d4d)";
            } else {
              conflictHint.textContent = "";
            }
            if (!tableSelect.value && guests > 0 && window.suggestTableWeb) {
              const suggestion = window.suggestTableWeb(guests, time, excludingID);
              suggestionHint.textContent = suggestion ? \`Vorschlag: \${suggestion.name}\${suggestion.number ? " · " + suggestion.number : ""} (bis \${suggestion.capacity} Gäste)\` : "";
            } else {
              suggestionHint.textContent = "";
            }
          }
          guestsInput?.addEventListener("input", sync);
          tableSelect?.addEventListener("change", sync);
          dateInput?.addEventListener("change", sync);
          timeInput?.addEventListener("change", sync);
          sync();
        })();
      </script>`,
    footer: `
      ${reservation ? `<button class="danger" type="button" data-modal-action="cancel-reservation" data-id="${escapeHTML(reservation.id)}">Stornieren</button>` : ""}
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-reservation">Speichern</button>
    `
  });
}

async function saveReservation() {
  const form = $("reservation-form");
  if (!form?.reportValidity()) return;
  const tableID = $("reservation-table").value || null;
  if (!tableID && !window.confirm("Willst du die Reservierung wirklich ohne Tisch speichern?")) return;
  const reservations = structuredClone(app.data.reservations);
  const existing = reservations.find((item) => item.id === form.dataset.id);
  const table = app.data.tables.find((item) => item.id === tableID);
  const address = $("reservation-address").value.trim().split(/\s+/);
  const record = {
    id: existing?.id || uuid(),
    name: $("reservation-name").value.trim(),
    email: $("reservation-email").value.trim(),
    phone: $("reservation-phone").value.trim(),
    street: address.length > 1 ? address.slice(0, -1).join(" ") : address.join(" "),
    houseNumber: address.length > 1 ? address.at(-1) : "",
    postalCode: $("reservation-postal").value.trim(),
    city: $("reservation-city").value.trim(),
    notes: $("reservation-notes").value.trim(),
    preOrderNotes: $("reservation-preorder")?.value.trim() || null,
    guestBirthday: $("reservation-birthday").value ? swiftDate(new Date(`${$("reservation-birthday").value}T00:00:00`)) : (existing?.guestBirthday || null),
    tableID,
    table: table ? (table.number ? `${table.name} · ${table.number}` : table.name) : null,
    guests: Number($("reservation-guests").value),
    time: swiftDate(dateTimeFromInputs($("reservation-form-date").value, $("reservation-form-time").value)),
    status: existing?.status || "Geplant",
    createdBy: existing?.createdBy || app.workspace.displayName,
    source: existing?.source || "Mitarbeiter",
    receivedAt: existing?.receivedAt || swiftDate(),
    waitlistPosition: existing?.waitlistPosition || null
  };
  if (existing) Object.assign(existing, record);
  else reservations.push(record);
  if (await savePatch({ reservations }, existing ? "Reservierung wurde aktualisiert." : "Reservierung wurde angelegt.")) closeModal();
}

async function changeReservationStatus(reservationID, status) {
  const reservations = structuredClone(app.data.reservations);
  const reservation = reservations.find((item) => item.id === reservationID);
  if (!reservation) return;
  reservation.status = status;
  await savePatch({ reservations }, `Reservierung ist jetzt „${status}“.`);
  closeModal();
}

function openProductEditor(productID = null) {
  const product = app.data.products.find((item) => item.id === productID);
  const stations = app.data.stations.map((station) => `<option ${product?.station === station.name ? "selected" : ""}>${escapeHTML(station.name)}</option>`).join("");
  const categories = app.data.categories.map((category) => `<option ${product?.category === category ? "selected" : ""}>${escapeHTML(category)}</option>`).join("");
  openModal({
    eyebrow: product ? "Bearbeiten" : "Neu",
    title: "Produkt",
    body: `
      <form id="product-form" data-id="${product?.id || ""}">
        <label class="field"><span>Name</span><input id="product-name" value="${escapeHTML(product?.name || "")}" required></label>
        <div class="field-grid">
          <label class="field"><span>Kategorie</span><select id="product-category">${categories}</select></label>
          <label class="field"><span>Station</span><select id="product-station">${stations}</select></label>
        </div>
        <div class="field-grid">
          <label class="field"><span>Preis</span><input id="product-price" type="number" min="0" step="0.01" value="${Number(product?.price || 0)}" required></label>
          <label class="field"><span>Mehrwertsteuer</span><select id="product-tax"><option value="19" ${Number(product?.taxRate) === 19 ? "selected" : ""}>19 %</option><option value="7" ${Number(product?.taxRate) === 7 ? "selected" : ""}>7 %</option><option value="0" ${Number(product?.taxRate) === 0 ? "selected" : ""}>0 %</option></select></label>
        </div>
        <label class="field"><span>Beschreibung</span><textarea id="product-description">${escapeHTML(product?.productDescription || "")}</textarea></label>
        <label class="check"><input id="product-available" type="checkbox" ${product?.isAvailable !== false ? "checked" : ""}><span>Produkt ist verfügbar</span></label>
        <div class="review-block">
          <div class="section-header"><h3>Auswahl und Extras</h3><button class="row-button" type="button" data-modal-action="add-option-group">+ Gruppe</button></div>
          <div id="product-option-groups">
            ${(product?.optionGroups || []).map(optionGroupEditorHTML).join("")}
          </div>
          <p class="field-hint">Beispiele: Beilage, Garstufe oder „Pommes +1,00 €“.</p>
        </div>
      </form>`,
    footer: `
      ${product ? `<button class="danger" type="button" data-modal-action="delete-product" data-id="${escapeHTML(product.id)}">Löschen</button>` : ""}
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-product">Speichern</button>`
  });
}

function optionGroupEditorHTML(group = {}) {
  const groupID = group.id || uuid();
  return `
    <div class="option-group-editor" data-group-id="${groupID}">
      <div class="field-grid">
        <label class="field"><span>Gruppenname</span><input data-option-field="name" value="${escapeHTML(group.name || "")}" placeholder="z. B. Beilage" required></label>
        <label class="field"><span>Maximale Auswahl</span><input data-option-field="max" type="number" min="1" max="10" value="${Number(group.maxSelections || 1)}"></label>
      </div>
      <label class="check"><input data-option-field="required" type="checkbox" ${Number(group.minSelections || 0) > 0 ? "checked" : ""}><span>Auswahl erforderlich</span></label>
      <div data-options>
        ${(group.options || []).map(optionEditorHTML).join("")}
      </div>
      <div class="row-actions">
        <button class="row-button" type="button" data-modal-action="add-product-option" data-id="${groupID}">+ Option</button>
        <button class="row-button danger-text" type="button" data-modal-action="remove-option-group" data-id="${groupID}">Gruppe entfernen</button>
      </div>
    </div>`;
}

function optionEditorHTML(option = {}) {
  return `
    <div class="option-editor" data-option-id="${option.id || uuid()}">
      <input data-option-value="name" value="${escapeHTML(option.name || "")}" placeholder="Option" required>
      <input data-option-value="price" type="number" step="0.01" value="${Number(option.priceDelta || 0)}" aria-label="Aufpreis">
      <button class="row-button" type="button" data-modal-action="remove-product-option" aria-label="Option entfernen">−</button>
    </div>`;
}

function addOptionGroupEditor() {
  $("product-option-groups")?.insertAdjacentHTML("beforeend", optionGroupEditorHTML());
}

function addProductOptionEditor(groupID) {
  document
    .querySelector(`.option-group-editor[data-group-id="${groupID}"] [data-options]`)
    ?.insertAdjacentHTML("beforeend", optionEditorHTML());
}

function readProductOptionGroups() {
  return [...document.querySelectorAll(".option-group-editor")].map((group) => ({
    id: group.dataset.groupId,
    name: group.querySelector('[data-option-field="name"]').value.trim(),
    minSelections: group.querySelector('[data-option-field="required"]').checked ? 1 : 0,
    maxSelections: Number(group.querySelector('[data-option-field="max"]').value || 1),
    options: [...group.querySelectorAll(".option-editor")].map((option) => ({
      id: option.dataset.optionId,
      name: option.querySelector('[data-option-value="name"]').value.trim(),
      priceDelta: Number(option.querySelector('[data-option-value="price"]').value || 0)
    })).filter((option) => option.name)
  })).filter((group) => group.name && group.options.length);
}

async function saveProduct() {
  const form = $("product-form");
  if (!form?.reportValidity()) return;
  const products = structuredClone(app.data.products);
  const existing = products.find((item) => item.id === form.dataset.id);
  const product = {
    id: existing?.id || uuid(),
    name: $("product-name").value.trim(),
    category: $("product-category").value,
    station: $("product-station").value,
    price: Number($("product-price").value),
    isAvailable: $("product-available").checked,
    colorName: existing?.colorName || "mint",
    taxRate: Number($("product-tax").value),
    sku: existing?.sku || "",
    productDescription: $("product-description").value.trim(),
    allergens: existing?.allergens || [],
    sortOrder: Number(existing?.sortOrder || products.length),
    optionGroups: readProductOptionGroups()
  };
  if (existing) Object.assign(existing, product);
  else products.push(product);
  if (await savePatch({ products }, "Produkt wurde gespeichert.")) closeModal();
}

async function openCashDay(event) {
  event.preventDefault();
  const openingFloat = Number($("cash-day-float")?.value || 0);
  if (openingFloat < 0 || activeCashDay()) return;
  // Opens the SAME real cash_day_sessions row the App and the fiscal
  // backend use (open_cash_day RPC) instead of only writing a client-made
  // id into the shared JSON blob - a blob-only session had no server-side
  // row at all, so TSE receipts referencing it and the DSFinV-K export
  // (which reads the real table) would silently disagree with what the
  // dashboard showed as "open".
  let session;
  try {
    session = await rpc("open_cash_day", {
      p_restaurant_id: app.workspace.restaurantId,
      p_opening_float: openingFloat
    });
  } catch (error) {
    toast("Nicht geöffnet", friendlyError(error), "error");
    return;
  }
  const sessions = structuredClone(app.data.cashDaySessions || []);
  sessions.unshift({
    id: session.id,
    businessDate: swiftDate(new Date(session.business_date)),
    openedAt: swiftDate(new Date(session.opened_at)),
    openedBy: session.opened_by_name || app.workspace.displayName,
    openingFloat: Number(session.opening_float),
    status: "open",
    closedAt: null,
    closedBy: null,
    expectedCash: null,
    actualCash: null,
    closingNote: ""
  });
  if (await savePatch({ cashDaySessions: sessions }, "Betriebstag wurde geöffnet.")) renderSettings();
}

async function recordCashMovement(event) {
  event.preventDefault();
  const session = activeCashDay();
  const kind = $("cash-movement-kind")?.value;
  const amount = Number($("cash-movement-amount")?.value);
  const note = $("cash-movement-note")?.value.trim() || "";
  if (!session || !["deposit", "withdrawal"].includes(kind) || !Number.isFinite(amount) || amount <= 0) {
    toast("Nicht gebucht", "Prüfe Bewegungsart und Betrag.", "error");
    return;
  }
  const idempotencyKey = `web-cash-movement-${uuid()}`;
  let remoteMovement;
  try {
    remoteMovement = await rpc("record_cash_movement", {
      p_restaurant_id: app.workspace.restaurantId,
      p_cash_day_session_id: session.id,
      p_kind: kind,
      p_amount: amount,
      p_note: note,
      p_idempotency_key: idempotencyKey
    });
  } catch (error) {
    toast("Nicht gebucht", friendlyError(error), "error");
    return;
  }
  const movements = structuredClone(app.data.cashMovements || []);
  const movementID = remoteMovement?.id || idempotencyKey.replace("web-cash-movement-", "");
  if (!movements.some((movement) => movement.id === movementID)) {
    movements.push({
      id: movementID,
      cashDaySessionID: remoteMovement?.cash_day_session_id || session.id,
      kind: remoteMovement?.kind || kind,
      amount: Number(remoteMovement?.amount || amount),
      note: remoteMovement?.note || note,
      createdBy: remoteMovement?.created_by_name || app.workspace.displayName,
      createdAt: remoteMovement?.created_at ? swiftDate(new Date(remoteMovement.created_at)) : swiftDate()
    });
  }
  if (await savePatch({ cashMovements: movements }, "Kassenbewegung wurde gebucht.")) renderSettings();
}

async function closeCashDay(event) {
  event.preventDefault();
  const actualCash = Number($("cash-day-actual")?.value);
  const note = $("cash-day-note")?.value.trim() || "";
  const sessions = structuredClone(app.data.cashDaySessions || []);
  const session = sessions.find((item) => item.status === "open");
  if (!session || !Number.isFinite(actualCash) || actualCash < 0) {
    toast("Nicht abgeschlossen", "Prüfe den gezählten Kassenbestand.", "error");
    return;
  }
  const closingIssues = cashDayClosingIssues();
  if (closingIssues.length) {
    toast("Nicht abgeschlossen", closingIssues.join(" · "), "error");
    return;
  }
  let expectedCash = expectedCashForSession(session);
  try {
    const closedSession = await rpc("close_cash_day", {
      p_restaurant_id: app.workspace.restaurantId,
      p_cash_day_session_id: session.id,
      p_expected_cash: expectedCash,
      p_actual_cash: actualCash,
      p_note: note
    });
    expectedCash = Number(closedSession?.expected_cash ?? expectedCash);
  } catch (error) {
    // A session opened before this fix (or opened by a still-older client)
    // may have no matching real server-side row at all. Rather than
    // blocking closing entirely, fall back to the blob-only close so the
    // day can still be closed - but say so plainly, since that record then
    // has no real fiscal backing (no audit event, no DSFinV-K visibility).
    if (String(error?.message || "").includes("No open cash day session found")) {
      toast(
        "Ohne Server-Beleg abgeschlossen",
        "Für diesen Betriebstag gab es keinen echten Datensatz beim fiskalischen Backend (vermutlich vor diesem Fix geöffnet). Er wurde nur lokal abgeschlossen - das entspricht NICHT den DSFinV-K-Anforderungen für diesen Tag.",
        "error"
      );
    } else {
      toast("Nicht abgeschlossen", friendlyError(error), "error");
      return;
    }
  }
  session.status = "closed";
  session.closedAt = swiftDate();
  session.closedBy = app.workspace.displayName;
  session.expectedCash = expectedCash;
  session.actualCash = actualCash;
  session.closingNote = note;
  if (await savePatch({ cashDaySessions: sessions }, "Betriebstag wurde abgeschlossen.")) renderSettings();
}

async function deleteProduct(productID) {
  if (!window.confirm("Produkt wirklich löschen? Historische Bons bleiben erhalten.")) return;
  if (await savePatch({ products: app.data.products.filter((item) => item.id !== productID) }, "Produkt wurde gelöscht.")) closeModal();
}

function permissionEditorHTML(member, role) {
  const selected = new Set(member?.permissions || defaultPermissions(role));
  const manager = role === "Restaurantleitung";
  return `
    <div class="permission-list" id="member-permissions">
      ${teamPermissions.map(([id, title, explanation]) => `
        <label class="permission-row">
          <span><strong>${escapeHTML(title)}</strong><small>${escapeHTML(explanation)}</small></span>
          <span class="switch">
            <input type="checkbox" value="${id}" ${manager || selected.has(id) ? "checked" : ""} ${manager ? "disabled" : ""}>
            <span aria-hidden="true"></span>
          </span>
        </label>`).join("")}
    </div>`;
}

const ONBOARDING_STEPS = [
  { id: "login", title: "Anmeldung", detail: "Mit eigenem Anmeldenamen und Passwort einloggen." },
  { id: "tables", title: "Tischplan", detail: "Tische öffnen, Walk-ins platzieren, Reservierungen zuordnen." },
  { id: "orders", title: "Bestellungen aufnehmen", detail: "Bestellung anlegen und an die Küche senden." },
  { id: "kitchen", title: "Küchendisplay", detail: "Küchenbons verstehen, Status setzen, Allergien beachten." },
  { id: "payment", title: "Kasse & Zahlung", detail: "Zahlung erfassen, Trinkgeld, Rechnung abschließen." },
  { id: "shift", title: "Ein-/Ausstempeln", detail: "Eigene Schicht starten und beenden." },
  { id: "emergency", title: "Notfallkontakte", detail: "Wo Notfallkontakte und Fluchtwege zu finden sind." }
];

function onboardingChecklistHTML(memberID) {
  const completed = new Set(app.data.onboardingChecklistProgress?.[memberID] || []);
  return `
    <div class="section-heading"><div><p class="eyebrow">Einarbeitung</p><h3>${completed.size} von ${ONBOARDING_STEPS.length} erledigt</h3></div></div>
    <div class="compact-list">
      ${ONBOARDING_STEPS.map((step) => `
        <label class="check">
          <input type="checkbox" ${completed.has(step.id) ? "checked" : ""} onchange="toggleOnboardingStep('${memberID}', '${step.id}', this.checked)">
          <span><strong>${escapeHTML(step.title)}</strong><br><small class="muted">${escapeHTML(step.detail)}</small></span>
        </label>`).join("")}
    </div>`;
}

async function toggleOnboardingStep(memberID, stepID, checked) {
  const progress = structuredClone(app.data.onboardingChecklistProgress || {});
  const steps = new Set(progress[memberID] || []);
  if (checked) steps.add(stepID);
  else steps.delete(stepID);
  progress[memberID] = [...steps];
  await savePatch({ onboardingChecklistProgress: progress }, "Einarbeitung wurde aktualisiert.");
}

function openMemberEditor(memberID = null) {
  const member = app.data.team.find((item) => item.id === memberID);
  const role = member?.role || "Service";
  openModal({
    eyebrow: "Geschützter Zugang",
    title: member ? "Mitarbeiter bearbeiten" : "Mitarbeiter anlegen",
    body: `
      <form id="member-form" data-id="${member?.id || ""}" data-login-name="${escapeHTML(member?.username || member?.name || "")}">
        <label class="field"><span>Name</span><input id="member-name" value="${escapeHTML(member?.name || "")}" required></label>
        <label class="field"><span>Rolle</span><select id="member-role"><option ${role === "Restaurantleitung" ? "selected" : ""}>Restaurantleitung</option><option ${role === "Service" ? "selected" : ""}>Service</option><option ${role === "Management" ? "selected" : ""}>Management</option><option ${role === "Küche" ? "selected" : ""}>Küche</option><option ${role === "Bar" ? "selected" : ""}>Bar</option></select></label>
        ${member
          ? `<label class="field"><span>Neues Passwort (optional)</span><input id="member-password" type="password" minlength="8" autocomplete="new-password"></label>`
          : `<label class="field"><span>E-Mail</span><input id="member-email" type="email" inputmode="email" autocomplete="off" maxlength="254" required placeholder="name@beispiel.de"></label>
             <p class="field-hint">Das Teammitglied bekommt einen Einladungscode per E-Mail und legt sein Passwort selbst fest. Dabei entsteht seine haviko. ID oder sein bestehendes Konto wird verbunden.</p>`}
        <label class="field"><span>Telefon</span><input id="member-phone" type="tel" value="${escapeHTML(member?.phone || "")}"></label>
        <label class="check"><input id="member-active" type="checkbox" ${member?.isActive !== false ? "checked" : ""}><span>Zugang ist aktiv</span></label>
        <p class="field-hint">Der Name ist gleichzeitig der eindeutige Anmeldename. Groß- und Kleinschreibung werden nicht unterschieden. Passwörter werden ausschließlich als sicherer Hash gespeichert.</p>
        ${member ? `<div id="member-invite-status" class="member-invite" data-login-name="${escapeHTML(member.username || member.name)}" hidden></div>` : ""}
        <div id="member-permission-editor">${permissionEditorHTML(member, role)}</div>
      </form>
      ${member ? onboardingChecklistHTML(member.id) : ""}`,
    footer: `${member ? `<button class="danger" type="button" data-modal-action="delete-member" data-id="${escapeHTML(member.id)}">Mitarbeiter löschen</button>` : ""}<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="save-member">${member ? "Speichern" : "Zugang erstellen"}</button>`
  });
  $("member-role")?.addEventListener("change", () => {
    $("member-permission-editor").innerHTML =
      permissionEditorHTML(null, $("member-role").value);
  });
  if (member) loadMemberInviteStatus(member.username || member.name);
}

// Einladung und HAVIKO ID eines Teammitglieds (nur für die Leitung, ohne Codes und Adressen).
async function loadMemberInviteStatus(loginName) {
  const box = $("member-invite-status");
  if (!box || !canManage()) return;
  let rows = [];
  try {
    rows = await rpc("restaurant_member_haviko_status", { p_restaurant_id: app.workspace.restaurantId });
  } catch {
    return;
  }
  if (!Array.isArray(rows) || $("member-invite-status") !== box) return;
  const entry = rows.find((item) => String(item.username).localeCompare(String(loginName), "de", { sensitivity: "base" }) === 0);
  if (!entry) return;
  const invitation = {
    pending: ["orange", "Einladung offen", "Der Code ist 24 Stunden gültig."],
    expired: ["red", "Einladung abgelaufen", "Sende eine neue Einladung, damit das Teammitglied sein Passwort festlegen kann."],
    not_sent: ["orange", "Noch nicht eingeladen", "Sende die Einladung, damit das Teammitglied sein Passwort festlegen kann."],
    accepted: ["green", "Einladung angenommen", "Das Teammitglied hat sein eigenes Passwort festgelegt."]
  }[entry.invitation];
  const canResend = ["pending", "expired", "not_sent"].includes(entry.invitation);
  box.innerHTML = `
    <div class="member-invite-row">
      <span class="member-invite-icon" aria-hidden="true">${bzIcon(entry.haviko_id ? "check" : "team")}</span>
      <span class="member-invite-copy">
        <strong>${entry.haviko_id ? "Mit haviko. ID verbunden" : "Noch keine haviko. ID verbunden"}</strong>
        <small>${invitation ? escapeHTML(invitation[2]) : "Anmeldung mit Restaurant-Kennung, Benutzername und Passwort."}</small>
      </span>
      ${invitation ? `<span class="badge ${invitation[0]}">${escapeHTML(invitation[1])}</span>` : ""}
    </div>
    ${canResend ? `<button class="secondary member-invite-button" type="button" data-modal-action="resend-member-invite" data-id="${escapeHTML(entry.username)}">${entry.invitation === "not_sent" ? "Einladung senden" : "Einladung erneut senden"}</button>` : ""}`;
  box.hidden = false;
}

async function sendMemberInvitation(loginName, memberName) {
  await ensureSession();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/team-member-invite-email`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ restaurantCode: app.workspace.restaurantCode, username: loginName, memberName })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.sent !== true) {
    if (response.status === 429) throw new Error("Zu viele Einladungen in kurzer Zeit. Bitte versuche es später erneut.");
    if (response.status === 409) throw new Error("Für diesen Zugang kann gerade keine Einladung verschickt werden.");
    throw new Error("Die Einladung konnte nicht verschickt werden.");
  }
  return body;
}

async function resendMemberInvitation(loginName, button) {
  if (button) button.disabled = true;
  try {
    await sendMemberInvitation(loginName, loginName);
    toast("Einladung gesendet", "Das Teammitglied bekommt einen neuen Code per E-Mail. Ältere Codes gelten nicht mehr.");
    loadMemberInviteStatus(loginName);
  } catch (error) {
    toast("Einladung nicht gesendet", friendlyError(error), "error");
  } finally {
    if (button) button.disabled = false;
  }
}

// Zufälliges Übergangspasswort für neue Zugänge: wird nie angezeigt und gilt nur, bis das Teammitglied
// mit dem Einladungscode sein eigenes Passwort festlegt (must_change_password).
function temporaryMemberPassword() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function openScheduledShiftEditor(shiftID = null, presetMemberID = null, presetDate = null) {
  if (!canManage()) return;
  const existing = shiftID ? app.data.scheduledShifts.find((item) => item.id === shiftID) : null;
  let start = existing ? dateFromSwift(existing.start) : new Date();
  let end = existing ? dateFromSwift(existing.end) : new Date(start.getTime() + 4 * 60 * 60 * 1000);
  if (!existing) {
    if (presetDate) {
      const [year, month, dayOfMonth] = presetDate.split("-").map(Number);
      start = new Date(year, month - 1, dayOfMonth, 17, 0, 0, 0);
    } else {
      start.setMinutes(Math.ceil(start.getMinutes() / 15) * 15, 0, 0);
    }
    end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  }
  openModal({
    eyebrow: "Dienstplan",
    title: existing ? "Schicht bearbeiten" : "Schicht planen",
    body: `
      <form id="scheduled-shift-form" data-id="${existing?.id || ""}">
        <label class="field"><span>Mitarbeiter</span><select id="scheduled-shift-member" required>
          <option value="">Bitte auswählen</option>
          ${app.data.team.filter((member) => member.isActive !== false).map((member) => `<option value="${escapeHTML(member.id)}" ${(existing?.memberID || presetMemberID) === member.id ? "selected" : ""}>${escapeHTML(member.name)} · ${escapeHTML(member.role)}</option>`).join("")}
        </select></label>
        <div class="field-grid">
          <label class="field"><span>Beginn</span><input id="scheduled-shift-start" type="datetime-local" step="900" value="${localDateInput(start)}T${start.toTimeString().slice(0, 5)}" required></label>
          <label class="field"><span>Ende</span><input id="scheduled-shift-end" type="datetime-local" step="900" value="${localDateInput(end)}T${end.toTimeString().slice(0, 5)}" required></label>
        </div>
        <label class="field"><span>Notiz</span><textarea id="scheduled-shift-note" rows="3">${escapeHTML(existing?.note || "")}</textarea></label>
      </form>`,
    footer: `
      ${existing ? `<button class="danger" type="button" data-modal-action="delete-scheduled-shift" data-id="${escapeHTML(existing.id)}">Löschen</button>` : ""}
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-scheduled-shift">Speichern</button>`
  });
}

async function saveScheduledShift() {
  if (!canManage()) return;
  const form = $("scheduled-shift-form");
  if (!form?.reportValidity()) return;
  const member = app.data.team.find((item) => item.id === $("scheduled-shift-member").value);
  const start = new Date($("scheduled-shift-start").value);
  const end = new Date($("scheduled-shift-end").value);
  if (!member || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    toast("Nicht gespeichert", "Bitte prüfe Mitarbeiter, Beginn und Ende.", "error");
    return;
  }
  const existingID = form.dataset.id || null;
  const shift = {
    id: existingID || uuid(),
    memberID: member.id,
    memberName: member.name,
    start: swiftDate(start),
    end: swiftDate(end),
    note: $("scheduled-shift-note").value.trim(),
    createdBy: app.workspace.displayName,
    updatedAt: swiftDate()
  };
  const scheduledShifts = existingID
    ? app.data.scheduledShifts.map((item) => (item.id === existingID ? shift : item))
    : [...app.data.scheduledShifts, shift];
  if (await savePatch(
    { scheduledShifts },
    existingID ? "Schicht wurde aktualisiert." : "Schicht wurde eingeplant."
  )) closeModal();
}

async function deleteScheduledShift(shiftID) {
  if (!canManage() || !window.confirm("Diese Schicht wirklich löschen?")) return;
  const scheduledShifts = app.data.scheduledShifts.filter((item) => item.id !== shiftID);
  if (await savePatch({ scheduledShifts }, "Schicht wurde gelöscht.")) closeModal();
}

async function saveMember() {
  const form = $("member-form");
  if (!form?.reportValidity()) return;
  const memberID = form.dataset.id || null;
  const previousLoginName = form.dataset.loginName;
  const roleTitle = $("member-role").value;
  const member = {
    id: memberID || uuid(),
    name: $("member-name").value.trim(),
    role: roleTitle,
    phone: $("member-phone").value.trim(),
    username: $("member-name").value.trim(),
    isActive: $("member-active")?.checked !== false,
    permissions: roleTitle === "Restaurantleitung"
      ? defaultPermissions(roleTitle)
      : [...form.querySelectorAll("#member-permissions input:checked")].map((input) => input.value)
  };
  if (memberID && String(previousLoginName).localeCompare(String(app.workspace.username), "de", { sensitivity: "base" }) === 0 && member.isActive === false) {
    toast("Nicht gespeichert", "Du kannst deinen eigenen Zugang nicht deaktivieren.", "error");
    return;
  }
  const nextTeam = memberID
    ? app.data.team.map((item) => item.id === memberID ? member : item)
    : [...app.data.team, member];
  const activeManagers = nextTeam.filter((item) =>
    item.role === "Restaurantleitung" && item.isActive !== false
  ).length;
  if (activeManagers === 0) {
    toast("Nicht gespeichert", "Mindestens eine aktive Restaurantleitung muss erhalten bleiben.", "error");
    return;
  }
  if (app.data.team.some((item) =>
    item.id !== memberID &&
    String(item.name).localeCompare(member.name, "de", { sensitivity: "base" }) === 0
  ) || app.data.stations.some((item) =>
    String(item.accessUsername || item.name).localeCompare(member.name, "de", { sensitivity: "base" }) === 0
  ) || app.data.devices.some((item) =>
    String(item.loginName || item.name).localeCompare(member.name, "de", { sensitivity: "base" }) === 0
  )) {
    toast("Name bereits vergeben", "Jeder Anmeldename muss im Restaurant eindeutig sein.", "error");
    return;
  }
  const email = memberID ? "" : String($("member-email")?.value || "").trim().toLowerCase();
  if (!memberID && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) {
    toast("Nicht gespeichert", "Bitte gib eine gültige E-Mail-Adresse für die Einladung ein.", "error");
    return;
  }
  try {
    if (memberID) {
      await rpc("update_restaurant_credential_identity", {
        target_restaurant_id: app.workspace.restaurantId,
        previous_username: previousLoginName,
        member_name: member.name,
        member_password: $("member-password").value,
        member_role: stateRoleToDatabaseRole[roleTitle]
      });
    } else {
      await rpc("upsert_restaurant_credential", {
        target_restaurant_id: app.workspace.restaurantId,
        member_username: member.username,
        member_password: temporaryMemberPassword(),
        member_display_name: member.name,
        member_role: stateRoleToDatabaseRole[roleTitle],
        member_email: email,
        member_must_change_password: true
      });
    }
    await rpc("set_restaurant_member_profile_edit_permission", {
      target_restaurant_id: app.workspace.restaurantId,
      member_username: member.username,
      is_enabled: member.permissions.includes("editOwnProfile")
    });
    if (!memberID) {
      if (!await savePatch({ team: nextTeam }, "Mitarbeiterzugang wurde erstellt.")) return;
      closeModal();
      try {
        await sendMemberInvitation(member.username, member.name);
        toast("Einladung gesendet", `${member.name} bekommt einen Einladungscode an ${email} und legt das Passwort selbst fest.`);
      } catch (error) {
        toast("Zugang erstellt, Einladung nicht gesendet", `${friendlyError(error)} Du kannst die Einladung im Profil erneut senden.`, "error");
      }
      return;
    }
    if (await savePatch({ team: nextTeam }, "Mitarbeiter wurde aktualisiert.")) closeModal();
  } catch (error) {
    toast("Zugang nicht gespeichert", friendlyError(error), "error");
  }
}

async function deleteMember(memberID) {
  const member = app.data.team.find((item) => item.id === memberID);
  if (!member) return;
  const managerCount = app.data.team.filter((item) => item.role === "Restaurantleitung").length;
  if (member.role === "Restaurantleitung" && managerCount <= 1) {
    toast("Nicht möglich", "Die letzte Restaurantleitung kann nicht gelöscht werden.", "error");
    return;
  }
  if (String(member.username).localeCompare(String(app.workspace.username), "de", { sensitivity: "base" }) === 0) {
    toast("Nicht möglich", "Der aktuell angemeldete Zugang kann hier nicht gelöscht werden.", "error");
    return;
  }
  if (!window.confirm(`Mitarbeiterzugang „${member.name}“ endgültig löschen?`)) return;
  try {
    await rpc("delete_restaurant_credential", {
      target_restaurant_id: app.workspace.restaurantId,
      member_username: member.username || member.name
    });
    if (await savePatch(
      { team: app.data.team.filter((item) => item.id !== memberID) },
      "Mitarbeiterzugang wurde gelöscht."
    )) closeModal();
  } catch (error) {
    toast("Mitarbeiter nicht gelöscht", friendlyError(error), "error");
  }
}

function openDeviceEditor(deviceID = null) {
  const device = app.data.devices.find((item) => item.id === deviceID);
  const kind = device?.kind || "Bonier-Tablet";
  const digitalStations = app.data.stations.filter(
    (station) => station.defaultMode === "digital" && station.isActive !== false
  );
  openModal({
    eyebrow: "Geschützter Gerätezugang",
    title: device ? "Gerät bearbeiten" : "Gerät anlegen",
    body: `
      <form id="device-form" data-id="${device?.id || ""}" data-login-name="${escapeHTML(device?.loginName || device?.name || "")}">
        <label class="field"><span>Gerätename</span><input id="device-name" value="${escapeHTML(device?.name || "")}" required></label>
        <label class="field"><span>Gerätetyp</span>
          <select id="device-kind">
            <option value="Bonier-Tablet" ${kind === "Bonier-Tablet" ? "selected" : ""}>Kasse</option>
            <option value="Küchenanzeige" ${kind === "Küchenanzeige" ? "selected" : ""}>Digitales Stationsdisplay</option>
          </select>
        </label>
        <label class="field" id="device-station-field"><span>Digitale Station</span>
          <select id="device-station">
            <option value="">Bitte auswählen</option>
            ${digitalStations.map((station) => `<option value="${escapeHTML(station.id)}" ${device?.stationID === station.id ? "selected" : ""}>${escapeHTML(station.name)}</option>`).join("")}
          </select>
        </label>
        <label class="field"><span>${device ? "Neues Passwort (optional)" : "Gerätepasswort"}</span><input id="device-password" type="password" minlength="6" autocomplete="new-password" ${device ? "" : "required"}></label>
        <div class="notice-card">
          <strong>Anmeldung am Gerät</strong>
          <p>Restaurantkennung, Gerätename und Gerätepasswort öffnen direkt die passende Oberfläche. Der Anmeldename ändert sich automatisch mit dem Gerätenamen.</p>
        </div>
      </form>`,
    footer: `
      ${device ? `<button class="danger" type="button" data-modal-action="delete-device" data-id="${escapeHTML(device.id)}">Gerät löschen</button>` : ""}
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-device">Speichern</button>`
  });
  updateDeviceStationVisibility();
  $("device-kind")?.addEventListener("change", updateDeviceStationVisibility);
}

function updateDeviceStationVisibility() {
  const isKitchen = $("device-kind")?.value === "Küchenanzeige";
  $("device-station-field")?.classList.toggle("hidden", !isKitchen);
  if ($("device-station")) $("device-station").required = isKitchen;
}

async function saveDevice() {
  const form = $("device-form");
  if (!form?.reportValidity()) return;
  const deviceID = form.dataset.id || null;
  const previousLoginName = form.dataset.loginName;
  const name = $("device-name").value.trim();
  const kind = $("device-kind").value;
  const stationID = kind === "Küchenanzeige" ? $("device-station").value : null;
  const password = $("device-password").value;
  const duplicate =
    app.data.team.some((item) =>
      String(item.name).localeCompare(name, "de", { sensitivity: "base" }) === 0
    ) ||
    app.data.stations.some((item) =>
      String(item.accessUsername || item.name).localeCompare(name, "de", { sensitivity: "base" }) === 0
    ) ||
    app.data.devices.some((item) =>
      item.id !== deviceID &&
      String(item.loginName || item.name).localeCompare(name, "de", { sensitivity: "base" }) === 0
    );
  if (duplicate) {
    toast("Name bereits vergeben", "Mitarbeiter, Stationen und Geräte benötigen eindeutige Anmeldenamen.", "error");
    return;
  }

  const devices = structuredClone(app.data.devices);
  const existing = devices.find((item) => item.id === deviceID);
  const device = existing || {
    id: uuid(),
    createdAt: swiftDate()
  };
  device.name = name;
  device.loginName = name;
  device.kind = kind;
  device.stationID = stationID || null;

  try {
    if (existing) {
      await rpc("update_restaurant_credential_identity", {
        target_restaurant_id: app.workspace.restaurantId,
        previous_username: previousLoginName,
        member_name: name,
        member_password: password,
        member_role: kind === "Küchenanzeige" ? "kitchen" : "service"
      });
    } else {
      await rpc("upsert_restaurant_credential", {
        target_restaurant_id: app.workspace.restaurantId,
        member_username: name,
        member_password: password,
        member_display_name: `Gerät · ${name}`,
        member_role: kind === "Küchenanzeige" ? "kitchen" : "service"
      });
      devices.push(device);
    }
    if (await savePatch({ devices }, "Gerätezugang wurde gespeichert.")) closeModal();
  } catch (error) {
    toast("Gerät nicht gespeichert", friendlyError(error), "error");
  }
}

async function deleteDevice(deviceID) {
  const device = app.data.devices.find((item) => item.id === deviceID);
  if (!device || !window.confirm(`Gerätezugang „${device.name}“ endgültig löschen?`)) return;
  try {
    await rpc("delete_restaurant_credential", {
      target_restaurant_id: app.workspace.restaurantId,
      member_username: device.loginName || device.name
    });
    if (await savePatch(
      { devices: app.data.devices.filter((item) => item.id !== deviceID) },
      "Gerätezugang wurde gelöscht."
    )) closeModal();
  } catch (error) {
    toast("Gerät nicht gelöscht", friendlyError(error), "error");
  }
}

function openTableEditor() {
  const areaOptions = app.data.areas.map((area) => `<option>${escapeHTML(area)}</option>`).join("");
  openModal({
    eyebrow: "Tischplan",
    title: "Tisch anlegen",
    body: `
      <form id="table-form">
        <div class="field-grid"><label class="field"><span>Name</span><input id="table-name" value="Tisch" required></label><label class="field"><span>Nummer</span><input id="table-number" required></label></div>
        <label class="field"><span>Bereich</span><input id="table-area" list="areas-list" required><datalist id="areas-list">${areaOptions}</datalist></label>
        <div class="field-grid"><label class="field"><span>Kapazität</span><input id="table-capacity" type="number" min="1" max="100" value="4" required></label><label class="field"><span>Form</span><select id="table-shape"><option value="rectangle">Rechteck</option><option value="square">Quadrat</option><option value="round">Rund</option><option value="oval">Oval</option></select></label></div>
        <label class="check"><input id="table-online" type="checkbox"><span>Dieser Tisch kann online gebucht werden.</span></label>
      </form>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="save-table">Speichern</button>`
  });
}

async function saveTable() {
  const form = $("table-form");
  if (!form) return;
  const requiredFields = [...form.querySelectorAll("[required]")];
  const missingField = requiredFields.find((field) => !String(field.value || "").trim());
  if (missingField) {
    missingField.focus();
    toast("Angabe fehlt", "Bitte fülle alle Pflichtfelder aus.", "error");
    return;
  }
  const area = $("table-area").value.trim();
  const table = {
    id: uuid(),
    name: $("table-name").value.trim(),
    number: $("table-number").value.trim(),
    area,
    guests: 0,
    status: "frei",
    capacity: Number($("table-capacity").value),
    isOnlineBookable: $("table-online").checked,
    isPlaceholder: false,
    positionX: null,
    positionY: null,
    width: 120,
    height: 90,
    shape: $("table-shape").value,
    colorName: "mint"
  };
  const areas = app.data.areas.includes(area) ? app.data.areas : [...app.data.areas, area];
  if (await savePatch({ tables: [...app.data.tables, table], areas }, "Tisch wurde angelegt.")) closeModal();
}

function openStationEditor(stationID = null) {
  const station = app.data.stations.find((item) => item.id === stationID);
  openModal({
    eyebrow: station ? "Bearbeiten" : "Neu",
    title: "Station",
    body: `
      <form id="station-form" data-id="${station?.id || ""}">
        <label class="field"><span>Name</span><input id="station-name" value="${escapeHTML(station?.name || "")}" required></label>
        <div class="field-grid"><label class="field"><span>Ausgabeweg</span><select id="station-mode"><option value="digital" ${station?.defaultMode === "digital" ? "selected" : ""}>Digitales Stationsdisplay</option><option value="print" ${station?.defaultMode === "print" ? "selected" : ""}>Bondruck</option></select></label><label class="field"><span>Warnung nach Minuten</span><input id="station-warning" type="number" min="1" max="120" value="${Number(station?.warningMinutes || 12)}"></label></div>
        <label class="check"><input id="station-active" type="checkbox" ${station?.isActive !== false ? "checked" : ""}><span>Station ist aktiv</span></label>
      </form>`,
    footer: `<button class="secondary" type="button" data-modal-action="close">Abbrechen</button><button class="primary" type="button" data-modal-action="save-station">Speichern</button>`
  });
}

function openAccountMenu() {
  openModal({
    eyebrow: roleTitles[app.workspace.role] || "haviko.",
    title: app.data.restaurantName,
    body: `
      <div class="detail-list">
        <div><span>Restaurantkennung</span><strong>${escapeHTML(app.workspace.restaurantCode)}</strong></div>
        <div><span>Angemeldet als</span><strong>${escapeHTML(app.workspace.displayName || app.workspace.username)}</strong></div>
        <div><span>Anmeldename</span><strong>${escapeHTML(app.workspace.username)}</strong></div>
      </div>
      <p class="modal-note">Geräte- und Druckerzugänge werden aus Sicherheitsgründen ausschließlich in der haviko.-App verwendet.</p>`,
    footer: `
      <button class="secondary" type="button" data-modal-action="copy-code">Kennung kopieren</button>
      <button class="secondary" type="button" data-modal-action="edit-name">Namen ändern</button>
      ${app.workspace.role === "restaurant_manager" ? `<button class="secondary" type="button" data-modal-action="change-password">Passwort ändern</button>` : ""}
      <button class="danger" type="button" data-modal-action="logout">Abmelden</button>`
  });
}

function openEditProfileName() {
  openModal({
    eyebrow: roleTitles[app.workspace.role] || "haviko.",
    title: "Namen ändern",
    body: `
      <form id="edit-name-form">
        <label class="field">
          <span>Name</span>
          <input id="edit-name-value" value="${escapeHTML(app.workspace.displayName || app.workspace.username)}" minlength="2" required>
        </label>
        <p class="form-error hidden" id="edit-name-error" role="alert"></p>
      </form>`,
    footer: `
      <button class="quiet" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-name">Speichern</button>`
  });
}

async function saveProfileName() {
  const input = $("edit-name-value");
  const error = $("edit-name-error");
  error.classList.add("hidden");
  const newName = input.value.trim();
  if (newName.length < 2) {
    error.textContent = "Bitte gib einen gültigen Namen ein.";
    error.classList.remove("hidden");
    return;
  }
  try {
    await rpc("update_restaurant_credential_identity", {
      target_restaurant_id: app.workspace.restaurantId,
      previous_username: app.workspace.username,
      member_name: newName,
      member_password: "",
      member_role: app.workspace.role
    });
    app.workspace.displayName = newName;
    $("sidebar-user-name").textContent = newName;
    toast("Gespeichert", "Dein Name wurde aktualisiert.", "success");
    closeModal();
  } catch (caught) {
    error.textContent = friendlyError(caught);
    error.classList.remove("hidden");
  }
}

function openChangePassword() {
  openModal({
    eyebrow: roleTitles[app.workspace.role] || "haviko.",
    title: "Passwort ändern",
    body: `
      <form id="change-password-form">
        <label class="field">
          <span>Aktuelles Passwort</span>
          <input id="change-password-current" type="password" autocomplete="current-password" required>
        </label>
        <label class="field">
          <span>Neues Passwort</span>
          <input id="change-password-new" type="password" autocomplete="new-password" minlength="10" required>
        </label>
        <label class="field">
          <span>Neues Passwort bestätigen</span>
          <input id="change-password-confirm" type="password" autocomplete="new-password" minlength="10" required>
        </label>
        <p class="form-error hidden" id="change-password-error" role="alert"></p>
      </form>`,
    footer: `
      <button class="quiet" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-password">Speichern</button>`
  });
}

async function saveProfilePassword() {
  const error = $("change-password-error");
  error.classList.add("hidden");
  const currentPassword = $("change-password-current").value;
  const newPassword = $("change-password-new").value;
  const confirmPassword = $("change-password-confirm").value;
  if (newPassword.length < 10) {
    error.textContent = "Das neue Passwort muss mindestens 10 Zeichen haben.";
    error.classList.remove("hidden");
    return;
  }
  if (newPassword !== confirmPassword) {
    error.textContent = "Die Passwörter stimmen nicht überein.";
    error.classList.remove("hidden");
    return;
  }
  try {
    await rpc("change_primary_owner_password", {
      p_restaurant_id: app.workspace.restaurantId,
      p_current_password: currentPassword,
      p_new_password: newPassword
    });
    toast("Gespeichert", "Dein Passwort wurde geändert.", "success");
    closeModal();
  } catch (caught) {
    error.textContent = friendlyError(caught);
    error.classList.remove("hidden");
  }
}

async function saveStation() {
  const form = $("station-form");
  if (!form?.reportValidity()) return;
  const stations = structuredClone(app.data.stations);
  const existing = stations.find((item) => item.id === form.dataset.id);
  const name = $("station-name").value.trim();
  const stationMode = $("station-mode").value;
  if (stations.some((item) =>
    item.id !== form.dataset.id &&
    String(item.name).localeCompare(name, "de", { sensitivity: "base" }) === 0
  ) || app.data.team.some((item) =>
    String(item.name).localeCompare(name, "de", { sensitivity: "base" }) === 0
  ) || app.data.devices.some((item) =>
    String(item.loginName || item.name).localeCompare(name, "de", { sensitivity: "base" }) === 0
  )) {
    toast("Name bereits vergeben", "Stations-, Mitarbeiter- und Gerätenamen müssen eindeutig sein.", "error");
    return;
  }
  let operatingMode = app.data.kitchenOperatingMode;
  if (!operatingModeSupports(operatingMode, stationMode)) {
    if (!window.confirm("Diese Station passt nicht zur aktuellen Ausgabeart. Auf „Kombiniert“ wechseln?")) return;
    operatingMode = "hybrid";
  }
  const station = {
    id: existing?.id || uuid(),
    name,
    icon: existing?.icon || "flame",
    defaultMode: stationMode,
    accessUsername: existing?.accessUsername || null,
    colorName: existing?.colorName || "orange",
    isActive: $("station-active").checked,
    warningMinutes: Number($("station-warning").value),
    printerID: existing?.printerID || null
  };
  if (existing) Object.assign(existing, station);
  else stations.push(station);
  if (await savePatch(
    { stations, kitchenOperatingMode: operatingMode },
    "Station wurde gespeichert."
  )) closeModal();
}

function openPrinterEditor(printerID = null) {
  const printer = app.data.printers.find((item) => item.id === printerID);
  const printStations = app.data.stations.filter((station) => station.defaultMode === "print");
  openModal({
    eyebrow: printer ? "Bearbeiten" : "Neu",
    title: "Drucker",
    body: `
      <form id="printer-form" data-id="${printer?.id || ""}">
        <label class="field"><span>Name</span><input id="printer-name" value="${escapeHTML(printer?.name || "")}" required></label>
        <label class="field"><span>IP-Adresse (WLAN)</span><input id="printer-endpoint" value="${escapeHTML(printer?.endpoint || "")}" placeholder="z. B. 192.168.1.50" ${printer && printer.transport !== "Netzwerk" ? "" : "required"}></label>
        <label class="field"><span>Bondruckprofil</span>
          <select id="printer-station">
            <option value="">Noch keiner Station zugeordnet</option>
            ${printStations.map((station) => `<option value="${escapeHTML(station.id)}" ${printer?.assignedStationID === station.id ? "selected" : ""}>${escapeHTML(station.name)}</option>`).join("")}
          </select>
        </label>
        <label class="check"><input id="printer-active" type="checkbox" ${printer?.isActive !== false ? "checked" : ""}><span>Drucker ist aktiv</span></label>
        ${printer && printer.transport !== "Netzwerk" ? `<p class="field-hint">Dieser Drucker wurde über ${escapeHTML(printer.transport === "Bluetooth" ? "Bluetooth" : "den internen Testdienst")} in der App eingerichtet - die Verbindung selbst lässt sich nur dort ändern.</p>` : ""}
      </form>`,
    footer: `
      ${printer ? `<button class="danger" type="button" data-modal-action="delete-printer" data-id="${escapeHTML(printer.id)}">Löschen</button>` : ""}
      <button class="secondary" type="button" data-modal-action="close">Abbrechen</button>
      <button class="primary" type="button" data-modal-action="save-printer">Speichern</button>`
  });
}

async function savePrinter() {
  const form = $("printer-form");
  if (!form?.reportValidity()) return;
  const printers = structuredClone(app.data.printers);
  const existing = printers.find((item) => item.id === form.dataset.id);
  const printer = {
    id: existing?.id || uuid(),
    name: $("printer-name").value.trim(),
    transport: existing?.transport || "Netzwerk",
    endpoint: $("printer-endpoint").value.trim(),
    assignedStationID: $("printer-station").value || null,
    connectionStatus: existing?.connectionStatus || "Unbekannt",
    paperStatus: existing?.paperStatus || "Papier vorhanden",
    isActive: $("printer-active").checked,
    printsReceiptsByDefault: existing?.printsReceiptsByDefault || false
  };
  if (existing) Object.assign(existing, printer);
  else printers.push(printer);
  if (await savePatch({ printers }, "Drucker wurde gespeichert.")) closeModal();
}

async function deletePrinter(printerID) {
  if (!window.confirm("Diesen Drucker wirklich löschen?")) return;
  const printers = app.data.printers.filter((item) => item.id !== printerID);
  if (await savePatch({ printers }, "Drucker wurde gelöscht.")) closeModal();
}

async function shiftAction(action) {
  const now = swiftDate();
  if (action === "start") {
    await savePatch({ activeShiftStart: now, activeBreakStart: null, accumulatedBreak: 0 }, "Schicht wurde gestartet.");
    return;
  }
  if (action === "break") {
    if (app.data.activeBreakStart) {
      const breakSeconds = Math.max(0, (dateFromSwift(now) - dateFromSwift(app.data.activeBreakStart)) / 1000);
      await savePatch({
        activeBreakStart: null,
        accumulatedBreak: Number(app.data.accumulatedBreak || 0) + breakSeconds
      }, "Pause wurde beendet.");
    } else {
      await savePatch({ activeBreakStart: now }, "Pause wurde gestartet.");
    }
    return;
  }
  if (action === "end" && app.data.activeShiftStart) {
    let breakDuration = Number(app.data.accumulatedBreak || 0);
    if (app.data.activeBreakStart) {
      breakDuration += Math.max(0, (dateFromSwift(now) - dateFromSwift(app.data.activeBreakStart)) / 1000);
    }
    const member = currentMember();
    const record = {
      id: uuid(),
      memberID: member?.id || null,
      start: app.data.activeShiftStart,
      end: now,
      breakDuration
    };
    await savePatch({
      activeShiftStart: null,
      activeBreakStart: null,
      accumulatedBreak: 0,
      shiftRecords: [...app.data.shiftRecords, record]
    }, "Schicht wurde beendet.");
  }
}

function handleViewClick(event) {
  const route = event.target.closest("[data-route]")?.dataset.route;
  if (route) {
    if ($("modal").open) closeModal();
    navigate(route);
    return;
  }
  const tableID = event.target.closest("[data-table-id]")?.dataset.tableId;
  if (tableID) return openTable(tableID);
  const reservationID = event.target.closest("[data-reservation-id]")?.dataset.reservationId;
  if (reservationID) return openReservationEditor(reservationID);
  const productID = event.target.closest("[data-product-id]")?.dataset.productId;
  if (productID) return openProductEditor(productID);
  const counterProductID = event.target.closest("[data-counter-product-id]")?.dataset.counterProductId;
  if (counterProductID) return addCounterProduct(counterProductID);
  const counterIncID = event.target.closest("[data-counter-inc-id]")?.dataset.counterIncId;
  if (counterIncID) return updateCounterCartItem(counterIncID, 1);
  const counterDecID = event.target.closest("[data-counter-dec-id]")?.dataset.counterDecId;
  if (counterDecID) return updateCounterCartItem(counterDecID, -1);
  const counterRemoveID = event.target.closest("[data-counter-remove-id]")?.dataset.counterRemoveId;
  if (counterRemoveID) return removeCounterCartItem(counterRemoveID);
  const stationID = event.target.closest("[data-station-id]")?.dataset.stationId;
  if (stationID) return openStationEditor(stationID);
  const printerID = event.target.closest("[data-printer-id]")?.dataset.printerId;
  if (printerID) return openPrinterEditor(printerID);
  const memberID = event.target.closest("[data-member-id]")?.dataset.memberId;
  if (memberID) return openMemberEditor(memberID);
  const deviceID = event.target.closest("[data-device-id]")?.dataset.deviceId;
  if (deviceID) return openDeviceEditor(deviceID);
  const guestID = event.target.closest("[data-guest-id]")?.dataset.guestId;
  if (guestID) return openGuestProfile(guestID);
  const cashDayID = event.target.closest("[data-cash-day-id]")?.dataset.cashDayId;
  if (cashDayID) return openCashDayReport(cashDayID);
  const shiftReportID = event.target.closest("[data-shift-report-id]")?.dataset.shiftReportId;
  if (shiftReportID) return openShiftReport(shiftReportID);
  const receiptID = event.target.closest("[data-receipt-id]")?.dataset.receiptId;
  if (receiptID) return openReceiptDetail(receiptID);
  const voucherID = event.target.closest("[data-voucher-id]")?.dataset.voucherId;
  if (voucherID) return openVoucherDetail(voucherID);
  const blockedPeriodID = event.target.closest("[data-blocked-period-remove]")?.dataset.blockedPeriodRemove;
  if (blockedPeriodID) return removeBlockedPeriod(blockedPeriodID);
  const chatConversationID = event.target.closest("[data-chat-conversation-id]")?.dataset.chatConversationId;
  if (chatConversationID) {
    app.chatConversationID = chatConversationID;
    renderTeamChat();
    return;
  }
  const billingMonth = event.target.closest("[data-action='download-billing-invoice']")?.dataset.month;
  if (billingMonth) return downloadBillingInvoice(billingMonth);
  const counterCategory = event.target.closest("[data-counter-category]")?.dataset.counterCategory;
  if (counterCategory) {
    app.counterCategory = counterCategory;
    renderCounter();
    return;
  }
  const area = event.target.closest("[data-area]")?.dataset.area;
  if (area) {
    app.tableArea = area;
    renderTables();
    return;
  }
  const productCat = event.target.closest("[data-product-cat]");
  if (productCat) { app.productCategory = productCat.dataset.productCat; renderProducts(); return; }
  const productToggle = event.target.closest("[data-product-toggle]")?.dataset.productToggle;
  if (productToggle) return toggleProductAvailability(productToggle);
  const resDay = event.target.closest("[data-res-day]")?.dataset.resDay;
  if (resDay !== undefined) {
    const d = new Date(`${app.reservationDate}T12:00:00`);
    if (Number(resDay) === 0) app.reservationDate = localDateInput(new Date());
    else { d.setDate(d.getDate() + Number(resDay)); app.reservationDate = localDateInput(d); }
    renderReservations();
    return;
  }
  const resMode = event.target.closest("[data-res-mode]")?.dataset.resMode;
  if (resMode) { app.reservationViewMode = resMode; renderReservations(); return; }
  const qrAccept = event.target.closest("[data-qr-accept]")?.dataset.qrAccept;
  if (qrAccept) return handleQrOrder(qrAccept, true);
  const qrDecline = event.target.closest("[data-qr-decline]")?.dataset.qrDecline;
  if (qrDecline) return handleQrOrder(qrDecline, false);
  const orderStage = event.target.closest("[data-order-stage]")?.dataset.orderStage;
  if (orderStage) { app.orderStage = orderStage; renderOrders(); return; }
  const collectID = event.target.closest("[data-ticket-collect]")?.dataset.ticketCollect;
  if (collectID) return bzUpdateTickets([collectID], "Serviert", "Abholung bestätigt.");
  const collectAll = event.target.closest("[data-ticket-collect-all]");
  if (collectAll) {
    const ids = app.data.tickets.filter((t) => t.orderNumber === collectAll.dataset.ticketCollectAll && t.table === collectAll.dataset.table && t.status === "Fertig").map((t) => t.id);
    return bzUpdateTickets(ids, "Serviert", "Alles abgeholt.");
  }
  const advanceID = event.target.closest("[data-ticket-advance]")?.dataset.ticketAdvance;
  if (advanceID) {
    const ticket = app.data.tickets.find((t) => t.id === advanceID);
    if (ticket) return bzUpdateTickets([advanceID], ticket.status === "Neu" ? "In Zubereitung" : "Fertig", ticket.status === "Neu" ? "Zubereitung gestartet." : "Als fertig gemeldet.");
  }
  const tableDay = event.target.closest("[data-table-day]")?.dataset.tableDay;
  if (tableDay !== undefined) {
    const next = bzTableDate();
    if (Number(tableDay) === 0) app.tableDate = null;
    else { next.setDate(next.getDate() + Number(tableDay)); app.tableDate = next.toISOString(); }
    renderTables();
    return;
  }
  const viewMode = event.target.closest("[data-view-mode]")?.dataset.viewMode;
  if (viewMode) {
    app.tableViewMode = viewMode;
    renderTables();
    return;
  }
  const teamViewMode = event.target.closest("[data-team-view-mode]")?.dataset.teamViewMode;
  if (teamViewMode) {
    app.teamViewMode = teamViewMode;
    renderTeam();
    return;
  }
  const settingsTab = event.target.closest("[data-settings-tab]")?.dataset.settingsTab;
  if (settingsTab) {
    app.settingsTab = settingsTab;
    renderSettings();
    return;
  }
  const weekOffset = event.target.closest("[data-week-offset]")?.dataset.weekOffset;
  if (weekOffset) {
    if (weekOffset === "today") app.scheduleWeekOffset = 0;
    else if (weekOffset === "next") app.scheduleWeekOffset = (app.scheduleWeekOffset || 0) + 1;
    else if (weekOffset === "prev") app.scheduleWeekOffset = (app.scheduleWeekOffset || 0) - 1;
    renderShifts();
    return;
  }
  const scheduleCell = event.target.closest("[data-schedule-cell]");
  if (scheduleCell) {
    openScheduledShiftEditor(
      scheduleCell.dataset.shiftId || null,
      scheduleCell.dataset.memberId,
      scheduleCell.dataset.date
    );
    return;
  }
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "add-table") openTableEditor();
  if (action === "add-reservation") openReservationEditor();
  if (action === "add-product") openProductEditor();
  if (action === "manage-categories") openCategoryManager();
  if (action === "counter-checkout") openCounterCheckout();
  if (action === "table-qr") openTableQrCodes();
  if (action === "voucher-settings") openVoucherSettings();
  if (action?.startsWith("ext-")) handleExtensionAction(action, event.target.closest("[data-action]").dataset);
  if (action === "save-availability") saveAvailability();
  if (action === "add-blocked-period") openBlockedPeriodEditor();
  if (action === "refresh-system-status") {
    checkMaintenanceMode().then(() => renderSettings());
  }
  if (action === "add-member") openMemberEditor();
  if (action === "add-device") openDeviceEditor();
  if (action === "add-station") openStationEditor();
  if (action === "add-printer") openPrinterEditor();
  if (action === "save-operating-mode") saveKitchenOperatingMode();
  if (action === "plan-shift") openScheduledShiftEditor();
  if (action === "toggle-staffing-suggestions") {
    app.showAllStaffingSuggestions = !app.showAllStaffingSuggestions;
    render();
  }
  if (action === "start-shift") shiftAction("start");
  if (action === "toggle-break") shiftAction("break");
  if (action === "end-shift") shiftAction("end");
  if (action === "use-current-location") useCurrentBusinessLocation();
  if (action === "export-dsfinvk") {
    const toDate = localDateInput(new Date());
    const from = new Date();
    from.setDate(from.getDate() - 30);
    const fromDate = localDateInput(from);
    exportDsfinvk(fromDate, toDate).catch((error) => {
      toast("Export fehlgeschlagen", error.message, "error");
    });
  }
}

function handleModalClick(event) {
  const target = event.target.closest("[data-modal-action]");
  if (!target) return;
  const action = target.dataset.modalAction;
  const id = target.dataset.id;
  if (action === "close") closeModal();
  if (action === "edit-guest" && id) openReservationEditor(id);
  if (action === "walkin") placeWalkIn(id);
  if (action === "place-reservation") placeReservation(id);
  if (action === "order") openOrder(id);
  if (action === "end-visit") setTableStatus(id, "reinigen", 0);
  if (action === "cleaned") setTableStatus(id, "frei", 0);
  if (action === "add-cart") addCart(id);
  if (action === "order-cat" || action === "order-mode") {
    if (action === "order-cat") app.orderCategory = app.orderCategory === id ? "" : id;
    else app.orderMode = id;
    const orderTable = app.data.tables.find((item) => item.id === app.orderTableID);
    if (orderTable) renderOrderModal(orderTable);
  }
  if (action === "add-configured-cart") addConfiguredCart(id);
  if (action === "remove-cart") removeCart(id);
  if (action === "submit-order") submitOrder();
  if (action === "print-table-qr") printTableQrCodes();
  if (action === "pay") openPayment(id);
  if (action === "pay-fill") {
    const input = $("pay-amount");
    if (input) input.value = target.dataset.value;
  }
  if (action === "pay-method") {
    bzReadPayDraft();
    app.payMethodID = id;
    if (target.dataset.table === "counter") openCounterCheckout(); else openPayment(target.dataset.table);
  }
  if (action === "submit-payment") submitPayment(id);
  if (action === "submit-counter-payment") submitCounterPayment();
  if (action === "save-reservation") saveReservation();
  if (action === "cancel-reservation") changeReservationStatus(id, "Storniert");
  if (action === "save-product") saveProduct();
  if (action === "save-category") saveCategory();
  if (action === "move-category-up") moveCategory(id, -1);
  if (action === "move-category-down") moveCategory(id, 1);
  if (action === "delete-category") deleteCategory(id);
  if (action === "add-option-group") addOptionGroupEditor();
  if (action === "add-product-option") addProductOptionEditor(id);
  if (action === "remove-option-group") {
    document.querySelector(`.option-group-editor[data-group-id="${id}"]`)?.remove();
  }
  if (action === "remove-product-option") target.closest(".option-editor")?.remove();
  if (action === "delete-product") deleteProduct(id);
  if (action === "toggle-voucher" && id) toggleVoucher(id);
  if (action === "save-voucher-settings") saveVoucherSettings();
  if (action === "ext-save-coupon") saveExtensionCoupon(id);
  if (action === "ext-confirm-deactivate") confirmExtensionDeactivation(id);
  if (action === "save-blocked-period") saveBlockedPeriod();
  if (action === "save-member") saveMember();
  if (action === "resend-member-invite" && id) resendMemberInvitation(id, target);
  if (action === "delete-member") deleteMember(id);
  if (action === "save-device") saveDevice();
  if (action === "delete-device") deleteDevice(id);
  if (action === "save-scheduled-shift") saveScheduledShift();
  if (action === "delete-scheduled-shift" && id) deleteScheduledShift(id);
  if (action === "save-table") saveTable();
  if (action === "save-station") saveStation();
  if (action === "save-printer") savePrinter();
  if (action === "delete-printer" && id) deletePrinter(id);
  if (action === "account") openAccountMenu();
  if (action === "edit-name") openEditProfileName();
  if (action === "save-name") saveProfileName();
  if (action === "change-password") openChangePassword();
  if (action === "save-password") saveProfilePassword();
  if (action === "copy-code") {
    navigator.clipboard
      .writeText(app.workspace.restaurantCode)
      .then(() => toast("Kopiert", "Die Restaurantkennung liegt in der Zwischenablage.", "success"))
      .catch(() => toast("Nicht kopiert", "Bitte kopiere die Kennung manuell.", "error"));
  }
  if (action === "stat-save") {
    const picked = [...document.querySelectorAll(".stat-pick input:checked")].map((el) => el.value);
    if (picked.length) statSave(picked);
    closeModal();
    renderAnalytics();
  }
  if (action === "stat-reset") { localStorage.removeItem(statStorageKey()); closeModal(); renderAnalytics(); }
  if (action === "logout") {
    closeModal();
    logout();
  }
}

async function login(event) {
  event.preventDefault();
  const button = $("login-submit");
  const error = $("login-error");
  error.classList.add("hidden");
  button.disabled = true;
  button.textContent = "Anmeldung läuft …";
  try {
    await ensureSession({ anonymous: true });
    const rows = await rpc("claim_restaurant_access", {
      p_restaurant_code: $("login-code").value.trim().toUpperCase(),
      p_member_username: $("login-username").value.trim(),
      p_member_password: $("login-password").value
    });
    const session = Array.isArray(rows) ? rows[0] : rows;
    if (!session?.restaurant_id) throw new Error("Invalid restaurant credentials");
    if (!Object.keys(roleTitles).includes(session.role)) {
      throw new Error("Gerätezugänge können sich nicht im Web-Dashboard anmelden.");
    }
    await loadWorkspace(session.restaurant_id);
    redirectToDashboardIfOnLoginHost();
    const isDeviceAccess = app.data.devices.some(
      (device) =>
        String(device.loginName || device.name).localeCompare(
          session.username,
          "de",
          { sensitivity: "base" }
        ) === 0
    );
    if (isDeviceAccess) {
      await logout();
      throw new Error("Gerätezugänge können sich nur in der haviko.-App anmelden.");
    }
  } catch (caught) {
    error.textContent = friendlyError(caught);
    error.classList.remove("hidden");
  } finally {
    button.disabled = false;
    button.textContent = "Anmelden";
  }
}

async function register(event) {
  event.preventDefault();
  const button = $("register-submit");
  const error = $("register-error");
  error.classList.add("hidden");
  button.disabled = true;
  button.textContent = "Restaurant wird erstellt …";
  try {
    await ensureSession({ anonymous: true });
    const rows = await rpc("create_restaurant_account", {
      p_restaurant_name: $("register-name").value.trim(),
      p_restaurant_type: $("register-type").value,
      p_owner_username: $("register-username").value.trim(),
      p_owner_password: $("register-password").value,
      p_owner_display_name: $("register-username").value.trim()
    });
    const session = Array.isArray(rows) ? rows[0] : rows;
    if (!session?.restaurant_id) throw new Error("Restaurant konnte nicht erstellt werden.");
    await initializeRestaurantState(session);
    await loadWorkspace(session.restaurant_id);
    redirectToDashboardIfOnLoginHost();
    toast("Restaurant erstellt", `Deine Kennung lautet ${session.restaurant_code}.`, "success");
  } catch (caught) {
    error.textContent = friendlyError(caught);
    error.classList.remove("hidden");
  } finally {
    button.disabled = false;
    button.textContent = "Restaurant sicher erstellen";
  }
}

async function logout() {
  if (app.isLoggingOut) return;
  app.isLoggingOut = true;
  try {
    // Sitzungsdienst: beendet die Sitzung und löscht auch das HttpOnly-Cookie. Nicht erreichbar: wie bisher direkt.
    const api = await sessionApi("logout", "web");
    if (!api && app.session?.access_token) {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: "POST",
        headers: authHeaders(false)
      });
    }
  } finally {
    clearSession();
    if ($("modal")?.open) closeModal();
    if (IS_LOGIN_HOST) {
      showAuth();
      app.isLoggingOut = false;
    } else {
      window.location.replace(LOGIN_URL);
    }
  }
}

function switchAuth(mode) {
  const loginMode = mode === "login";
  document.title = loginMode ? "Anmelden | haviko." : "Restaurant erstellen | haviko.";
  $("login-form").classList.toggle("hidden", !loginMode);
  $("register-form").classList.toggle("hidden", loginMode);
  $("login-tab").classList.toggle("selected", loginMode);
  $("register-tab").classList.toggle("selected", !loginMode);
  $("login-tab").setAttribute("aria-selected", String(loginMode));
  $("register-tab").setAttribute("aria-selected", String(!loginMode));
  $("auth-title").textContent = loginMode ? "Anmelden" : "Restaurant erstellen";
  $("auth-subtitle").textContent = loginMode
    ? "Mit Restaurantkennung und persönlichem Zugang."
    : "Starte leer und richte deinen Betrieb anschließend ein.";
}

function updateOnlineStatus() {
  const banner = $("offline-banner");
  if (!navigator.onLine) {
    const queueLength = queuedMutations().filter((item) => item.restaurantID === app.workspace?.restaurantId).length;
    banner.textContent = queueLength
      ? `${queueLength} Änderung${queueLength === 1 ? "" : "en"} warten auf Synchronisierung.`
      : "Offline - Änderungen werden vorgemerkt und bei Wiederverbindung synchronisiert.";
    banner.classList.remove("hidden");
    setSyncState("error", "Offline");
  } else {
    banner.classList.add("hidden");
    if (app.workspace) setSyncState("ready", "Aktuell");
    flushQueuedMutations();
  }
}

async function start() {
  if (app.isLoggingOut) return;
  switchAuth(INITIAL_AUTH_MODE);
  try {
    const stored = readStoredSession();
    if (!stored?.access_token && !stored?.refresh_token) {
      if (IS_DASHBOARD_HOST) window.location.replace(LOGIN_URL);
      else showAuth();
      return;
    }
    app.session = stored;
    await ensureSession({ anonymous: false });
    await loadWorkspace(readLastRestaurant());
    await flushQueuedMutations();
    redirectToDashboardIfOnLoginHost();
  } catch {
    clearSession();
    if (IS_DASHBOARD_HOST) window.location.replace(LOGIN_URL);
    else showAuth();
  }
}

document.addEventListener("click", (event) => {
  const route = event.target.closest("[data-route]")?.dataset.route;
  if (route && !event.target.closest("#view")) {
    if ($("modal").open) closeModal();
    navigate(route);
  }
});
$("view").addEventListener("click", handleViewClick);
$("modal-shell").addEventListener("click", handleModalClick);
$("login-form").addEventListener("submit", login);
$("register-form").addEventListener("submit", register);
$("login-tab").addEventListener("click", () => switchAuth("login"));
$("register-tab").addEventListener("click", () => switchAuth("register"));
$("logout-button").addEventListener("click", logout);
$("sidebar-profile-button")?.addEventListener("click", () => navigate("settings"));
$("restaurant-button").addEventListener("click", openAccountMenu);
$("refresh-button").addEventListener("click", () => loadWorkspace(app.workspace.restaurantId));
$("view").addEventListener("change", (event) => {
  if (event.target.id === "reservation-date") {
    app.reservationDate = event.target.value;
    renderReservations();
  }
});
$("view").addEventListener("submit", (event) => {
  if (event.target.id === "cash-day-open-form") openCashDay(event);
  if (event.target.id === "cash-movement-form") recordCashMovement(event);
  if (event.target.id === "cash-day-close-form") closeCashDay(event);
  if (event.target.id === "business-settings-form") saveBusinessSettings(event);
  if (event.target.id === "loyalty-settings-form") saveLoyaltySettings(event);
  if (event.target.id === "notification-settings-form") saveNotificationSettings(event);
  if (event.target.id === "appearance-settings-form") saveAppearanceSettings(event);
  if (event.target.id === "chat-message-form") sendChatMessage(event);
});
window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);
window.addEventListener("popstate", () => {
  if (!app.workspace) return;
  const routeID = routeFromLocation() || "overview";
  if (!routeAllowed(routeID)) {
    syncRouteURL("replace");
    return;
  }
  app.route = routeID;
  buildNavigation();
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
});

let incidentBannerDismissed = false;
let lastSystemStatus = null;

function incidentMessageFor(status) {
  if (!status || status.maintenance_mode) return null;

  const globalMessage = status.globalIncidentMessage?.trim();
  if (globalMessage) return globalMessage;

  const components = Array.isArray(status.components) ? status.components : [];
  const degraded = components.filter((c) => !c.isOperational);
  if (degraded.length === 0) return null;

  return degraded.length === 1
    ? (degraded[0].note?.trim() || `Es gibt momentan Störungen im Bereich ${degraded[0].label}.`)
    : `Es gibt momentan Störungen in mehreren Bereichen: ${degraded.map((c) => c.label).join(", ")}.`;
}

function renderDashboardIncidentBanner() {
  const container = $("dashboard-incident-banner");
  if (!container) return;

  if (incidentBannerDismissed) {
    container.innerHTML = "";
    return;
  }

  const message = incidentMessageFor(lastSystemStatus);
  if (!message) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <div class="compact-row no-icon" style="background:var(--red);color:white;border-radius:var(--radius, 8px);padding:12px 14px;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <span>${escapeHTML(message)}</span>
      <button type="button" id="dashboard-incident-dismiss" style="border:0;background:none;color:white;font-size:18px;line-height:1;cursor:pointer;padding:2px 4px;" aria-label="Hinweis schließen">${bzIcon("close")}</button>
    </div>`;
  $("dashboard-incident-dismiss")?.addEventListener("click", () => {
    incidentBannerDismissed = true;
    renderDashboardIncidentBanner();
  });
}

function showIncidentBanner(status) {
  lastSystemStatus = status;
  renderDashboardIncidentBanner();
}

async function checkMaintenanceMode() {
  try {
    const status = await rpc("get_system_status");
    const active = Boolean(status?.maintenance_mode);
    if (status?.maintenance_message) {
      $("maintenance-message").textContent = status.maintenance_message;
    }
    $("maintenance-shell").classList.toggle("hidden", !active);
    if (active) {
      $("boot-shell")?.classList.add("hidden");
      document.body.classList.remove("is-booting");
    }
    showIncidentBanner(status);
    return active;
  } catch {
    if (navigator.onLine) {
      const banner = $("offline-banner");
      banner.textContent = "haviko.-Backend nicht erreichbar - Änderungen bitte erst nach Wiederverbindung ausführen.";
      banner.classList.remove("hidden");
      setSyncState("error", "Backend nicht erreichbar");
    }
    return false;
  }
}

updateOnlineStatus();
(async () => {
  const underMaintenance = await checkMaintenanceMode();
  setInterval(checkMaintenanceMode, 30000);
  setInterval(checkSessionStillValid, 30000);
  // Haviki hat eine Aktion bestätigt (Preis, Ausverkauft, Sperrtag ...): Daten sofort neu laden
  window.addEventListener("haviki:action-done", () => checkSessionStillValid());
  setInterval(loadQrOrders, 12000);
  setTimeout(loadQrOrders, 2500);
  if (underMaintenance) return;
  start();
})();

// Nur lokal: Testzugriff für die Vorschau mit Beispieldaten.
if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
  window.__haviko = { app, normalizeState, showWorkspace, navigate, render };
}

// Startseite und Suche: zusätzliche Icons und Ereignisse
Object.assign(BZ_ICONS, {
  chevDown: '<path d="M6 9l6 6 6-6"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
    if (!app.data || $("app-shell")?.classList.contains("hidden")) return;
    event.preventDefault();
    if (bzPalette.open) bzClosePalette(); else bzOpenPalette();
  }
});
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-bz-palette]")) bzOpenPalette();
});
$("view").addEventListener("click", bzOverviewClick);
document.querySelectorAll(".bz-head-search kbd").forEach((el) => { el.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Strg K"; });

