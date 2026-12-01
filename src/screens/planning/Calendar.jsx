import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { dueState, flatTasks, localDayKey, PRIORITIES, statusLabel, taskDueDay } from '../work/logic';
import { AddBar, PageHead, RetryPanel } from '../work/ui';

const WEEKDAYS = [['MON', 'Monday'], ['TUE', 'Tuesday'], ['WED', 'Wednesday'], ['THU', 'Thursday'], ['FRI', 'Friday'], ['SAT', 'Saturday'], ['SUN', 'Sunday']];
const fullDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
const firstOfMonth = date => new Date(date.getFullYear(), date.getMonth(), 1);

// Six weeks, Monday first, starting on or before the first of the month.
export function monthGrid(cursor) {
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const start = new Date(year, month, 1 - ((new Date(year, month, 1).getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return { day, key: localDayKey(day), outside: day.getMonth() !== month };
  });
}

// Click a day, type, press Enter. The task is due at the end of that day and
// assigned to its creator.
function Composer({ day, index, projects, preferred, onClose, onAdded }) {
  const [title, setTitle] = useState('');
  const [project, setProject] = useState(() => String(projects.some(item => String(item.id) === String(preferred)) ? preferred : projects[0].id));
  const [priority, setPriority] = useState('MEDIUM');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef(null);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const escape = event => { if (event.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [busy, onClose]);
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const text = title.trim();
    if (!text) { setError('Give the task a title.'); return; }
    setBusy(true); setError('');
    const result = await act('addTask', project, text, day.key, { priority, inline: true });
    if (result === true) { onAdded(); return; }
    setBusy(false);
    if (typeof result === 'string') setError(result);
    input.current?.focus({ preventScroll: true });
  };
  const side = index % 7 >= 4 ? ' to-left' : '', up = index >= 21 ? ' to-top' : '';
  return <form className={`cal-pop${side}${up}`} noValidate onSubmit={submit} onClick={event => event.stopPropagation()}>
    <input ref={input} name="title" required maxLength={200} placeholder="New task" aria-label="Task title" autoComplete="off" value={title} disabled={busy}
      onChange={event => { setTitle(event.target.value); setError(''); }} />
    <dl>
      <div><dt><Icon name="◷" size={13} />Due</dt><dd>{fullDate.format(day.day)}</dd></div>
      <div><dt><Icon name="▣" size={13} />Project</dt><dd><select name="project" aria-label="Project" value={project} disabled={busy} onChange={event => setProject(event.target.value)}>
        {projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></dd></div>
      <div><dt><Icon name="⚑" size={13} />Priority</dt><dd><select name="priority" aria-label="Priority" value={priority} disabled={busy} onChange={event => setPriority(event.target.value)}>
        {PRIORITIES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></dd></div>
    </dl>
    {error && <p className="cal-pop-error" role="alert">{error}</p>}
    <footer><small>Assigned to you</small>
      <button type="button" className="ghost-button" disabled={busy} onClick={onClose}>Cancel</button>
      <button type="submit" className="button small-button" disabled={busy}>{busy ? 'Adding…' : 'Add task'}</button></footer>
  </form>;
}

function Feedback({ work, hasDeadlines }) {
  const note = (text, to, label) => <p className="calendar-note" role="status">{text}{to && <> <Link className="under-link" to={to}>{label} ↗</Link></>}</p>;
  if (work.spacesError) return <RetryPanel title="Workspaces could not load" message={work.spacesError} onRetry={() => act('retrySpaces')} />;
  if (work.spaces === null) return note('Loading your workspaces…');
  if (!work.spaces.length) return note('Create a workspace or join your team to see scheduled tasks here.', '/spaces', 'Your spaces');
  if (!work.activeWs) return note('Choose a workspace to see its scheduled tasks.', '/spaces', 'Choose a workspace');
  if (!work.workspace) return note('Loading workspace…');
  if (work.workspace.error) return <RetryPanel title="Workspace could not load" message={work.workspace.error} onRetry={() => act('retryWorkspace')} />;
  if (work.allTasksError) return <RetryPanel title="Tasks could not load" message={work.allTasksError} onRetry={() => act('reloadTasks')} />;
  if (work.allTasks === null) return note('Loading all workspace tasks…');
  if (!hasDeadlines) return note('Your calendar is ready. Scheduled tasks will appear here.');
  return null;
}

// The month grid stays available while workspace data loads or has no deadlines.
export default function Calendar({ work }) {
  const [cursor, setCursor] = useState(() => firstOfMonth(new Date()));
  const [draftDay, setDraftDay] = useState(null);
  const ws = work.workspace;
  const ready = Boolean(work.activeWs && ws?.ws && !ws.error && !work.spacesError && work.allTasks !== null);
  const tasks = ready ? flatTasks(work.allTasks).map(task => ({ ...task, day: taskDueDay(task) })).filter(task => task.day) : [];
  const projects = ready ? ws.projects || [] : [];
  const canAdd = projects.length > 0 && (ws?.perms || []).includes('tasks.create');
  const todayKey = localDayKey(new Date());
  const monthKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
  const byDay = new Map();
  tasks.forEach(task => { if (!byDay.has(task.day)) byDay.set(task.day, []); byDay.get(task.day).push(task); });
  const count = tasks.filter(task => task.day.startsWith(monthKey)).length;

  // A click outside the open composer closes it.
  useEffect(() => {
    if (!draftDay) return undefined;
    const close = event => { if (!event.target.closest?.('.cal-pop, .cal-add, .calendar-grid > div.can-add')) setDraftDay(null); };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [draftDay]);
  useEffect(() => setDraftDay(null), [work.activeWs]);

  const move = delta => { setDraftDay(null); setCursor(current => new Date(current.getFullYear(), current.getMonth() + delta, 1)); };
  const subtitle = ready && tasks.length ? (count ? `${count} deadline${count === 1 ? '' : 's'} this month, drawn from your projects.` : 'No scheduled tasks this month.')
    : 'Plan your month and keep track of workspace deadlines.';

  return <>
    <PageHead kicker="CALENDAR" title="Your month, at a glance" sub={subtitle} />
    {ready && canAdd && <><span className="form-strip-label">ADD A WORKSPACE TASK</span>
      <AddBar key={monthKey} projects={projects} initialDue={monthKey > todayKey.slice(0, 7) ? `${monthKey}-01` : todayKey}
        onAdded={due => setCursor(firstOfMonth(new Date(`${due}T12:00:00`)))} /></>}
    <section className="panel calendar-panel" aria-labelledby="calendar-month">
      <div className="panel-title"><h2 id="calendar-month" aria-live="polite" aria-atomic="true">{monthLabel.format(cursor)}</h2>
        <div className="calendar-tools">
          <button type="button" className="selected" onClick={() => { setDraftDay(null); setCursor(firstOfMonth(new Date())); }}>Today</button>
          <button type="button" aria-label="Previous month" onClick={() => move(-1)}>←</button>
          <button type="button" aria-label="Next month" onClick={() => move(1)}>→</button>
        </div></div>
      <div className="calendar-grid">
        {WEEKDAYS.map(([short, full]) => <b key={short}><abbr title={full}>{short}</abbr></b>)}
        {monthGrid(cursor).map((cell, index) => {
          const today = cell.key === todayKey, addable = canAdd && cell.key >= todayKey, drafting = addable && draftDay === cell.key;
          const classes = [today && 'calendar-today', cell.outside && 'is-outside', addable && 'can-add', drafting && 'is-drafting'].filter(Boolean).join(' ');
          const label = fullDate.format(cell.day);
          return <div key={cell.key} className={classes || undefined}
            onClick={addable ? event => { if (!event.target.closest('a, button, .cal-pop')) setDraftDay(cell.key); } : undefined}>
            <b><time dateTime={cell.key} aria-label={label} aria-current={today ? 'date' : undefined}>{cell.day.getDate()}</time></b>
            {(byDay.get(cell.key) || []).map(task => {
              const description = `${task.title}${task.project?.name ? ` · ${task.project.name}` : ''} · ${statusLabel(task.status)}`;
              return <Link key={task.id} className={`cal-event${task.status === 'DONE' ? ' is-done' : ''}`} to={`/task/${task.id}`}
                data-status={`${task.status || 'TODO'}${dueState(task) === 'late' ? ' LATE' : ''}`} title={description} aria-label={description}>{task.title}</Link>;
            })}
            {addable && <button type="button" className="cal-add" aria-label={`New task on ${label}`} onClick={() => setDraftDay(cell.key)}><Icon name="＋" size={13} /></button>}
            {drafting && <Composer key={cell.key} day={cell} index={index} projects={projects} preferred={work.activeProject}
              onClose={() => setDraftDay(null)} onAdded={() => setDraftDay(null)} />}
          </div>;
        })}
      </div>
      <Feedback work={work} hasDeadlines={tasks.length > 0} />
    </section>
  </>;
}
