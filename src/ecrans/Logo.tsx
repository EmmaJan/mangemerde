import { asset } from '../ds';

/** Le logo en tête des écrans principaux : la marque, sans action (on y est déjà). */
export function Logo() {
  return (
    <header className="flex justify-center pt-(--space-2)">
      <img src={asset('principal-rouge')} alt="MangeMerde" className="h-12 w-auto" />
    </header>
  );
}
