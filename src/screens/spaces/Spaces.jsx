import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { Loading, PageHead, RetryPanel } from '../work/ui';
import FirstSteps from './FirstSteps';

export default function Spaces({ work }) {
  if (work.spacesError) return <><PageHead kicker="YOUR SPACES" title="Your workspaces" sub="We could not load the spaces connected to your account." />
    <RetryPanel title="Workspaces unavailable" message={work.spacesError} onRetry={() => act('retrySpaces')} /></>;
  if (work.spaces === null) return <><PageHead kicker="YOUR SPACES" title="Your workspaces" sub="Loading the spaces connected to your account." /><Loading>Loading your workspaces…</Loading></>;
  return <>
    <PageHead kicker="YOUR SPACES" title="Your workspaces" sub="Create a team space or accept an invitation." />
    <FirstSteps />
    {work.spaces.length ? <section className="panel your-workspaces"><div className="panel-title"><div><span className="eyebrow">TEAM SPACES</span><h2>Your workspaces</h2></div></div>
      <div className="space-grid">{work.spaces.map(space => <a key={space.id} className="space-card" href="#/team" onClick={event => { event.preventDefault(); act('openWorkspace', space.id); }}>
        <span className="space-icon">{initials(space.name || 'W')}</span><span className="eyebrow">WORKSPACE</span><h2>{space.name}</h2>
        <p>{space.description || 'Shared with your team'}</p><b>Open workspace ↗</b></a>)}</div></section>
      : <p className="panel-empty">No team workspaces yet. Create one or accept an invitation.</p>}
  </>;
}
