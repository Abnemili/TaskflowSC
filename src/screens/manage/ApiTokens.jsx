import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { call } from '../api';
import { EmptyPage, Loading, PageHead, RetryPanel } from '../work/ui';
import { Guide, SecretBox } from './parts';
import { codesOf, permLabel, TOKEN_SCOPES } from './permissions';

const DENIED = 'API tokens are not available for your role. Creating them needs the Manage API tokens permission, which this workspace does not currently grant you.';
const dateLabel = value => new Date(value).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

export function tokenState(key, now = new Date()) {
  if (key.revokedAt) return 'Revoked';
  return key.expiresAt && new Date(key.expiresAt) <= now ? 'Expired' : 'Active';
}

function TokenRow({ token, onRevoke }) {
  const state = tokenState(token);
  const perms = codesOf(token.permissions).sort((a, b) => permLabel(a).localeCompare(permLabel(b)));
  const when = token.revokedAt ? 'Revoked' : token.expiresAt ? `${state === 'Expired' ? 'Expired' : 'Expires'} ${dateLabel(token.expiresAt)}` : 'No expiry';
  return <article className={`tf-token${state !== 'Active' ? ' off' : ''}`}><span className="tf-token-icon"><Icon name="⚿" size={16} /></span>
    <div><b>{token.name}</b><small>{token.prefix && <><code>{token.prefix}…</code> · </>}{when}</small>
      {perms.length > 0 && <div className="perm-chips">{perms.map(code => <span key={code} className="perm-chip">{permLabel(code)}</span>)}</div>}</div>
    <span className={`tf-token-state tf-token-${state.toLowerCase()}`}>{state}</span>
    {!token.revokedAt && <button type="button" className="tf-quiet-danger" onClick={() => onRevoke(token)}>Revoke</button>}
  </article>;
}

function NewToken({ onCreate }) {
  const [name, setName] = useState('');
  const [days, setDays] = useState('90');
  const [scopes, setScopes] = useState(() => new Set(['workspace.read']));
  const [busy, setBusy] = useState(false);
  const toggle = code => setScopes(current => { const next = new Set(current); next.has(code) ? next.delete(code) : next.add(code); return next; });
  const submit = async event => {
    event.preventDefault();
    const text = name.trim(), expiry = Number(days) || 90;
    if (text.length < 2) { act('notice', 'Give the token a name.'); return; }
    if (!Number.isInteger(expiry) || expiry < 1 || expiry > 365) { act('notice', 'Choose an expiry between 1 and 365 days.'); return; }
    if (busy) return;
    const permissions = TOKEN_SCOPES.filter(code => scopes.has(code));
    if (!permissions.includes('workspace.read')) permissions.unshift('workspace.read');
    setBusy(true);
    if (await onCreate(text, permissions, expiry)) { setName(''); setDays('90'); setScopes(new Set(['workspace.read'])); }
    setBusy(false);
  };
  return <section className="panel"><div className="panel-title"><div><span className="eyebrow">NEW TOKEN</span><h2>Create an API token</h2></div></div>
    <form className="tf-token-form" onSubmit={submit}>
      <label className="tf-field"><span>Name</span><input name="name" required maxLength={100} placeholder="e.g. Nightly report script" aria-label="Token name" value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="tf-field tf-days"><span>Expires after (days)</span><input name="days" type="number" min={1} max={365} aria-label="Expires in days" value={days} onChange={event => setDays(event.target.value)} /></label>
      <fieldset className="tf-scopes"><legend>What can it do?</legend>{TOKEN_SCOPES.map(code => <label key={code}>
        <input type="checkbox" name="permissions" value={code} checked={scopes.has(code)} onChange={() => toggle(code)} />{permLabel(code)}</label>)}</fieldset>
      <div className="tf-task-actions"><button className="button small-button" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create token'}</button><span className="tf-hint">A token can never do more than your own role allows.</span></div>
    </form></section>;
}

function Tokens({ work }) {
  const workspaceId = work.activeWs, base = `/api/workspaces/${encodeURIComponent(workspaceId)}/api-keys`;
  const [keys, setKeys] = useState(null);
  const [error, setError] = useState('');
  const [secret, setSecret] = useState('');
  const revision = useRef(0);
  const load = useCallback(async () => {
    const mine = ++revision.current;
    setError('');
    try {
      const data = await call(base);
      if (mine !== revision.current) return;
      if (!Array.isArray(data?.keys)) throw new Error('The service returned an unreadable key list.');
      setKeys(data.keys);
    } catch (failure) { if (mine === revision.current) setError(failure.message); }
  }, [base]);
  useEffect(() => { load(); return () => { revision.current++; }; }, [load]);

  const create = async (name, permissions, expiresInDays) => {
    try {
      const data = await call(base, { method: 'POST', body: { name, permissions, expiresInDays } });
      setSecret(data?.key && data?.token ? data.token : '');
      await load();
      act('notice', 'Token created. Copy it now.');
      return true;
    } catch (failure) { act('notice', failure.message); return false; }
  };
  const revoke = async token => {
    try { await call(`${base}/${encodeURIComponent(token.id)}`, { method: 'DELETE' }); await load(); act('notice', 'Token revoked.'); }
    catch (failure) { act('notice', failure.message); }
  };

  const origin = window.location.origin;
  const active = (keys || []).filter(key => tokenState(key) === 'Active').length;
  const head = sub => <PageHead kicker="API ACCESS" title="API tokens" sub={sub}>{keys && <div className="head-actions"><span className="tf-head-count"><b>{active} active</b><small>{keys.length} in total</small></span></div>}</PageHead>;
  if (error) return <>{head('')}<RetryPanel title="API tokens could not load" message={error} onRetry={load} /></>;
  return <>
    {head('Scoped Bearer tokens let scripts and other tools work with this workspace through the public API.')}
    {secret && <SecretBox kicker="NEW API TOKEN" note="This is a demo token. It cannot authorize requests to the original TaskFlow service." label="API token" value={secret} copied="Token copied." />}
    <div className="tf-dash">
      <div className="tf-dash-main">
        <Guide pose="write" prop="pencil" title="Let a script work for you" steps={[['Create a token', 'Give it a name, the scopes it needs and an expiry.'], ['Copy it once', 'The real service stores a hash. This demo generates an illustrative token only.'], ['Send it as a Bearer token', 'Every request: Authorization: Bearer <token>. Revoke it here when you are done.']]} />
        <section className="panel"><div className="panel-title"><div><span className="eyebrow">TOKENS</span><h2>{keys === null ? 'Loading…' : `${keys.length} token${keys.length === 1 ? '' : 's'}`}</h2></div></div>
          {keys === null ? <Loading>Loading tokens…</Loading> : keys.length ? <div className="tf-tokens">{keys.map(key => <TokenRow key={key.id} token={key} onRevoke={revoke} />)}</div>
            : <p className="panel-empty">No API tokens yet. Create one to connect a script or another app.</p>}</section>
        <NewToken onCreate={create} />
      </div>
      <aside className="tf-dash-side" aria-label="How to use a token"><section className="panel tf-howto"><span className="eyebrow">HOW TO USE IT</span><h3>Send it as a Bearer token</h3>
        <pre><code>{`curl ${origin}/api/public/v1/projects \\\n  -H "Authorization: Bearer $TASKFLOW_TOKEN"`}</code></pre>
        <ul><li>Every request is checked against the token’s scopes and your current role.</li><li>Tokens expire after 1 to 365 days, and you can revoke one at any time.</li><li>Removing a member revokes their tokens.</li></ul></section></aside>
    </div>
  </>;
}

export default function ApiTokens({ work }) {
  if (!work.activeWs) return <EmptyPage kicker="API TOKENS" title="Choose a workspace" note="Open a workspace to manage its API tokens." to="/spaces" cta="Go to your spaces" icon="⚿" />;
  const ws = work.workspace;
  if (!ws) return <><PageHead kicker="API ACCESS" title="API tokens" /><Loading>Loading…</Loading></>;
  if (ws.error) return <EmptyPage kicker="API ACCESS" title="API tokens" note="We could not load this workspace." to="/team" cta="Back to the dashboard" icon="⚿" />;
  const perms = ws.perms || [];
  if (!perms.includes('api_keys.manage')) {
    const roles = perms.includes('roles.read');
    return <EmptyPage kicker="API ACCESS" title="API tokens" note={DENIED} to={roles ? '/roles' : '/team'} cta={roles ? 'Open Roles & access' : 'Back to the dashboard'} icon="⚿" />;
  }
  return <Tokens key={work.activeWs} work={work} />;
}
