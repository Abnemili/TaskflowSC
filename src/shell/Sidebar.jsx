import { Link } from 'react-router-dom';
import AppBrand from './AppBrand';
import { pathFor } from '../app/routes';
import Icon from './Icon';
import { act } from '../app/store';
import { initials, isPersonalPage, RoleBadge } from './shared';


function NavGroup({ title, items, current }) {
  return <div className="nav-group"><small>{title}</small>
    {items.map(({ id, label, icon, locked }) => <Link key={id} to={pathFor(id)}
      className={[current === id ? 'active' : '', locked ? 'locked' : ''].filter(Boolean).join(' ') || undefined}
      title={label + (locked ? ' · unavailable for your role' : '')}>
      <span><Icon name={icon} /></span>{label}
      {locked && <i className="nav-lock" aria-hidden="true"><Icon name="lock" size={13} /></i>}
    </Link>)}
  </div>;
}

function WorkspaceLinks({ spaces, selectedId }) {
  if (!spaces.length) {
    return <div className="sidebar-team-empty"><span>No workspaces yet.</span>
      <p>Create a shared space, or join one with an invitation.</p><Link to="/spaces">Go to your spaces ↗</Link></div>;
  }
  const open = (event, id) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    act('openWorkspace', id);
  };
  return <div className="nav-group"><small>Your workspaces</small>
    {spaces.map(space => <Link key={space.id} to="/team" title={space.name} onClick={event => open(event, space.id)}
      className={`workspace-nav-link${String(space.id) === String(selectedId) ? ' active' : ''}`}>
      <span><Icon name="▥" /></span><b>{space.name}</b>
    </Link>)}
  </div>;
}

function WorkspaceNav({ frame }) {
  const { spaces, spacesLoading, spacesError, activeWs, workspace, id } = frame;
  const loading = text => <div className="nav-workspace-loading" role="status">{text}</div>;
  if (spacesError) {
    return <div className="nav-workspace-error" role="alert"><p>Workspaces could not load.</p>
      <button type="button" className="quiet-button" onClick={() => act('retrySpaces')}>Try again</button></div>;
  }
  if (!spaces || spacesLoading) return loading('Loading your workspaces…');
  if (!activeWs) return <WorkspaceLinks spaces={spaces} selectedId={null} />;
  if (!workspace) return loading('Loading workspace…');
  if (workspace.error) {
    return <><div className="nav-workspace-error" role="alert"><p>Workspace unavailable.</p>
      <button type="button" className="quiet-button" onClick={() => act('retryWorkspace')}>Try again</button></div>
    <WorkspaceLinks spaces={spaces} selectedId={activeWs} /></>;
  }
  if (!workspace.ready) return loading('Loading workspace…');

  const { perms } = workspace;
  const restricted = code => perms.length > 0 && !perms.includes(code);
  const canManage = perms.some(code => ['members.invite', 'members.manage', 'roles.manage'].includes(code));
  const others = spaces.filter(space => String(space.id) !== String(activeWs));
  return <>
    <div className="nav-workspace-title"><span>{workspace.name}</span><RoleBadge role={workspace.roleName} /></div>
    <NavGroup title="Team workspace" current={id === '37' ? '15' : id} items={[
      { id: '11', label: 'Team dashboard', icon: '▥' }, { id: '12', label: 'Projects', icon: '▣' },
      { id: '15', label: 'Members', icon: '☻' }, { id: '16', label: 'Chat', icon: '▤' },
      { id: '17', label: 'Analytics', icon: '↗', locked: restricted('analytics.read') },
      { id: '18', label: 'Knowledge assistant', icon: '◫', locked: restricted('knowledge.read') },
    ]} />
    {canManage && <NavGroup title="Manage" current={id} items={[
      { id: '30', label: 'Invite teammates', icon: '＋' },
      { id: '20', label: 'Roles & access', icon: '⚑', locked: restricted('roles.read') },
    ]} />}
    {perms.includes('workspace.update') && <NavGroup title="Settings" current={id} items={[{ id: '21', label: 'Workspace settings', icon: '⚙' }]} />}
    {others.length > 0 && <WorkspaceLinks spaces={others} selectedId={null} />}
  </>;
}

export default function Sidebar({ frame }) {
  const { id, username, avatarUrl, collapsed, menuOpen, spaces, workspace, isAdmin } = frame;
  const personal = isPersonalPage(id);
  const name = username || 'Account';
  const hasName = Boolean(workspace?.name);
  const title = personal ? 'Personal space' : hasName ? workspace.name : spaces?.length ? 'Your spaces' : 'Workspaces';
  return <aside id="app-sidebar" aria-label="Sidebar" className={`sidebar${menuOpen ? ' mobile-open' : ''}`}>
    <div className="sidebar-brand">
      <AppBrand />
      <button className="sidebar-toggle" type="button" onClick={() => act('sidebar')} aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
        aria-controls="app-sidebar" aria-expanded={!collapsed}><Icon name="▥" /></button>
      <div className="sidebar-brand-actions"><button className="sidebar-close" type="button" onClick={() => act('menu')} aria-label="Close navigation">×</button></div>
    </div>
    <Link className="workspace-switch" to="/spaces" title="Your spaces">
      <span className="workspace-logo">{personal ? <Icon name="◌" size={18} /> : hasName ? initials(workspace.name) : <Icon name="▥" size={18} />}</span>
      <span><b>{title}</b><small>{personal ? 'Private to you' : workspace?.roleName || 'Your shared work'}</small></span><i>⌄</i>
    </Link>
    <Link className="create-button" to="/new-task"><Icon name="＋" />New task</Link>
    <nav className="sidebar-nav" aria-label="Space navigation">
      <NavGroup title="Personal space · just you" current={id} items={[
        { id: '07', label: 'Personal dashboard', icon: '◉' }, { id: '08', label: 'My tasks', icon: '☷' },
        { id: '09', label: 'Personal goals', icon: '◇' }, { id: '10', label: 'Calendar', icon: '▦' },
      ]} />
      <WorkspaceNav frame={frame} />
      {isAdmin && <NavGroup title="Platform" current={id} items={[{ id: '34', label: 'User administration', icon: 'shield' }]} />}
    </nav>
    <div className="sidebar-bottom"><Link to="/profile">
      <span className="profile-mini">{avatarUrl ? <img src={avatarUrl} alt="" /> : initials(name)}</span>
      <span><b>{name}</b><small>My account</small></span><i>↗</i>
    </Link></div>
  </aside>;
}
