// La vraie base. Les règles (notes cachées, note définitive, révélation) sont
// appliquées par Postgres : voir supabase/migrations/0001_init.sql.
import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import { LIMITES_PROFIL, nettoyerSansMoi, type Criteres } from '../domain/regles';
import { infosGoogle, placesDisponible, rechercherGoogle, suggestionsGoogle } from './places';
import { ErreurCode, type Note, type Profil, type Resto, type Sortie, type Store } from './types';

interface LigneNote {
  user_id: string;
  plats: number | null;
  originalite: number | null;
  ambiance: number | null;
  service: number | null;
  localisation: number | null;
  prix: number | null;
  commentaire: string | null;
  validee_le: string | null;
}

const versNote = (r: LigneNote): Note => ({
  userId: r.user_id,
  criteres: {
    plats: r.plats, originalite: r.originalite, ambiance: r.ambiance,
    service: r.service, localisation: r.localisation, prix: r.prix
  },
  commentaire: r.commentaire,
  valideeLe: r.validee_le
});

const versResto = (r: Record<string, unknown>): Resto => ({
  id: r.id as string,
  googlePlaceId: (r.google_place_id as string) ?? null,
  nom: r.nom as string,
  ville: (r.ville as string) ?? null,
  quartier: (r.quartier as string) ?? null,
  regime: r.regime as Resto['regime'],
  cuisine: (r.cuisine as string) ?? null,
  pourquoi: (r.pourquoi as string) ?? null,
  ajoutePar: r.ajoute_par as string,
  creeLe: r.cree_le as string
});

const versSortie = (r: Record<string, unknown>): Sortie => ({
  id: r.id as string,
  restaurantId: r.restaurant_id as string,
  date: r.date as string,
  creePar: r.cree_par as string,
  depuisListe: r.depuis_liste as boolean,
  reveleeLe: (r.revelee_le as string) ?? null
});

function ok<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/** Comme ok, pour une réponse qui doit contenir quelque chose. */
function plein<T>(res: { data: T | null; error: { message: string } | null }): T {
  const d = ok(res);
  if (d === null) throw new Error('Réponse vide');
  return d;
}

export function creerStoreSupabase(url: string, cle: string): Store {
  // Passkeys : en bêta chez Supabase depuis mai 2026, l'API peut encore changer.
  const sb = createClient(url, cle, { auth: { persistSession: true, autoRefreshToken: true, experimental: { passkey: true } } });
  const canaux = new Map<string, RealtimeChannel>();

  const moi = async () => {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error('Pas connectée');
    return id;
  };

  return {
    mode: 'supabase',

    async session() {
      const { data } = await sb.auth.getSession();
      return data.session?.user.id ?? null;
    },
    async connexionCode(code) {
      // La fonction connexion-invitation vérifie le code et renvoie un jeton à usage unique.
      const { data, error } = await sb.functions.invoke<{ token_hash?: string; erreur?: string }>('connexion-invitation', { body: { code } });
      if (error) {
        let raison: 'code' | 'deja' | 'trop' | 'reseau' = 'reseau';
        try {
          const corps = await (error as { context?: Response }).context?.json();
          if (corps?.erreur === 'code' || corps?.erreur === 'deja' || corps?.erreur === 'trop') raison = corps.erreur;
        } catch { /* réponse illisible : réseau */ }
        throw new ErreurCode(raison);
      }
      if (!data?.token_hash) throw new ErreurCode('reseau');
      const v = await sb.auth.verifyOtp({ token_hash: data.token_hash, type: 'email' });
      if (v.error || !v.data.user) throw new ErreurCode('reseau');
      return v.data.user.id;
    },
    async etatInvitations() {
      const rows = ok(await sb.rpc('etat_invitations')) as { prenom: string; a_un_code: boolean; code_cree_le: string | null; code_utilise_le: string | null; compte_cree: boolean }[];
      return rows.map((r) => ({ prenom: r.prenom, aUnCode: r.a_un_code, codeCreeLe: r.code_cree_le, codeUtiliseLe: r.code_utilise_le, compteCree: r.compte_cree }));
    },
    async nouveauCode(prenom) {
      return ok(await sb.rpc('nouveau_code_invitation', { p_prenom: prenom })) as string;
    },
    async deconnexion() { await sb.auth.signOut(); },
    passkeyPossible: () => typeof window !== 'undefined' && 'PublicKeyCredential' in window,
    async creerPasskey() { ok(await sb.auth.registerPasskey()); },
    async connexionPasskey() {
      const { data, error } = await sb.auth.signInWithPasskey();
      if (error || !data?.user) throw new Error(error?.message ?? 'Connexion impossible');
      return data.user.id;
    },

    async profils() {
      const rows = plein(await sb.from('profiles').select('id, prenom, avatar, couleur, app_velo, accueillie, admin, surnom, plat_totem, sans_moi, humeur').order('cree_le'));
      return rows.map((r): Profil => ({
        id: r.id, prenom: r.prenom,
        avatar: { accessoire: r.avatar, couleur: r.couleur, humeur: r.humeur ?? 'neutre' },
        appVelo: r.app_velo,
        accueillie: r.accueillie,
        surnom: r.surnom ?? null,
        platTotem: r.plat_totem ?? null,
        sansMoi: r.sans_moi ?? [],
        admin: r.admin
      }));
    },
    async modifierProfil(maj) {
      const id = await moi();
      const ligne: Record<string, unknown> = {};
      if (maj.avatar) { ligne.avatar = maj.avatar.accessoire; ligne.couleur = maj.avatar.couleur; ligne.humeur = maj.avatar.humeur ?? 'neutre'; }
      if (maj.appVelo !== undefined) ligne.app_velo = maj.appVelo;
      if (maj.accueillie !== undefined) ligne.accueillie = maj.accueillie;
      if (maj.surnom !== undefined) ligne.surnom = maj.surnom?.trim().slice(0, LIMITES_PROFIL.surnom) || null;
      if (maj.platTotem !== undefined) ligne.plat_totem = maj.platTotem?.trim().slice(0, LIMITES_PROFIL.platTotem) || null;
      if (maj.sansMoi !== undefined) ligne.sans_moi = nettoyerSansMoi(maj.sansMoi);
      ok(await sb.from('profiles').update(ligne).eq('id', id));
    },

    async retirerResto(restaurantId) {
      ok(await sb.from('restaurants').delete().eq('id', restaurantId));
    },

    async corrigerResto(restaurantId, champs) {
      ok(await sb.from('restaurants').update(champs).eq('id', restaurantId));
    },

    async changerDateSortie(sortieId, date) {
      const res = ok(await sb.from('visits').update({ date }).eq('id', sortieId).select('id'));
      if (!res || res.length === 0) throw new Error('Sortie verrouillée : une note est validée');
    },

    async supprimerSortie(sortieId) {
      const chemins = plein(await sb.rpc('supprimer_sortie', { p_sortie: sortieId })) as unknown as string[];
      // Les fichiers ne sont plus rattachés à rien : la règle de stockage permet de les effacer.
      if (chemins.length > 0) await sb.storage.from('photos').remove(chemins);
    },

    async restos() {
      return plein(await sb.from('restaurants').select('*').order('cree_le')).map(versResto);
    },
    async sorties() {
      return plein(await sb.from('visits').select('*').order('date', { ascending: false })).map(versSortie);
    },

    async ajouterResto(r) {
      if (r.googlePlaceId) {
        const deja = ok(await sb.from('restaurants').select('*').eq('google_place_id', r.googlePlaceId).maybeSingle());
        if (deja) return versResto(deja);
      }
      const row = plein(await sb.from('restaurants').insert({
        google_place_id: r.googlePlaceId, nom: r.nom, ville: r.ville, quartier: r.quartier, regime: r.regime,
        cuisine: r.cuisine ?? null, pourquoi: r.pourquoi ?? null
      }).select().single()) as Record<string, unknown>;
      return versResto(row);
    },

    async creerSortie(restaurantId, date, depuisListe) {
      const deja = ok(await sb.from('visits').select('*').eq('restaurant_id', restaurantId).maybeSingle());
      if (deja) return versSortie(deja);
      const res = await sb.from('visits').insert({ restaurant_id: restaurantId, date, depuis_liste: depuisListe }).select().single();
      // Une autre a créé la même sortie à la même seconde : on prend la sienne.
      if (res.error?.code === '23505') {
        return versSortie(plein(await sb.from('visits').select('*').eq('restaurant_id', restaurantId).single()));
      }
      return versSortie(plein(res));
    },

    async monBrouillon(restaurantId) {
      const id = await moi();
      const row = ok(await sb.from('ratings').select('*').eq('restaurant_id', restaurantId).eq('user_id', id).maybeSingle());
      return row ? versNote(row as LigneNote) : null;
    },

    async enregistrerBrouillon(restaurantId, c: Criteres, commentaire) {
      const id = await moi();
      ok(await sb.from('ratings').upsert({
        restaurant_id: restaurantId, user_id: id,
        plats: c.plats ?? null, originalite: c.originalite ?? null, ambiance: c.ambiance ?? null,
        service: c.service ?? null, localisation: c.localisation ?? null, prix: c.prix ?? null,
        commentaire
      }));
    },

    async validerNote(restaurantId) {
      const id = await moi();
      ok(await sb.from('ratings').update({ validee_le: new Date().toISOString() })
        .eq('restaurant_id', restaurantId).eq('user_id', id).is('validee_le', null));
    },

    async ajouterCommentaire(restaurantId, commentaire) {
      const id = await moi();
      ok(await sb.from('ratings').update({ commentaire })
        .eq('restaurant_id', restaurantId).eq('user_id', id).is('commentaire', null));
    },

    async statuts(restaurantId) {
      const rows = ok(await sb.rpc('statuts_notes', { resto: restaurantId })) as { user_id: string; nb_criteres: number; validee: boolean }[];
      return rows.map((r) => ({ userId: r.user_id, nbCriteres: r.nb_criteres, validee: r.validee }));
    },

    async notesVisibles(restaurantId) {
      // Les règles d'accès ne renvoient que ma note et, une fois révélées, celles des autres.
      return (ok(await sb.from('ratings').select('*').eq('restaurant_id', restaurantId)) as LigneNote[]).map(versNote);
    },

    async revelerQuandMeme(sortieId) {
      ok(await sb.rpc('reveler_quand_meme', { sortie: sortieId }));
    },

    async photos(sortieId) {
      const rows = plein(await sb.from('photos').select('id, user_id, chemin').eq('visit_id', sortieId).order('cree_le'));
      if (rows.length === 0) return [];
      const signees = plein(await sb.storage.from('photos').createSignedUrls(rows.map((r) => r.chemin), 60 * 60));
      return rows.map((r, i) => ({ id: r.id, userId: r.user_id, url: signees[i]?.signedUrl ?? '' }));
    },

    async envoyerPhoto(sortieId, fichier) {
      const chemin = `${sortieId}/${crypto.randomUUID()}.jpg`;
      ok(await sb.storage.from('photos').upload(chemin, fichier, { contentType: 'image/jpeg' }));
      ok(await sb.from('photos').insert({ visit_id: sortieId, chemin }));
    },

    async supprimerPhoto(photoId) {
      const lignes = ok(await sb.from('photos').delete().eq('id', photoId).select('chemin'));
      if (!lignes || lignes.length === 0) throw new Error('Photo introuvable ou pas à toi');
      await sb.storage.from('photos').remove(lignes.map((l) => l.chemin as string));
    },

    ecouter(sortieId, rappel) {
      // Canal privé : seules les membres connectées peuvent l'écouter ou y écrire (règles sur realtime.messages).
      void sb.realtime.setAuth();
      const canal = sb.channel(`sortie:${sortieId}`, { config: { private: true } })
        .on('broadcast', { event: 'maj' }, rappel)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'visits', filter: `id=eq.${sortieId}` }, rappel)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'photos', filter: `visit_id=eq.${sortieId}` }, rappel)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'ratings' }, rappel)
        .subscribe();
      canaux.set(sortieId, canal);
      return () => { canaux.delete(sortieId); void sb.removeChannel(canal); };
    },

    signaler(sortieId) {
      void canaux.get(sortieId)?.send({ type: 'broadcast', event: 'maj', payload: {} });
    },

    // Jamais de lieux fictifs en ligne : sans clé Google, la recherche le dit.
    rechercher: (texte) => rechercherGoogle(texte.slice(0, 100)),
    infos: (placeId) => (placesDisponible() ? infosGoogle(placeId) : Promise.resolve(null)),
    suggestions: (ville) => (placesDisponible() ? suggestionsGoogle(ville) : Promise.resolve([]))
  };
}
