import { Link } from 'react-router-dom';
import { assignedTo, flatTasks, groupTasks, isOpen, plural } from './logic';
import { AddBar, EmptyPage, PageHead, PersonalGate, TaskTable, TasksLoadState } from './ui';

function TaskList({ work }) {
  const { workspace } = work, projects = workspace.projects || [];
  if (!projects.length) return <EmptyPage kicker="PERSONAL SPACE" title="My tasks" note="This workspace does not have any projects yet." to="/projects" cta="See projects" icon="☷" />;
  const loaded = work.allTasks !== null, all = flatTasks(work.allTasks), assigned = assignedTo(all, workspace.memberId);
  const rows = loaded ? (assigned.available ? assigned.tasks : all) : [];
  const note = assigned.available ? `${plural(rows.length, 'task')} assigned to you in this workspace.` : `${plural(rows.length, 'task')} across your workspace.`;
  const open = rows.filter(isOpen).length;
  return <>
    <PageHead kicker="MY WORK" title={assigned.available ? 'My tasks' : 'Workspace tasks'} sub={loaded ? note : 'Loading workspace tasks…'}>
      {loaded && rows.length > 0 && <div className="head-actions"><span className="tf-head-count"><b>{open} open</b><small>{rows.length - open} finished</small></span></div>}
    </PageHead>
    {!assigned.available && loaded && <p className="permission-note">Task assignments are not available from the service yet. This list shows shared workspace tasks.</p>}
    <div className="tf-quick">{workspace.perms.includes('tasks.create') && <><span className="form-strip-label">ADD A WORKSPACE TASK</span><AddBar projects={projects} /></>}</div>
    {!loaded ? <TasksLoadState work={work} /> : rows.length ? <section className="panel">
      <div className="panel-title"><div><span className="eyebrow">TASKS</span><h2>{assigned.available ? 'Assigned to you' : 'In your workspace'}</h2></div><Link to="/calendar">Calendar view ↗</Link></div>
      {groupTasks(rows).map(group => <div key={group.key} className={`tf-group tf-group-${group.key}`}><h3>{group.label}<span>{group.tasks.length}</span></h3><TaskTable tasks={group.tasks} workspace={workspace} /></div>)}
    </section> : <p className="panel-empty">{assigned.available ? 'No tasks are assigned to you in this workspace yet.' : 'No tasks in this workspace yet.'}</p>}
  </>;
}

export default function MyTasks({ work }) {
  return <PersonalGate work={work} title="My tasks">{() => <TaskList work={work} />}</PersonalGate>;
}
