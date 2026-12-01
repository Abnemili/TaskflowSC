import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { matchesMember } from '../work/logic';
import { PageHead } from '../work/ui';

export { matchesMember };

// Team chat. The Socket.IO connection, message history and sending live in
// src/app/chat.js (notifications and analytics share that connection); this screen
// draws them and keeps drafts, search and the new-conversation form.
const notConnected = status => [404, 405, 501].includes(status);

function speaker(workspace, id) {
  if (String(id) === String(workspace?.memberId)) return 'You';
  const member = (workspace?.members || []).find(item => String(item.id) === String(id));
  return member?.user?.displayName || member?.user?.username || 'Workspace member';
}

// Name and username of a workspace member, for search and labels.
const memberName = member => member?.user?.displayName || member?.user?.username || 'Workspace member';
// A conversation matches by its name or by anyone in it (name or username).
export function matchesConversation(row, workspace, query) {
  const text = query.trim().toLowerCase();
  if (!text || String(row.name || 'Conversation').toLowerCase().includes(text)) return true;
  const members = workspace?.members || [];
  return (row.memberIds || []).some(id => matchesMember(members.find(member => String(member.id) === String(id)), query));
}

// A conversation of exactly you and one teammate is a private chat; it is
// listed apart from group conversations and named after that teammate.
export function privatePartner(row, workspace) {
  const ids = (row?.memberIds || []).map(String), me = String(workspace?.memberId || '');
  if (ids.length !== 2 || !ids.includes(me)) return null;
  const other = ids.find(id => id !== me);
  return (workspace?.members || []).find(member => String(member.id) === other) || { id: other, user: null };
}

// Private chats grouped by teammate. The most recently active chat leads;
// older chats with the same person stay reachable under it.
// Last message time, or when the chat started if nobody has written yet.
const activity = row => { const time = Date.parse(row.lastMessage?.createdAt || row.updatedAt || ''); return Number.isFinite(time) ? time : 0; };
export function groupPrivateChats(rows, workspace) {
  const groups = new Map();
  rows.map((row, index) => ({ row, index })).sort((a, b) => activity(b.row) - activity(a.row) || a.index - b.index).forEach(({ row }) => {
    const partner = privatePartner(row, workspace);
    if (!partner) return;
    const key = String(partner.id);
    if (!groups.has(key)) groups.set(key, { partner, main: row, older: [] });
    else groups.get(key).older.push(row);
  });
  return [...groups.values()];
}

function Message({ message, workspace }) {
  const mine = String(message.senderId) === String(workspace?.memberId);
  const date = new Date(message.createdAt), valid = Number.isFinite(date.getTime());
  return <article className={`team-message${mine ? ' mine' : ''}`}>
    <div className="chat-message-meta"><b>{speaker(workspace, message.senderId)}</b>
      <time dateTime={message.createdAt || ''} title={valid ? date.toLocaleString() : ''}>{valid ? date.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }) : ''}</time></div>
    <p>{message.body}</p>{message.editedAt && <small>Edited</small>}
  </article>;
}

function NewConversation({ workspace, chat, start, onClose }) {
  const [name, setName] = useState(start?.name || '');
  const [members, setMembers] = useState(() => new Set(start?.memberIds || []));
  const [find, setFind] = useState('');
  const input = useRef(null);
  useEffect(() => { input.current?.focus(); }, []);
  const people = (workspace.members || []).filter(member => String(member.id) !== String(workspace.memberId));
  const busy = chat.createBusy;
  const toggle = id => setMembers(current => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next; });
  const submit = async event => {
    event.preventDefault();
    // One private chat per teammate: open the one that already exists.
    if (members.size === 1) {
      const only = [...members][0];
      const existing = (chat.conversations || []).find(row => String(privatePartner(row, workspace)?.id) === only);
      if (existing) { act('notice', 'You already have a private chat with this teammate, so it is open now.'); act('chatOpen', existing.id); onClose(); return; }
    }
    if (await act('chatCreate', name, [...members])) onClose();
  };
  return <form className="chat-create" onSubmit={submit}>
    <div className="chat-create-head"><h3>New conversation</h3><button className="quiet-button" type="button" aria-label="Close new conversation" onClick={onClose}>×</button></div>
    <label htmlFor="chat-name">Conversation name</label>
    <input ref={input} id="chat-name" name="name" required maxLength={100} value={name} placeholder="e.g. Launch planning" disabled={busy}
      onChange={event => { setName(event.target.value); act('chatClearCreateError'); }} />
    {people.length ? <fieldset><legend>Who can see it</legend>
      {people.length > 4 && <input className="chat-member-find" type="search" value={find} placeholder="Find a teammate by name or @username" aria-label="Find a teammate" disabled={busy} onChange={event => setFind(event.target.value)} />}
      {people.filter(member => members.has(String(member.id)) || matchesMember(member, find)).map(member => <label key={member.id} className="chat-member-option">
      <input type="checkbox" checked={members.has(String(member.id))} disabled={busy} onChange={() => toggle(String(member.id))} />
      <span>{memberName(member)}{member.user?.username && <small> @{member.user.username}</small>}</span></label>)}</fieldset>
      : <p className="chat-small-note">{workspace.membersDenied
        ? 'Your role cannot see the member list, so this conversation will have only you. To talk with teammates, ask the workspace owner to start a conversation and add you.'
        : 'No teammates yet. Invite people to the workspace first, then start a conversation with them.'}</p>}
    <p className="chat-small-note">{members.size === 1 ? 'A private chat between you two. If you already have one with this teammate, it opens instead.'
      : members.size ? `A group for you and ${members.size} teammates. People cannot be added later.` : 'Only you will see it. People cannot be added later.'}</p>
    {chat.createError && <p className="chat-inline-error" role="alert">{chat.createError}</p>}
    <button className="button primary-button" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create conversation'}</button>
  </form>;
}

function ConversationList({ work, chat, readable, query, writable, onMessage }) {
  const [opened, setOpened] = useState(() => new Set());
  const ws = work.workspace;
  if (!work.activeWs) return <div className="chat-list-state"><b>Your team, one conversation away.</b><p>Choose a workspace to see its conversations.</p><Link className="under-link" to="/spaces">Choose workspace ↗</Link></div>;
  if (!ws?.ws || ws.error) return <div className="chat-list-state" role="status"><p>{ws?.error || 'Loading your workspace…'}</p>
    {ws?.error && <button type="button" className="quiet-button" onClick={() => act('retryWorkspace')}>Try again</button>}</div>;
  if (!readable) return <div className="chat-list-state"><b>Chat access</b><p>Your role does not include team conversations. Ask your workspace owner for access.</p></div>;
  if (!chat) return null;
  if (chat.listBusy && chat.conversations === null) return <div className="chat-list-state" role="status"><p>Loading conversations…</p></div>;
  if (chat.listError) return <div className="chat-list-state" role="status"><b>{notConnected(chat.listError.status) ? 'Getting chat ready' : 'Conversations could not load'}</b>
    <p>{chat.listError.message}</p><button type="button" className="button ghost-button" onClick={() => act('chatReload')}>Try again</button></div>;
  const list = (chat.conversations || []).filter(row => matchesConversation(row, ws, query));
  const people = query.trim() ? (ws.members || []).filter(member => String(member.id) !== String(ws.memberId) && matchesMember(member, query)).slice(0, 6) : [];
  const peopleBlock = people.length > 0 && <div className="chat-people"><span className="chat-people-title">People</span>
    {people.map(member => <div key={member.id} className="chat-person"><Link to={`/member/${encodeURIComponent(member.userId)}`} className="chat-person-who">
      <i aria-hidden="true">{initials(memberName(member))}</i><span><b>{memberName(member)}</b><small>@{member.user?.username || ''}</small></span></Link>
      {writable && <button type="button" className="quiet-button" onClick={() => onMessage(member)}>Message</button>}</div>)}</div>;
  if (!list.length) return <>{peopleBlock}<div className="chat-list-state"><b>{query ? 'No conversation matches' : 'No conversations yet'}</b>
    <p>{query ? 'The search looks at conversation names and the names and usernames of the people in them.' : 'You see a conversation when you start one or someone adds you to it.'}</p></div></>;
  const rowOf = row => {
    const partner = privatePartner(row, ws), name = partner ? (partner.user ? memberName(partner) : row.name || 'Private chat') : row.name || 'Conversation';
    return <button key={row.id} type="button" className={`chat-conversation${partner ? ' is-private' : ''}${row.id === chat.selectedId ? ' selected' : ''}`}
      aria-pressed={row.id === chat.selectedId} onClick={() => act('chatOpen', row.id)}>
      <i aria-hidden="true">{partner ? initials(name) : '#'}</i>
      <span><b>{name}</b><small>{row.lastMessage?.body || (partner ? `@${partner.user?.username || 'teammate'}` : ((row.memberIds || []).length > 1 ? `${row.memberIds.length} people` : 'Only you'))}</small></span>
    </button>;
  };
  const privates = groupPrivateChats(list, ws), groups = list.filter(row => !privatePartner(row, ws));
  const olderRow = row => <button key={row.id} type="button" className={`chat-older${row.id === chat.selectedId ? ' selected' : ''}`} aria-pressed={row.id === chat.selectedId}
    onClick={() => act('chatOpen', row.id)}><b>{row.name || 'Earlier chat'}</b><small>{row.lastMessage?.body || 'No messages yet'}</small></button>;
  return <>{peopleBlock}
    {privates.length > 0 && <div className="chat-group" role="group" aria-label="Private chats"><span className="chat-people-title">Private chats <small className="chat-count">{privates.length}</small></span>
      {privates.map(({ partner, main, older }) => {
        const key = String(partner.id), show = opened.has(key) || older.some(row => row.id === chat.selectedId);
        const toggle = () => setOpened(current => { const next = new Set(current); next.has(key) ? next.delete(key) : next.add(key); return next; });
        return <div key={key} className="chat-private">{rowOf(main)}
          {older.length > 0 && <button type="button" className="chat-older-toggle" aria-expanded={show} onClick={toggle}>{show ? 'Hide' : 'Show'} {older.length} older chat{older.length === 1 ? '' : 's'} with {partner.user ? memberName(partner) : 'them'}</button>}
          {show && older.length > 0 && <div className="chat-older-list">{older.map(olderRow)}</div>}</div>;
      })}</div>}
    {groups.length > 0 && <div className="chat-group" role="group" aria-label="Group conversations"><span className="chat-people-title">Groups <small className="chat-count">{groups.length}</small></span>{groups.map(rowOf)}</div>}
  </>;
}

// Keeps the history pinned to the newest message unless the reader scrolled
// up, and keeps their place when earlier messages load above.
function useHistoryScroll(chat) {
  const box = useRef(null), last = useRef({ height: 0, top: 0, nearEnd: true, first: null, loaded: false, sending: false });
  const onScroll = () => {
    const node = box.current;
    if (node) last.current.nearEnd = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
  };
  useLayoutEffect(() => {
    const node = box.current, before = last.current;
    if (!node) return;
    const first = chat?.messages?.[0]?.id ?? null, loaded = Boolean(chat?.historyLoaded), sending = Boolean(chat?.sendBusy);
    const firstPage = loaded && !before.loaded, sent = before.sending && !sending && !chat?.sendError;
    if (firstPage || sent || before.nearEnd) node.scrollTop = node.scrollHeight;
    else if (first !== before.first && before.height) node.scrollTop = before.top + (node.scrollHeight - before.height);
    last.current = { height: node.scrollHeight, top: node.scrollTop, nearEnd: node.scrollHeight - node.scrollTop - node.clientHeight < 80, first, loaded, sending };
  });
  return { box, onScroll };
}

export default function Chat({ work }) {
  const chat = work.chat, ws = work.workspace;
  const perms = ws?.ws && !ws.error ? ws.perms || [] : [];
  const permissionsKnown = Boolean(ws?.ws && !ws.error);
  const readable = permissionsKnown && perms.includes('chat.read');
  const writable = readable && perms.includes('chat.write');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [start, setStart] = useState(null);
  const [drafts, setDrafts] = useState({});
  const composer = useRef(null);
  const { box, onScroll } = useHistoryScroll(chat);
  useEffect(() => { setQuery(''); setCreating(false); setDrafts({}); }, [work.activeWs]);
  // The conversation list loads the first time the screen opens for a workspace.
  useEffect(() => { if (readable) act('chatEnter'); }, [readable, ws]);

  const item = (chat?.conversations || []).find(row => row.id === chat?.selectedId);
  const active = Boolean(item && readable);
  const partner = item ? privatePartner(item, ws) : null;
  const roomName = partner?.user ? memberName(partner) : item?.name || ws?.ws?.name || 'Team conversations';
  const selectedId = chat?.selectedId || '';
  const draft = drafts[selectedId] || '';
  const unavailable = chat?.historyError || chat?.connectionError;
  const canSend = active && writable && chat.connection === 'connected' && chat.historyLoaded && !chat.historyBusy && !chat.historyError && !chat.sendBusy;
  const intro = !readable && permissionsKnown ? 'Conversations stay private to the teammates who can access them.' : 'Share updates, ask a question, and keep everyone in the loop.';

  const send = async () => {
    if (!canSend) return;
    const id = selectedId;
    if (await act('chatSend', draft)) setDrafts(current => ({ ...current, [id]: '' }));
    composer.current?.focus({ preventScroll: true });
  };
  const startNew = (preset = null) => { setStart(preset); setCreating(true); act('chatBack'); };
  // Message reopens the private chat with that teammate when one exists.
  const messageMember = member => {
    const existing = (chat?.conversations || []).find(row => String(privatePartner(row, ws)?.id) === String(member.id));
    if (existing) { setQuery(''); act('chatOpen', existing.id); return; }
    startNew({ name: memberName(member), memberIds: [String(member.id)] });
  };

  let body;
  if (!active) body = <div className="chat-center-state"><span><Icon name="▤" size={30} /></span><span className="eyebrow">NO CONVERSATION OPEN</span>
    <h2>Pick a thread,<br /><em>pick up the thread.</em></h2><p>{intro}</p>
    {writable && <button className="button primary-button" type="button" onClick={() => startNew()}>Start a conversation</button>}</div>;
  else if (chat.historyBusy && !chat.historyLoaded) body = <div className="chat-center-state" role="status">Loading messages…</div>;
  else if (chat.messages.length) body = chat.messages.map(message => <Message key={message.id} message={message} workspace={ws} />);
  else body = <div className="chat-center-state"><span><Icon name="▤" size={30} /></span><h3>A little context goes a long way.</h3><p>No messages yet. Share the first update with your team.</p></div>;

  const status = active ? chat.connection === 'connected' ? 'Connected' : chat.connection === 'connecting' ? 'Connecting…' : 'Offline' : 'Workspace chat';
  const placeholder = active ? writable ? 'Share an update with your team…' : 'This conversation is read-only' : 'Choose a conversation to write a message';
  const hint = active ? writable ? 'Enter to send · Shift + Enter for a new line' : 'You can read messages in this conversation.' : 'Choose a conversation on the left, or start a new one.';

  return <>
    <PageHead kicker="WORKSPACE · CONVERSATIONS" title="Keep the conversation moving." sub="The right people, with all the context nearby." />
    <div className={`chat-layout live-chat${chat?.mobileThread ? ' show-thread' : ''}`}>
      <aside className="panel chat-list" aria-label="Conversations">
        <div className="chat-list-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h2>Messages</h2></div>
          <button type="button" className="chat-new-button" aria-label="New conversation" disabled={!writable} onClick={() => startNew()}><Icon name="＋" size={18} /></button></div>
        {!creating && <><label className="chat-search"><span className="sr-only">Search conversations and people by name or username</span>
          <input type="search" value={query} placeholder="Search conversations or @people" disabled={!readable} onChange={event => setQuery(event.target.value)} /></label>
        {readable && <p className="chat-small-note chat-list-note">Only conversations you are in show here.</p>}
        <div className="chat-conversations"><ConversationList work={work} chat={chat} readable={readable} query={query} writable={writable} onMessage={messageMember} /></div></>}
        {creating && writable && chat && <NewConversation key={start ? start.memberIds.join() : 'new'} workspace={ws} chat={chat} start={start} onClose={() => { setCreating(false); setStart(null); }} />}
      </aside>
      <section className="panel chat-room" aria-label="Conversation">
        <div className="chat-room-head">
          <button className="chat-back" type="button" aria-label="Back to conversations" onClick={() => act('chatBack')}>←</button>
          <i aria-hidden="true" className={partner ? 'is-private' : ''}>{partner ? initials(roomName) : item ? '#' : <Icon name="▤" size={18} />}</i>
          <div><b>{roomName}</b><small>{partner ? `Private chat with @${partner.user?.username || 'teammate'} · only you two can read it` : item ? 'Group conversation · only the people added when it started can read it' : 'Your team’s conversations, together'}</small></div>
          <span className="chat-connection" role="status">{status}</span>
        </div>
        <div className="chat-bubbles" ref={box} onScroll={onScroll} tabIndex={0} aria-label="Message history">
          {active && chat.cursor && <button className="chat-history-more quiet-button" type="button" disabled={chat.historyBusy} onClick={() => act('chatOlder')}>
            {chat.historyBusy ? 'Loading…' : 'Load earlier messages'}</button>}
          {active && unavailable && <div className="chat-connection-alert" role="alert"><p>{unavailable}</p>
            <button className="quiet-button" type="button" onClick={() => act('chatReconnect')}>Reconnect & retry</button></div>}
          {body}
        </div>
        <form className="chat-composer" onSubmit={event => { event.preventDefault(); send(); }}>
          <label className="sr-only" htmlFor="chat-message">Message</label>
          <textarea ref={composer} id="chat-message" name="message" rows={2} maxLength={4000} placeholder={placeholder} disabled={!canSend} value={draft}
            onChange={event => setDrafts(current => ({ ...current, [selectedId]: event.target.value }))}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
          <button type="submit" className="button primary-button" disabled={!canSend}>{chat?.sendBusy ? 'Sending…' : 'Send'} <span aria-hidden="true">↗</span></button>
          <p className="chat-composer-hint">{hint}</p>
          {chat?.sendError && <p className="chat-inline-error" role="alert">{chat.sendError}</p>}
        </form>
      </section>
    </div>
  </>;
}
