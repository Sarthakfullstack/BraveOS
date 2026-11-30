import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BraveOSHome } from '@/src/app/BraveOSHome';
import '@/src/styles/tokens.css';
import '@/src/styles/reset.css';
import '@/src/styles/animations.css';

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <BraveOSHome />
    </StrictMode>,
  );
}
