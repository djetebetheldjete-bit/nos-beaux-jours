{
const $ = (i) => document.getElementById(i), el = (t, x) => { const e = document.createElement(t); if (x != null) e.textContent = x; return e; };
const api = async (u, b) => { const r = await fetch('/api/admin/' + u, b ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) } : {}), d = await r.json(); if (!r.ok) throw Object.assign(new Error(d.erreur), { code: r.status }); return d; };
const dit = (x) => { $('msg').textContent = x; };
async function liste() {
  const d = await api('paiements'); $('f').hidden = true; $('ici').hidden = false; dit('');
  $('bilan').textContent = d.valides + ' cadeau(x) validé(s), ' + d.total.toLocaleString('fr-FR') + ' FCFA.';
  $('att').replaceChildren(...d.attente.map((g) => {
    const li = el('li'), row = el('div'); row.className = 'row';
    li.append(el('h3', g.montant.toLocaleString('fr-FR') + ' FCFA'), el('p', 'Numéro Wave : ' + g.telephone), el('p', 'De ' + (g.from || '(sans nom)') + ' pour ' + (g.to || '(sans nom)')), el('p', 'Déclaré le ' + new Date(g.declare_le).toLocaleString('fr-FR')));
    const b = (t, c, v) => { const x = el('button', t); x.className = c; x.onclick = async () => { if (!v && !confirm('Refuser ce paiement ?')) return; row.querySelectorAll('button').forEach((y) => { y.disabled = true; }); try { await api('decider', { id: g.id, valide: v }); await liste(); } catch (e) { dit(e.message); row.querySelectorAll('button').forEach((y) => { y.disabled = false; }); } }; return x; };
    row.append(b("L'argent est arrivé", 'feu', true), b('Refuser', 'sm', false)); li.append(row); return li;
  }));
  if (!d.attente.length) $('att').append(el('li', 'Aucun paiement à vérifier.'));
}
$('f').onsubmit = async (e) => { e.preventDefault(); try { await api('entrer', { code: $('code').value }); $('code').value = ''; await liste(); } catch (x) { dit(x.message); } };
$('maj').onclick = () => liste().catch((e) => { if (e.code === 401) location.reload(); else dit(e.message); });
liste().catch((e) => { if (e.code !== 401) dit(e.message); });
}
