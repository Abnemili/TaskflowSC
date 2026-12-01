import { useState } from 'react';
import { act } from '../../app/store';
import { call } from '../api';

// Creates an invitation and hands the one-time token to onToken.
export default function InviteForm({ workspaceId, label = 'Send invitation', onToken }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('contributor');
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault();
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { act('notice', 'Enter a valid email address.'); return; }
    if (busy) return;
    setBusy(true);
    try {
      const data = await call(`/api/workspaces/${encodeURIComponent(workspaceId)}/invitations`, { method: 'POST', body: { email: address, role } });
      setEmail('');
      onToken(typeof data?.token === 'string' ? data.token : '');
      act('notice', 'Invitation created. Copy the token below.');
    } catch (error) { act('notice', error.message); }
    finally { setBusy(false); }
  };
  return <form className="inline-form" onSubmit={submit}>
    <input name="email" type="email" required maxLength={254} placeholder="teammate@company.com" aria-label="Teammate email" value={email} onChange={event => setEmail(event.target.value)} />
    <select name="role" aria-label="Role" value={role} onChange={event => setRole(event.target.value)}><option value="contributor">Contributor</option><option value="viewer">Viewer</option></select>
    <button className="button small-button" type="submit" disabled={busy}>{busy ? 'Creating…' : label}</button>
  </form>;
}
