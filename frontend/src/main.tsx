import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-ethiopic/ethiopic-400.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-600.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-700.css';
import './tailwind.css';
import './styles.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
