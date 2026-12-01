import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from '@instinct/files';
import { App } from './App';
import './style.css';

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);

// PWA: register the service worker in production builds only.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const url = import.meta.env.BASE_URL + 'sw.js';
    navigator.serviceWorker.register(url).catch(() => { /* offline support is optional */ });
  });
}
