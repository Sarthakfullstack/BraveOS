import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BraveOSPopup } from '@/src/app/BraveOSPopup';
import '@/src/styles/tokens.css';
import '@/src/styles/reset.css';
import '@/src/styles/animations.css';

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <BraveOSPopup />
    </StrictMode>,
  );
}
