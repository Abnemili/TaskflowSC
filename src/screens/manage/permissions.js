// Permission codes are API vocabulary; people think in actions. Every label
// reads as something a member of the workspace can actually do.
const LABELS = {
  'workspace.read': 'View workspace', 'workspace.update': 'Edit workspace', 'workspace.delete': 'Delete workspace',
  'roles.read': 'View roles', 'roles.manage': 'Manage roles & access',
  'api_keys.manage': 'Manage API tokens',
  'comments.read': 'View comments', 'comments.create': 'Write comments', 'comments.delete': 'Moderate comments',
  'calendar.read': 'View calendar', 'calendar.write': 'Edit calendar', 'goals.read': 'View goals', 'goals.write': 'Edit goals',
  'members.read': 'View members', 'members.invite': 'Invite people', 'members.manage': 'Change member roles',
  'projects.read': 'View projects', 'projects.create': 'Create projects', 'projects.update': 'Edit projects', 'projects.delete': 'Delete projects',
  'tasks.read': 'View tasks', 'tasks.create': 'Create tasks', 'tasks.update': 'Edit tasks', 'tasks.delete': 'Delete tasks',
  'analytics.read': 'View analytics', 'analytics.export': 'Export reports',
  'chat.read': 'Read conversations', 'chat.write': 'Send messages', 'departments.manage': 'Manage departments',
  'knowledge.read': 'Ask the assistant', 'knowledge.manage': 'Manage knowledge',
};
const VERBS = { read: 'view', update: 'edit', delete: 'delete', create: 'create', manage: 'manage', invite: 'invite', export: 'export', assign: 'assign', read_all: 'view all' };

export function permLabel(code) {
  if (LABELS[code]) return LABELS[code];
  const [resource, action] = String(code).split('.');
  const verb = VERBS[action] || action;
  return String(resource || code).replace(/_/g, ' ') + (verb ? ` · ${verb}` : '');
}

export const PERM_GROUPS = [
  ['Workspace', /^workspace\./], ['People & roles', /^(members|roles)\./], ['Projects', /^projects\./], ['Tasks', /^tasks\./],
  ['Analytics', /^analytics\./], ['Conversations', /^chat\./], ['Planning', /^(calendar|goals|comments)\./], ['Knowledge', /^knowledge\./], ['API', /^api_keys\./],
];

// What a custom role can be given, in the order the editor shows them.
export const ROLE_PERMISSIONS = ['workspace.read', 'workspace.update', 'roles.read', 'roles.manage', 'api_keys.manage', 'members.read', 'members.invite', 'members.manage',
  'projects.read', 'projects.create', 'projects.update', 'projects.delete', 'tasks.read', 'tasks.create', 'tasks.update', 'tasks.delete',
  'analytics.read', 'analytics.export', 'chat.read', 'chat.write', 'knowledge.read', 'knowledge.manage'];

export const TOKEN_SCOPES = ['workspace.read', 'projects.read', 'projects.create', 'projects.update', 'tasks.read', 'tasks.create', 'tasks.update', 'tasks.delete'];

const byLabel = (a, b) => permLabel(a).localeCompare(permLabel(b));
export const codesOf = list => (list || []).map(item => item.permissionCode || item);

// Departments are not part of the product, so they never show.
export function groupPermissions(codes) {
  const perms = codes.filter(code => !/^departments\./.test(code));
  const groups = PERM_GROUPS.map(([label, pattern]) => ({ label, items: perms.filter(code => pattern.test(code)).sort(byLabel) })).filter(group => group.items.length);
  const other = perms.filter(code => !PERM_GROUPS.some(([, pattern]) => pattern.test(code)));
  if (other.length) groups.push({ label: 'Other', items: other.sort(byLabel) });
  return groups;
}

// Templates fill the role form; nothing is created until the person saves.
export const ROLE_TEMPLATES = [
  { id: 'admin', name: 'Team admin', blurb: 'Runs the workspace day to day: people, projects and access.', perms: ['workspace.read', 'workspace.update', 'roles.read', 'roles.manage', 'api_keys.manage', 'members.read', 'members.invite', 'members.manage', 'projects.read', 'projects.create', 'projects.update', 'tasks.read', 'tasks.create', 'tasks.update', 'tasks.delete', 'analytics.read'] },
  { id: 'manager', name: 'Project manager', blurb: 'Plans projects and keeps the team’s work moving.', perms: ['workspace.read', 'members.read', 'projects.read', 'projects.create', 'projects.update', 'tasks.read', 'tasks.create', 'tasks.update', 'tasks.delete', 'analytics.read'] },
  { id: 'contributor', name: 'Contributor', blurb: 'Does the work: adds tasks and keeps their status current.', perms: ['workspace.read', 'projects.read', 'tasks.read', 'tasks.create', 'tasks.update'] },
  { id: 'viewer', name: 'Viewer', blurb: 'Sees what is happening without changing anything.', perms: ['workspace.read', 'projects.read', 'tasks.read'] },
];


export function roleFormError(name, permissions) {
  if (!name.trim()) return 'Give the role a name.';
  if (name.trim().length > 60) return 'Keep the role name under 60 characters.';
  if (!permissions.length) return 'Select at least one permission for this role.';
  if (permissions.length > 50) return 'Select at most 50 permissions for this role.';
  return '';
}
