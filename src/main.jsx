import { installDemo } from './demo/runtime';
installDemo();
if (['/login', '/signup', '/profile'].includes(location.pathname.replace(/\/$/, ''))) history.replaceState(null, '', '/#/team');
// Finish evaluating the entry module before mounting shared UI chunks. A
// top-level await here can deadlock if a shared helper is emitted in this chunk.
import('./preview').then(({ mountPreview }) => mountPreview()).catch(error => {
  console.error('The showcase could not load.', error);
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = 'TaskFlow could not load. Please refresh and try again.';
  document.getElementById('root').replaceChildren(message);
});
