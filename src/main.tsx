import React from 'react';
import ReactDOM from 'react-dom/client';

import '@fontsource/geist/500.css';
import '@fontsource/geist/600.css';
import '@fontsource/geist/700.css';
import '@fontsource/geist-mono/500.css';
import '@fontsource/geist-mono/600.css';
import '@fontsource/manrope/700.css';

import './styles/global.css';
import './styles/vault.css';
import './styles/intro.css';
import './styles/login.css';
import './styles/history.css';
import './styles/flows.css';
import './styles/type.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/shallot.css';
import './styles/shallot-retro.css';
import './styles/jobs.css';
import './styles/jobs-ui.css';
import './styles/jobs-ux.css';
import './styles/phone.css';

import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
