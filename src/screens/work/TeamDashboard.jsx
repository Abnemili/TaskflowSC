import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { BOARD_STATUSES, dueState, flatTasks, greeting, isOpen, memberName, openFirst, plural, statusClass, taskDueDay } from './logic';
import { Avatar, EmptyPage, Kpi, Loading, NewProjectForm, PageHead, ProjectTiles, TaskTable, TasksLoadState, WorkspaceGate } from './ui';

function Flow({ tasks }) {
  const counts = BOARD_STATUSES.map(([code, label]) => ({ code, label, count: tasks.filter(task => task.status === code).length }));
  return <><div className="tf-flow">{counts.map(item => <div key={item.code} className="tf-flow-col"><span className={`status-pill ${statusClass(item.code)}`}>{item.label}</span><strong>{item.count}</strong></div>)}</div>
    <div className="tf-stackbar" role="img" aria-label="Tasks by status">{counts.filter(item => item.count).map(item => <i key={item.code} className={statusClass(item.code)} style={{ flex: item.count }} />)}</div></>;
}

function Deadlines({ tasks, workspace }) {
  if (!tasks.length) return <p className="quiet">Deadlines will appear here as your team adds them.</p>;
  return <ol className="tf-timeline">{tasks.map(task => {
    const day = new Date(`${taskDueDay(task)}T12:00:00`);
    return <li key={task.id} className={`tf-tl-${dueState(task) || 'later'}`}><span className="tf-day"><b>{day.getDate()}</b>{day.toLocaleDateString('en', { month: 'short' })}</span>
      <Link to={`/task/${task.id}`}><b>{task.title}</b><small>{task.project.name} · {memberName(workspace, task.assigneeId)}</small></Link></li>;
  })}</ol>;
}

function Workload({ members, open, denied }) {
  const rows = members.map(member => ({ id: member.id, who: member.user?.displayName || member.user?.username || 'Member',
    count: open.filter(task => String(task.assigneeId) === String(member.id)).length })).sort((a, b) => b.count - a.count);
  if (denied) return <p className="panel-empty">Your role does not include the member list, so team workload is hidden.</p>;
  if (!rows.length) return <p className="panel-empty">Add teammates to see their workload.</p>;
  const max = Math.max(1, ...rows.map(row => row.count));
  return <div className="tf-workload">{rows.map(row => <div key={row.id}><Avatar name={row.who} /><span><b>{row.who}</b><i><em style={{ width: `${Math.round(row.count / max * 100)}%` }} /></i></span><strong>{row.count}</strong></div>)}</div>;
}

function Dashboard({ work }) {
  const { workspace } = work;
  if (!workspace) return <><PageHead kicker="TEAM DASHBOARD" title="Workspace" /><Loading>Loading workspace…</Loading></>;
  if (workspace.error) {
    return <><PageHead kicker="TEAM DASHBOARD" title="Workspace" /><div className="state-page"><span className="state-symbol"><Icon name="⚑" size={22} /></span><h1>Workspace unavailable.</h1><p>{workspace.error}</p><Link className="button dark-button" to="/spaces">Back to your spaces ↗</Link></div></>;
  }
  const { ws, projects, members, perms } = workspace;
  if (!perms.includes('projects.read') || !perms.includes('tasks.read')) return <EmptyPage kicker="TEAM WORKSPACE" title="Team dashboard" note="Your role can open this workspace. Task details and workload are hidden for your role." to="/spaces" cta="Your spaces" icon="▥" />;
  const name = ws?.name || 'Workspace';
  const hello = `${greeting()}${work.username ? `, ${work.username}` : ''}.`;
  const kicker = `WORKSPACE · ${name.toUpperCase()}`;
  if (work.allTasks === null) return <><PageHead kicker={kicker} title={hello} sub="A shared view of everyone’s work, deadlines, and progress." /><TasksLoadState work={work} /></>;
  const canProject = perms.includes('projects.create'), canTask = perms.includes('tasks.create'), canInvite = perms.includes('members.invite');
  const tasks = flatTasks(work.allTasks), open = tasks.filter(isOpen);
  const done = tasks.filter(task => task.status === 'DONE').length, percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const late = open.filter(task => dueState(task) === 'late').length, week = open.filter(task => ['today', 'soon'].includes(dueState(task))).length;
  const upcoming = open.filter(taskDueDay).sort((a, b) => taskDueDay(a).localeCompare(taskDueDay(b))).slice(0, 5);
  return <>
    <PageHead kicker={kicker} title={hello} sub={ws?.description || 'A shared view of everyone’s work, deadlines, and progress.'}>
      {canInvite || canTask ? <div className="head-actions">
        {canInvite && <Link className="button back-button" to="/invite"><Icon name="＋" size={14} /> Invite teammates</Link>}
        {canTask && <Link className="button small-button" to="/new-task"><Icon name="＋" size={14} /> New task</Link>}
      </div> : <span className="member-view-label">Team view</span>}
    </PageHead>
    <div className="tf-kpis">
      <Kpi icon="☷" label="Open tasks" value={open.length} note={open.length === 1 ? '1 task still moving' : `${open.length} tasks still moving`} />
      <Kpi icon="◷" label="Due this week" value={week} note="Including today" tone="accent" />
      <Kpi icon="⚑" label="Overdue" value={late} note={late ? 'Needs attention' : 'Nothing late'} tone={late ? 'danger' : ''} />
      <Kpi icon="↗" label="Completion" value={`${percent}%`} note={`${done} of ${tasks.length} tasks completed`} tone="success" />
    </div>
    {canInvite && members.length <= 1 && <div className="team-setup-banner"><span><Icon name="☻" size={22} /></span><div><h3>Your team starts with an invitation.</h3><p>Bring your people in, then assign their first tasks.</p></div><Link className="button small-button" to="/invite">Invite your first teammate ↗</Link></div>}
    <div className="tf-dash">
      <div className="tf-dash-main">
        <section className="panel"><div className="panel-title"><div><span className="eyebrow">FLOW</span><h2>Where the work stands</h2></div><span>{plural(members.length, 'member')} · {plural(projects.length, 'project')}</span></div><Flow tasks={tasks} /></section>
        <section className="panel"><div className="panel-title"><div><span className="eyebrow">EVERYONE’S WORK</span><h2>Tasks &amp; upcoming deadlines</h2></div><Link to="/tasks">All tasks ↗</Link></div><TaskTable tasks={openFirst(tasks).slice(0, 8)} workspace={workspace} /></section>
      </div>
      <aside className="tf-dash-side" aria-label="Deadlines and workload">
        <section className="panel"><div className="panel-title"><div><span className="eyebrow">NEXT UP</span><h2>Upcoming deadlines</h2></div></div><Deadlines tasks={upcoming} workspace={workspace} /></section>
        <section className="panel"><div className="panel-title"><div><span className="eyebrow">PEOPLE</span><h2>Team workload</h2></div><span>Open tasks</span></div><Workload members={members} open={open} denied={workspace.membersDenied} /></section>
      </aside>
    </div>
    <section className="panel"><div className="panel-title"><div><span className="eyebrow">PROJECTS</span><h2>Team projects</h2></div><Link to="/projects">{canProject ? '+ Create project' : 'All projects ↗'}</Link></div>
      <ProjectTiles work={work} />{canProject && <NewProjectForm label="New project name" />}</section>
    <p className="permission-note">Your actions follow the permissions your workspace gave you.</p>
  </>;
}

export default function TeamDashboard({ work }) {
  return <WorkspaceGate work={work} kicker="TEAM WORKSPACE" note="Open a workspace to see its live dashboard." icon="▥">{() => <Dashboard work={work} />}</WorkspaceGate>;
}
