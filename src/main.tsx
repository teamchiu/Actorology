import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.tsx';
import './index.css';
import './quiet-precision.css';
import './product-design.css';
import './design-engineering.css';

// Production Force: MSW completely removed to ensure zero mock data in any environment.
const root = document.getElementById('root') as HTMLElement;

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const reloadKey = 'actorology-dev-sw-reset';
    navigator.serviceWorker.getRegistrations()
      .then(async (registrations) => {
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if (navigator.serviceWorker.controller && sessionStorage.getItem(reloadKey) !== 'done') {
          sessionStorage.setItem(reloadKey, 'done');
          window.location.reload();
        }
      })
      .catch((error) => console.warn('[Dev] Failed to unregister service workers:', error));

    if ('caches' in window) {
      caches.keys()
        .then((keys) => keys.forEach((key) => caches.delete(key)))
        .catch((error) => console.warn('[Dev] Failed to clear caches:', error));
    }
  });

  import('./stores/useAuthStore').then(({ useAuthStore }) => {
    (window as unknown as { __useAuthStore?: unknown }).__useAuthStore = useAuthStore;
  });
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </React.StrictMode>,
);
