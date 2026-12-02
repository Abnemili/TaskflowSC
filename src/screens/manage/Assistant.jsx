import { useCallback, useEffect, useRef, useState } from 'react';
import Brainy from '../../components/Brainy';
import { act } from '../../app/store';
import { call } from '../api';
import { EmptyPage, Loading, PageHead, RetryPanel } from '../work/ui';

// Questions the TaskFlow user guide answers. Shown on an empty thread and
// under "not enough information" replies; a click asks it straight away.
export const SUGGESTIONS = ['How long does an invitation last?', 'Who can see the analytics dashboard?', 'Can a viewer edit tasks?', 'What is the rate limit for an API token?'];
const INSUFFICIENT = /^I do not have enough permitted source information/;
const DENIED = 'The knowledge assistant is not available for your role. It needs the knowledge.read permission, which this workspace does not currently grant you.';

// Cursor lists, with the endpoint's own cursor name.
async function cursorAll(path, field, isCurrent, cursorName = 'cursor') {
  const rows = [], seen = new Set(), cursors = new Set();
  let cursor = null;
  for (;;) {
    if (!isCurrent()) return null;
    const data = await call(`${path}${path.includes('?') ? '&' : '?'}limit=100${cursor ? `&${cursorName}=${encodeURIComponent(cursor)}` : ''}`);
    if (!isCurrent()) return null;
    if (!Array.isArray(data?.[field])) throw new Error(`The service returned an unreadable ${field} list.`);
    for (const row of data[field]) { if (row.id != null && seen.has(row.id)) continue; if (row.id != null) seen.add(row.id); rows.push(row); }
    if (!data.nextCursor) return rows;
    if (typeof data.nextCursor !== 'string' || cursors.has(data.nextCursor) || !data[field].length) throw new Error(`The service repeated a page of ${field}. Please retry.`);
    cursors.add(data.nextCursor); cursor = data.nextCursor;
  }
}

function Suggestions({ lead, busy, onAsk }) {
  return <div className="msg-suggest"><span className="eyebrow">{lead}</span><div className="suggest-row">
    {SUGGESTIONS.map(question => <button key={question} type="button" className="suggest-chip" disabled={busy} onClick={() => onAsk(question)}>{question}</button>)}</div></div>;
}

// Each grounded answer lists the documents it used; a source opens the exact
// excerpt the model was given, so people can check the answer.
function Sources({ message, busy, onAsk }) {
  const list = Array.isArray(message.citations) ? message.citations : [];
  if (message.role !== 'USER' && !list.length && INSUFFICIENT.test(String(message.content || ''))) return <Suggestions lead="TRY ASKING ABOUT TASKFLOW" busy={busy} onAsk={onAsk} />;
  if (message.role === 'USER' || !list.length) return null;
  return <div className="msg-sources"><span className="eyebrow">SOURCES</span>{list.map((source, index) => {
    const excerpt = String(source.excerpt || '').replace(/\s+/g, ' ').trim();
    return <details key={`${source.number}-${index}`} className="msg-source"><summary><span className="source-num">{String(source.number || '')}</span>{source.title || 'Document'}</summary>
      {excerpt && <blockquote>{excerpt.length > 600 ? `${excerpt.slice(0, 600)}…` : excerpt}</blockquote>}</details>;
  })}</div>;
}

function Buddy({ busy, open }) {
  const line = busy ? 'Reading the guides and your documents. On this computer an answer can take up to a minute.'
    : open ? 'Ask one question at a time. The numbers under my answer open the passage I used.' : 'Start a conversation, then ask me how something works here.';
  return <div className={`tf-buddy${busy ? ' busy' : ''}`} role="status"><div className="tf-buddy-art"><Brainy pose={busy ? 'think' : open ? 'point' : 'wave'} /></div><p>{line}</p></div>;
}

function Workspace({ work }) {
  const base = `/api/workspaces/${encodeURIComponent(work.activeWs)}/assistant/conversations`;
  const [convs, setConvs] = useState(null);
  const [error, setError] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [messages, setMessages] = useState(null);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const [title, setTitle] = useState('');
  const alive = useRef(0), thread = useRef(0);
  useEffect(() => { const mine = ++alive.current; return () => { if (alive.current === mine) alive.current++; }; }, []);

  const openConversation = useCallback(async id => {
    const mine = ++thread.current, current = () => mine === thread.current;
    setOpenId(String(id)); setMessages(null);
    try {
      const rows = await cursorAll(`${base}/${encodeURIComponent(id)}/messages`, 'messages', current, 'before');
      if (current()) setMessages(rows.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || String(a.id).localeCompare(String(b.id))));
    } catch (failure) { if (current()) setMessages({ error: failure.message }); }
  }, [base]);

  const loadList = useCallback(async ({ openLatest = false } = {}) => {
    const mine = alive.current, current = () => mine === alive.current;
    try {
      const rows = await cursorAll(base, 'conversations', current);
      if (!current()) return null;
      setConvs(rows); setError(null);
      // Open the most recent conversation so the thread is visible at once.
      if (openLatest && rows.length) openConversation(rows[0].id);
      return rows;
    } catch (failure) { if (current()) setError({ message: failure.message, status: failure.status }); return null; }
  }, [base, openConversation]);
  useEffect(() => { loadList({ openLatest: true }); }, [loadList]);

  const create = async name => {
    const data = await call(base, { method: 'POST', body: { title: name } });
    await loadList();
    return data?.conversation?.id || null;
  };
  const ask = async (text, conversation = openId) => {
    const value = String(text || '').trim();
    if (!value) { act('notice', 'Type a question first.'); return; }
    if (value.length < 3) { act('notice', `Ask a full question, for example: ${SUGGESTIONS[0]}`); return; }
    if (busy || !conversation) return;
    const mine = thread.current;
    setBusy(true);
    // Clear the box when the question leaves, not when the answer lands: the next
    // draft typed while the assistant thinks must survive the answer.
    setQuestion(draft => (draft.trim() === value ? '' : draft));
    try {
      await call(`${base}/${encodeURIComponent(conversation)}/messages`, { method: 'POST', body: { question: value } });
      if (mine === thread.current) await openConversation(conversation);
    } catch (failure) { setQuestion(draft => draft || value); act('notice', failure.message); }
    finally { setBusy(false); }
  };
  // A suggestion with no conversation open starts one named after it.
  const suggest = async text => {
    if (openId) { ask(text); return; }
    try { const id = await create(text.slice(0, 100)); if (id) { await openConversation(id); await ask(text, id); } }
    catch (failure) { act('notice', failure.message); }
  };
  const newConversation = async event => {
    event.preventDefault();
    try { const id = await create(title.trim() || 'Knowledge questions'); setTitle(''); if (id) openConversation(id); }
    catch (failure) { act('notice', failure.message); }
  };

  const perms = work.workspace.perms || [], rolesLink = perms.includes('roles.read');
  if (error?.status === 403) return <EmptyPage kicker="KNOWLEDGE" title="Ask your workspace" note={DENIED} to={rolesLink ? '/roles' : '/team'} cta={rolesLink ? 'Open Roles & access' : 'Back to the dashboard'} icon="◫" />;
  if (error) return <><PageHead kicker="KNOWLEDGE" title="Ask your workspace" /><RetryPanel title="Conversations could not load" message={error.message} onRetry={() => loadList({ openLatest: !openId })} /></>;

  let threadBody;
  if (!openId) threadBody = <div className="tf-ask-intro tf-ask-intro-text"><div><span className="eyebrow">KNOWLEDGE ASSISTANT</span><h2>Ask anything about how your team works here.</h2>
    <p>Start a conversation on the left, then ask. Answers come from the user guide and your workspace documents, and every answer lists its sources. When the documents do not say, the assistant says so instead of guessing.</p>
    <Suggestions lead="YOU COULD ASK" busy={busy} onAsk={suggest} /></div></div>;
  else if (messages === null) threadBody = <Loading>Loading this conversation…</Loading>;
  else if (messages.error) threadBody = <p className="panel-empty">{messages.error}</p>;
  else if (messages.length) threadBody = <>{messages.map(message => <div key={message.id} className={`msg ${String(message.role || 'USER').toLowerCase()}`}>
    <b>{message.role === 'USER' ? 'You' : 'TaskFlow'}</b><p>{message.content}</p><Sources message={message} busy={busy} onAsk={suggest} /></div>)}
    {busy && <div className="msg assistant msg-pending" role="status"><b>TaskFlow</b><p>Reading your documents… answers can take up to a minute.</p></div>}</>;
  else threadBody = <><p className="panel-empty">Ask a question about TaskFlow or your workspace's documents.</p><Suggestions lead="FOR EXAMPLE" busy={busy} onAsk={suggest} /></>;

  return <>
    <PageHead kicker="KNOWLEDGE" title="Ask your workspace" sub="Answers grounded in the documents and work inside this workspace." />
    <div className="assistant-grid">
      <aside className="panel" aria-label="Your questions"><div className="panel-title"><div><span className="eyebrow">CONVERSATIONS</span><h2>Your questions</h2></div></div>
        {convs === null ? <Loading>Loading…</Loading> : convs.length ? convs.map(conv => <button key={conv.id} type="button" className={`conv-row${String(conv.id) === openId ? ' active' : ''}`}
          onClick={() => openConversation(conv.id)}>{conv.title || 'Knowledge questions'}</button>) : <p className="panel-empty">No conversations yet.</p>}
        <form className="inline-form" onSubmit={newConversation}><input name="title" maxLength={200} placeholder="New conversation title" value={title} onChange={event => setTitle(event.target.value)} />
          <button className="button small-button" type="submit">+ New</button></form>
        <Buddy busy={busy} open={Boolean(openId)} />
      </aside>
      <section className="panel"><div className="assistant-thread">{threadBody}</div>
        {openId && <form className="inline-form" onSubmit={event => { event.preventDefault(); ask(question); }}>
          <input name="question" required maxLength={2000} placeholder="Ask about your workspace…" value={question} onChange={event => setQuestion(event.target.value)} />
          <button className="button small-button" type="submit" disabled={busy}>{busy ? 'Thinking…' : 'Ask'}</button></form>}
      </section>
    </div>
  </>;
}

export default function Assistant({ work }) {
  if (!work.activeWs) return <EmptyPage kicker="KNOWLEDGE" title="Choose a workspace" note="Open a workspace to use the knowledge assistant." to="/spaces" cta="Go to your spaces" icon="◫" />;
  const ws = work.workspace;
  if (!ws) return <><PageHead kicker="KNOWLEDGE" title="Ask your workspace" /><Loading>Loading…</Loading></>;
  if (ws.error) return <EmptyPage kicker="KNOWLEDGE" title="Ask your workspace" note="We could not load this workspace." to="/team" cta="Back to the dashboard" icon="◫" />;
  const perms = ws.perms || [];
  if (!perms.includes('knowledge.read')) {
    const roles = perms.includes('roles.read');
    return <EmptyPage kicker="KNOWLEDGE" title="Ask your workspace" note={DENIED} to={roles ? '/roles' : '/team'} cta={roles ? 'Open Roles & access' : 'Back to the dashboard'} icon="◫" />;
  }
  return <Workspace key={work.activeWs} work={work} />;
}
