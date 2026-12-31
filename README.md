# Nos beaux jours

L'histoire d'un couple à offrir en film de lumière : des milliers de grains forment chaque photo, se défont, et forment la suivante, en musique. À la fin, ils dessinent un cœur.

## Comment ça marche

1. La personne crée son histoire et la regarde gratuitement. Tout reste sur son téléphone.
2. Elle demande le lien : ses photos et sa voix sont envoyées au serveur.
3. Elle paie avec Wave et écrit le numéro qui a payé.
4. L'administrateur vérifie dans Wave, puis valide sur `/admin`.
5. Le lien du cadeau s'ouvre (`/c/…`), prêt à partir par WhatsApp.

Un cadeau non validé n'est visible par personne. Un envoi jamais payé est effacé après 30 jours.

## Lancer sur un ordinateur

```bash
WAVE_PAYMENT_LINK="https://pay.wave.com/m/essai/" ADMIN_CODE="un-code-d-essai" npm start
```

Sans Supabase, les cadeaux vont dans le dossier `donnees/` (jamais envoyé sur GitHub). Essais : `npm test`.

## Mettre en ligne

1. Exécuter `schema.sql` dans Supabase.
2. Créer le service sur Render à partir de `render.yaml`.
3. Saisir les valeurs de `.env.example` dans Render, jamais dans le code.

Tant qu'il manque le lien Wave, le code administrateur (12 caractères ou plus) ou Supabase, le site s'affiche mais ne prend aucun paiement.

## Crédits

Photos d'exemple (Unsplash) : Mika Photogenius, Samson Tarimo, sammy swae, Emmanuel Ikwuegbu, JAPAZON Fonkwo, Barnabas Lartey-Odoi Tetteh. 3D : three.js r128 (licence MIT). Musiques : compositions originales (`outils/musiques.py`), sons FluidR3 GM de Frank Wen (licence MIT). Police : Bricolage Grotesque (licence OFL).
