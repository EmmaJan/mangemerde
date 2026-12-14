import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { chargerDesignSystem } from '../ds';
import { Presentation } from './Presentation';
import './presentation.css';

const racine = createRoot(document.getElementById('presentation')!);

chargerDesignSystem()
  .then(() => racine.render(<StrictMode><Presentation /></StrictMode>))
  .catch(() => {
    document.getElementById('presentation')!.textContent = "La page n'a pas pu se charger. Recharge-la dans un instant.";
  });
