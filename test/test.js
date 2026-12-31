// Essais du serveur : envoi, droits, paiement, validation, lecture. Lancer : npm test
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert");
const jpg = fs.readFileSync(path.join(__dirname, "../public/photos/plage.jpg"));
const wav = Buffer.alloc(2044); wav.write("RIFF", 0); wav.write("WAVEfmt ", 8);
const lance = async (port, env) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nbj-"));
  const p = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env: { PATH: process.env.PATH, PORT: port, DOSSIER_DONNEES: dir, ...env }, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((r) => p.stdout.once("data", r)); return { base: "http://localhost:" + port, fin: () => { p.kill(); fs.rmSync(dir, { recursive: true }); } };
};
(async () => {
  let n = 0; const ok = (t) => { n++; console.log("ok", t); };
  const code = "code-pour-les-essais", s = await lance(8151, { WAVE_PAYMENT_LINK: "https://pay.wave.com/m/essai/", ADMIN_CODE: code }), f = await lance(8152, { RENDER: "1", WAVE_PAYMENT_LINK: "https://pay.wave.com/m/essai/", ADMIN_CODE: code });
  const go = async (u, m = "GET", b, h = {}) => { const r = await fetch(s.base + u, { method: m, headers: { ...(b && !Buffer.isBuffer(b) ? { "Content-Type": "application/json" } : {}), ...h }, body: b && !Buffer.isBuffer(b) ? JSON.stringify(b) : b }); return { s: r.status, h: r.headers, d: await (r.headers.get("content-type") || "").includes("json") ? await r.json() : Buffer.from(await r.arrayBuffer()) }; };
  const bon = { to: "Mia", from: "Léo", end: "fin", tis: "kita", mus: "kora", own: null, medias: ["img", "son"], list: [{ d: "2024", t: "<b>x</b>", x: "y", p: [0], v: 1 }] };
  try {
    assert.equal((await (await fetch(f.base + "/api/config")).json()).ouvert, false); assert.equal((await fetch(f.base + "/api/cadeaux", { method: "POST", body: "{}" })).status, 503); ok("sans Supabase sur Render, aucun paiement n'est pris");
    for (const x of [{ ...bon, list: [] }, { ...bon, medias: ["img"] }, { ...bon, medias: ["img", "son", "img"] }, { ...bon, list: [{ p: [1] }] }]) assert.equal((await go("/api/cadeaux", "POST", x)).s, 400); ok("histoires mal formées refusées");
    const { id, cle } = (await go("/api/cadeaux", "POST", bon)).d, K = { "x-cle": cle }, A = "/api/cadeaux/" + id;
    assert.equal((await go(A)).s, 403); assert.equal((await go("/m/" + id + "/0")).s, 404); ok("cadeau non payé : rien n'est visible");
    assert.equal((await go(A + "/etat")).s, 403); assert.equal((await go(A, "DELETE", null, { "x-cle": "faux" })).s, 403); ok("sans la clé, on ne touche à rien");
    assert.equal((await go(A + "/media/0", "PUT", Buffer.from("<html>pas une image</html>"), K)).s, 415); assert.equal((await go(A + "/media/0", "PUT", wav, K)).s, 415); assert.equal((await go(A + "/media/7", "PUT", jpg, K)).s, 400); assert.equal((await go(A + "/media/0", "PUT", Buffer.concat([jpg, Buffer.alloc(13e5)]), K)).s, 413); ok("faux fichiers et fichiers trop lourds refusés");
    assert.equal((await go(A + "/media/0", "PUT", jpg, K)).s, 200);
    assert.equal((await go(A + "/paiement", "POST", { telephone: "0700000000" }, K)).s, 409); ok("pas de paiement tant qu'un fichier manque");
    assert.equal((await go(A + "/media/1", "PUT", wav, K)).s, 200);
    assert.equal((await go(A + "/paiement", "POST", { telephone: "12" }, K)).s, 400);
    const e = (await go(A + "/etat", "GET", null, K)).d; assert.equal(e.wave, "https://pay.wave.com/m/essai/?amount=2000"); ok("lien Wave au bon montant");
    assert.equal((await go(A + "/paiement", "POST", { telephone: "07 00 00 00 00" }, K)).s, 200); assert.equal((await go(A)).s, 403); assert.equal((await go(A + "/media/0", "PUT", jpg, K)).s, 409); ok("déclarer ne suffit pas pour ouvrir le cadeau");
    assert.equal((await go("/api/admin/paiements")).s, 401); assert.equal((await go("/api/admin/decider", "POST", { id, valide: true })).s, 401); assert.equal((await go("/api/admin/entrer", "POST", { code: "faux" })).s, 401); ok("page des paiements fermée sans le code");
    const C = { cookie: (await go("/api/admin/entrer", "POST", { code })).h.get("set-cookie").split(";")[0] };
    assert.equal((await go("/api/admin/paiements", "GET", null, C)).d.attente[0].telephone, "0700000000");
    assert.equal((await go("/api/admin/decider", "POST", { id, valide: false }, C)).s, 200); assert.equal((await go(A + "/etat", "GET", null, K)).d.statut, "refuse"); assert.equal((await go(A + "/paiement", "POST", { telephone: "0700000001" }, K)).s, 200); ok("refus, puis nouvelle déclaration");
    assert.equal((await go("/api/admin/decider", "POST", { id, valide: true }, C)).s, 200); assert.equal((await go("/api/admin/decider", "POST", { id, valide: false }, C)).s, 409); ok("validation une seule fois");
    const g = (await go(A)).d; assert.deepEqual(g.list[0].p, ["/m/" + id + "/0"]); assert.ok(!JSON.stringify(g).includes("0700000001") && !("cle" in g)); ok("cadeau ouvert, sans numéro ni clé");
    assert.ok((await go("/m/" + id + "/0")).d.equals(jpg)); const r = await go("/m/" + id + "/1", "GET", null, { range: "bytes=0-1" }); assert.equal(r.s, 206); assert.equal(r.d.length, 2); ok("photo intacte, son lu par morceaux (iPhone)");
    const h = await go("/c/" + id); assert.equal(h.h.get("x-robots-tag"), "noindex, nofollow"); assert.ok(!h.d.toString().includes("{{")); assert.equal((await go("/..%2fserver.js")).s, 404); assert.equal((await go("/server.js")).s, 404); ok("page du cadeau cachée des moteurs, code protégé");
    const liens = h.d.toString().match(/(?:src|href)="\/[\w.-]+\.(?:js|css|svg)[^"]*"/g); assert.ok(liens.length && liens.every((x) => /\?v=[a-f0-9]{10}"$/.test(x))); assert.equal((await go(liens[0].split('"')[1])).s, 200); ok("fichiers datés : jamais d'ancien habillage");
    assert.equal((await go(A, "DELETE", null, K)).s, 200); assert.equal((await go(A)).s, 404); assert.equal((await go("/m/" + id + "/0")).s, 404); ok("suppression complète");
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(5000, 7)]), FA = "/api/admin/films";
    assert.equal((await go(FA)).s, 401); assert.equal((await go(FA, "POST", { to: "Mia" })).s, 401); ok("films réservés à l'administrateur");
    const fi = (await go(FA, "POST", { to: "Mia", from: "Léo" }, C)).d.id; assert.equal((await go("/api/cadeaux/" + fi)).s, 403); assert.equal((await go(FA + "/" + fi, "PUT", jpg, C)).s, 415); assert.equal((await go(FA + "/" + fi, "PUT", mp4)).s, 401); assert.equal((await go(FA + "/" + fi, "PUT", mp4, C)).s, 200); ok("film ajouté, faux film refusé");
    const fc = (await go("/api/cadeaux/" + fi)).d; assert.equal(fc.to, "Mia"); assert.ok((await go(fc.film)).d.equals(mp4)); const fr = await go(fc.film, "GET", null, { range: "bytes=0-1" }), fr2 = await go(fc.film, "GET", null, { range: "bytes=5000-" }); assert.equal(fr.s, 206); assert.equal(fr.d.length, 2); assert.equal(fr.h.get("content-range"), "bytes 0-1/5012"); assert.equal(fr2.d.length, 12); assert.equal(fr.h.get("content-type"), "video/mp4"); ok("film lu par morceaux (iPhone)");
    await go(FA + "/" + fi, "PUT", Buffer.concat([mp4, mp4]), C); const fc2 = (await go("/api/cadeaux/" + fi)).d; assert.notEqual(fc2.film, fc.film); assert.equal((await go(fc2.film)).d.length, 10024); ok("film remplacé, même lien");
    assert.equal((await go("/api/admin/paiements", "GET", null, C)).d.valides, 0); assert.equal((await go(FA + "/" + fi, "DELETE", null, C)).s, 200); assert.equal((await go("/api/cadeaux/" + fi)).s, 404); assert.equal((await go(fc2.film)).s, 404); ok("film supprimé, jamais compté comme une vente");
    let der; for (let i = 0; i < 9; i++) der = (await go("/api/admin/entrer", "POST", { code: "faux" })).s; assert.equal(der, 429); ok("essais de code limités");
    console.log(n + " essais réussis");
  } finally { s.fin(); f.fin(); }
})().catch((e) => { console.error(e); process.exit(1); });
