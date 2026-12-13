// Recopie le design system exporté (dossier project/ de l'artefact Design System)
// dans public/ds/mangemerde et src/ds/mangemerde.d.ts.
// Usage : npm run sync-ds -- /chemin/vers/project
import { cpSync, rmSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const src = resolve(process.argv[2] ?? '');
if (!process.argv[2] || !existsSync(join(src, 'components/bundle.js'))) {
  console.error('Donne le dossier project/ du design system : npm run sync-ds -- /chemin/project');
  process.exit(1);
}
const dest = resolve('public/ds/mangemerde');
rmSync(dest, { recursive: true, force: true });
for (const part of ['tokens.css', 'fonts', 'assets']) cpSync(join(src, part), join(dest, part), { recursive: true });
for (const f of ['bundle.js', 'bundle.css']) cpSync(join(src, 'components', f), join(dest, 'components', f));
copyFileSync(join(src, 'components/index.d.ts'), resolve('src/ds/mangemerde.d.ts'));
// Les README des assets ne servent pas à l'app.
for (const group of readdirSync(join(dest, 'assets'))) rmSync(join(dest, 'assets', group, 'README.md'), { force: true });
console.log('Design system recopié dans', dest);
