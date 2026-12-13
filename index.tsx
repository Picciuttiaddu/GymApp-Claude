
import React from 'react';
import ReactDOM from 'react-dom/client';
// Strictly relative import to fix module resolution error
import App from './App'; 
import { I18nProvider } from './context/I18nContext';

// Force update check v3.0.0

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Impossibile trovare l'elemento root a cui montare l'app");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>
);
