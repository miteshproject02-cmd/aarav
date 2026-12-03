import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Progressive Web App service worker with auto-update
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        // Service worker cached app shell cleanly
      },
    });
  } catch {
    // Ignore service worker registration errors in restricted iframe environments
  }
}

// Google Maps Platform Demo API Key Quota Listener (Tier 1)
if (typeof window !== 'undefined') {
  const win = window as unknown as { gm_authFailure?: () => void };
  const originalAuthFailure = win.gm_authFailure;
  win.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    if (typeof originalAuthFailure === 'function') originalAuthFailure();
  };

  try {
    const originalFetch = window.fetch.bind(window);
    const wrappedFetch: typeof window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      const url = typeof args[0] === 'string' ? args[0] : (args[0] as Request)?.url || '';
      if (
        (response.status === 429 || response.status === 403) &&
        (url.includes('googleapis.com') || url.includes('maps.google.com'))
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      return response;
    };

    const descriptor = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!descriptor || descriptor.writable) {
      window.fetch = wrappedFetch;
    } else if (descriptor.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        configurable: true,
        writable: true,
      });
    }
  } catch {
    // window.fetch is non-configurable in this environment; rely on gm_authFailure listener
  }
}

createRoot(document.getElementById('root')!).render(<App />);
