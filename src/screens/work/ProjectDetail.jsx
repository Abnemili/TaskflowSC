import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { ALL_STATUSES, BOARD_STATUSES, memberName, plural, priorityLabel, statusClass, statusLabel } from './logic';
import { AddBar, Avatar, Check, Due, EmptyPage, Loading, PageHead, Priority, Ring, StatusPill } from './ui';

export function BoardCard({ task, workspace, canUpdate, dragging, onDragStart, onDragEnd }) {
  return <article className={`tf-card${dragging ? ' dragging' : ''}`} draggable={canUpdate || undefined}
    onDragStart={canUpdate ? event => onDragStart(event, task) : undefined} onDragEnd={canUpdate ? onDragEnd : undefined}>
    <Link to={`/task/${task.id}`}><b>{task.title}</b>{task.description && <p>{task.description}</p>}</Link>
    <footer><Priority value={task.priority} /><Due task={task} /><Avatar name={memberName(workspace, task.assigneeId)} /></footer>
  </article>;
}

// Drag a card to another column; the card moves at once and the server's
// answer confirms it, or reloads the project on a version conflict.
function Board({ tasks, workspace, canUpdate }) {
  const dragged = useRef(null);
  const [draggingId, setDraggingId] = useState(null);
  const [overColumn, setOverColumn] = useState(null);
  const columns = tasks.some(task => task.status === 'CANCELLED') ? [...BOARD_STATUSES, ['CANCELLED', 'Cancelled']] : BOARD_STATUSES;
  const finish = () => { dragged.current = null; setDraggingId(null); setOverColumn(null); };
  const start = (event, task) => {
    dragged.current = { id: task.id, version: Number(task.version) || 1, status: task.status };
    setDraggingId(task.id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(task.id));
  };
  const over = (event, code) => { if (!dragged.current) return; event.preventDefault(); setOverColumn(code); };
  const drop = (event, code) => {
    if (!dragged.current) return;
    event.preventDefault();
    const { id, version, status } = dragged.current;
    finish();
    if (code !== status) act('moveTask', id, version, code);
  };
  return <>
    <div className={`tf-board${canUpdate ? ' tf-board-live' : ''}`}>{columns.map(([code, label]) => {
      const list = tasks.filter(task => String(task.status || 'TODO') === code);
      return <section key={code} className={`tf-col${overColumn === code ? ' over' : ''}`} aria-label={label} onDragOver={event => over(event, code)} onDrop={event => drop(event, code)}>
        <header><span className={`status-pill ${statusClass(code)}`}>{label}</span><b>{list.length}</b></header>
        <div className="tf-col-body">{list.length ? list.map(task => <BoardCard key={task.id} task={task} workspace={workspace} canUpdate={canUpdate} dragging={draggingId === task.id} onDragStart={start} onDragEnd={finish} />)
          : <p className="tf-col-empty">{canUpdate ? 'Drop a task here' : 'Nothing here yet'}</p>}</div>
      </section>;
    })}</div>
    {canUpdate && <p className="permission-note">Drag a card to another column to change its status. Prefer the keyboard? Switch to List.</p>}
  </>;
}

function TaskLines({ tasks, workspace, canUpdate }) {
  return <section className="panel tf-plist">{tasks.length ? tasks.map(task => <div key={task.id} className="tf-prow">
    <Link to={`/task/${task.id}`}><Check done={task.status === 'DONE'} /><span><b>{task.title}</b><small>{task.description || `${priorityLabel(task.priority)} priority`}</small></span></Link>
    <Avatar name={memberName(workspace, task.assigneeId)} /><Due task={task} /><Priority value={task.priority} />
    {canUpdate ? <select className="status-select" aria-label={`Status for ${task.title}`} value={String(task.status || 'TODO')}
      onChange={event => act('setTaskStatus', task.id, Number(task.version) || 1, event.target.value)}>
      {ALL_STATUSES.map(([code]) => <option key={code} value={code}>{statusLabel(code)}</option>)}
    </select> : <StatusPill value={task.status} />}
  </div>) : <p className="panel-empty">No tasks yet. Add the first clear next step.</p>}</section>;
}

function DeleteProject({ project }) {
  const [armed, setArmed] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  if (!armed) return <button type="button" className="tf-delete-link tf-project-delete" onClick={() => setArmed(true)}>Delete project</button>;
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    await act('deleteProject', project.id, typed);
    setBusy(false);
  };
  return <form className="tf-danger tf-project-delete" onSubmit={submit} noValidate>
    <p><b>Delete this project?</b> All its tasks, comments and project chat go with it. This cannot be undone.</p>
    <label htmlFor="project-delete-name">Type <b>{project.name}</b> to confirm</label>
    <input id="project-delete-name" autoFocus name="confirmation" required maxLength={150} autoComplete="off" disabled={busy} value={typed} onChange={event => setTyped(event.target.value)} />
    <div><button type="submit" className="row-danger" disabled={busy}>{busy ? 'Deleting…' : 'Delete project'}</button>
      <button type="button" className="ghost-button" disabled={busy} onClick={() => { setArmed(false); setTyped(''); }}>Keep it</button></div>
  </form>;
}

export default function ProjectDetail({ work }) {
  const { workspace, activeProject, projectData, projectView } = work;
  if (!work.activeWs || !activeProject) return <EmptyPage kicker="TEAM PROJECT" title="Choose a project" note="Open a project from your workspace." to="/projects" cta="See projects" icon="▣" />;
  const project = (workspace?.projects || []).find(item => String(item.id) === String(activeProject));
  if (!project) {
    return <><PageHead kicker="PROJECT" title="Project" /><div className="state-page"><span className="state-symbol"><Icon name="⚑" size={22} /></span><h1>Project unavailable.</h1><p>It may have been removed.</p><Link className="button dark-button" to="/team">Back to your workspace ↗</Link></div></>;
  }
  if (!projectData) return <><PageHead kicker="PROJECT" title={project.name} sub={project.description || ''} /><Loading>Loading tasks…</Loading></>;
  if (projectData.error) return <><PageHead kicker="PROJECT" title={project.name} /><div className="state-page"><h1>Tasks unavailable.</h1><p>{projectData.error}</p></div></>;
  const perms = workspace.perms || [], canUpdate = perms.includes('tasks.update'), tasks = projectData.tasks || [];
  const done = tasks.filter(task => task.status === 'DONE').length, percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  return <>
    <PageHead kicker="PROJECT" title={project.name} sub={project.description || ''}>
      <div className="head-actions tf-project-head"><Ring percent={percent} size={52} /><span className="tf-head-count"><b>{plural(tasks.length, 'task')}</b><small>{done} done</small></span>
        <div className="tf-seg" role="group" aria-label="Project view">{[['board', 'Board', '▦'], ['list', 'List', '☷']].map(([view, label, icon]) => <button key={view} type="button" className={projectView === view ? 'on' : ''} aria-pressed={projectView === view} onClick={() => act('setProjectView', view)}><Icon name={icon} size={14} />{label}</button>)}</div>
      </div>
    </PageHead>
    {perms.includes('tasks.create') && <AddBar projectId={project.id} />}
    {projectView === 'board' ? <Board tasks={tasks} workspace={workspace} canUpdate={canUpdate} /> : <TaskLines tasks={tasks} workspace={workspace} canUpdate={canUpdate} />}
    <Link className="under-link" to="/team">← Back to workspace</Link>
    {perms.includes('projects.delete') && <DeleteProject key={project.id} project={project} />}
  </>;
}
