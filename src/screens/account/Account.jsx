import { useState } from 'react';
import { Link } from 'react-router-dom';
import { act } from '../../app/store';
import { call } from '../api';
import { EmptyPage, Loading, PageHead } from '../work/ui';

// Deleting your own account cannot be undone, so it asks for the account
// email (the backend checks it too) and then leaves for the sign-in page.
function DeleteAccount({ email }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = !busy && typed.trim().toLowerCase() === email.toLowerCase();
  const remove = async () => {
    if (!ready) { act('notice', 'Type your account email exactly to confirm.'); return; }
    setBusy(true);
    try {
      await call('/api/account', { method: 'DELETE', body: { confirmation: email } });
      try { localStorage.removeItem('taskflow_real_ws'); } catch { /* storage may be blocked */ }
      document.cookie = 'taskflow_known=; Path=/; Max-Age=0';
      try { sessionStorage.setItem('taskflow_notice', 'Your account was deleted.'); } catch { /* storage may be blocked */ }
      window.location.assign('/login');
    } catch (error) { setBusy(false); act('notice', error.message); }
  };
  return <section className="panel ws-danger"><div className="panel-title"><div><span className="eyebrow">DANGER ZONE</span><h2>Delete my account</h2></div></div>
    <p className="ws-danger-copy">This removes your account, sessions, friends and memberships. Workspaces you own are deleted for everyone in them. This cannot be undone.</p>
    <details className="ws-delete"><summary>Delete my account…</summary><div className="ws-delete-body">
      <label><span>Type <b>{email}</b> to confirm</span><input name="confirm" type="email" autoComplete="off" spellCheck={false} placeholder="Your account email" value={typed} disabled={busy} onChange={event => setTyped(event.target.value)} /></label>
      <button type="button" className="button ws-delete-button" disabled={!ready} onClick={remove}>{busy ? 'Deleting account…' : 'Delete my account permanently'}</button>
    </div></details></section>;
}

export default function Account({ work }) {
  const user = work.profile;
  if (user === null) return <><PageHead kicker="ACCOUNT SETTINGS" title="Your account" /><Loading>Loading your account…</Loading></>;
  if (user.error) return <EmptyPage kicker="ACCOUNT SETTINGS" title="Your account" note={`We could not load your account. ${user.error}`} to="/team" cta="Back to the dashboard" icon="⚙" />;
  const name = user.displayName || user.username || 'Your account';
  return <>
    <PageHead kicker="ACCOUNT SETTINGS" title="Your account, your way." sub="How you sign in, where to go next, and what your teammates see." />
    <div className="settings-grid">
      <section className="panel settings-card"><span className="eyebrow">YOUR DETAILS</span><h2>{name}</h2><p>This is the identity your teammates see across the workspace.</p>
        <div className="account-facts"><div><small>Username</small><strong>@{user.username || ''}</strong></div><div><small>Email</small><strong>{user.email || 'Not set'}</strong></div></div>
        <div className="account-actions"><Link className="button primary-button" to="/profile">Edit profile ↗</Link></div></section>
      <section className="panel settings-card"><span className="eyebrow">SHORTCUTS</span><h2>Where to next</h2><p>Your notifications and the profile your teammates see.</p>
        <div className="account-actions"><Link className="button ghost-button" to="/notifications">Notifications ↗</Link><Link className="button ghost-button" to="/profile">View my profile ↗</Link></div></section>
    </div>
    {user.email && <DeleteAccount email={user.email} />}
  </>;
}
