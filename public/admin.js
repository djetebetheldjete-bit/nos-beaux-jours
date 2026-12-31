{
const $ = (i) => document.getElementById(i), el = (t, x) => { const e = document.createElement(t); if (x != null) e.textContent = x; return e; };
const api = async (u, b) => { const r = await fetch('/api/admin/' + u, b ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) } : {}), d = await r.json(); if (!r.ok) throw Object.assign(new Error(d.erreur), { code: r.status }); return d; };
const dit = (x) => { $('msg').textContent = x; };
async function liste() {
  const d = await api('paiements'); $('f').hidden = true; $('ici').hidden = false; dit('');
  await films();
  $('bilan').textContent = d.valides + ' cadeau(x) validé(s), ' + d.total.toLocaleString('fr-FR') + ' FCFA.';
  $('att').replaceChildren(...d.attente.map((g) => {
    const li = el('li'), row = el('div'); row.className = 'row';
    li.append(el('h3', g.montant.toLocaleString('fr-FR') + ' FCFA'), el('p', 'Numéro Wave : ' + g.telephone), el('p', 'De ' + (g.from || '(sans nom)') + ' pour ' + (g.to || '(sans nom)')), el('p', 'Déclaré le ' + new Date(g.declare_le).toLocaleString('fr-FR')));
    const b = (t, c, v) => { const x = el('button', t); x.className = c; x.onclick = async () => { if (!v && !confirm('Refuser ce paiement ?')) return; row.querySelectorAll('button').forEach((y) => { y.disabled = true; }); try { await api('decider', { id: g.id, valide: v }); await liste(); } catch (e) { dit(e.message); row.querySelectorAll('button').forEach((y) => { y.disabled = false; }); } }; return x; };
    row.append(b("L'argent est arrivé", 'feu', true), b('Refuser', 'sm', false)); li.append(row); return li;
  }));
  if (!d.attente.length) $('att').append(el('li', 'Aucun paiement à vérifier.'));
}
const envoie = async (id, f) => { if (f.size > 50e6) throw new Error('Cette vidéo dépasse 50 Mo.'); dit('Envoi du film. Garde cette page ouverte.'); const r = await fetch('/api/admin/films/' + id, { method: 'PUT', body: f }); if (!r.ok) throw new Error((await r.json()).erreur); };
async function films() {
  const d = await api('films');
  $('films').replaceChildren(...d.films.map((g) => {
    const li = el('li'), row = el('div'), u = location.origin + '/c/' + g.id, a = el('a', u), ch = el('input'); row.className = 'row'; a.href = u; a.target = '_blank'; a.rel = 'noopener'; ch.type = 'file'; ch.accept = 'video/mp4'; ch.hidden = true;
    const b = (t, f) => { const x = el('button', t); x.className = 'sm'; x.onclick = () => Promise.resolve(f(x)).catch((e) => dit(e.message)); return x; };
    ch.onchange = async () => { try { await envoie(g.id, ch.files[0]); await films(); dit('Film remplacé. Le lien est le même.'); } catch (e) { dit(e.message); } };
    row.append(b('Copier le lien', async (x) => { await navigator.clipboard.writeText(u); x.textContent = 'Copié'; }), b('Remplacer', () => ch.click()), b('Supprimer', async () => { if (!confirm('Supprimer ce film ? Son lien ne marchera plus.')) return; const r = await fetch('/api/admin/films/' + g.id, { method: 'DELETE' }); if (!r.ok) throw new Error((await r.json()).erreur); await films(); dit('Film supprimé.'); }), ch);
    li.append(el('h3', g.to + (g.from ? ', de ' + g.from : '')), a, row); return li;
  }));
}
$('ff').onsubmit = async (e) => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; try { const f = $('fv').files[0]; if (f.size > 50e6) throw new Error('Cette vidéo dépasse 50 Mo.'); const { id } = await api('films', { to: $('fto').value, from: $('ffrom').value }); await envoie(id, f); e.target.reset(); await films(); dit('Film ajouté.'); } catch (x) { dit(x.message); } b.disabled = false; };
$('f').onsubmit = async (e) => { e.preventDefault(); try { await api('entrer', { code: $('code').value }); $('code').value = ''; await liste(); } catch (x) { dit(x.message); } };
$('maj').onclick = () => liste().catch((e) => { if (e.code === 401) location.reload(); else dit(e.message); });
liste().catch((e) => { if (e.code !== 401) dit(e.message); });
}
