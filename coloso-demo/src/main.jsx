import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/archivo/standard.css';
import '@fontsource/dm-mono/latin-400.css';
import App from './App.jsx';
import './styles.css';
import './cinema.css';
import './ivory.css';
import './product.css';
import './workspace.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
);
