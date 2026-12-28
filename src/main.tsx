import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ignoreDoubleTaps } from './lib/doubleTap';
import { requestPersistentStorage } from './lib/storage';
import { saveDefaultWeightUnitIfMissing } from './lib/savedData';
import { keepOffline } from './offline/register';
import './index.css';

requestPersistentStorage();
saveDefaultWeightUnitIfMissing();
ignoreDoubleTaps();
if (import.meta.env.PROD) keepOffline();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
