-- Chacune modifie son avatar, sa couleur, son app pour le vélo et l'accueil vu. Rien d'autre :
-- ni son prénom (les invitations s'y rattachent), ni le statut d'admin (qui crée les codes des autres).
revoke update on public.profiles from authenticated, anon;
grant update (avatar, couleur, app_velo, accueillie) on public.profiles to authenticated;
