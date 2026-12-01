import { useState } from 'react';
import { act } from '../../app/store';
import { call } from '../api';

// Create a team workspace, or join one with a 64-character invitation token.
export default function FirstSteps() {
  const [name, setName] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState('');
  const run = async (kind, task) => {
    if (busy) return;
    setBusy(kind);
    try { await task(); } catch (error) { act('notice', error.message); } finally { setBusy(''); }
  };
  const create = event => {
    event.preventDefault();
    const text = name.trim();
    if (!text) { act('notice', 'Give your workspace a name.'); return; }
    run('create', async () => {
      const data = await call('/api/workspaces', { method: 'POST', body: { name: text } });
      setName('');
      await act('openNewWorkspace', data?.workspace?.id);
    });
  };
  const join = event => {
    event.preventDefault();
    const text = token.trim();
    if (text.length !== 64) { act('notice', 'The invitation token is 64 characters.'); return; }
    run('join', async () => {
      const data = await call('/api/invitations/accept', { method: 'POST', body: { token: text } });
      setToken('');
      await act('openNewWorkspace', data?.membership?.workspaceId);
    });
  };
  return <div className="space-grid" id="real-create">
    <form className="panel join-card" onSubmit={create}><span className="eyebrow">START A TEAM SPACE</span><h2>Create your workspace</h2>
      <p>You will be its owner and can invite teammates when it is ready.</p>
      <label>Workspace name<input name="name" required maxLength={100} placeholder="e.g. Northstar Studio" value={name} onChange={event => setName(event.target.value)} /></label>
      <button className="button primary-button" type="submit" disabled={Boolean(busy)}>{busy === 'create' ? 'Creating…' : 'Create workspace ↗'}</button></form>
    <form className="panel join-card" onSubmit={join}><span className="eyebrow">JOIN A TEAM</span><h2>Have an invitation?</h2>
      <p>Paste the 64-character token your teammate shared with you.</p>
      <label>Invitation token<input name="token" required minLength={64} maxLength={64} placeholder="Paste the private token" value={token} onChange={event => setToken(event.target.value)} /></label>
      <button className="button primary-button" type="submit" disabled={Boolean(busy)}>{busy === 'join' ? 'Joining…' : 'Accept invitation ↗'}</button></form>
  </div>;
}
