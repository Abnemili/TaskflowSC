import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { startApp } from '../app/start';
import AppFrame from './AppFrame';

// The whole product page: the store starts the session check, React draws it.
export function mountApp(element) {
  startApp();
  createRoot(element).render(<StrictMode><HashRouter><AppFrame /></HashRouter></StrictMode>);
}
