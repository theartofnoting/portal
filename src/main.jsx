import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lora/vietnamese-400.css';
import '@fontsource/lora/vietnamese-400-italic.css';
import '@fontsource/lora/vietnamese-500.css';
import '@fontsource/lora/vietnamese-600.css';
import '@fontsource/lora/latin-400.css';
import '@fontsource/lora/latin-400-italic.css';
import '@fontsource/lora/latin-500.css';
import '@fontsource/lora/latin-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-400-italic.css';
import '@fontsource/be-vietnam-pro/vietnamese-500.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-700.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/latin-400-italic.css';
import '@fontsource/be-vietnam-pro/latin-500.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/latin-700.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import App from './App.jsx';
import './index.css';
import './story.css';
import './resident.css';

const privateSessionEnabled = import.meta.env.VITE_PRIVATE_PREVIEW === '1';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App privateSession={privateSessionEnabled} />
  </React.StrictMode>
);
