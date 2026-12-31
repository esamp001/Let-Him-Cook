import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import { CurrentUserProvider } from './components/CurrentUserProvider';
import { FavoritesProvider } from './components/FavoritesProvider';
import { culinaryTheme } from './theme/themeConfig';
import './index.css';
import App from './App.tsx';

// Development always loads fresh files, so only the built app is kept on the device.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/service-worker.js');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ConfigProvider theme={culinaryTheme}>
        <AntApp>
          <CurrentUserProvider>
            <FavoritesProvider>
              <App />
            </FavoritesProvider>
          </CurrentUserProvider>
        </AntApp>
      </ConfigProvider>
    </BrowserRouter>
  </StrictMode>,
);
