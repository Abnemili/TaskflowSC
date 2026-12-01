import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { call } from '../api';
import { PageHead } from '../work/ui';

// Platform administration. The classic route guard shows this screen only
// after GET /api/admin/me has answered 200 for the signed-in account.
const LIMIT = 20;
const message = error => error?.status === 429 ? 'Too many requests just now. Wait a moment, then try again.' : error?.message || 'Something went wrong.';
export const userOf = payload => {
  if (!payload) return null;
  const user = payload.user || payload.account;
  if (user && typeof user === 'object') return user;
  return payload.id || payload.username || payload.email ? payload : null;
};
// isPlatformAdmin is the API's flag; older spellings still read right.
export function isAdmin(user) {
  if (!user) return false;
  if ([user.isPlatformAdmin, user.isAdmin, user.is_admin, user.admin, user.is_platform_admin].includes(true)) return true;
  return ['ADMIN', 'ADMINISTRATOR', 'PLATFORM_ADMIN'].includes(String(user.role || user.roleName || '').toUpperCase());
}
const nameOf = user => user?.displayName || user?.username || user?.email || 'Account';
const Badge = ({ admin }) => <i className={`admin-badge${admin ? ' is-admin' : ''}`}>{admin ? 'Administrator' : 'Member'}</i>;

function Table({ users }) {
  return <div className="admin-table"><div className="admin-table-head"><span>USER</span><span>EMAIL</span><span>ROLE</span><span /></div>
    {users.map(user => {
      const admin = isAdmin(user), name = nameOf(user);
      return <Link key={user.id} className="admin-user-row" to={`/admin/user/${user.id}`}>
        <span className="admin-user-person"><span className={`admin-avatar${admin ? ' is-admin' : ''}`}>{initials(name)}</span>
          <span className="admin-user-names"><b>{name}</b><small>{user.username ? `@${user.username}` : 'No username'}</small></span></span>
        <span className="admin-user-email">{user.email || '—'}</span>
        <span className="admin-user-role"><Badge admin={admin} /></span>
        <span className="admin-row-go"><Icon name="↗" size={14} /></span></Link>;
    })}</div>;
}

const Skeleton = () => <div className="admin-table admin-skeleton" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <div key={index} className="admin-skeleton-row">
  <i className="admin-skeleton-avatar" /><span className="admin-skeleton-lines"><i /><em /></span><span className="admin-skeleton-email" /><span className="admin-skeleton-badge" /></div>)}</div>;

function CreateUser({ onCreated }) {
  const [values, setValues] = useState({ username: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const field = name => event => setValues(current => ({ ...current, [name]: event.target.value }));
  const submit = async event => {
    event.preventDefault();
    const username = values.username.trim(), email = values.email.trim();
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(username)) { act('notice', 'Usernames are 3–30 letters, numbers, _ or -.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { act('notice', 'Enter a valid email address.'); return; }
    if (values.password.length < 12) { act('notice', 'The temporary password needs at least 12 characters.'); return; }
    if (busy) return;
    setBusy(true);
    try {
      await call('/api/admin/users', { method: 'POST', body: { username, email, password: values.password } });
      setValues({ username: '', email: '', password: '' });
      act('notice', `Account created for ${email}.`);
      onCreated();
    } catch (error) { act('notice', message(error)); }
    finally { setBusy(false); }
  };
  return <section className="panel"><div className="panel-title"><div><span className="eyebrow">NEW ACCOUNT</span><h2>Create a user</h2></div></div>
    <form className="inline-form" onSubmit={submit}>
      <input name="username" required minLength={3} maxLength={30} pattern={String.raw`[A-Za-z0-9_\-]{3,30}`} autoComplete="off" placeholder="Username" aria-label="Username" title="3–30 letters, numbers, _ or -" value={values.username} onChange={field('username')} />
      <input name="email" type="email" required maxLength={254} autoComplete="off" placeholder="name@company.com" aria-label="Email" value={values.email} onChange={field('email')} />
      <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Temporary password (12+ characters)" aria-label="Temporary password" value={values.password} onChange={field('password')} />
      <button className="button small-button" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create user'}</button>
    </form>
    <p className="panel-empty">The person signs in with this email and password. Administrator rights cannot be granted here.</p></section>;
}

function UserList() {
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState({ users: null, total: null, error: null, loading: true });
  const revision = useRef(0);
  const load = useCallback(async () => {
    const mine = ++revision.current;
    setPage(current => ({ ...current, loading: true, error: null }));
    try {
      const data = await call(`/api/admin/users?limit=${LIMIT}&offset=${offset}${query ? `&q=${encodeURIComponent(query)}` : ''}`);
      if (mine !== revision.current) return;
      const users = Array.isArray(data?.users) ? data.users : Array.isArray(data?.items) ? data.items : [];
      // Past the end (for example after a delete): step back a page.
      if (!users.length && offset > 0) { setOffset(Math.max(0, offset - LIMIT)); return; }
      const total = typeof data?.total === 'number' ? data.total : typeof data?.count === 'number' ? data.count : typeof data?.pagination?.total === 'number' ? data.pagination.total : null;
      setPage({ users, total, error: null, loading: false });
    } catch (error) { if (mine === revision.current) setPage(current => ({ ...current, users: current.users || [], error: message(error), loading: false })); }
  }, [offset, query]);
  useEffect(() => { load(); return () => { revision.current++; }; }, [load]);

  const search = event => { event.preventDefault(); setQuery(draft.trim()); setOffset(0); };
  const clear = () => { setDraft(''); setQuery(''); setOffset(0); };
  const users = page.users || [];
  const from = offset + 1, to = offset + users.length;
  const prev = offset > 0 && !page.loading, next = (page.total !== null ? offset + LIMIT < page.total : users.length >= LIMIT) && !page.loading;
  const pager = <div className="admin-pager"><span className="admin-pager-info">{page.total !== null ? `Showing ${from}–${to} of ${page.total}` : `Showing ${from}–${to}`}</span>
    <div className="admin-pager-actions"><button type="button" className="ghost-button" disabled={!prev} onClick={() => setOffset(Math.max(0, offset - LIMIT))}>← Previous</button>
      <button type="button" className="ghost-button" disabled={!next} onClick={() => setOffset(offset + LIMIT)}>Next →</button></div></div>;
  let body;
  if (page.error) body = <><div className="admin-state admin-state-error"><span className="admin-state-icon"><Icon name="⚑" size={22} /></span><h2>We couldn’t load accounts</h2><p>{page.error}</p>
    <button type="button" className="button small-button" onClick={load}>Try again</button></div>{users.length > 0 && <><Table users={users} />{pager}</>}</>;
  else if (page.users === null) body = <Skeleton />;
  else if (!users.length) body = <div className="admin-state"><span className="admin-state-icon"><Icon name="☻" size={22} /></span><h2>{query ? `No accounts match “${query}”` : 'No accounts yet'}</h2>
    <p>{query ? 'Try a different username, email or display name.' : 'Accounts will appear here as people join the platform.'}</p>
    {query && <button type="button" className="button small-button" onClick={clear}>Clear search</button>}</div>;
  else body = <><Table users={users} />{pager}</>;
  return <>
    <PageHead kicker="PLATFORM ADMIN" title="User administration" sub="Every account on this TaskFlow instance, in one place." />
    <section className="panel admin-panel"><div className="admin-bar">
      <form className="admin-search" onSubmit={search}><label className="sr-only" htmlFor="admin-q">Search accounts</label>
        <span className="admin-search-field"><Icon name="⌕" size={16} /><input id="admin-q" name="q" type="search" maxLength={120} autoComplete="off" spellCheck={false} placeholder="Search by username, email or display name" value={draft} onChange={event => setDraft(event.target.value)} /></span>
        <button type="submit" className="primary-button">Search</button>{query && <button type="button" className="ghost-button" onClick={clear}>Clear</button>}</form>
      <span className="admin-total">{page.total !== null ? `${page.total} account${page.total === 1 ? '' : 's'}` : ''}</span></div>{body}</section>
    <CreateUser onCreated={() => { if (offset) setOffset(0); else load(); }} />
  </>;
}

function EditForm({ user, onSaved }) {
  const [values, setValues] = useState({ username: user.username || '', displayName: user.displayName || '', bio: user.bio || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const field = name => event => setValues(current => ({ ...current, [name]: event.target.value }));
  const submit = async event => {
    event.preventDefault();
    const body = { username: values.username.trim(), displayName: values.displayName.trim(), bio: values.bio.trim() };
    if (body.username.length < 3) { setError('Usernames need at least 3 characters.'); return; }
    if (!/^[a-zA-Z0-9_-]+$/.test(body.username)) { setError('Usernames can use letters, numbers, hyphens and underscores.'); return; }
    setBusy(true); setError('');
    try {
      const data = await call(`/api/admin/users/${encodeURIComponent(user.id)}`, { method: 'PATCH', body });
      act('notice', 'Account updated.');
      onSaved({ ...user, ...(userOf(data) || {}), ...body });
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(false); }
  };
  return <form className="profile-form ws-form admin-form" onSubmit={submit}>
    <label><span>Username <small>3–30 characters</small></span><input name="username" required minLength={3} maxLength={30} autoComplete="off" value={values.username} disabled={busy} onChange={field('username')} /></label>
    <label><span>Display name</span><input name="displayName" maxLength={100} autoComplete="off" placeholder="How teammates see this person" value={values.displayName} disabled={busy} onChange={field('displayName')} /></label>
    <label><span>Bio</span><textarea name="bio" rows={3} maxLength={1000} placeholder="A short description" value={values.bio} disabled={busy} onChange={field('bio')} /></label>
    <p className="field-note">Only these fields can change here. Email, password and permissions stay under the platform’s control.</p>
    <p className="inline-error" role="alert">{error}</p>
    <div className="ws-form-actions"><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
  </form>;
}

// One request deletes the account and every workspace it owns; if it fails,
// nothing changes.
function DeleteUser({ user, owned }) {
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const email = String(user.email || ''), ready = !busy && Boolean(email) && typed.trim() === email;
  const remove = async () => {
    if (!ready) { setError('Type the account’s email exactly to confirm.'); return; }
    setBusy(true); setError('');
    try {
      await call(`/api/admin/users/${encodeURIComponent(user.id)}`, { method: 'DELETE', body: { confirmation: email } });
      act('notice', `${nameOf(user)}’s account was deleted.`);
      navigate('/admin');
    } catch (failure) { setError(message(failure)); setBusy(false); }
  };
  return <section className="panel ws-danger admin-danger"><div className="panel-title"><div><span className="eyebrow">DANGER ZONE</span><h2>Delete this account</h2></div></div>
    <p className="ws-danger-copy">Deleting <b>{nameOf(user)}</b> removes their account, sessions and memberships. Every workspace they own and all its shared projects, tasks and other contents will be permanently deleted for every member. This cannot be undone.</p>
    <details className="ws-delete"><summary>Delete account…</summary><div className="ws-delete-body admin-delete-body">
      {owned.length > 0 && <p>Owned workspaces include: {owned.map(workspace => workspace.name).join(', ')}.</p>}
      <label><span>Type <b>{email || 'the account email'}</b> to confirm</span><input name="confirm" autoComplete="off" spellCheck={false} placeholder="Account email" value={typed} disabled={busy} onChange={event => setTyped(event.target.value)} /></label>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      <button type="button" className="button ws-delete-button" disabled={!ready} onClick={remove}>{busy ? 'Deleting account…' : 'Delete account permanently'}</button>
      <p className="admin-delete-note">Account and workspace deletions are sent as one request. If it fails, nothing changes.</p>
    </div></details></section>;
}

function UserDetail({ id }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setDetail(null); setError('');
    call(`/api/admin/users/${encodeURIComponent(id)}`).then(data => { if (live) setDetail(data || {}); }).catch(failure => { if (live) setError(message(failure)); });
    return () => { live = false; };
  }, [id]);
  const back = <Link className="button back-button" to="/admin">← All users</Link>;
  const unavailable = text => <><PageHead kicker="PLATFORM ADMIN" title="Account details">{back}</PageHead>
    <div className="empty-state"><span className="empty-state-icon"><Icon name="⚑" size={26} /></span><h1>Account unavailable</h1><p>{text}</p><Link className="button dark-button" to="/admin">Back to all users ↗</Link></div></>;
  if (error) return unavailable(error);
  if (detail === null) return <><PageHead kicker="PLATFORM ADMIN" title="Account details">{back}</PageHead><div className="app-loading" role="status"><Icon name="◷" size={18} /> Loading this account…</div></>;
  const user = userOf(detail);
  if (!user?.id) return unavailable('This account could not be read from the platform.');
  const admin = isAdmin(user), name = nameOf(user), owned = detail.ownedWorkspaces || [];
  const created = user.createdAt ? new Date(user.createdAt) : null;
  const createdLabel = created && !Number.isNaN(created.getTime()) ? created.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const facts = [['Role', admin ? 'Administrator' : 'Member'], ['Created', createdLabel], ['Owns', owned.length ? `${owned.length === 100 ? '100+' : owned.length} workspace${owned.length === 1 ? '' : 's'}` : 'None']];
  const saved = next => setDetail(current => current?.user && typeof current.user === 'object' ? { ...current, user: next } : next);
  return <>
    <PageHead kicker="PLATFORM ADMIN" title="Account details" sub={admin ? 'Read-only view of an administrator account.' : 'Review this account, update its profile, or remove it from TaskFlow.'}>{back}</PageHead>
    <div className="admin-detail-grid">
      <div className="admin-col">
        <section className="panel admin-profile">
          <div className="admin-identity"><span className={`admin-avatar big${admin ? ' is-admin' : ''}`}>{initials(name)}</span><div className="admin-identity-copy"><span className="eyebrow">USER ACCOUNT</span><h2>{name}</h2>
            <p>{user.username ? `@${user.username} · ` : ''}{user.email || 'No email on file'}</p><span className={`admin-badge${admin ? ' is-admin' : ''}`}>{admin ? 'Administrator' : 'Member'}</span></div></div>
          {admin ? <><div className="admin-notice"><span><Icon name="lock" size={16} /></span><p><b>Administrator account.</b> Administrator accounts cannot be edited or deleted through this page; manage them with the platform team.</p></div>
            <div className="ws-readonly admin-readonly"><div><small>Username</small><strong>@{user.username || '—'}</strong></div><div><small>Display name</small><strong>{user.displayName || '—'}</strong></div>
              <div className="admin-readonly-wide"><small>Bio</small><strong>{user.bio || 'No bio yet.'}</strong></div></div></>
            : <EditForm key={user.id} user={user} onSaved={saved} />}
        </section>
        {!admin && <DeleteUser key={user.id} user={user} owned={owned} />}
      </div>
      <aside className="admin-col" aria-label="Account summary and workspaces">
        <section className="panel"><div className="panel-title"><div><span className="eyebrow">AT A GLANCE</span><h2>This account</h2></div></div>
          <div className="ws-facts">{facts.map(([label, value]) => <div key={label} className="ws-fact"><small>{label}</small><strong>{value}</strong></div>)}</div></section>
        <section className="panel admin-owned"><div className="panel-title"><div><span className="eyebrow">WORKSPACE OWNERSHIP</span><h2>Team workspaces</h2></div></div>
          {owned.length ? owned.map(workspace => <div key={workspace.id || workspace.name} className="admin-owned-row"><span className="admin-owned-icon"><Icon name="▥" size={15} /></span>
            <div><b>{workspace.name || 'Team workspace'}</b><small>Owner · TEAM workspace</small></div></div>) : <p className="panel-empty">This account owns no team workspaces.</p>}</section>
      </aside>
    </div>
  </>;
}

export default function Admin({ work }) {
  return work.entity ? <UserDetail key={work.entity} id={work.entity} /> : <UserList />;
}
