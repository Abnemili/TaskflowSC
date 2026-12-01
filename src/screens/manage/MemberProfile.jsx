import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { call, listAll } from '../api';
import { dueState, flatTasks, isOpen, openFirst } from '../work/logic';
import { EmptyPage, Kpi, Loading, PageHead, PresenceChip, RetryPanel, TaskTable } from '../work/ui';
import { COVERS } from '../account/Profile';
import { Picture, memberRoleLabel, useRoles } from './parts';

const coverOf = value => COVERS.some(([code]) => code === value) ? value : 'dawn';

// How the viewer and this person are connected: friends, a request either
// way, or nothing yet. Answers for an older person are dropped.
function useFriendship(userId, me) {
  const [state, setState] = useState({ kind: 'loading' });
  const revision = useRef(0);
  const load = useCallback(async () => {
    const mine = ++revision.current, current = () => mine === revision.current;
    try {
      const [friends, requests] = await Promise.all([listAll('/api/friends', 'friends', current), listAll('/api/friend-requests', 'requests', current)]);
      if (!current()) return;
      const friend = friends.find(row => String(row.user?.id) === String(userId));
      if (friend) { setState({ kind: 'friend', online: friend.online }); return; }
      const request = requests.find(row => [row.requesterId, row.addresseeId].map(String).includes(String(userId)));
      if (request) setState({ kind: String(request.requesterId) === String(me) ? 'sent' : 'received', id: request.id });
      else setState({ kind: 'none' });
    } catch { if (current()) setState({ kind: 'unknown' }); }
  }, [userId, me]);
  useEffect(() => { setState({ kind: 'loading' }); load(); return () => { revision.current++; }; }, [load]);
  return [state, load];
}

function FriendAction({ userId, me, name }) {
  const [state, reload] = useFriendship(userId, me);
  const [busy, setBusy] = useState(false);
  const run = async (task, message) => {
    setBusy(true);
    try { await task(); act('notice', message); await reload(); }
    catch (error) { act('notice', error.message); }
    finally { setBusy(false); }
  };
  if (state.kind === 'friend') return <span className="tf-member-friend"><Icon name="☻" size={14} /> Friends <PresenceChip online={state.online} /></span>;
  if (state.kind === 'sent') return <span className="tf-member-friend is-waiting"><Icon name="◷" size={14} /> Friend request sent</span>;
  if (state.kind === 'received') return <button type="button" className="button small-button" disabled={busy}
    onClick={() => run(() => call(`/api/friend-requests/${encodeURIComponent(state.id)}/accept`, { method: 'POST' }), `You and ${name} are now friends.`)}>Accept friend request</button>;
  if (state.kind === 'none') return <button type="button" className="button small-button" disabled={busy}
    onClick={() => run(() => call('/api/friend-requests', { method: 'POST', body: { userId } }), `Friend request sent to ${name}.`)}><Icon name="＋" size={13} /> Add friend</button>;
  return null;
}

// A teammate's profile, opened from the members list: who they are, their
// role here, and the work they carry in this workspace.
export default function MemberProfile({ work }) {
  const ws = work.workspace, userId = work.routeId;
  const roles = useRoles(work);
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const revision = useRef(0);
  const load = useCallback(async () => {
    const mine = ++revision.current;
    setUser(null); setError('');
    try { const data = await call(`/api/users/${encodeURIComponent(userId)}`); if (mine === revision.current) setUser(data.user); }
    catch (failure) { if (mine === revision.current) setError(failure.status === 404 ? 'This account no longer exists.' : failure.message); }
  }, [userId]);
  useEffect(() => { load(); return () => { revision.current++; }; }, [load]);

  const head = <PageHead kicker="TEAM MEMBER" title="Member profile" />;
  if (!work.activeWs) return <EmptyPage kicker="TEAM MEMBER" title="Choose a workspace" note="Open a workspace to see its members." to="/spaces" cta="Go to your spaces" icon="☻" />;
  if (!ws) return <>{head}<Loading>Loading…</Loading></>;
  const member = (ws.members || []).find(row => String(row.userId) === String(userId));
  if (error) return <>{head}<RetryPanel title="Profile unavailable" message={error} onRetry={load} /></>;
  if (!user) return <>{head}<Loading>Loading their profile…</Loading></>;
  const name = user.displayName || user.username || 'Workspace member';
  const mine = String(userId) === String(work.accountId), owner = String(ws.ws?.ownerId) === String(userId);
  const tasks = work.allTasks && member ? flatTasks(work.allTasks).filter(task => String(task.assigneeId) === String(member.id)) : null;
  const open = tasks ? tasks.filter(isOpen) : [];
  const late = open.filter(task => dueState(task) === 'late').length;
  const done = tasks ? tasks.filter(task => task.status === 'DONE').length : 0;
  return <div className="account-profile member-profile">
    <div className="member-profile-back"><Link to="/people"><span aria-hidden="true">←</span> All members</Link></div>
    <section className="profile-hero profile-hero-new">
      <div className={`profile-cover tf-cover-${coverOf(user.coverStyle)}${user.coverUrl ? ' has-photo' : ''}`}>{user.coverUrl && <img className="tf-cover-photo" src={user.coverUrl} alt="" />}</div>
      <div className="profile-body">
        <div className="profile-avatar big"><span>{initials(name)}</span><Picture src={user.avatarUrl} /></div>
        <div className="profile-summary">
          <div className="profile-ident"><h1>{name}{mine && <i className="you-badge">You</i>}</h1>
            <p>@{user.username || ''}{ws.ws?.name ? ` · ${ws.ws.name}` : ''}</p>
            {member && <span className={`tf-role${owner ? ' tf-role-owner' : ''}`}>{owner && <Icon name="⚑" size={11} />}{owner ? 'Owner' : memberRoleLabel(ws, roles.rows, member)}</span>}
            <p className="profile-bio">{user.bio || (mine ? 'You have not written a bio yet.' : `${name} has not written a bio yet.`)}</p></div>
          <div className="profile-actions">
            {mine ? <Link className="button small-button" to="/profile">Edit my profile ↗</Link> : <FriendAction userId={userId} me={work.accountId} name={name} />}
            {(ws.perms || []).includes('chat.read') && <Link className="button small-button ghost-button" to="/chat">Open chat ↗</Link>}
          </div>
        </div>
      </div>
    </section>
    {!member ? <p className="permission-note">{name} is not a member of this workspace, so there is no work to show here.</p> : <>
      {tasks && <div className="tf-kpis member-kpis">
        <Kpi icon="☷" label="Open tasks" value={open.length} note="Assigned in this workspace" />
        <Kpi icon="⚑" label="Overdue" value={late} note={late ? 'Past their due date' : 'Nothing late'} tone={late ? 'danger' : ''} />
        <Kpi icon="↗" label="Done" value={done} note="Finished in this workspace" tone="success" />
      </div>}
      <section className="panel"><div className="panel-title"><div><span className="eyebrow">THEIR WORK</span><h2>{mine ? 'Your open tasks' : `What ${name} is working on`}</h2></div></div>
        {tasks === null ? <Loading>Loading tasks…</Loading>
          : open.length ? <TaskTable tasks={openFirst(open).slice(0, 8)} workspace={ws} />
            : <p className="panel-empty">No open tasks in this workspace right now.</p>}
      </section></>}
  </div>;
}
