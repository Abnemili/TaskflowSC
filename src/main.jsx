import { installDemo } from './demo/runtime';
installDemo();
if (['/login', '/signup', '/profile'].includes(location.pathname.replace(/\/$/, ''))) history.replaceState(null, '', '/#/team');
const { mountPreview } = await import('./preview');
await mountPreview();
