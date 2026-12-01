import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { act } from '../../app/store';
import { call, listAll } from '../api';
import { Guide, Person } from '../manage/parts';
import { Loading, PageHead, PresenceChip, RetryPanel } from '../work/ui';


// Friends, requests waiting on you, and the directory. Online status comes
// from the presence heartbeat, so the list refreshes every 30 seconds.
export default function Friends({ work }) {
  const [friends, setFriends] = useState(null);
  const [requests, setRequests] = useState([]);
  const [linked, setLinked] = useState(() => new Set());
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState([]);
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const me = String(work.accountId);

  const load = useCallback(async ({ quiet = false } = {}) => {
    const mine = ++revision.current, current = () => mine === revision.current;
    if (!quiet) setError('');
    try {
      const [rows, pending] = await Promise.all([listAll('/api/friends', 'friends', current), listAll('/api/friend-requests', 'requests', current)]);
      if (!current()) return;
      // Only requests sent to me; each needs the sender's public profile.
      const incoming = pending.filter(item => String(item.requesterId) !== me && (!item.addresseeId || String(item.addresseeId) === me));
      const people = await Promise.all(incoming.map(item => call(`/api/users/${encodeURIComponent(item.requesterId)}`)));
      if (!current()) return;
      setFriends(rows);
      // Everyone already connected or with a request either way: no Add button for them.
      setLinked(new Set([...rows.map(row => String(row.user?.id)), ...pending.flatMap(item => [String(item.requesterId), String(item.addresseeId)])]));
      setRequests(incoming.map((item, index) => ({ id: item.id, user: people[index]?.user || { username: 'Workspace member' } })));
    } catch (failure) { if (current() && !quiet) setError(failure.message); }
  }, [me]);
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (!document.hidden) load({ quiet: true }); }, 30000);
    return () => { clearInterval(timer); revision.current++; };
  }, [load]);

  const run = async (task, message) => {
    if (busy) return;
    setBusy(true);
    try { await task(); act('notice', message); } catch (failure) { act('notice', failure.message); } finally { setBusy(false); }
  };
  const search = async event => {
    event.preventDefault();
    const text = query.trim();
    if (text.replace(/^@/, '').length < 3) { act('notice', 'Type at least 3 characters of a name or username to search.'); return; }
    try { const data = await call(`/api/directory?limit=20&offset=0&q=${encodeURIComponent(text)}`); setFound(Array.isArray(data?.users) ? data.users : []); }
    catch (failure) { act('notice', failure.message); }
  };
  const add = id => run(async () => { await call('/api/friend-requests', { method: 'POST', body: { userId: id } }); setLinked(current => new Set([...current, String(id)])); await load({ quiet: true }); }, 'Friend request sent.');
  const accept = id => run(async () => { await call(`/api/friend-requests/${encodeURIComponent(id)}/accept`, { method: 'POST' }); await load({ quiet: true }); }, 'Friend added.');
  const remove = id => run(async () => { await call(`/api/friends/${encodeURIComponent(id)}`, { method: 'DELETE' }); await load({ quiet: true }); }, 'Friend removed.');

  const suggestions = (work.workspace?.members || []).filter(member => String(member.userId) !== me && !linked.has(String(member.userId)));
  if (error) return <><PageHead kicker="FRIENDS" title="People you work with" /><RetryPanel title="Your connections could not load" message={error} onRetry={() => load()} /></>;
  if (friends === null) return <><PageHead kicker="FRIENDS" title="People you work with" /><Loading>Loading…</Loading></>;
  return <>
    <PageHead kicker="FRIENDS" title="People you work with" sub="Colleagues you keep close across every workspace." />
    <Guide pose="wave" title="Friends follow you across workspaces" steps={[
      ['Find someone', 'Add a teammate suggested below, open someone from Members, or search any TaskFlow user by name or @username.'],
      ['They accept', 'Your request waits on their Friends page until they accept it. Either of you can remove the friendship later.'],
      ['Stay in touch', 'Friends see each other online or offline, in every workspace you share and even when you share none.']]} />
    <div className="dashboard-grid tf-friends">
      <section className="panel"><div className="panel-title"><div><span className="eyebrow">FRIENDS</span><h2>{friends.length} friend{friends.length === 1 ? '' : 's'}</h2></div></div>
        {friends.length ? <div className="tf-people">{friends.map(friend => <Person key={friend.friendshipId} user={friend.user} sub={`@${friend.user?.username || ''}`}>
          <PresenceChip online={friend.online} /><button className="tf-quiet-danger" type="button" disabled={busy} onClick={() => remove(friend.friendshipId)}>Remove</button></Person>)}</div>
          : <p className="panel-empty">No friends yet. Search below to add someone.</p>}</section>
      <section className="panel"><div className="panel-title"><div><span className="eyebrow">REQUESTS</span><h2>Waiting on you</h2></div></div>
        {requests.length ? <div className="tf-people">{requests.map(request => <Person key={request.id} user={request.user} sub="Wants to connect">
          <button className="button small-button" type="button" disabled={busy} onClick={() => accept(request.id)}>Accept</button></Person>)}</div>
          : <p className="panel-empty">No pending requests.</p>}</section>
    </div>
    {suggestions.length > 0 && <section className="panel"><div className="panel-title"><div><span className="eyebrow">FROM {String(work.workspace?.ws?.name || 'YOUR WORKSPACE').toUpperCase()}</span><h2>Teammates you could add</h2></div>
      <Link to="/people">All members ↗</Link></div>
      <div className="tf-people tf-people-grid">{suggestions.slice(0, 6).map(member => <Person key={member.id} user={{ ...member.user, avatarUrl: `/api/users/${encodeURIComponent(member.userId)}/avatar` }} sub={`@${member.user?.username || ''}`}>
        <button className="button small-button" type="button" disabled={busy} onClick={() => add(member.userId)}>Add</button></Person>)}</div></section>}
    <section className="panel"><div className="panel-title"><div><span className="eyebrow">DIRECTORY</span><h2>Find someone</h2></div></div>
      <form className="inline-form" onSubmit={search}><input name="q" minLength={3} maxLength={30} placeholder="Search by name or username" value={query} onChange={event => setQuery(event.target.value)} />
        <button className="button small-button" type="submit">Search</button></form>
      {found.length > 0 && <div className="tf-people tf-people-grid">{found.map(user => <Person key={user.id} user={user} sub={`@${user.username || ''}`}>
        {String(user.id) === me ? <span className="tf-person-state">You</span>
          : linked.has(String(user.id)) ? <span className="tf-person-state">{friends.some(row => String(row.user?.id) === String(user.id)) ? 'Friends' : 'Request sent'}</span>
            : <button className="button small-button" type="button" disabled={busy} onClick={() => add(user.id)}>Add</button>}</Person>)}</div>}
      <p className="permission-note">Type at least 3 characters of a name or @username. Results show everyone on TaskFlow, not only your workspaces.</p>
    </section>
  </>;
}
