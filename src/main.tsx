import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker for PWA offline capability & auto updates
if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('Pendaftaran service worker gagal:', error);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
