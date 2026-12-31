-- Nos beaux jours : à exécuter une fois dans Supabase (SQL Editor).
create table if not exists nbj_cadeaux (
  id text primary key,
  cle text not null,                              -- empreinte de la clé du créateur
  donnees jsonb not null,                         -- prénoms, textes, ordre des photos
  medias jsonb not null default '[]',             -- nature de chaque fichier : img ou son
  statut text not null default 'brouillon',       -- brouillon | en_attente | valide | refuse
  montant integer not null,
  telephone text,                                 -- numéro Wave qui a payé
  cree_le timestamptz not null default now(),
  declare_le timestamptz,
  decide_le timestamptz
);
create index if not exists nbj_cadeaux_statut on nbj_cadeaux (statut, declare_le);
-- Aucune règle d'accès : seul le serveur (clé service_role) peut lire et écrire.
alter table nbj_cadeaux enable row level security;
-- Photos et voix : rangement privé.
insert into storage.buckets (id, name, public) values ('nbj', 'nbj', false) on conflict (id) do nothing;
