import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { chargerDesignSystem } from './ds';
import './styles.css';

const racine = createRoot(document.getElementById('app')!);

chargerDesignSystem()
  .then(() => racine.render(<StrictMode><App /></StrictMode>))
  .catch(() => {
    document.getElementById('app')!.textContent = "L'app n'a pas pu se charger. Vérifie le réseau et recharge la page.";
  });
