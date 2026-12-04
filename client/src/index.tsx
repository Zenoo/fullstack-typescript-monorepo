import React, { Suspense } from 'react';
import { BrowserRouter } from 'react-router';
import { createRoot } from 'react-dom/client';
import App from './App';
import Loader from './components/Loader';
import { LanguageProvider } from './hooks/useLanguage';
import './i18n';
import { ColorModeProvider } from './theme/ColorModeContext';

const container = document.getElementById('root');

if (!container) {
  throw new Error('No root element found');
}

const root = createRoot(container);

root.render(
  <Suspense fallback={<Loader />}>
    <LanguageProvider>
      <BrowserRouter>
        <ColorModeProvider><App /></ColorModeProvider>
      </BrowserRouter>
    </LanguageProvider>
  </Suspense>,
);
