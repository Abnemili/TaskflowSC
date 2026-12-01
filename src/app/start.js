import { loadSocketIo } from './chat';
import { createApp } from './session';
import { getState, registerActions, setState } from './store';

const PRESENCE_MS = 30000;

const safely = (work, fallback = null) => { try { return work(); } catch { return fallback; } };

// The browser side of the app: storage, the session cookie marker, navigation.
export const browserEnv = {
  storage: {
    get: key => safely(() => localStorage.getItem(key)),
    set: (key, value) => safely(() => localStorage.setItem(key, value)),
    remove: key => safely(() => localStorage.removeItem(key)),
  },
  // The sign-in page shows this message once.
  session: { notice: text => safely(() => sessionStorage.setItem('taskflow_notice', text)) },
  // taskflow_known outlives a page load, so a cold load can tell a signed-out
  // visitor from a session /api/me has not answered yet.
  cookies: {
    hasMarker: () => /(?:^|;\s*)taskflow_known=1/.test(document.cookie),
    clearMarker: () => safely(() => { document.cookie = 'taskflow_known=; Path=/; Max-Age=0'; }),
  },
  go: path => { window.location.hash = `#${path}`; },
  leave: url => window.location.assign(url),
  now: () => Date.now(),
  hidden: () => document.hidden,
  focus: selector => requestAnimationFrame(() => document.querySelector(selector)?.focus()),
  emit: (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail })),
  connect: loadSocketIo,
};

export function startApp() {
  // The app has one light theme; forget the choice older versions stored.
  browserEnv.storage.remove('taskflow_theme');
  const app = createApp({ get: getState, set: setState }, browserEnv);
  registerActions(app.actions);
  setInterval(app.presenceTick, PRESENCE_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void app.presenceTick(); });
  void app.start();
}
