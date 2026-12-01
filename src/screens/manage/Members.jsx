import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { call } from '../api';
import { flatTasks, isOpen, matchesMember } from '../work/logic';
import { EmptyPage, Loading, PageHead } from '../work/ui';
import InviteForm from './InviteForm';
import { avatarHue, Picture, SecretBox, memberRoleLabel, useRoles } from './parts';

// Owners and admins with members.manage can remove anyone except the owner
// and themselves; removing someone also revokes their API tokens.
function RemoveControl({ member, workspaceId }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await call(`/api/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(member.id)}`, { method: 'DELETE' });
      act('notice', 'Member removed. Their access and API tokens were revoked.');
      await act('reloadWorkspace');
    } catch (error) { act('notice', error.message); setBusy(false); }
  };
  if (!armed) return <button className="tf-quiet-danger" type="button" onClick={() => setArmed(true)}>Remove</button>;
  return <span className="member-remove-confirm">
    <button className="row-danger" type="button" disabled={busy} onClick={remove}>{busy ? 'Removing…' : 'Confirm remove'}</button>
    <button className="ghost-button" type="button" disabled={busy} onClick={() => setArmed(false)}>Cancel</button></span>;
}

export default function Members({ work }) {
  const ws = work.workspace;
  const roles = useRoles(work);
  const [token, setToken] = useState('');
  const [find, setFind] = useState('');
  const tokenBox = useRef(null);
  useEffect(() => { if (token) tokenBox.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [token]);
  if (!work.activeWs) return <EmptyPage kicker="TEAM WORKSPACE" title="Choose a workspace" note="Open a workspace to see its members." to="/spaces" cta="Go to your spaces" icon="☻" />;
  if (!ws) return <><PageHead kicker="PEOPLE" title="Your team" /><Loading>Loading…</Loading></>;
  if (ws.error) return <EmptyPage kicker="PEOPLE" title="Your team" note="We could not load this workspace." to="/team" cta="Back to the dashboard" icon="☻" />;
  const perms = ws.perms || [], members = ws.members || [];
  const canInvite = perms.includes('members.invite'), canManage = perms.includes('members.manage');
  const tasks = work.allTasks ? flatTasks(work.allTasks) : null;
  const ownerId = ws.ws?.ownerId;
  return <>
    <PageHead kicker="PEOPLE" title="Your team" sub="The people you share this workspace with.">
      {canInvite && <div className="head-actions"><Link className="button small-button" to="/invite"><Icon name="＋" size={14} /> Invite teammates</Link></div>}
    </PageHead>
    <section className="panel"><div className="panel-title"><div><span className="eyebrow">MEMBERS</span><h2>{members.length} member{members.length === 1 ? '' : 's'}</h2></div>
      {perms.includes('roles.read') && <Link to="/roles">Roles & access ↗</Link>}</div>
      {members.length > 1 && <label className="tf-member-search"><Icon name="⌕" size={16} /><span className="sr-only">Find a member</span>
        <input type="search" value={find} placeholder="Find a member by name or @username" onChange={event => setFind(event.target.value)} /></label>}
      {members.length && find.trim() && !members.some(member => matchesMember(member, find)) ? <p className="panel-empty">Nobody here matches “{find.trim()}”.</p> : null}
      {members.length ? <div className="tf-members">{members.filter(member => matchesMember(member, find)).map(member => {
        const name = member.user?.displayName || member.user?.username || 'Workspace member';
        const mine = String(member.id) === String(ws.memberId), owner = String(member.userId) === String(ownerId);
        const open = tasks ? tasks.filter(task => String(task.assigneeId) === String(member.id) && isOpen(task)).length : null;
        return <article key={member.id} className="tf-member">
          <Link className="tf-member-link" to={`/member/${encodeURIComponent(member.userId)}`} aria-label={`View ${name}'s profile`}>
            <span className={`tf-member-av tf-av-${avatarHue(name)}`}>{String(name).trim().slice(0, 1).toUpperCase()}<Picture src={`/api/users/${encodeURIComponent(member.userId)}/avatar`} /></span>
            <span className="tf-member-copy"><b>{name}{mine && <i className="you-badge">You</i>}</b>
              <small className="tf-member-username">@{member.user?.username || ''}</small>
              <span className={`tf-role${owner ? ' tf-role-owner' : ''}`}>{owner && <Icon name="⚑" size={11} />}{memberRoleLabel(ws, roles.rows, member)}</span>
              <small className="tf-member-hint">View profile ↗</small></span></Link>
          {open !== null && <span className="tf-member-load"><b>{open}</b> open task{open === 1 ? '' : 's'}</span>}
          {canManage && !owner && !mine && <RemoveControl member={member} workspaceId={work.activeWs} />}
        </article>;
      })}</div> : <p className="panel-empty">{ws.membersDenied ? 'Member details are not available with your current permissions.' : 'No members yet.'}</p>}
    </section>
    {canInvite && <section className="panel tf-invite"><div className="panel-title"><div><span className="eyebrow">INVITE</span><h2>Bring someone in</h2></div></div>
      <InviteForm workspaceId={work.activeWs} onToken={setToken} />
      <p className="permission-note">Invitations last 24 hours. Share the returned token with your teammate through a private channel.</p></section>}
    {token && <div ref={tokenBox}><SecretBox kicker="INVITATION TOKEN" note="Share this token privately — it expires in 24 hours." label="Invitation token" value={token} copied="Invitation token copied." /></div>}
  </>;
}
