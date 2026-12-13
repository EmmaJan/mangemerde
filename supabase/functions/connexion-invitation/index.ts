// Échange un code d'invitation contre une session, sans envoyer d'e-mail.
// 1. Le code (8 caractères) est comparé à son empreinte dans public.invitations.
// 2. Si le compte n'existe pas encore, il est créé (son profil suit, par le déclencheur creer_profil_invite).
// 3. On génère un jeton de connexion à usage unique, que l'app échange contre une session (verifyOtp).
// Un code sert une fois. Il reste valable 15 minutes après sa première utilisation, si le réseau a coupé.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINES = ['https://mangemerde.vercel.app', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173'];
const GRACE_MS = 15 * 60 * 1000;

function entetes(req: Request): Record<string, string> {
  const origine = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINES.includes(origine) ? origine : ORIGINES[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}

async function empreinte(texte: string): Promise<string> {
  const octets = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)));
  return Array.from(octets, (o) => o.toString(16).padStart(2, '0')).join('');
}

function cleSecrete(): string {
  try {
    const cles = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    if (cles.default) return cles.default;
  } catch { /* anciennes clés */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  const h = entetes(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const repondre = (corps: unknown, statut = 200) =>
    new Response(JSON.stringify(corps), { status: statut, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return repondre({ erreur: 'methode' }, 405);

  try {
    const { code } = await req.json().catch(() => ({ code: '' }));
    const propre = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (propre.length !== 8) return repondre({ erreur: 'code' }, 400);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, cleSecrete(), { auth: { persistSession: false, autoRefreshToken: false } });
    const hash = await empreinte(propre);
    const { data: inv, error: e1 } = await admin.from('invitations')
      .select('email, code_utilise_le').eq('code_hash', hash).maybeSingle();
    if (e1) throw e1;
    // Mauvais code : on ralentit, pour qu'essayer au hasard ne mène nulle part.
    if (!inv) { await pause(800); return repondre({ erreur: 'code' }, 400); }
    if (inv.code_utilise_le && Date.now() - new Date(inv.code_utilise_le).getTime() > GRACE_MS) {
      return repondre({ erreur: 'deja' }, 400);
    }

    let lien = await admin.auth.admin.generateLink({ type: 'magiclink', email: inv.email });
    if (lien.error) {
      // Pas encore de compte : on le crée, confirmé, sans e-mail d'invitation.
      const cree = await admin.auth.admin.createUser({ email: inv.email, email_confirm: true });
      if (cree.error) throw cree.error;
      lien = await admin.auth.admin.generateLink({ type: 'magiclink', email: inv.email });
      if (lien.error) throw lien.error;
    }

    if (!inv.code_utilise_le) {
      await admin.from('invitations').update({ code_utilise_le: new Date().toISOString() }).eq('code_hash', hash);
    }
    return repondre({ token_hash: lien.data.properties.hashed_token });
  } catch (e) {
    console.error('connexion-invitation', e);
    return repondre({ erreur: 'serveur' }, 500);
  }
});
