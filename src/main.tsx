import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/index.css';
import './styles/global.scss';
import { App } from './App';
import { MockApiControls } from './mocks/MockApiControls';
import { worker } from './mocks/browser';

await worker.start({ onUnhandledRequest: 'bypass', quiet: true });

const container = document.getElementById('root');
if (!container) throw new Error('Root element is missing.');

createRoot(container).render(
  <StrictMode>
    <App />
    <MockApiControls />
  </StrictMode>,
);
