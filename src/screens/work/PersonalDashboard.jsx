import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { assignedTo, dueState, flatTasks, isOpen, openFirst, plural, taskDueDay } from './logic';
import { Due, Kpi, PageHead, PersonalGate, TaskTable, TasksLoadState } from './ui';

function Dashboard({ work }) {
  const { workspace } = work;
  if (work.allTasks === null) return <><PageHead kicker="PERSONAL SPACE" title="Your personal space" /><TasksLoadState work={work} /></>;
  const assigned = assignedTo(flatTasks(work.allTasks), workspace.memberId), { tasks } = assigned;
  const open = tasks.filter(isOpen);
  const late = open.filter(task => dueState(task) === 'late').length;
  const soon = open.filter(task => ['today', 'soon'].includes(dueState(task))).length;
  const done = tasks.filter(task => task.status === 'DONE').length;
  const next = open.filter(taskDueDay).sort((a, b) => taskDueDay(a).localeCompare(taskDueDay(b)))[0];
  const projects = workspace.projects || [], members = workspace.members || [];
  return <>
    <PageHead kicker="PERSONAL SPACE" title={`Hello, ${work.username || 'there'}.`} sub="Your workspace and assigned work, in one place.">
      <div className="head-actions"><Link className="button back-button" to="/spaces">Your spaces ↗</Link><Link className="button small-button" to="/new-task"><Icon name="＋" size={14} /> New task</Link></div>
    </PageHead>
    {assigned.available && <div className="tf-kpis">
      <Kpi icon="☷" label="Assigned to you" value={open.length} note="Open tasks" />
      <Kpi icon="◷" label="Due this week" value={soon} note="Including today" tone="accent" />
      <Kpi icon="⚑" label="Overdue" value={late} note={late ? 'Needs attention' : 'Nothing late'} tone={late ? 'danger' : ''} />
      <Kpi icon="↗" label="Finished" value={done} note="Tasks you completed" tone="success" />
    </div>}
    <div className="tf-dash">
      <div className="tf-dash-main"><section className="panel">
        <div className="panel-title"><div><span className="eyebrow">YOUR ASSIGNED TASKS</span><h2>{assigned.available ? plural(tasks.length, 'task') : 'Assignments unavailable'}</h2></div><Link to="/tasks">View tasks ↗</Link></div>
        {!assigned.available ? <p className="panel-empty">The service does not provide task assignments yet. You can still view the shared workspace tasks.</p>
          : tasks.length ? <TaskTable tasks={openFirst(tasks).slice(0, 8)} workspace={workspace} />
            : <p className="panel-empty">No tasks are assigned to you in this workspace.</p>}
      </section></div>
      <aside className="tf-dash-side" aria-label="Next deadline and shortcuts">
        {next && <section className="panel tf-next"><span className="eyebrow">YOUR NEXT DEADLINE</span><Link to={`/task/${next.id}`}><b>{next.title}</b><small>{next.project.name}</small></Link><Due task={next} /></section>}
        <section className="panel focus-panel tf-ws-card"><span className="eyebrow">YOUR WORKSPACE</span><h2>{workspace.ws?.name || 'Workspace'}</h2>
          <p>{plural(projects.length, 'project')} · {plural(members.length, 'member')}. Open your workspace to see its projects, tasks, members, and progress.</p><Link to="/team">Open workspace ↗</Link></section>
        <section className="panel"><span className="eyebrow">SHORTCUTS</span><div className="tf-shortcuts">
          <Link to="/calendar"><Icon name="▦" />Calendar</Link><Link to="/goals"><Icon name="◇" />Goals</Link><Link to="/chat"><Icon name="▤" />Chat</Link><Link to="/assistant"><Icon name="◫" />Assistant</Link>
        </div></section>
      </aside>
    </div>
  </>;
}

export default function PersonalDashboard({ work }) {
  return <PersonalGate work={work} title="Your personal space">{() => <Dashboard work={work} />}</PersonalGate>;
}
