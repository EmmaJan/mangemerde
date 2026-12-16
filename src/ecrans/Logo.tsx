import { asset } from '../ds';

/** Le logo en tête des écrans principaux : la marque, sans action (on y est déjà). */
export function Logo() {
  return (
    <header className="flex items-center pt-(--space-2)">
      <img src={asset('compact-rouge')} alt="MangeMerde" className="h-7 w-auto" />
    </header>
  );
}
