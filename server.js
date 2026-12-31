// Nos beaux jours : serveur sans dépendance (Node 18+).
// Le créateur envoie son histoire, paie avec Wave, l'administrateur valide, le lien s'ouvre.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { Readable } = require("stream"), { pipeline } = require("stream/promises");

const PORT = process.env.PORT || 3000;
const PRIX = Math.max(100, parseInt(process.env.PRIX_FCFA, 10) || 2000);
const WAVE = (process.env.WAVE_PAYMENT_LINK || "").trim();
const CODE = (process.env.ADMIN_CODE || "").trim();
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, ""), SB_KEY = process.env.SUPABASE_KEY || "";
const DB = !!(SB_URL && SB_KEY);
const DIR = process.env.DOSSIER_DONNEES || path.join(__dirname, "donnees");
// Sur Render sans Supabase, les fichiers disparaissent au redémarrage : on n'encaisse alors personne.
const OUVERT = /^https:\/\//.test(WAVE) && CODE.length >= 12 && (DB || !process.env.RENDER);
const MAX_IMG = 1200e3, MAX_VOIX = 3.2e6, MAX_MUS = 8e6, MAX_FILM = 50e6, BROUILLON_JOURS = 30;
const PUB = path.join(__dirname, "public");
const ID = /^[A-Za-z0-9_-]{22}$/;

const err = (code, msg) => Object.assign(new Error(msg), { code });
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));

/* ---- stockage : Supabase, ou dossier local pour les essais ---- */
async function sb(p, o = {}) {
  const r = await fetch(SB_URL + p, { ...o, headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, ...(o.headers || {}) }, signal: AbortSignal.timeout(o.attente || 30000) });
  if (!r.ok && r.status !== 404 && !(o.absentOk && r.status === 400)) throw new Error("Supabase " + r.status + " " + (await r.text()).slice(0, 200));
  return r;
}
const J = { "Content-Type": "application/json", Prefer: "return=representation" };
const store = DB ? {
  add: async (g) => { const r = await sb("/rest/v1/nbj_cadeaux", { method: "POST", headers: J, body: JSON.stringify(g) }); if (!r.ok) throw new Error("table nbj_cadeaux absente"); },
  get: async (id) => (await (await sb("/rest/v1/nbj_cadeaux?id=eq." + id)).json())[0] || null,
  // Ne change la ligne que si son statut est encore l'un de ceux attendus.
  set: async (id, de, x) => (await (await sb(`/rest/v1/nbj_cadeaux?id=eq.${id}&statut=in.(${de.join(",")})`, { method: "PATCH", headers: J, body: JSON.stringify(x) })).json()).length > 0,
  list: async (statut) => (await sb(`/rest/v1/nbj_cadeaux?statut=eq.${statut}&order=declare_le.asc&limit=500&select=id,donnees->to,donnees->from,donnees->film,montant,telephone,declare_le,decide_le,cree_le`)).json(),
  vieux: async (t) => (await (await sb(`/rest/v1/nbj_cadeaux?statut=eq.brouillon&cree_le=lt.${encodeURIComponent(t)}&select=id&limit=20`)).json()).map((x) => x.id),
  put: async (id, n, b, type) => { const r = await sb(`/storage/v1/object/nbj/${id}/${n}`, { method: "POST", headers: { "Content-Type": type, "x-upsert": "true" }, body: b, attente: 30000 + Math.round(b.length / 200) }); if (!r.ok) throw new Error("rangement nbj absent"); },
  // Un film est lourd : on ne demande que le morceau voulu, sans le garder en mémoire.
  flux: async (id, n, range) => { const r = await fetch(`${SB_URL}/storage/v1/object/nbj/${id}/${n}`, { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, ...(range ? { Range: range } : {}) } }); return r.ok ? { code: r.status, taille: r.headers.get("content-length"), plage: r.headers.get("content-range"), corps: Readable.fromWeb(r.body) } : null; },
  file: async (id, n) => { const r = await sb(`/storage/v1/object/nbj/${id}/${n}`, { absentOk: true }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; },
  noms: async (id) => (await (await sb("/storage/v1/object/list/nbj", { method: "POST", headers: J, body: JSON.stringify({ prefix: id, limit: 200 }) })).json()).map((x) => x.name),
  del: async (id) => {
    const n = await store.noms(id);
    if (n.length) await sb("/storage/v1/object/nbj", { method: "DELETE", headers: J, body: JSON.stringify({ prefixes: n.map((x) => id + "/" + x) }) });
    await sb("/rest/v1/nbj_cadeaux?id=eq." + id, { method: "DELETE" });
  }
} : (() => {
  const d = (id) => path.join(DIR, id), f = (id) => path.join(d(id), "cadeau.json");
  const get = async (id) => { try { return JSON.parse(fs.readFileSync(f(id), "utf8")); } catch { return null; } };
  const tous = async () => fs.existsSync(DIR) ? (await Promise.all(fs.readdirSync(DIR).filter((x) => ID.test(x)).map(get))).filter(Boolean) : [];
  return {
    add: async (g) => { fs.mkdirSync(d(g.id), { recursive: true }); fs.writeFileSync(f(g.id), JSON.stringify(g)); }, get,
    set: async (id, de, x) => { const g = await get(id); if (!g || !de.includes(g.statut)) return false; fs.writeFileSync(f(id), JSON.stringify({ ...g, ...x })); return true; },
    list: async (s) => (await tous()).filter((g) => g.statut === s).sort((a, b) => String(a.declare_le).localeCompare(String(b.declare_le))).map((g) => ({ ...g, to: g.donnees.to, from: g.donnees.from, film: g.donnees.film })),
    vieux: async (t) => (await tous()).filter((g) => g.statut === "brouillon" && g.cree_le < t).map((g) => g.id),
    put: async (id, n, b) => fs.writeFileSync(path.join(d(id), String(n)), b),
    flux: async (id, n, range) => {
      const f = path.join(d(id), String(n)); if (!fs.existsSync(f)) return null;
      const t = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(range || ""); if (!m) return { code: 200, taille: t, corps: fs.createReadStream(f) };
      const a = Number(m[1]), z = Math.min(m[2] ? Number(m[2]) : t - 1, t - 1); return { code: 206, taille: z - a + 1, plage: `bytes ${a}-${z}/${t}`, corps: fs.createReadStream(f, { start: a, end: z }) };
    },
    file: async (id, n) => { try { return fs.readFileSync(path.join(d(id), String(n))); } catch { return null; } },
    noms: async (id) => fs.readdirSync(d(id)),
    del: async (id) => fs.rmSync(d(id), { recursive: true, force: true })
  };
})();

/* ---- outils ---- */
const RL = new Map();
function limite(cle, max, ms) {
  const t = Date.now(), a = (RL.get(cle) || []).filter((x) => t - x < ms); a.push(t); RL.set(cle, a);
  if (RL.size > 5000) for (const [k, v] of RL) if (t - v[v.length - 1] > 864e5) RL.delete(k);
  if (a.length > max) throw err(429, "Trop d'essais. Attends un peu, puis recommence.");
}
const ip = (q) => String(q.headers["cf-connecting-ip"] || q.headers["x-forwarded-for"] || q.socket.remoteAddress || "").split(",")[0].trim().slice(0, 64);
function corps(q, max) {
  return new Promise((ok, no) => {
    if (Number(q.headers["content-length"]) > max) { q.resume(); return no(err(413, "Ce fichier est trop lourd.")); }
    let n = 0, trop = false; const c = [];
    q.on("data", (b) => { n += b.length; if (n > max) { trop = true; c.length = 0; } else if (!trop) c.push(b); });
    q.on("end", () => trop ? no(err(413, "Ce fichier est trop lourd.")) : ok(Buffer.concat(c))); q.on("error", no);
  });
}
const json = async (q) => { try { const x = JSON.parse(await corps(q, 60e3)); if (x && typeof x === "object") return x; } catch (e) { if (e.code) throw e; } throw err(400, "Demande incomprise."); };
const send = (r, code, x, h = {}) => { r.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...h }); r.end(JSON.stringify(x)); };
function nature(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.toString("latin1", 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return "audio/mpeg";
  if (b.toString("latin1", 4, 8) === "ftyp") return "audio/mp4";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WAVE") return "audio/wav";
  return null;
}
const txt = (x, n) => String(x == null ? "" : x).slice(0, n);
function propre(p) {
  const kinds = Array.isArray(p.medias) ? p.medias : [], list = Array.isArray(p.list) ? p.list : [];
  if (!list.length || list.length > 20) throw err(400, "Il faut entre 1 et 20 souvenirs.");
  const pris = new Set(), ref = (i, k) => { if (!Number.isInteger(i) || kinds[i] !== k || pris.has(i)) throw err(400, "Demande incomprise."); pris.add(i); return i; };
  const L = list.map((m) => {
    const ph = Array.isArray(m && m.p) ? m.p : []; if (ph.length > 6) throw err(400, "6 photos au plus par moment.");
    return { d: txt(m.d, 30), t: txt(m.t, 50), x: txt(m.x, 400), p: ph.map((i) => ref(i, "img")), v: m.v == null ? null : ref(m.v, "son") };
  });
  if (!L.some((m) => m.p.length)) throw err(400, "Ajoute au moins une photo.");
  const own = p.mus === "own" ? ref(p.own, "son") : null;
  if (pris.size !== kinds.length) throw err(400, "Demande incomprise.");
  return { medias: kinds, donnees: { to: txt(p.to, 24), from: txt(p.from, 24), end: txt(p.end, 70), tis: txt(p.tis, 12), mus: txt(p.mus, 12), deb: Math.max(0, Math.min(3600, Math.floor(Number(p.deb)) || 0)), own, list: L } };
}
async function cadeau(id) { const g = ID.test(id) ? await store.get(id) : null; if (!g) throw err(404, "Ce cadeau n'existe pas."); return g; }
async function mien(q, id) { const g = await cadeau(id); if (!same(sha(q.headers["x-cle"] || ""), g.cle)) throw err(403, "Ce cadeau appartient à une autre personne."); return g; }
const wave = () => WAVE + (WAVE.includes("?") ? "&" : "?") + "amount=" + PRIX;

const cache = new Map(); let poids = 0;
async function media(id, n) {
  const k = id + "/" + n; if (cache.has(k)) { const b = cache.get(k); cache.delete(k); cache.set(k, b); return b; }
  const b = await store.file(id, n); if (!b) return null;
  cache.set(k, b); poids += b.length;
  for (const [x, y] of cache) { if (poids <= 40e6) break; cache.delete(x); poids -= y.length; }
  return b;
}
function oublie(id) { for (const [k, b] of cache) if (k.startsWith(id)) { cache.delete(k); poids -= b.length; } }
let menage = 0;
async function nettoie() {
  if (Date.now() - menage < 36e5) return; menage = Date.now();
  for (const id of await store.vieux(new Date(Date.now() - BROUILLON_JOURS * 864e5).toISOString())) { await store.del(id); oublie(id); }
}

/* ---- administrateur ---- */
const jetons = new Map();
function admin(q) {
  const t = (/(?:^|; )nbj=([a-f0-9]{48})/.exec(q.headers.cookie || "") || [])[1];
  if (!t || !(jetons.get(t) > Date.now())) throw err(401, "Entre ton code.");
}

/* ---- adresses ---- */
async function api(q, r, u) {
  const p = u.pathname.split("/").filter(Boolean), M = q.method; // p[0] = "api"
  if (p[1] === "config" && M === "GET") return send(r, 200, { prix: PRIX, ouvert: OUVERT });
  if (p[1] === "cadeaux") {
    if (!p[2] && M === "POST") {
      if (!OUVERT) throw err(503, "Le paiement n'est pas encore ouvert. Ton histoire reste gardée sur ce téléphone.");
      limite("cree:" + ip(q), 15, 36e5);
      const x = propre(await json(q)), id = crypto.randomBytes(16).toString("base64url"), cle = crypto.randomBytes(24).toString("base64url");
      await store.add({ id, cle: sha(cle), ...x, statut: "brouillon", montant: PRIX, telephone: null, cree_le: new Date().toISOString(), declare_le: null, decide_le: null });
      nettoie().catch((e) => console.error("ménage :", e.message));
      return send(r, 200, { id, cle });
    }
    const id = p[2] || "";
    if (!p[3] && M === "GET") {
      const g = await cadeau(id); if (g.statut !== "valide") throw err(403, "Ce cadeau n'est pas encore prêt.");
      const d = g.donnees, l = (n) => `/m/${id}/${n}`;
      if (d.film) return send(r, 200, { to: d.to, from: d.from, film: `${l(0)}?v=${Date.parse(g.decide_le)}` });
      return send(r, 200, { ...d, own: d.own == null ? "" : l(d.own), list: d.list.map((m) => ({ ...m, p: m.p.map(l), v: m.v == null ? "" : l(m.v) })) });
    }
    if (!p[3] && M === "DELETE") { await mien(q, id); await store.del(id); oublie(id); return send(r, 200, { ok: true }); }
    if (p[3] === "etat" && M === "GET") { const g = await mien(q, id); return send(r, 200, { statut: g.statut, wave: wave(), prix: g.montant, to: g.donnees.to }); }
    if (p[3] === "media" && M === "PUT") {
      const g = await mien(q, id), n = /^\d{1,3}$/.test(p[4] || "") ? Number(p[4]) : -1, k = g.medias[n];
      if (!k) throw err(400, "Demande incomprise."); if (g.statut !== "brouillon") throw err(409, "Ce cadeau est déjà envoyé.");
      const b = await corps(q, k === "img" ? MAX_IMG : n === g.donnees.own ? MAX_MUS : MAX_VOIX), t = nature(b);
      if (!t || (k === "img") !== t.startsWith("image/")) throw err(415, "Ce fichier ne peut pas être lu.");
      await store.put(id, n, b, t); return send(r, 200, { ok: true });
    }
    if (p[3] === "paiement" && M === "POST") {
      const g = await mien(q, id), tel = String((await json(q)).telephone || "").replace(/\D/g, "");
      if (tel.length < 8 || tel.length > 15) throw err(400, "Écris le numéro Wave qui a payé.");
      limite("paie:" + id, 10, 864e5);
      const noms = new Set(await store.noms(id)); if (!g.medias.every((_, i) => noms.has(String(i)))) throw err(409, "Il manque des photos. Recommence l'envoi.");
      if (!(await store.set(id, ["brouillon", "refuse"], { statut: "en_attente", telephone: tel, declare_le: new Date().toISOString() })) && g.statut === "brouillon") throw err(409, "Recommence dans un instant.");
      return send(r, 200, { ok: true });
    }
  }
  if (p[1] === "admin") {
    if (p[2] === "entrer" && M === "POST") {
      limite("admin:" + ip(q), 8, 9e5); limite("admin", 40, 36e5);
      if (CODE.length < 12 || !same((await json(q)).code || "", CODE)) throw err(401, "Code incorrect.");
      const t = crypto.randomBytes(24).toString("hex"); jetons.set(t, Date.now() + 432e5);
      return send(r, 200, { ok: true }, { "Set-Cookie": `nbj=${t}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=43200${process.env.RENDER ? "; Secure" : ""}` });
    }
    admin(q);
    if (p[2] === "paiements" && M === "GET") {
      const [a, v] = await Promise.all([store.list("en_attente"), store.list("valide")]), f = (g) => ({ id: g.id, to: g.to, from: g.from, montant: g.montant, telephone: g.telephone, declare_le: g.declare_le });
      return send(r, 200, { attente: a.map(f), valides: v.filter((g) => !g.film).length, total: v.reduce((s, g) => s + g.montant, 0) });
    }
    // Films déjà montés, ajoutés par l'administrateur : pas de paiement, un lien privé qui ne change pas quand on remplace la vidéo.
    if (p[2] === "films") {
      if (!p[3] && M === "GET") return send(r, 200, { films: (await store.list("valide")).filter((g) => g.film).map((g) => ({ id: g.id, to: g.to, from: g.from, decide_le: g.decide_le })) });
      if (!p[3] && M === "POST") {
        const x = await json(q), id = crypto.randomBytes(16).toString("base64url"), to = txt(x.to, 24).trim(); if (!to) throw err(400, "Écris le mot qui ouvre le film.");
        await store.add({ id, cle: sha(crypto.randomBytes(24)), medias: ["film"], donnees: { to, from: txt(x.from, 24).trim(), film: true, list: [] }, statut: "brouillon", montant: 0, telephone: null, cree_le: new Date().toISOString(), declare_le: null, decide_le: null });
        return send(r, 200, { id });
      }
      const g = await cadeau(p[3] || ""); if (!g.donnees.film) throw err(404, "Ce film n'existe pas.");
      if (M === "PUT") {
        const b = await corps(q, MAX_FILM); if (b.length < 12 || b.toString("latin1", 4, 8) !== "ftyp") throw err(415, "Il faut une vidéo MP4.");
        await store.put(g.id, 0, b, "video/mp4"); await store.set(g.id, ["brouillon", "valide"], { statut: "valide", decide_le: new Date().toISOString() });
        return send(r, 200, { ok: true });
      }
      if (M === "DELETE") { await store.del(g.id); return send(r, 200, { ok: true }); }
    }
    if (p[2] === "decider" && M === "POST") {
      const x = await json(q); if (typeof x.valide !== "boolean" || !ID.test(x.id || "")) throw err(400, "Demande incomprise.");
      if (!(await store.set(x.id, ["en_attente"], { statut: x.valide ? "valide" : "refuse", decide_le: new Date().toISOString() }))) throw err(409, "Ce paiement est déjà traité.");
      return send(r, 200, { ok: true });
    }
  }
  throw err(404, "Page introuvable.");
}
async function sertMedia(q, r, id, n) {
  const g = await cadeau(id); if (g.statut !== "valide" || !/^\d{1,3}$/.test(n) || !g.medias[n]) throw err(404, "Introuvable.");
  if (g.medias[n] === "film") {
    const x = await store.flux(id, n, /^bytes=\d+-\d*$/.test(q.headers.range || "") ? q.headers.range : ""); if (!x) throw err(404, "Introuvable.");
    r.writeHead(x.code, { "Content-Type": "video/mp4", "Cache-Control": "private, max-age=86400", "Accept-Ranges": "bytes", ...(x.taille ? { "Content-Length": x.taille } : {}), ...(x.plage ? { "Content-Range": x.plage } : {}) });
    if (q.method === "HEAD") { x.corps.destroy(); return r.end(); }
    return pipeline(x.corps, r).catch(() => {}); // la personne a fermé la page ou avancé dans le film
  }
  const b = await media(id, Number(n)); if (!b) throw err(404, "Introuvable.");
  const h = { "Content-Type": nature(b), "Cache-Control": "private, max-age=86400", "Accept-Ranges": "bytes" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || "");
  if (m && (m[1] || m[2])) { // Safari ne lit pas le son sans cela
    let a = m[1] ? Number(m[1]) : Math.max(0, b.length - Number(m[2])), z = m[1] && m[2] ? Math.min(Number(m[2]), b.length - 1) : b.length - 1;
    if (a > z || a >= b.length) { r.writeHead(416, { "Content-Range": "bytes */" + b.length }); return r.end(); }
    r.writeHead(206, { ...h, "Content-Range": `bytes ${a}-${z}/${b.length}`, "Content-Length": z - a + 1 }); return r.end(b.subarray(a, z + 1));
  }
  r.writeHead(200, { ...h, "Content-Length": b.length }); r.end(b);
}
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg" };
// Chaque fichier porte l'empreinte de son contenu : après une mise à jour, le navigateur ne garde jamais l'ancien.
const versions = new Map();
const version = (n) => { if (!versions.has(n)) { const f = path.join(PUB, n); versions.set(n, fs.existsSync(f) ? sha(fs.readFileSync(f, "latin1")).slice(0, 10) : "0"); } return versions.get(n); };
function page(q, r, u) {
  const offre = /^\/c\/[A-Za-z0-9_-]{22}$/.test(u.pathname);
  const nom = u.pathname === "/" || offre ? "/index.html" : u.pathname === "/admin" ? "/admin.html" : u.pathname;
  const f = path.join(PUB, path.normalize(nom)); if (!f.startsWith(PUB + path.sep) || !TYPES[path.extname(f)] || !fs.existsSync(f)) throw err(404, "Page introuvable.");
  let b = fs.readFileSync(f); const html = f.endsWith(".html");
  if (html) {
    const base = (process.env.RENDER_EXTERNAL_URL || "http://localhost:" + PORT).replace(/\/$/, "");
    b = b.toString().replace(/(src|href)="\/([\w.-]+\.(?:js|css|svg))"/g, (_, x, n) => `${x}="/${n}?v=${version(n)}"`).replace(/\{\{PRIX\}\}/g, PRIX.toLocaleString("fr-FR").replace(/\s/g, "\u00a0")).replace(/\{\{BASE\}\}/g, base)
      .replace(/\{\{TITRE\}\}/g, offre ? "Un cadeau pour toi" : "Nos beaux jours, votre histoire en film de lumière").replace("{{TEXTE}}", offre ? "Quelqu'un a préparé votre histoire. Touche pour l'ouvrir." : "Tes photos deviennent un film de lumière, sur votre chanson.");
  }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(f)], "Cache-Control": html || /\.(js|css)$/.test(f) && !u.search ? "no-cache" : "public, max-age=3600", ...(offre || nom === "/admin.html" ? { "X-Robots-Tag": "noindex, nofollow" } : {}) }); r.end(q.method === "HEAD" ? undefined : b);
}
const server = http.createServer(async (q, r) => {
  r.setHeader("X-Content-Type-Options", "nosniff"); r.setHeader("Referrer-Policy", "no-referrer"); r.setHeader("X-Frame-Options", "DENY");
  r.setHeader("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");
  r.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    const u = new URL(q.url, "http://x"), m = /^\/m\/([^/]+)\/([^/]+)$/.exec(u.pathname);
    if (u.pathname.startsWith("/api/")) return await api(q, r, u);
    if (q.method !== "GET" && q.method !== "HEAD") throw err(405, "Méthode refusée.");
    if (m) return await sertMedia(q, r, m[1], m[2]);
    page(q, r, u);
  } catch (e) {
    const code = Number.isInteger(e.code) ? e.code : 500; if (code === 500) console.error(q.method, q.url.split("?")[0].replace(/[A-Za-z0-9_-]{22}/, ":id"), e.message);
    if (!r.headersSent) send(r, code, { erreur: code === 500 ? "Le site a un souci. Réessaie dans un moment." : e.message }); else r.end();
  }
});
server.listen(PORT, () => console.log(`Nos beaux jours : http://localhost:${PORT} · ${DB ? "Supabase" : "dossier local"} · paiement ${OUVERT ? "ouvert" : "fermé"}`));
