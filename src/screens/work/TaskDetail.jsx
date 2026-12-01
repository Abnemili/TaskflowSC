import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { act } from '../../app/store';
import { ALL_STATUSES, flatTasks, localDayKey, memberName, PRIORITIES, taskDueDay } from './logic';
import { Avatar, Due, EmptyPage, PageHead, Priority, StatusPill, TasksLoadState } from './ui';

function findTask(work, id) {
  const fromGroups = flatTasks(work.allTasks).find(task => String(task.id) === String(id));
  if (fromGroups) return { task: fromGroups, project: fromGroups.project || {} };
  const task = work.projectData?.tasks?.find(item => String(item.id) === String(id));
  if (!task) return null;
  return { task, project: (work.workspace?.projects || []).find(item => String(item.id) === String(task.projectId)) || {} };
}

function ProjectCard({ project }) {
  const about = project.description || (project.name ? 'This project has no description yet.' : 'This task is not filed under a project.');
  return <section className="panel tf-side-card"><span className="eyebrow">PROJECT</span><h3>{project.name || 'No project'}</h3><p>{about}</p>
    <Link className="button back-button small-button" to={project.id ? `/project/${project.id}` : '/projects'}>Open the project ↗</Link></section>;
}

function Select({ label, name, value, options, onChange }) {
  return <label className="tf-field"><span>{label}</span><select name={name} value={value} onChange={event => onChange(name, event.target.value)}>
    {options.map(([code, text]) => <option key={code} value={code}>{text}</option>)}
  </select></label>;
}

function DeleteTask({ id }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <button type="button" className="tf-delete-link" onClick={() => setArmed(true)}>Delete task</button>;
  return <div className="tf-danger" role="alert"><p><b>Delete this task?</b> Its comments go with it. This cannot be undone.</p>
    <div><button type="button" className="row-danger" onClick={() => act('deleteTask', id)}>Delete task</button>
      <button type="button" className="ghost-button" onClick={() => setArmed(false)}>Keep it</button></div></div>;
}

function TaskEditor({ task, project, workspace, canDelete }) {
  const dueKey = taskDueDay(task), today = localDayKey(new Date());
  const [values, setValues] = useState({ title: task.title, description: task.description || '', status: task.status || 'TODO',
    priority: task.priority || 'MEDIUM', assigneeId: task.assigneeId || '', due: dueKey });
  const titleInput = useRef(null);
  const change = (name, value) => setValues(current => ({ ...current, [name]: value }));
  const members = (workspace.members || []).map(member => [member.id, member.user?.displayName || member.user?.username || 'Member']);
  const submit = async event => {
    event.preventDefault();
    if (await act('saveTask', task.id, values) === 'title') titleInput.current?.focus();
  };
  return <form className="tf-task" onSubmit={submit} noValidate>
    <section className="panel tf-task-main">
      <label className="tf-field"><span>Title</span><input ref={titleInput} name="title" required maxLength={200} value={values.title} onChange={event => change('title', event.target.value)} /></label>
      <label className="tf-field"><span>Description</span><textarea name="description" maxLength={10000} rows={9} placeholder="Add context, links and what “done” means…" value={values.description} onChange={event => change('description', event.target.value)} /></label>
      <div className="tf-task-actions"><button type="submit" className="button">Save changes</button><span className="tf-hint">Changes are checked against the latest version, so nobody overwrites a teammate.</span></div>
    </section>
    <aside className="tf-task-side" aria-label="Task details"><section className="panel tf-side-card"><span className="eyebrow">DETAILS</span>
      <Select label="Status" name="status" value={values.status} options={ALL_STATUSES} onChange={change} />
      <Select label="Priority" name="priority" value={values.priority} options={PRIORITIES} onChange={change} />
      <Select label="Assignee" name="assigneeId" value={values.assigneeId} options={[['', 'Unassigned'], ...members]} onChange={change} />
      <label className="tf-field"><span>Due date</span><input type="date" name="due" value={values.due} min={dueKey && dueKey < today ? undefined : today} onChange={event => change('due', event.target.value)} /></label>
      {canDelete && <DeleteTask id={task.id} />}
    </section><ProjectCard project={project} /></aside>
  </form>;
}

export default function TaskDetail({ work }) {
  if (work.allTasks === null && !work.projectData) return <><PageHead kicker="TASK" title="Task" /><TasksLoadState work={work} /></>;
  const hit = findTask(work, work.routeId);
  if (!hit) return <EmptyPage kicker="TASK" title="Task not found" note="This task may have been removed, or it belongs to a workspace you are not in." to="/tasks" cta="Back to My tasks" icon="☷" />;
  const { task, project } = hit, perms = work.workspace?.perms || [], who = memberName(work.workspace, task.assigneeId);
  const back = <Link className="under-link" to={project.id ? `/project/${project.id}` : '/tasks'}>← Back to {project.name || 'My tasks'}</Link>;
  return <>
    <PageHead kicker={`TASK · ${String(project.name || '').toUpperCase()}`} title={task.title}>
      <div className="tf-task-meta"><StatusPill value={task.status} /><Priority value={task.priority} /><Due task={task} /><span className="tf-row-who"><Avatar name={who} /><span>{who}</span></span></div>
    </PageHead>
    {perms.includes('tasks.update')
      // A new version means the server changed the task, so the form restarts from it.
      ? <TaskEditor key={`${task.id}:${task.version}`} task={task} project={project} workspace={work.workspace} canDelete={perms.includes('tasks.delete')} />
      : <div className="tf-task"><section className="panel tf-task-main"><span className="eyebrow">DESCRIPTION</span><p className="detail-description">{task.description || 'No description yet.'}</p><p className="permission-note">{perms.includes('tasks.delete') ? 'Your role can view and delete this task, but not edit it.' : 'Your role can view this task but not edit it.'}</p>
        {perms.includes('tasks.delete') && <DeleteTask id={task.id} />}</section><aside className="tf-task-side" aria-label="Task details"><ProjectCard project={project} /></aside></div>}
    {back}
  </>;
}
