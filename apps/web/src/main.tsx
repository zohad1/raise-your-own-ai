import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './base.css';
import App from './App.tsx';
import { wake } from './store.ts';

void wake();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register('/sw.js');
}
