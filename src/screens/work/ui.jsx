import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { dueState, localDayKey, memberName, plural, priorityLabel, shortDate, statusClass, statusLabel, taskDueDay } from './logic';

export function PageHead({ kicker, title, sub = '', children }) {
  return <div className="page-head"><div><span className="eyebrow">{kicker}</span><h1>{title}</h1><p>{sub}</p></div>{children}</div>;
}

export const Loading = ({ children }) => <div className="app-loading" role="status"><Icon name="◷" size={18} /> {children}</div>;

export function RetryPanel({ title, message, onRetry }) {
  return <section className="panel task-load-state task-load-error" role="alert"><div><b>{title}</b><p>{message}</p></div>
    <button type="button" className="button small-button" onClick={onRetry}>Try again</button></section>;
}

export function EmptyPage({ kicker, title, note, to, cta, icon = '◌' }) {
  return <><PageHead kicker={kicker} title={title} />
    <div className="empty-state"><span className="empty-state-icon"><Icon name={icon} size={26} /></span><p>{note}</p>
      {to && <Link className="button dark-button" to={to}>{cta} ↗</Link>}</div></>;
}

export function TasksLoadState({ work }) {
  if (work.allTasksError) {
    return <div className="task-load-state task-load-error" role="alert"><div><b>Tasks could not load</b><p>{work.allTasksError}</p></div>
      <button type="button" className="button small-button" onClick={() => act('reloadTasks')}>Try again</button></div>;
  }
  return work.allTasks === null ? <Loading>Loading all workspace tasks…</Loading> : null;
}

function hue(text) {
  let value = 0;
  for (const char of String(text || '')) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value % 4;
}

export function Avatar({ name }) {
  const text = String(name || '?').trim();
  if (!text || text === 'Unassigned') return <span className="tf-av tf-av-none" title="Unassigned"><Icon name="☻" size={12} /></span>;
  return <span className={`tf-av tf-av-${hue(text)}`} title={text}>{text.slice(0, 1).toUpperCase()}</span>;
}

export function Due({ task }) {
  const key = taskDueDay(task);
  if (!key) return <span className="tf-due tf-due-none">No date</span>;
  const state = dueState(task);
  const hint = state === 'late' ? 'Overdue' : state === 'today' ? 'Due today' : 'Due';
  return <span className={`tf-due${state ? ` tf-due-${state}` : ''}`} title={`${hint} ${shortDate(key)}`}><Icon name="◷" size={12} />{shortDate(key)}</span>;
}

export function Priority({ value }) {
  const code = String(value || 'MEDIUM').toUpperCase();
  return <span className={`tf-pri tf-pri-${code.toLowerCase()}`} title={`${priorityLabel(code)} priority`}><Icon name="⚑" size={12} /><span>{priorityLabel(code)}</span></span>;
}

export const StatusPill = ({ value }) => <span className={`status-pill ${statusClass(value)}`}>{statusLabel(value)}</span>;

export function Ring({ percent, size = 44 }) {
  const radius = 15.9, circle = 2 * Math.PI * radius, value = Math.max(0, Math.min(100, percent || 0));
  return <svg className="tf-ring" viewBox="0 0 36 36" width={size} height={size} role="img" aria-label={`${value}% complete`}>
    <circle cx="18" cy="18" r={radius} />
    <circle className="on" cx="18" cy="18" r={radius} strokeDasharray={`${(circle * value / 100).toFixed(1)} ${circle.toFixed(1)}`} />
    <text x="18" y="21.5">{value}%</text>
  </svg>;
}

export function Kpi({ icon, label, value, note, tone }) {
  return <div className={`tf-kpi${tone ? ` tf-kpi-${tone}` : ''}`}><span className="tf-kpi-icon"><Icon name={icon} /></span>
    <small>{label}</small><strong>{value}</strong><span>{note}</span></div>;
}

export const PresenceChip = ({ online }) => <span className={`status-chip${online ? '' : ' wait'}`}><i />{online ? 'Online' : 'Offline'}</span>;

export const Check = ({ done }) => <i className={`tf-check${done ? ' on' : ''}`} aria-hidden="true" />;

function TaskRow({ task, workspace }) {
  const who = memberName(workspace, task.assigneeId);
  return <Link className="tf-row" to={`/task/${task.id}`}>
    <span className="tf-row-main"><Check done={task.status === 'DONE'} /><span><b>{task.title}</b><small>{task.project?.name || ''}</small></span></span>
    <span className="tf-row-who"><Avatar name={who} /><span>{who}</span></span>
    <Due task={task} /><Priority value={task.priority} /><StatusPill value={task.status} />
  </Link>;
}

export function TaskTable({ tasks, workspace }) {
  if (!tasks.length) return <p className="panel-empty">No tasks yet. Add the first clear next step from a project.</p>;
  return <div className="tf-list">
    <div className="tf-list-head" aria-hidden="true"><span>Task</span><span>Assignee</span><span>Due</span><span>Priority</span><span>Status</span></div>
    {tasks.map(task => <TaskRow key={task.id} task={task} workspace={workspace} />)}
  </div>;
}

const TILE_ICONS = ['◈', '▦', '↗', '▣'];

export function ProjectTiles({ work }) {
  const { projects } = work.workspace;
  if (!projects.length) {
    return <div className="space-empty"><span><Icon name="▣" /></span><h3>Your next idea starts here.</h3><p>Create a project to give related tasks a home.</p></div>;
  }
  return <div className="tf-projects">{projects.map((project, index) => {
    const group = (work.allTasks || []).find(item => String(item.project.id) === String(project.id));
    const tasks = group?.tasks || [];
    const done = tasks.filter(task => task.status === 'DONE').length;
    const active = tasks.filter(task => ['IN_PROGRESS', 'IN_REVIEW'].includes(task.status)).length;
    const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    const people = [...new Set(tasks.map(task => task.assigneeId).filter(Boolean))].slice(0, 4);
    return <Link key={project.id} className={`tf-project tf-tone-${index % 4}`} to={`/project/${project.id}`}>
      <span className="tf-project-top"><span className="tf-project-icon"><Icon name={TILE_ICONS[index % 4]} size={18} /></span>{group && <Ring percent={percent} size={46} />}</span>
      <h3>{project.name}</h3><p>{project.description || 'No description yet.'}</p>
      {group ? <>
        <span className="tf-project-stats"><span><b>{tasks.length - done - active}</b> to do</span><span><b>{active}</b> active</span><span><b>{done}</b> done</span></span>
        <span className="tf-project-foot"><span className="tf-stack">{people.length ? people.map(id => <Avatar key={id} name={memberName(work.workspace, id)} />) : <small>No one assigned yet</small>}</span><span>{plural(tasks.length, 'task')} →</span></span>
      </> : <span className="tf-project-foot"><span>{work.allTasksError ? 'Task counts unavailable' : 'Loading task counts…'}</span></span>}
    </Link>;
  })}</div>;
}

// One add-task bar everywhere. Native validation runs before onSubmit.
// onAdd replaces the real save (the design system page shows it safely).
export function AddBar({ projects, projectId, initialDue, onAdded, onAdd }) {
  const today = localDayKey(new Date());
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(initialDue || today);
  const [chosen, setChosen] = useState('');
  const [busy, setBusy] = useState(false);
  const titleInput = useRef(null);
  const selected = projects?.some(project => String(project.id) === chosen) ? chosen : String(projects?.[0]?.id ?? '');
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const added = await (onAdd ? onAdd(title, due) : act('addTask', projectId ?? selected, title, due));
    setBusy(false);
    if (added === true) { setTitle(''); setDue(initialDue || today); onAdded?.(due); }
    titleInput.current?.focus();
  };
  return <form className="tf-addbar" onSubmit={submit}>
    <span className="tf-addbar-icon" aria-hidden="true"><Icon name="＋" /></span>
    {projects && <label className="tf-addbar-project"><span className="sr-only">Project</span>
      <select name="project" aria-label="Project" value={selected} onChange={event => setChosen(event.target.value)}>
        {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
      </select></label>}
    <input ref={titleInput} className="tf-addbar-title" name="title" required maxLength={200} placeholder="What needs to happen next?" aria-label="New task title" value={title} onChange={event => setTitle(event.target.value)} />
    <label className="tf-addbar-date"><span><Icon name="◷" size={14} />Due</span>
      <input type="date" name="due" required min={today} value={due} aria-label="Due date" onChange={event => setDue(event.target.value)} /></label>
    <button className="button small-button" type="submit" disabled={busy}>Add task</button>
  </form>;
}

export function NewProjectForm({ inputRef, label }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    await act('createProject', name);
    setBusy(false);
  };
  return <form className="inline-form" onSubmit={submit}>
    <input ref={inputRef} name="name" required maxLength={150} placeholder="New project name" aria-label={label} value={name} onChange={event => setName(event.target.value)} />
    <button className="button small-button" type="submit" disabled={busy}>+ Create</button>
  </form>;
}

// Shared states for the personal pages, before a workspace has loaded.
export function PersonalGate({ work, title, children }) {
  const head = <PageHead kicker="PERSONAL SPACE" title={title} />;
  if (work.spacesError) return <>{head}<RetryPanel title="Workspaces unavailable" message={work.spacesError} onRetry={() => act('retrySpaces')} /></>;
  if (work.spaces === null) return <>{head}<Loading>Loading your workspaces…</Loading></>;
  if (!work.spaces.length) return <EmptyPage kicker="PERSONAL SPACE" title={title} note="Create a workspace or accept an invitation to get started." to="/spaces" cta="Go to your spaces" icon="▥" />;
  if (!work.activeWs) return <EmptyPage kicker="PERSONAL SPACE" title={title} note="Choose a workspace to see its projects and tasks." to="/spaces" cta="Choose a workspace" icon="▥" />;
  if (!work.workspace) return <>{head}<Loading>Loading workspace…</Loading></>;
  if (work.workspace.error) return <>{head}<RetryPanel title="Workspace unavailable" message={work.workspace.error} onRetry={() => act('retryWorkspace')} /></>;
  return children();
}

export function WorkspaceGate({ work, kicker, note, icon, children }) {
  if (!work.activeWs) return <EmptyPage kicker={kicker} title="Choose a workspace" note={note} to="/spaces" cta="Go to your spaces" icon={icon} />;
  return children();
}
