import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { call } from '../api';
import { EmptyPage, Loading, PageHead, RetryPanel } from '../work/ui';
import { avatarHue, Guide, memberRoleLabel, Picture, useRoles } from './parts';
import { codesOf, groupPermissions, PERM_GROUPS, permLabel, ROLE_PERMISSIONS, ROLE_TEMPLATES, roleFormError } from './permissions';

const DENIED = 'Roles are not available for your role. Opening them needs the roles.read permission, which this workspace does not currently grant you.';
const isOwnerRole = role => role.isSystem && String(role.name).toLowerCase() === 'owner';

// Every permission a role here can hold, grouped as the editor shows them.
function groupTotals(roles) {
  const all = new Set(ROLE_PERMISSIONS);
  roles.forEach(role => codesOf(role.permissions).forEach(code => all.add(code)));
  return Object.fromEntries(groupPermissions([...all]).map(group => [group.label, group.items.length]));
}

function RoleCard({ role, count, totals, canEdit, canRemove, onEdit, onRemove }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const perms = codesOf(role.permissions), groups = groupPermissions(perms);
  const owner = isOwnerRole(role);
  const remove = async () => { setBusy(true); if (!await onRemove()) { setBusy(false); setArmed(false); } };
  return <article className={`rp-card${owner ? ' is-owner' : ''}`}>
    <header className="rp-card-head">
      <span className={`rp-mark tf-av-${avatarHue(role.name)}`}>{owner ? <Icon name="⚑" size={16} /> : initials(role.name)}</span>
      <div className="rp-card-title"><b>{role.name}</b>
        <small>{role.isSystem ? 'Built-in' : 'Custom'} · {perms.length} permission{perms.length === 1 ? '' : 's'}</small></div>
      {count !== null && <span className="rp-count" title={`${count} member${count === 1 ? '' : 's'} hold this role`}><Icon name="☻" size={13} />{count}</span>}
    </header>
    {owner ? <p className="rp-owner-note">The workspace owner can do everything, and this role cannot be edited or given to someone else.</p>
      : groups.length ? <ul className="rp-meters">{groups.map(group => {
        const total = Math.max(totals[group.label] || group.items.length, group.items.length);
        return <li key={group.label}><span>{group.label}</span>
          <i className="rp-meter" aria-hidden="true"><i style={{ width: `${Math.round(100 * group.items.length / total)}%` }} /></i>
          <small>{group.items.length}/{total}</small></li>;
      })}</ul> : <p className="rp-owner-note">No permissions yet: this role can open the workspace and nothing more.</p>}
    {!owner && groups.length > 0 && <details className="rp-details"><summary>See every permission</summary>
      <div className="rp-chips">{groups.map(group => <div key={group.label}><span>{group.label}</span>
        <p>{group.items.map(code => <em key={code}>{permLabel(code)}</em>)}</p></div>)}</div></details>}
    {(canEdit || canRemove) && <footer className="rp-card-actions">
      {armed ? <div className="rp-confirm" role="alert"><span>Remove <b>{role.name}</b>? Members holding it must be moved first.</span>
        <button type="button" className="row-danger" disabled={busy} onClick={remove}>{busy ? 'Removing…' : 'Remove role'}</button>
        <button type="button" className="ghost-button" disabled={busy} onClick={() => setArmed(false)}>Keep it</button></div>
        : <>{canEdit && <button type="button" className="button small-button ghost-button" onClick={onEdit}><Icon name="⚙" size={13} /> Edit</button>}
          {canRemove && <button type="button" className="tf-quiet-danger" onClick={() => setArmed(true)}>Remove</button>}</>}
    </footer>}
  </article>;
}

// Create a role, or edit a custom one. A template only fills the form.
function RoleForm({ editing, roles, onSave, onCancel }) {
  const [name, setName] = useState(editing?.name || '');
  const [picked, setPicked] = useState(() => new Set(editing ? codesOf(editing.permissions) : []));
  const [busy, setBusy] = useState(false);
  const nameInput = useRef(null);
  const toggle = code => setPicked(current => { const next = new Set(current); next.has(code) ? next.delete(code) : next.add(code); return next; });
  const toggleGroup = (items, on) => setPicked(current => { const next = new Set(current); items.forEach(code => on ? next.add(code) : next.delete(code)); return next; });
  const applyTemplate = template => {
    setName(template.name);
    setPicked(new Set(template.perms));
    nameInput.current?.focus({ preventScroll: true });
    act('notice', `${template.name} template loaded. Review it, then create the role.`);
  };
  const submit = async event => {
    event.preventDefault();
    const text = name.trim();
    // Keep permissions the editor does not list, so editing never drops them.
    const permissions = [...picked];
    const error = roleFormError(text, permissions);
    if (error) { act('notice', error); return; }
    if (busy) return;
    setBusy(true);
    const saved = await onSave(text, permissions);
    setBusy(false);
    if (saved && !editing) { setName(''); setPicked(new Set()); }
  };
  const templates = editing ? [] : ROLE_TEMPLATES.filter(template => !roles.some(role => String(role.name || '').toLowerCase() === template.name.toLowerCase()));
  return <section className="panel rp-form-panel" id="role-form"><div className="panel-title"><div><span className="eyebrow">{editing ? 'EDIT ROLE' : 'NEW ROLE'}</span>
    <h2>{editing ? `Edit ${editing.name}` : 'Create a role'}</h2></div>
    {editing && <button className="button small-button ghost-button" type="button" onClick={onCancel}>Cancel</button>}</div>
    {templates.length > 0 && <div className="rp-templates"><span>Start from a template</span><div>
      {templates.map(template => <button key={template.id} type="button" className="rp-template" title={template.blurb} onClick={() => applyTemplate(template)}>
        <b>{template.name}</b><small>{template.perms.length} permissions</small></button>)}</div></div>}
    <form className="rp-form" onSubmit={submit}>
      <label className="rp-name">Role name<input ref={nameInput} name="name" required maxLength={60} placeholder="e.g. Project manager" value={name} onChange={event => setName(event.target.value)} /></label>
      <fieldset className="rp-perm-grid"><legend>What can this role do? <small>{picked.size} selected</small></legend>
        {PERM_GROUPS.map(([label, pattern]) => {
          const items = ROLE_PERMISSIONS.filter(code => pattern.test(code));
          if (!items.length) return null;
          const all = items.every(code => picked.has(code));
          return <div key={label} className="rp-perm-group"><div className="rp-perm-group-head"><b>{label}</b>
            <button type="button" className="rp-link" onClick={() => toggleGroup(items, !all)}>{all ? 'Clear' : 'All'}</button></div>
            {items.map(code => <label key={code} className={picked.has(code) ? 'on' : ''}>
              <input type="checkbox" name="permissions" value={code} checked={picked.has(code)} onChange={() => toggle(code)} />{permLabel(code)}</label>)}</div>;
        })}
      </fieldset>
      <div className="rp-form-actions"><p>You can only grant permissions your own role has.</p>
        <button className="button dark-button" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : `Create role${picked.size ? ` · ${picked.size}` : ''}`}</button></div>
    </form>
  </section>;
}

function Assignments({ work, roles, canAssign }) {
  const ws = work.workspace, ownerId = ws.ws?.ownerId;
  const [busyId, setBusyId] = useState(null);
  const choices = roles.filter(role => !isOwnerRole(role));
  const assign = async (member, roleId) => {
    if (!roleId) return;
    setBusyId(member.id);
    try {
      await call(`/api/workspaces/${encodeURIComponent(work.activeWs)}/members/${encodeURIComponent(member.id)}/role`, { method: 'PUT', body: { roleId } });
      act('notice', 'Role updated.');
      await act('reloadWorkspace');
    } catch (error) { act('notice', error.message); }
    finally { setBusyId(null); }
  };
  return <section className="panel rp-people"><div className="panel-title"><div><span className="eyebrow">MEMBERS</span><h2>Who holds which role</h2></div>
    <Link to="/people">All members ↗</Link></div>
    <div className="rp-people-list">{ws.members.map(member => {
      const name = member.user?.displayName || member.user?.username || 'Member';
      const mine = String(member.id) === String(ws.memberId), owner = String(member.userId) === String(ownerId);
      const label = owner ? 'Owner' : memberRoleLabel(ws, roles, member);
      const fixed = !canAssign || mine || owner;
      return <div key={member.id} className="rp-person">
        <Link className="rp-person-who" to={`/member/${encodeURIComponent(member.userId)}`}>
          <span className={`rp-person-av tf-av-${avatarHue(name)}`}>{name.slice(0, 1).toUpperCase()}<Picture src={`/api/users/${encodeURIComponent(member.userId)}/avatar`} /></span>
          <span><b>{name}{mine && <i className="you-badge">You</i>}</b><small>{owner ? 'Owns this workspace' : mine ? 'Your own role is changed by another admin' : `@${member.user?.username || ''}`}</small></span></Link>
        {fixed ? <span className={`rp-role-chip${owner ? ' is-owner' : ''}`}>{owner && <Icon name="⚑" size={11} />}{label}</span>
          : <select className="rp-select" aria-label={`Role for ${name}`} value={String(member.roleId ?? '')} disabled={busyId === member.id} onChange={event => assign(member, event.target.value)}>
            {!choices.some(role => String(role.id) === String(member.roleId)) && <option value={String(member.roleId ?? '')}>{label}</option>}
            {choices.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select>}
      </div>;
    })}</div></section>;
}

export default function Roles({ work }) {
  const ws = work.workspace;
  const roles = useRoles(work);
  const [editingId, setEditingId] = useState(null);
  const list = roles.rows || [];
  const totals = useMemo(() => groupTotals(list), [list]);
  if (!work.activeWs) return <EmptyPage kicker="ROLES & ACCESS" title="Choose a workspace" note="Open a workspace to view its roles." to="/spaces" cta="Go to your spaces" icon="⚑" />;
  if (!ws) return <><PageHead kicker="ACCESS CONTROL" title="Roles & access" /><Loading>Loading…</Loading></>;
  if (ws.error) return <EmptyPage kicker="ACCESS CONTROL" title="Roles & access" note="We could not load this workspace." to="/team" cta="Back to the dashboard" icon="⚑" />;
  const perms = ws.perms || [];
  if (!perms.includes('roles.read')) return <EmptyPage kicker="ACCESS CONTROL" title="Roles & access" note={DENIED} to="/team" cta="Back to the dashboard" icon="⚑" />;
  if (roles.error) return <><PageHead kicker="ACCESS CONTROL" title="Roles & access" /><RetryPanel title="Roles could not load" message={roles.error} onRetry={roles.reload} /></>;
  const members = ws.members || [];
  const canManage = perms.includes('roles.manage'), canAssign = perms.includes('members.manage') && canManage;
  const myRoleId = ws.roleId || members.find(member => String(member.id) === String(ws.memberId))?.roleId;
  const editing = list.find(role => String(role.id) === String(editingId) && !role.isSystem) || null;
  const base = `/api/workspaces/${encodeURIComponent(work.activeWs)}/roles`;
  const rank = role => isOwnerRole(role) ? 0 : role.isSystem ? 1 : 2;
  const ordered = [...list].sort((a, b) => rank(a) - rank(b));
  const save = async (name, permissions) => {
    try {
      if (editing) await call(`${base}/${encodeURIComponent(editing.id)}`, { method: 'PUT', body: { name, permissions } });
      else await call(base, { method: 'POST', body: { name, permissions } });
      await roles.reload();
      act('notice', editing ? 'Role updated.' : 'Role created.');
      setEditingId(null);
      return true;
    } catch (error) { act('notice', error.message); return false; }
  };
  const remove = async role => {
    try { await call(`${base}/${encodeURIComponent(role.id)}`, { method: 'DELETE' }); await roles.reload(); act('notice', 'Role removed.'); return true; }
    catch (error) { act('notice', error.message); return false; }
  };
  const edit = role => { setEditingId(String(role.id)); requestAnimationFrame(() => document.getElementById('role-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  return <div className="roles-page rp-page">
    <PageHead kicker="ACCESS CONTROL" title="Roles & access" sub="Who can do what in this workspace. Changes apply to this workspace only." />
    <Guide pose="think" title="A role is a bundle of permissions" steps={[['Pick a role for each member', 'The owner can do everything. Built-in roles cover the usual jobs.'], ['Make your own', 'Create a custom role and tick only what that job needs.'], ['Change it any time', 'Edits apply straight away. You can only grant permissions your own role has.']]} />
    <section className="rp-section"><div className="rp-section-head"><div><span className="eyebrow">ROLES</span>
      <h2>{roles.rows === null ? 'Loading roles…' : `${list.length} role${list.length === 1 ? '' : 's'} in this workspace`}</h2></div>
      {canManage && roles.rows !== null && <a className="button small-button" href="#role-form" onClick={event => { event.preventDefault(); setEditingId(null); document.getElementById('role-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
        <Icon name="＋" size={13} /> New role</a>}</div>
      {roles.rows === null ? <Loading>Loading roles…</Loading> : <div className="rp-grid">{ordered.map(role => <RoleCard key={role.id} role={role} totals={totals}
        count={ws.membersDenied ? null : members.filter(member => String(member.roleId) === String(role.id)).length}
        canEdit={canManage && !role.isSystem && String(role.id) !== String(myRoleId)} canRemove={canManage && !role.isSystem}
        onEdit={() => edit(role)} onRemove={() => remove(role)} />)}</div>}
    </section>
    <div className="rp-columns">
      {members.length > 0 && roles.rows !== null && <Assignments work={work} roles={list} canAssign={canAssign} />}
      {canManage && roles.rows !== null && <RoleForm key={editing ? editing.id : 'new'} editing={editing} roles={list} onSave={save} onCancel={() => setEditingId(null)} />}
    </div>
  </div>;
}
