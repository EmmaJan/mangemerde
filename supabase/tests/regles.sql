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
update ratings set plats = 3 where user_id = auth.uid();            -- ERREUR attendue (définitive)
select reveler_quand_meme((select id from visits));                 -- ERREUR attendue (2 sur 3)
-- Mel complète et valide
set request.jwt.claim.sub = :M;
update ratings set originalite=9, ambiance=8, service=9, prix=8, validee_le = now() where user_id = auth.uid();
select count(*) as mel_voit_avant_revel from ratings;               -- 1
select reveler_quand_meme((select id from visits));                 -- ok
select count(*) as mel_voit_apres_revel from ratings;               -- 2
set request.jwt.claim.sub = :D;
select count(*) as dd_voit from ratings;                            -- 0
insert into ratings (restaurant_id, plats, originalite, ambiance, service, prix, validee_le) select id, 9,5,9,9,9, now() from restaurants;
select count(*) as dd_voit_apres from ratings;                      -- 3
-- commentaire après coup
set request.jwt.claim.sub = :E;
update ratings set commentaire = 'Top' where user_id = auth.uid() and commentaire is null;
update ratings set commentaire = 'Autre' where user_id = auth.uid(); -- ERREUR attendue
-- visites : pas de modif directe de revelee_le
update visits set revelee_le = null;                                -- 0 ligne (pas de policy)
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
update profiles set prenom = 'X' where id <> auth.uid();            -- 0 ligne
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
insert into public.invitations values ('nouvelle@x.fr', 'Nouvelle', 'noeud', 'foret');
insert into auth.users values ('00000000-0000-0000-0000-0000000000aa', 'Nouvelle@X.fr');
select prenom, couleur from profiles where id = '00000000-0000-0000-0000-0000000000aa';  -- Nouvelle, foret
