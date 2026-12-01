import { useCallback, useEffect, useRef, useState } from 'react';
import Brainy from '../../components/Brainy';
import { act } from '../../app/store';
import { listAll } from '../api';

// Brainy explains a page: the mascot plus a speech bubble with numbered steps.
export function Guide({ pose = 'point', prop = '', title, steps = [], kicker = 'BRAINY EXPLAINS', className = '', note }) {
  return <section className={`tf-guide${className ? ` ${className}` : ''}`} aria-label="How this page works">
    <div className="tf-guide-art"><Brainy pose={pose} prop={prop} /></div>
    <div className="tf-guide-bubble"><span className="eyebrow">{kicker}</span><h2>{title}</h2>
      {steps.length > 0 && <ol>{steps.map(([head, text]) => <li key={head}><b>{head}</b><span>{text}</span></li>)}</ol>}
      {note && <p className="tf-guide-note">{note}</p>}</div>
  </section>;
}

function hue(text) {
  let value = 0;
  for (const char of String(text || '')) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value % 4;
}

// A picture that is missing or broken leaves the initial underneath.
export function Picture({ src }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return src && !broken ? <img src={src} alt="" onError={() => setBroken(true)} /> : null;
}

export function Person({ user, sub, children }) {
  const name = String(user?.displayName || user?.username || '?');
  return <div className="tf-person">
    <span className={`tf-av tf-av-lg tf-av-${hue(name)}`}>{name.slice(0, 1).toUpperCase()}<Picture src={user?.avatarUrl} /></span>
    <span className="tf-person-copy"><b>{name}</b><small>{sub}</small></span>{children}
  </div>;
}
export const avatarHue = hue;

// A one-time secret (invitation or API token) with a copy button.
export function SecretBox({ kicker, note, label, value, copied }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); act('notice', copied); }
    catch { act('notice', 'Select the token and copy it manually.'); }
  };
  return <div className="workspace-token"><span className="eyebrow">{kicker}</span><p>{note}</p>
    <div className="token-row"><textarea readOnly rows={2} aria-label={label} spellCheck={false} value={value} />
      <button className="button small-button" type="button" onClick={copy}>Copy token</button></div></div>;
}

// The workspace's roles, loaded only with roles.read. Answers for a workspace
// that is no longer open are dropped.
export function useRoles(work) {
  const workspaceId = work.activeWs, allowed = (work.workspace?.perms || []).includes('roles.read');
  const [state, setState] = useState({ rows: null, error: '' });
  const revision = useRef(0);
  const load = useCallback(async () => {
    if (!workspaceId || !allowed) return;
    const mine = ++revision.current, current = () => mine === revision.current;
    try { const rows = await listAll(`/api/workspaces/${encodeURIComponent(workspaceId)}/roles`, 'roles', current); if (current()) setState({ rows, error: '' }); }
    catch (error) { if (current()) setState({ rows: null, error: error.message }); }
  }, [workspaceId, allowed]);
  useEffect(() => { setState({ rows: null, error: '' }); load(); return () => { revision.current++; }; }, [load]);
  return { ...state, reload: load };
}

export function memberRoleLabel(workspace, roles, member) {
  if (workspace?.memberId && String(member.id) === String(workspace.memberId)) return workspace.roleName || 'Owner';
  return (roles || []).find(role => String(role.id) === String(member.roleId))?.name || 'Member';
}
