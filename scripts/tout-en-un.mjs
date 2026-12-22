// Regroupe supabase/migrations/*.sql dans supabase/tout-en-un.sql, pour une installation en un seul collage.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dossier = new URL('../supabase/migrations/', import.meta.url);
const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.sql')).sort();
const morceaux = fichiers.map((f) => `-- ═══ ${f} ═══\n${readFileSync(new URL(f, dossier), 'utf8').trimEnd()}\n`);
writeFileSync(new URL('../supabase/tout-en-un.sql', import.meta.url),
  `-- MangeMerde : les migrations d'un coup, à coller une seule fois dans l'éditeur SQL de Supabase.\n` +
  `-- Généré par \`npm run sql\` à partir de supabase/migrations/ (ne pas modifier à la main).\n\n` + morceaux.join('\n'));
console.log(`${fichiers.length} migrations regroupées.`);
