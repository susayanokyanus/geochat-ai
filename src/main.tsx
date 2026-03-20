import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { APIProvider } from '@vis.gl/react-google-maps';
import App from './App.tsx';
import './index.css';

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <APIProvider apiKey={API_KEY} version="weekly">
      <App />
    </APIProvider>
  </StrictMode>,
);
