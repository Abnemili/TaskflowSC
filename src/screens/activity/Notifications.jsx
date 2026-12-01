import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { Loading, PageHead, RetryPanel } from '../work/ui';

// How long ago, in words; older than a week shows the date.
export function ago(value, now = Date.now()) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return '';
  const minutes = Math.round((now - time) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(time).toLocaleDateString('en', { day: 'numeric', month: 'short' });
}

export function noteIcon(note) {
  const text = [note.type, note.kind, note.entityType, note.title].filter(Boolean).join(' ').toUpperCase();
  if (/FRIEND/.test(text)) return '☻';
  if (/TASK|ASSIGN/.test(text)) return '☷';
  if (/PROJECT/.test(text)) return '▣';
  if (/INVIT|MEMBER|WORKSPACE/.test(text)) return '▥';
  if (/GOAL/.test(text)) return '◇';
  return '◉';
}

// The list is loaded by the app and kept fresh by the live connection, which
// also drives the unread count in the header.
export default function Notifications({ work }) {
  const calm = 'Updates with context, in one calm place.';
  if (work.notesError) return <><PageHead kicker="ACTIVITY" title="Notifications" />
    <RetryPanel title="Notifications could not load" message={work.notesError} onRetry={() => act('reloadNotes')} /></>;
  if (work.notes === null) return <><PageHead kicker="ACTIVITY" title="Notifications" sub={calm} /><Loading>Loading notifications…</Loading></>;
  const notes = work.notes || [];
  const unread = notes.filter(note => !note.readAt).length;
  const sub = notes.length ? `${notes.length} notification${notes.length === 1 ? '' : 's'}${unread ? `, ${unread} unread` : ''}` : calm;
  return <>
    <PageHead kicker="ACTIVITY" title="Notifications" sub={sub}>
      {unread > 0 && <button className="button small-button" type="button" onClick={() => act('markAllNotesRead')}>Mark all read</button>}
    </PageHead>
    {notes.length ? <section className="panel tf-notes">{notes.map(note => <article key={note.id} className={`tf-note${note.readAt ? ' is-read' : ''}`}>
      <span className="tf-note-icon"><Icon name={noteIcon(note)} size={15} /></span>
      <div><b>{note.title}</b>{note.body && <p>{note.body}</p>}
        <small title={note.createdAt ? new Date(note.createdAt).toLocaleString() : ''}>{note.createdAt ? ago(note.createdAt) : ''}</small></div>
      {note.readAt ? <span className="tf-note-read">Read</span>
        : <button className="tf-note-btn" type="button" onClick={() => act('markNoteRead', note.id)}>Mark read</button>}
    </article>)}</section>
      : <div className="empty-state"><span className="empty-state-icon"><Icon name="♧" size={26} /></span><p>Nothing here yet. Notifications arrive when something happens in your workspace.</p></div>}
  </>;
}
