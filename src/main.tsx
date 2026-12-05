import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Nettoie d'éventuels anciens Service Workers OneSignal enregistrés à la racine "/"
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map((reg) => {
          const scriptUrl =
            reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
          if (
            scriptUrl.endsWith('/OneSignalSDKWorker.js') &&
            !scriptUrl.includes('/onesignal/')
          ) {
            return reg.unregister().catch(() => false);
          }
          return Promise.resolve(false);
        })
      );

      await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
    } catch {
      // Ignore silent SW registration errors
    }
  });
}

