-- Scénario : Emma, Mélanie et DD notent Jah Jah. Les commentaires donnent le résultat attendu.
\set ON_ERROR_STOP 0
\set E '\'00000000-0000-0000-0000-00000000000e\''
\set M '\'00000000-0000-0000-0000-00000000000a\''
\set D '\'00000000-0000-0000-0000-00000000000d\''
\set X '\'00000000-0000-0000-0000-0000000000ff\''
-- profils
\i profils-test.sql
select prenom from profiles order by prenom;

set role authenticated;
set request.jwt.claim.sub = :E;
insert into restaurants (nom, regime) values ('Jah Jah', 'Vegan') returning nom;
insert into visits (restaurant_id, date) select id, current_date from restaurants returning depuis_liste;
insert into ratings (restaurant_id, plats, originalite, ambiance, service, prix) select id, 9,7,8,8,7 from restaurants;
-- valider incomplet doit échouer pour Mel
set request.jwt.claim.sub = :M;
insert into ratings (restaurant_id, plats) select id, 9 from restaurants;
update ratings set validee_le = now() where user_id = auth.uid();   -- ERREUR attendue (incomplete)
select count(*) as mel_voit_notes from ratings;                    -- 1 (la sienne)
-- Emma valide
set request.jwt.claim.sub = :E;
update ratings set validee_le = now() where user_id = auth.uid();
select count(*) as emma_voit from ratings;                          -- 1
select * from statuts_notes((select id from restaurants));
update ratings set plats = 8 where user_id = auth.uid();            -- 1 ligne (pas encore révélée : 0015)
update ratings set validee_le = null where user_id = auth.uid();    -- ERREUR attendue (ne se dévalide pas)
update ratings set plats = null where user_id = auth.uid();         -- ERREUR attendue (incomplete)
select reveler_quand_meme((select id from visits));                 -- ERREUR attendue (2 sur 3)
-- Mel complète et valide
set request.jwt.claim.sub = :M;
update ratings set originalite=9, ambiance=8, service=9, prix=8, validee_le = now() where user_id = auth.uid();
select count(*) as mel_voit_avant_revel from ratings;               -- 1
select reveler_quand_meme((select id from visits));                 -- ok
select count(*) as mel_voit_apres_revel from ratings;               -- 2
update ratings set plats = 5 where user_id = auth.uid();            -- ERREUR attendue (révélée : définitive)
set request.jwt.claim.sub = :D;
select count(*) as dd_voit from ratings;                            -- 0
insert into ratings (restaurant_id, plats, originalite, ambiance, service, prix, validee_le) select id, 9,5,9,9,9, now() from restaurants;
select count(*) as dd_voit_apres from ratings;                      -- 3
-- commentaire après coup
set request.jwt.claim.sub = :E;
update ratings set commentaire = 'Top' where user_id = auth.uid() and commentaire is null;
update ratings set commentaire = 'Autre' where user_id = auth.uid(); -- ERREUR attendue
-- visites : pas de modif directe de revelee_le
update visits set revelee_le = null;                                -- ERREUR attendue (aucun droit de modifier)
select revelee_le is not null as toujours_revelee from visits;
-- retirer : un resto testé ne se retire pas, un resto jamais testé oui
set request.jwt.claim.sub = :E;
delete from restaurants where nom = 'Jah Jah';                      -- 0 ligne (testé)
insert into restaurants (nom, regime) values ('Fermé', 'Vegan');
delete from restaurants where nom = 'Fermé';                        -- 1 ligne
select count(*) as restos_restants from restaurants;                -- 1
-- profil : je change le mien, pas celui des autres ; une couleur ne se partage pas
update profiles set couleur = 'sable' where id = auth.uid();        -- 1 ligne
update profiles set couleur = 'sauge' where id = auth.uid();        -- ERREUR attendue (prise)
update profiles set prenom = 'X' where id <> auth.uid();            -- ERREUR attendue (le prénom ne se change pas)
-- pas de sortie dans le futur
insert into restaurants (nom, regime) values ('Futur', 'Vegan');
insert into visits (restaurant_id, date) select id, current_date + 2 from restaurants where nom = 'Futur';  -- ERREUR attendue
insert into visits (restaurant_id, date) select id, date '2025-03-21' from restaurants where nom = 'Futur'; -- souvenir : ok
update profiles set accueillie = true where id = auth.uid();         -- 1 ligne
-- intrus
set request.jwt.claim.sub = :X;
select count(*) as intrus_restos from restaurants;                  -- 0
select count(*) as intrus_notes from ratings;                       -- 0
insert into restaurants (nom, regime) values ('X', 'Vegan');        -- ERREUR attendue
reset role;
-- invitations : un compte créé après coup reçoit son profil tout seul
insert into public.invitations values ('nouvelle@x.fr', 'Nouvelle', 'sorcier', 'foret');
insert into auth.users values ('00000000-0000-0000-0000-0000000000aa', 'Nouvelle@X.fr');
select prenom, couleur from profiles where id = '00000000-0000-0000-0000-0000000000aa';  -- Nouvelle, foret

-- codes d'invitation
reset role;
reset request.jwt.claim.sub;
select length(public.nouveau_code_invitation('DD')) as longueur_code;          -- 9 (XXXX-XXXX), depuis l'éditeur SQL
select code_hash is not null as empreinte, code_utilise_le is null as neuf from invitations where prenom = 'DD';
set role authenticated;
set request.jwt.claim.sub = :M;
select public.nouveau_code_invitation('DD');                                    -- ERREUR attendue (Mélanie n'est pas admin)
select count(*) as mel_voit_invitations from public.etat_invitations();         -- 0
reset role;
update profiles set admin = true where prenom = 'Emma';
set role authenticated;
set request.jwt.claim.sub = :E;
select length(public.nouveau_code_invitation('Mélanie')) as code_par_emma;     -- 9
select prenom, a_un_code from public.etat_invitations();                         -- 4 lignes
set role anon;
select public.nouveau_code_invitation('DD');                                    -- ERREUR attendue (anon)
reset role;

-- une amie ne peut pas se donner le statut d'admin
set role authenticated;
set request.jwt.claim.sub = :M;
update profiles set admin = true where id = auth.uid();                        -- ERREUR attendue (colonne interdite)
update profiles set avatar = 'tricorne' where id = auth.uid();                 -- 1 ligne
reset role;

-- durcissement (0008)
set role anon;
select count(*) from public.restaurants;                                       -- ERREUR attendue (anon n'a aucun droit)
set role authenticated;
set request.jwt.claim.sub = :E;
update restaurants set nom = 'Piraté';                                         -- ERREUR attendue (pas de droit de modifier)
update ratings set restaurant_id = (select id from restaurants where nom = 'Futur') where user_id = auth.uid(); -- ERREUR attendue (une note ne change pas de resto)
update ratings set maj_le = now() where user_id = auth.uid();                  -- ERREUR attendue (colonne interdite)
insert into restaurants (nom, regime, pourquoi) values ('Long', 'Vegan', repeat('x', 501)); -- ERREUR attendue (trop long)
insert into ratings (restaurant_id, user_id, plats) select id, auth.uid(), 5 from restaurants where nom = 'Futur'
  on conflict (restaurant_id, user_id) do update set restaurant_id = excluded.restaurant_id, user_id = excluded.user_id, plats = excluded.plats; -- 1 ligne (brouillon, comme l'app)
insert into ratings (restaurant_id, user_id, plats) select id, auth.uid(), 7 from restaurants where nom = 'Futur'
  on conflict (restaurant_id, user_id) do update set restaurant_id = excluded.restaurant_id, user_id = excluded.user_id, plats = excluded.plats; -- 1 ligne (mise à jour du brouillon)
truncate public.ratings;                                                        -- ERREUR attendue
select count(*) as invitations_lisibles from public.invitations;               -- ERREUR attendue
insert into storage.objects (bucket_id, name) values ('photos', 'pas-une-sortie/x.jpg'); -- ERREUR attendue (dossier inconnu)
insert into storage.objects (bucket_id, name) select 'photos', id::text || '/x.jpg' from visits limit 1; -- 1 ligne
set realtime.topic = 'sortie:abc';
insert into realtime.messages (topic) values ('sortie:abc');                   -- 1 ligne
set realtime.topic = 'autre';
insert into realtime.messages (topic) values ('autre');                        -- ERREUR attendue
set request.jwt.claim.sub = :X;
set realtime.topic = 'sortie:abc';
insert into realtime.messages (topic) values ('sortie:abc');                   -- ERREUR attendue (intrus)
reset role;
reset request.jwt.claim.sub;
select length(public.nouveau_code_invitation('Emma')) as code_sans_biais;     -- 9
-- 0009 gestion : corriger un resto, corriger ou supprimer une sortie, effacer ses photos
set role authenticated;
set request.jwt.claim.sub = :M;
insert into restaurants (nom, regime, pourquoi) values ('Envie', 'Végé', 'Idée de Mel') returning nom;
update restaurants set cuisine = 'Thaï', regime = 'Vegan' where nom = 'Envie';    -- 1 ligne
set request.jwt.claim.sub = :E;
update restaurants set cuisine = 'Lao' where nom = 'Envie';                       -- 1 ligne (toute membre)
update restaurants set pourquoi = 'Pas ton idée' where nom = 'Envie';             -- ERREUR attendue (pourquoi de Mel)
update restaurants set nom = 'Autre' where nom = 'Envie';                         -- ERREUR attendue (nom non modifiable)
insert into visits (restaurant_id, date) select id, current_date from restaurants where nom = 'Envie';
insert into ratings (restaurant_id, plats) select id, 6 from restaurants where nom = 'Envie';  -- brouillon d'Emma
insert into photos (visit_id, chemin) select v.id, v.id::text || '/a.jpg' from visits v join restaurants r on r.id = v.restaurant_id where r.nom = 'Envie';
insert into storage.objects (bucket_id, name) select 'photos', v.id::text || '/a.jpg' from visits v join restaurants r on r.id = v.restaurant_id where r.nom = 'Envie';
delete from storage.objects where name like '%/a.jpg';                            -- 0 ligne (photo encore affichée)
update visits set date = current_date - 3 where restaurant_id = (select id from restaurants where nom = 'Envie'); -- 1 ligne
update visits set date = current_date + 3 where restaurant_id = (select id from restaurants where nom = 'Envie'); -- ERREUR attendue (futur)
update visits set date = current_date - 1 where restaurant_id = (select id from restaurants where nom = 'Jah Jah'); -- 0 ligne (notes validées)
select supprimer_sortie((select id from visits where restaurant_id = (select id from restaurants where nom = 'Jah Jah'))); -- ERREUR attendue (notes validées)
set request.jwt.claim.sub = :D;
select supprimer_sortie((select id from visits where restaurant_id = (select id from restaurants where nom = 'Envie'))) as fichier; -- 1 chemin
select count(*) as brouillons_restants from ratings where restaurant_id = (select id from restaurants where nom = 'Envie'); -- 0
delete from storage.objects where name like '%/a.jpg';                            -- 1 ligne (fichier orphelin)
set request.jwt.claim.sub = :X;
select supprimer_sortie((select id from visits limit 1));                        -- ERREUR attendue (intrus)
reset role;
reset request.jwt.claim.sub;
-- 0010 profil : surnom, plat totem, « sans moi »
set role authenticated;
set request.jwt.claim.sub = :M;
update profiles set surnom = 'Reine du houmous', plat_totem = 'Mafé', sans_moi = '{coriandre,champignons}' where id = auth.uid(); -- 1 ligne
update profiles set surnom = repeat('x', 41) where id = auth.uid();                       -- ERREUR attendue (surnom trop long)
update profiles set sans_moi = array_fill('x'::text, array[9]) where id = auth.uid();     -- ERREUR attendue (9 « sans moi »)
update profiles set sans_moi = '{""}' where id = auth.uid();                              -- ERREUR attendue (mot vide)
update profiles set surnom = 'Pirate' where id <> auth.uid();                             -- 0 ligne (le profil des autres)
reset role;
reset request.jwt.claim.sub;
-- 0011 accessoires
set role authenticated;
set request.jwt.claim.sub = :M;
update profiles set avatar = 'casque' where id = auth.uid();                  -- 1 ligne
update profiles set avatar = 'chapeau-pirate' where id = auth.uid();          -- ERREUR attendue (accessoire inconnu)
reset role;
reset request.jwt.claim.sub;
-- 0012 avatars du logo et humeurs
set role authenticated;
set request.jwt.claim.sub = :M;
update profiles set avatar = 'viking', humeur = 'blase' where id = auth.uid(); -- 1 ligne
update profiles set avatar = 'beret' where id = auth.uid();                   -- ERREUR attendue (accessoire retiré)
update profiles set humeur = 'hilare' where id = auth.uid();                   -- ERREUR attendue (humeur inconnue)
update profiles set humeur = 'mort' where id <> auth.uid();                   -- 0 ligne (le profil des autres)
reset role;
reset request.jwt.claim.sub;
-- 0013 humeur ravie
set role authenticated;
set request.jwt.claim.sub = :M;
update profiles set humeur = 'ravie' where id = auth.uid();   -- 1 ligne
update profiles set humeur = 'extase' where id = auth.uid();  -- ERREUR attendue (humeur inconnue)
reset role;
reset request.jwt.claim.sub;
-- 0014 couleurs en plus
set role authenticated;
set request.jwt.claim.sub = :M;
update profiles set couleur = 'menthe' where id = auth.uid();   -- 1 ligne
update profiles set couleur = 'fuchsia' where id = auth.uid();  -- ERREUR attendue (couleur inconnue)
reset role;
reset request.jwt.claim.sub;
-- 0016 révélation manuelle : les 3 valident, rien ne se voit tant que personne n'appuie
set role authenticated;
set request.jwt.claim.sub = :E;
insert into restaurants (nom, regime) values ('Manuel', 'Végé');
insert into visits (restaurant_id, date) select id, current_date from restaurants where nom = 'Manuel';
insert into ratings (restaurant_id, plats, originalite, ambiance, service, prix, validee_le) select id, 8,8,8,8,8, now() from restaurants where nom = 'Manuel';
set request.jwt.claim.sub = :M;
insert into ratings (restaurant_id, plats, originalite, ambiance, service, prix, validee_le) select id, 7,7,7,7,7, now() from restaurants where nom = 'Manuel';
set request.jwt.claim.sub = :D;
insert into ratings (restaurant_id, plats, originalite, ambiance, service, prix, validee_le) select id, 6,6,6,6,6, now() from restaurants where nom = 'Manuel';
select count(*) as dd_voit_manuel_avant from ratings r join restaurants x on x.id = r.restaurant_id where x.nom = 'Manuel';  -- 1 (la sienne)
update ratings set plats = 9 where user_id = auth.uid() and restaurant_id = (select id from restaurants where nom = 'Manuel');  -- 1 ligne (encore modifiable)
select reveler_quand_meme((select v.id from visits v join restaurants x on x.id = v.restaurant_id where x.nom = 'Manuel'));  -- ok
select count(*) as dd_voit_manuel_apres from ratings r join restaurants x on x.id = r.restaurant_id where x.nom = 'Manuel';  -- 3
update ratings set plats = 2 where user_id = auth.uid() and restaurant_id = (select id from restaurants where nom = 'Manuel');  -- ERREUR attendue (révélée)
reset role;
reset request.jwt.claim.sub;
