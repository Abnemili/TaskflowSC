import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { EmptyPage, Loading, NewProjectForm, PageHead, ProjectTiles, TasksLoadState, WorkspaceGate } from './ui';

function ProjectList({ work }) {
  const input = useRef(null);
  const { workspace } = work;
  if (!workspace) return <><PageHead kicker="PROJECTS" title="Projects" /><Loading>Loading projects…</Loading></>;
  if (workspace.error) return <><PageHead kicker="PROJECTS" title="Projects" /><div className="state-page"><h1>Projects unavailable.</h1><p>{workspace.error}</p></div></>;
  if (!workspace.perms.includes('projects.read')) return <EmptyPage kicker="PROJECTS" title="Projects are hidden for your role" note="Your role can open this workspace but cannot view its projects." to="/team" cta="Back to the dashboard" icon="▣" />;
  const canProject = workspace.perms.includes('projects.create');
  const focusForm = () => { input.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); input.current?.focus({ preventScroll: true }); };
  return <>
    <PageHead kicker="WORKSPACE" title="Projects" sub="Create projects and organize your team’s work.">
      {canProject && <button className="button small-button" type="button" onClick={focusForm}>+ Create project</button>}
    </PageHead>
    {work.allTasksError && <TasksLoadState work={work} />}
    <ProjectTiles work={work} />
    {canProject && <section className="panel"><div className="panel-title"><div><span className="eyebrow">NEW PROJECT</span><h2>Create a project</h2></div></div><NewProjectForm inputRef={input} label="New project name" /></section>}
    <Link className="under-link" to="/team">← Back to workspace</Link>
  </>;
}

export default function Projects({ work }) {
  return <WorkspaceGate work={work} kicker="TEAM WORKSPACE" note="Open a workspace to see its projects." icon="▣">{() => <ProjectList work={work} />}</WorkspaceGate>;
}
