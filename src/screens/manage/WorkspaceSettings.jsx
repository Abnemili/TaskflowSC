import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { call } from '../api';
import { EmptyPage, Loading, PageHead } from '../work/ui';
import { Guide } from './parts';

function DetailsForm({ workspace }) {
  const [name, setName] = useState(workspace.name || '');
  const [description, setDescription] = useState(workspace.description || '');
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== String(workspace.name || '') || description.trim() !== String(workspace.description || '');
  const submit = async event => {
    event.preventDefault();
    if (!name.trim()) { act('notice', 'Give your workspace a name.'); return; }
    if (busy) return;
    setBusy(true);
    try {
      await call(`/api/workspaces/${encodeURIComponent(workspace.id)}`, { method: 'PATCH', body: { name: name.trim(), description: description.trim() } });
      act('notice', 'Workspace updated.');
      await act('workspaceSaved');
    } catch (error) { act('notice', error.message); }
    finally { setBusy(false); }
  };
  return <form className="profile-form ws-form" onSubmit={submit}>
    <label>Workspace name<input name="name" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={event => setName(event.target.value)} /></label>
    <label><span>Description <small>Optional</small></span><textarea name="description" rows={3} maxLength={2000} placeholder="What is this workspace for?" value={description} onChange={event => setDescription(event.target.value)} /></label>
    <p className="field-note">This name and description are visible to everyone in the workspace.</p>
    <div className="ws-form-actions"><button className="button primary-button save-changes" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      <span className={`ws-form-state${dirty ? ' dirty' : ''}`} aria-live="polite">{dirty ? 'Unsaved changes' : ''}</span></div>
  </form>;
}

// Deleting a workspace has no undo, so it asks for the workspace's own name;
// the backend checks it too.
function DangerZone({ workspace }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = !busy && typed.trim() === String(workspace.name || '');
  const remove = async () => {
    if (!ready) { act('notice', 'Type the workspace name exactly to confirm.'); return; }
    setBusy(true);
    try {
      await call(`/api/workspaces/${encodeURIComponent(workspace.id)}`, { method: 'DELETE', body: { confirmation: typed.trim() } });
      await act('workspaceDeleted', workspace.name);
    } catch (error) { act('notice', error.message); setBusy(false); }
  };
  return <section className="panel ws-danger"><div className="panel-title"><div><span className="eyebrow">DANGER ZONE</span><h2>Delete this workspace</h2></div></div>
    <p className="ws-danger-copy">Deleting <b>{workspace.name}</b> removes its projects, tasks, invitations and API tokens for everyone in it. This cannot be undone.</p>
    <details className="ws-delete"><summary>Delete workspace…</summary><div className="ws-delete-body">
      <label><span>Type <b>{workspace.name}</b> to confirm</span><input name="confirm" autoComplete="off" spellCheck={false} placeholder="Workspace name" value={typed} disabled={busy} onChange={event => setTyped(event.target.value)} /></label>
      <button type="button" className="button ws-delete-button" disabled={!ready} onClick={remove}>{busy ? 'Deleting workspace…' : 'Delete workspace permanently'}</button>
    </div></details></section>;
}

export default function WorkspaceSettings({ work }) {
  if (!work.activeWs) return <EmptyPage kicker="WORKSPACE SETTINGS" title="Choose a workspace" note="Open a workspace to see its settings." to="/spaces" cta="Go to your spaces" icon="⚙" />;
  const data = work.workspace;
  if (data?.error) return <EmptyPage kicker="WORKSPACE" title="Workspace settings" note={`We could not load this workspace. ${data.error}`} to="/spaces" cta="Back to your spaces" icon="⚙" />;
  if (!data?.ws) return <><PageHead kicker="WORKSPACE" title="Workspace settings" /><Loading>Loading workspace…</Loading></>;
  const w = data.ws, perms = data.perms || [];
  const canEdit = perms.includes('workspace.update');
  const canDelete = String(w.ownerId || '') === String(work.accountId || '') && perms.includes('workspace.delete') && w.type !== 'PERSONAL';
  const roleName = data.roleName || 'Member';
  const created = w.createdAt ? new Date(w.createdAt) : null;
  const createdLabel = created && !Number.isNaN(created.getTime()) ? created.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const facts = [['Members', data.membersDenied ? '—' : String((data.members || []).length)], ['Projects', String((data.projects || []).length)], ['Your role', roleName], ['Created', createdLabel]];
  const links = [];
  if (perms.includes('roles.read') || perms.includes('roles.manage')) links.push(['⚑', 'Roles & access', 'Decide who can do what.', '/roles']);
  if (perms.includes('api_keys.manage')) links.push(['⚿', 'API tokens', 'Connect tools and scripts to this workspace.', '/api']);
  return <>
    <PageHead kicker="WORKSPACE" title="Workspace settings" sub="The shared name and description your team sees." />
    <Guide pose="wave" title="Your team's front door" steps={[['Name and description', 'Everyone in the workspace sees them on the dashboard.'], ['Danger zone', 'Deleting the workspace removes its projects, tasks and chat for everyone.']]} />
    <div className="ws-settings">
      <div className="ws-col">
        <section className="panel ws-profile">
          <div className="ws-identity-head"><span className="ws-avatar">{initials(w.name || 'W')}</span><div className="ws-identity-copy"><span className="eyebrow">WORKSPACE PROFILE</span><h2>{w.name}</h2>
            <p>{w.type === 'PERSONAL' ? 'Personal workspace' : 'Team workspace'} · Created {createdLabel} · Your role: {roleName}</p></div></div>
          {canEdit ? <DetailsForm key={`${w.id}:${w.name}:${w.description || ''}`} workspace={w} />
            : <div className="ws-readonly"><div><small>Name</small><strong>{w.name}</strong></div><div><small>Description</small><strong>{w.description || 'No description yet.'}</strong></div>
              <p className="permission-note">Your role can view this workspace but not change its details. An owner can grant workspace.update from Roles &amp; access.</p></div>}
        </section>
        {canDelete && <DangerZone key={w.id} workspace={w} />}
      </div>
      <aside className="ws-col" aria-label="Workspace summary">
        <section className="panel ws-facts-panel"><div className="panel-title"><div><span className="eyebrow">AT A GLANCE</span><h2>This workspace</h2></div></div>
          <div className="ws-facts">{facts.map(([label, value]) => <div key={label} className="ws-fact"><small>{label}</small><strong>{value}</strong></div>)}</div></section>
        {links.length > 0 && <section className="panel ws-links"><div className="panel-title"><div><span className="eyebrow">MANAGE</span><h2>Workspace access</h2></div></div>
          {links.map(([icon, title, text, to]) => <Link key={to} className="ws-link" to={to}><span className="ws-link-icon"><Icon name={icon} size={16} /></span><div><b>{title}</b><small>{text}</small></div><i>↗</i></Link>)}</section>}
      </aside>
    </div>
  </>;
}
