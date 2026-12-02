// The showcase replaces only the server connection; original UI stays intact.
import { installDemo } from './demo/runtime';
installDemo();

// The product uses hash routes; login and signup use the team's
// cookie-session API through the React account entry.
const authRoutes = new Set(['/signup', '/login']);
const pathname = window.location.pathname.replace(/\/$/, '') || '/';

// Sign-in belongs to the React account screens, so these hashes hand over
// to their pathname routes.
const authHashes = new Map([['#/login', '/login'], ['#/signup', '/signup']]);
function redirectAuthHash() {
  const target = authHashes.get(window.location.hash);
  if (!target) return false;
  window.location.replace(target);
  return true;
}

async function start() {
  if (redirectAuthHash()) return;
  if (pathname === '/profile') {
    // OAuth callbacks can arrive without the login form. The marker tells
    // the app to verify the HttpOnly session through /api/me.
    try { document.cookie = 'taskflow_known=1; Path=/; Max-Age=86400; SameSite=Lax'; } catch {}
    window.location.replace('/#/profile');
    return;
  }
  if (authRoutes.has(pathname)) {
    await import('./api-app.jsx');
  } else {
    window.addEventListener('hashchange', redirectAuthHash);
    const { mountPreview } = await import('./preview.js');
    await mountPreview();
  }
}

start().catch(() => {
  const message = document.createElement('p');
  message.textContent = 'TaskFlow could not load. Please refresh the page and try again.';
  message.setAttribute('role', 'alert');
  document.getElementById('root').replaceChildren(message);
});
