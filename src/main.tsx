import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import CollaborationApp from './CollaborationApp.tsx';
import HomePage from './HomePage.tsx';
import './index.css';

function getRootComponent() {
  const path = window.location.pathname;
  if (path === '/collaborate' || path.startsWith('/collaborate/')) {
    return CollaborationApp;
  }
  if (path === '/ide' || path.startsWith('/ide/')) {
    return App;
  }
  return HomePage;
}

const RootComponent = getRootComponent();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootComponent />
  </StrictMode>,
);
