import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { initPersistence } from './persistence/bootstrap';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

initPersistence();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
