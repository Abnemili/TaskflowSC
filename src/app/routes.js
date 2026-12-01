// Hash routes, page ids and titles. No React and no DOM, so they can be tested.
export const PAGES = {
  '03': 'Privacy policy', '04': 'Terms of service', '05': 'Service status', '06': 'Your spaces',
  '07': 'Personal dashboard', '08': 'My tasks', '09': 'Personal goals', '10': 'Calendar',
  '11': 'Team dashboard', '12': 'Projects', '13': 'Project details', '14': 'Task details',
  '15': 'Members', '16': 'Chat', '17': 'Analytics', '18': 'Knowledge assistant',
  '20': 'Roles & access', '21': 'Workspace settings', '22': 'Profile', '23': 'Account settings',
  '24': 'Friends', '25': 'Notifications', '26': 'API tokens', '27': 'Create space',
  '28': 'Create project', '29': 'Create task', '30': 'Invite members', '37': 'Member profile', '34': 'User administration', '36': 'Design system',
};

export const ALIASES = {
  spaces: '06', dashboard: '07', tasks: '08', goals: '09', calendar: '10', team: '11', projects: '12', people: '15',
  chat: '16', analytics: '17', assistant: '18', settings: '21', profile: '22', friends: '24', privacy: '03', terms: '04',
  status: '05', roles: '20', account: '23', notifications: '25', api: '26', create: '27', 'new-project': '28',
  'new-task': '29', invite: '30', design: '36',
};

export const PUBLIC_IDS = new Set(['03', '04', '05', '36']);

export const titleOf = id => PAGES[id] || 'Dashboard';

// "/project/5" -> { name: 'project', id: '5', entity: '' }; aliases become screens.
export function parseRoute(path) {
  const bits = String(path || '').replace(/^#?\/?/, '').split('/');
  let name = bits[0] || 'home', id = bits[1] || '07';
  const alias = ALIASES[name];
  if (alias) { name = 'screen'; id = alias; }
  return { name, id, entity: bits[2] || '' };
}

export function pageId(route) {
  return { profile: '22', task: '14', project: '13', admin: '34', member: '37' }[route.name] || (route.name === 'screen' ? route.id : '07');
}

export const isPublic = route => route.name === 'home' || (route.name === 'screen' && PUBLIC_IDS.has(route.id));

// The address of a page id, as a router path ("/team", "/screen/14").
export function pathFor(id) {
  const alias = Object.keys(ALIASES).find(key => ALIASES[key] === id);
  return alias ? `/${alias}` : `/screen/${id}`;
}

export function documentTitle(route, adminAccess) {
  const id = pageId(route);
  const name = route.name === 'home' ? 'Make work flow'
    : route.name === 'admin' ? (adminAccess === true ? (route.entity ? 'Account details' : 'User administration') : 'Platform admin')
      : titleOf(id);
  return `${name} · TaskFlow`;
}
