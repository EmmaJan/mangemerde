import { Copine } from './ecrans/Copine';
import { Album } from './ecrans/Album';
import { CabineProfil } from './ecrans/Cabine';
import { useCallback, useEffect, useState } from 'react';
import { store } from './data';
import { Accueil, Souvenirs } from './ecrans/Accueil';
import { AjouterResto } from './ecrans/AjouterResto';
import { ATable } from './ecrans/ATable';
import { Connexion } from './ecrans/Connexion';
import { Fiche } from './ecrans/Fiche';
import { Noter } from './ecrans/Noter';
import { Onglets } from './ecrans/Onglets';
import { SortieEcran } from './ecrans/Sortie';
import { AppProvider, useApp, useRoute } from './lib/app';
import { relancerEnvois } from './lib/photos';

export function App() {
  const [moiId, setMoiId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    void store.session().then((id) => {
      setMoiId(id);
      if (id) relancerEnvois(store);
    });
  }, []);

  const deconnectee = useCallback(() => setMoiId(null), []);

  if (moiId === undefined) return null;
  if (moiId === null) return <Connexion onConnectee={(id) => { setMoiId(id); relancerEnvois(store); }} />;
  return (
    <AppProvider key={moiId} moiId={moiId} onDeconnexion={deconnectee}>
      <Routes />
    </AppProvider>
  );
}

function Routes() {
  const r = useRoute();
  const { moi } = useApp();
  // Première ouverture : « Salut », avatar, 3 écrans courts.
  if (!moi.accueillie) return <Accueil />;
  switch (r.ecran) {
    case 'souvenirs': return <Souvenirs />;
    case 'souvenir': return <AjouterResto key="souvenir" souvenir />;
    case 'a-table': return <ATable />;
    case 'ajouter': return <AjouterResto key="ajouter" />;
    case 'resto': return <Fiche key={r.id} id={r.id} />;
    case 'sortie': return <SortieEcran key={r.id} id={r.id} />;
    case 'noter': return <Noter key={r.id} id={r.id} />;
    case 'cabine': return <CabineProfil />;
    case 'album': return <Album />;
    case 'copine': return <Copine key={r.id} id={r.id} />;
    default: return <Onglets onglet={r.onglet} />;
  }
}
